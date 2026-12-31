import express from 'express';
import multer from 'multer';
import { ingestDocumentAndDigitize, extractTextFromImage } from '../utils/documentIngestionService.js';
import { Test } from '../models/Test.js';
import { Question } from '../models/Question.js';
import { Exam } from '../models/Exam.js';
import { Category } from '../models/Category.js';
import { cacheEngine } from '../utils/cache.js';
import { logAdminAction } from '../utils/auditLogger.js';
import { protectStudent } from '../middleware/authMiddleware.js';

const router = express.Router();
router.use(protectStudent);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 30 * 1024 * 1024 }, // 30MB
  fileFilter: (req, file, cb) => {
    const allowedMimes = [
      'application/pdf',
      'image/png',
      'image/jpeg',
      'image/jpg',
      'image/webp',
      'text/plain',
      'text/markdown'
    ];
    if (allowedMimes.includes(file.mimetype) || /\.(pdf|png|jpe?g|webp|txt|md)$/i.test(file.originalname)) {
      cb(null, true);
    } else {
      cb(new Error('Unsupported file format. Please upload PDF, PNG, JPG, or TXT document.'), false);
    }
  }
});

/**
 * POST /api/digitizer/parse
 * Ingests academic document (PDF, Scanned Image, or Raw Text/Markdown)
 * and outputs structured questions with LaTeX math and bilingual support.
 */
router.post('/parse', upload.single('file'), async (req, res) => {
  try {
    const file = req.file;
    const {
      rawText,
      defaultMarks = 2,
      defaultNegativeMarks = 0.50,
      targetSubject = 'General'
    } = req.body;

    if (!file && (!rawText || !rawText.trim())) {
      return res.status(400).json({
        success: false,
        error: 'Please provide an exam paper document (PDF / image) or paste academic question text.'
      });
    }

    const result = await ingestDocumentAndDigitize({
      fileBuffer: file ? file.buffer : null,
      fileName: file ? file.originalname : 'pasted_text.txt',
      mimeType: file ? file.mimetype : 'text/plain',
      rawText: rawText || '',
      defaultMarks: Number(defaultMarks) || 2,
      defaultNegativeMarks: Number(defaultNegativeMarks) || 0.50,
      targetSubject
    });

    res.json({
      success: true,
      data: result
    });
  } catch (err) {
    console.error('💥 [Digitizer Parse Error]:', err);
    res.status(500).json({
      success: false,
      error: err.message || 'Failed to digitize academic question paper'
    });
  }
});

/**
 * POST /api/digitizer/ocr-image
 * Dedicated single-image OCR endpoint for quick question card scanning
 */
