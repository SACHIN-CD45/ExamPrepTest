import express from 'express';
import crypto from 'crypto';
import mongoose from 'mongoose';
import multer from 'multer';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { Category } from '../models/Category.js';
import { State } from '../models/State.js';
import { Qualification } from '../models/Qualification.js';
import { Subject } from '../models/Subject.js';
import { Chapter } from '../models/Chapter.js';
import { Topic } from '../models/Topic.js';
import { Exam } from '../models/Exam.js';
import { Question } from '../models/Question.js';
import { Test } from '../models/Test.js';
import { TestAttempt } from '../models/TestAttempt.js';
import { Note } from '../models/Note.js';
import { Notification } from '../models/Notification.js';
import { ImportJob } from '../models/ImportJob.js';
import { AuditLog } from '../models/AuditLog.js';
import { Banner } from '../models/Banner.js';
import { SubscriptionRequest } from '../models/SubscriptionRequest.js';
import { Plan } from '../models/Plan.js';
import { Course } from '../models/Course.js';
import { VideoLecture } from '../models/VideoLecture.js';
import { Enrollment } from '../models/Enrollment.js';
import { StaffTask } from '../models/StaffTask.js';
import { protectAdmin, requireRole, ADMIN_ROLES } from '../middleware/authMiddleware.js';
import { logAdminAction } from '../utils/auditLogger.js';
import { io } from '../server.js';
import { PreparationGroup } from '../models/PreparationGroup.js';
import { generateDefaultInstructions } from '../utils/examGuidelinesHelper.js';
import { generateAIPaper } from '../utils/aiPaperSetterEngine.js';
import { cacheEngine } from '../utils/cache.js';
import { normalizeSingleQuestion } from '../utils/questionNormalizer.js';
import { autoTranslateQuestion, autoTranslateQuestionsBatch, hasHindiScript } from '../utils/autoTranslator.js';
import { computeExactFingerprint, computeFuzzyTextFingerprint, checkQuestionDuplicates } from '../utils/questionFingerprint.js';
import { verifyQuestionsBatch, verifySingleQuestionAnswer } from '../utils/answerVerifier.js';

const escapeRegexAdmin = (str = '') => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const router = express.Router();
const upload = multer({ limits: { fileSize: 10 * 1024 * 1024 } }); // 10MB limit

// Apply protectAdmin to all admin routes
router.use(protectAdmin);

/* ==========================================================================
   1. REAL ADMIN DASHBOARD AGGREGATIONS
   ========================================================================== */
