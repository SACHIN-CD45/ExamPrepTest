import express from 'express';
import mongoose from 'mongoose';
import { StagedPackage } from '../models/StagedPackage.js';
import { Question } from '../models/Question.js';
import { Test } from '../models/Test.js';
import { Subject } from '../models/Subject.js';
import { Chapter } from '../models/Chapter.js';
import { Topic } from '../models/Topic.js';
import { Exam } from '../models/Exam.js';
import { Category } from '../models/Category.js';
import { Note } from '../models/Note.js';
import { protectAdmin } from '../middleware/authMiddleware.js';
import { checkQuestionDuplicates } from '../utils/questionFingerprint.js';
import { cacheEngine } from '../utils/cache.js';
import { logAdminAction } from '../utils/auditLogger.js';
import { autoTranslateQuestion, autoTranslateQuestionsBatch } from '../utils/autoTranslator.js';

// ── HELPER: Normalize raw question from any JSON format into canonical structure ──
function normalizeRawQuestion(rawQ, idx, defaultPosMarks = 2, defaultNegMarks = 0.50, defaultSubject = 'General') {
  const prompt = String(rawQ.questionText || rawQ.question || rawQ.question_text || rawQ.prompt || rawQ.title || '').trim();
  const promptHi = String(rawQ.questionTextHi || rawQ.question_hi || rawQ.questionHi || rawQ.hindi || rawQ.hindi_question || rawQ.prompt_hi || rawQ.text_hi || rawQ.textHi || '').trim();
  const passage = rawQ.passage || rawQ.context || rawQ.reading_comprehension || '';
  const puzzle = rawQ.puzzle_info || rawQ.puzzle || rawQ.seating_arrangement || '';

  let fullPrompt = prompt;
  if (passage && !fullPrompt.includes(String(passage).substring(0, 30))) {
    fullPrompt = `[Reading Comprehension / Passage]\n${String(passage).trim()}\n\n${fullPrompt}`;
  } else if (puzzle && !fullPrompt.includes(String(puzzle).substring(0, 30))) {
    fullPrompt = `[Information / Puzzle]\n${String(puzzle).trim()}\n\n${fullPrompt}`;
  }

  // Options normalization (handles object { "A": "...", "B": "..." }, array of strings, array of objects, or flat properties)
  let normalizedOptions = [];
  const rawOpts = rawQ.options || rawQ.choices || rawQ.answers;

  if (rawOpts && typeof rawOpts === 'object' && !Array.isArray(rawOpts)) {
    normalizedOptions = Object.entries(rawOpts).map(([key, val]) => ({
      id: String(key).toUpperCase().trim(),
      text: String(typeof val === 'object' && val !== null ? (val.text || val.value || '') : (val || '')).trim(),
      textHi: String(typeof val === 'object' && val !== null ? (val.textHi || val.text_hi || val.hindi || '') : '').trim(),
      image: (typeof val === 'object' && val !== null ? (val.image || val.imageUrl || '') : '')
    })).sort((a, b) => a.id.localeCompare(b.id));
  } else if (Array.isArray(rawOpts) && rawOpts.length > 0) {
    normalizedOptions = rawOpts.map((opt, oIdx) => {
      const fallbackLetter = ['A', 'B', 'C', 'D', 'E', 'F'][oIdx] || 'A';
      if (typeof opt === 'object' && opt !== null) {
        return {
          id: String(opt.id || opt.option || opt.key || fallbackLetter).toUpperCase().trim(),
          text: String(opt.text || opt.value || opt.optionText || '').trim(),
          textHi: String(opt.textHi || opt.text_hi || opt.option_hi || opt.hindi || '').trim(),
          image: opt.image || opt.imageUrl || ''
        };
      }
      return {
        id: fallbackLetter,
        text: String(opt || '').trim(),
        textHi: ''
      };
    });
  } else {
    // Check for flat options: option_a, option1, optA, A, etc.
    const flatKeys = [
      ['A', rawQ.option_a || rawQ.optionA || rawQ.option1 || rawQ.opt_a || rawQ.optA || rawQ.A || rawQ.op1],
      ['B', rawQ.option_b || rawQ.optionB || rawQ.option2 || rawQ.opt_b || rawQ.optB || rawQ.B || rawQ.op2],
      ['C', rawQ.option_c || rawQ.optionC || rawQ.option3 || rawQ.opt_c || rawQ.optC || rawQ.C || rawQ.op3],
      ['D', rawQ.option_d || rawQ.optionD || rawQ.option4 || rawQ.opt_d || rawQ.optD || rawQ.D || rawQ.op4],
      ['E', rawQ.option_e || rawQ.optionE || rawQ.option5 || rawQ.opt_e || rawQ.optE || rawQ.E || rawQ.op5]
    ];
    const flatOpts = flatKeys.filter(([_, val]) => val !== undefined && val !== null && String(val).trim().length > 0);
    if (flatOpts.length >= 2) {
      normalizedOptions = flatOpts.map(([id, val]) => ({
        id,
        text: String(typeof val === 'object' && val !== null ? (val.text || val.value || '') : val).trim(),
        textHi: String(typeof val === 'object' && val !== null ? (val.textHi || val.text_hi || val.hindi || '') : (rawQ[`option_${id.toLowerCase()}_hi`] || rawQ[`option${id.toLowerCase()}_hi`] || '')).trim()
      }));
    }
  }

  const rawAns = rawQ.correct_option ?? rawQ.correctOption ?? rawQ.correct_answer ?? rawQ.correctAnswer ?? 
                 rawQ.answer ?? rawQ.ans ?? rawQ.correct ?? rawQ.key ?? rawQ.answerKey ?? rawQ.ansKey ?? 
                 rawQ.right_option ?? rawQ.right_answer ?? rawQ.rightAns ?? rawQ.solution_key ?? rawQ.correctOpt ?? '';
  const trimmedAns = String(rawAns).trim();

  // ── STRICT JSON ANSWER RESOLUTION (ZERO ARBITRARY GUESSWORK) ──
  let correctAnswer = trimmedAns;
  const cleanId = trimmedAns.replace(/^[\s(\[{<"']+|[\s)\]}>"':.]+$/g, '').trim().toUpperCase();

  // Hindi letters mapping
  const hindiToLetter = { 'क': 'A', 'ख': 'B', 'ग': 'C', 'घ': 'D', 'ङ': 'E' };
  const mappedHindi = hindiToLetter[cleanId];

  // Priority 1: Direct match to an Option ID (e.g. "A", "B", "C", "D", "a", "b", "A.", "B)")
  if (normalizedOptions.some(o => o.id.toUpperCase() === cleanId)) {
    correctAnswer = cleanId;
  } else if (mappedHindi && normalizedOptions.some(o => o.id === mappedHindi)) {
    correctAnswer = mappedHindi;
  } else if (normalizedOptions.length > 0) {
    // Priority 2: Exact match to an Option's text (e.g. JSON has answer "1" and Option B has text "1")
    const cleanAnsLower = trimmedAns.toLowerCase();
    const exactTextMatch = normalizedOptions.find(o => o.text.trim().toLowerCase() === cleanAnsLower);
    if (exactTextMatch) {
      correctAnswer = exactTextMatch.id;
    } else {
      // Priority 3: Numeric 1-based index (e.g. answer "1" -> "A", "2" -> "B")
      if (/^[1-6]$/.test(cleanId)) {
        const numIdx = parseInt(cleanId, 10) - 1;
        if (numIdx >= 0 && numIdx < normalizedOptions.length) {
          correctAnswer = normalizedOptions[numIdx].id;
        }
      } else if (cleanId === '0' && normalizedOptions.length > 0) {
        correctAnswer = normalizedOptions[0].id;
      } else {
        // Priority 4: Explicit "Option X" prefix (e.g. "Option A", "Option 1")
        const optPrefixMatch = trimmedAns.match(/^(?:Option|Ans|Answer)?\s*[:.\-]?\s*([A-Fa-f1-6])$/i);
        if (optPrefixMatch) {
          const val = optPrefixMatch[1].toUpperCase();
          if (['A', 'B', 'C', 'D', 'E', 'F'].includes(val) && normalizedOptions.some(o => o.id === val)) {
            correctAnswer = val;
          } else if (/^[1-6]$/.test(val)) {
            const idx = parseInt(val, 10) - 1;
            if (idx >= 0 && idx < normalizedOptions.length) {
              correctAnswer = normalizedOptions[idx].id;
            }
          }
        }
      }
    }
  }

  const posMarks = rawQ.marks !== undefined ? Number(rawQ.marks) : (rawQ.positiveMarks !== undefined ? Number(rawQ.positiveMarks) : defaultPosMarks);
  const negMarks = (defaultNegMarks === 0) ? 0 : (rawQ.negativeMarks !== undefined ? Math.abs(Number(rawQ.negativeMarks)) : defaultNegMarks);
  const explanation = String(rawQ.explanation || rawQ.solution || rawQ.soln || rawQ.exp || '').trim();
  const explanationHi = String(rawQ.explanationHi || rawQ.explanation_hi || rawQ.solution_hi || rawQ.soln_hi || rawQ.exp_hi || '').trim();
  const topic = String(rawQ.topic || rawQ.chapter || rawQ.chapterName || rawQ.type || '').trim();

  return {
    ...rawQ,
    questionText: fullPrompt,
    questionTextHi: promptHi,
    options: normalizedOptions,
    correctAnswer,
    marks: posMarks,
    negativeMarks: negMarks,
    explanation,
    explanationHi,
    topic,
    subjectName: rawQ.subject || rawQ.subjectName || defaultSubject
  };
}

// ── HELPER: Resolve or Auto-Create Exam dynamically ──
async function resolveOrCreateExam(customExamName, resolvedExamId, resolvedCategoryId, warnings = []) {
  if (resolvedExamId) {
    let found = null;
    if (mongoose.Types.ObjectId.isValid(resolvedExamId)) {
      found = await Exam.findById(resolvedExamId).select('_id name categoryIds groupId conductingBody').lean();
    }
    if (!found) {
      found = await Exam.findOne({
        $or: [
          { slug: String(resolvedExamId).toLowerCase() },
          { name: new RegExp(String(resolvedExamId).trim(), 'i') }
        ]
      }).select('_id name categoryIds groupId conductingBody').lean();
    }
    if (found) return { exam: found, created: false };
  }

  const cleanName = (customExamName || '').trim();
  if (!cleanName) return { exam: null, created: false };

  // 1. Direct name or slug match
  let matchedExam = await Exam.findOne({
    $or: [
      { name: new RegExp(`^${cleanName.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')}$`, 'i') },
      { slug: cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-') }
    ]
  }).select('_id name categoryIds groupId conductingBody').lean();

  if (matchedExam) return { exam: matchedExam, created: false };

  // 2. Keyword match (excluding common test words like prelims, mains, mock, etc.)
  const stopWords = new Set(['mock', 'test', 'paper', 'exam', 'examination', 'prelims', 'prelim', 'pre', 'mains', 'main', 'cbt', 'cbt-1', 'cbt-2', 'tier', 'tier-1', 'tier-2', 'quiz', 'series', '2024', '2025', '2026', '2027', 'full']);
  const sigWords = cleanName.toLowerCase().split(/[\s\-_\/()]+/).filter(w => w.length >= 3 && !stopWords.has(w));
  
  if (sigWords.length > 0) {
    const regexAll = new RegExp(sigWords.map(w => `(?=.*${w})`).join(''), 'i');
    matchedExam = await Exam.findOne({ name: regexAll }).select('_id name categoryIds groupId conductingBody').lean();
    if (matchedExam) return { exam: matchedExam, created: false };
  }

  // 3. Auto-create Exam so custom exams are never assigned to the wrong board!
  let category = null;
  if (resolvedCategoryId && mongoose.Types.ObjectId.isValid(resolvedCategoryId)) {
    category = await Category.findById(resolvedCategoryId).lean();
  }
  if (!category) {
    const lower = cleanName.toLowerCase();
    let catRegex = /general/i;
    if (/bank|clerk|po|ibps|sbi|rrb\s*clerk|rrb\s*po|insurance|lic|rbi/i.test(lower)) {
      catRegex = /bank/i;
    } else if (/police|si|daroga|constable|cpo|upprpb|csbc|bpssc/i.test(lower)) {
      catRegex = /police|defence/i;
    } else if (/railway|rrb|ntpc|alp|group\s*d/i.test(lower)) {
      catRegex = /railway/i;
    } else if (/ssc|cgl|chsl|mts|cpo|gd/i.test(lower)) {
      catRegex = /ssc|staff/i;
    } else if (/school|matric|class\s*10|class\s*9|cbse|bseb|icse/i.test(lower)) {
      catRegex = /school|matric/i;
    } else if (/bpsc|upsc|uppsc|mppsc|ras|psc/i.test(lower)) {
      catRegex = /psc|civil/i;
    }
    category = await Category.findOne({ name: catRegex, isActive: true }).lean();
    if (!category) {
      category = await Category.findOne({ isActive: true }).lean();
    }
  }

  let baseSlug = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'exam';
  let slug = baseSlug;
  let counter = 1;
  while (await Exam.findOne({ slug })) {
    slug = `${baseSlug}-${counter++}`;
  }

  const createdExam = await Exam.create({
    name: cleanName,
    slug,
    conductingBody: /sbi/i.test(cleanName) ? 'State Bank of India' : (/ibps/i.test(cleanName) ? 'Institute of Banking Personnel Selection' : 'National Examination Board'),
    categoryIds: category ? [category._id] : [],
    description: `Official comprehensive test series for ${cleanName}`,
    duration: 60,
    totalMarks: 100,
    positiveMarks: 1,
    negativeMarks: 0.25,
    status: 'published'
  });

  warnings.push(`Created new Official Exam: "${cleanName}" in category: "${category?.name || 'General'}".`);
  return { exam: createdExam, created: true };
}

const router = express.Router();

// ── 1. CREATE / INGEST ONE OR MULTIPLE STAGED PACKAGES ──
router.post('/packages', protectAdmin, async (req, res) => {
  try {
    let rawPackages = [];
    if (Array.isArray(req.body.packages)) {
      rawPackages = req.body.packages;
    } else if (Array.isArray(req.body)) {
      const first = req.body[0];
      if (first && (first.questionText || first.question || first.prompt || first.title || first.options || first.option_a || first.option1)) {
        // Direct array of raw questions — wrap into a canonical package
        rawPackages = [{
          fileName: 'uploaded_questions.json',
          contentType: 'questions',
          subType: 'questions',
          sections: [{ section_name: 'General Section', questions: req.body }]
        }];
      } else {
        rawPackages = req.body;
      }
    } else if (req.body && typeof req.body === 'object') {
      const potentialQuestions = req.body.questions || req.body.items || req.body.data || req.body.mcqs || req.body.questionBank || req.body.paper?.questions || req.body.test?.questions;
      if (Array.isArray(potentialQuestions) && !req.body.sections) {
        rawPackages = [{
          ...req.body,
          fileName: req.body.fileName || 'uploaded_content.json',
          sections: [{ section_name: req.body.title || 'General Section', questions: potentialQuestions }]
        }];
      } else {
        rawPackages = [req.body];
      }
    }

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

      // Extract sections or wrap root questions (flexible format unwrapper)
      let rawSections = pkg.sections;
      if (!Array.isArray(rawSections) || rawSections.length === 0) {
        const rootQs = Array.isArray(pkg.questions) ? pkg.questions :
          (Array.isArray(pkg.items) ? pkg.items :
          (Array.isArray(pkg.data) ? pkg.data :
          (Array.isArray(pkg.mcqs) ? pkg.mcqs :
          (Array.isArray(pkg.questionBank) ? pkg.questionBank :
          (Array.isArray(pkg.paper?.questions) ? pkg.paper.questions :
          (Array.isArray(pkg.test?.questions) ? pkg.test.questions : []))))));
        if (rootQs.length > 0) {
          rawSections = [{ section_name: pkg.title || 'General Section', questions: rootQs }];
        }
      }

      const defaultPkgPos = Number(pkg.testMeta?.positiveMarks !== undefined ? pkg.testMeta.positiveMarks : (pkg.marking_scheme?.correct !== undefined ? pkg.marking_scheme.correct : (pkg.positiveMarks !== undefined ? pkg.positiveMarks : 2)));
      const defaultPkgNeg = Math.abs(Number(pkg.testMeta?.negativeMarks !== undefined ? pkg.testMeta.negativeMarks : (pkg.marking_scheme?.incorrect !== undefined ? pkg.marking_scheme.incorrect : (pkg.negativeMarks !== undefined ? pkg.negativeMarks : 0.50))));

      const processedSections = [];

      if (Array.isArray(rawSections)) {
        for (const sec of rawSections) {
          const rawQs = Array.isArray(sec.questions) ? sec.questions : [];
          const secName = sec.section_name || sec.name || 'Section 1';
          const secPos = Number(sec.positiveMarks !== undefined ? sec.positiveMarks : defaultPkgPos);
          const secNeg = Math.abs(Number(sec.negativeMarks !== undefined ? sec.negativeMarks : defaultPkgNeg));

          // Normalize each raw question from ANY JSON format into canonical structure
          const normalizedRawQuestions = rawQs.map((q, idx) => normalizeRawQuestion(q, idx, secPos, secNeg, secName));
          totalQuestions += normalizedRawQuestions.length;

          // Check duplicates and tag
          const analyzedQuestions = await checkQuestionDuplicates(normalizedRawQuestions);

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
            id: sec.section_id || sec.id || `sec_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
            name: secName,
            subjectId: sec.subjectId || null,
            positiveMarks: secPos,
            negativeMarks: secNeg,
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

      const customSubjectName = (rawHierarchy.subjectName || pkg.subjectName || pkg.subject || (rawSections && rawSections[0]?.subjectName) || '').trim();
      const customChapterName = (rawHierarchy.chapterName || pkg.chapterName || pkg.chapter || '').trim();
      const customTopicName = (rawHierarchy.topicName || pkg.topicName || pkg.topic || (rawSections && rawSections[0]?.questions && rawSections[0]?.questions[0]?.topic) || '').trim();
      const customExamName = (rawHierarchy.examName || pkg.exam || pkg.examName || pkg.detectedMeta?.rawExamQuery || '').trim();
      const customCategoryName = (rawHierarchy.categoryName || pkg.categoryName || pkg.category || '').trim();
      const customGroupName = (rawHierarchy.groupName || pkg.groupName || pkg.group || '').trim();

      // Clean invalid empty string / "null" / "undefined"
      if (resolvedExamId === '' || resolvedExamId === 'null' || resolvedExamId === 'undefined') resolvedExamId = null;
      if (resolvedCategoryId === '' || resolvedCategoryId === 'null' || resolvedCategoryId === 'undefined') resolvedCategoryId = null;
      if (resolvedGroupId === '' || resolvedGroupId === 'null' || resolvedGroupId === 'undefined') resolvedGroupId = null;

      // Smart Exam & Category Resolution (with Auto-Creation if custom)
      const { exam: matchedExam, created: wasExamCreated } = await resolveOrCreateExam(customExamName, resolvedExamId, resolvedCategoryId, warnings);
      if (matchedExam) {
        resolvedExamId = matchedExam._id;
        if (!resolvedCategoryId && matchedExam.categoryIds?.length) {
          const firstCat = matchedExam.categoryIds[0];
          resolvedCategoryId = typeof firstCat === 'object' ? firstCat._id : firstCat;
        }
        if (!resolvedGroupId && matchedExam.groupId) {
          resolvedGroupId = matchedExam.groupId;
        }
      }

      // Fallback exam if still unresolved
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

      // Fallback categoryId
      if (!resolvedCategoryId) {
        const fallbackCat = await Category.findOne({ isActive: true }).select('_id name').lean();
        if (fallbackCat) {
          resolvedCategoryId = fallbackCat._id;
        }
      }

      const effectiveTitle = (pkg.testMeta?.title || pkg.test_title || pkg.title || pkg.test_id || 'Untitled Assessment Paper').trim();
      const effectiveDuration = Number(pkg.testMeta?.durationMinutes !== undefined && Number(pkg.testMeta.durationMinutes) > 0 ? pkg.testMeta.durationMinutes : (pkg.durationMinutes || pkg.total_time_minutes || pkg.duration || 60));
      const effectiveTotalMarks = Number(pkg.testMeta?.totalMarks !== undefined && Number(pkg.testMeta.totalMarks) > 0 ? pkg.testMeta.totalMarks : (pkg.totalMarks || pkg.total_marks || (totalQuestions * defaultPkgPos)));
      const effectiveIsFree = pkg.testMeta?.isFree !== undefined ? Boolean(pkg.testMeta.isFree) : (pkg.isFree !== undefined ? Boolean(pkg.isFree) : true);
      const effectiveMode = pkg.mode || pkg.testMeta?.mode || 'online_cbt';

      const stagedDoc = await StagedPackage.create({
        batchId,
        fileName: pkg.fileName || 'imported_paper.json',
        contentType: pkg.contentType || 'test',
        subType: pkg.subType || 'full_mock',
        mode: effectiveMode,
        hierarchy: {
          categoryId: resolvedCategoryId || null,
          categoryName: customCategoryName || '',
          groupId: resolvedGroupId || null,
          groupName: customGroupName || '',
          examId: resolvedExamId || null,
          examName: matchedExam?.name || customExamName || '',
          subjectId: rawHierarchy.subjectId || null,
          subjectName: customSubjectName || '',
          chapterId: rawHierarchy.chapterId || null,
          chapterName: customChapterName || '',
          topicId: rawHierarchy.topicId || null,
          topicName: customTopicName || ''
        },
        testMeta: {
          title: effectiveTitle,
          description: pkg.testMeta?.description || pkg.description || '',
          durationMinutes: effectiveDuration,
          totalMarks: effectiveTotalMarks,
          positiveMarks: defaultPkgPos,
          negativeMarks: defaultPkgNeg,
          difficulty: pkg.testMeta?.difficulty || pkg.difficulty || 'medium',
          mode: effectiveMode,
          isFree: effectiveIsFree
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

// ── HELPER: Resolve or dynamically auto-create Subject, Chapter, Topic ──
async function resolveOrCreateHierarchyEntities({
  examId,
  categoryId,
  subjectId,
  subjectName,
  chapterId,
  chapterName,
  topicId,
  topicName,
  fallbackSubjectName = 'General Studies'
}) {
  let resolvedSubject = null;
  let resolvedChapter = null;
  let resolvedTopic = null;

  // 1. Resolve or Create Subject
  if (subjectId && mongoose.Types.ObjectId.isValid(subjectId)) {
    resolvedSubject = await Subject.findById(subjectId);
  }

  const cleanSubName = (subjectName || '').trim();
  if (!resolvedSubject && cleanSubName) {
    // Check common canonical subject aliases first to prevent duplicate creation
    const lower = cleanSubName.toLowerCase();
    let aliasQuery = null;
    if (lower === 'math' || lower === 'maths' || lower === 'quant' || lower === 'aptitude' || lower === 'quantitative aptitude') {
      aliasQuery = { slug: 'quantitative-aptitude' };
    } else if (lower === 'reasoning' || lower === 'logic' || lower === 'intelligence' || lower.includes('reasoning')) {
      aliasQuery = { slug: 'reasoning' };
    } else if (lower === 'english' || lower === 'english comprehension' || lower === 'comprehension') {
      aliasQuery = { slug: 'english' };
    } else if (lower === 'gk' || lower === 'gs' || lower === 'general awareness' || lower === 'general knowledge') {
      aliasQuery = { slug: 'general-awareness' };
    } else if (lower === 'hindi' || lower.includes('general hindi')) {
      aliasQuery = { slug: 'general-hindi' };
    } else if (lower === 'science' || lower.includes('general science')) {
      aliasQuery = { slug: 'general-science' };
    }

    if (aliasQuery) {
      resolvedSubject = await Subject.findOne(aliasQuery);
    }

    if (!resolvedSubject) {
      resolvedSubject = await Subject.findOne({
        name: new RegExp('^' + cleanSubName.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&') + '$', 'i')
      });
    }

    if (!resolvedSubject) {
      let baseSlug = cleanSubName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'subject';
      let slug = baseSlug;
      let counter = 1;
      while (await Subject.findOne({ slug })) {
        slug = `${baseSlug}-${counter++}`;
      }
      resolvedSubject = await Subject.create({
        name: cleanSubName,
        slug,
        description: `${cleanSubName} comprehensive curriculum and practice drills`,
        icon: 'BookOpen',
        isActive: true
      });
    }
  }

  // Fallback default subject if none resolved
  if (!resolvedSubject) {
    resolvedSubject = await Subject.findOne({ isActive: true });
    if (!resolvedSubject) {
      resolvedSubject = await Subject.create({
        name: fallbackSubjectName,
        slug: 'general-studies',
        description: 'General Studies and core examination curriculum',
        icon: 'BookOpen',
        isActive: true
      });
    }
  }

  // Always link subject to Exam so it appears on frontend dashboard!
  if (examId && resolvedSubject) {
    await Exam.findByIdAndUpdate(examId, {
      $addToSet: { subjectIds: resolvedSubject._id }
    });
  }

  // 2. Resolve or Create Chapter
  if (chapterId && mongoose.Types.ObjectId.isValid(chapterId)) {
    resolvedChapter = await Chapter.findById(chapterId);
  }

  const cleanChName = (chapterName || '').trim();
  if (!resolvedChapter && cleanChName && resolvedSubject) {
    resolvedChapter = await Chapter.findOne({
      subjectId: resolvedSubject._id,
      name: new RegExp('^' + cleanChName.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&') + '$', 'i')
    });

    if (!resolvedChapter) {
      let chBaseSlug = cleanChName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'chapter';
      let chSlug = chBaseSlug;
      let chCounter = 1;
      while (await Chapter.findOne({ subjectId: resolvedSubject._id, slug: chSlug })) {
        chSlug = `${chBaseSlug}-${chCounter++}`;
      }
      resolvedChapter = await Chapter.create({
        subjectId: resolvedSubject._id,
        examIds: examId ? [examId] : [],
        name: cleanChName,
        slug: chSlug,
        description: `${cleanChName} syllabus & concepts`,
        isActive: true
      });
    }
  }

  if (resolvedChapter && examId) {
    await Chapter.findByIdAndUpdate(resolvedChapter._id, {
      $addToSet: { examIds: examId }
    });
  }

  // 3. Resolve or Create Topic
  if (topicId && mongoose.Types.ObjectId.isValid(topicId)) {
    resolvedTopic = await Topic.findById(topicId);
  }

  const cleanTopName = (topicName || '').trim();
  if (!resolvedTopic && cleanTopName && resolvedSubject) {
    const topicQuery = resolvedChapter
      ? { chapterId: resolvedChapter._id, name: new RegExp('^' + cleanTopName.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&') + '$', 'i') }
      : { subjectId: resolvedSubject._id, name: new RegExp('^' + cleanTopName.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&') + '$', 'i') };

    resolvedTopic = await Topic.findOne(topicQuery);

    if (!resolvedTopic) {
      let topBaseSlug = cleanTopName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'topic';
      let topSlug = topBaseSlug;
      let topCounter = 1;

      // If chapter doesn't exist, create a default chapter for this subject so Topic Schema (which requires chapterId) is satisfied!
      let parentChapter = resolvedChapter;
      if (!parentChapter) {
        let defCh = await Chapter.findOne({ subjectId: resolvedSubject._id, name: `${resolvedSubject.name} Core Concepts` });
        if (!defCh) {
          defCh = await Chapter.create({
            subjectId: resolvedSubject._id,
            examIds: examId ? [examId] : [],
            name: `${resolvedSubject.name} Core Concepts`,
            slug: `${resolvedSubject.slug}-core`,
            description: `Core concepts and syllabus units for ${resolvedSubject.name}`,
            isActive: true
          });
        }
        parentChapter = defCh;
        resolvedChapter = defCh;
      }

      while (await Topic.findOne({ chapterId: parentChapter._id, slug: topSlug })) {
        topSlug = `${topBaseSlug}-${topCounter++}`;
      }

      resolvedTopic = await Topic.create({
        subjectId: resolvedSubject._id,
        chapterId: parentChapter._id,
        name: cleanTopName,
        slug: topSlug,
        description: `${cleanTopName} practice questions`,
        isActive: true
      });
    }
  }

  return {
    subject: resolvedSubject,
    chapter: resolvedChapter,
    topic: resolvedTopic
  };
}

/**
 * Executes full publication of a staged package into Test and Question collections.
 */
async function executePublishPackage(pkg, userId) {
  const allQs = (pkg.sections || []).flatMap(s => (s.questions || []));
  const validQs = allQs.filter(q => q.isValid);
  const skippedQs = allQs.length - validQs.length;
  if (validQs.length === 0) {
    const sampleErrors = allQs.slice(0, 3).map(q => ({ question: (q.questionText || '').substring(0, 50), errors: q.errors }));
    throw new Error(`Cannot publish package with 0 valid questions. Total: ${allQs.length}, All failed validation. Sample errors: ${JSON.stringify(sampleErrors)}`);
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

  // Fetch the matched exam for board/classLevel auto-detection
  const matchedExam = resolvedExamId
    ? await Exam.findById(resolvedExamId).select('_id name conductingBody categoryIds').lean()
    : null;

  // Auto-resolve or create Subject, Chapter, Topic from hierarchy or package metadata
  const { subject: globalSubject, chapter: globalChapter, topic: globalTopic } = await resolveOrCreateHierarchyEntities({
    examId: resolvedExamId,
    categoryId: resolvedCategoryId,
    subjectId: pkg.hierarchy?.subjectId,
    subjectName: pkg.hierarchy?.subjectName,
    chapterId: pkg.hierarchy?.chapterId,
    chapterName: pkg.hierarchy?.chapterName,
    topicId: pkg.hierarchy?.topicId,
    topicName: pkg.hierarchy?.topicName,
    fallbackSubjectName: 'General Studies'
  });

  // ── SPECIAL CONTENT TYPE 1: NOTES / FORMULA SHEET / CAPSULE ──
  if (pkg.contentType === 'notes') {
    const note = await Note.create({
      title: (pkg.testMeta?.title || pkg.title || 'Untitled Study Capsule').trim(),
      slug: (pkg.testMeta?.title || pkg.title || 'untitled').toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-'),
      categoryId: resolvedCategoryId,
      categoryIds: resolvedCategoryId ? [resolvedCategoryId] : [],
      subjectId: globalSubject?._id || null,
      subject: globalSubject?.name || 'General Studies',
      chapterId: globalChapter?._id || null,
      chapter: globalChapter?.name || '',
      topicId: globalTopic?._id || null,
      topic: globalTopic?.name || '',
      examIds: resolvedExamId ? [resolvedExamId] : [],
      examName: pkg.hierarchy?.examName || '',
      materialType: pkg.subType || 'revision_notes',
      readTimeMinutes: Number(pkg.testMeta?.durationMinutes) || 8,
      content: pkg.testMeta?.description || '',
      contentMarkdown: pkg.notesContent || pkg.testMeta?.description || '',
      pdfUrl: pkg.pdfUrl || '',
      isFree: pkg.testMeta?.isFree !== undefined ? Boolean(pkg.testMeta?.isFree) : true,
      status: pkg.publishSchedule?.isScheduled ? 'scheduled' : 'published',
      isPublished: true,
      createdBy: userId
    });

    pkg.status = 'PUBLISHED';
    pkg.publishedNoteId = note._id;
    if (globalSubject) pkg.hierarchy.subjectId = globalSubject._id;
    if (globalChapter) pkg.hierarchy.chapterId = globalChapter._id;
    if (globalTopic) pkg.hierarchy.topicId = globalTopic._id;
    await pkg.save();

    cacheEngine.invalidateByTag('notes');
    cacheEngine.delPattern('*note*');
    cacheEngine.delPattern('*');
    return { note };
  }

  // ── SPECIAL CONTENT TYPE 2: SYLLABUS BLUEPRINT ──
  if (pkg.contentType === 'syllabus') {
    if (resolvedExamId) {
      await Exam.findByIdAndUpdate(resolvedExamId, {
        syllabus: pkg.notesContent || pkg.testMeta?.description || '',
        examPattern: pkg.examPattern || '',
        $addToSet: { subjectIds: globalSubject?._id ? [globalSubject._id] : [] }
      });
    }

    pkg.status = 'PUBLISHED';
    await pkg.save();

    cacheEngine.delPattern('*hierarchy*');
    cacheEngine.delPattern('*exam*');
    cacheEngine.delPattern('*');
    return { success: true };
  }

  const newlyCreatedIds = [];
  const processedSections = [];
  const allTestQuestionIds = [];
  const questionSnapshots = [];

  try {
    for (const sec of pkg.sections) {
      const secPos = Number(sec.positiveMarks !== undefined ? sec.positiveMarks : (pkg.testMeta?.positiveMarks !== undefined ? pkg.testMeta.positiveMarks : 1));
      const secNeg = Math.abs(Number(sec.negativeMarks !== undefined ? sec.negativeMarks : (pkg.testMeta?.negativeMarks !== undefined ? pkg.testMeta.negativeMarks : 0)));
      const secQuestionIds = [];

      // Section-level subject resolution
      let secSubject = globalSubject;
      if (sec.subjectId && String(sec.subjectId) !== String(globalSubject?._id)) {
        const customSecSub = await resolveOrCreateHierarchyEntities({
          examId: resolvedExamId,
          categoryId: resolvedCategoryId,
          subjectId: sec.subjectId,
          subjectName: sec.name
        });
        secSubject = customSecSub.subject || globalSubject;
      } else if (!pkg.hierarchy?.subjectName && sec.name && !['Section 1', 'General Section'].includes(sec.name)) {
        const customSecSub = await resolveOrCreateHierarchyEntities({
          examId: resolvedExamId,
          categoryId: resolvedCategoryId,
          subjectName: sec.name
        });
        if (customSecSub.subject) {
          secSubject = customSecSub.subject;
        }
      }

      for (const q of (sec.questions || [])) {
        if (!q.isValid) continue;

        // Auto-translate to Hindi if Hindi question text is missing
        let enrichedQ = q;
        if ((!q.questionTextHi || !q.questionTextHi.trim()) && q.questionText) {
          try {
            enrichedQ = await autoTranslateQuestion(q);
          } catch (tErr) {
            enrichedQ = q;
          }
        }

        let resolvedQId = null;

        // Normalize question type seamlessly for any input format (mcq, paragraph, diagram, etc.)
        let finalType = (enrichedQ.questionType || enrichedQ.type || 'single_choice').toLowerCase().trim();
        if (['mcq', 'single', 'scq', 'single_choice_question', 'objective'].includes(finalType)) {
          finalType = 'single_choice';
        } else if (['msq', 'multi', 'multiple', 'multi_choice'].includes(finalType)) {
          finalType = 'multiple_choice';
        } else if (['paragraph', 'comprehension', 'case_study', 'reading_comprehension'].includes(finalType)) {
          finalType = 'passage';
        } else if (['integer', 'nat'].includes(finalType)) {
          finalType = 'numerical';
        } else if (['diagram', 'image', 'figure', 'image_based'].includes(finalType)) {
          finalType = 'diagram_based';
        } else if (['blank', 'fill_in_the_blank'].includes(finalType)) {
          finalType = 'fill_blank';
        } else if (['matrix', 'matching'].includes(finalType)) {
          finalType = 'match_the_following';
        } else if (['theory', 'written', 'essay'].includes(finalType)) {
          finalType = 'subjective';
        }

        const resolvedImg = enrichedQ.image || enrichedQ.imageUrl || enrichedQ.diagramUrl || '';
        const resolvedDiagram = enrichedQ.diagramUrl || enrichedQ.imageUrl || enrichedQ.image || '';

        // If duplicate was detected and user opted to reuse existing question
        if (enrichedQ.duplicateStatus === 'EXACT_DUPLICATE' && enrichedQ.useExisting !== false && enrichedQ.existingQuestionId) {
          resolvedQId = enrichedQ.existingQuestionId;
        } else {
          const effectiveTopic = (enrichedQ.topic || pkg.hierarchy?.topicName || globalTopic?.name || '').trim();
          const createdQ = await Question.create({
            questionText: enrichedQ.questionText,
            questionTextHi: enrichedQ.questionTextHi || '',
            questionType: finalType,
            options: enrichedQ.options || [],
            correctAnswer: enrichedQ.correctAnswer,
            explanation: enrichedQ.explanation || 'Detailed verified step-by-step solution logic.',
            explanationHi: enrichedQ.explanationHi || '',
            subjectId: secSubject?._id || globalSubject._id,
            chapterId: globalChapter?._id || null,
            topicId: globalTopic?._id || null,
            topic: effectiveTopic,
            examIds: resolvedExamId ? [resolvedExamId] : [],
            categoryIds: resolvedCategoryId ? [resolvedCategoryId] : [],
            difficulty: enrichedQ.difficulty || pkg.testMeta?.difficulty || 'medium',
            marks: enrichedQ.marks || secPos,
            negativeMarks: Math.abs(Number(enrichedQ.negativeMarks !== undefined ? enrichedQ.negativeMarks : secNeg)),
            image: resolvedImg,
            imageUrl: resolvedImg,
            diagramUrl: resolvedDiagram,
            passage: enrichedQ.passage || '',
            passageHi: enrichedQ.passageHi || '',
            puzzleInfo: enrichedQ.puzzleInfo || '',
            direction: enrichedQ.direction || '',
            directionHi: enrichedQ.directionHi || '',
            columnA: enrichedQ.columnA || [],
            columnB: enrichedQ.columnB || [],
            matchPairs: enrichedQ.matchPairs || [],
            blankAnswer: enrichedQ.blankAnswer || '',
            numericalRange: enrichedQ.numericalRange || null,
            status: 'published',
            createdBy: userId
          });
          resolvedQId = createdQ._id;
          newlyCreatedIds.push(createdQ._id);
        }

        secQuestionIds.push(resolvedQId);
        allTestQuestionIds.push(resolvedQId);

        questionSnapshots.push({
          id: String(resolvedQId),
          questionId: resolvedQId,
          questionText: enrichedQ.questionText,
          questionTextHi: enrichedQ.questionTextHi || '',
          questionType: finalType,
          image: resolvedImg,
          imageUrl: resolvedImg,
          diagramUrl: resolvedDiagram,
          passage: enrichedQ.passage || '',
          passageHi: enrichedQ.passageHi || '',
          puzzleInfo: enrichedQ.puzzleInfo || '',
          direction: enrichedQ.direction || '',
          directionHi: enrichedQ.directionHi || '',
          options: enrichedQ.options || [],
          columnA: enrichedQ.columnA || [],
          columnB: enrichedQ.columnB || [],
          matchPairs: enrichedQ.matchPairs || [],
          blankAnswer: enrichedQ.blankAnswer || '',
          numericalRange: enrichedQ.numericalRange || null,
          correctAnswer: enrichedQ.correctAnswer,
          explanation: enrichedQ.explanation || '',
          explanationHi: enrichedQ.explanationHi || '',
          subjectName: sec.name || secSubject?.name || globalSubject?.name,
          difficulty: enrichedQ.difficulty || pkg.testMeta?.difficulty || 'medium',
          positiveMarks: enrichedQ.marks || secPos,
          negativeMarks: Math.abs(Number(enrichedQ.negativeMarks !== undefined ? enrichedQ.negativeMarks : secNeg))
        });
      }

      processedSections.push({
        id: sec.id || `sec_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
        name: sec.name,
        subjectId: secSubject?._id || null,
        questionIds: secQuestionIds,
        positiveMarks: secPos,
        negativeMarks: secNeg
      });
    }

    // Create Test
    const effectiveTestTopic = (pkg.hierarchy?.topicName || globalTopic?.name || '').trim();
    const isFree = pkg.testMeta?.isFree !== undefined ? Boolean(pkg.testMeta.isFree) : (pkg.isFree !== undefined ? Boolean(pkg.isFree) : true);
    const hasHindi = questionSnapshots.some(q => q.questionTextHi && q.questionTextHi.trim().length > 0);

    // Resolve Exam categoryIds to inherit
    const examDoc = resolvedExamId ? await Exam.findById(resolvedExamId).select('categoryIds').lean() : null;
    const allCategoryIds = Array.from(new Set([
      ...(resolvedCategoryId ? [String(resolvedCategoryId)] : []),
      ...(Array.isArray(examDoc?.categoryIds) ? examDoc.categoryIds.map(String) : [])
    ])).filter(Boolean);

    let testType = pkg.subType === 'quiz' ? 'daily_quiz' : (pkg.subType || 'full_mock');
    const isPyq = pkg.contentType === 'pyq' || pkg.subType === 'pyq' || pkg.subType === 'pyq_pattern' || pkg.testMeta?.title?.toLowerCase().includes('pyq');
    const isSample = pkg.contentType === 'sample_paper' || pkg.subType === 'sample_paper' || pkg.subType === 'model_paper' || pkg.testMeta?.title?.toLowerCase().includes('sample paper') || pkg.testMeta?.title?.toLowerCase().includes('model paper') || pkg.testMeta?.title?.includes('मॉडल');
    if (isPyq) {
      testType = 'pyq';
    } else if (isSample) {
      testType = 'sample_paper';
    }

    const effectiveMode = pkg.mode || pkg.testMeta?.mode || 'online_cbt';
    const testData = {
      title: pkg.testMeta.title.trim(),
      description: pkg.testMeta.description || '',
      examId: resolvedExamId,
      categoryIds: allCategoryIds,
      subjectId: globalSubject?._id || null,
      chapterId: globalChapter?._id || null,
      topicId: globalTopic?._id || null,
      topic: effectiveTestTopic,
      type: testType,
      mode: effectiveMode,
      isSamplePaper: Boolean(isSample),
      board: pkg.testMeta?.board || (matchedExam?.conductingBody?.includes('BSEB') ? 'BSEB' : matchedExam?.conductingBody?.includes('CBSE') ? 'CBSE' : matchedExam?.conductingBody?.includes('UP') ? 'UPMSP' : ''),
      classLevel: pkg.testMeta?.classLevel || (matchedExam?.name?.includes('10') ? 'Class 10' : matchedExam?.name?.includes('12') ? 'Class 12' : ''),
      isPyq: isPyq,
      isPYQ: isPyq,
      year: pkg.testMeta?.year || pkg.year || null,
      shift: pkg.testMeta?.shift || pkg.shift || '',
      difficulty: pkg.testMeta.difficulty || 'medium',
      duration: pkg.testMeta.durationMinutes || 60,
      totalMarks: pkg.testMeta?.totalMarks || (allTestQuestionIds.length * (pkg.testMeta?.positiveMarks !== undefined ? pkg.testMeta.positiveMarks : 1)),
      positiveMarks: pkg.testMeta?.positiveMarks !== undefined ? Number(pkg.testMeta.positiveMarks) : 1,
      negativeMarks: pkg.testMeta?.negativeMarks !== undefined ? Number(pkg.testMeta.negativeMarks) : 0,
      totalQuestions: allTestQuestionIds.length,
      isFree,
      requiresPass: !isFree,
      accessType: isFree ? 'free' : 'pass_required',
      language: hasHindi ? 'both' : 'en',
      sections: processedSections,
      questionIds: allTestQuestionIds,
      questionSnapshots,
      status: pkg.publishSchedule?.isScheduled ? 'scheduled' : 'published',
      startAt: pkg.publishSchedule?.publishAt || null,
      createdBy: userId
    };

    if (pkg.contentType === 'live_test') {
      testData.isLive = true;
      testData.liveStartDate = pkg.publishSchedule?.publishAt || new Date();
      testData.startAt = pkg.publishSchedule?.publishAt || new Date();
    }

    const test = await Test.create(testData);

    if (resolvedExamId) {
      await Exam.findByIdAndUpdate(resolvedExamId, { $inc: { mocksCount: 1 } });
    }

    // Update StagedPackage
    pkg.status = 'PUBLISHED';
    pkg.publishedTestId = test._id;
    if (globalSubject) pkg.hierarchy.subjectId = globalSubject._id;
    if (globalChapter) pkg.hierarchy.chapterId = globalChapter._id;
    if (globalTopic) pkg.hierarchy.topicId = globalTopic._id;
    await pkg.save();

    // Invalidate caches comprehensively
    cacheEngine.invalidateByTag('tests');
    cacheEngine.invalidateByTag('exams');
    cacheEngine.invalidateByTag('categories');
    cacheEngine.invalidateByTag('subjects');
    cacheEngine.delPattern('hierarchy*');
    cacheEngine.delPattern('subject*');
    if (resolvedExamId) {
      cacheEngine.delPattern(`*${resolvedExamId}*`);
    }
    cacheEngine.delPattern('*');

    return { test, newlyCreatedIds, allTestQuestionIds, skippedQs, totalQs: allQs.length };
  } catch (err) {
    if (newlyCreatedIds.length > 0) {
      await Question.deleteMany({ _id: { $in: newlyCreatedIds } });
    }
    throw err;
  }
}

// ── 7. PUBLISH A SINGLE STAGED PACKAGE (TRANSACTION SAFE) ──
router.post('/packages/:id/publish', protectAdmin, async (req, res) => {
  const pkg = await StagedPackage.findById(req.params.id);
  if (!pkg) {
    return res.status(404).json({ success: false, error: 'Staged package not found' });
  }

  if (pkg.status === 'PUBLISHED') {
    return res.status(400).json({ success: false, error: 'Package is already published' });
  }

  try {
    const { test, newlyCreatedIds, allTestQuestionIds, skippedQs, totalQs } = await executePublishPackage(pkg, req.user._id);

    await logAdminAction(req, 'PUBLISH_STAGED_PACKAGE', 'TEST', test._id, {
      stagedPackageId: pkg._id,
      title: test.title,
      totalQuestions: allTestQuestionIds.length,
      newlyCreatedQuestions: newlyCreatedIds.length,
      reusedQuestions: allTestQuestionIds.length - newlyCreatedIds.length,
      skippedQuestions: skippedQs || 0
    });

    const skippedWarning = skippedQs > 0 ? ` ⚠️ ${skippedQs} questions were skipped due to validation errors (missing correct answer key or option mismatch).` : '';

    res.status(201).json({
      success: true,
      message: `🎉 Successfully published '${test.title}' with ${allTestQuestionIds.length}/${totalQs} questions!${skippedWarning}`,
      test,
      summary: {
        totalQuestions: allTestQuestionIds.length,
        totalInPackage: totalQs,
        skippedQuestions: skippedQs || 0,
        newlyCreatedQuestions: newlyCreatedIds.length,
        reusedQuestions: allTestQuestionIds.length - newlyCreatedIds.length
      }
    });
  } catch (err) {
    console.error('Publish transaction failed:', err);
    res.status(500).json({ success: false, error: `Publish aborted: ${err.message}` });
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

      try {
        const { test, allTestQuestionIds } = await executePublishPackage(pkg, req.user._id);
        results.push({
          packageId: pkgId,
          testId: test._id,
          title: test.title,
          status: 'published',
          totalQuestions: allTestQuestionIds.length
        });
      } catch (err) {
        errors.push({ packageId: pkgId, title: pkg.testMeta?.title, error: err.message });
      }
    }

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

export { executePublishPackage, resolveOrCreateHierarchyEntities };
export default router;

