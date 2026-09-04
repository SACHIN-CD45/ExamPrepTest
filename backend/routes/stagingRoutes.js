import express from 'express';
import mongoose from 'mongoose';
import { StagedPackage } from '../models/StagedPackage.js';
import { Question } from '../models/Question.js';
import { Test } from '../models/Test.js';
import { Subject } from '../models/Subject.js';
import { Exam } from '../models/Exam.js';
import { Category } from '../models/Category.js';
import { protectAdmin } from '../middleware/authMiddleware.js';
import { checkQuestionDuplicates } from '../utils/questionFingerprint.js';
import { cacheEngine } from '../utils/cache.js';
import { logAdminAction } from '../utils/auditLogger.js';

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

      // Resilient Hierarchy Resolution: check hierarchy, hierarchyContext, or raw fields
      const rawHierarchy = pkg.hierarchy || pkg.hierarchyContext || {};
      let resolvedExamId = rawHierarchy.examId || pkg.examId || pkg.testMeta?.examId || null;
      let resolvedCategoryId = rawHierarchy.categoryId || pkg.categoryId || null;
      let resolvedGroupId = rawHierarchy.groupId || pkg.groupId || null;

      // Clean invalid empty string / "null" / "undefined"
      if (resolvedExamId === '' || resolvedExamId === 'null' || resolvedExamId === 'undefined') resolvedExamId = null;
      if (resolvedCategoryId === '' || resolvedCategoryId === 'null' || resolvedCategoryId === 'undefined') resolvedCategoryId = null;
      if (resolvedGroupId === '' || resolvedGroupId === 'null' || resolvedGroupId === 'undefined') resolvedGroupId = null;

      // 1. If examId is provided (string ID, slug, or name), resolve from DB
      if (resolvedExamId) {
        let foundExam = null;
        if (mongoose.Types.ObjectId.isValid(resolvedExamId)) {
          foundExam = await Exam.findById(resolvedExamId).select('_id name categoryIds groupId').lean();
        }
        if (!foundExam) {
          foundExam = await Exam.findOne({
            $or: [
              { slug: String(resolvedExamId).toLowerCase() },
              { name: new RegExp(String(resolvedExamId).trim(), 'i') }
            ]
          }).select('_id name categoryIds groupId').lean();
        }
        if (foundExam) {
          resolvedExamId = foundExam._id;
          if (!resolvedCategoryId && foundExam.categoryIds && foundExam.categoryIds.length > 0) {
            const firstCat = foundExam.categoryIds[0];
            resolvedCategoryId = typeof firstCat === 'object' ? firstCat._id : firstCat;
          }
          if (!resolvedGroupId && foundExam.groupId) {
            resolvedGroupId = foundExam.groupId;
          }
        }
      }

      // 2. If examId is missing, attempt to infer from detectedMeta, title, or filename (e.g. "Bihar Police")
      if (!resolvedExamId) {
        const queryTerm = pkg.detectedMeta?.rawExamQuery || pkg.title || pkg.fileName || '';
        if (queryTerm) {
          const cleanTerm = queryTerm.replace(/\.[^/.]+$/, '').replace(/[-_.]/g, ' ').trim();
          let matchExam = await Exam.findOne({
            $or: [
              { name: new RegExp(cleanTerm, 'i') },
              { slug: new RegExp(cleanTerm.toLowerCase().replace(/[^a-z0-9]/g, '-'), 'i') }
            ]
          }).select('_id name categoryIds groupId').lean();

          if (!matchExam) {
            const sigWords = cleanTerm.split(/\s+/).filter(w => w.length >= 3 && !['mock', 'test', 'paper', 'exam', 'quiz', 'series', '2024', '2025', '2026'].includes(w.toLowerCase()));
            if (sigWords.length > 0) {
              const regex = new RegExp(sigWords.slice(0, 3).join('.*'), 'i');
              matchExam = await Exam.findOne({ name: regex }).select('_id name categoryIds groupId').lean();
            }
          }

          if (matchExam) {
            resolvedExamId = matchExam._id;
            if (!resolvedCategoryId && matchExam.categoryIds?.length) {
              const firstCat = matchExam.categoryIds[0];
              resolvedCategoryId = typeof firstCat === 'object' ? firstCat._id : firstCat;
            }
            if (!resolvedGroupId && matchExam.groupId) {
              resolvedGroupId = matchExam.groupId;
            }
          }
        }
      }

      // 3. Fallback to first active Exam so staging NEVER fails to ingest
      if (!resolvedExamId) {
        const fallbackExam = await Exam.findOne({ status: { $ne: 'archived' } }).select('_id name categoryIds groupId').lean();
        if (fallbackExam) {
          resolvedExamId = fallbackExam._id;
          if (!resolvedCategoryId && fallbackExam.categoryIds?.length) {
            const firstCat = fallbackExam.categoryIds[0];
            resolvedCategoryId = typeof firstCat === 'object' ? firstCat._id : firstCat;
          }
          if (!resolvedGroupId && fallbackExam.groupId) {
            resolvedGroupId = fallbackExam.groupId;
          }
          warnings.push(`Assigned to default exam: ${fallbackExam.name}. You can reassign exam context in review.`);
        }
      }

      // 4. Fallback categoryId
      if (!resolvedCategoryId) {
        const fallbackCat = await Category.findOne({ isActive: true }).select('_id name').lean();
        if (fallbackCat) {
          resolvedCategoryId = fallbackCat._id;
        }
      }

      const stagedDoc = await StagedPackage.create({
        batchId,
        fileName: pkg.fileName || 'imported_paper.json',
        contentType: pkg.contentType || 'test',
        subType: pkg.subType || 'full_mock',
        hierarchy: {
          categoryId: resolvedCategoryId || null,
          groupId: resolvedGroupId || null,
          examId: resolvedExamId || null,
          subjectId: rawHierarchy.subjectId || null,
          chapterId: rawHierarchy.chapterId || null,
          topicId: rawHierarchy.topicId || null,
          topicName: rawHierarchy.topicName || ''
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

// ── 7. PUBLISH A SINGLE STAGED PACKAGE (TRANSACTION SAFE) ──
router.post('/packages/:id/publish', protectAdmin, async (req, res) => {
  const pkg = await StagedPackage.findById(req.params.id);
  if (!pkg) {
    return res.status(404).json({ success: false, error: 'Staged package not found' });
  }

  if (pkg.status === 'PUBLISHED') {
    return res.status(400).json({ success: false, error: 'Package is already published' });
  }

  let newlyCreatedIds = [];
  try {
    const validQs = (pkg.sections || []).flatMap(s => (s.questions || []).filter(q => q.isValid));
    if (validQs.length === 0) {
      return res.status(400).json({ success: false, error: 'Cannot publish package with 0 valid questions' });
    }

    let defaultSubject = await Subject.findOne();
    if (!defaultSubject) {
      defaultSubject = await Subject.create({
        name: 'General Studies',
        slug: 'general-studies'
      });
    }

    // Ensure examId and categoryId are resolved to prevent Mongoose validation failures
    let resolvedExamId = pkg.hierarchy?.examId || null;
    let resolvedCategoryId = pkg.hierarchy?.categoryId || null;

    if (!resolvedExamId) {
      const fallbackExam = await Exam.findOne({ status: { $ne: 'archived' } }).select('_id categoryIds').lean();
      if (fallbackExam) {
        resolvedExamId = fallbackExam._id;
        if (!resolvedCategoryId && fallbackExam.categoryIds?.length) {
          const firstCat = fallbackExam.categoryIds[0];
          resolvedCategoryId = typeof firstCat === 'object' ? firstCat._id : firstCat;
        }
      }
    }
    if (!resolvedCategoryId) {
      const fallbackCat = await Category.findOne({ isActive: true }).select('_id').lean();
      if (fallbackCat) {
        resolvedCategoryId = fallbackCat._id;
      }
    }

    const processedSections = [];
    const allTestQuestionIds = [];
    const questionSnapshots = [];

    for (const sec of pkg.sections) {
      const secPos = Number(sec.positiveMarks || pkg.testMeta.positiveMarks || 2);
      const secNeg = Math.abs(Number(sec.negativeMarks !== undefined ? sec.negativeMarks : (pkg.testMeta.negativeMarks || 0.50)));
      const secQuestionIds = [];

      for (const q of (sec.questions || [])) {
        if (!q.isValid) continue;

        let resolvedQId = null;

        // If duplicate was detected and user opted to reuse existing question
        if (q.duplicateStatus === 'EXACT_DUPLICATE' && q.useExisting !== false && q.existingQuestionId) {
          resolvedQId = q.existingQuestionId;
        } else {
          // Create Question in master Question Bank
          const createdQ = await Question.create({
            questionText: q.questionText,
            questionTextHi: q.questionTextHi || '',
            questionType: q.questionType || 'single_choice',
            options: q.options,
            correctAnswer: q.correctAnswer,
            explanation: q.explanation || 'Detailed verified step-by-step solution logic.',
            explanationHi: q.explanationHi || '',
            subjectId: sec.subjectId || pkg.hierarchy?.subjectId || defaultSubject._id,
            chapterId: pkg.hierarchy?.chapterId || null,
            topicId: pkg.hierarchy?.topicId || null,
            topic: q.topic || pkg.hierarchy?.topicName || '',
            examIds: resolvedExamId ? [resolvedExamId] : [],
            categoryIds: resolvedCategoryId ? [resolvedCategoryId] : [],
            difficulty: q.difficulty || pkg.testMeta.difficulty || 'medium',
            marks: q.marks || secPos,
            negativeMarks: Math.abs(Number(q.negativeMarks !== undefined ? q.negativeMarks : secNeg)),
            status: 'published',
            createdBy: req.user._id
          });
          resolvedQId = createdQ._id;
          newlyCreatedIds.push(createdQ._id);
        }

        secQuestionIds.push(resolvedQId);
        allTestQuestionIds.push(resolvedQId);

        questionSnapshots.push({
          questionId: resolvedQId,
          questionText: q.questionText,
          questionTextHi: q.questionTextHi || '',
          options: q.options,
          correctAnswer: q.correctAnswer,
          explanation: q.explanation || '',
          explanationHi: q.explanationHi || '',
          subjectName: sec.name,
          difficulty: q.difficulty || pkg.testMeta.difficulty || 'medium',
          positiveMarks: q.marks || secPos,
          negativeMarks: Math.abs(Number(q.negativeMarks !== undefined ? q.negativeMarks : secNeg))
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

    // Create Test
    const test = await Test.create({
      title: pkg.testMeta.title.trim(),
      description: pkg.testMeta.description || '',
      examId: resolvedExamId,
      categoryIds: resolvedCategoryId ? [resolvedCategoryId] : [],
      subjectId: pkg.hierarchy?.subjectId || null,
      chapterId: pkg.hierarchy?.chapterId || null,
      topic: pkg.hierarchy?.topicName || '',
      type: pkg.subType || 'full_mock',
      difficulty: pkg.testMeta.difficulty || 'medium',
      duration: pkg.testMeta.durationMinutes || 60,
      totalMarks: pkg.testMeta.totalMarks || (allTestQuestionIds.length * pkg.testMeta.positiveMarks),
      positiveMarks: pkg.testMeta.positiveMarks || 2,
      negativeMarks: pkg.testMeta.negativeMarks || 0.50,
      isFree: pkg.testMeta.isFree !== undefined ? Boolean(pkg.testMeta.isFree) : true,
      sections: processedSections,
      questionIds: allTestQuestionIds,
      questionSnapshots,
      status: pkg.publishSchedule?.isScheduled ? 'scheduled' : 'published',
      startAt: pkg.publishSchedule?.publishAt || null,
      createdBy: req.user._id
    });

    // Update StagedPackage
    pkg.status = 'PUBLISHED';
    pkg.publishedTestId = test._id;
    await pkg.save();

    // Targeted cache invalidation
    cacheEngine.invalidateByTag('tests');
    cacheEngine.invalidateByTag('exams');
    cacheEngine.invalidateByTag('categories');
    cacheEngine.delPattern('hierarchy*');
    if (pkg.hierarchy?.examId) {
      cacheEngine.delPattern(`*${pkg.hierarchy.examId}*`);
    }

    await logAdminAction(req, 'PUBLISH_STAGED_PACKAGE', 'TEST', test._id, {
      stagedPackageId: pkg._id,
      title: test.title,
      totalQuestions: allTestQuestionIds.length,
      newlyCreatedQuestions: newlyCreatedIds.length,
      reusedQuestions: allTestQuestionIds.length - newlyCreatedIds.length
    });

    res.status(201).json({
      success: true,
      message: `🎉 Successfully published '${test.title}' with ${allTestQuestionIds.length} questions!`,
      test,
      summary: {
        totalQuestions: allTestQuestionIds.length,
        newlyCreatedQuestions: newlyCreatedIds.length,
        reusedQuestions: allTestQuestionIds.length - newlyCreatedIds.length
      }
    });
  } catch (err) {
    // Rollback: delete any newly created questions to avoid orphan pollution
    if (newlyCreatedIds.length > 0) {
      await Question.deleteMany({ _id: { $in: newlyCreatedIds } });
    }
    console.error('Publish transaction failed:', err);
    res.status(500).json({ success: false, error: `Publish aborted and rolled back: ${err.message}` });
  }
});

// ── 8. BATCH PUBLISH SELECTED PACKAGES ──
router.post('/packages/publish-batch', protectAdmin, async (req, res) => {
  try {
    const { packageIds } = req.body;
    if (!Array.isArray(packageIds) || packageIds.length === 0) {
      return res.status(400).json({ success: false, error: 'packageIds array is required' });
    }

    const results = [];
    const errors = [];

    for (const pkgId of packageIds) {
      const pkg = await StagedPackage.findById(pkgId);
      if (!pkg) {
        errors.push({ packageId: pkgId, error: 'Package not found' });
        continue;
      }
      if (pkg.status === 'PUBLISHED') {
        results.push({ packageId: pkgId, status: 'already_published', title: pkg.testMeta?.title });
        continue;
      }

      let newlyCreatedIds = [];
      try {
        const validQs = (pkg.sections || []).flatMap(s => (s.questions || []).filter(q => q.isValid));
        if (validQs.length === 0) {
          errors.push({ packageId: pkgId, title: pkg.testMeta?.title, error: '0 valid questions found' });
          continue;
        }

        let defaultSubject = await Subject.findOne() || await Subject.create({ name: 'General Studies', slug: 'general-studies' });

        // Ensure examId and categoryId are resolved
        let resolvedExamId = pkg.hierarchy?.examId || null;
        let resolvedCategoryId = pkg.hierarchy?.categoryId || null;

        if (!resolvedExamId) {
          const fallbackExam = await Exam.findOne({ status: { $ne: 'archived' } }).select('_id categoryIds').lean();
          if (fallbackExam) {
            resolvedExamId = fallbackExam._id;
            if (!resolvedCategoryId && fallbackExam.categoryIds?.length) {
              const firstCat = fallbackExam.categoryIds[0];
              resolvedCategoryId = typeof firstCat === 'object' ? firstCat._id : firstCat;
            }
          }
        }
        if (!resolvedCategoryId) {
          const fallbackCat = await Category.findOne({ isActive: true }).select('_id').lean();
          if (fallbackCat) {
            resolvedCategoryId = fallbackCat._id;
          }
        }

        const processedSections = [];
        const allTestQuestionIds = [];
        const questionSnapshots = [];

        for (const sec of pkg.sections) {
          const secPos = Number(sec.positiveMarks || pkg.testMeta.positiveMarks || 2);
          const secNeg = Math.abs(Number(sec.negativeMarks !== undefined ? sec.negativeMarks : (pkg.testMeta.negativeMarks || 0.50)));
          const secQuestionIds = [];

          for (const q of (sec.questions || [])) {
            if (!q.isValid) continue;

            let resolvedQId = null;
            if (q.duplicateStatus === 'EXACT_DUPLICATE' && q.useExisting !== false && q.existingQuestionId) {
              resolvedQId = q.existingQuestionId;
            } else {
              const createdQ = await Question.create({
                questionText: q.questionText,
                questionTextHi: q.questionTextHi || '',
                questionType: q.questionType || 'single_choice',
                options: q.options,
                correctAnswer: q.correctAnswer,
                explanation: q.explanation || 'Detailed solution provided.',
                subjectId: sec.subjectId || pkg.hierarchy?.subjectId || defaultSubject._id,
                chapterId: pkg.hierarchy?.chapterId || null,
                topicId: pkg.hierarchy?.topicId || null,
                topic: q.topic || pkg.hierarchy?.topicName || '',
                examIds: resolvedExamId ? [resolvedExamId] : [],
                categoryIds: resolvedCategoryId ? [resolvedCategoryId] : [],
                difficulty: q.difficulty || pkg.testMeta.difficulty || 'medium',
                marks: q.marks || secPos,
                negativeMarks: Math.abs(Number(q.negativeMarks !== undefined ? q.negativeMarks : secNeg)),
                status: 'published',
                createdBy: req.user._id
              });
              resolvedQId = createdQ._id;
              newlyCreatedIds.push(createdQ._id);
            }

            secQuestionIds.push(resolvedQId);
            allTestQuestionIds.push(resolvedQId);

            questionSnapshots.push({
              questionId: resolvedQId,
              questionText: q.questionText,
              options: q.options,
              correctAnswer: q.correctAnswer,
              explanation: q.explanation || '',
              subjectName: sec.name,
              difficulty: q.difficulty || 'medium',
              positiveMarks: q.marks || secPos,
              negativeMarks: Math.abs(Number(q.negativeMarks !== undefined ? q.negativeMarks : secNeg))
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

        const test = await Test.create({
          title: pkg.testMeta.title.trim(),
          description: pkg.testMeta.description || '',
          examId: resolvedExamId,
          categoryIds: resolvedCategoryId ? [resolvedCategoryId] : [],
          subjectId: pkg.hierarchy?.subjectId || null,
          chapterId: pkg.hierarchy?.chapterId || null,
          topic: pkg.hierarchy?.topicName || '',
          type: pkg.subType || 'full_mock',
          difficulty: pkg.testMeta.difficulty || 'medium',
          duration: pkg.testMeta.durationMinutes || 60,
          totalMarks: pkg.testMeta.totalMarks || (allTestQuestionIds.length * pkg.testMeta.positiveMarks),
          positiveMarks: pkg.testMeta.positiveMarks || 2,
          negativeMarks: pkg.testMeta.negativeMarks || 0.50,
          isFree: pkg.testMeta.isFree !== undefined ? Boolean(pkg.testMeta.isFree) : true,
          sections: processedSections,
          questionIds: allTestQuestionIds,
          questionSnapshots,
          status: pkg.publishSchedule?.isScheduled ? 'scheduled' : 'published',
          startAt: pkg.publishSchedule?.publishAt || null,
          createdBy: req.user._id
        });

        pkg.status = 'PUBLISHED';
        pkg.publishedTestId = test._id;
        await pkg.save();

        results.push({
          packageId: pkgId,
          testId: test._id,
          title: test.title,
          status: 'published',
          totalQuestions: allTestQuestionIds.length
        });
      } catch (err) {
        if (newlyCreatedIds.length > 0) {
          await Question.deleteMany({ _id: { $in: newlyCreatedIds } });
        }
        errors.push({ packageId: pkgId, title: pkg.testMeta?.title, error: err.message });
      }
    }

    // Cache invalidate once after batch
    cacheEngine.invalidateByTag('tests');
    cacheEngine.invalidateByTag('exams');
    cacheEngine.invalidateByTag('categories');
    cacheEngine.delPattern('hierarchy*');

    res.json({
      success: true,
      publishedCount: results.length,
      failedCount: errors.length,
      published: results,
      errors
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;

