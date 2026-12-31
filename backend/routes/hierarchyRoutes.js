import express from 'express';
import mongoose from 'mongoose';
import { Category } from '../models/Category.js';
import { PreparationGroup } from '../models/PreparationGroup.js';
import { Exam } from '../models/Exam.js';
import { Subject } from '../models/Subject.js';
import { Chapter } from '../models/Chapter.js';
import { Topic } from '../models/Topic.js';
import { Question } from '../models/Question.js';
import { Test } from '../models/Test.js';
import { Note } from '../models/Note.js';
import { User } from '../models/User.js';
import { protectAdmin, protectStudent } from '../middleware/authMiddleware.js';
import { cacheEngine } from '../utils/cache.js';

const router = express.Router();

export function purgeHierarchyCache() {
  try {
    cacheEngine.delPattern('hierarchy*');
    cacheEngine.delPattern('*subjects*');
    cacheEngine.invalidateByTag('hierarchy-tree');
    cacheEngine.invalidateByTag('hierarchy-context');
    cacheEngine.invalidateByTag('subjects-with-topics');
  } catch (e) {
    console.warn('Cache purge error:', e?.message);
  }
}

// ──────────────────────────────────────────────────────────────────
// 1. GET /api/hierarchy/tree — Full 3-Tier Hierarchy (Category -> Group -> Exam)
// ──────────────────────────────────────────────────────────────────
router.get('/tree', cacheEngine.middleware(60, 'hierarchy-tree'), async (req, res) => {
  try {
    const [rawCategories, groups, rawExams] = await Promise.all([
      Category.find({}).sort({ sortOrder: 1, name: 1 }).lean(),
      PreparationGroup.find({ isActive: true }).sort({ sortOrder: 1, name: 1 }).lean(),
      Exam.find({ status: { $ne: 'archived' } })
        .select('name slug conductingBody logo categoryIds groupId enabledModules duration totalMarks subjectIds status')
        .sort({ name: 1 })
        .lean()
    ]);

    // Filter out any category whose own flag OR ancestor flag is inactive
    const catById = new Map();
    rawCategories.forEach(c => catById.set(String(c._id), c));
    const memo = new Map();
    const isCatChainActive = (cat, seen = new Set()) => {
      const id = String(cat._id);
      if (memo.has(id)) return memo.get(id);
      if (seen.has(id) || cat.isActive === false) { memo.set(id, false); return false; }
      if (!cat.parentId) { memo.set(id, true); return true; }
      const p = catById.get(String(cat.parentId));
      if (!p) { memo.set(id, true); return true; }
      seen.add(id);
      const ok = isCatChainActive(p, seen);
      memo.set(id, ok);
      return ok;
    };
    const categories = rawCategories.filter(c => isCatChainActive(c));
    const activeCatIds = new Set(categories.map(c => String(c._id)));

    // Keep exams that either have no categories assigned OR belong to at least one active category
    const exams = rawExams.filter(ex => {
      if (!Array.isArray(ex.categoryIds) || ex.categoryIds.length === 0) return true;
      return ex.categoryIds.some(cId => activeCatIds.has(String(cId)));
    });

    // Group exams by groupId and also by categoryId (only for active categories)
    const examMap = new Map(); // groupId -> exams[]
    const catExamMap = new Map(); // categoryId -> exams[]

    exams.forEach(exam => {
      const gId = exam.groupId ? String(exam.groupId) : null;
      if (gId) {
        if (!examMap.has(gId)) examMap.set(gId, []);
        examMap.get(gId).push(exam);
      }

      // Also map under each active category it belongs to
      if (Array.isArray(exam.categoryIds) && exam.categoryIds.length > 0) {
        exam.categoryIds.forEach(cId => {
          const cIdStr = String(cId);
          if (activeCatIds.has(cIdStr)) {
            if (!catExamMap.has(cIdStr)) catExamMap.set(cIdStr, []);
            // Deduplicate if already present in this category's list
            if (!catExamMap.get(cIdStr).some(e => String(e._id) === String(exam._id))) {
              catExamMap.get(cIdStr).push(exam);
            }
          }
        });
      }
    });

    // Group preparation groups by categoryId (filter out orphaned groups)
    const groupMap = new Map(); // categoryId -> groups[]
    groups.filter(g => activeCatIds.has(String(g.categoryId))).forEach(group => {
      const cId = String(group.categoryId);
      if (!groupMap.has(cId)) groupMap.set(cId, []);
      groupMap.get(cId).push({
        ...group,
        id: String(group._id),
        exams: examMap.get(String(group._id)) || []
      });
    });

    // Nest under active categories with both groups and direct exams
    const tree = categories.map(cat => {
      const cIdStr = String(cat._id);
      return {
        ...cat,
        id: cIdStr,
        groups: groupMap.get(cIdStr) || [],
        exams: catExamMap.get(cIdStr) || []
      };
    });

    res.json({ success: true, count: tree.length, tree });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ──────────────────────────────────────────────────────────────────
// Robust resolver for Exams by ObjectId, Slug, or fuzzy name
export async function resolveExamByAnyIdentifier(identifier, queryGoalName) {
  if (!identifier || identifier === 'all') return null;
  const clean = String(identifier).trim();
  if (clean.match(/^[0-9a-fA-F]{24}$/)) {
    const exam = await Exam.findById(clean)
      .populate('categoryIds', 'name slug icon')
      .populate('groupId', 'name slug icon')
      .populate('subjectIds', 'name slug icon')
      .lean();
    if (exam) return exam;
  }

  const cleanSlug = clean.toLowerCase().replace(/_/g, '-').trim();
  const rawClean = clean.toLowerCase().trim();

  // 1. Direct slug matching (both hyphen and raw)
  let exam = await Exam.findOne({ slug: { $in: [cleanSlug, rawClean] } })
    .populate('categoryIds', 'name slug icon')
    .populate('groupId', 'name slug icon')
    .populate('subjectIds', 'name slug icon')
    .lean();
  if (exam) return exam;

  // 2. Slug prefix matching
  exam = await Exam.findOne({ slug: new RegExp('^' + cleanSlug, 'i') })
    .populate('categoryIds', 'name slug icon')
    .populate('groupId', 'name slug icon')
    .populate('subjectIds', 'name slug icon')
    .lean();
  if (exam) return exam;

  // 3. Name regex by stripping common stop words
  const termToClean = queryGoalName ? String(queryGoalName) : cleanSlug;
  const nameTerm = termToClean
    .replace(/-/g, ' ')
    .replace(/\b(prelims|mains|cbt|tier1|tier2|tier|stage1|stage2|mock|test|examination|series)\b/gi, '')
    .trim();
  const words = nameTerm.split(/\s+/).filter(w => w.length > 1);

  // Helper for word stemming (e.g., 'associates' -> 'associate', 'exams' -> 'exam')
  const stemWord = (w) => {
    const raw = String(w).trim();
    if (raw.length > 3 && raw.toLowerCase().endsWith('s')) {
      return raw.slice(0, -1).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }
    return raw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  };

  // 3a. Order-independent lookahead for high precision (e.g. CBSE + Class + 10)
  const significantWords = words.filter(w => !['exam', 'examination', 'test', 'series', 'board', 'the'].includes(w.toLowerCase()));
  if (significantWords.length > 0) {
    const lookaheads = significantWords.map(w => `(?=.*${stemWord(w)})`).join('');
    exam = await Exam.findOne({ name: new RegExp('^' + lookaheads, 'i') })
      .populate('categoryIds', 'name slug icon')
      .populate('groupId', 'name slug icon')
      .populate('subjectIds', 'name slug icon')
      .lean();
    if (exam) return exam;
  }

  // 3b. Linear sequence pattern
  if (words.length > 0) {
    const pattern = words.map(w => stemWord(w)).join('.*');
    exam = await Exam.findOne({ name: new RegExp(pattern, 'i') })
      .populate('categoryIds', 'name slug icon')
      .populate('groupId', 'name slug icon')
      .populate('subjectIds', 'name slug icon')
      .lean();
    if (exam) return exam;
  }

  // 4. Secondary fallback: queryGoalName if provided
  if (queryGoalName && queryGoalName !== identifier) {
    const goalClean = String(queryGoalName).trim();
    const gWords = goalClean.replace(/[^a-zA-Z0-9\s]/g, ' ').split(/\s+/).filter(w => w.length > 2);
    if (gWords.length > 0) {
      const gLookaheads = gWords.map(w => `(?=.*${stemWord(w)})`).join('');
      exam = await Exam.findOne({ name: new RegExp('^' + gLookaheads, 'i') })
        .populate('categoryIds', 'name slug icon')
        .populate('groupId', 'name slug icon')
        .populate('subjectIds', 'name slug icon')
        .lean();
      if (exam) return exam;
    }
  }

  return null;
}

// ──────────────────────────────────────────────────────────────────
// 2. GET /api/hierarchy/context/:examId — UNIVERSAL CONTEXT HANDSHAKE
// Returns active exam, enabledModules, subjects with chapters, and distributions
// ──────────────────────────────────────────────────────────────────
router.get('/context/:examId', cacheEngine.middleware(60, 'hierarchy-context'), async (req, res) => {
  try {
    const { examId } = req.params;
    const { goalName } = req.query;
    const exam = await resolveExamByAnyIdentifier(examId, goalName);

    if (!exam) {
      return res.status(404).json({ success: false, message: `Exam '${examId}' not found` });
    }

    // Standardize enabled modules with safety defaults
    const enabledModules = {
      practice: exam.enabledModules?.practice?.enabled ?? true,
      topicPractice: exam.enabledModules?.topicPractice?.enabled ?? true,
      chapterTests: exam.enabledModules?.chapterTests?.enabled ?? false,
      subjectTests: exam.enabledModules?.subjectTests?.enabled ?? true,
      mockTests: exam.enabledModules?.mockTests?.enabled ?? true,
      testSeries: exam.enabledModules?.testSeries?.enabled ?? true,
      notes: exam.enabledModules?.notes?.enabled ?? true,
      syllabus: exam.enabledModules?.syllabus?.enabled ?? true,
      pyq: exam.enabledModules?.pyq?.enabled ?? true,
      liveTests: exam.enabledModules?.liveTests?.enabled ?? false,
      analytics: exam.enabledModules?.analytics?.enabled ?? true
    };

    // Standardize level distributions
    const levelDistributions = exam.levelDistributions || {
      level1: { easy: 70, medium: 30, hard: 0 },
      level2: { easy: 30, medium: 50, hard: 20 },
      level3: { easy: 0, medium: 50, hard: 50 }
    };

    // Fetch Subject Hierarchy (Chapters count, Topics count, Questions count)
    const subjectIds = (exam.subjectIds || []).map(s => s._id || s);
    const [chapters, questionsCount, testsCount, notesCount] = await Promise.all([
      Chapter.find({ subjectId: { $in: subjectIds }, isActive: true }).lean(),
      Question.countDocuments({ 
        $or: [{ examIds: exam._id }, { subjectId: { $in: subjectIds } }], 
        status: 'published' 
      }),
      Test.countDocuments({ examId: exam._id, status: { $ne: 'archived' } }),
      Note.countDocuments({ 
        $or: [{ examIds: exam._id }, { categoryIds: { $in: exam.categoryIds || [] } }], 
        status: 'published' 
      })
    ]);

    const chapterMap = new Map();
    chapters.forEach(c => {
      const sId = String(c.subjectId);
      chapterMap.set(sId, (chapterMap.get(sId) || 0) + 1);
    });

    const enrichedSubjects = (exam.subjectIds || []).map(sub => ({
      id: String(sub._id),
      name: sub.name,
      slug: sub.slug,
      icon: sub.icon || 'BookOpen',
      chaptersCount: chapterMap.get(String(sub._id)) || 0
    }));

    // Dynamically align blueprint specs with the primary/latest active test for this exam
    let realDuration = exam.duration || 60;
    let realTotalQuestions = exam.totalQuestions || 50;
    let realPosMarks = exam.positiveMarks !== undefined ? exam.positiveMarks : 1;
    let realNegMarks = exam.negativeMarks !== undefined ? exam.negativeMarks : 0;
    let realTotalMarks = exam.totalMarks || (realTotalQuestions * realPosMarks) || 50;

    try {
      const primaryTest = await Test.findOne({
        examId: exam._id,
        status: { $in: ['published', 'live'] }
      }).sort({ createdAt: -1 }).lean();

      if (primaryTest) {
        if (primaryTest.duration) realDuration = Number(primaryTest.duration);
        if (primaryTest.totalQuestions || (Array.isArray(primaryTest.questionSnapshots) && primaryTest.questionSnapshots.length > 0)) {
          realTotalQuestions = primaryTest.totalQuestions || primaryTest.questionSnapshots.length;
        }
        if (primaryTest.positiveMarks !== undefined) realPosMarks = Number(primaryTest.positiveMarks);
        if (primaryTest.negativeMarks !== undefined) realNegMarks = Number(primaryTest.negativeMarks);
        if (primaryTest.totalMarks) {
          realTotalMarks = Number(primaryTest.totalMarks);
        } else {
          realTotalMarks = realTotalQuestions * realPosMarks;
        }
      }
    } catch (e) {
      console.warn('Could not pull primary test for exam blueprint:', e.message);
    }

    res.json({
      success: true,
      exam: {
        id: String(exam._id),
        name: exam.name,
        slug: exam.slug,
        conductingBody: exam.conductingBody || exam.name || 'Official Examination Board',
        logo: exam.logo || '',
        banner: exam.banner || '',
        description: exam.description || '',
        syllabus: exam.syllabus || '',
        examPattern: exam.examPattern || '',
        eligibility: exam.eligibility || '',
        duration: realDuration,
        totalQuestions: realTotalQuestions,
        totalMarks: realTotalMarks,
        positiveMarks: realPosMarks,
        negativeMarks: realNegMarks,
        sections: exam.sections || [],
        category: exam.categoryIds?.[0] || null,
        categories: exam.categoryIds || [],
        group: exam.groupId || null,
        enabledModules,
        levelDistributions,
        subjects: enrichedSubjects,
        stats: {
          questionsCount,
          testsCount,
          notesCount
        }
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ──────────────────────────────────────────────────────────────────
// 3. PUT /api/hierarchy/user-active-context — SAVE USER PREP CONTEXT
// ──────────────────────────────────────────────────────────────────
router.put('/user-active-context', protectStudent, async (req, res) => {
  try {
    const { categoryId, categoryName, groupId, groupName, examId, examName, examSlug } = req.body;
    const userId = req.user.id || req.user._id;

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    user.activeContext = {
      categoryId: categoryId || null,
      categoryName: categoryName || '',
      groupId: groupId || null,
      groupName: groupName || '',
      examId: examId || null,
      examName: examName || '',
      examSlug: examSlug || ''
    };

    if (examName) {
      user.targetExams = [examName, ...(user.targetExams || []).filter(e => e !== examName)];
    }

    await user.save();
    res.json({ success: true, activeContext: user.activeContext });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ──────────────────────────────────────────────────────────────────
// 4. GET /api/hierarchy/practice/tree — CURRICULUM TREE FOR PRACTICE
// Returns subjects -> chapters -> topics with question counts
// ──────────────────────────────────────────────────────────────────
router.get('/practice/tree', async (req, res) => {
  try {
    const { examId, subjectId } = req.query;
    let subjects = [];

    if (subjectId) {
      subjects = await Subject.find({ _id: subjectId, isActive: true }).lean();
    } else if (examId) {
      const exam = await Exam.findById(examId).populate('subjectIds').lean();
      subjects = exam?.subjectIds || [];
    } else {
      subjects = await Subject.find({ isActive: true }).sort({ sortOrder: 1 }).lean();
    }

    const subjectIds = subjects.map(s => s._id);
    const [chapters, topics] = await Promise.all([
      Chapter.find({ subjectId: { $in: subjectIds }, isActive: true }).sort({ sortOrder: 1 }).lean(),
      Topic.find({ subjectId: { $in: subjectIds }, isActive: true }).sort({ sortOrder: 1 }).lean()
    ]);

    const topicMap = new Map();
    topics.forEach(t => {
      const cId = String(t.chapterId);
      if (!topicMap.has(cId)) topicMap.set(cId, []);
      topicMap.get(cId).push(t);
    });

    const chapterMap = new Map();
    chapters.forEach(c => {
      const sId = String(c.subjectId);
      if (!chapterMap.has(sId)) chapterMap.set(sId, []);
      chapterMap.get(sId).push({
        ...c,
        id: String(c._id),
        topics: topicMap.get(String(c._id)) || []
      });
    });

    const curriculum = subjects.map(sub => ({
      ...sub,
      id: String(sub._id),
      chapters: chapterMap.get(String(sub._id)) || []
    }));

    res.json({ success: true, curriculum });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ──────────────────────────────────────────────────────────────────
// 5. POST /api/hierarchy/practice/generate-session — DYNAMIC LEVEL ENGINE
// No question duplication! Dynamically samples questions by difficulty distribution
// ──────────────────────────────────────────────────────────────────
router.post('/practice/generate-session', async (req, res) => {
  try {
    const { examId, subjectId, chapterId, topicId, level = 1, questionCount = 10 } = req.body;
    let exam = null;

    if (examId) {
      exam = await resolveExamByAnyIdentifier(examId);
    }

    let numericLevel = 1;
    if (typeof level === 'string') {
      const match = level.match(/\d+/);
      numericLevel = match ? parseInt(match[0], 10) : 1;
    } else if (typeof level === 'number') {
      numericLevel = level;
    }

    const levelConfig = exam?.levelDistributions?.[`level${numericLevel}`] || {
      1: { easy: 70, medium: 30, hard: 0 },
      2: { easy: 30, medium: 50, hard: 20 },
      3: { easy: 0, medium: 50, hard: 50 }
    }[numericLevel] || { easy: 70, medium: 30, hard: 0 };

    // Calculate question distribution based on percentages
    const easyCount = Math.round((levelConfig.easy / 100) * questionCount);
    const medCount = Math.round((levelConfig.medium / 100) * questionCount);
    const hardCount = questionCount - (easyCount + medCount);

    const baseFilter = { status: 'published' };

    // Resolve subjectId safely (ObjectId or slug/name)
    if (subjectId) {
      if (String(subjectId).match(/^[0-9a-fA-F]{24}$/)) {
        baseFilter.subjectId = subjectId;
      } else {
        const sub = await Subject.findOne({
          $or: [
            { slug: String(subjectId).toLowerCase() },
            { name: new RegExp('^' + String(subjectId).replace(/[-_]/g, ' '), 'i') }
          ]
        }).select('_id').lean();
        if (sub) baseFilter.subjectId = sub._id;
      }
    }

    // Resolve chapterId safely (ObjectId or slug/name)
    if (chapterId) {
      if (String(chapterId).match(/^[0-9a-fA-F]{24}$/)) {
        baseFilter.chapterId = chapterId;
      } else {
        const chap = await Chapter.findOne({
          $or: [
            { slug: String(chapterId).toLowerCase() },
            { name: new RegExp('^' + String(chapterId).replace(/[-_]/g, ' '), 'i') }
          ]
        }).select('_id').lean();
        if (chap) baseFilter.chapterId = chap._id;
      }
    }

    // Resolve topicId safely (ObjectId or text match on topic/tags)
    if (topicId) {
      if (String(topicId).match(/^[0-9a-fA-F]{24}$/)) {
        baseFilter.topicId = topicId;
      } else {
        baseFilter.$or = [
          { topic: new RegExp(String(topicId).trim(), 'i') },
          { tags: new RegExp(String(topicId).trim(), 'i') }
        ];
      }
    }

    // Fetch questions for each difficulty tier in parallel
    const [easyQuestions, medQuestions, hardQuestions] = await Promise.all([
      Question.find({ ...baseFilter, difficulty: 'easy' }).limit(easyCount > 0 ? easyCount * 2 : 1).lean(),
      Question.find({ ...baseFilter, difficulty: 'medium' }).limit(medCount > 0 ? medCount * 2 : 1).lean(),
      Question.find({ ...baseFilter, difficulty: 'hard' }).limit(hardCount > 0 ? hardCount * 2 : 1).lean()
    ]);

    // Shuffle and pick required amounts
    const shuffle = (arr) => arr.sort(() => Math.random() - 0.5);
    const selected = [
      ...shuffle(easyQuestions).slice(0, easyCount),
      ...shuffle(medQuestions).slice(0, medCount),
      ...shuffle(hardQuestions).slice(0, Math.max(0, hardCount))
    ];

    // Fallback if not enough questions in Question collection: pull from Test snapshots under this exam
    if (selected.length < questionCount && exam) {
      try {
        const tests = await Test.find({
          examId: exam._id,
          status: { $in: ['published', 'live'] }
        }).limit(5).lean();

        for (const t of tests) {
          if (Array.isArray(t.questionSnapshots) && t.questionSnapshots.length > 0) {
            for (const snap of t.questionSnapshots) {
              const snapId = String(snap._id || snap.questionId);
              if (!selected.some(q => String(q._id || q.id) === snapId)) {
                selected.push({
                  _id: snap._id || snap.questionId,
                  id: snapId,
                  questionText: snap.questionText || '',
                  questionTextHi: snap.questionTextHi || '',
                  options: snap.options || [],
                  correctAnswer: snap.correctAnswer,
                  explanation: snap.explanation || '',
                  explanationHi: snap.explanationHi || '',
                  difficulty: snap.difficulty || (numericLevel === 1 ? 'easy' : (numericLevel === 2 ? 'medium' : 'hard')),
                  subjectName: snap.subjectName || exam.name
                });
              }
              if (selected.length >= questionCount) break;
            }
          }
          if (selected.length >= questionCount) break;
        }
      } catch (testFallbackErr) {
        console.warn('Test snapshots fallback error:', testFallbackErr.message);
      }
    }

    res.json({
      success: true,
      level: numericLevel,
      distributionUsed: levelConfig,
      count: selected.length,
      questions: shuffle(selected)
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ──────────────────────────────────────────────────────────────────
// 6. POST /api/hierarchy/tests/generate-from-blueprint — AUTO TEST BLUEPRINT GENERATOR
// ──────────────────────────────────────────────────────────────────
router.post('/tests/generate-from-blueprint', protectAdmin, async (req, res) => {
  try {
    const { examId, title, duration = 60, totalMarks = 200, positiveMarks = 2, negativeMarks = 0.50, blueprint = [] } = req.body;

    if (!examId || !title || blueprint.length === 0) {
      return res.status(400).json({ success: false, message: 'examId, title, and blueprint array are required' });
    }

    const exam = await Exam.findById(examId);
    if (!exam) return res.status(404).json({ success: false, message: 'Exam not found' });

    const testSections = [];
    const testQuestionSnapshots = [];
    const allQuestionIds = [];

    for (let idx = 0; idx < blueprint.length; idx++) {
      const rule = blueprint[idx];
      const subject = await Subject.findById(rule.subjectId);
      const sectionName = rule.sectionName || subject?.name || `Section ${idx + 1}`;

      const qFilter = { status: 'published', subjectId: rule.subjectId };
      if (rule.chapterId) qFilter.chapterId = rule.chapterId;
      if (rule.difficulty && rule.difficulty !== 'mixed') {
        qFilter.difficulty = rule.difficulty;
      }

      const eligibleQuestions = await Question.find(qFilter).limit((rule.count || 25) * 3).lean();
      const shuffled = eligibleQuestions.sort(() => Math.random() - 0.5).slice(0, rule.count || 25);

      const sectionQuestionIds = [];
      shuffled.forEach(q => {
        sectionQuestionIds.push(q._id);
        allQuestionIds.push(q._id);
        testQuestionSnapshots.push({
          questionId: q._id,
          questionText: q.questionText,
          questionTextHi: q.questionTextHi || '',
          options: q.options || [],
          correctAnswer: q.correctAnswer,
          explanation: q.explanation,
          explanationHi: q.explanationHi || '',
          subjectName: subject?.name || 'General',
          difficulty: q.difficulty || 'medium',
          marks: q.marks || positiveMarks,
          negativeMarks: q.negativeMarks !== undefined && q.negativeMarks !== null ? Math.abs(Number(q.negativeMarks)) : Math.abs(Number(negativeMarks) || 0)
        });
      });

      testSections.push({
        id: `sec-${idx + 1}`,
        name: sectionName,
        subjectId: rule.subjectId,
        questionIds: sectionQuestionIds,
        positiveMarks: rule.positiveMarks || positiveMarks,
        negativeMarks: rule.negativeMarks || negativeMarks
      });
    }

    // Create the test
    const newTest = await Test.create({
      title,
      description: `Generated automatically via Blueprint Studio for ${exam.name}`,
      examId,
      categoryIds: exam.categoryIds || [],
      type: 'full_mock',
      duration,
      totalMarks,
      positiveMarks,
      negativeMarks,
      sections: testSections,
      questionIds: allQuestionIds,
      questionSnapshots: testQuestionSnapshots,
      status: 'published'
    });

    res.status(201).json({
      success: true,
      message: `🎉 Mock test generated successfully with ${allQuestionIds.length} questions across ${testSections.length} sections!`,
      test: newTest
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ──────────────────────────────────────────────────────────────────
// 7. PREPARATION GROUPS CRUD (Admin)
// ──────────────────────────────────────────────────────────────────
router.get('/groups', async (req, res) => {
  try {
    const { categoryId } = req.query;
    const filter = { isActive: true };
    if (categoryId) filter.categoryId = categoryId;
    const groups = await PreparationGroup.find(filter).populate('categoryId', 'name slug').sort({ sortOrder: 1, name: 1 }).lean();
    res.json({ success: true, count: groups.length, groups });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/groups', protectAdmin, async (req, res) => {
  try {
    const { categoryId, name, icon, banner, description, sortOrder } = req.body;
    if (!categoryId || !name) {
      return res.status(400).json({ success: false, message: 'categoryId and name are required' });
    }
    const slug = req.body.slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const group = await PreparationGroup.create({
      categoryId,
      name,
      slug,
      icon: icon || 'Folder',
      banner: banner || '',
      description: description || '',
      sortOrder: sortOrder || 1,
      isActive: true
    });
    purgeHierarchyCache();
    res.status(201).json({ success: true, group });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.put('/groups/:id', protectAdmin, async (req, res) => {
  try {
    const group = await PreparationGroup.findByIdAndUpdate(req.params.id, req.body, { new: true });
    purgeHierarchyCache();
    res.json({ success: true, group });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.delete('/groups/:id', protectAdmin, async (req, res) => {
  try {
    const examCount = await Exam.countDocuments({ groupId: req.params.id });
    if (examCount > 0) {
      return res.status(400).json({ success: false, error: `Cannot delete group. It has ${examCount} active exams linked.` });
    }
    await PreparationGroup.findByIdAndDelete(req.params.id);
    purgeHierarchyCache();
    res.json({ success: true, message: 'Group deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ──────────────────────────────────────────────────────────────────
// 8. CHAPTERS & TOPICS CRUD (Admin)
// ──────────────────────────────────────────────────────────────────
router.get('/chapters', async (req, res) => {
  try {
    const { subjectId } = req.query;
    const filter = { isActive: true };
    if (subjectId) filter.subjectId = subjectId;
    const chapters = await Chapter.find(filter).populate('subjectId', 'name slug').sort({ sortOrder: 1, name: 1 }).lean();
    res.json({ success: true, count: chapters.length, chapters });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/chapters', protectAdmin, async (req, res) => {
  try {
    const { subjectId, name, sortOrder, description } = req.body;
    if (!subjectId || !name) return res.status(400).json({ success: false, message: 'subjectId and name required' });
    const slug = req.body.slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const chapter = await Chapter.create({ subjectId, name, slug, sortOrder: sortOrder || 1, description: description || '' });
    purgeHierarchyCache();
    res.status(201).json({ success: true, chapter });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.put('/chapters/:id', protectAdmin, async (req, res) => {
  try {
    const { name, sortOrder, description, isActive } = req.body;
    const updateData = {};
    if (name !== undefined) updateData.name = name.trim();
    if (sortOrder !== undefined) updateData.sortOrder = Number(sortOrder);
    if (description !== undefined) updateData.description = description;
    if (isActive !== undefined) updateData.isActive = Boolean(isActive);
    if (name) {
      updateData.slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    }

    const chapter = await Chapter.findByIdAndUpdate(req.params.id, updateData, { new: true });
    if (!chapter) return res.status(404).json({ success: false, message: 'Chapter not found' });
    purgeHierarchyCache();
    res.json({ success: true, chapter });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.delete('/chapters/:id', protectAdmin, async (req, res) => {
  try {
    await Chapter.findByIdAndDelete(req.params.id);
    // Also delete orphaned topics under this chapter
    await Topic.deleteMany({ chapterId: req.params.id });
    purgeHierarchyCache();
    res.json({ success: true, message: 'Chapter permanently deleted from MongoDB database' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/topics', async (req, res) => {
  try {
    const { chapterId, subjectId } = req.query;
    const filter = { isActive: true };
    if (chapterId) filter.chapterId = chapterId;
    if (subjectId) filter.subjectId = subjectId;
    const topics = await Topic.find(filter).sort({ sortOrder: 1, name: 1 }).lean();
    res.json({ success: true, count: topics.length, topics });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/topics', protectAdmin, async (req, res) => {
  try {
    const { chapterId, subjectId, name, sortOrder } = req.body;
    if (!chapterId || !subjectId || !name) {
      return res.status(400).json({ success: false, message: 'chapterId, subjectId, and name required' });
    }
    const slug = req.body.slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const topic = await Topic.create({ chapterId, subjectId, name, slug, sortOrder: sortOrder || 1 });
    purgeHierarchyCache();
    res.status(201).json({ success: true, topic });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.put('/topics/:id', protectAdmin, async (req, res) => {
  try {
    const { name, sortOrder, description, isActive, chapterId } = req.body;
    const updateData = {};
    if (name !== undefined) updateData.name = name.trim();
    if (sortOrder !== undefined) updateData.sortOrder = Number(sortOrder);
    if (description !== undefined) updateData.description = description;
    if (isActive !== undefined) updateData.isActive = Boolean(isActive);
    if (chapterId) updateData.chapterId = chapterId;
    if (name) {
      updateData.slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    }

    const topic = await Topic.findByIdAndUpdate(req.params.id, updateData, { new: true });
    if (!topic) return res.status(404).json({ success: false, message: 'Topic not found' });
    purgeHierarchyCache();
    res.json({ success: true, topic });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.delete('/topics/:id', protectAdmin, async (req, res) => {
  try {
    const topic = await Topic.findByIdAndDelete(req.params.id);
    if (!topic) return res.status(404).json({ success: false, message: 'Topic not found' });
    purgeHierarchyCache();
    res.json({ success: true, message: 'Topic permanently deleted from MongoDB' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ──────────────────────────────────────────────────────────────────
// 9. CHAPTERS BY SUBJECT LOOKUP
// GET /api/hierarchy/chapters-by-subject/:subjectId
// ──────────────────────────────────────────────────────────────────
router.get('/chapters-by-subject/:subjectId', async (req, res) => {
  try {
    const { subjectId } = req.params;
    const chapters = await Chapter.find({ subjectId, isActive: true })
      .sort({ sortOrder: 1, name: 1 })
      .lean();
    res.json({ success: true, count: chapters.length, chapters });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ──────────────────────────────────────────────────────────────────
// 10. UNIVERSAL CONTENT INGESTION ENGINE (Admin)
// POST /api/hierarchy/publish-content
// Ingests Practice Questions, Mock Tests, Notes/Formulas, Chapters, Syllabus
// ──────────────────────────────────────────────────────────────────
router.post('/publish-content', protectAdmin, async (req, res) => {
  try {
    const { contentType, categoryId, groupId, examId, subjectId, chapterId, payload } = req.body;

    if (!contentType) {
      return res.status(400).json({ success: false, message: 'contentType is required (questions | mock_test | notes | chapter | syllabus)' });
    }

    // Resolve Context names if needed
    let examName = '';
    let subjectName = '';
    let categoryName = '';

    if (examId) {
      const ex = await Exam.findById(examId).select('name categoryIds groupId').lean();
      if (ex) examName = ex.name;
    }
    if (subjectId) {
      const sb = await Subject.findById(subjectId).select('name').lean();
      if (sb) subjectName = sb.name;
    }
    if (categoryId) {
      const ct = await Category.findById(categoryId).select('name').lean();
      if (ct) categoryName = ct.name;
    }

    if (contentType === 'questions') {
      const rawQuestions = Array.isArray(payload) ? payload : (payload.questions || [payload]);
      if (!rawQuestions.length) {
        return res.status(400).json({ success: false, message: 'No questions provided in payload' });
      }

      const questionsToInsert = rawQuestions.map((q, idx) => {
        let formattedOptions = [];
        if (q.options && typeof q.options === 'object' && !Array.isArray(q.options)) {
          formattedOptions = Object.entries(q.options).map(([key, val]) => ({
            id: String(key).toUpperCase().trim(),
            text: String(val || '').trim(),
            textHi: '',
            image: ''
          })).sort((a, b) => a.id.localeCompare(b.id));
        } else if (Array.isArray(q.options)) {
          formattedOptions = q.options.map((opt, oIdx) => {
            const fallbackId = ['A', 'B', 'C', 'D', 'E', 'F'][oIdx] || 'A';
            if (typeof opt === 'string') {
              return { id: fallbackId, text: opt.trim(), textHi: '', image: '' };
            }
            return {
              id: String(opt.id || opt.option || opt.key || fallbackId).toUpperCase().trim(),
              text: String(opt.text || opt.value || opt.optionText || '').trim(),
              textHi: String(opt.textHi || '').trim(),
              image: opt.image || ''
            };
          });
        }

        let fullPrompt = String(q.questionText || q.text || q.question || q.prompt || `Question ${idx + 1}`).trim();
        if (q.passage && !fullPrompt.includes(String(q.passage).substring(0, 30))) {
          fullPrompt = `[Reading Comprehension / Passage]\n${String(q.passage).trim()}\n\n${fullPrompt}`;
        } else if (q.puzzle_info && !fullPrompt.includes(String(q.puzzle_info).substring(0, 30))) {
          fullPrompt = `[Information / Puzzle]\n${String(q.puzzle_info).trim()}\n\n${fullPrompt}`;
        }

        const rawAns = q.correct_option || q.correctOption || q.correct_answer || q.correctAnswer || q.answer || q.ans || null;
        const normAns = rawAns ? String(rawAns).toUpperCase().trim() : null;
        if (!normAns || !['A','B','C','D','E','F'].includes(normAns)) {
          console.warn(`[IMPORT] Question ${idx + 1} has missing/invalid correctAnswer: "${rawAns}" — will be stored as null`);
        }

        return {
          questionText: fullPrompt,
          questionTextHi: q.questionTextHi || '',
          questionType: q.questionType || 'single_choice',
          options: formattedOptions,
          correctAnswer: normAns,
          explanation: q.explanation || q.solution || 'Detailed concept explanation.',
          explanationHi: q.explanationHi || '',
          image: q.image || '',
          subjectId: subjectId || q.subjectId,
          chapterId: chapterId || q.chapterId || null,
          topicId: q.topicId || null,
          topic: q.topic || '',
          groupId: groupId || null,
          examIds: examId ? [examId] : (q.examIds || []),
          categoryIds: categoryId ? [categoryId] : (q.categoryIds || []),
          difficulty: q.difficulty || 'medium',
          marks: Number(q.marks) || 2,
          negativeMarks: Math.abs(Number(q.negativeMarks !== undefined ? q.negativeMarks : 0.50)),
          tags: q.tags || (examName ? [examName] : []),
          source: q.source || 'SuperAdmin Studio',
          status: 'published',
          createdBy: req.user?._id || null
        };
      });

      const inserted = await Question.insertMany(questionsToInsert);
      cacheEngine.delPattern('hierarchy*');

      return res.status(201).json({
        success: true,
        message: `Successfully published ${inserted.length} question(s)`,
        count: inserted.length,
        questions: inserted
      });
    }

    if (contentType === 'mock_test') {
      const {
        title,
        description,
        type = 'full_mock',
        duration = 60,
        totalMarks = 200,
        positiveMarks = 2,
        negativeMarks = 0.50,
        difficulty = 'medium',
        isMegaMock = false,
        questions = []
      } = payload;

      if (!title || !examId) {
        return res.status(400).json({ success: false, message: 'Test title and examId are required' });
      }

      let linkedQuestionIds = [];
      let questionSnapshots = [];

      if (Array.isArray(questions) && questions.length > 0) {
        if (typeof questions[0] === 'string' || questions[0] instanceof mongoose.Types.ObjectId) {
          linkedQuestionIds = questions;
        } else {
          const questionsToInsert = questions.map((q, idx) => {
            let formattedOptions = [];
            if (q.options && typeof q.options === 'object' && !Array.isArray(q.options)) {
              formattedOptions = Object.entries(q.options).map(([key, val]) => ({
                id: String(key).toUpperCase().trim(),
                text: String(val || '').trim(),
                textHi: '',
                image: ''
              })).sort((a, b) => a.id.localeCompare(b.id));
            } else if (Array.isArray(q.options)) {
              formattedOptions = q.options.map((opt, oIdx) => {
                const fallbackId = ['A', 'B', 'C', 'D', 'E', 'F'][oIdx] || 'A';
                if (typeof opt === 'string') {
                  return { id: fallbackId, text: opt.trim(), textHi: '', image: '' };
                }
                return {
                  id: String(opt.id || opt.option || opt.key || fallbackId).toUpperCase().trim(),
                  text: String(opt.text || opt.value || opt.optionText || '').trim(),
                  textHi: String(opt.textHi || '').trim(),
                  image: opt.image || ''
                };
              });
            }

            let fullPrompt = String(q.questionText || q.text || q.question || q.prompt || `Question ${idx + 1}`).trim();
            if (q.passage && !fullPrompt.includes(String(q.passage).substring(0, 30))) {
              fullPrompt = `[Reading Comprehension / Passage]\n${String(q.passage).trim()}\n\n${fullPrompt}`;
            } else if (q.puzzle_info && !fullPrompt.includes(String(q.puzzle_info).substring(0, 30))) {
              fullPrompt = `[Information / Puzzle]\n${String(q.puzzle_info).trim()}\n\n${fullPrompt}`;
            }

            const rawAns = q.correct_option || q.correctOption || q.correct_answer || q.correctAnswer || q.answer || q.ans || null;
            const normAns = rawAns ? String(rawAns).toUpperCase().trim() : null;
            if (!normAns || !['A','B','C','D','E','F'].includes(normAns)) {
              console.warn(`[IMPORT] Question ${idx + 1} has missing/invalid correctAnswer: "${rawAns}" — will be stored as null`);
            }

            return {
              questionText: fullPrompt,
              questionTextHi: q.questionTextHi || '',
              questionType: q.questionType || 'single_choice',
              options: formattedOptions,
              correctAnswer: normAns,
              explanation: q.explanation || q.solution || 'Detailed explanation.',
              explanationHi: q.explanationHi || '',
              subjectId: subjectId || q.subjectId,
              chapterId: chapterId || q.chapterId || null,
              groupId: groupId || null,
              examIds: [examId],
              categoryIds: categoryId ? [categoryId] : [],
              difficulty: q.difficulty || difficulty,
              marks: Number(q.marks) || positiveMarks,
              negativeMarks: Math.abs(Number(q.negativeMarks !== undefined ? q.negativeMarks : negativeMarks)),
              status: 'published',
              createdBy: req.user?._id || null
            };
          });

          const insertedQuestions = await Question.insertMany(questionsToInsert);
          linkedQuestionIds = insertedQuestions.map(q => q._id);
          questionSnapshots = insertedQuestions.map(q => ({
            questionId: q._id,
            questionText: q.questionText,
            questionTextHi: q.questionTextHi,
            options: q.options,
            correctAnswer: q.correctAnswer,
            explanation: q.explanation,
            explanationHi: q.explanationHi,
            subjectName: subjectName || 'General',
            difficulty: q.difficulty,
            positiveMarks: q.marks,
            negativeMarks: q.negativeMarks
          }));
        }
      }

      const isLiveTest = type === 'live' || payload.type === 'live' || payload.isLive;
      const startAtDate = payload.startAt || payload.liveStartDate ? new Date(payload.startAt || payload.liveStartDate) : null;
      const endAtDate = payload.endAt || payload.liveEndDate ? new Date(payload.endAt || payload.liveEndDate) : null;

      const exDoc = examId ? await Exam.findById(examId).select('categoryIds').lean() : null;
      const allCatIds = Array.from(new Set([
        ...(categoryId ? [String(categoryId)] : []),
        ...(Array.isArray(exDoc?.categoryIds) ? exDoc.categoryIds.map(String) : [])
      ])).filter(Boolean);

      const isPyqTest = type === 'pyq' || payload.isPyq || payload.isPYQ || title?.toLowerCase().includes('pyq');

      const test = await Test.create({
        title,
        description: description || `Mock test for ${examName}`,
        examId,
        subjectId: subjectId || null,
        chapterId: chapterId || null,
        topic: payload.topic || '',
        categoryIds: allCatIds,
        type: isPyqTest ? 'pyq' : type,
        isPyq: isPyqTest,
        isPYQ: isPyqTest,
        difficulty,
        isMegaMock,
        duration: Number(duration) || 60,
        totalMarks: Number(totalMarks) || (linkedQuestionIds.length * (Number(positiveMarks) > 0 ? Number(positiveMarks) : 1)) || 100,
        positiveMarks: (positiveMarks !== undefined && positiveMarks !== '' && Number(positiveMarks) > 0) ? Number(positiveMarks) : 1,
        negativeMarks: (negativeMarks !== undefined && negativeMarks !== '' && Number.isFinite(Number(negativeMarks))) ? Math.abs(Number(negativeMarks)) : 0,
        questionIds: linkedQuestionIds,
        questionSnapshots,
        startAt: startAtDate,
        endAt: endAtDate,
        liveStartDate: startAtDate,
        liveEndDate: endAtDate,
        isLive: isLiveTest,
        status: isLiveTest ? 'scheduled' : 'published',
        isFree: payload.isFree !== undefined ? payload.isFree : true,
        year: payload.year || null,
        shift: payload.shift || '',
        createdBy: req.user?._id || null
      });

      if (examId && subjectId) {
        await Exam.findByIdAndUpdate(examId, { $addToSet: { subjectIds: subjectId } }).exec().catch(() => {});
      }

      cacheEngine.delPattern('hierarchy*');
      cacheEngine.delPattern('subjects-with-topics*');
      cacheEngine.invalidateByTag('subjects-with-topics');
      return res.status(201).json({
        success: true,
        message: `Successfully created test "${test.title}" with ${linkedQuestionIds.length} question(s)`,
        test
      });
    }

    if (contentType === 'notes') {
      const {
        title,
        materialType = 'revision_notes',
        content = '',
        contentMarkdown = '',
        readTimeMinutes = 5,
        isFree = true,
        requiresPass = false,
        coverImage = ''
      } = payload;

      if (!title) {
        return res.status(400).json({ success: false, message: 'Note title is required' });
      }

      const note = await Note.create({
        title,
        slug: title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
        categoryId: categoryId || null,
        categoryIds: categoryId ? [categoryId] : [],
        categoryName,
        subjectId: subjectId || null,
        subject: subjectName || 'General Studies',
        examIds: examId ? [examId] : [],
        examName,
        materialType,
        readTimeMinutes: Number(readTimeMinutes) || 5,
        content: content || contentMarkdown,
        contentMarkdown: contentMarkdown || content,
        pdfUrl: '',
        coverImage,
        isFree,
        requiresPass,
        status: 'published',
        isPublished: true,
        createdBy: req.user?._id || null
      });

      cacheEngine.delPattern('hierarchy*');
      return res.status(201).json({
        success: true,
        message: `Successfully published note "${note.title}"`,
        note
      });
    }

    if (contentType === 'chapter') {
      const { name, sortOrder = 1, description = '' } = payload;
      if (!subjectId || !name) {
        return res.status(400).json({ success: false, message: 'subjectId and chapter name are required' });
      }

      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      const chapter = await Chapter.create({
        subjectId,
        name,
        slug,
        sortOrder: Number(sortOrder) || 1,
        description,
        isActive: true
      });

      purgeHierarchyCache();
      return res.status(201).json({
        success: true,
        message: `Successfully created chapter "${chapter.name}"`,
        chapter
      });
    }

    if (contentType === 'topic') {
      const { name, sortOrder = 1, description = '' } = payload;
      if (!name || (!chapterId && !subjectId)) {
        return res.status(400).json({ success: false, message: 'Topic name and chapterId or subjectId are required' });
      }

      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      const topic = await Topic.create({
        chapterId: chapterId || null,
        subjectId: subjectId || null,
        name,
        slug,
        sortOrder: Number(sortOrder) || 1,
        description,
        isActive: true
      });

      purgeHierarchyCache();
      return res.status(201).json({
        success: true,
        message: `Successfully created topic "${topic.name}"`,
        topic
      });
    }

    if (contentType === 'syllabus') {
      if (!examId) {
        return res.status(400).json({ success: false, message: 'examId is required for syllabus' });
      }

      const syllabusText = typeof payload === 'string' ? payload : (payload.syllabus || payload.content || '');
      const exam = await Exam.findByIdAndUpdate(
        examId,
        { 
          syllabus: syllabusText,
          ...(payload.examPattern ? { examPattern: payload.examPattern } : {}),
          ...(payload.eligibility ? { eligibility: payload.eligibility } : {})
        },
        { new: true }
      );

      purgeHierarchyCache();
      return res.status(200).json({
        success: true,
        message: `Successfully updated syllabus for ${exam?.name || 'exam'}`,
        exam
      });
    }

    return res.status(400).json({ success: false, message: `Unsupported contentType: ${contentType}` });
  } catch (err) {
    console.error('Publish content error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

// ──────────────────────────────────────────────────────────────────
// 11. HARD DELETES FOR TOPICS & SUBJECTS (Physical Purge from MongoDB)
// ──────────────────────────────────────────────────────────────────
router.delete('/topics/:id', protectAdmin, async (req, res) => {
  try {
    await Topic.findByIdAndDelete(req.params.id);
    purgeHierarchyCache();
    res.json({ success: true, message: 'Topic permanently deleted from MongoDB Atlas' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.delete('/subjects/:id', protectAdmin, async (req, res) => {
  try {
    await Subject.findByIdAndDelete(req.params.id);
    purgeHierarchyCache();
    res.json({ success: true, message: 'Subject permanently deleted from MongoDB Atlas' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ──────────────────────────────────────────────────────────────────
// 12. GET /api/hierarchy/subjects-with-topics/:examId (or 'all')
// Returns all subjects with nested chapters & topics, question counts & test counts
// ──────────────────────────────────────────────────────────────────
router.get('/subjects-with-topics/:examId', cacheEngine.middleware(60, 'subjects-with-topics'), async (req, res) => {
  try {
    const { examId } = req.params;
    const { goalName } = req.query;
    let subjects = [];
    let exam = null;

    if (examId && examId !== 'all') {
      exam = await resolveExamByAnyIdentifier(examId, goalName);
    } else if (goalName && goalName !== 'all' && goalName !== 'All India' && goalName !== 'All Govt & Academic Exams' && goalName !== 'All Competitive Exams') {
      exam = await resolveExamByAnyIdentifier(goalName, goalName);
    }

    // Collect all subject IDs from exam.subjectIds, PLUS any tests and questions belonging to this exam
    let collectedSubjectIds = [];
    if (exam) {
      if (exam.subjectIds?.length) {
        collectedSubjectIds.push(...exam.subjectIds.map(s => typeof s === 'object' ? (s._id || s.id) : s));
      }
      // If subjectIds is empty on exam, discover subjects from tests and questions for this exam
      if (collectedSubjectIds.length === 0) {
        const [testSubIds, qSubIds] = await Promise.all([
          Test.distinct('subjectId', { examId: exam._id, status: { $ne: 'archived' }, subjectId: { $ne: null } }),
          Question.distinct('subjectId', { examIds: exam._id, status: 'published', subjectId: { $ne: null } })
        ]);
        const extraIds = [...testSubIds, ...qSubIds].filter(Boolean);
        extraIds.forEach(id => {
          const strId = String(id);
          if (!collectedSubjectIds.some(existing => String(existing) === strId)) {
            collectedSubjectIds.push(id);
          }
        });

        if (extraIds.length > 0) {
          Exam.findByIdAndUpdate(exam._id, {
            $addToSet: { subjectIds: { $each: extraIds } }
          }).exec().catch(() => {});
        }
      }
    }

    if (collectedSubjectIds.length > 0) {
      subjects = await Subject.find({ _id: { $in: collectedSubjectIds }, isActive: true }).sort({ sortOrder: 1, name: 1 }).lean();
    } else if (exam) {
      // Specific exam requested but no subjects mapped yet
      subjects = [];
    } else {
      // All mode: Only return subjects that have active published content (tests, questions, or notes)
      const [testSubIds, qSubIds, noteSubIds] = await Promise.all([
        Test.distinct('subjectId', { status: { $ne: 'archived' }, subjectId: { $ne: null } }),
        Question.distinct('subjectId', { status: 'published', subjectId: { $ne: null } }),
        Note.distinct('subjectId', { status: 'published', subjectId: { $ne: null } })
      ]);
      const contentSubIds = [...new Set([...testSubIds, ...qSubIds, ...noteSubIds].filter(Boolean).map(String))];
      if (contentSubIds.length > 0) {
        subjects = await Subject.find({ _id: { $in: contentSubIds }, isActive: true }).sort({ sortOrder: 1, name: 1 }).lean();
      } else {
        subjects = [];
      }
    }

    const subjectIds = subjects.map(s => s._id);

    // Fetch chapters, topics, questions, tests, and custom topic strings in parallel
    const [chapters, topics, questionsGrouped, testsGrouped, notesGrouped, qTopicsGrouped, tTopicsGrouped] = await Promise.all([
      Chapter.find({ subjectId: { $in: subjectIds }, isActive: true }).sort({ sortOrder: 1, name: 1 }).lean(),
      Topic.find({ subjectId: { $in: subjectIds }, isActive: true }).sort({ sortOrder: 1, name: 1 }).lean(),
      Question.aggregate([
        { $match: { subjectId: { $in: subjectIds }, status: 'published' } },
        { $group: { _id: '$subjectId', count: { $sum: 1 } } }
      ]),
      Test.aggregate([
        { $match: { subjectId: { $in: subjectIds }, status: { $ne: 'archived' } } },
        { $group: { _id: '$subjectId', count: { $sum: 1 } } }
      ]),
      Note.aggregate([
        { $match: { subjectId: { $in: subjectIds }, status: 'published' } },
        { $group: { _id: '$subjectId', count: { $sum: 1 } } }
      ]),
      // Aggregate distinct custom topic strings on Question
      Question.aggregate([
        { $match: { subjectId: { $in: subjectIds }, status: 'published', topic: { $nin: ['', null] } } },
        { $group: { _id: { subjectId: '$subjectId', topic: '$topic' }, count: { $sum: 1 } } }
      ]),
      // Aggregate distinct custom topic strings on Test
      Test.aggregate([
        { $match: { subjectId: { $in: subjectIds }, status: { $ne: 'archived' }, topic: { $nin: ['', null] } } },
        { $group: { _id: { subjectId: '$subjectId', topic: '$topic' }, count: { $sum: 1 } } }
      ])
    ]);

    const qMap = new Map(questionsGrouped.map(g => [String(g._id), g.count]));
    const tMap = new Map(testsGrouped.map(g => [String(g._id), g.count]));
    const nMap = new Map(notesGrouped.map(g => [String(g._id), g.count]));

    // Formal DB topics mapping
    const topicMap = new Map(); // chapterId or subjectId -> topics[]
    const existingTopicNamesPerSubject = new Map(); // subjectId -> Set of lowercase topic names

    topics.forEach(top => {
      const key = top.chapterId ? String(top.chapterId) : String(top.subjectId);
      if (!topicMap.has(key)) topicMap.set(key, []);
      topicMap.get(key).push(top);

      const sId = String(top.subjectId);
      if (!existingTopicNamesPerSubject.has(sId)) existingTopicNamesPerSubject.set(sId, new Set());
      existingTopicNamesPerSubject.get(sId).add((top.name || '').toLowerCase().trim());
    });

    // Custom topics map from Questions and Tests
    const customTopicsBySubject = new Map(); // subjectId -> Map(lowercase -> { name, qCount, tCount })
    qTopicsGrouped.forEach(item => {
      const sId = String(item._id.subjectId);
      const tName = String(item._id.topic).trim();
      if (!customTopicsBySubject.has(sId)) customTopicsBySubject.set(sId, new Map());
      const cur = customTopicsBySubject.get(sId);
      cur.set(tName.toLowerCase(), { name: tName, qCount: item.count, tCount: 0 });
    });

    tTopicsGrouped.forEach(item => {
      const sId = String(item._id.subjectId);
      const tName = String(item._id.topic).trim();
      if (!customTopicsBySubject.has(sId)) customTopicsBySubject.set(sId, new Map());
      const cur = customTopicsBySubject.get(sId);
      if (cur.has(tName.toLowerCase())) {
        cur.get(tName.toLowerCase()).tCount += item.count;
      } else {
        cur.set(tName.toLowerCase(), { name: tName, qCount: 0, tCount: item.count });
      }
    });

    const chapterMap = new Map(); // subjectId -> chapters[]
    chapters.forEach(ch => {
      const sKey = String(ch.subjectId);
      if (!chapterMap.has(sKey)) chapterMap.set(sKey, []);
      chapterMap.get(sKey).push({
        ...ch,
        topics: topicMap.get(String(ch._id)) || []
      });
    });

    const enrichedTree = subjects.map(sub => {
      const sId = String(sub._id);
      const formalDirectTopics = topicMap.get(sId) || [];
      const existingNames = existingTopicNamesPerSubject.get(sId) || new Set();

      // Synthesize any custom topic from Tests/Questions that isn't already a formal Topic
      const syntheticCustomTopics = [];
      if (customTopicsBySubject.has(sId)) {
        customTopicsBySubject.get(sId).forEach((customMeta, lowerName) => {
          if (!existingNames.has(lowerName)) {
            syntheticCustomTopics.push({
              _id: `custom_top_${sId}_${encodeURIComponent(customMeta.name)}`,
              name: customMeta.name,
              slug: customMeta.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
              subjectId: sub._id,
              questionsCount: customMeta.qCount,
              testsCount: customMeta.tCount,
              isCustom: true
            });
          }
        });
      }

      const allDirectTopics = [...formalDirectTopics, ...syntheticCustomTopics];

      return {
        ...sub,
        id: sId,
        questionsCount: qMap.get(sId) || 0,
        testsCount: tMap.get(sId) || 0,
        notesCount: nMap.get(sId) || 0,
        chapters: chapterMap.get(sId) || [],
        directTopics: allDirectTopics
      };
    });

    res.json({ success: true, count: enrichedTree.length, subjects: enrichedTree });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ──────────────────────────────────────────────────────────────────
// 13. GET /api/hierarchy/teacher/classroom-papers
// Returns printable classroom test papers with question snapshots for teachers & coaching
// ──────────────────────────────────────────────────────────────────
router.get('/teacher/classroom-papers', async (req, res) => {
  try {
    const tests = await Test.find({ status: 'published' })
      .populate('examId', 'name categoryIds conductingBody totalMarks duration')
      .populate('questionIds', 'questionText questionTextHi options correctAnswer explanation explanationHi marks difficulty')
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();

    res.json({ success: true, count: tests.length, tests });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