router.get('/dashboard/stats', async (req, res) => {
  try {
    const [
      totalStudents,
      activeStudents,
      proStudents,
      totalCategories,
      totalExams,
      totalSubjects,
      totalQuestions,
      totalMockTests,
      totalLiveTests,
      totalAttempts,
      publishedTests,
      scheduledTests,
      currentlyLiveTests,
      allSubscriptionRequests,
      allCategories,
      allTests,
      allExams,
      totalCourses,
      publishedCourses,
      totalVideoLectures,
      freeCourseJoins,
      paidCourseJoins,
      adminGrantJoins,
      staffCount,
      openTasksCount,
      pendingPaymentsCount,
      approvedPaymentsCount,
      newUsersToday
    ] = await Promise.all([
      User.countDocuments({ role: 'STUDENT' }),
      User.countDocuments({ role: 'STUDENT', status: 'active' }),
      User.countDocuments({
        $or: [
          { 'subscription.status': { $in: ['pro', 'active'] } },
          { isPro: true }
        ]
      }),
      Category.countDocuments({ isActive: true }),
      Exam.countDocuments({ status: { $ne: 'archived' } }),
      Subject.countDocuments({ isActive: true }),
      Question.countDocuments({ status: { $ne: 'archived' } }),
      Test.countDocuments({ status: { $ne: 'archived' } }),
      Test.countDocuments({ type: 'live', status: { $ne: 'archived' } }),
      TestAttempt.countDocuments(),
      Test.countDocuments({ status: { $in: ['published', 'live', 'active'] } }),
      Test.countDocuments({ status: 'scheduled' }),
      Test.countDocuments({ status: 'live' }),
      SubscriptionRequest.find().lean(),
      Category.find().sort({ sortOrder: 1, name: 1 }).lean(),
      Test.find({ status: { $ne: 'archived' } }).select('title examId examName categoryIds status isFree requiresPass').lean(),
      Exam.find({ status: { $ne: 'archived' } }).select('name categoryIds conductingBody').lean(),
      Course.countDocuments(),
      Course.countDocuments({ isPublished: true }),
      VideoLecture.countDocuments({ isPublished: { $ne: false } }),
      Enrollment.countDocuments({ enrollmentType: 'free', status: 'active' }),
      Enrollment.countDocuments({ enrollmentType: 'paid', status: 'active' }),
      Enrollment.countDocuments({ enrollmentType: 'admin_grant', status: 'active' }),
      User.countDocuments({ role: { $in: ADMIN_ROLES } }),
      StaffTask.countDocuments({ status: { $ne: 'DONE' } }),
      SubscriptionRequest.countDocuments({ status: 'pending' }),
      SubscriptionRequest.countDocuments({ status: 'approved' }),
      User.countDocuments({ role: 'STUDENT', createdAt: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) } })
    ]);

    // Financial & Revenue Aggregation
    let totalEarnings = 0;
    let monthEarnings = 0;
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    allSubscriptionRequests.forEach(reqItem => {
      if (reqItem.status === 'approved') {
        const amt = reqItem.finalAmount || 0;
        totalEarnings += amt;
        const d = new Date(reqItem.createdAt);
        if (d.getMonth() === currentMonth && d.getFullYear() === currentYear) {
          monthEarnings += amt;
        }
      }
    });

    // Real active student count (no fabricated floor)
    const liveUsersCount = activeStudents;

    // Category-wise Mock Test & Syllabus Distribution (including inactive categories for control visibility)
    const examCatMap = {};
    allExams.forEach(e => {
      examCatMap[e._id.toString()] = (e.categoryIds || []).map(c => c.toString());
    });

    const categoryDistribution = allCategories.map(cat => {
      const catIdStr = cat._id.toString();
      const matchingTests = allTests.filter(t => {
        const direct = (t.categoryIds || []).some(c => c.toString() === catIdStr);
        const inherited = t.examId && examCatMap[t.examId.toString()] && examCatMap[t.examId.toString()].includes(catIdStr);
        const nameMatch = (t.title + ' ' + (t.examName || '')).toLowerCase().includes(cat.name.toLowerCase().split(' ')[0]);
        return direct || inherited || nameMatch;
      });

      const matchingExams = allExams.filter(e => {
        const direct = (e.categoryIds || []).some(c => c.toString() === catIdStr);
        const nameMatch = e.name.toLowerCase().includes(cat.name.toLowerCase().split(' ')[0]);
        return direct || nameMatch;
      });

      return {
        categoryId: cat._id,
        name: cat.name,
        slug: cat.slug || '',
        isActive: cat.isActive !== false,
        type: cat.type || 'custom',
        testsCount: matchingTests.length,
        freeTestsCount: matchingTests.filter(t => t.isFree !== false).length,
        premiumTestsCount: matchingTests.filter(t => t.isFree === false).length,
        examsCount: matchingExams.length
      };
    }).sort((a, b) => b.testsCount - a.testsCount);

    // Monthly Traffic & Candidate Registrations Chart (Last 6 Months — 100% Real MongoDB Counts)
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setDate(1);
    sixMonthsAgo.setHours(0, 0, 0, 0);
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);

    const [monthlyUsersAgg, monthlyAttemptsAgg] = await Promise.all([
      User.aggregate([
        { $match: { createdAt: { $gte: sixMonthsAgo }, role: { $in: ['STUDENT', 'student'] } } },
        { $group: { _id: { y: { $year: '$createdAt' }, m: { $month: '$createdAt' } }, count: { $sum: 1 } } }
      ]),
      TestAttempt.aggregate([
        { $match: { createdAt: { $gte: sixMonthsAgo } } },
        { $group: { _id: { y: { $year: '$createdAt' }, m: { $month: '$createdAt' } }, count: { $sum: 1 } } }
      ])
    ]);

    const userMonthMap = Object.fromEntries(monthlyUsersAgg.map(x => [`${x._id.y}-${x._id.m}`, x.count]));
    const attemptMonthMap = Object.fromEntries(monthlyAttemptsAgg.map(x => [`${x._id.y}-${x._id.m}`, x.count]));

    const monthlyTrafficChart = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setDate(1);
      d.setMonth(d.getMonth() - i);
      const key = `${d.getFullYear()}-${d.getMonth() + 1}`;
      const mName = monthNames[d.getMonth()];
      const yr = d.getFullYear().toString().slice(-2);
      monthlyTrafficChart.push({
        month: `${mName} '${yr}`,
        candidates: userMonthMap[key] || 0,
        testAttempts: attemptMonthMap[key] || 0,
        pageviews: 0
      });
    }

    // Monthly Revenue Chart
    const monthlyRevenueChart = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const mName = monthNames[d.getMonth()];
      const yr = d.getFullYear().toString().slice(-2);
      const mRev = allSubscriptionRequests
        .filter(r => {
          if (r.status !== 'approved') return false;
          const rd = new Date(r.createdAt);
          return rd.getMonth() === d.getMonth() && rd.getFullYear() === d.getFullYear();
        })
        .reduce((sum, r) => sum + (r.finalAmount || 0), 0);
      
      monthlyRevenueChart.push({
        month: `${mName} '${yr}`,
        revenue: mRev,
        subscribers: proStudents
      });
    }

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const attemptsChart = await TestAttempt.aggregate([
      { $match: { createdAt: { $gte: sevenDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          attempts: { $sum: 1 },
          avgScore: { $avg: "$score" }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    const examDistribution = await TestAttempt.aggregate([
      {
        $group: {
          _id: "$examName",
          attempts: { $sum: 1 },
          candidates: { $addToSet: "$userId" }
        }
      },
      {
        $project: {
          name: "$_id",
          attempts: 1,
          students: { $size: "$candidates" }
        }
      },
      { $limit: 6 }
    ]);

    const recentLogs = await AuditLog.find().sort({ createdAt: -1 }).limit(5);

    res.json({
      success: true,
      stats: {
        totalStudents,
        activeStudents,
        proStudents,
        liveUsersCount,
        totalEarnings,
        monthEarnings,
        totalCategories,
        totalExams,
        totalSubjects,
        totalQuestions,
        totalMockTests,
        totalLiveTests,
        totalAttempts,
        publishedTests,
        scheduledTests,
        currentlyLiveTests,
        totalCourses,
        publishedCourses,
        totalVideoLectures,
        freeCourseJoins,
        paidCourseJoins,
        adminGrantJoins,
        totalEnrollments: freeCourseJoins + paidCourseJoins + adminGrantJoins,
        staffCount,
        openTasksCount,
        pendingPaymentsCount,
        approvedPaymentsCount,
        newUsersToday
      },
      categoryDistribution,
      charts: {
        attemptsChart,
        examDistribution,
        monthlyTrafficChart,
        monthlyRevenueChart
      },
      recentLogs
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/* ==========================================================================
   2. CATEGORY HIERARCHY CMS
   ========================================================================== */
router.get('/categories', async (req, res) => {
  try {
    const categories = await Category.find().sort({ sortOrder: 1, name: 1 });
    res.json({ success: true, count: categories.length, categories });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/categories', async (req, res) => {
  try {
    const { name, slug, parentId, type, level, sortOrder, icon, description, board, classStandard, stream } = req.body;
    const cleanName = String(name || '').trim();
    if (!cleanName) {
      return res.status(400).json({ success: false, error: 'Category name is required.' });
    }
    const generatedSlug = String(slug || cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')).trim();
    const sanitizedParentId = (parentId && parentId !== 'null') ? parentId : null;

    // Duplicate prevention check (case-insensitive name or slug)
    const existingCat = await Category.findOne({
      $or: [
        { slug: generatedSlug },
        { name: { $regex: new RegExp(`^${escapeRegexAdmin(cleanName)}$`, 'i') }, parentId: sanitizedParentId }
      ]
    });
    if (existingCat) {
      return res.status(409).json({
        success: false,
        error: `Category "${cleanName}" already exists (using existing record prevents duplicates).`,
        category: existingCat
      });
    }

    const category = await Category.create({
      name: cleanName,
      slug: generatedSlug,
      parentId: sanitizedParentId,
      type: type || 'central',
      level: level || 1,
      sortOrder: sortOrder || 1,
      icon: icon || 'Folder',
      description: description || '',
      board: board || '',
      classStandard: classStandard || '',
      stream: stream || '',
      isActive: true
    });

    // Clear caches so website and dynamic sitemap update instantly
    cacheEngine.del('categories');
    cacheEngine.del('categories-tree');
    cacheEngine.del('categories-roots');
    cacheEngine.del('sitemap_xml');
    cacheEngine.delPattern('*hierarchy*');

    await logAdminAction(req, 'CREATE_CATEGORY', 'CATEGORY', category._id, { name, slug: generatedSlug });
    res.status(201).json({ success: true, category });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// 1-Click Senior EdTech School Ecosystem Builder (Class 9-12, CBSE, Bihar Board, UP Board, Streams)
router.post('/categories/seed-school-ecosystem', async (req, res) => {
  try {
    // 1. Root Category: School Education
    let rootSchool = await Category.findOne({ slug: 'school' });
    if (!rootSchool) {
      rootSchool = await Category.create({
        name: 'School Education & Boards',
        slug: 'school',
        parentId: null,
        type: 'schooling',
        level: 1,
        sortOrder: 1,
        icon: 'School',
        description: 'Comprehensive K-12 education, national & state boards, chapter-wise MCQs and board exams.',
        isActive: true
      });
    }

    // 2. Class Levels
    const classConfigs = [
      {
        name: 'Class 9th (Foundations & NCERT)',
        slug: 'class-9th',
        classStandard: 'Class 9',
        sortOrder: 1,
        description: 'Class 9th foundational concepts, NCERT chapter tests for Science, Maths, Social Science & Hindi/English.',
        boards: ['CBSE Board', 'Bihar Board (BSEB)', 'UP Board (UPMSP)', 'State Board']
      },
      {
        name: 'Class 10th (Matric Board Exams)',
        slug: 'class-10th-matric',
        classStandard: 'Class 10',
        sortOrder: 2,
        description: 'Class 10th Board Exam blueprint, matric question banks, 50-question OMR tests and model papers.',
        boards: ['CBSE Board', 'Bihar Board (BSEB)', 'UP Board (UPMSP)', 'ICSE Board', 'State Board']
      },
      {
        name: 'Class 11th (Stream Foundation)',
        slug: 'class-11th',
        classStandard: 'Class 11',
        sortOrder: 3,
        description: 'Class 11th stream selection, fundamental theories & competitive base (NEET/JEE foundation).',
        streams: ['Science (PCM)', 'Science (PCB)', 'Commerce', 'Arts & Humanities']
      },
      {
        name: 'Class 12th (Inter / Senior Boards)',
        slug: 'class-12th-inter',
        classStandard: 'Class 12',
        sortOrder: 4,
        description: 'Class 12th Board examinations, Bihar Inter, CBSE Class 12, previous 10 years papers and mock series.',
        streams: ['Science (PCM)', 'Science (PCB)', 'Commerce', 'Arts & Humanities']
      }
    ];

    const createdNodes = [];

    for (const cfg of classConfigs) {
      let classNode = await Category.findOne({ slug: cfg.slug });
      if (!classNode) {
        classNode = await Category.create({
          name: cfg.name,
          slug: cfg.slug,
          parentId: rootSchool._id,
          type: 'schooling',
          level: 2,
          sortOrder: cfg.sortOrder,
          icon: 'BookOpen',
          classStandard: cfg.classStandard,
          description: cfg.description,
          isActive: true
        });
      }
      createdNodes.push(classNode);

      // Create Boards under Class 9 / 10
      if (cfg.boards) {
        for (let bIdx = 0; bIdx < cfg.boards.length; bIdx++) {
          const boardName = cfg.boards[bIdx];
          const bSlug = `${cfg.slug}-${boardName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
          let boardNode = await Category.findOne({ slug: bSlug });
          if (!boardNode) {
            boardNode = await Category.create({
              name: `${boardName} - ${cfg.classStandard}`,
              slug: bSlug,
              parentId: classNode._id,
              type: 'schooling',
              level: 3,
              sortOrder: bIdx + 1,
              board: boardName,
              classStandard: cfg.classStandard,
              description: `Official syllabus, chapter-wise MCQs and mock papers for ${boardName} ${cfg.classStandard}.`,
              isActive: true
            });
            createdNodes.push(boardNode);
          }
        }
      }

      // Create Streams under Class 11 / 12
      if (cfg.streams) {
        for (let sIdx = 0; sIdx < cfg.streams.length; sIdx++) {
          const streamName = cfg.streams[sIdx];
          const sSlug = `${cfg.slug}-${streamName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
          let streamNode = await Category.findOne({ slug: sSlug });
          if (!streamNode) {
            streamNode = await Category.create({
              name: `${cfg.classStandard} - ${streamName}`,
              slug: sSlug,
              parentId: classNode._id,
              type: 'schooling',
              level: 3,
              sortOrder: sIdx + 1,
              stream: streamName,
              classStandard: cfg.classStandard,
              description: `Core subjects, mock tests and study notes for ${cfg.classStandard} ${streamName}.`,
              isActive: true
            });
            createdNodes.push(streamNode);
          }
        }
      }
    }

    cacheEngine.del('categories');
    cacheEngine.del('categories-tree');
    cacheEngine.del('categories-roots');
    cacheEngine.del('sitemap_xml');

    res.json({
      success: true,
      message: 'School ecosystem (Class 9-12 with CBSE, Bihar Board, UP Board, and Streams) provisioned successfully!',
      nodesCount: createdNodes.length
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.patch('/categories/:id', async (req, res) => {
  try {
    const updates = { ...req.body };
    if (updates.parentId === '' || updates.parentId === 'null') {
      updates.parentId = null;
    }

    const category = await Category.findByIdAndUpdate(req.params.id, updates, { new: true });
    if (!category) return res.status(404).json({ success: false, error: 'Category not found' });

    cacheEngine.del('categories');
    cacheEngine.del('categories-tree');
    cacheEngine.del('categories-roots');
    cacheEngine.del('sitemap_xml');
    cacheEngine.delPattern('*hierarchy*');

    await logAdminAction(req, 'UPDATE_CATEGORY', 'CATEGORY', category._id, req.body);
    res.json({ success: true, category });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.delete('/categories/:id', async (req, res) => {
  try {
    const categoryId = req.params.id;

    // Recursively collect target category and all descendant child categories
    const collectDescendants = async (parentId) => {
      const children = await Category.find({ parentId }).lean();
      let ids = [parentId];
      for (const child of children) {
        const childDescendants = await collectDescendants(child._id);
        ids = ids.concat(childDescendants);
      }
      return ids;
    };

    const allIds = await collectDescendants(categoryId);

    // 1. Cleanly unlink these category IDs from all Exams
    const examUpdate = await Exam.updateMany(
      { categoryIds: { $in: allIds } },
      { $pull: { categoryIds: { $in: allIds } } }
    );

    // 2. Cleanly unlink from all Tests
    const testUpdate = await Test.updateMany(
      { categoryIds: { $in: allIds } },
      { $pull: { categoryIds: { $in: allIds } } }
    );

    // 3. Cleanly unlink from all Questions
    const questionUpdate = await Question.updateMany(
      { categoryIds: { $in: allIds } },
      { $pull: { categoryIds: { $in: allIds } } }
    );

    // 4. Cleanly unlink from all Notes
    const noteUpdate = await Note.updateMany(
      { categoryIds: { $in: allIds } },
      { $pull: { categoryIds: { $in: allIds } } }
    );

    // 5. Delete orphaned Preparation Groups linked to these categories
    await PreparationGroup.deleteMany({ categoryId: { $in: allIds } });

    // 6. Delete all collected categories
    const deleteResult = await Category.deleteMany({ _id: { $in: allIds } });

    // 6. Invalidate all category and hierarchy caches including live sitemap
    cacheEngine.del('categories');
    cacheEngine.del('categories-tree');
    cacheEngine.del('categories-roots');
    cacheEngine.del('sitemap_xml');
    cacheEngine.delPattern('*categories*');
    cacheEngine.delPattern('*hierarchy*');
    cacheEngine.delPattern('*exams*');

    await logAdminAction(req, 'DELETE_CATEGORY_CASCADE', 'CATEGORY', categoryId, {
      deletedCategoriesCount: allIds.length,
      unlinkedExamsCount: examUpdate.modifiedCount,
      unlinkedTestsCount: testUpdate.modifiedCount
    });

    res.json({
      success: true,
      message: `Category and ${allIds.length - 1} sub-categories deleted successfully. Cleanly unlinked ${examUpdate.modifiedCount} exams.`,
      deletedCount: allIds.length
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

/* ==========================================================================
   3. STATE MASTER CMS
   ========================================================================== */
router.get('/states', async (req, res) => {
  try {
    const states = await State.find().sort({ name: 1 });
    res.json({ success: true, count: states.length, states });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/states', async (req, res) => {
  try {
    const { name, code, slug, type } = req.body;
    const state = await State.create({
      name,
      code: code.toUpperCase(),
      slug: slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      type: type || 'State',
      isActive: true
    });
    await logAdminAction(req, 'CREATE_STATE', 'STATE', state._id, { name, code });
    res.status(201).json({ success: true, state });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.patch('/states/:id', async (req, res) => {
  try {
    const state = await State.findByIdAndUpdate(req.params.id, req.body, { new: true });
    await logAdminAction(req, 'UPDATE_STATE', 'STATE', state._id, req.body);
    res.json({ success: true, state });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.delete('/states/:id', async (req, res) => {
  try {
    const stateId = req.params.id;
    const examCount = await Exam.countDocuments({ stateId });
    if (examCount > 0) {
      return res.status(400).json({
        success: false,
        error: `Cannot delete state. ${examCount} exams are linked to this state.`
      });
    }
    await State.findByIdAndDelete(stateId);
    await logAdminAction(req, 'DELETE_STATE', 'STATE', stateId);
    res.json({ success: true, message: 'State deleted successfully' });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

/* ==========================================================================
   4. QUALIFICATIONS CMS
   ========================================================================== */
router.get('/qualifications', async (req, res) => {
  try {
    const qualifications = await Qualification.find().sort({ sortOrder: 1, name: 1 });
    res.json({ success: true, count: qualifications.length, qualifications });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/qualifications', async (req, res) => {
  try {
    const { name, slug, description, sortOrder } = req.body;
    const qualification = await Qualification.create({
      name,
      slug: slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      description: description || '',
      sortOrder: sortOrder || 1,
      isActive: true
    });
    await logAdminAction(req, 'CREATE_QUALIFICATION', 'QUALIFICATION', qualification._id, { name });
    res.status(201).json({ success: true, qualification });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.patch('/qualifications/:id', async (req, res) => {
  try {
    const qualification = await Qualification.findByIdAndUpdate(req.params.id, req.body, { new: true });
    await logAdminAction(req, 'UPDATE_QUALIFICATION', 'QUALIFICATION', qualification._id, req.body);
    res.json({ success: true, qualification });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.delete('/qualifications/:id', async (req, res) => {
  try {
    await Qualification.findByIdAndDelete(req.params.id);
    await logAdminAction(req, 'DELETE_QUALIFICATION', 'QUALIFICATION', req.params.id);
    res.json({ success: true, message: 'Qualification deleted' });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

/* ==========================================================================
   5. SUBJECTS MASTER
   ========================================================================== */
router.get('/subjects', async (req, res) => {
  try {
    const subjects = await Subject.find().sort({ sortOrder: 1, name: 1 }).lean();
    const subjectIds = subjects.map(s => s._id);

    // Aggregate chapter counts, topic counts & mapped exams in parallel
    const [chapterCounts, topicCounts, allExams] = await Promise.all([
      Chapter.aggregate([
        { $match: { subjectId: { $in: subjectIds } } },
        { $group: { _id: '$subjectId', count: { $sum: 1 } } }
      ]),
      Topic.aggregate([
        { $match: { subjectId: { $in: subjectIds } } },
        { $group: { _id: '$subjectId', count: { $sum: 1 } } }
      ]),
      Exam.find({ subjectIds: { $in: subjectIds } }, 'name slug categoryIds subjectIds')
        .populate('categoryIds', 'name slug type')
        .lean()
    ]);

    const chapterMap = Object.fromEntries(chapterCounts.map(c => [String(c._id), c.count]));
    const topicMap = Object.fromEntries(topicCounts.map(t => [String(t._id), t.count]));

    const enrichedSubjects = subjects.map(s => {
      const sId = String(s._id);
      const mappedExams = allExams.filter(e => e.subjectIds && e.subjectIds.some(id => String(id) === sId));
      const mappedCategories = [];
      mappedExams.forEach(e => {
        (e.categoryIds || []).forEach(cat => {
          if (cat && !mappedCategories.some(c => String(c._id) === String(cat._id))) {
            mappedCategories.push(cat);
          }
        });
      });

      return {
        ...s,
        chaptersCount: chapterMap[sId] || 0,
        topicsCount: topicMap[sId] || 0,
        mappedExams: mappedExams.map(e => ({ _id: e._id, name: e.name, slug: e.slug })),
        mappedCategories: mappedCategories.map(c => ({ _id: c._id, name: c.name, type: c.type }))
      };
    });

    res.json({ success: true, count: enrichedSubjects.length, subjects: enrichedSubjects });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/subjects', async (req, res) => {
  try {
    const { name, slug, description, icon, sortOrder, examIds } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, error: 'Subject name is required.' });
    }
    const cleanName = name.trim();
    const finalSlug = (slug || cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')).trim();

    const existing = await Subject.findOne({
      $or: [
        { name: { $regex: new RegExp(`^${cleanName.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&')}$`, 'i') } },
        { slug: finalSlug }
      ]
    });
    if (existing) {
      return res.status(400).json({
        success: false,
        error: `Subject "${existing.name}" already exists with slug "${existing.slug}". Duplicate subjects are blocked.`
      });
    }

    const subject = await Subject.create({
      name: cleanName,
      slug: finalSlug,
      description: description || '',
      icon: icon || 'BookOpen',
      sortOrder: sortOrder || 1,
      isActive: true
    });

    if (Array.isArray(examIds) && examIds.length > 0) {
      await Exam.updateMany(
        { _id: { $in: examIds } },
        { $addToSet: { subjectIds: subject._id } }
      );
    }

    cacheEngine.delPattern('hierarchy*');
    cacheEngine.delPattern('*subjects*');
    cacheEngine.invalidateByTag('subjects-with-topics');

    await logAdminAction(req, 'CREATE_SUBJECT', 'SUBJECT', subject._id, { name: cleanName });
    res.status(201).json({ success: true, subject });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.patch('/subjects/:id', async (req, res) => {
  try {
    const { examIds, ...updateFields } = req.body;
    const subject = await Subject.findByIdAndUpdate(req.params.id, updateFields, { new: true });
    if (!subject) return res.status(404).json({ success: false, message: 'Subject not found' });

    if (Array.isArray(examIds)) {
      // Add to selected exams
      await Exam.updateMany(
        { _id: { $in: examIds } },
        { $addToSet: { subjectIds: subject._id } }
      );
      // Remove from unselected exams
      await Exam.updateMany(
        { _id: { $nin: examIds }, subjectIds: subject._id },
        { $pull: { subjectIds: subject._id } }
      );
    }

    cacheEngine.delPattern('hierarchy*');
    cacheEngine.delPattern('*subjects*');
    cacheEngine.invalidateByTag('subjects-with-topics');

    await logAdminAction(req, 'UPDATE_SUBJECT', 'SUBJECT', subject._id, req.body);
    res.json({ success: true, subject });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.put('/subjects/:id', async (req, res) => {
  try {
    const { examIds, ...updateFields } = req.body;
    const subject = await Subject.findByIdAndUpdate(req.params.id, updateFields, { new: true });
    if (!subject) return res.status(404).json({ success: false, message: 'Subject not found' });

    if (Array.isArray(examIds)) {
      await Exam.updateMany(
        { _id: { $in: examIds } },
        { $addToSet: { subjectIds: subject._id } }
      );
      await Exam.updateMany(
        { _id: { $nin: examIds }, subjectIds: subject._id },
        { $pull: { subjectIds: subject._id } }
      );
    }

    cacheEngine.delPattern('hierarchy*');
    cacheEngine.delPattern('*subjects*');
    cacheEngine.invalidateByTag('subjects-with-topics');

    await logAdminAction(req, 'UPDATE_SUBJECT', 'SUBJECT', subject._id, req.body);
    res.json({ success: true, subject });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.delete('/subjects/:id', async (req, res) => {
  try {
    const questionCount = await Question.countDocuments({ subjectId: req.params.id });
    if (questionCount > 0) {
      return res.status(400).json({
        success: false,
        error: `Cannot delete subject. ${questionCount} questions in the Question Bank belong to this subject.`
      });
    }
    await Subject.findByIdAndDelete(req.params.id);
    await logAdminAction(req, 'DELETE_SUBJECT', 'SUBJECT', req.params.id);
    res.json({ success: true, message: 'Subject deleted' });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

/* ==========================================================================
   6. EXAMS MASTER
   ========================================================================== */
router.get('/exams', async (req, res) => {
  try {
    const { search, status, categoryId } = req.query;
    const filter = {};

    if (status) filter.status = status;
    if (categoryId) filter.categoryIds = categoryId;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { conductingBody: { $regex: search, $options: 'i' } }
      ];
    }

    const exams = await Exam.find(filter)
      .populate('categoryIds', 'name slug type')
      .populate('stateId', 'name code')
      .populate('qualificationIds', 'name')
      .populate('subjectIds', 'name')
      .sort({ createdAt: -1 });

    res.json({ success: true, count: exams.length, exams });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/exams', async (req, res) => {
  try {
    const { name, conductingBody, categoryIds, groupId, stateId, qualificationIds, subjectIds, duration, totalQuestions, totalMarks, positiveMarks, negativeMarks, sections, description, eligibility, enabledModules, levelDistributions } = req.body;
    const slug = req.body.slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-');

    // Duplicate prevention check (regex-safe, case-insensitive)
    const existing = await Exam.findOne({
      $or: [
        { slug },
        { name: { $regex: new RegExp(`^${escapeRegexAdmin(String(name || '').trim())}$`, 'i') } }
      ]
    });
    if (existing) {
      return res.status(409).json({
        success: false,
        error: `Exam "${name}" already exists in the system.`,
        exam: existing
      });
    }

    const exam = await Exam.create({
      name,
      slug,
      conductingBody,
      categoryIds: categoryIds || [],
      groupId: (groupId && groupId !== 'null') ? groupId : null,
      stateId: (stateId && stateId !== 'null') ? stateId : null,
      qualificationIds: qualificationIds || [],
      subjectIds: subjectIds || [],
      description: description || '',
      eligibility: eligibility || '',
      syllabus: req.body.syllabus || '',
      examPattern: req.body.examPattern || '',
      duration: duration || 60,
      totalQuestions: totalQuestions !== undefined ? Number(totalQuestions) : 100,
      totalMarks: totalMarks || 200,
      positiveMarks: positiveMarks !== undefined ? Number(positiveMarks) : 1,
      negativeMarks: negativeMarks !== undefined ? Number(negativeMarks) : 0,
      sections: sections || [],
      enabledModules: enabledModules || undefined,
      levelDistributions: levelDistributions || undefined,
      status: 'published'
    });

    cacheEngine.delPattern('*hierarchy*');
    cacheEngine.delPattern('*exam*');
    cacheEngine.delPattern('*test*');

    await logAdminAction(req, 'CREATE_EXAM', 'EXAM', exam._id, { name, conductingBody });
    res.status(201).json({ success: true, exam });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

const handleUpdateExam = async (req, res) => {
  try {
    const updates = { ...req.body };
    if (updates.groupId === '' || updates.groupId === 'null') updates.groupId = null;
    if (updates.stateId === '' || updates.stateId === 'null') updates.stateId = null;
    if (updates.totalQuestions !== undefined) updates.totalQuestions = Number(updates.totalQuestions) || 100;

    const exam = await Exam.findByIdAndUpdate(req.params.id, updates, { new: true });
    if (!exam) return res.status(404).json({ success: false, error: 'Exam not found' });

    cacheEngine.delPattern('*hierarchy*');
    cacheEngine.delPattern('*exam*');
    cacheEngine.delPattern('*test*');

    await logAdminAction(req, 'UPDATE_EXAM', 'EXAM', exam._id, req.body);
    res.json({ success: true, exam });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};
router.patch('/exams/:id', handleUpdateExam);
router.put('/exams/:id', handleUpdateExam);

router.delete('/exams/:id', async (req, res) => {
  try {
    const testCount = await Test.countDocuments({ examId: req.params.id });
    if (testCount > 0) {
      return res.status(400).json({
        success: false,
        error: `Cannot delete exam. ${testCount} mock tests are linked to this exam. Archive the exam instead.`
      });
    }
    await Exam.findByIdAndDelete(req.params.id);
    cacheEngine.delPattern('*hierarchy*');
    cacheEngine.delPattern('*exam*');
    cacheEngine.delPattern('*test*');
    await logAdminAction(req, 'DELETE_EXAM', 'EXAM', req.params.id);
    res.json({ success: true, message: 'Exam deleted successfully' });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

/* ==========================================================================
   7. QUESTION BANK (Server-side Paginated)
   ========================================================================== */
router.get('/questions', async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
    const skip = (page - 1) * limit;

    const { categoryId, examId, subjectId, chapterId, topicId, difficulty, verificationStatus, missingHindi, search } = req.query;
    const filter = { status: { $ne: 'archived' } };

    if (categoryId && categoryId !== 'all' && mongoose.Types.ObjectId.isValid(categoryId)) filter.categoryIds = categoryId;
    if (examId && examId !== 'all' && mongoose.Types.ObjectId.isValid(examId)) filter.examIds = examId;
    if (subjectId && subjectId !== 'all' && mongoose.Types.ObjectId.isValid(subjectId)) filter.subjectId = subjectId;
    if (chapterId && chapterId !== 'all' && mongoose.Types.ObjectId.isValid(chapterId)) filter.chapterId = chapterId;
    if (topicId && topicId !== 'all' && mongoose.Types.ObjectId.isValid(topicId)) filter.topicId = topicId;
    if (difficulty && difficulty !== 'all') filter.difficulty = difficulty;
    if (verificationStatus && verificationStatus !== 'all') {
      if (verificationStatus === 'unverified') {
        filter.$and = [...(filter.$and || []), { $or: [{ 'verification.status': 'unverified' }, { 'verification.status': { $exists: false } }] }];
      } else {
        filter['verification.status'] = verificationStatus;
      }
    }
    if (missingHindi === 'true') {
      filter.$and = [
        ...(filter.$and || []),
        { $or: [{ questionTextHi: { $in: ['', null] } }, { questionTextHi: { $exists: false } }, { questionTextHi: { $not: /[\u0900-\u097F]/ } }] }
      ];
    }
    if (search && String(search).trim()) {
      const safeRx = new RegExp(escapeRegexAdmin(String(search).trim()), 'i');
      filter.$and = [
        ...(filter.$and || []),
        { $or: [{ questionText: safeRx }, { questionTextHi: safeRx }, { explanation: safeRx }, { topic: safeRx }] }
      ];
    }

    const [questions, total] = await Promise.all([
      Question.find(filter)
        .populate('subjectId', 'name slug')
        .populate('chapterId', 'name')
        .populate('topicId', 'name')
        .populate('examIds', 'name')
        .populate('categoryIds', 'name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Question.countDocuments(filter)
    ]);

    res.json({
      success: true,
      questions,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit))
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── Duplicate Question Scanner & Cleaner ──
router.post('/questions/scan-duplicates', async (req, res) => {
  try {
    const { subjectId, examId, limit = 5000 } = req.body || {};
    const filter = { status: { $ne: 'archived' } };
    if (subjectId && mongoose.Types.ObjectId.isValid(subjectId)) filter.subjectId = subjectId;
    if (examId && mongoose.Types.ObjectId.isValid(examId)) filter.examIds = examId;

    const rows = await Question.find(filter)
      .select('_id questionText questionTextHi options correctAnswer questionType explanation topic subjectId createdAt verification')
      .populate('subjectId', 'name')
      .sort({ createdAt: 1 })
      .limit(Math.min(10000, Math.max(100, Number(limit) || 5000)))
      .lean();

    const groupsMap = new Map();
    for (const q of rows) {
      const fp = computeFuzzyTextFingerprint(q);
      if (!groupsMap.has(fp)) groupsMap.set(fp, []);
      groupsMap.get(fp).push(q);
    }

    const duplicateGroups = [];
    let totalExtraCopies = 0;
    for (const [fingerprint, items] of groupsMap.entries()) {
      if (items.length < 2) continue;
      // Keep the richest item (prefers verified + has Devanagari Hindi + longer explanation)
      const ranked = [...items].sort((a, b) => {
        const score = (x) =>
          (x.verification?.status === 'verified' ? 10 : 0) +
          (hasHindiScript(x.questionTextHi) ? 5 : 0) +
          ((x.explanation || '').length > 20 ? 3 : 0);
        return score(b) - score(a) || new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      });
      const keep = ranked[0];
      const duplicates = ranked.slice(1);
      totalExtraCopies += duplicates.length;
      duplicateGroups.push({
        fingerprint,
        questionText: keep.questionText,
        subjectName: keep.subjectId?.name || 'General',
        keepId: keep._id,
        duplicateIds: duplicates.map((d) => d._id),
        count: items.length,
        items: ranked.map((it) => ({
          _id: it._id,
          questionText: it.questionText,
          correctAnswer: it.correctAnswer,
          hasHindi: hasHindiScript(it.questionTextHi),
          verified: it.verification?.status === 'verified',
          createdAt: it.createdAt
        }))
      });
    }

    res.json({
      success: true,
      scanned: rows.length,
      groupCount: duplicateGroups.length,
      totalExtraCopies,
      groups: duplicateGroups.slice(0, 100)
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/questions/remove-duplicates', async (req, res) => {
  try {
    const { ids } = req.body || {};
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ success: false, error: 'Duplicate question IDs array is required.' });
    }
    const validIds = ids.filter((id) => mongoose.Types.ObjectId.isValid(id));
    if (validIds.length === 0) {
      return res.status(400).json({ success: false, error: 'No valid question IDs provided.' });
    }
    const result = await Question.deleteMany({ _id: { $in: validIds } });
    cacheEngine.invalidateByTag('questions');
    cacheEngine.delPattern('hierarchy*');
    await logAdminAction(req, 'REMOVE_DUPLICATE_QUESTIONS', 'QUESTION', null, { deletedCount: result.deletedCount });
    res.json({ success: true, deletedCount: result.deletedCount, message: `Removed ${result.deletedCount} duplicate question(s).` });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── 2-Layer Auto Answer Verification Engine (Rules + Groq/Gemini AI) ──
router.post('/questions/verify-answers', async (req, res) => {
  try {
    const { questionIds, subjectId, examId, onlyUnverified = true, useAi = true, limit = 15 } = req.body || {};
    let targets = [];
    const safeLimit = Math.min(25, Math.max(1, Number(limit) || 15));

    if (Array.isArray(questionIds) && questionIds.length > 0) {
      const validIds = questionIds.filter((id) => mongoose.Types.ObjectId.isValid(id)).slice(0, safeLimit);
      targets = await Question.find({ _id: { $in: validIds } }).lean();
    } else {
      const filter = { status: { $ne: 'archived' } };
      if (subjectId && subjectId !== 'all' && mongoose.Types.ObjectId.isValid(subjectId)) filter.subjectId = subjectId;
      if (examId && examId !== 'all' && mongoose.Types.ObjectId.isValid(examId)) filter.examIds = examId;
      if (onlyUnverified) {
        filter.$or = [{ 'verification.status': 'unverified' }, { 'verification.status': { $exists: false } }];
      }
      targets = await Question.find(filter).sort({ createdAt: -1 }).limit(safeLimit).lean();
    }

    if (targets.length === 0) {
      return res.json({ success: true, checked: 0, summary: { verified: 0, flagged_wrong: 0, needs_review: 0 }, results: [] });
    }

    const results = await verifyQuestionsBatch(targets, { useAi: Boolean(useAi), concurrency: 3 });
    const summary = { verified: 0, flagged_wrong: 0, needs_review: 0 };

    await Promise.all(results.map(async ({ questionId, verification }) => {
      summary[verification.status] = (summary[verification.status] || 0) + 1;
      await Question.findByIdAndUpdate(questionId, { $set: { verification } });
    }));

    await logAdminAction(req, 'AUTO_VERIFY_ANSWERS', 'QUESTION', null, { checked: results.length, ...summary });
    res.json({
      success: true,
      checked: results.length,
      summary,
      aiEnabled: Boolean(process.env.GROQ_API_KEY || process.env.GEMINI_API_KEY),
      results
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/questions/:id/apply-verification-fix', async (req, res) => {
  try {
    const q = await Question.findById(req.params.id);
    if (!q) return res.status(404).json({ success: false, error: 'Question not found' });
    const suggested = String(req.body?.suggestedAnswer || q.verification?.suggestedAnswer || '').trim().toUpperCase();
    if (!suggested) return res.status(400).json({ success: false, error: 'No suggested answer available to apply.' });

    const prevAns = q.correctAnswer;
    q.correctAnswer = suggested;
    q.verification = {
      status: 'verified',
      confidence: 100,
      suggestedAnswer: '',
      reason: `Admin accepted suggested fix (${prevAns} → ${suggested}).`,
      provider: 'admin-accepted',
      checkedAt: new Date()
    };
    q.updatedBy = req.user._id;
    await q.save();

    cacheEngine.invalidateByTag('questions');
    await logAdminAction(req, 'APPLY_VERIFICATION_FIX', 'QUESTION', q._id, { from: prevAns, to: suggested });
    res.json({ success: true, question: q, message: `Updated answer key: ${prevAns} → ${suggested}` });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// ── Batch Translate Missing Hindi Devanagari ──
router.post('/questions/translate-missing', async (req, res) => {
  try {
    const { questionIds, subjectId, limit = 20 } = req.body || {};
    const safeLimit = Math.min(30, Math.max(1, Number(limit) || 20));
    let filter = {
      status: { $ne: 'archived' },
      $or: [{ questionTextHi: { $in: ['', null] } }, { questionTextHi: { $exists: false } }, { questionTextHi: { $not: /[\u0900-\u097F]/ } }]
    };
    if (Array.isArray(questionIds) && questionIds.length > 0) {
      filter = { _id: { $in: questionIds.filter((id) => mongoose.Types.ObjectId.isValid(id)) } };
    } else if (subjectId && subjectId !== 'all' && mongoose.Types.ObjectId.isValid(subjectId)) {
      filter.subjectId = subjectId;
    }

    const items = await Question.find(filter).limit(safeLimit).lean();
    if (items.length === 0) {
      return res.json({ success: true, translated: 0, message: 'All matching questions already have Hindi Devanagari text.' });
    }

    const enriched = await autoTranslateQuestionsBatch(items, 4);
    let updatedCount = 0;
    await Promise.all(enriched.map(async (eq) => {
      if (hasHindiScript(eq.questionTextHi)) {
        updatedCount++;
        await Question.findByIdAndUpdate(eq._id, {
          $set: {
            questionTextHi: eq.questionTextHi,
            options: eq.options,
            explanationHi: eq.explanationHi || ''
          }
        });
      }
    }));

    cacheEngine.invalidateByTag('questions');
    res.json({ success: true, scanned: items.length, translated: updatedCount, message: `Translated ${updatedCount} of ${items.length} question(s) to Hindi.` });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/questions/:id', async (req, res) => {
  try {
    const question = await Question.findById(req.params.id).populate('subjectId', 'name slug');
    if (!question) return res.status(404).json({ success: false, error: 'Question not found' });
    res.json({ success: true, question });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/questions', async (req, res) => {
  try {
    let questionData = { ...req.body };
    ['subjectId', 'chapterId', 'topicId', 'groupId'].forEach((k) => {
      if (questionData[k] === '' || questionData[k] === 'null') questionData[k] = null;
    });
    if ((!questionData.questionTextHi || !hasHindiScript(questionData.questionTextHi)) && questionData.questionText && questionData.examLanguage !== 'en') {
      try {
        questionData = await autoTranslateQuestion(questionData);
      } catch (tErr) {
        console.warn('Auto-translate question note:', tErr.message);
      }
    }
    // Check duplicate warning when explicitly requested
    if (req.body.skipDuplicates !== false) {
      const checked = await checkQuestionDuplicates([questionData]);
      if (checked[0]?.duplicateStatus === 'EXACT_DUPLICATE') {
        return res.status(409).json({
          success: false,
          duplicate: true,
          existingQuestionId: checked[0].existingQuestionId,
          error: 'Exact duplicate question already exists in Question Bank.'
        });
      }
    }
    const question = await Question.create({
      ...questionData,
      createdBy: req.user._id
    });
    cacheEngine.invalidateByTag('questions');
    await logAdminAction(req, 'CREATE_QUESTION', 'QUESTION', question._id);
    res.status(201).json({ success: true, question });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

const handleUpdateQuestion = async (req, res) => {
  try {
    let updateData = { ...req.body };
    ['subjectId', 'chapterId', 'topicId', 'groupId'].forEach((k) => {
      if (updateData[k] === '' || updateData[k] === 'null') updateData[k] = null;
    });
    if ((!updateData.questionTextHi || !hasHindiScript(updateData.questionTextHi)) && updateData.questionText && updateData.examLanguage !== 'en') {
      try {
        updateData = await autoTranslateQuestion(updateData);
      } catch (tErr) {
        console.warn('Auto-translate update question note:', tErr.message);
      }
    }
    // Reset stale verification if question stem or answer key changed
    if (updateData.questionText || updateData.correctAnswer) {
      updateData.verification = { status: 'unverified', confidence: 0, suggestedAnswer: '', reason: '', provider: '', checkedAt: null };
    }
    const question = await Question.findByIdAndUpdate(
      req.params.id, 
      { ...updateData, updatedBy: req.user._id }, 
      { new: true }
    );
    if (!question) return res.status(404).json({ success: false, error: 'Question not found' });
    cacheEngine.invalidateByTag('questions');
    await logAdminAction(req, 'UPDATE_QUESTION', 'QUESTION', question._id, req.body);
    res.json({ success: true, question });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};
router.patch('/questions/:id', handleUpdateQuestion);
router.put('/questions/:id', handleUpdateQuestion);

router.delete('/questions/:id', async (req, res) => {
  try {
    await Question.findByIdAndDelete(req.params.id);
    cacheEngine.invalidateByTag('questions');
    cacheEngine.delPattern('hierarchy*');
    await logAdminAction(req, 'DELETE_QUESTION_PERMANENT', 'QUESTION', req.params.id);
    res.json({ success: true, message: 'Question permanently deleted from MongoDB database' });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

/* ==========================================================================
   8. INTELLIGENT RAW TEXT / WORD EXAM PAPER PARSER & BULK IMPORT
   ========================================================================== */
router.post('/questions/import', async (req, res) => {
  try {
    const {
      questions,
      fileName,
      defaultSubjectId,
      categoryId,
      examId,
      subjectId: topSubjectId,
      chapterId: topChapterId,
      topicId: topTopicId,
      topic: topTopic,
      examLanguage = 'both',
      skipDuplicates = true
    } = req.body;

    if (!Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ success: false, error: 'Valid questions array is required' });
    }

    const validQuestions = [];
    const errorReport = [];

    const defaultSubject = (topSubjectId || defaultSubjectId) 
      ? await Subject.findById(topSubjectId || defaultSubjectId) 
      : await Subject.findOne() || await Subject.create({ name: 'General Awareness', slug: 'general-awareness' });

    for (let i = 0; i < questions.length; i++) {
      const row = questions[i];
      const rowNum = i + 1;

      let rowSubjectId = defaultSubject ? defaultSubject._id : null;
      if (row.subjectId) {
        rowSubjectId = row.subjectId;
      } else if (topSubjectId) {
        rowSubjectId = topSubjectId;
      } else if (row.subjectName) {
        const foundSub = await Subject.findOne({ name: { $regex: new RegExp(`^${row.subjectName}$`, 'i') } });
        if (foundSub) rowSubjectId = foundSub._id;
      }

      const normMarks = Number(row.marks) || 2;
      const normNegativeMarks = Math.abs(Number(row.negativeMarks !== undefined ? row.negativeMarks : 0.50));

      const normalized = normalizeSingleQuestion(row, i, rowSubjectId, normMarks, normNegativeMarks);

      // Validation logic:
      if (!normalized.questionText) {
        errorReport.push({
          rowNumber: rowNum,
          field: 'questionText',
          message: 'Missing question text',
          rowData: row
        });
        continue;
      }

      // If MCQ (single choice or diagram based) with options, ensure at least 2 options and valid key
      if (normalized.questionType === 'single_choice' || normalized.questionType === 'diagram_based') {
        if (!normalized.options || normalized.options.length < 2) {
          errorReport.push({
            rowNumber: rowNum,
            field: 'options',
            message: `Only ${normalized.options?.length || 0} options found. At least 2 options required for MCQs.`,
            rowData: row
          });
          continue;
        }

        const hasMatchingOption = normalized.options.some(o => o.id === normalized.correctAnswer);
        if (!hasMatchingOption) {
          errorReport.push({
            rowNumber: rowNum,
            field: 'correctAnswer',
            message: `Correct option '${normalized.correctAnswer}' is invalid. Must match an option id (${normalized.options.map(o => o.id).join(', ')}).`,
            rowData: row
          });
          continue;
        }
      } else if (normalized.questionType === 'numerical' || normalized.questionType === 'fill_blank') {
        if (!normalized.correctAnswer && !normalized.blankAnswer) {
          errorReport.push({
            rowNumber: rowNum,
            field: 'correctAnswer',
            message: 'Numerical / Fill in the blank question must have a correct answer value.',
            rowData: row
          });
          continue;
        }
      }

      const finalTopic = (row.topic || topTopic || normalized.topic || '').trim();
      const finalExamIds = [];
      if (row.examId) finalExamIds.push(row.examId);
      if (Array.isArray(row.examIds)) finalExamIds.push(...row.examIds);
      if (examId && !finalExamIds.some(id => String(id) === String(examId))) {
        finalExamIds.push(examId);
      }

      const finalCategoryIds = [];
      if (row.categoryId) finalCategoryIds.push(row.categoryId);
      if (Array.isArray(row.categoryIds)) finalCategoryIds.push(...row.categoryIds);
      if (categoryId && !finalCategoryIds.some(id => String(id) === String(categoryId))) {
        finalCategoryIds.push(categoryId);
      }

      validQuestions.push({
        ...normalized,
        chapterId: (row.chapterId && mongoose.Types.ObjectId.isValid(row.chapterId)) ? row.chapterId : (topChapterId && mongoose.Types.ObjectId.isValid(topChapterId) ? topChapterId : null),
        topicId: (row.topicId && mongoose.Types.ObjectId.isValid(row.topicId)) ? row.topicId : (topTopicId && mongoose.Types.ObjectId.isValid(topTopicId) ? topTopicId : null),
        topic: finalTopic,
        categoryIds: finalCategoryIds,
        examIds: finalExamIds,
        examLanguage: row.examLanguage || examLanguage || 'both',
        createdBy: req.user._id
      });
    }

    // ── Intra-Batch & Database Auto-Deduplication ──
    let duplicatesSkipped = 0;
    const duplicateDetails = [];
    let uniqueQuestions = validQuestions;

    if (skipDuplicates && validQuestions.length > 0) {
      const seenInBatch = new Set();
      const batchDeduped = [];
      for (const q of validQuestions) {
        const fp = computeExactFingerprint(q);
        const fz = computeFuzzyTextFingerprint(q);
        if (seenInBatch.has(fp) || seenInBatch.has(fz)) {
          duplicatesSkipped++;
          duplicateDetails.push({ reason: 'DUPLICATE_IN_FILE', questionText: String(q.questionText || '').slice(0, 90) });
          continue;
        }
        seenInBatch.add(fp);
        seenInBatch.add(fz);
        batchDeduped.push(q);
      }

      const checkedDb = await checkQuestionDuplicates(batchDeduped);
      uniqueQuestions = [];
      for (const q of checkedDb) {
        if (q.duplicateStatus === 'EXACT_DUPLICATE' || q.duplicateStatus === 'POSSIBLE_DUPLICATE') {
          duplicatesSkipped++;
          duplicateDetails.push({ reason: q.duplicateStatus, existingQuestionId: q.existingQuestionId, questionText: String(q.questionText || '').slice(0, 90) });
          continue;
        }
        const { exactFingerprint, fuzzyFingerprint, duplicateStatus, existingQuestionId, ...cleanQ } = q;
        uniqueQuestions.push(cleanQ);
      }
    }

    let inserted = [];
    if (uniqueQuestions.length > 0) {
      // Auto-translate batch for any questions missing genuine Devanagari Hindi text
      let questionsToInsert = uniqueQuestions;
      if (examLanguage !== 'en') {
        try {
          questionsToInsert = await autoTranslateQuestionsBatch(uniqueQuestions, 5);
        } catch (bErr) {
          console.warn('Batch auto-translate note:', bErr.message);
        }
      }
      inserted = await Question.insertMany(questionsToInsert);
      cacheEngine.invalidateByTag('questions');
    }

    const importJob = await ImportJob.create({
      fileName: fileName || 'bulk_paper_import.csv',
      totalRows: questions.length,
      validRows: inserted.length,
      invalidRows: errorReport.length,
      status: errorReport.length === questions.length ? 'failed' : 'completed',
      errorReport,
      createdBy: req.user._id
    });

    await logAdminAction(req, 'IMPORT_QUESTIONS', 'IMPORT_JOB', importJob._id, {
      totalRows: questions.length,
      validInserted: inserted.length,
      duplicatesSkipped,
      invalidCount: errorReport.length
    });

    res.status(201).json({
      success: true,
      importJob,
      questions: inserted,
      duplicateDetails: duplicateDetails.slice(0, 50),
      summary: {
        totalRows: questions.length,
        validRows: inserted.length,
        duplicatesSkipped,
        invalidRows: errorReport.length
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/* ==========================================================================
   9. MOCK TEST CREATION & ADVANCED SECTIONAL TEST PAPER COMPOSER
   ========================================================================== */
router.get('/tests', async (req, res) => {
  try {
    const { examId, type, status } = req.query;
    const filter = { status: { $ne: 'archived' } };

    if (examId) filter.examId = examId;
    if (type) filter.type = type;
    if (status) filter.status = status;

    const tests = await Test.find(filter)
      .populate('examId', 'name shortName duration totalMarks')
      .populate('subjectId', 'name slug icon')
      .sort({ createdAt: -1 });

    res.json({ success: true, count: tests.length, tests });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Advanced Section-by-Section Test Paper Creator with auto question generation
router.post('/tests/with-questions', async (req, res) => {
  try {
    const {
      title,
      description,
      examId,
      type,
      mode,
      isLive,
      liveStartDate,
      liveEndDate,
      isPyq,
      year,
      shift,
      duration,
      totalMarks,
      positiveMarks,
      negativeMarks,
      sections, // [{ name, subjectId, positiveMarks, negativeMarks, questions: [ { questionText, options, correctAnswer, explanation, difficulty } ] }]
      status,
      difficulty,
      subjectId,
      topic,
      seriesName,
      isDailyLiveSeries,
      dailySlotDate,
      isFree,
      requiresPass,
      targetAudience,
      isTeacherExclusive
    } = req.body;

    const generatePaperCode = () => {
      const yr = new Date().getFullYear();
      const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
      return `EXM-${yr}-${rand}`;
    };

    const exam = await Exam.findById(examId);
    if (!exam) return res.status(404).json({ success: false, error: 'Exam not found' });

    // Determine derived flags
    const effectiveType = type || 'full_mock';
    const effectiveMode = mode || 'hybrid';
    const isLiveArena = isLive === true || status === 'live' || effectiveType === 'live' || effectiveType === 'live_test';
    const isPyqPaper = isPyq === true || effectiveType === 'pyq' || effectiveType === 'pyq_pattern' || /pyq|previous year/i.test(title);
    const isSamplePaper = effectiveType === 'sample_paper' || effectiveType === 'model_paper' || effectiveType === 'board_paper' || Boolean(req.body.isSamplePaper) || /sample paper|model paper|मॉडल पेपर|बोर्ड मॉडल/i.test(title);

    // Ensure we have a default subject fallback in database
    let defaultSubject = await Subject.findOne();
    if (!defaultSubject) {
      defaultSubject = await Subject.create({
        name: 'General Studies',
        slug: 'general-studies',
        description: 'Core General Aptitude & Studies'
      });
    }

    let allCreatedQuestionIds = [];
    let processedSections = [];
    let questionSnapshots = [];

    // Process each section and its questions
    if (Array.isArray(sections)) {
      for (const sec of sections) {
        const secPos = Number(sec.positiveMarks !== undefined ? sec.positiveMarks : (positiveMarks !== undefined ? positiveMarks : (exam?.positiveMarks || 1)));
        const secNeg = Math.abs(Number(sec.negativeMarks !== undefined ? sec.negativeMarks : (negativeMarks !== undefined ? negativeMarks : (exam?.negativeMarks !== undefined ? exam.negativeMarks : 0))));
        let secQuestionIds = [];

        // If raw questions were passed for this section, bulk insert them
        if (Array.isArray(sec.questions) && sec.questions.length > 0) {
          const resolvedSubId = sec.subjectId || exam.subjectIds?.[0] || defaultSubject._id;

          const formattedQuestions = sec.questions.map((q, qIdx) => {
            const normalized = normalizeSingleQuestion(q, qIdx, resolvedSubId, secPos, secNeg);
            return {
              ...normalized,
              topic: q.topic || topic || normalized.topic || '',
              difficulty: q.difficulty || difficulty || normalized.difficulty || 'medium',
              examIds: [exam._id],
              createdBy: req.user?._id || null
            };
          });

          const insertedQuestions = await Question.insertMany(formattedQuestions, { ordered: false });
          secQuestionIds = insertedQuestions.map(q => q._id);
          allCreatedQuestionIds.push(...secQuestionIds);

          // Build rich snapshot
          insertedQuestions.forEach(q => {
            questionSnapshots.push({
              id: String(q._id),
              questionId: q._id,
              questionText: q.questionText,
              questionTextHi: q.questionTextHi,
              questionType: q.questionType || 'single_choice',
              image: q.image || q.imageUrl || '',
              imageUrl: q.imageUrl || q.image || '',
              diagramUrl: q.diagramUrl || q.imageUrl || '',
              options: q.options || [],
              columnA: q.columnA || [],
              columnB: q.columnB || [],
              matchPairs: q.matchPairs || [],
              blankAnswer: q.blankAnswer || '',
              numericalRange: q.numericalRange || null,
              correctAnswer: q.correctAnswer,
              explanation: q.explanation,
              explanationHi: q.explanationHi,
              subjectName: sec.name,
              difficulty: q.difficulty,
              positiveMarks: secPos,
              negativeMarks: secNeg
            });
          });
        } else if (Array.isArray(sec.questionIds) && sec.questionIds.length > 0) {
          secQuestionIds = sec.questionIds;
          allCreatedQuestionIds.push(...secQuestionIds);

          const dbQuestions = await Question.find({ _id: { $in: secQuestionIds } });
          dbQuestions.forEach(q => {
            questionSnapshots.push({
              id: String(q._id),
              questionId: q._id,
              questionText: q.questionText,
              questionTextHi: q.questionTextHi,
              questionType: q.questionType || 'single_choice',
              image: q.image || q.imageUrl || '',
              imageUrl: q.imageUrl || q.image || '',
              diagramUrl: q.diagramUrl || q.imageUrl || '',
              options: q.options || [],
              columnA: q.columnA || [],
              columnB: q.columnB || [],
              matchPairs: q.matchPairs || [],
              blankAnswer: q.blankAnswer || '',
              numericalRange: q.numericalRange || null,
              correctAnswer: q.correctAnswer,
              explanation: q.explanation,
              explanationHi: q.explanationHi,
              subjectName: sec.name,
              difficulty: q.difficulty,
              positiveMarks: secPos,
              negativeMarks: secNeg
            });
          });
        }

        processedSections.push({
          id: sec.id || `sec_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
          name: sec.name,
          subjectId: sec.subjectId || null,
          questionIds: secQuestionIds,
          positiveMarks: secPos,
          negativeMarks: secNeg
        });
      }
    }

    // Resolve final Subject ID cleanly
    let finalSubjectId = subjectId || null;
    if (!finalSubjectId && processedSections.length > 0 && processedSections[0].subjectId) {
      finalSubjectId = processedSections[0].subjectId;
    }
    if (!finalSubjectId) {
      // Auto-match subject by test title or section name
      const allSubjects = await Subject.find().lean();
      for (const sub of allSubjects) {
        const cleanSubName = sub.name.replace(/[^a-zA-Z0-9\s]/g, '').trim();
        if (cleanSubName.length >= 3) {
          const subRegex = new RegExp(`\\b${cleanSubName}\\b`, 'i');
          if (subRegex.test(title) || (processedSections[0]?.name && subRegex.test(processedSections[0].name))) {
            finalSubjectId = sub._id;
            break;
          }
        }
      }
    }
    if (!finalSubjectId && exam.subjectIds?.length > 0) {
      finalSubjectId = exam.subjectIds[0];
    }

    // Exact marking scheme resolution (strictly preserving 0 without falsy override)
    const finalPositiveMarks = positiveMarks !== undefined && positiveMarks !== null && !isNaN(Number(positiveMarks))
      ? Number(positiveMarks)
      : (processedSections[0]?.positiveMarks !== undefined ? Number(processedSections[0].positiveMarks) : (exam?.positiveMarks || 1));

    const finalNegativeMarks = negativeMarks !== undefined && negativeMarks !== null && !isNaN(Number(negativeMarks))
      ? Number(negativeMarks)
      : (processedSections[0]?.negativeMarks !== undefined ? Number(processedSections[0].negativeMarks) : (exam?.negativeMarks !== undefined ? Number(exam.negativeMarks) : 0));

    const finalDuration = Number(duration) > 0 ? Number(duration) : (exam?.duration || 60);
    const finalTotalQuestions = allCreatedQuestionIds.length || questionSnapshots.length || 0;
    const finalTotalMarks = (totalMarks !== undefined && totalMarks !== null && Number(totalMarks) > 0)
      ? Number(totalMarks)
      : (finalTotalQuestions * finalPositiveMarks || (exam?.totalMarks || 100));

    // Auto-generate syllabus-aligned instructions if description is empty or too short
    let finalDescription = (description || '').trim();
    if (!finalDescription || finalDescription.length < 15) {
      finalDescription = generateDefaultInstructions({
        examName: exam.name,
        title: title.trim(),
        duration: finalDuration,
        totalQuestions: finalTotalQuestions,
        totalMarks: finalTotalMarks,
        positiveMarks: finalPositiveMarks,
        negativeMarks: finalNegativeMarks,
        type: effectiveType,
        conductingBody: exam.conductingBody
      });
    }

    // Check if test exists -> update or create cleanly
    let test = await Test.findOne({
      examId,
      title: { $regex: new RegExp(`^${title.trim()}$`, 'i') }
    });

    if (test) {
      test.description = finalDescription;
      test.type = isSamplePaper ? 'sample_paper' : effectiveType;
      test.mode = effectiveMode;
      test.isSamplePaper = isSamplePaper;
      if (req.body.board) test.board = req.body.board;
      if (req.body.classLevel) test.classLevel = req.body.classLevel;
      test.isLive = isLiveArena;
      if (isLiveArena) {
        test.liveStartDate = liveStartDate ? new Date(liveStartDate) : (test.liveStartDate || new Date());
        test.liveEndDate = liveEndDate ? new Date(liveEndDate) : (test.liveEndDate || new Date(Date.now() + 7 * 86400000));
      }
      test.isPyq = isPyqPaper;
      test.isPYQ = isPyqPaper;
      if (year) test.year = Number(year);
      if (shift) test.shift = String(shift);
      test.sections = processedSections;
      test.questionIds = allCreatedQuestionIds;
      test.questionSnapshots = questionSnapshots;
      test.totalQuestions = finalTotalQuestions;
      test.totalMarks = finalTotalMarks;
      test.positiveMarks = finalPositiveMarks;
      test.negativeMarks = finalNegativeMarks;
      test.duration = finalDuration;
      test.subjectId = finalSubjectId;
      test.status = status || 'published';
      if (!test.paperCode) test.paperCode = generatePaperCode();
      if (seriesName !== undefined) test.seriesName = String(seriesName).trim();
      if (isDailyLiveSeries !== undefined) test.isDailyLiveSeries = Boolean(isDailyLiveSeries);
      if (dailySlotDate !== undefined) test.dailySlotDate = String(dailySlotDate).trim();
      if (isFree !== undefined) {
        test.isFree = Boolean(isFree);
        test.requiresPass = !Boolean(isFree);
        test.accessType = Boolean(isFree) ? 'free' : 'pass_required';
      } else if (requiresPass !== undefined) {
        test.requiresPass = Boolean(requiresPass);
      }
      if (targetAudience && ['all', 'students_only', 'coaching_teachers_only'].includes(targetAudience)) {
        test.targetAudience = targetAudience;
        test.isTeacherExclusive = targetAudience === 'coaching_teachers_only' || Boolean(isTeacherExclusive);
      }
      if (status === 'review') {
        test.reviewStatus = 'pending';
        test.submittedBy = req.user?._id || null;
      } else {
        test.reviewStatus = 'approved';
        test.reviewedBy = req.user?._id || null;
        test.reviewedAt = new Date();
      }
      await test.save();
    } else {
      const resolvedFree = isFree === true;
      const resolvedStatus = status || 'published';
      const resolvedAudience = ['all', 'students_only', 'coaching_teachers_only'].includes(targetAudience)
        ? targetAudience
        : (isTeacherExclusive ? 'coaching_teachers_only' : 'all');
      test = await Test.create({
        title: title.trim(),
        description: finalDescription,
        examId,
        categoryIds: exam.categoryIds || [],
        type: isSamplePaper ? 'sample_paper' : effectiveType,
        mode: effectiveMode,
        isSamplePaper,
        board: req.body.board || (exam.conductingBody?.includes('BSEB') ? 'BSEB' : exam.conductingBody?.includes('CBSE') ? 'CBSE' : exam.conductingBody?.includes('UP') ? 'UPMSP' : ''),
        classLevel: req.body.classLevel || (exam.name?.includes('10') ? 'Class 10' : exam.name?.includes('12') ? 'Class 12' : ''),
        isLive: isLiveArena,
        liveStartDate: isLiveArena && liveStartDate ? new Date(liveStartDate) : (isLiveArena ? new Date() : null),
        liveEndDate: isLiveArena && liveEndDate ? new Date(liveEndDate) : (isLiveArena ? new Date(Date.now() + 7 * 86400000) : null),
        isPyq: isPyqPaper,
        isPYQ: isPyqPaper,
        year: year ? Number(year) : undefined,
        shift: shift ? String(shift) : '',
        duration: finalDuration,
        totalQuestions: finalTotalQuestions,
        totalMarks: finalTotalMarks,
        positiveMarks: finalPositiveMarks,
        negativeMarks: finalNegativeMarks,
        sections: processedSections,
        questionIds: allCreatedQuestionIds,
        questionSnapshots,
        subjectId: finalSubjectId,
        topic: topic || '',
        seriesName: String(seriesName || '').trim(),
        isDailyLiveSeries: Boolean(isDailyLiveSeries),
        dailySlotDate: String(dailySlotDate || '').trim(),
        paperCode: generatePaperCode(),
        isFree: resolvedFree,
        requiresPass: requiresPass !== undefined ? Boolean(requiresPass) : !resolvedFree,
        accessType: resolvedFree ? 'free' : 'pass_required',
        targetAudience: resolvedAudience,
        isTeacherExclusive: resolvedAudience === 'coaching_teachers_only' || Boolean(isTeacherExclusive),
        reviewStatus: resolvedStatus === 'review' ? 'pending' : 'approved',
        submittedBy: req.user?._id || null,
        reviewedBy: resolvedStatus === 'review' ? null : (req.user?._id || null),
        reviewedAt: resolvedStatus === 'review' ? null : new Date(),
        status: resolvedStatus,
        createdBy: req.user?._id || null
      });
    }

    await logAdminAction(req, 'CREATE_ADVANCED_TEST_PAPER', 'TEST', test._id, {
      title,
      paperCode: test.paperCode,
      sectionsCount: processedSections.length,
      totalQuestions: finalTotalQuestions,
      subjectId: finalSubjectId,
      positiveMarks: finalPositiveMarks,
      negativeMarks: finalNegativeMarks,
      duration: finalDuration,
      isDailyLiveSeries: test.isDailyLiveSeries,
      dailySlotDate: test.dailySlotDate
    });

    // Invalidate caches across public student endpoints
    cacheEngine.invalidateByTag('tests');
    cacheEngine.invalidateByTag('daily-live');
    cacheEngine.invalidateByTag('public-stats');
    cacheEngine.invalidateByTag('exams');
    cacheEngine.invalidateByTag('categories');
    cacheEngine.delPattern('hierarchy*');

    res.status(201).json({ success: true, test });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// ── 1-CLICK EXAM PAPER AUTO-BUILDER & POSTER ──
router.post('/tests/auto-generate-paper', async (req, res) => {
  try {
    const { examId, testType = 'full_mock', topic = '', targetDate, count = 25 } = req.body;

    let exam = null;
    if (examId && mongoose.Types.ObjectId.isValid(examId)) {
      exam = await Exam.findById(examId).populate('subjectIds');
    }
    if (!exam) {
      exam = await Exam.findOne().populate('subjectIds');
    }

    const examName = exam ? exam.name : 'Competitive Exam';
    const dateStr = targetDate || new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    const title = topic 
      ? `${examName} Special Topic Mock: ${topic} (${dateStr})`
      : `${examName} All India Speed Drill Mock (${dateStr})`;

    // Get questions from QuestionBank or synthesize
    let questions = await Question.find({
      $or: [
        { examIds: exam?._id },
        { status: 'published' }
      ]
    }).limit(Number(count)).populate('subjectId', 'name');

    if (!questions || questions.length === 0) {
      // Create high-yield default pool
      let defaultSubject = await Subject.findOne();
      if (!defaultSubject) {
        defaultSubject = await Subject.create({ name: 'General Awareness', slug: 'general-awareness' });
      }

      const generatedQ = await Question.create([
        {
          questionText: `Which of the following is an official component of the ${examName} syllabus?`,
          questionTextHi: `निम्नलिखित में से कौन सा ${examName} पाठ्यक्रम का आधिकारिक घटक है?`,
          options: [
            { id: 'A', text: 'Quantitative Aptitude', textHi: 'संख्यात्मक अभियोग्यता' },
            { id: 'B', text: 'General Intelligence & Reasoning', textHi: 'सामान्य बुद्धिमत्ता एवं तर्कशक्ति' },
            { id: 'C', text: 'General Awareness & Current Affairs', textHi: 'सामान्य जागरूकता एवं समसामयिकी' },
            { id: 'D', text: 'All of the above', textHi: 'उपरोक्त सभी' }
          ],
          correctAnswer: 'D',
          explanation: 'All the listed subjects form the core standard pattern of competitive examination.',
          explanationHi: 'सूचीबद्ध सभी विषय प्रतियोगी परीक्षा के मुख्य मानक पैटर्न का हिस्सा हैं।',
          subjectId: defaultSubject._id,
          difficulty: 'medium',
          status: 'published'
        }
      ]);
      questions = generatedQ;
    }

    const questionIds = questions.map(q => q._id);
    const questionSnapshots = questions.map(q => ({
      questionId: q._id,
      questionText: q.questionText,
      options: q.options,
      correctAnswer: q.correctAnswer,
      explanation: q.explanation,
      subjectName: q.subjectId?.name || 'General',
      difficulty: q.difficulty || 'medium',
      positiveMarks: 2,
      negativeMarks: 0.50
    }));

    const test = await Test.create({
      title,
      description: `Daily High-Yield Mock Test automatically assembled according to ${examName} latest official CBT pattern.`,
      examId: exam?._id,
      type: testType,
      duration: testType === 'full_mock' ? 60 : (testType === 'sectional' ? 25 : 15),
      totalMarks: questionIds.length * 2,
      positiveMarks: 2,
      negativeMarks: 0.50,
      questionIds,
      questionSnapshots,
      topic: topic || '',
      status: 'live',
      createdBy: req.user?._id
    });

    await logAdminAction(req, 'AUTO_GENERATE_TEST', 'TEST', test._id, { title, examName, questionCount: questionIds.length });

    res.status(201).json({
      success: true,
      message: `🎉 ${title} has been compiled and published live to Student App!`,
      test
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// ── SENIOR AI EXAM PAPER SETTER (Gemini + Groq + Domain Models) ──
router.post('/ai-paper/generate', async (req, res) => {
  try {
    const { examName, subjectName, topic, totalQuestions = 15, difficulty = 'medium', type = 'topic_wise' } = req.body;
    const paper = await generateAIPaper({
      examName: examName || 'SSC CGL',
      subjectName: subjectName || 'Quantitative Aptitude',
      topic: topic || 'Important Examination Topic',
      totalQuestions: Number(totalQuestions) || 15,
      difficulty: difficulty || 'medium',
      type: type || 'topic_wise'
    });

    res.json({
      success: true,
      message: `🎉 AI Paper successfully generated for ${examName} - ${topic}!`,
      paper
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── PUBLISH AI GENERATED PAPER TO MONGODB (Auto Daily Rotation & Live Arena) ──
router.post('/ai-paper/publish', async (req, res) => {
  try {
    const { title, examId, examName, subjectId, topic, type = 'topic_wise', durationMinutes = 15, questions = [], positiveMarks = 2, negativeMarks = 0.50, isLive = false } = req.body;

    if (!questions || questions.length === 0) {
      return res.status(400).json({ success: false, error: 'Questions array is required.' });
    }

    // Resolve or find Exam
    let targetExam = null;
    if (examId && mongoose.Types.ObjectId.isValid(examId)) {
      targetExam = await Exam.findById(examId);
    }
    if (!targetExam) {
      targetExam = await Exam.findOne({ name: { $regex: new RegExp(examName || 'SSC', 'i') } }) || await Exam.findOne();
    }

    // Resolve or find Subject
    let targetSubject = null;
    if (subjectId && mongoose.Types.ObjectId.isValid(subjectId)) {
      targetSubject = await Subject.findById(subjectId);
    }
    if (!targetSubject) {
      targetSubject = await Subject.findOne() || await Subject.create({ name: 'General Awareness', slug: 'general-awareness' });
    }

    // 1. If daily_quiz: archive existing active quiz for this subject so new one replaces it
    if (type === 'daily_quiz') {
      await Test.updateMany(
        { type: 'daily_quiz', subjectId: targetSubject._id, status: { $ne: 'archived' } },
        { $set: { status: 'archived' } }
      );
    }

    // 2. Save individual questions to MongoDB Question Bank
    const insertedQuestions = await Promise.all(
      questions.map(q => Question.create({
        questionText: q.questionText,
        questionTextHi: q.questionTextHi || '',
        questionType: 'single_choice',
        options: q.options || [],
        correctAnswer: q.correctAnswer || null,
        explanation: q.explanation || 'Step-by-step solution provided.',
        explanationHi: q.explanationHi || '',
        subjectId: targetSubject._id,
        topic: q.topic || topic || '',
        difficulty: q.difficulty || 'medium',
        status: 'published'
      }))
    );

    const questionIds = insertedQuestions.map(q => q._id);

    // If admin only wants to add to Question Bank without publishing a full test
    if (req.body.saveOnlyToQuestionBank) {
      await logAdminAction(req, 'SAVE_AI_QUESTIONS_TO_BANK', 'QUESTION', null, { count: insertedQuestions.length, topic });
      return res.status(201).json({
        success: true,
        message: `🎉 Successfully saved ${insertedQuestions.length} AI-generated questions directly to Question Bank!`,
        questionCount: insertedQuestions.length
      });
    }

    const questionSnapshots = insertedQuestions.map(q => ({
      id: String(q._id),
      questionId: q._id,
      subjectName: targetSubject.name,
      topic: q.topic || topic || '',
      questionText: q.questionText,
      questionTextHi: q.questionTextHi,
      text: q.questionText,
      textHi: q.questionTextHi,
      options: q.options,
      correctAnswer: q.correctAnswer,
      correctOptionId: q.correctAnswer,
      explanation: q.explanation,
      explanationHi: q.explanationHi,
      positiveMarks,
      negativeMarks
    }));

    // 3. Create and publish Test in MongoDB
    const testDoc = await Test.create({
      title: title || `${targetExam ? targetExam.name : 'Competitive Exam'} - ${topic || 'Practice Test'}`,
      description: `Official AI-Curated ${questions.length}-Question Paper with full bilingual questions and step-by-step verified solutions.`,
      examId: targetExam ? targetExam._id : null,
      subjectId: targetSubject._id,
      categoryIds: targetExam ? targetExam.categoryIds : [],
      topic: topic || '',
      type: isLive ? 'live' : (type || 'topic_wise'),
      duration: durationMinutes || Math.max(10, Math.ceil(questions.length * 1.2)),
      totalMarks: questions.length * positiveMarks,
      positiveMarks,
      negativeMarks,
      questionIds,
      questionSnapshots,
      status: isLive ? 'live' : 'published',
      isMegaMock: isLive
    });

    await logAdminAction(req, 'PUBLISH_AI_PAPER', 'TEST', testDoc._id, { title: testDoc.title, questionCount: questions.length, type });

    res.status(201).json({
      success: true,
      message: `🎉 Paper published live to student portal with ${questions.length} questions!`,
      test: testDoc
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// ── 1-CLICK BULK 15 FULL MOCK TESTS PROVISIONER PER EXAM ──
router.post('/exams/:id/provision-15-mocks', async (req, res) => {
  try {
    const exam = await Exam.findById(req.params.id).populate('subjectIds categoryIds');
    if (!exam) {
      return res.status(404).json({ success: false, error: 'Exam not found' });
    }

    // Get all published questions or fallback
    let questions = await Question.find({ status: 'published' }).populate('subjectId', 'name');
    if (!questions || questions.length === 0) {
      let defaultSubject = await Subject.findOne();
      if (!defaultSubject) {
        defaultSubject = await Subject.create({ name: 'General Awareness', slug: 'general-awareness' });
      }
      questions = await Question.create([
        {
          questionText: `Which Article of the Indian Constitution provides for the Election Commission of India?`,
          questionTextHi: `भारतीय संविधान का कौन सा अनुच्छेद भारत के चुनाव आयोग का प्रावधान करता है?`,
          options: [
            { id: 'A', text: 'Article 324', textHi: 'अनुच्छेद 324' },
            { id: 'B', text: 'Article 356', textHi: 'अनुच्छेद 356' },
            { id: 'C', text: 'Article 280', textHi: 'अनुच्छेद 280' },
            { id: 'D', text: 'Article 370', textHi: 'अनुच्छेद 370' }
          ],
          correctAnswer: 'A',
          explanation: 'Article 324 of the Constitution vests superintendence, direction and control of elections in the Election Commission.',
          explanationHi: 'संविधान का अनुच्छेद 324 चुनावों के अधीक्षण, निर्देशन और नियंत्रण का अधिकार चुनाव आयोग को देता है।',
          subjectId: defaultSubject._id,
          difficulty: 'easy',
          status: 'published'
        }
      ]);
    }

    const questionIds = questions.map(q => q._id);
    const questionSnapshots = questions.map(q => ({
      questionId: q._id,
      questionText: q.questionText,
      questionTextHi: q.questionTextHi || '',
      options: q.options,
      correctAnswer: q.correctAnswer,
      explanation: q.explanation,
      explanationHi: q.explanationHi || '',
      subjectName: q.subjectId?.name || 'General Section',
      difficulty: q.difficulty || 'medium',
      positiveMarks: exam.positiveMarks !== undefined ? Number(exam.positiveMarks) : 1,
      negativeMarks: exam.negativeMarks !== undefined ? Number(exam.negativeMarks) : 0
    }));

    // Safe Category IDs
    const safeCategoryIds = exam.categoryIds 
      ? exam.categoryIds.map(c => c?._id || c).filter(Boolean) 
      : [];

    const createdTests = [];
    for (let i = 1; i <= 15; i++) {
      const mockNum = i < 10 ? `0${i}` : `${i}`;
      const testTitle = `${exam.name} Official Full Mock #${mockNum}`;

      // Check if test already exists to avoid duplicate spam
      let existing = await Test.findOne({ examId: exam._id, title: testTitle });
      if (!existing) {
        const newTest = await Test.create({
          title: testTitle,
          description: `Official 100-Question CBT Simulation Paper according to ${exam.name} latest exam rules. Sectional timer & national ranking enabled.`,
          examId: exam._id,
          categoryIds: safeCategoryIds,
          type: 'full_mock',
          difficulty: i <= 5 ? 'easy' : (i <= 10 ? 'medium' : 'hard'),
          duration: exam.duration || 60,
          totalMarks: exam.totalMarks || (questionIds.length * (exam.positiveMarks || 2)),
          positiveMarks: exam.positiveMarks !== undefined ? Number(exam.positiveMarks) : 1,
          negativeMarks: exam.negativeMarks !== undefined ? Number(exam.negativeMarks) : 0,
          sections: [{
            id: 'sec_1',
            name: 'General Section',
            questionIds: questionIds,
            positiveMarks: exam.positiveMarks !== undefined ? Number(exam.positiveMarks) : 1,
            negativeMarks: exam.negativeMarks !== undefined ? Number(exam.negativeMarks) : 0
          }],
          questionIds,
          questionSnapshots,
          status: 'live',
          createdBy: req.user?._id || null
        });
        createdTests.push(newTest);
      } else {
        createdTests.push(existing);
      }
    }

    await logAdminAction(req, 'PROVISION_15_MOCKS', 'EXAM', exam._id, { examName: exam.name, count: createdTests.length });

    res.status(201).json({
      success: true,
      message: `🎉 Successfully verified and provisioned 15 Official Full Mocks for ${exam.name}!`,
      count: createdTests.length,
      tests: createdTests
    });
  } catch (err) {
    console.error('💥 [provision-15-mocks Error]:', err);
    res.status(400).json({ success: false, error: err.message });
  }
});

// ── PROVISION TOPIC-WISE CHAPTER PRACTICE DRILL ──
router.post('/tests/provision-topic-practice', async (req, res) => {
  try {
    const { examId, subjectId, topic, questionCount = 15 } = req.body;

    let exam = await Exam.findById(examId);
    if (!exam) exam = await Exam.findOne();
    let subject = await Subject.findById(subjectId);
    if (!subject) subject = await Subject.findOne();

    const title = `${subject?.name || 'General'}: ${topic} Chapter Drill`;
    
    // 1. Look for matching questions strictly for this topic first
    let query = { status: 'published' };
    if (topic && topic !== 'all') {
      query.topic = new RegExp(topic, 'i');
    }
    if (subject?._id) {
      query.subjectId = subject._id;
    }

    let questions = await Question.find(query).limit(Number(questionCount)).populate('subjectId', 'name');
    
    // 2. If no strict topic match, search subject questions
    if (questions.length === 0 && subject?._id) {
      questions = await Question.find({ subjectId: subject._id, status: 'published' }).limit(Number(questionCount)).populate('subjectId', 'name');
    }

    if (questions.length === 0) {
      return res.status(400).json({
        success: false,
        error: `No questions found for topic "${topic}". Please upload or add questions for this topic in Question Bank first.`
      });
    }

    const questionIds = questions.map(q => q._id);
    const questionSnapshots = questions.map(q => ({
      questionId: q._id,
      questionText: q.questionText,
      questionTextHi: q.questionTextHi || '',
      options: q.options,
      correctAnswer: q.correctAnswer,
      explanation: q.explanation,
      explanationHi: q.explanationHi || '',
      subjectName: subject?.name || 'General',
      difficulty: q.difficulty || 'medium',
      positiveMarks: 2,
      negativeMarks: 0.50
    }));

    const test = await Test.create({
      title,
      description: `High-yield ${questions.length}-question chapter speed drill on ${topic}. Focus on accuracy and speed.`,
      examId: exam?._id,
      subjectId: subject?._id,
      topic,
      type: 'topic_wise',
      duration: Math.ceil(questions.length * 1.2),
      totalMarks: questions.length * 2,
      positiveMarks: 2,
      negativeMarks: 0.50,
      sections: [{
        id: 'sec_1',
        name: topic || subject?.name || 'Chapter Drill',
        questionIds,
        positiveMarks: 2,
        negativeMarks: 0.50
      }],
      questionIds,
      questionSnapshots,
      status: 'live',
      createdBy: req.user?._id || null
    });

    await logAdminAction(req, 'PROVISION_TOPIC_PRACTICE', 'TEST', test._id, { topic, subject: subject?.name });

    res.status(201).json({
      success: true,
      message: `🎉 ${title} has been created and published live!`,
      test
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.post('/tests', async (req, res) => {
  try {
    const { 
      title, 
      description, 
      examId, 
      subjectId, 
      topic, 
      categoryIds, 
      type, 
      duration, 
      totalMarks, 
      positiveMarks, 
      negativeMarks, 
      sections, 
      questionIds, 
      status, 
      startAt, 
      endAt,
      liveStartDate,
      liveEndDate,
      isFree,
      requiresPass,
      accessType
    } = req.body;

    let questionSnapshots = [];
    const allQIds = questionIds || sections?.flatMap(s => s.questionIds) || [];
    
    if (allQIds.length > 0) {
      const dbQuestions = await Question.find({ _id: { $in: allQIds } }).populate('subjectId', 'name');
      questionSnapshots = dbQuestions.map(q => ({
        questionId: q._id,
        questionText: q.questionText,
        options: q.options,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation,
        subjectName: q.subjectId?.name || 'General',
        difficulty: q.difficulty,
        positiveMarks: positiveMarks !== undefined ? Number(positiveMarks) : 1,
        negativeMarks: negativeMarks !== undefined ? Number(negativeMarks) : 0
      }));
    }

    const effectiveIsFree = isFree === true || accessType === 'free';

    if (examId && title) {
      const existingTest = await Test.findOne({
        examId,
        title: { $regex: new RegExp(`^${title.trim()}$`, 'i') }
      });
      if (existingTest) {
        return res.status(409).json({
          success: false,
          error: `A test paper titled "${title}" already exists under this exam.`,
          test: existingTest
        });
      }
    }

    let finalCategoryIds = Array.isArray(categoryIds) && categoryIds.length > 0 ? categoryIds : [];
    if (finalCategoryIds.length === 0 && examId) {
      const parentExam = await Exam.findById(examId).select('categoryIds');
      if (parentExam && parentExam.categoryIds?.length > 0) {
        finalCategoryIds = parentExam.categoryIds;
      }
    }

    const test = await Test.create({
      title,
      description: description || '',
      examId,
      categoryIds: finalCategoryIds,
      type: type || 'full_mock',
      duration: duration || 60,
      totalMarks: totalMarks || 200,
      positiveMarks: positiveMarks !== undefined ? Number(positiveMarks) : 1,
      negativeMarks: negativeMarks !== undefined ? Number(negativeMarks) : 0,
      sections: sections || [],
      questionIds: allQIds,
      questionSnapshots,
      subjectId: subjectId || null,
      topic: topic || '',
      status: status || 'scheduled',
      isFree: effectiveIsFree,
      requiresPass: !effectiveIsFree,
      accessType: effectiveIsFree ? 'free' : (accessType || 'pass_required'),
      startAt: startAt || liveStartDate || null,
      endAt: endAt || liveEndDate || null,
      liveStartDate: liveStartDate || startAt || null,
      isLive: type === 'live' || status === 'live',
      targetAudience: req.body.targetAudience || 'all',
      isTeacherExclusive: req.body.targetAudience === 'coaching_teachers_only' || !!req.body.isTeacherExclusive,
      createdBy: req.user._id
    });

    cacheEngine.invalidateByTag('tests');
    await logAdminAction(req, 'CREATE_TEST', 'TEST', test._id, { title, type, status, isFree: effectiveIsFree });
    res.status(201).json({ success: true, test });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

const handleUpdateTest = async (req, res) => {
  try {
    const test = await Test.findById(req.params.id);
    if (!test) return res.status(404).json({ success: false, error: 'Test not found' });

    if (req.body.isFree !== undefined) {
      req.body.requiresPass = !req.body.isFree;
      req.body.accessType = req.body.isFree ? 'free' : 'pass_required';
    }

    if (req.body.liveStartDate || req.body.startAt) {
      req.body.startAt = req.body.startAt || req.body.liveStartDate;
      req.body.liveStartDate = req.body.liveStartDate || req.body.startAt;
    }
    if (req.body.liveEndDate || req.body.endAt) {
      req.body.endAt = req.body.endAt || req.body.liveEndDate;
      req.body.liveEndDate = req.body.liveEndDate || req.body.endAt;
    }

    if (req.body.status === 'scheduled' || req.body.status === 'live' || req.body.status === 'published') {
      if (!test.questionSnapshots || test.questionSnapshots.length === 0) {
        const allQIds = req.body.questionIds || test.questionIds || [];
        const dbQuestions = await Question.find({ _id: { $in: allQIds } }).populate('subjectId', 'name');
        req.body.questionSnapshots = dbQuestions.map(q => ({
          questionId: q._id,
          questionText: q.questionText,
          options: q.options,
          correctAnswer: q.correctAnswer,
          explanation: q.explanation,
          subjectName: q.subjectId?.name || 'General',
          difficulty: q.difficulty,
          positiveMarks: test.positiveMarks,
          negativeMarks: test.negativeMarks
        }));
      }
    }

    // If updating examId and no categoryIds passed, auto-inherit parent exam's categoryIds
    if (req.body.examId && (!req.body.categoryIds || req.body.categoryIds.length === 0)) {
      const parentExam = await Exam.findById(req.body.examId).select('categoryIds');
      if (parentExam && parentExam.categoryIds?.length > 0) {
        req.body.categoryIds = parentExam.categoryIds;
      }
    }

    // Ensure exact numerical values for marking scheme (strictly preserving 0)
    if (req.body.positiveMarks !== undefined && req.body.positiveMarks !== null) {
      req.body.positiveMarks = Number(req.body.positiveMarks);
    }
    if (req.body.negativeMarks !== undefined && req.body.negativeMarks !== null) {
      req.body.negativeMarks = Number(req.body.negativeMarks);
    }
    if (req.body.duration !== undefined && req.body.duration !== null) {
      req.body.duration = Number(req.body.duration);
    }
    if (req.body.totalMarks !== undefined && req.body.totalMarks !== null) {
      req.body.totalMarks = Number(req.body.totalMarks);
    }
    if (req.body.questionIds && Array.isArray(req.body.questionIds) && !req.body.totalQuestions) {
      req.body.totalQuestions = req.body.questionIds.length;
    }

    // Auto-generate instructions if description is empty
    if (!req.body.description && !test.description) {
      const parentExam = await Exam.findById(req.body.examId || test.examId).select('name conductingBody');
      req.body.description = generateDefaultInstructions({
        examName: parentExam?.name || 'Competitive Exam',
        title: req.body.title || test.title,
        duration: req.body.duration || test.duration || 60,
        totalQuestions: req.body.totalQuestions || test.totalQuestions || 50,
        totalMarks: req.body.totalMarks || test.totalMarks || 50,
        positiveMarks: req.body.positiveMarks !== undefined ? req.body.positiveMarks : (test.positiveMarks || 1),
        negativeMarks: req.body.negativeMarks !== undefined ? req.body.negativeMarks : (test.negativeMarks || 0),
        type: req.body.type || test.type || 'full_mock',
        conductingBody: parentExam?.conductingBody
      });
    }

    const updated = await Test.findByIdAndUpdate(req.params.id, req.body, { new: true });
    cacheEngine.invalidateByTag('tests');
    await logAdminAction(req, 'UPDATE_TEST', 'TEST', updated._id, req.body);
    res.json({ success: true, test: updated });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
};
// Bulk Toggle Test Access (Free <-> Premium Pass)
router.patch('/tests/bulk-access', async (req, res) => {
  try {
    const { testIds, isFree } = req.body;
    if (!testIds || !Array.isArray(testIds) || testIds.length === 0) {
      return res.status(400).json({ success: false, error: 'No test IDs provided' });
    }

    await Test.updateMany(
      { _id: { $in: testIds } },
      {
        $set: {
          isFree: !!isFree,
          requiresPass: !isFree,
          accessType: isFree ? 'free' : 'pass_required'
        }
      }
    );

    cacheEngine.invalidateByTag('tests');
    await logAdminAction(req, 'BULK_TOGGLE_TEST_ACCESS', 'TEST', null, { count: testIds.length, isFree: !!isFree });
    res.json({
      success: true,
      message: `Updated ${testIds.length} tests to ${isFree ? 'FREE DEMO' : 'PREMIUM (Pass Required)'}`
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.patch('/tests/:id', handleUpdateTest);
router.put('/tests/:id', handleUpdateTest);

// 1-Click Toggle Test Access Type (Free <-> Test Pass)
router.patch('/tests/:id/toggle-access', async (req, res) => {
  try {
    const test = await Test.findById(req.params.id);
    if (!test) return res.status(404).json({ success: false, error: 'Test not found' });

    const newIsFree = !test.isFree;
    const updated = await Test.findByIdAndUpdate(req.params.id, {
      isFree: newIsFree,
      requiresPass: !newIsFree,
      accessType: newIsFree ? 'free' : 'pass_required'
    }, { new: true });

    cacheEngine.invalidateByTag('tests');
    await logAdminAction(req, 'TOGGLE_TEST_ACCESS', 'TEST', test._id, { isFree: newIsFree });
    res.json({ 
      success: true, 
      message: `Test is now ${newIsFree ? 'FREE (Demo Access)' : 'PREMIUM (Test Pass Required)'}`, 
      test: updated 
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.delete('/tests/:id', async (req, res) => {
  try {
    const deletedTest = await Test.findByIdAndDelete(req.params.id);
    cacheEngine.invalidateByTag('tests');
    cacheEngine.delPattern('hierarchy*');
    await logAdminAction(req, 'DELETE_TEST_PERMANENT', 'TEST', req.params.id);
    res.json({ success: true, message: 'Test permanently removed from MongoDB database' });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// Bulk Hard Delete Tests from Database
router.post('/tests/bulk-delete', async (req, res) => {
  try {
    const { testIds } = req.body;
    if (!testIds || !Array.isArray(testIds) || testIds.length === 0) {
      return res.status(400).json({ success: false, error: 'No test IDs provided' });
    }

    const result = await Test.deleteMany({ _id: { $in: testIds } });

    cacheEngine.invalidateByTag('tests');
    cacheEngine.delPattern('hierarchy*');
    await logAdminAction(req, 'BULK_DELETE_TESTS_PERMANENT', 'TEST', null, { count: result.deletedCount });
    res.json({
      success: true,
      message: `Permanently deleted ${result.deletedCount} tests from MongoDB database`
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

/* ==========================================================================
   10. LIVE TEST CONTROLS
   ========================================================================== */
router.get('/live-tests', async (req, res) => {
  try {
    const liveTests = await Test.find({ 
      $or: [{ type: 'live' }, { status: 'live' }],
      status: { $ne: 'archived' }
    }).populate('examId', 'name shortName');

    const enriched = await Promise.all(liveTests.map(async (t) => {
      const attemptsCount = await TestAttempt.countDocuments({ testId: t._id });
      const avgScoreResult = await TestAttempt.aggregate([
        { $match: { testId: t._id } },
        { $group: { _id: null, avgScore: { $avg: "$score" }, topScore: { $max: "$score" } } }
      ]);

      return {
        ...t.toObject(),
        realAttemptsCount: attemptsCount,
        liveAvgScore: avgScoreResult[0]?.avgScore?.toFixed(1) || 0,
        liveTopScore: avgScoreResult[0]?.topScore || 0
      };
    }));

    res.json({ success: true, count: enriched.length, liveTests: enriched });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/live-tests/:id/start', async (req, res) => {
  try {
    const test = await Test.findByIdAndUpdate(
      req.params.id, 
      { status: 'live', startAt: new Date() }, 
      { new: true }
    );
    io.emit('live_test_status_changed', { testId: test._id, status: 'live' });
    await logAdminAction(req, 'START_LIVE_TEST', 'TEST', test._id);
    res.json({ success: true, test });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.post('/live-tests/:id/pause', async (req, res) => {
  try {
    const test = await Test.findByIdAndUpdate(req.params.id, { status: 'paused' }, { new: true });
    io.emit('live_test_status_changed', { testId: test._id, status: 'paused' });
    await logAdminAction(req, 'PAUSE_LIVE_TEST', 'TEST', test._id);
    res.json({ success: true, test });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.post('/live-tests/:id/extend', async (req, res) => {
  try {
    const { minutes } = req.body;
    const additionalMinutes = parseInt(minutes) || 5;

    const test = await Test.findByIdAndUpdate(
      req.params.id, 
      { $inc: { duration: additionalMinutes } }, 
      { new: true }
    );

    io.emit('live_test_time_extended', {
      testId: test._id,
      additionalMinutes,
      newDuration: test.duration,
      announcement: `⏱️ Admin extended live test time by +${additionalMinutes} minutes!`
    });

    await logAdminAction(req, 'EXTEND_LIVE_TEST_TIME', 'TEST', test._id, { additionalMinutes });
    res.json({ success: true, test, additionalMinutes });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.post('/live-tests/:id/broadcast', async (req, res) => {
  try {
    const { message } = req.body;
    io.emit('live_test_announcement', {
      testId: req.params.id,
      message,
      timestamp: new Date().toISOString()
    });

    await logAdminAction(req, 'BROADCAST_ALERT', 'TEST', req.params.id, { message });
    res.json({ success: true, message: 'Broadcast emitted' });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.post('/live-tests/:id/end', async (req, res) => {
  try {
    const test = await Test.findByIdAndUpdate(
      req.params.id, 
      { status: 'completed', endAt: new Date() }, 
      { new: true }
    );
    io.emit('live_test_status_changed', { testId: test._id, status: 'completed' });
    await logAdminAction(req, 'END_LIVE_TEST', 'TEST', test._id);
    res.json({ success: true, test });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

/* ==========================================================================
   11. SHORT NOTES CMS
   ========================================================================== */
router.get('/notes', async (req, res) => {
  try {
    const filter = { status: { $ne: 'archived' } };
    if (req.query.examId) {
      filter.examIds = req.query.examId;
    }
    const notes = await Note.find(filter)
      .populate('categoryIds', 'name')
      .populate('examIds', 'name conductingBody')
      .populate('subjectId', 'name icon')
      .sort({ createdAt: -1 });
    res.json({ success: true, count: notes.length, notes });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/notes', async (req, res) => {
  try {
    const { title, content, contentMarkdown, categoryIds, examIds, pdfUrl, subject, subjectId, materialType, isFree, readTimeMinutes } = req.body;
    const slug = req.body.slug || title.toLowerCase().replace(/[^a-z0-9]+/g, '-');

    let examName = req.body.examName || '';
    if (!examName && examIds && examIds.length > 0) {
      const parentExam = await Exam.findById(examIds[0]).select('name');
      if (parentExam) examName = parentExam.name;
    }

    const note = await Note.create({
      title,
      slug,
      content: content || contentMarkdown || '',
      contentMarkdown: contentMarkdown || content || '',
      subject: subject || 'General Studies',
      subjectId: subjectId || null,
      categoryIds: categoryIds || [],
      examIds: examIds || [],
      examName,
      materialType: materialType || 'revision_notes',
      pdfUrl: pdfUrl || '',
      isFree: isFree !== undefined ? isFree : true,
      requiresPass: isFree === false,
      readTimeMinutes: readTimeMinutes || 5,
      status: 'published',
      isPublished: true,
      createdBy: req.user._id
    });

    if (cacheEngine && cacheEngine.invalidateByTag) {
      cacheEngine.invalidateByTag('notes');
    }

    await logAdminAction(req, 'CREATE_NOTE', 'NOTE', note._id, { title });
    res.status(201).json({ success: true, note });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.patch('/notes/:id', async (req, res) => {
  try {
    const updates = { ...req.body };
    if (updates.content && !updates.contentMarkdown) {
      updates.contentMarkdown = updates.content;
    } else if (updates.contentMarkdown && !updates.content) {
      updates.content = updates.contentMarkdown;
    }
    if (updates.isFree !== undefined) {
      updates.requiresPass = !updates.isFree;
    }

    const note = await Note.findByIdAndUpdate(req.params.id, updates, { new: true })
      .populate('categoryIds', 'name')
      .populate('examIds', 'name conductingBody');

    if (cacheEngine && cacheEngine.invalidateByTag) {
      cacheEngine.invalidateByTag('notes');
    }

    await logAdminAction(req, 'UPDATE_NOTE', 'NOTE', note._id, req.body);
    res.json({ success: true, note });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.delete('/notes/:id', async (req, res) => {
  try {
    await Note.findByIdAndUpdate(req.params.id, { status: 'archived' });
    if (cacheEngine && cacheEngine.invalidateByTag) {
      cacheEngine.invalidateByTag('notes');
    }
    await logAdminAction(req, 'ARCHIVE_NOTE', 'NOTE', req.params.id);
    res.json({ success: true, message: 'Note archived' });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

/* ==========================================================================
   12. USER MANAGEMENT
   ========================================================================== */
router.get('/users', async (req, res) => {
  try {
    const { search, role, status } = req.query;
    const filter = {};

    if (role) filter.role = role;
    if (status) filter.status = status;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    const users = await User.find(filter).select('-passwordHash').sort({ createdAt: -1 });
    res.json({ success: true, count: users.length, users });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Create new user / SuperAdmin / Admin (Restricted to SUPER_ADMIN)
router.post('/users', requireRole('SUPER_ADMIN'), async (req, res) => {
  try {
    const { name, email, password, role, selectedState, qualification, instituteName } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, error: 'Name, email, and password are required.' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(400).json({ success: false, error: 'A user with this email address already exists.' });
    }

    if (password.length < 6) {
      return res.status(400).json({ success: false, error: 'Password must be at least 6 characters.' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const newUser = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      role: role || 'STUDENT',
      selectedState: selectedState || 'All India',
      qualification: qualification || 'Graduate',
      instituteName: instituteName || undefined,
      status: 'active'
    });

    await logAdminAction(req, 'CREATE_USER', 'USER', newUser._id, { email: newUser.email, role: newUser.role });

    const userObj = newUser.toObject();
    delete userObj.passwordHash;

    res.status(201).json({ success: true, user: userObj });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.patch('/users/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    const user = await User.findByIdAndUpdate(req.params.id, { status }, { new: true }).select('-passwordHash');
    await logAdminAction(req, 'CHANGE_USER_STATUS', 'USER', user._id, { status });
    res.json({ success: true, user });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.patch('/users/:id/role', requireRole('SUPER_ADMIN'), async (req, res) => {
  try {
    const { role } = req.body;
    const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true }).select('-passwordHash');
    await logAdminAction(req, 'CHANGE_USER_ROLE', 'USER', user._id, { role });
    res.json({ success: true, user });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.patch('/users/:id/teacher-assignments', requireRole('SUPER_ADMIN'), async (req, res) => {
  try {
    const { assignedCategories, assignedExams, assignedSubjects, instituteName } = req.body;
    const updatePayload = {};
    if (assignedCategories !== undefined) updatePayload.assignedCategories = assignedCategories;
    if (assignedExams !== undefined) updatePayload.assignedExams = assignedExams;
    if (assignedSubjects !== undefined) updatePayload.assignedSubjects = assignedSubjects;
    if (instituteName !== undefined) updatePayload.instituteName = instituteName;

    const user = await User.findByIdAndUpdate(
      req.params.id,
      updatePayload,
      { new: true }
    ).select('-passwordHash');
    await logAdminAction(req, 'UPDATE_TEACHER_ASSIGNMENTS', 'USER', user._id, updatePayload);
    res.json({ success: true, user });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

/* ==========================================================================
   13. RESULTS & LEADERBOARDS
   ========================================================================== */
router.get('/results', async (req, res) => {
  try {
    const { testId } = req.query;
    const filter = {};
    if (testId) filter.testId = testId;

    const attempts = await TestAttempt.find(filter)
      .populate('userId', 'name email selectedState')
      .populate('testId', 'title examName totalMarks')
      .sort({ score: -1, accuracy: -1 });

    res.json({ success: true, count: attempts.length, results: attempts });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/* ==========================================================================
   14. BROADCAST NOTIFICATIONS
   ========================================================================== */
router.get('/notifications', async (req, res) => {
  try {
    const notifications = await Notification.find().sort({ createdAt: -1 });
    res.json({ success: true, count: notifications.length, notifications });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/notifications', async (req, res) => {
  try {
    const { title, message, targetAudience, examId, stateId, qualificationId } = req.body;
    const notification = await Notification.create({
      title,
      message,
      targetAudience: targetAudience || 'All Candidates',
      examId: examId || null,
      stateId: stateId || null,
      qualificationId: qualificationId || null,
      sentBy: req.user._id,
      isDispatched: true
    });

    io.emit('push_notification', {
      id: notification._id,
      title,
      message,
      targetAudience
    });

    await logAdminAction(req, 'SEND_NOTIFICATION', 'NOTIFICATION', notification._id, { title, targetAudience });
    res.status(201).json({ success: true, notification });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

/* ==========================================================================
   15. AUDIT LOGS
   ========================================================================== */
router.get('/audit-logs', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip = (page - 1) * limit;

    const { action, entityType } = req.query;
    const filter = {};
    if (action) filter.action = action;
    if (entityType) filter.entityType = entityType;

    const [logs, total] = await Promise.all([
      AuditLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      AuditLog.countDocuments(filter)
    ]);

    res.json({
      success: true,
      logs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/* ==========================================================================
   16. HERO BANNERS & LIVE ARENA PROMOTIONS CONTROLLER
   ========================================================================== */
router.get('/banners', async (req, res) => {
  try {
    const banners = await Banner.find()
      .populate('testId', 'title duration totalMarks positiveMarks negativeMarks questionIds type status')
      .sort({ sortOrder: 1, createdAt: -1 });
    res.json({ success: true, count: banners.length, banners });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/banners', async (req, res) => {
  try {
    const { title, subtitle, badgeText, ctaText, targetUrl, testId, bgGradient, candidateCount, countdownEndAt, sortOrder, isActive } = req.body;
    const banner = await Banner.create({
      title,
      subtitle: subtitle || '',
      badgeText: badgeText || 'LIVE ARENA',
      ctaText: ctaText || 'Join Live Test Now',
      targetUrl: targetUrl || '/user/live-tests',
      testId: testId || null,
      bgGradient: bgGradient || 'from-[#12132e] via-[#1a1b49] to-[#0d0e24]',
      candidateCount: candidateCount || 0,
      countdownEndAt: countdownEndAt || null,
      sortOrder: sortOrder || 1,
      isActive: isActive !== undefined ? isActive : true,
      createdBy: req.user._id
    });

    await logAdminAction(req, 'CREATE_BANNER', 'BANNER', banner._id, { title });
    cacheEngine.del('banners');
    cacheEngine.delPattern('banner*');
    res.status(201).json({ success: true, banner });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.patch('/banners/:id', async (req, res) => {
  try {
    const updated = await Banner.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updated) return res.status(404).json({ success: false, error: 'Banner not found' });

    cacheEngine.del('banners');
    cacheEngine.delPattern('banner*');
    await logAdminAction(req, 'UPDATE_BANNER', 'BANNER', updated._id, req.body);
    res.json({ success: true, banner: updated });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.delete('/banners/:id', async (req, res) => {
  try {
    const banner = await Banner.findByIdAndDelete(req.params.id);
    if (!banner) return res.status(404).json({ success: false, error: 'Banner not found' });

    cacheEngine.del('banners');
    cacheEngine.delPattern('banner*');
    await logAdminAction(req, 'DELETE_BANNER', 'BANNER', banner._id, { title: banner.title });
    res.json({ success: true, message: 'Banner deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/* ==========================================================================
   REVIEW & APPROVAL QUEUE (Uploader -> Checker -> Publisher Workflow)
   ========================================================================== */
router.get('/review-queue', async (req, res) => {
  try {
    const { filter = 'pending' } = req.query;
    const query = filter === 'all'
      ? { reviewStatus: { $in: ['pending', 'changes_requested'] } }
      : filter === 'changes_requested'
        ? { reviewStatus: 'changes_requested' }
        : { $or: [{ status: 'review' }, { reviewStatus: 'pending' }] };

    const items = await Test.find(query)
      .select('title paperCode examId type totalQuestions totalMarks duration positiveMarks negativeMarks status reviewStatus reviewerNotes submittedBy reviewedBy reviewedAt seriesName isDailyLiveSeries dailySlotDate targetAudience createdAt')
      .populate('examId', 'name shortName')
      .populate('submittedBy', 'name email role staffDesignation')
      .populate('reviewedBy', 'name email role')
      .sort({ createdAt: -1 })
      .lean();

    res.json({ success: true, count: items.length, items });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/review-queue/:id/approve', async (req, res) => {
  try {
    const canReview = ['SUPER_ADMIN', 'ADMIN'].includes(req.user.role)
      || (Array.isArray(req.user.staffPermissions) && (req.user.staffPermissions.includes('REVIEW_CONTENT') || req.user.staffPermissions.includes('PUBLISH_LIVE')));
    if (!canReview) {
      return res.status(403).json({ success: false, error: 'You do not have review/publish permission.' });
    }
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, error: 'Invalid test ID.' });
    }
    const { targetStatus = 'published', notes = '' } = req.body;
    const safeStatus = ['published', 'live', 'scheduled'].includes(targetStatus) ? targetStatus : 'published';
    const test = await Test.findById(req.params.id);
    if (!test) return res.status(404).json({ success: false, error: 'Paper not found.' });

    test.status = safeStatus;
    test.reviewStatus = 'approved';
    test.reviewerNotes = String(notes || '').slice(0, 1000);
    test.reviewedBy = req.user._id;
    test.reviewedAt = new Date();
    if (safeStatus === 'live') {
      test.isLive = true;
      test.liveStartDate = test.liveStartDate || new Date();
      test.liveEndDate = test.liveEndDate || new Date(Date.now() + 24 * 3600 * 1000);
    }
    await test.save();

    cacheEngine.invalidateByTag('tests');
    cacheEngine.invalidateByTag('daily-live');
    cacheEngine.invalidateByTag('public-stats');
    await logAdminAction(req, 'APPROVE_PAPER', 'TEST', test._id, { targetStatus: safeStatus, notes });
    res.json({ success: true, test });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/review-queue/:id/reject', async (req, res) => {
  try {
    const canReview = ['SUPER_ADMIN', 'ADMIN'].includes(req.user.role)
      || (Array.isArray(req.user.staffPermissions) && req.user.staffPermissions.includes('REVIEW_CONTENT'));
    if (!canReview) {
      return res.status(403).json({ success: false, error: 'You do not have review permission.' });
    }
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, error: 'Invalid test ID.' });
    }
    const { notes = 'Please verify answers and formatting before resubmitting.' } = req.body;
    const test = await Test.findById(req.params.id);
    if (!test) return res.status(404).json({ success: false, error: 'Paper not found.' });

    test.status = 'draft';
    test.reviewStatus = 'changes_requested';
    test.reviewerNotes = String(notes).slice(0, 1000);
    test.reviewedBy = req.user._id;
    test.reviewedAt = new Date();
    await test.save();

    cacheEngine.invalidateByTag('tests');
    cacheEngine.invalidateByTag('daily-live');
    await logAdminAction(req, 'REQUEST_PAPER_CHANGES', 'TEST', test._id, { notes });
    res.json({ success: true, test });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/* ==========================================================================
   DAILY LIVE TEST SERIES SCHEDULER (1 Live Test Per Day)
   ========================================================================== */
router.get('/daily-live-series', async (req, res) => {
  try {
    const items = await Test.find({ isDailyLiveSeries: true })
      .select('title paperCode seriesName dailySlotDate liveStartDate liveEndDate duration totalQuestions totalMarks positiveMarks negativeMarks status isLive examId registeredCandidatesCount attemptsCount isFree')
      .populate('examId', 'name shortName')
      .sort({ dailySlotDate: 1, liveStartDate: 1 })
      .lean();
    res.json({ success: true, count: items.length, series: items });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/daily-live-series/schedule', async (req, res) => {
  try {
    const { testIds, seriesName, startDate, startTime = '10:00', durationHours = 12 } = req.body;
    if (!Array.isArray(testIds) || testIds.length === 0 || !startDate) {
      return res.status(400).json({ success: false, error: 'Select at least one test and a start date.' });
    }
    const [hh, mm] = String(startTime).split(':').map(n => Number(n) || 0);
    const baseDate = new Date(`${startDate}T00:00:00+05:30`);
    if (isNaN(baseDate.getTime())) {
      return res.status(400).json({ success: false, error: 'Invalid start date format (use YYYY-MM-DD).' });
    }

    const updated = [];
    for (let i = 0; i < testIds.length; i++) {
      const tid = testIds[i];
      if (!mongoose.Types.ObjectId.isValid(tid)) continue;
      const slotStart = new Date(baseDate.getTime() + i * 86400000 + hh * 3600000 + mm * 60000);
      const slotEnd = new Date(slotStart.getTime() + Math.max(1, Number(durationHours) || 12) * 3600000);
      const istDate = new Date(slotStart.getTime() + 5.5 * 3600000).toISOString().slice(0, 10);
      const isActiveNow = Date.now() >= slotStart.getTime() && Date.now() <= slotEnd.getTime();

      const t = await Test.findByIdAndUpdate(
        tid,
        {
          $set: {
            isDailyLiveSeries: true,
            isLive: true,
            type: 'live',
            seriesName: String(seriesName || 'Daily Live Test Series').trim(),
            dailySlotDate: istDate,
            liveStartDate: slotStart,
            liveEndDate: slotEnd,
            startAt: slotStart,
            endAt: slotEnd,
            status: isActiveNow ? 'live' : 'scheduled'
          }
        },
        { new: true }
      ).select('title dailySlotDate liveStartDate liveEndDate status paperCode seriesName');

      if (t) updated.push(t);
    }

    cacheEngine.invalidateByTag('tests');
    cacheEngine.invalidateByTag('daily-live');
    cacheEngine.invalidateByTag('public-stats');
    await logAdminAction(req, 'SCHEDULE_DAILY_LIVE_SERIES', 'TEST', null, { seriesName, count: updated.length, startDate });
    res.json({ success: true, count: updated.length, scheduled: updated });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/* ==========================================================================
   COACHING TEACHERS DIRECTORY & VERIFICATION
   ========================================================================== */
router.get('/teachers', async (req, res) => {
  try {
    const teachers = await User.find({
      $or: [{ role: 'TEACHER' }, { isEducatorVerified: true }, { instituteName: { $ne: '' } }]
    })
      .select('name email phone role instituteName coachingWatermark isEducatorVerified status createdAt')
      .sort({ createdAt: -1 })
      .lean();
    res.json({ success: true, count: teachers.length, teachers });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.patch('/teachers/:id/verify', requireRole('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, error: 'Invalid user ID.' });
    }
    const { isEducatorVerified, role } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, error: 'User not found.' });
    user.isEducatorVerified = Boolean(isEducatorVerified);
    if (role === 'TEACHER' && user.role === 'STUDENT') user.role = 'TEACHER';
    await user.save();
    await logAdminAction(req, 'VERIFY_TEACHER', 'USER', user._id, { isEducatorVerified: user.isEducatorVerified });
    res.json({ success: true, teacher: user.toJSON() });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

/* ==========================================================================
   PAPER SECTION BUILDER & QUESTION ARRANGER
   ========================================================================== */
router.get('/tests/:id/structure', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, error: 'Invalid test ID.' });
    }
    const test = await Test.findById(req.params.id)
      .populate('examId', 'name shortName')
      .lean();
    if (!test) return res.status(404).json({ success: false, error: 'Test not found.' });

    const snapshots = Array.isArray(test.questionSnapshots) ? test.questionSnapshots : [];
    const snapMap = new Map();
    snapshots.forEach((s, idx) => {
      const k1 = s.id ? String(s.id) : '';
      const k2 = s.questionId ? String(s.questionId) : '';
      const k3 = s._id ? String(s._id) : '';
      const normalized = { ...s, id: k1 || k2 || k3 || `${test._id}_q_${idx}` };
      if (k1) snapMap.set(k1, normalized);
      if (k2) snapMap.set(k2, normalized);
      if (k3) snapMap.set(k3, normalized);
    });

    // Ensure every question snapshot appears in a section
    let rawSections = Array.isArray(test.sections) && test.sections.length > 0 ? test.sections : [];
    if (rawSections.length === 0) {
      rawSections = [{
        id: 'sec_1',
        name: 'General Section',
        subjectId: test.subjectId || null,
        positiveMarks: test.positiveMarks ?? 1,
        negativeMarks: test.negativeMarks ?? 0,
        questionIds: snapshots.map((s, i) => String(s.id || s.questionId || s._id || `${test._id}_q_${i}`))
      }];
    }

    const usedIds = new Set();
    const sections = rawSections.map((sec, idx) => {
      const secQs = (Array.isArray(sec.questionIds) ? sec.questionIds : [])
        .map(qid => snapMap.get(String(qid)))
        .filter(Boolean);
      secQs.forEach(q => usedIds.add(String(q.id)));
      return {
        id: sec.id || `sec_${idx + 1}`,
        name: sec.name || `Section ${idx + 1}`,
        subjectId: sec.subjectId || null,
        positiveMarks: sec.positiveMarks ?? test.positiveMarks ?? 1,
        negativeMarks: sec.negativeMarks ?? test.negativeMarks ?? 0,
        questions: secQs
      };
    });

    // Append any orphan snapshots into the first section so no question is lost
    const orphans = snapshots
      .map((s, idx) => ({ ...s, id: String(s.id || s.questionId || s._id || `${test._id}_q_${idx}`) }))
      .filter(s => !usedIds.has(s.id));
    if (orphans.length > 0 && sections.length > 0) {
      sections[0].questions.push(...orphans);
    }

    res.json({
      success: true,
      test: {
        _id: test._id,
        title: test.title,
        paperCode: test.paperCode || '',
        examName: test.examId?.name || '',
        duration: test.duration,
        totalMarks: test.totalMarks,
        totalQuestions: test.totalQuestions,
        positiveMarks: test.positiveMarks ?? 1,
        negativeMarks: test.negativeMarks ?? 0,
        status: test.status,
        sections
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.patch('/tests/:id/structure', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, error: 'Invalid test ID.' });
    }
    const { sections, title, duration } = req.body;
    if (!Array.isArray(sections)) {
      return res.status(400).json({ success: false, error: 'Sections array is required.' });
    }

    const test = await Test.findById(req.params.id);
    if (!test) return res.status(404).json({ success: false, error: 'Test not found.' });

    const newSnapshots = [];
    const newQuestionIds = [];
    const newSections = [];
    let computedTotalMarks = 0;

    for (let sIdx = 0; sIdx < sections.length; sIdx++) {
      const sec = sections[sIdx];
      const secId = String(sec.id || `sec_${sIdx + 1}`).trim();
      const secName = String(sec.name || `Section ${sIdx + 1}`).trim();
      const pos = Number(sec.positiveMarks ?? test.positiveMarks ?? 1);
      const neg = Math.abs(Number(sec.negativeMarks ?? test.negativeMarks ?? 0));
      const qList = Array.isArray(sec.questions) ? sec.questions : [];
      const secQIds = [];

      for (let qIdx = 0; qIdx < qList.length; qIdx++) {
        const q = qList[qIdx];
        const rawId = q.id || q.questionId || q._id;
        const stableId = rawId ? String(rawId) : `${test._id}_q_${sIdx}_${qIdx}_${Date.now()}`;
        secQIds.push(stableId);
        if (mongoose.Types.ObjectId.isValid(q.questionId || q._id || rawId)) {
          newQuestionIds.push(new mongoose.Types.ObjectId(String(q.questionId || q._id || rawId)));
        }
        computedTotalMarks += pos;
        newSnapshots.push({
          id: stableId,
          questionId: mongoose.Types.ObjectId.isValid(q.questionId || q._id) ? new mongoose.Types.ObjectId(String(q.questionId || q._id)) : undefined,
          sectionId: secId,
          sectionName: secName,
          questionText: String(q.questionText || q.text || ''),
          questionTextHi: String(q.questionTextHi || q.textHi || ''),
          questionType: q.questionType || 'single_choice',
          image: q.image || q.imageUrl || '',
          imageUrl: q.imageUrl || q.image || '',
          diagramUrl: q.diagramUrl || q.imageUrl || '',
          passage: q.passage || '',
          passageHi: q.passageHi || '',
          options: Array.isArray(q.options) ? q.options : [],
          correctAnswer: String(q.correctAnswer || '').toUpperCase().trim(),
          explanation: String(q.explanation || ''),
          explanationHi: String(q.explanationHi || ''),
          subjectName: q.subjectName || secName,
          difficulty: q.difficulty || 'medium',
          positiveMarks: pos,
          negativeMarks: neg
        });
      }

      newSections.push({
        id: secId,
        name: secName,
        subjectId: mongoose.Types.ObjectId.isValid(sec.subjectId) ? sec.subjectId : undefined,
        questionIds: secQIds,
        positiveMarks: pos,
        negativeMarks: neg
      });
    }

    if (title && String(title).trim()) test.title = String(title).trim();
    if (duration && Number(duration) > 0) test.duration = Number(duration);
    test.sections = newSections;
    test.questionSnapshots = newSnapshots;
    test.questionIds = newQuestionIds;
    test.totalQuestions = newSnapshots.length;
    test.totalMarks = Number(computedTotalMarks.toFixed(2));
    await test.save();

    cacheEngine.invalidateByTag('tests');
    cacheEngine.invalidateByTag('daily-live');
    cacheEngine.invalidateByTag('public-stats');
    await logAdminAction(req, 'UPDATE_TEST_STRUCTURE', 'TEST', test._id, {
      sectionsCount: newSections.length,
      totalQuestions: newSnapshots.length,
      totalMarks: test.totalMarks
    });

    res.json({ success: true, test });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

/* ==========================================================================
   INDUSTRY-LEVEL REVENUE, PAYMENTS & COURSE SALES ANALYTICS
   ========================================================================== */
router.get('/revenue/overview', requireRole('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    const [subRequests, enrollments, courses, plans, totalStudents] = await Promise.all([
      SubscriptionRequest.find().sort({ createdAt: -1 }).lean(),
      Enrollment.find()
        .populate('userId', 'name email phone')
        .populate('courseId', 'title price isFree categoryId')
        .sort({ enrolledAt: -1 })
        .lean(),
      Course.find().select('title price originalPrice isFree status enrolledCount').lean(),
      Plan.find().select('name price durationDays isActive').lean(),
      User.countDocuments({ role: { $in: ['STUDENT', 'student'] } })
    ]);

    const passRequests = subRequests.filter(r => r.itemType !== 'COURSE');
    const approvedSubs = passRequests.filter(r => r.status === 'approved');
    const pendingSubs = subRequests.filter(r => r.status === 'pending');
    const paidEnrollments = enrollments.filter(e => e.enrollmentType === 'paid' && e.status !== 'revoked');
    const freeEnrollments = enrollments.filter(e => e.enrollmentType === 'free' && e.status !== 'revoked');

    const passRevenue = approvedSubs.reduce((sum, r) => sum + (Number(r.finalAmount) || 0), 0);
    const courseRevenue = paidEnrollments.reduce((sum, e) => sum + (Number(e.amountPaid) || 0), 0);
    const totalRevenue = passRevenue + courseRevenue;

    // Course-wise sales breakdown
    const courseMap = new Map();
    courses.forEach(c => {
      courseMap.set(String(c._id), {
        courseId: String(c._id),
        title: c.title,
        price: c.isFree ? 0 : (Number(c.price) || 0),
        isFree: Boolean(c.isFree),
        status: c.status,
        paidCount: 0,
        freeCount: 0,
        adminGrantCount: 0,
        revenue: 0
      });
    });
    enrollments.forEach(e => {
      const cid = String(e.courseId?._id || e.courseId || '');
      if (!courseMap.has(cid)) return;
      const entry = courseMap.get(cid);
      if (e.enrollmentType === 'paid') {
        entry.paidCount += 1;
        entry.revenue += Number(e.amountPaid) || 0;
      } else if (e.enrollmentType === 'admin_grant') {
        entry.adminGrantCount += 1;
      } else {
        entry.freeCount += 1;
      }
    });

    // Plan-wise breakdown
    const planMap = new Map();
    plans.forEach(p => {
      planMap.set(String(p._id), {
        planId: String(p._id),
        name: p.name,
        price: Number(p.price) || 0,
        approvedCount: 0,
        pendingCount: 0,
        revenue: 0
      });
    });
    passRequests.forEach(r => {
      const pid = String(r.planId || '');
      if (!pid) return;
      if (!planMap.has(pid)) {
        planMap.set(pid, { planId: pid, name: r.planName || 'Test Pass', price: Number(r.baseAmount) || 0, approvedCount: 0, pendingCount: 0, revenue: 0 });
      }
      const entry = planMap.get(pid);
      if (r.status === 'approved') {
        entry.approvedCount += 1;
        entry.revenue += Number(r.finalAmount) || 0;
      } else if (r.status === 'pending') {
        entry.pendingCount += 1;
      }
    });

    // Unified payment ledger (avoid duplicating approved COURSE orders already in Enrollment)
    const ledger = [
      ...subRequests
        .filter(r => !(r.itemType === 'COURSE' && r.status === 'approved'))
        .map(r => ({
          id: String(r._id),
          source: r.itemType === 'COURSE' ? 'COURSE_PENDING' : 'TEST_PASS',
          studentName: r.userName || 'Student',
          studentEmail: r.userEmail || '',
          studentPhone: r.userPhone || '',
          itemName: r.courseTitle || r.planName || 'Test Pass',
          amount: Number(r.finalAmount) || 0,
          discount: Number(r.discountAmount) || 0,
          couponCode: r.couponCode || '',
          reference: r.utrNumber || '',
          status: r.status,
          createdAt: r.createdAt
        })),
      ...enrollments.map(e => ({
        id: String(e._id),
        source: e.enrollmentType === 'free' ? 'COURSE_FREE' : (e.enrollmentType === 'admin_grant' ? 'COURSE_GRANT' : 'COURSE_PAID'),
        studentName: e.userId?.name || 'Student',
        studentEmail: e.userId?.email || '',
        studentPhone: e.userId?.phone || '',
        itemName: e.courseId?.title || 'Course',
        amount: Number(e.amountPaid) || 0,
        discount: 0,
        couponCode: '',
        reference: e.orderRef || e.enrollmentType.toUpperCase(),
        status: e.status === 'revoked' ? 'rejected' : 'approved',
        createdAt: e.enrolledAt || e.createdAt
      }))
    ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 250);

    // Distinct paying student count
    const paidUserIds = new Set([
      ...approvedSubs.map(r => String(r.userId)),
      ...paidEnrollments.map(e => String(e.userId?._id || e.userId))
    ]);

    res.json({
      success: true,
      summary: {
        totalRevenue,
        passRevenue,
        courseRevenue,
        pendingPassCount: pendingSubs.length,
        approvedPassCount: approvedSubs.length,
        paidCourseEnrollments: paidEnrollments.length,
        freeCourseJoins: freeEnrollments.length,
        uniquePayingStudents: paidUserIds.size,
        totalStudents
      },
      courseSales: Array.from(courseMap.values()).sort((a, b) => b.revenue - a.revenue || b.paidCount - a.paidCount),
      planSales: Array.from(planMap.values()).sort((a, b) => b.revenue - a.revenue),
      ledger
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/* ==========================================================================
   SCHEDULED PUBLISHING QUEUE (Day-Wise Auto-Publish Routine with IST Timing)
   ========================================================================== */
router.get('/schedule-queue', async (req, res) => {
  try {
    const [scheduledTests, draftTests, scheduledNotes, draftNotes] = await Promise.all([
      Test.find({ status: 'scheduled', scheduledAt: { $ne: null } })
        .select('title type examId scheduledAt status isDailyLiveSeries dailySlotDate totalQuestions createdAt')
        .populate('examId', 'name')
        .sort({ scheduledAt: 1 })
        .limit(200)
        .lean(),
      Test.find({ status: 'draft' })
        .select('title type examId scheduledAt status totalQuestions createdAt')
        .populate('examId', 'name')
        .sort({ createdAt: -1 })
        .limit(100)
        .lean(),
      Note.find({ status: 'scheduled', scheduledAt: { $ne: null } })
        .select('title materialType examName scheduledAt status createdAt')
        .sort({ scheduledAt: 1 })
        .limit(100)
        .lean(),
      Note.find({ status: 'draft' })
        .select('title materialType examName scheduledAt status createdAt')
        .sort({ createdAt: -1 })
        .limit(100)
        .lean(),
    ]);

    res.json({
      success: true,
      serverTime: new Date().toISOString(),
      scheduledTests,
      draftTests,
      scheduledNotes,
      draftNotes,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/schedule-queue/assign', async (req, res) => {
  try {
    const {
      itemType = 'test',
      itemIds = [],
      startDate,
      timeIst = '06:00',
      intervalDays = 1,
    } = req.body || {};

    if (!Array.isArray(itemIds) || itemIds.length === 0) {
      return res.status(400).json({ success: false, error: 'Select at least one test or note to schedule.' });
    }
    if (!startDate || !/^\d{4}-\d{2}-\d{2}$/.test(String(startDate))) {
      return res.status(400).json({ success: false, error: 'Valid startDate (YYYY-MM-DD) is required.' });
    }
    if (!/^\d{2}:\d{2}$/.test(String(timeIst))) {
      return res.status(400).json({ success: false, error: 'Valid IST time (HH:mm) is required.' });
    }

    const safeInterval = Math.max(1, Math.min(30, parseInt(intervalDays, 10) || 1));
    const baseUtc = new Date(`${startDate}T${timeIst}:00+05:30`);
    if (Number.isNaN(baseUtc.getTime())) {
      return res.status(400).json({ success: false, error: 'Invalid date/time combination.' });
    }

    const Model = itemType === 'note' ? Note : Test;
    const validIds = itemIds.filter((id) => mongoose.Types.ObjectId.isValid(id));
    const scheduled = [];

    for (let i = 0; i < validIds.length; i++) {
      const slot = new Date(baseUtc.getTime() + i * safeInterval * 86400000);
      const slotDateIst = new Date(slot.getTime() + 5.5 * 3600000).toISOString().slice(0, 10);
      const patch = {
        status: 'scheduled',
        scheduledAt: slot,
        ...(itemType === 'test' ? { dailySlotDate: slotDateIst } : { isPublished: false }),
      };
      const updated = await Model.findByIdAndUpdate(validIds[i], { $set: patch }, { new: true }).select('_id title scheduledAt status');
      if (updated) scheduled.push(updated);
    }

    cacheEngine.invalidateByTag('tests');
    cacheEngine.invalidateByTag('notes');
    await logAdminAction(req, 'SCHEDULE_QUEUE_ASSIGN', itemType.toUpperCase(), null, {
      count: scheduled.length,
      startDate,
      timeIst,
      intervalDays: safeInterval,
    });

    res.json({
      success: true,
      count: scheduled.length,
      scheduled,
      message: `Scheduled ${scheduled.length} ${itemType}(s) starting ${startDate} at ${timeIst} IST (every ${safeInterval} day(s)).`,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/schedule-queue/:type/:id/publish-now', async (req, res) => {
  try {
    const { type, id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ success: false, error: 'Invalid ID.' });
    const Model = type === 'note' ? Note : Test;
    const patch = { status: 'published', publishedAt: new Date(), scheduledAt: null, ...(type === 'note' ? { isPublished: true } : {}) };
    const doc = await Model.findByIdAndUpdate(id, { $set: patch }, { new: true }).select('_id title status publishedAt');
    if (!doc) return res.status(404).json({ success: false, error: 'Item not found.' });
    cacheEngine.invalidateByTag('tests');
    cacheEngine.invalidateByTag('notes');
    await logAdminAction(req, 'SCHEDULE_PUBLISH_NOW', type.toUpperCase(), doc._id);
    res.json({ success: true, item: doc, message: `"${doc.title}" is now LIVE!` });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/schedule-queue/:type/:id/unschedule', async (req, res) => {
  try {
    const { type, id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return res.status(400).json({ success: false, error: 'Invalid ID.' });
    const Model = type === 'note' ? Note : Test;
    const doc = await Model.findByIdAndUpdate(id, { $set: { status: 'draft', scheduledAt: null } }, { new: true }).select('_id title status');
    if (!doc) return res.status(404).json({ success: false, error: 'Item not found.' });
    cacheEngine.invalidateByTag('tests');
    cacheEngine.invalidateByTag('notes');
    res.json({ success: true, item: doc, message: `Moved "${doc.title}" back to Draft.` });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
