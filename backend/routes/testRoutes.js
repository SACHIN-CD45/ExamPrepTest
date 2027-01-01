import express from 'express';
import mongoose from 'mongoose';
import { Test } from '../models/Test.js';
import { Question } from '../models/Question.js';
import { Category } from '../models/Category.js';
import { Exam } from '../models/Exam.js';
import { Plan } from '../models/Plan.js';
import { User } from '../models/User.js';
import { TestAttempt } from '../models/TestAttempt.js';
import { cacheEngine } from '../utils/cache.js';
import { generateDefaultInstructions } from '../utils/examGuidelinesHelper.js';
import { optionalAuth, ADMIN_ROLES } from '../middleware/authMiddleware.js';

const router = express.Router();

// Public Dynamic Platform Stats (100% Real Live MongoDB Atlas Counts - Controlled by SuperAdmin)
router.get('/public-stats', cacheEngine.middleware(60, 'public-stats'), async (req, res) => {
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
    const nowGate = new Date();
    const andClauses = [
      {
        $or: [
          { status: { $in: ['published', 'live', 'completed'] } },
          { status: 'scheduled', scheduledAt: null },
          { status: 'scheduled', scheduledAt: { $lte: nowGate } }
        ]
      }
    ];
    const filter = { $and: andClauses };
    if (audience !== 'coaching_teachers_only') {
      filter.targetAudience = { $ne: 'coaching_teachers_only' };
    }
    if (examId) filter.examId = examId;
    if (type && type !== 'all') {
      if (type === 'sample_paper' || type === 'model_paper') {
        filter.$or = [
          { type: { $in: ['sample_paper', 'model_paper', 'board_paper'] } },
          { isSamplePaper: true },
          { title: { $regex: /sample paper|model paper|मॉडल पेपर|वार्षिक परीक्षा/i } }
        ];
      } else {
        filter.type = type;
      }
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
      .select('title description paperCode seriesName isDailyLiveSeries dailySlotDate examId subjectId topic type mode isPyq isPYQ year shift targetAudience categoryIds difficulty duration totalMarks positiveMarks negativeMarks attemptsCount isFree requiresPass accessType startAt endAt liveStartDate liveEndDate isLive status scheduledAt publishedAt isMegaMock expectedCutoffs topperAverageSpeedSeconds questionIds totalQuestions sections isSectionalTiming createdAt')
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
        positiveMarks: t.positiveMarks !== undefined && t.positiveMarks !== null ? Number(t.positiveMarks) : 1,
        negativeMarks: t.negativeMarks !== undefined && t.negativeMarks !== null ? Number(t.negativeMarks) : 0,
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

// Dedicated Board & Model Sample Papers Hub API (100% Dynamic MongoDB Atlas Query)
router.get('/sample-papers', cacheEngine.middleware(30, 'sample_papers'), async (req, res) => {
  try {
    const { board, classLevel, examId, subjectId, search } = req.query;

    const filter = {
      status: { $in: ['published', 'live', 'scheduled', 'completed'] },
      targetAudience: { $ne: 'coaching_teachers_only' },
      $or: [
        { type: { $in: ['sample_paper', 'model_paper', 'board_paper'] } },
        { isSamplePaper: true },
        { title: { $regex: /sample paper|model paper|मॉडल पेपर|वार्षिक परीक्षा|अभ्यास प्रश्न पत्र/i } }
      ]
    };

    if (examId && examId !== 'all') {
      filter.examId = examId;
    }
    if (subjectId && subjectId !== 'all') {
      filter.subjectId = subjectId;
    }

    let papers = await Test.find(filter)
      .select('title description examId subjectId topic type mode isSamplePaper board classLevel isPyq year shift difficulty duration totalMarks positiveMarks negativeMarks attemptsCount isFree requiresPass accessType sections questionSnapshots totalQuestions createdAt')
      .populate('examId', 'name shortName conductingBody totalMarks duration categoryIds')
      .populate('subjectId', 'name slug icon')
      .sort({ createdAt: -1 })
      .lean();

    // Map and filter by Board and ClassLevel if provided
    let enriched = papers.map(p => {
      const examName = p.examId?.name || '';
      const conductingBody = p.examId?.conductingBody || '';
      const rawTitle = p.title || '';

      // Infer Board
      let inferredBoard = p.board || '';
      if (!inferredBoard) {
        if (/bseb|bihar/i.test(conductingBody) || /bseb|बिहार|मैट्रिक|इण्टर/i.test(rawTitle) || /bihar/i.test(examName)) {
          inferredBoard = 'BSEB';
        } else if (/cbse/i.test(conductingBody) || /cbse/i.test(rawTitle) || /cbse/i.test(examName)) {
          inferredBoard = 'CBSE';
        } else if (/upmsp|uttar pradesh|up board/i.test(conductingBody) || /यूपी बोर्ड|up board/i.test(rawTitle) || /up/i.test(examName)) {
          inferredBoard = 'UPMSP';
        } else if (/icse|cisce/i.test(conductingBody) || /icse/i.test(rawTitle)) {
          inferredBoard = 'ICSE';
        } else {
          inferredBoard = 'State Board';
        }
      }

      // Infer Class Level
      let inferredClass = p.classLevel || '';
      if (!inferredClass) {
        if (/10th|class\s*10|मैट्रिक|matric/i.test(rawTitle) || /10th|class\s*10|matric/i.test(examName)) {
          inferredClass = 'Class 10';
        } else if (/12th|class\s*12|इण्टर|inter/i.test(rawTitle) || /12th|class\s*12|inter/i.test(examName)) {
          inferredClass = 'Class 12';
        } else if (/9th|class\s*9/i.test(rawTitle) || /9th/i.test(examName)) {
          inferredClass = 'Class 9';
        } else if (/11th|class\s*11/i.test(rawTitle) || /11th/i.test(examName)) {
          inferredClass = 'Class 11';
        } else {
          inferredClass = 'Class 10';
        }
      }

      // Analyze Sections & Question Types Breakdown
      const sections = Array.isArray(p.sections) ? p.sections : [];
      let objectiveCount = 0;
      let subjectiveCount = 0;

      if (p.questionSnapshots && p.questionSnapshots.length > 0) {
        p.questionSnapshots.forEach(q => {
          if (q.questionType === 'subjective' || q.questionType === 'descriptive') {
            subjectiveCount++;
          } else {
            objectiveCount++;
          }
        });
      } else {
        // Estimate based on section definitions
        sections.forEach(s => {
          const sName = (s.name || '').toLowerCase();
          const qCount = s.questionIds?.length || 0;
          if (sName.includes('लघु') || sName.includes('दीर्घ') || sName.includes('वर्णनात्मक') || sName.includes('subjective') || sName.includes('descriptive')) {
            subjectiveCount += qCount || 10;
          } else {
            objectiveCount += qCount || 50;
          }
        });
        if (objectiveCount === 0 && subjectiveCount === 0) {
          objectiveCount = 50;
          subjectiveCount = 15;
        }
      }

      const totalQs = p.totalQuestions || (objectiveCount + subjectiveCount);

      return {
        _id: p._id,
        id: p._id,
        title: p.title,
        description: p.description,
        board: inferredBoard,
        classLevel: inferredClass,
        examId: p.examId?._id,
        examName: p.examId?.name || 'Board Examination',
        conductingBody: p.examId?.conductingBody || inferredBoard,
        subjectId: p.subjectId?._id,
        subjectName: p.subjectId?.name || 'All Subjects',
        duration: p.duration || 195, // 3h 15m standard
        totalMarks: p.totalMarks || 100,
        positiveMarks: p.positiveMarks || 1,
        negativeMarks: p.negativeMarks || 0,
        totalQuestions: totalQs,
        objectiveQuestionsCount: objectiveCount,
        subjectiveQuestionsCount: subjectiveCount,
        sections: sections.map((s, sIdx) => ({
          id: s.id || `sec_${sIdx}`,
          name: s.name,
          positiveMarks: s.positiveMarks,
          negativeMarks: s.negativeMarks,
          questionsCount: s.questionIds?.length || 0
        })),
        isFree: p.isFree !== false,
        requiresPass: Boolean(p.requiresPass),
        accessType: p.accessType || (p.isFree ? 'free' : 'pass_required'),
        attemptsCount: p.attemptsCount || 0,
        difficulty: p.difficulty || 'medium',
        hasMarkingScheme: true,
        isPrintableA4: true,
        createdAt: p.createdAt
      };
    });

    // Apply query filters
    if (board && board !== 'all') {
      const cleanB = String(board).toUpperCase().trim();
      enriched = enriched.filter(item => item.board.toUpperCase().includes(cleanB));
    }

    if (classLevel && classLevel !== 'all') {
      const cleanC = String(classLevel).toLowerCase().replace(/[^a-z0-9]/g, '');
      enriched = enriched.filter(item => item.classLevel.toLowerCase().replace(/[^a-z0-9]/g, '').includes(cleanC));
    }

    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      enriched = enriched.filter(item => 
        item.title.toLowerCase().includes(q) ||
        item.subjectName.toLowerCase().includes(q) ||
        item.board.toLowerCase().includes(q) ||
        item.classLevel.toLowerCase().includes(q)
      );
    }

    res.json({
      success: true,
      count: enriched.length,
      samplePapers: enriched
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Daily Live Test Series (IST Date-Aware — returns Today's Live Test + Upcoming 7-Day Slots + Recent)
router.get('/daily-live-series', cacheEngine.middleware(30, 'daily-live'), async (req, res) => {
  try {
    const now = new Date();
    const todayIst = new Date(now.getTime() + 5.5 * 3600000).toISOString().slice(0, 10);

    const seriesTests = await Test.find({
      $or: [
        { isDailyLiveSeries: true },
        { isLive: true, status: { $in: ['live', 'scheduled', 'published'] } }
      ],
      status: { $in: ['live', 'scheduled', 'published', 'completed'] },
      targetAudience: { $ne: 'coaching_teachers_only' }
    })
      .select('title description paperCode seriesName dailySlotDate liveStartDate liveEndDate startAt endAt duration totalQuestions totalMarks positiveMarks negativeMarks status isLive isFree requiresPass examId registeredCandidatesCount attemptsCount')
      .populate('examId', 'name shortName conductingBody')
      .sort({ dailySlotDate: 1, liveStartDate: 1, createdAt: -1 })
      .limit(40)
      .lean();

    const enrich = (t) => {
      const start = t.liveStartDate || t.startAt ? new Date(t.liveStartDate || t.startAt) : null;
      const end = t.liveEndDate || t.endAt ? new Date(t.liveEndDate || t.endAt) : null;
      const slot = t.dailySlotDate || (start ? new Date(start.getTime() + 5.5 * 3600000).toISOString().slice(0, 10) : '');
      const isLiveNow = (start && end) ? (now >= start && now <= end) : t.status === 'live';
      const isUpcoming = start ? now < start : t.status === 'scheduled';
      const isCompleted = end ? now > end : t.status === 'completed';
      return {
        ...t,
        id: String(t._id),
        examName: t.examId?.name || '',
        dailySlotDate: slot,
        isLiveNow,
        isUpcoming,
        isCompleted,
        isToday: slot === todayIst
      };
    };

    const enriched = seriesTests.map(enrich);
    const todayTests = enriched.filter(t => t.isToday || t.isLiveNow);
    const upcomingTests = enriched.filter(t => t.isUpcoming && !t.isToday);
    const completedTests = enriched.filter(t => t.isCompleted && !t.isToday).slice(-10).reverse();

    res.json({
      success: true,
      todayDateIst: todayIst,
      today: todayTests,
      upcoming: upcomingTests,
      completed: completedTests
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Helper: build authorized Official Answer Key response (real DB only, zero fake data)
async function sendOfficialAnswerKey(req, res, test) {
  if (!test) {
    return res.status(404).json({ success: false, error: 'Paper not found.' });
  }

  const now = new Date();
  const effectiveStart = test.liveStartDate || test.startAt || null;
  const effectiveEnd = test.liveEndDate || test.endAt || null;
  const isLiveType = test.type === 'live' || test.status === 'live' || test.isLive;
  const isUpcoming = Boolean(isLiveType && effectiveStart && now < new Date(effectiveStart));
  const isLiveNow = Boolean(isLiveType && effectiveStart && effectiveEnd && now >= new Date(effectiveStart) && now <= new Date(effectiveEnd));

  const isPrivileged = Boolean(
    req.user && (ADMIN_ROLES.includes(req.user.role) || req.user.role === 'TEACHER' || req.user.isEducatorVerified)
  );

  if ((isUpcoming || isLiveNow) && !isPrivileged) {
    return res.status(403).json({
      success: false,
      error: 'Answer key is locked while this live examination is upcoming or in progress. Teachers & Admins may unlock early.'
    });
  }

  let rawQuestions = Array.isArray(test.questionSnapshots) && test.questionSnapshots.length > 0
    ? test.questionSnapshots
    : [];

  if (rawQuestions.length === 0 && Array.isArray(test.questionIds) && test.questionIds.length > 0) {
    const qDocs = await Question.find({ _id: { $in: test.questionIds } }).lean();
    rawQuestions = qDocs;
  }

  const items = rawQuestions.map((q, idx) => ({
    number: idx + 1,
    id: String(q.id || q.questionId || q._id || `${test._id}_q_${idx}`),
    questionText: q.questionText || '',
    questionTextHi: q.questionTextHi || '',
    options: Array.isArray(q.options) ? q.options : [],
    correctAnswer: q.correctAnswer || '',
    explanation: q.explanation || '',
    explanationHi: q.explanationHi || '',
    subjectName: q.subjectName || '',
    positiveMarks: q.positiveMarks !== undefined ? q.positiveMarks : (test.positiveMarks ?? 1),
    negativeMarks: q.negativeMarks !== undefined ? q.negativeMarks : (test.negativeMarks ?? 0)
  }));

  return res.json({
    success: true,
    answerKey: {
      testId: String(test._id),
      paperCode: test.paperCode || String(test._id).slice(-6).toUpperCase(),
      title: test.title,
      examName: test.examId?.name || '',
      board: test.board || '',
      classLevel: test.classLevel || '',
      totalQuestions: items.length,
      totalMarks: test.totalMarks,
      duration: test.duration,
      positiveMarks: test.positiveMarks ?? 1,
      negativeMarks: test.negativeMarks ?? 0,
      questions: items
    }
  });
}

router.get('/by-code/:paperCode/answer-key', optionalAuth, async (req, res) => {
  try {
    const code = String(req.params.paperCode || '').trim().toUpperCase();
    if (!code || code.length < 4) {
      return res.status(400).json({ success: false, error: 'Valid paper code is required.' });
    }
    const test = await Test.findOne({ paperCode: code }).populate('examId', 'name shortName conductingBody').lean();
    return sendOfficialAnswerKey(req, res, test);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/:id/answer-key', optionalAuth, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, error: 'Invalid test ID.' });
    }
    const test = await Test.findById(req.params.id).populate('examId', 'name shortName conductingBody').lean();
    return sendOfficialAnswerKey(req, res, test);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Get single test with full questions for test engine (auth-aware, answer-protected, ZERO fake fallback)
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const testIdParam = String(req.params.id || '');
    if (!mongoose.Types.ObjectId.isValid(testIdParam)) {
      return res.status(404).json({
        success: false,
        error: 'Test not found. Please select a live published test from the server.'
      });
    }

    const test = await Test.findById(testIdParam)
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
          registeredCandidatesCount: test.registeredCandidatesCount || (Array.isArray(test.registeredUserIds) ? test.registeredUserIds.length : 0),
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
        const imgUrl = snap.imageUrl || snap.diagramUrl || snap.image || '';
        return {
          id: stableId,
          sectionId: snap.sectionId,
          sectionName: snap.sectionName,
          questionBankId: snap.questionId ? String(snap.questionId) : undefined,
          questionText: snap.questionText || '',
          questionTextHi: snap.questionTextHi || '',
          questionType: snap.questionType || 'single_choice',
          image: imgUrl,
          imageUrl: imgUrl,
          diagramUrl: imgUrl,
          columnA: Array.isArray(snap.columnA) ? snap.columnA : [],
          columnB: Array.isArray(snap.columnB) ? snap.columnB : [],
          matchPairs: Array.isArray(snap.matchPairs) ? snap.matchPairs : [],
          passage: snap.passage || '',
          passageHi: snap.passageHi || '',
          puzzleInfo: snap.puzzleInfo || '',
          direction: snap.direction || '',
          directionHi: snap.directionHi || '',
          blankAnswer: snap.blankAnswer || '',
          numericalRange: snap.numericalRange || null,
          options: rawOpts.map((opt, oIdx) => {
            if (typeof opt === 'string') {
              return {
                id: ['A','B','C','D','E','F'][oIdx] || String.fromCharCode(65 + oIdx),
                text: opt,
                textHi: opt,
                image: '',
                imageUrl: ''
              };
            }
            const optImg = opt?.image || opt?.imageUrl || '';
            return {
              id: opt?.id || ['A','B','C','D','E','F'][oIdx] || String.fromCharCode(65 + oIdx),
              text: opt?.text || '',
              textHi: opt?.textHi || opt?.text || '',
              image: optImg,
              imageUrl: optImg
            };
          }),
          correctAnswer: snap.correctAnswer,
          explanation: snap.explanation || '',
          explanationHi: snap.explanationHi || '',
          subjectName: snap.subjectName || 'Quantitative Aptitude',
          difficulty: snap.difficulty || 'medium',
          positiveMarks: snap.positiveMarks !== undefined ? snap.positiveMarks : (test.positiveMarks !== undefined ? test.positiveMarks : 1),
          negativeMarks: snap.negativeMarks !== undefined ? snap.negativeMarks : (test.negativeMarks !== undefined ? test.negativeMarks : 0)
        };
      });
    } else if (test.questionIds && test.questionIds.length > 0) {
      const populatedQuestions = await Question.find({ _id: { $in: test.questionIds } })
        .populate('subjectId', 'name')
        .lean();

      rawQuestions = populatedQuestions.map((q, idx) => {
        const rawOpts = Array.isArray(q.options) ? q.options : [];
        const imgUrl = q.imageUrl || q.diagramUrl || q.image || '';
        return {
          id: String(q._id || `${test._id}_q_${idx}`),
          questionBankId: String(q._id),
          questionText: q.questionText || '',
          questionTextHi: q.questionTextHi || '',
          questionType: q.questionType || 'single_choice',
          image: imgUrl,
          imageUrl: imgUrl,
          diagramUrl: imgUrl,
          columnA: Array.isArray(q.columnA) ? q.columnA : [],
          columnB: Array.isArray(q.columnB) ? q.columnB : [],
          matchPairs: Array.isArray(q.matchPairs) ? q.matchPairs : [],
          passage: q.passage || '',
          passageHi: q.passageHi || '',
          puzzleInfo: q.puzzleInfo || '',
          direction: q.direction || '',
          directionHi: q.directionHi || '',
          blankAnswer: q.blankAnswer || '',
          numericalRange: q.numericalRange || null,
          options: rawOpts.map((opt, oIdx) => {
            if (typeof opt === 'string') {
              return {
                id: ['A','B','C','D','E','F'][oIdx] || String.fromCharCode(65 + oIdx),
                text: opt,
                textHi: opt,
                image: '',
                imageUrl: ''
              };
            }
            const optImg = opt?.image || opt?.imageUrl || '';
            return {
              id: opt?.id || ['A','B','C','D','E','F'][oIdx] || String.fromCharCode(65 + oIdx),
              text: opt?.text || '',
              textHi: opt?.textHi || opt?.text || '',
              image: optImg,
              imageUrl: optImg
            };
          }),
          correctAnswer: q.correctAnswer,
          explanation: q.explanation || '',
          explanationHi: q.explanationHi || '',
          subjectName: q.subjectId?.name || 'General',
          difficulty: q.difficulty || 'medium',
          positiveMarks: test.positiveMarks !== undefined ? test.positiveMarks : 1,
          negativeMarks: test.negativeMarks !== undefined ? test.negativeMarks : 0
        };
      });
    }

    // Security: never expose correct answers/explanations during active CBT attempts or live tests
    const requestedAnswers = req.query.includeAnswers === 'true';
    const isAdminCaller = Boolean(req.user && ADMIN_ROLES.includes(req.user.role));
    const allowAnswers = isAdminCaller || (requestedAnswers && !isLiveNow && !isUpcoming);

    // Preserve all full mock test questions (stripping answer key unless explicitly authorized)
    const questions = rawQuestions.map((q, idx) => {
      const base = {
        ...q,
        id: q.id || `${test._id}_q_${idx}`
      };
      if (!allowAnswers) {
        delete base.correctAnswer;
        delete base.explanation;
        delete base.explanationHi;
        delete base.blankAnswer;
        delete base.matchPairs;
        delete base.numericalRange;
      }
      return base;
    });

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
            positiveMarks: q.positiveMarks !== undefined ? q.positiveMarks : (test.positiveMarks !== undefined ? test.positiveMarks : 1),
            negativeMarks: q.negativeMarks !== undefined ? q.negativeMarks : (test.negativeMarks !== undefined ? test.negativeMarks : 0)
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
          positiveMarks: test.positiveMarks !== undefined ? test.positiveMarks : 1,
          negativeMarks: test.negativeMarks !== undefined ? test.negativeMarks : 0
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
        description: (test.description && test.description.trim().length >= 15 && !test.description.includes('imported from') && !test.description.includes('.json')) ? test.description : generateDefaultInstructions({
          examName: test.examId?.name || test.title,
          title: test.title,
          duration: test.duration || 60,
          totalQuestions: questions.length || test.totalQuestions || 50,
          totalMarks: test.totalMarks || (questions.length * (test.positiveMarks || 1)),
          positiveMarks: test.positiveMarks !== undefined ? test.positiveMarks : 1,
          negativeMarks: test.negativeMarks !== undefined ? test.negativeMarks : 0,
          type: test.type,
          conductingBody: test.examId?.conductingBody
        }),
        startAt: effectiveStart,
        endAt: effectiveEnd,
        liveStartDate: effectiveStart,
        liveEndDate: effectiveEnd,
        registeredCandidatesCount: test.registeredCandidatesCount || (Array.isArray(test.registeredUserIds) ? test.registeredUserIds.length : 0),
        durationMinutes: test.duration || 60,
        positiveMarks: test.positiveMarks !== undefined ? test.positiveMarks : 1,
        negativeMarks: test.negativeMarks !== undefined ? test.negativeMarks : 0,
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
router.post('/:id/register', optionalAuth, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, error: 'Invalid test ID.' });
    }
    const candidateId = req.user?._id ? String(req.user._id) : (mongoose.Types.ObjectId.isValid(req.body?.userId) ? String(req.body.userId) : null);
    if (!candidateId) {
      return res.status(401).json({ success: false, error: 'Please sign in to register for this live test.' });
    }

    const test = await Test.findByIdAndUpdate(
      req.params.id,
      { $addToSet: { registeredUserIds: candidateId } },
      { new: true }
    );
    if (!test) {
      return res.status(404).json({ success: false, error: 'Test not found' });
    }

    const accurateCount = Array.isArray(test.registeredUserIds) ? test.registeredUserIds.length : 0;
    if (test.registeredCandidatesCount !== accurateCount) {
      test.registeredCandidatesCount = accurateCount;
      await test.save();
    }

    res.json({
      success: true,
      message: 'Hall Ticket Issued! You are successfully registered for this Live Mega Mock.',
      registeredCount: accurateCount,
      isRegistered: true,
      startAt: test.liveStartDate || test.startAt,
      endAt: test.liveEndDate || test.endAt
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── Custom Topic Instant Test Generator (Up to 50 Bilingual MCQs) ──
// Uses existing DB questions first, then generates remaining MCQs with open-weights Llama 3.3 70B (Groq) / Gemini 2.0 Flash
const topicGenBuckets = new Map();
const checkTopicGenLimit = (key) => {
  const now = Date.now();
  const windowMs = 15 * 60 * 1000;
  const maxReqs = 6;
  const rec = topicGenBuckets.get(key) || [];
  const fresh = rec.filter((t) => now - t < windowMs);
  if (fresh.length >= maxReqs) return false;
  fresh.push(now);
  topicGenBuckets.set(key, fresh);
  if (topicGenBuckets.size > 5000) {
    const first = topicGenBuckets.keys().next().value;
    if (first) topicGenBuckets.delete(first);
  }
  return true;
};

async function generateMcqChunkWithAi({ topic, count, difficulty, language, examLabel, avoidStems }) {
  const langRule =
    language === 'hi'
      ? 'Write questionText, options text, and explanation in natural Hindi (Devanagari), AND also fill questionTextHi, textHi, explanationHi.'
      : language === 'en'
        ? 'Write questionText, options text, and explanation in clear English. Keep Hindi fields empty string if unneeded.'
        : 'Write clear English in questionText/text/explanation AND accurate Hindi (Devanagari) in questionTextHi/textHi/explanationHi.';

  const avoidSnippet = avoidStems.length > 0 ? `Avoid repeating these topics/questions:\n- ${avoidStems.slice(-15).join('\n- ')}` : '';
  const prompt = [
    `Generate EXACTLY ${count} high-accuracy, exam-ready multiple choice questions (MCQs) on: "${topic}"${examLabel ? ` tailored for ${examLabel}` : ''}.`,
    `Difficulty: ${difficulty === 'mixed' ? '30% easy, 50% medium, 20% hard' : difficulty}.`,
    langRule,
    avoidSnippet,
    'Return ONLY a valid JSON array (no markdown fences, no commentary). Each item MUST follow this schema:',
    '[{"questionText":"...","questionTextHi":"...","options":[{"id":"A","text":"...","textHi":"..."},{"id":"B","text":"...","textHi":"..."},{"id":"C","text":"...","textHi":"..."},{"id":"D","text":"...","textHi":"..."}],"correctAnswer":"A|B|C|D","explanation":"...","explanationHi":"...","difficulty":"easy|medium|hard"}]',
  ].filter(Boolean).join('\n');

  const tryParseArray = (raw) => {
    const txt = String(raw || '').trim();
    const start = txt.indexOf('[');
    const end = txt.lastIndexOf(']');
    if (start === -1 || end === -1 || end <= start) return [];
    try {
      const arr = JSON.parse(txt.slice(start, end + 1));
      if (!Array.isArray(arr)) return [];
      return arr
        .filter((q) => q && q.questionText && Array.isArray(q.options) && q.options.length >= 2)
        .map((q, i) => {
          const normOpts = q.options.slice(0, 4).map((o, oi) => ({
            id: ['A', 'B', 'C', 'D'][oi] || String(o.id || 'A').toUpperCase(),
            text: String(o.text || '').trim(),
            textHi: String(o.textHi || '').trim(),
          })).filter((o) => o.text);
          const ansRaw = String(q.correctAnswer || 'A').toUpperCase().replace(/[^A-D]/g, '');
          const correct = normOpts.some((o) => o.id === ansRaw) ? ansRaw : normOpts[0]?.id || 'A';
          return {
            id: `ai_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`,
            questionText: String(q.questionText).trim(),
            questionTextHi: String(q.questionTextHi || '').trim(),
            questionType: 'single_choice',
            options: normOpts,
            correctAnswer: correct,
            correctOptionId: correct,
            explanation: String(q.explanation || 'Step-by-step concept check.').trim(),
            explanationHi: String(q.explanationHi || '').trim(),
            difficulty: ['easy', 'medium', 'hard'].includes(q.difficulty) ? q.difficulty : 'medium',
            marks: 2,
            negativeMarks: 0.5,
          };
        });
    } catch {
      return [];
    }
  };

  // 1. Open-weights Llama 3.3 70B via Groq (blazing fast)
  if (process.env.GROQ_API_KEY) {
    try {
      const resp = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${String(process.env.GROQ_API_KEY).trim()}`,
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          temperature: 0.4,
          max_tokens: 4000,
          messages: [
            { role: 'system', content: 'You are an expert Indian exam paper setter. Output strictly a JSON array only.' },
            { role: 'user', content: prompt },
          ],
        }),
        signal: AbortSignal.timeout(25000),
      });
      if (resp.ok) {
        const data = await resp.json();
        const parsed = tryParseArray(data?.choices?.[0]?.message?.content);
        if (parsed.length > 0) return parsed;
      }
    } catch (_) {}
  }

  // 2. Fallback: Gemini 2.0 Flash
  if (process.env.GEMINI_API_KEY) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(String(process.env.GEMINI_API_KEY).trim())}`;
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.4, maxOutputTokens: 4500 },
        }),
        signal: AbortSignal.timeout(25000),
      });
      if (resp.ok) {
        const data = await resp.json();
        const parsed = tryParseArray(data?.candidates?.[0]?.content?.parts?.[0]?.text);
        if (parsed.length > 0) return parsed;
      }
    } catch (_) {}
  }

  return [];
}

router.post('/generate-topic-drill', optionalAuth, async (req, res) => {
  try {
    const rateKey = req.user?._id ? `u:${req.user._id}` : `ip:${req.ip || 'anon'}`;
    if (!checkTopicGenLimit(rateKey)) {
      return res.status(429).json({
        success: false,
        error: 'Rate limit reached (max 6 custom AI tests per 15 minutes). Please try again shortly.'
      });
    }

    const topic = String(req.body?.topic || '').trim().slice(0, 120);
    if (topic.length < 2) {
      return res.status(400).json({ success: false, error: 'Please enter a valid topic name (min 2 characters).' });
    }
    const requestedCount = Math.min(50, Math.max(5, parseInt(req.body?.questionCount, 10) || 15));
    const difficulty = ['easy', 'medium', 'hard', 'mixed'].includes(req.body?.difficulty) ? req.body.difficulty : 'mixed';
    const language = ['en', 'hi', 'both'].includes(req.body?.language) ? req.body.language : 'both';
    const examId = req.body?.examId && mongoose.Types.ObjectId.isValid(req.body.examId) ? req.body.examId : null;
    const examLabel = String(req.body?.examLabel || '').trim().slice(0, 80);

    // 1. Pull real matching published questions from DB first
    const safeRx = new RegExp(topic.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const dbFilter = {
      status: { $ne: 'archived' },
      $or: [{ topic: safeRx }, { questionText: safeRx }, { questionTextHi: safeRx }]
    };
    if (difficulty !== 'mixed') dbFilter.difficulty = difficulty;
    if (examId) dbFilter.examIds = examId;

    let dbMatches = await Question.find(dbFilter).limit(requestedCount).lean();
    if (dbMatches.length === 0 && examId) {
      delete dbFilter.examIds;
      dbMatches = await Question.find(dbFilter).limit(Math.min(10, requestedCount)).lean();
    }

    const collected = dbMatches.map((q) => ({
      id: String(q._id),
      questionText: q.questionText,
      questionTextHi: q.questionTextHi || '',
      questionType: q.questionType || 'single_choice',
      options: q.options || [],
      correctAnswer: q.correctAnswer,
      correctOptionId: q.correctAnswer,
      explanation: q.explanation || '',
      explanationHi: q.explanationHi || '',
      difficulty: q.difficulty || 'medium',
      marks: q.marks || 2,
      negativeMarks: q.negativeMarks ?? 0.5,
    }));

    // 2. Generate remaining count in safe chunks of up to 15 MCQs via open-weights Llama / Gemini
    let remaining = requestedCount - collected.length;
    const seenStems = new Set(collected.map((q) => q.questionText.toLowerCase().trim()));
    let rounds = 0;

    while (remaining > 0 && rounds < 4) {
      rounds++;
      const chunkSize = Math.min(15, remaining);
      const batch = await generateMcqChunkWithAi({
        topic,
        count: chunkSize,
        difficulty,
        language,
        examLabel,
        avoidStems: Array.from(seenStems),
      });
      if (batch.length === 0) break;
      for (const q of batch) {
        const key = q.questionText.toLowerCase().trim();
        if (seenStems.has(key)) continue;
        seenStems.add(key);
        collected.push(q);
        if (collected.length >= requestedCount) break;
      }
      remaining = requestedCount - collected.length;
    }

    if (collected.length === 0) {
      return res.status(503).json({
        success: false,
        error: 'Could not generate questions for this topic right now. Please try a simpler topic or retry.'
      });
    }

    const testId = `custom_topic_${Date.now()}`;
    const durationMin = Math.max(10, Math.round(collected.length * 1.1));
    const totalMarks = collected.length * 2;

    res.json({
      success: true,
      fromBank: dbMatches.length,
      generatedByAi: Math.max(0, collected.length - dbMatches.length),
      test: {
        id: testId,
        _id: testId,
        title: `Custom Practice: ${topic} (${collected.length} Qs)`,
        description: `Instant AI + Question Bank practice test on ${topic}.`,
        type: 'topic_drill',
        mode: 'online_cbt',
        duration: durationMin,
        totalMarks,
        totalQuestions: collected.length,
        positiveMarks: 2,
        negativeMarks: 0.5,
        isFree: true,
        sections: [{
          id: 'sec_topic_1',
          name: topic,
          questionIds: collected.map((q) => q.id),
          positiveMarks: 2,
          negativeMarks: 0.5,
        }],
      },
      questions: collected,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
