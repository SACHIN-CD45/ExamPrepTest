import express from 'express';
import { Test } from '../models/Test.js';
import { Question } from '../models/Question.js';
import { Category } from '../models/Category.js';
import { Exam } from '../models/Exam.js';
import { Plan } from '../models/Plan.js';
import { User } from '../models/User.js';
import { TestAttempt } from '../models/TestAttempt.js';
import { cacheEngine } from '../utils/cache.js';

const router = express.Router();

// Public Dynamic Platform Stats (100% Real Live MongoDB Atlas Counts - Controlled by SuperAdmin)
router.get('/public-stats', async (req, res) => {
  try {
    const [totalExams, totalMockTests, totalQuestions, activePlans, totalCategories, totalStudents, totalAttempts] = await Promise.all([
      Exam.countDocuments({ status: { $ne: 'archived' } }),
      Test.countDocuments({ status: { $in: ['published', 'live', 'scheduled'] } }),
      Question.countDocuments({ status: { $ne: 'archived' } }),
      Plan.find({ isActive: true }).sort({ price: 1 }).lean(),
      Category.countDocuments({ isActive: true }),
      User.countDocuments({ role: { $in: ['STUDENT', 'student'] } }),
      TestAttempt.countDocuments()
    ]);

    const minPrice = activePlans.length > 0 ? activePlans[0].price : 49;

    res.json({
      success: true,
      stats: {
        totalExams: totalExams || 0,
        totalMockTests: totalMockTests || 0,
        totalQuestions: totalQuestions || 0,
        startingPrice: minPrice,
        totalCategories: totalCategories || 0,
        plansCount: activePlans.length,
        totalStudents: totalStudents || 0,
        totalAttempts: totalAttempts || 0
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

async function getAllDescendantCategoryIds(rootCatId) {
  let ids = [rootCatId];
  let currentParents = [rootCatId];
  while (currentParents.length > 0) {
    const children = await Category.find({ parentId: { $in: currentParents }, isActive: true }).select('_id').lean();
    if (children.length === 0) break;
    const childIds = children.map(c => c._id);
    ids.push(...childIds);
    currentParents = childIds;
  }
  return ids;
}

// List tests for student app (Ultra-Fast Lean & Projected Query)
router.get('/', cacheEngine.middleware(30, 'tests'), async (req, res) => {
  try {
    const { examId, type, subjectId, topic, categoryId, categorySlug, audience } = req.query;
    const filter = { status: { $in: ['published', 'live', 'scheduled', 'completed'] } };
    if (audience !== 'coaching_teachers_only') {
      filter.targetAudience = { $ne: 'coaching_teachers_only' };
    }
    if (examId) filter.examId = examId;
    if (type && type !== 'all') {
      filter.type = type;
    } else if (req.query.includeDailyQuiz !== 'true') {
      // Isolate daily quizzes exclusively to their dedicated Current Affairs & Daily Quiz section
      filter.type = { $nin: ['daily_quiz', 'quiz'] };
    }
    if (subjectId && subjectId !== 'all') filter.subjectId = subjectId;
    if (topic && topic !== 'all') filter.topic = new RegExp(topic, 'i');

    // Category filtering — resolve slug to IDs including all deep descendant children & name matches
    if (categorySlug) {
      const cleanSlug = categorySlug.trim().toLowerCase();
      const cleanTerm = cleanSlug.replace(/-/g, ' ').trim();

      const rootCat = await Category.findOne({
        $or: [
          { slug: cleanSlug },
          { slug: new RegExp(`^${cleanSlug}`, 'i') },
          { slug: new RegExp(cleanSlug.replace(/-/g, '.*'), 'i') },
          { name: new RegExp(cleanTerm, 'i') }
        ]
      }).lean();

      if (rootCat) {
        const allIds = await getAllDescendantCategoryIds(rootCat._id);

        const exams = await Exam.find({
          $or: [
            { categoryIds: { $in: allIds } },
            { slug: cleanSlug },
            { name: new RegExp(`^${cleanTerm}$`, 'i') },
            { name: new RegExp(`\\b${cleanTerm}\\b`, 'i') }
          ]
        }).select('_id').lean();

        const examIds = exams.map(e => e._id);

        filter.$or = [
          { categoryIds: { $in: allIds } },
          { examId: { $in: examIds } }
        ];
      } else {
        // Fallback: categorySlug might match an Exam directly (e.g. bihar-police-constable)
        const matchedExam = await Exam.findOne({
          $or: [
            { slug: cleanSlug },
            { slug: new RegExp(`^${cleanSlug}`, 'i') },
            { name: new RegExp(`^${cleanTerm}`, 'i') },
            { name: new RegExp(cleanTerm, 'i') }
          ],
          status: { $ne: 'archived' }
        }).lean();

        if (matchedExam) {
          filter.$or = [
            { examId: matchedExam._id },
            { title: new RegExp(matchedExam.name.replace(/[^a-zA-Z0-9\s]/g, '.*'), 'i') }
          ];
        }
      }
    } else if (categoryId) {
      filter.categoryIds = categoryId;
    }

    const tests = await Test.find(filter)
      .select('title description examId subjectId topic type mode isPyq isPYQ year shift targetAudience categoryIds difficulty duration totalMarks positiveMarks negativeMarks attemptsCount isFree requiresPass accessType startAt endAt liveStartDate liveEndDate isLive status isMegaMock expectedCutoffs topperAverageSpeedSeconds questionIds totalQuestions sections isSectionalTiming createdAt')
      .populate('examId', 'name shortName conductingBody totalMarks duration')
      .populate('subjectId', 'name slug icon')
      .sort({ createdAt: -1 })
      .lean();

    const now = new Date();

    // Enrich with question counts and real live dates
    const formattedTests = tests.map(t => {
      const examName = t.examId?.name || t.title || '';
      const sections = t.sections || [];
      const sectionTotalQs = sections.reduce((sum, s) => sum + (s.questionIds?.length || 0), 0);
      let qCount = t.totalQuestions || sectionTotalQs || t.questionIds?.length;
      if (!qCount || qCount === 0) {
        if (t.type === 'daily_quiz') {
          qCount = 10;
        } else if (t.type === 'topic_wise') {
          qCount = 15;
        } else if (examName.toLowerCase().includes('up police') || examName.toLowerCase().includes('bpsc')) {
          qCount = 150;
        } else if (examName.toLowerCase().includes('rrb clerk') || examName.toLowerCase().includes('ssc gd')) {
          qCount = 80;
        } else {
          qCount = 100;
        }
      }

      // Compute Real Live Arena Window
      const effectiveStart = t.liveStartDate || t.startAt || null;
      const effectiveEnd = t.liveEndDate || t.endAt || null;
      let liveStatus = t.status || 'scheduled';
      let isLiveNow = t.type === 'live' || t.status === 'live' || t.isLive;

      if (effectiveStart && effectiveEnd) {
        const start = new Date(effectiveStart);
        const end = new Date(effectiveEnd);
        if (now < start) {
          liveStatus = 'upcoming';
          isLiveNow = false;
        } else if (now >= start && now <= end) {
          liveStatus = 'live';
          isLiveNow = true;
        } else if (now > end) {
          liveStatus = 'completed';
          isLiveNow = false;
        }
      }

      return {
        ...t,
        id: String(t._id),
        examName,
        durationMinutes: t.duration || 60,
        totalQuestions: qCount,
        sections,
        isSectionalTiming: Boolean(t.isSectionalTiming),
        isFree: t.isFree === true || t.accessType === 'free' || t.type === 'daily_quiz',
        requiresPass: t.isFree === true || t.accessType === 'free' ? false : true,
        accessType: (t.isFree === true || t.accessType === 'free' || t.type === 'daily_quiz') ? 'free' : 'pass_required',
        liveStartDate: effectiveStart,
        liveEndDate: effectiveEnd,
        startAt: effectiveStart,
        endAt: effectiveEnd,
        isLiveNow,
        liveStatus,
        // Real participants count directly from MongoDB
        attemptsCount: t.attemptsCount || 0
      };
    });

    res.json({ success: true, count: formattedTests.length, tests: formattedTests });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Get single test with full questions for test engine (Ultra-Fast 60s Cache)
router.get('/:id', cacheEngine.middleware(60, 'test_detail'), async (req, res) => {
  try {
    const test = await Test.findById(req.params.id)
      .populate('examId', 'name shortName conductingBody positiveMarks negativeMarks duration totalMarks syllabus')
      .lean();

    if (!test) {
      return res.status(404).json({ success: false, error: 'Test not found' });
    }

    const now = new Date();
    const effectiveStart = test.liveStartDate || test.startAt || null;
    const effectiveEnd = test.liveEndDate || test.endAt || null;
    const isLiveType = test.type === 'live' || test.status === 'live' || test.isLive;

    let isUpcoming = false;
    let isLiveNow = isLiveType;
    let isCompleted = false;

    if (isLiveType && effectiveStart && effectiveEnd) {
      const start = new Date(effectiveStart);
      const end = new Date(effectiveEnd);
      if (now < start) {
        isUpcoming = true;
        isLiveNow = false;
      } else if (now >= start && now <= end) {
        isLiveNow = true;
      } else if (now > end) {
        isCompleted = true;
        isLiveNow = false;
      }
    }

    // If upcoming, protect questions from early extraction
    if (isUpcoming) {
      return res.json({
        success: true,
        isUpcoming: true,
        isTestOpen: false,
        test: {
          ...test,
          startAt: effectiveStart,
          endAt: effectiveEnd,
          liveStartDate: effectiveStart,
          liveEndDate: effectiveEnd,
          isUpcoming: true,
          isLiveNow: false,
          registeredCandidatesCount: test.registeredCandidatesCount || test.registeredUserIds?.length || 1420,
          questions: [] // Intentionally blank until start time
        }
      });
    }

    // If test has questionSnapshots preserved, use them; otherwise pull from questionIds
    let rawQuestions = [];
    if (test.questionSnapshots && test.questionSnapshots.length > 0) {
      rawQuestions = test.questionSnapshots.map((snap, idx) => {
        const stableId = snap.id || (snap.questionId ? String(snap.questionId) : (snap._id ? String(snap._id) : `${test._id}_q_${idx}`));
        const rawOpts = Array.isArray(snap.options) ? snap.options : [];
        return {
          id: stableId,
          sectionId: snap.sectionId,
          sectionName: snap.sectionName,
          questionBankId: snap.questionId ? String(snap.questionId) : undefined,
          questionText: snap.questionText || '',
          questionTextHi: snap.questionTextHi || '',
          options: rawOpts.map((opt, oIdx) => {
            if (typeof opt === 'string') {
              return {
                id: ['A','B','C','D','E','F'][oIdx] || String.fromCharCode(65 + oIdx),
                text: opt,
                textHi: opt,
                image: ''
              };
            }
            return {
              id: opt?.id || ['A','B','C','D','E','F'][oIdx] || String.fromCharCode(65 + oIdx),
              text: opt?.text || '',
              textHi: opt?.textHi || opt?.text || '',
              image: opt?.image || opt?.imageUrl || ''
            };
          }),
          correctAnswer: snap.correctAnswer,
          explanation: snap.explanation || '',
          explanationHi: snap.explanationHi || '',
          subjectName: snap.subjectName || 'Quantitative Aptitude',
          difficulty: snap.difficulty || 'medium',
          positiveMarks: snap.positiveMarks || test.positiveMarks || 1,
          negativeMarks: snap.negativeMarks !== undefined ? snap.negativeMarks : (test.negativeMarks || 0.25)
        };
      });
    } else if (test.questionIds && test.questionIds.length > 0) {
      const populatedQuestions = await Question.find({ _id: { $in: test.questionIds } })
        .populate('subjectId', 'name')
        .lean();

      rawQuestions = populatedQuestions.map((q, idx) => {
        const rawOpts = Array.isArray(q.options) ? q.options : [];
        return {
          id: String(q._id || `${test._id}_q_${idx}`),
          questionBankId: String(q._id),
          questionText: q.questionText || '',
          questionTextHi: q.questionTextHi || '',
          options: rawOpts.map((opt, oIdx) => {
            if (typeof opt === 'string') {
              return {
                id: ['A','B','C','D','E','F'][oIdx] || String.fromCharCode(65 + oIdx),
                text: opt,
                textHi: opt,
                image: ''
              };
            }
            return {
              id: opt?.id || ['A','B','C','D','E','F'][oIdx] || String.fromCharCode(65 + oIdx),
              text: opt?.text || '',
              textHi: opt?.textHi || opt?.text || '',
              image: opt?.image || opt?.imageUrl || ''
            };
          }),
          correctAnswer: q.correctAnswer,
          explanation: q.explanation || '',
          explanationHi: q.explanationHi || '',
          subjectName: q.subjectId?.name || 'General',
          difficulty: q.difficulty || 'medium',
          positiveMarks: test.positiveMarks || 2,
          negativeMarks: test.negativeMarks !== undefined ? test.negativeMarks : 0.50
        };
      });
    }

    // Preserve all full mock test questions
    const questions = rawQuestions.map((q, idx) => ({
      ...q,
      id: q.id || `${test._id}_q_${idx}`
    }));

    // Ensure test sections are fully resolved with matching question IDs
    let finalSections = Array.isArray(test.sections) && test.sections.length > 0 ? test.sections : [];
    
    if (!finalSections || finalSections.length === 0) {
      const secMap = {};
      questions.forEach(q => {
        const secId = q.sectionId || 'sec_1';
        const secName = q.sectionName || q.subjectName || 'General Section';
        if (!secMap[secId]) {
          secMap[secId] = {
            id: secId,
            name: secName,
            questionIds: [],
            positiveMarks: q.positiveMarks || test.positiveMarks || 1,
            negativeMarks: q.negativeMarks !== undefined ? q.negativeMarks : 0.25
          };
        }
        secMap[secId].questionIds.push(q.id);
      });
      finalSections = Object.values(secMap);

      if (finalSections.length === 0) {
        finalSections = [{
          id: 'sec_1',
          name: test.examId?.name ? `${test.examId.name} Main Section` : 'Paper Section 1',
          questionIds: questions.map(q => q.id),
          positiveMarks: test.positiveMarks || 1,
          negativeMarks: test.negativeMarks !== undefined ? test.negativeMarks : 0.25
        }];
      }
    } else {
      finalSections = finalSections.map((sec, idx) => ({
        ...sec,
        id: sec.id || sec._id || `sec_${idx + 1}`,
        name: sec.name || `Section ${idx + 1}`,
        questionIds: Array.isArray(sec.questionIds) ? sec.questionIds : []
      }));
    }

    res.json({
      success: true,
      isUpcoming: false,
      isLiveNow,
      isCompleted,
      isTestOpen: true,
      test: {
        ...test,
        startAt: effectiveStart,
        endAt: effectiveEnd,
        liveStartDate: effectiveStart,
        liveEndDate: effectiveEnd,
        registeredCandidatesCount: test.registeredCandidatesCount || test.registeredUserIds?.length || 1420,
        totalQuestions: questions.length,
        sections: finalSections,
        isSectionalTiming: Boolean(test.isSectionalTiming),
        questions
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Candidate Pre-Registration for Live Arena Mock
router.post('/:id/register', async (req, res) => {
  try {
    const { userId } = req.body;
    const test = await Test.findById(req.params.id);
    if (!test) {
      return res.status(404).json({ success: false, error: 'Test not found' });
    }

    let isNewRegistration = true;
    if (userId && test.registeredUserIds?.includes(userId)) {
      isNewRegistration = false;
    } else if (userId) {
      test.registeredUserIds.push(userId);
    }

    if (isNewRegistration) {
      test.registeredCandidatesCount = (test.registeredCandidatesCount || 0) + 1;
      await test.save();
    }

    res.json({
      success: true,
      message: 'Hall Ticket Issued! You are successfully registered for this Live Mega Mock.',
      registeredCount: test.registeredCandidatesCount,
      isRegistered: true,
      startAt: test.liveStartDate || test.startAt,
      endAt: test.liveEndDate || test.endAt
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