router.post('/ocr-image', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'No image file uploaded' });
    }
    const lang = req.body.lang || 'eng+hin';
    const ocrResult = await extractTextFromImage(req.file.buffer, lang);
    res.json({
      success: true,
      text: ocrResult.text,
      confidence: ocrResult.confidence
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/digitizer/create-test
 * Instantly creates and publishes a full CBT mock test from digitized questions
 */
router.post('/create-test', async (req, res) => {
  try {
    const {
      testMeta = {},
      questions = [],
      saveToQuestionBank = true
    } = req.body;

    if (!Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Cannot create test without questions. Please parse paper first.'
      });
    }

    // Resolve or fallback Exam
    let resolvedExamId = testMeta.examId;
    let resolvedCategoryId = testMeta.categoryId;

    if (!resolvedExamId) {
      const fallbackExam = await Exam.findOne({ status: { $ne: 'archived' } }).select('_id name categoryIds').lean();
      if (fallbackExam) {
        resolvedExamId = fallbackExam._id;
        if (!resolvedCategoryId && fallbackExam.categoryIds?.length) {
          resolvedCategoryId = fallbackExam.categoryIds[0];
        }
      }
    }

    if (!resolvedCategoryId) {
      const fallbackCat = await Category.findOne({ isActive: true }).select('_id name').lean();
      if (fallbackCat) {
        resolvedCategoryId = fallbackCat._id;
      }
    }

    if (!resolvedExamId) {
      return res.status(400).json({
        success: false,
        error: 'No active target Exam found. Please create at least one exam category first.'
      });
    }

    const parseNeg = (v, fallback) => {
      if (v === undefined || v === null || v === '') return fallback;
      const n = Number(v);
      return Number.isFinite(n) && n >= 0 ? Math.abs(n) : fallback;
    };
    const defaultPos = testMeta.positiveMarks !== undefined && testMeta.positiveMarks !== '' && Number(testMeta.positiveMarks) > 0 ? Number(testMeta.positiveMarks) : 1;
    const defaultNeg = parseNeg(testMeta.negativeMarks, 0);

    // Build Question Snapshots
    const questionSnapshots = questions.map((q, idx) => {
      const qPos = q.positiveMarks !== undefined && q.positiveMarks !== '' && Number(q.positiveMarks) > 0 ? Number(q.positiveMarks) : defaultPos;
      const qNeg = parseNeg(q.negativeMarks, defaultNeg);

      return {
        questionText: (q.questionText || `Question ${idx + 1}`).trim(),
        questionTextHi: (q.questionTextHi || '').trim(),
        questionType: q.questionType || 'single_choice',
        image: q.diagramUrl || q.image || '',
        imageUrl: q.diagramUrl || q.image || '',
        diagramUrl: q.diagramUrl || q.image || '',
        options: (q.options || []).map((opt, oIdx) => ({
          id: String(opt.id || ['A', 'B', 'C', 'D'][oIdx] || 'A').toUpperCase().trim(),
          text: (opt.text || '').trim(),
          textHi: (opt.textHi || '').trim(),
          image: opt.image || opt.imageUrl || '',
          imageUrl: opt.image || opt.imageUrl || ''
        })),
        correctAnswer: String(q.correctAnswer || 'A').trim().toUpperCase(),
        explanation: (q.explanation || 'Official verified solution').trim(),
        explanationHi: (q.explanationHi || '').trim(),
        subjectName: (q.subjectName || 'General').trim(),
        difficulty: ['easy', 'medium', 'hard'].includes(q.difficulty) ? q.difficulty : 'medium',
        positiveMarks: qPos,
        negativeMarks: qNeg
      };
    });

    // Optionally save to Question Bank
    let savedQuestionIds = [];
    if (saveToQuestionBank) {
      try {
        const questionDocs = questionSnapshots.map(snap => ({
          questionText: snap.questionText,
          questionTextHi: snap.questionTextHi,
          questionType: snap.questionType,
          options: snap.options,
          correctAnswer: snap.correctAnswer,
          explanation: snap.explanation,
          explanationHi: snap.explanationHi,
          imageUrl: snap.imageUrl,
          diagramUrl: snap.diagramUrl,
          examIds: resolvedExamId ? [resolvedExamId] : [],
          categoryIds: resolvedCategoryId ? [resolvedCategoryId] : [],
          marks: snap.positiveMarks,
          negativeMarks: snap.negativeMarks,
          difficulty: snap.difficulty,
          status: 'published',
          source: 'NougatPaperDigitizer'
        }));

        const inserted = await Question.insertMany(questionDocs, { ordered: false });
        savedQuestionIds = inserted.map(d => d._id);
        
        // Link questionId in snapshots
        questionSnapshots.forEach((snap, idx) => {
          if (inserted[idx]) {
            snap.questionId = inserted[idx]._id;
          }
        });
      } catch (insertErr) {
        console.warn('⚠️ [Digitizer] Partial question bank insert:', insertErr.message);
      }
    }

    // Build Sections
    const sectionMap = new Map();
    questionSnapshots.forEach((snap, idx) => {
      const secName = snap.subjectName || 'General Intelligence & Awareness';
      if (!sectionMap.has(secName)) {
        sectionMap.set(secName, []);
      }
      sectionMap.get(secName).push(savedQuestionIds[idx] || `temp_${idx}`);
    });

    const sections = Array.from(sectionMap.entries()).map(([secName, qIds], sIdx) => ({
      id: `sec_${sIdx + 1}`,
      name: secName,
      questionIds: qIds,
      positiveMarks: defaultPos,
      negativeMarks: defaultNeg
    }));

    // Create Test
    const duration = Number(testMeta.durationMinutes) || Math.max(30, Math.round(questions.length * 1.2));
    const totalMarks = Number(testMeta.totalMarks) || (questions.length * defaultPos);

    const newTest = await Test.create({
      title: (testMeta.title || 'Digitized Assessment Mock Test').trim(),
      description: testMeta.description || `Generated via Examlyn Nougat & OCR Paper Digitizer. Contains ${questions.length} authentic bilingual exam questions with full solutions.`,
      examId: resolvedExamId,
      categoryIds: resolvedCategoryId ? [resolvedCategoryId] : [],
      type: testMeta.type || 'full_mock',
      mode: testMeta.mode || 'online_cbt',
      difficulty: testMeta.difficulty || 'medium',
      duration,
      totalMarks,
      positiveMarks: defaultPos,
      negativeMarks: defaultNeg,
      totalQuestions: questions.length,
      sections,
      questionIds: savedQuestionIds,
      questionSnapshots
    });

    // Invalidate Redis / In-memory Cache
    cacheEngine.delPattern('tests:*');
    cacheEngine.delPattern(`exam_tests:${resolvedExamId}:*`);

    // Audit log
    if (req.user) {
      logAdminAction(req.user._id, 'DIGITIZED_TEST_CREATED', {
        testId: newTest._id,
        title: newTest.title,
        totalQuestions: questions.length
      }).catch(() => {});
    }

    res.status(201).json({
      success: true,
      message: `Successfully digitized paper and created mock test with ${questions.length} questions!`,
      test: newTest
    });
  } catch (err) {
    console.error('💥 [Digitizer Create Test Error]:', err);
    res.status(500).json({
      success: false,
      error: err.message || 'Failed to create test from digitized paper'
    });
  }
});

export default router;
