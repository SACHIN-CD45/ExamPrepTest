import express from 'express';
import { StagedPackage } from '../models/StagedPackage.js';
import { protectAdmin } from '../middleware/authMiddleware.js';
import { checkQuestionDuplicates } from '../utils/questionFingerprint.js';

const router = express.Router();

// ── 1. CREATE / INGEST ONE OR MULTIPLE STAGED PACKAGES ──
router.post('/packages', protectAdmin, async (req, res) => {
  try {
    const rawPackages = Array.isArray(req.body.packages) 
      ? req.body.packages 
      : (req.body ? [req.body] : []);

    if (rawPackages.length === 0) {
      return res.status(400).json({ success: false, error: 'At least one package is required' });
    }

    const batchId = req.body.batchId || `batch_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
    const savedPackages = [];

    for (const pkg of rawPackages) {
      let totalQuestions = 0;
      let validQuestions = 0;
      let invalidQuestions = 0;
      let duplicateQuestions = 0;
      const errors = [];
      const warnings = [];

      const processedSections = [];

      if (Array.isArray(pkg.sections)) {
        for (const sec of pkg.sections) {
          const rawQs = Array.isArray(sec.questions) ? sec.questions : [];
          totalQuestions += rawQs.length;

          // Check duplicates and tag
          const analyzedQuestions = await checkQuestionDuplicates(rawQs);

          const questionsWithValidation = analyzedQuestions.map((q, idx) => {
            const hasText = Boolean(q.questionText && q.questionText.trim());
            const hasOpts = Array.isArray(q.options) && q.options.length >= 2;
            const hasCorrect = Boolean(q.correctAnswer && q.correctAnswer.trim());
            
            const qErrors = [];
            const qWarnings = [];

            if (!hasText) qErrors.push('Missing question prompt text');
            if (!hasOpts) qErrors.push('Must provide at least 2 options');
            if (!hasCorrect) qErrors.push('Missing correct answer key');
            if (hasOpts && hasCorrect && !q.options.some(o => o.id === q.correctAnswer.toUpperCase())) {
              qErrors.push(`Correct answer '${q.correctAnswer}' does not match any option ID`);
            }

            if (q.duplicateStatus === 'EXACT_DUPLICATE') {
              duplicateQuestions++;
              qWarnings.push('Exact duplicate of existing question in Question Bank');
            } else if (q.duplicateStatus === 'POSSIBLE_DUPLICATE') {
              qWarnings.push('Possible duplicate: Similar question text found');
            }

            const isValid = qErrors.length === 0;
            if (isValid) validQuestions++;
            else invalidQuestions++;

            return {
              ...q,
              clientTempId: q.clientTempId || `q_${Date.now()}_${idx}`,
              isValid,
              errors: qErrors,
              warnings: qWarnings,
              useExisting: q.duplicateStatus === 'EXACT_DUPLICATE' // default recommendation
            };
          });

          processedSections.push({
            id: sec.id || `sec_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
            name: sec.name || 'Section 1',
            subjectId: sec.subjectId || null,
            positiveMarks: Number(sec.positiveMarks || pkg.testMeta?.positiveMarks || 2),
            negativeMarks: Math.abs(Number(sec.negativeMarks !== undefined ? sec.negativeMarks : (pkg.testMeta?.negativeMarks || 0.50))),
            questions: questionsWithValidation
          });
        }
      }

      if (validQuestions === 0 && totalQuestions > 0) {
        errors.push('All questions contained validation errors');
      }

      const initialStatus = pkg.status || (validQuestions > 0 ? 'READY_FOR_PREVIEW' : 'FAILED');

      const stagedDoc = await StagedPackage.create({
        batchId,
        fileName: pkg.fileName || 'imported_paper.json',
        contentType: pkg.contentType || 'test',
        subType: pkg.subType || 'full_mock',
        hierarchy: {
          categoryId: pkg.hierarchy?.categoryId,
          groupId: pkg.hierarchy?.groupId || null,
          examId: pkg.hierarchy?.examId,
          subjectId: pkg.hierarchy?.subjectId || null,
          chapterId: pkg.hierarchy?.chapterId || null,
          topicId: pkg.hierarchy?.topicId || null,
          topicName: pkg.hierarchy?.topicName || ''
        },
        testMeta: {
          title: pkg.testMeta?.title || pkg.title || 'Untitled Test',
          description: pkg.testMeta?.description || pkg.description || '',
          durationMinutes: Number(pkg.testMeta?.durationMinutes || pkg.duration || 60),
          totalMarks: Number(pkg.testMeta?.totalMarks || pkg.totalMarks || (totalQuestions * 2)),
          positiveMarks: Number(pkg.testMeta?.positiveMarks || pkg.positiveMarks || 2),
          negativeMarks: Math.abs(Number(pkg.testMeta?.negativeMarks !== undefined ? pkg.testMeta.negativeMarks : 0.50)),
          difficulty: pkg.testMeta?.difficulty || pkg.difficulty || 'medium',
          isFree: pkg.testMeta?.isFree !== undefined ? Boolean(pkg.testMeta.isFree) : true
        },
        sections: processedSections,
        status: initialStatus,
        validationSummary: {
          totalQuestions,
          validQuestions,
          invalidQuestions,
          duplicateQuestions,
          errors,
          warnings
        },
        publishSchedule: pkg.publishSchedule || { isScheduled: false, publishAt: null },
        createdBy: req.user._id
      });

      savedPackages.push(stagedDoc);
    }

    res.status(201).json({
      success: true,
      batchId,
      count: savedPackages.length,
      packages: savedPackages
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── 2. GET ALL STAGED PACKAGES (With Filter & Batching) ──
router.get('/packages', protectAdmin, async (req, res) => {
  try {
    const { batchId, examId, status, page = 1, limit = 50 } = req.query;
    const filter = {};

    if (batchId) filter.batchId = batchId;
    if (examId) filter['hierarchy.examId'] = examId;
    if (status) filter.status = status;

    const skip = (Number(page) - 1) * Number(limit);
    const [packages, total] = await Promise.all([
      StagedPackage.find(filter)
        .populate('hierarchy.categoryId', 'name slug')
        .populate('hierarchy.examId', 'name slug')
        .populate('hierarchy.subjectId', 'name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit)),
      StagedPackage.countDocuments(filter)
    ]);

    res.json({
      success: true,
      packages,
      total,
      page: Number(page),
      pages: Math.ceil(total / Number(limit))
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── 3. GET SINGLE STAGED PACKAGE DETAILS ──
router.get('/packages/:id', protectAdmin, async (req, res) => {
  try {
    const pkg = await StagedPackage.findById(req.params.id)
      .populate('hierarchy.categoryId', 'name slug')
      .populate('hierarchy.examId', 'name slug duration positiveMarks negativeMarks')
      .populate('hierarchy.subjectId', 'name');

    if (!pkg) {
      return res.status(404).json({ success: false, error: 'Staged package not found' });
    }

    res.json({ success: true, package: pkg });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── 4. UPDATE STAGED PACKAGE (Edit Qs, Meta, Draft save) ──
router.patch('/packages/:id', protectAdmin, async (req, res) => {
  try {
    const pkg = await StagedPackage.findById(req.params.id);
    if (!pkg) {
      return res.status(404).json({ success: false, error: 'Staged package not found' });
    }

    if (pkg.status === 'PUBLISHED') {
      return res.status(400).json({ success: false, error: 'Cannot modify a published package' });
    }

    const { testMeta, sections, status, hierarchy, publishSchedule } = req.body;

    if (testMeta) {
      pkg.testMeta = { ...pkg.testMeta.toObject(), ...testMeta };
    }
    if (hierarchy) {
      pkg.hierarchy = { ...pkg.hierarchy.toObject(), ...hierarchy };
    }
    if (publishSchedule) {
      pkg.publishSchedule = { ...pkg.publishSchedule.toObject(), ...publishSchedule };
    }
    if (status) {
      pkg.status = status;
    }

    // If sections were updated, recompute validation metrics
    if (Array.isArray(sections)) {
      let totalQuestions = 0;
      let validQuestions = 0;
      let invalidQuestions = 0;
      let duplicateQuestions = 0;

      const processedSections = sections.map(sec => {
        const rawQs = Array.isArray(sec.questions) ? sec.questions : [];
        totalQuestions += rawQs.length;

        const validatedQs = rawQs.map(q => {
          const isValid = Boolean(q.isValid !== undefined ? q.isValid : (q.errors?.length === 0));
          if (isValid) validQuestions++;
          else invalidQuestions++;

          if (q.duplicateStatus === 'EXACT_DUPLICATE') duplicateQuestions++;

          return q;
        });

        return {
          ...sec,
          questions: validatedQs
        };
      });

      pkg.sections = processedSections;
      pkg.validationSummary = {
        totalQuestions,
        validQuestions,
        invalidQuestions,
        duplicateQuestions,
        errors: invalidQuestions > 0 ? [`${invalidQuestions} question(s) have errors`] : [],
        warnings: pkg.validationSummary?.warnings || []
      };

      if (validQuestions > 0 && pkg.status !== 'DRAFT') {
        pkg.status = 'READY_FOR_PREVIEW';
      }
    }

    await pkg.save();

    res.json({
      success: true,
      message: 'Staged package updated successfully',
      package: pkg
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── 5. DELETE SINGLE STAGED PACKAGE ──
router.delete('/packages/:id', protectAdmin, async (req, res) => {
  try {
    const pkg = await StagedPackage.findById(req.params.id);
    if (!pkg) {
      return res.status(404).json({ success: false, error: 'Staged package not found' });
    }

    await pkg.deleteOne();
    res.json({ success: true, message: 'Staged package deleted from queue' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── 6. DELETE ENTIRE BATCH ──
router.delete('/batches/:batchId', protectAdmin, async (req, res) => {
  try {
    const result = await StagedPackage.deleteMany({ batchId: req.params.batchId });
    res.json({ 
      success: true, 
      message: `Cleared ${result.deletedCount} package(s) from batch queue`,
      deletedCount: result.deletedCount 
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
