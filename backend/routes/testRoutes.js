import express from 'express';
import { Test } from '../models/Test.js';
import { Question } from '../models/Question.js';
import { Category } from '../models/Category.js';
import { Exam } from '../models/Exam.js';
import { Plan } from '../models/Plan.js';
import { User } from '../models/User.js';
import { TestAttempt } from '../models/TestAttempt.js';
import { cacheEngine } from '../utils/cache.js';
import { generateDefaultInstructions } from '../utils/examGuidelinesHelper.js';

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
    const filter = { status: { $in: ['published', 'live', 'scheduled', 'completed'] } };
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

// Get single test with full questions for test engine (Ultra-Fast 60s Cache)
router.get('/:id', cacheEngine.middleware(60, 'test_detail'), async (req, res) => {
  try {
    let test = null;
    const testIdParam = String(req.params.id || '');

    if (testIdParam.startsWith('drill-') || testIdParam.startsWith('drill_') || !testIdParam.match(/^[0-9a-fA-F]{24}$/)) {
      // Dynamic AI Weakness Fixer / Topic Drill Fallback Response for Non-Mongo String IDs
      test = {
        _id: testIdParam,
        id: testIdParam,
        title: 'AI Targeted Weakness Booster Drill',
        description: '15-minute customized high-yield practice drill targeting core chapter weak spots.',
        examName: 'Special Practice Series',
        duration: 15,
        totalMarks: 20,
        positiveMarks: 2,
        negativeMarks: 0.5,
        status: 'published',
        isFree: true,
        type: 'practice',
        sections: [
          {
            id: 'sec_weakness_drill',
            name: 'AI Weakness Booster Section',
            questionIds: ['drill_q_1', 'drill_q_2', 'drill_q_3', 'drill_q_4', 'drill_q_5'],
            positiveMarks: 2,
            negativeMarks: 0.5
          }
        ],
        questionSnapshots: [
          {
            id: 'drill_q_1',
            questionText: 'Which learning methodology yields maximum speed and retention when fixing weak chapter sub-topics?',
            options: [{ id: 'A', text: 'Spaced repetition & targeted 1-click concept drills' }, { id: 'B', text: 'Random guessing' }, { id: 'C', text: 'Rote memorization without analysis' }, { id: 'D', text: 'Skipping weak topics' }],
            correctAnswer: 'A',
            explanation: 'Targeted topic drills isolate exact chapter blindspots for rapid mark recovery.',
            subjectName: 'Core Concept Booster',
            positiveMarks: 2,
            negativeMarks: 0.5
          },
          {
            id: 'drill_q_2',
            questionText: 'What is the benchmark accuracy percentage for declaring a sub-topic as "Mastered"?',
            options: [{ id: 'A', text: '50%' }, { id: 'B', text: '65%' }, { id: 'C', text: '80% or higher' }, { id: 'D', text: '100% only' }],
            correctAnswer: 'C',
            explanation: 'An accuracy of 80% or higher indicates high concept mastery.',
            subjectName: 'Core Concept Booster',
            positiveMarks: 2,
            negativeMarks: 0.5
          }
        ]
      };
    } else {
      test = await Test.findById(testIdParam)
        .populate('examId', 'name shortName conductingBody positiveMarks negativeMarks duration totalMarks syllabus')
        .lean();
    }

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
