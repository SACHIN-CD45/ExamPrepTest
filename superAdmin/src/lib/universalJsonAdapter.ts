/**
 * EXAMLYN Universal JSON Adapter Engine
 * Normalizes any incoming JSON schema into a Canonical Test Package.
 */

export interface CanonicalOption {
  id: string; // 'A' | 'B' | 'C' | 'D' | 'E'
  text: string;
  textHi?: string;
  image?: string;
}

export interface CanonicalQuestion {
  clientTempId: string;
  questionNumber?: number;
  questionText: string;
  questionTextHi?: string;
  passage?: string;
  puzzleInfo?: string;
  questionType: 'single_choice' | 'multiple_choice' | 'numerical' | 'subjective';
  options: CanonicalOption[];
  correctAnswer: string; // 'A' | 'B' | 'C' | 'D' | 'E'
  explanation: string;
  explanationHi?: string;
  difficulty: 'easy' | 'medium' | 'hard';
  marks: number;
  negativeMarks: number;
  subjectName?: string;
  topic?: string;
  isValid: boolean;
  errors: string[];
  warnings: string[];
  duplicateStatus?: 'EXACT_DUPLICATE' | 'POSSIBLE_DUPLICATE' | 'UNIQUE';
  useExisting?: boolean;
}

export interface CanonicalSection {
  id: string;
  name: string;
  subjectId?: string;
  timeMinutes?: number;
  positiveMarks: number;
  negativeMarks: number;
  questions: CanonicalQuestion[];
}

export interface CanonicalHierarchyContext {
  categoryId: string;
  categoryName?: string;
  groupId?: string;
  groupName?: string;
  examId: string;
  examName?: string;
  subjectId?: string;
  subjectName?: string;
  chapterId?: string;
  chapterName?: string;
  topicId?: string;
  topicName?: string;
}

export interface CanonicalTestPackage {
  packageId: string;
  fileName: string;
  title: string;
  description: string;
  contentType: 'test' | 'practice' | 'notes' | 'syllabus' | 'pyq' | 'live_test' | 'questions' | 'mock_test' | 'quiz' | string;
  subType: 'full_mock' | 'practice_test' | 'subject_test' | 'topic_test' | 'chapter_test' | 'mini_mock' | 'custom' | 'questions' | 'drill' | 'sectional' | 'quiz' | string;
  hierarchy: {
    categoryId: string;
    categoryName?: string;
    groupId?: string;
    groupName?: string;
    examId: string;
    examName?: string;
    subjectId?: string;
    subjectName?: string;
    chapterId?: string;
    chapterName?: string;
    topicId?: string;
    topicName?: string;
  };
  hierarchyContext: CanonicalHierarchyContext;
  durationMinutes: number;
  totalMarks: number;
  positiveMarks: number;
  negativeMarks: number;
  difficulty: 'easy' | 'medium' | 'hard' | 'all_levels';
  testMeta?: {
    title: string;
    description: string;
    durationMinutes: number;
    totalMarks: number;
    positiveMarks: number;
    negativeMarks: number;
    difficulty: string;
    isFree?: boolean;
  };
  sections: CanonicalSection[];
  status: 'UPLOADED' | 'PARSED' | 'VALIDATED' | 'READY_FOR_PREVIEW' | 'DRAFT' | 'PUBLISHED' | 'FAILED';
  validationSummary: {
    totalQuestions: number;
    validQuestions: number;
    invalidQuestions: number;
    duplicateQuestions: number;
    errors: string[];
    warnings: string[];
  };
  detectedMeta?: {
    rawExamQuery?: string;
    matchedExamId?: string;
    matchedExamName?: string;
    isMetaDetected: boolean;
  };
}

/**
 * Normalizes question options from any format (Object, Array of strings, Array of objects)
 */
export function normalizeOptions(rawOptions: any): CanonicalOption[] {
  if (!rawOptions) return [];

  // Format 1: Key-Value Object e.g. { "A": "...", "B": "..." }
  if (typeof rawOptions === 'object' && !Array.isArray(rawOptions)) {
    return Object.entries(rawOptions).map(([key, val]) => ({
      id: String(key).toUpperCase().trim(),
      text: String(val || '').trim(),
      textHi: ''
    })).sort((a, b) => a.id.localeCompare(b.id));
  }

  // Format 2 & 3: Array of objects or Array of strings
  if (Array.isArray(rawOptions)) {
    return rawOptions.map((opt: any, oIdx: number) => {
      const fallbackLetter = ['A', 'B', 'C', 'D', 'E', 'F'][oIdx] || 'A';
      if (typeof opt === 'object' && opt !== null) {
        return {
          id: String(opt.id || opt.option || opt.key || fallbackLetter).toUpperCase().trim(),
          text: String(opt.text || opt.value || opt.optionText || '').trim(),
          textHi: String(opt.textHi || opt.text_hi || opt.hindi || opt.optionTextHi || '').trim(),
          image: opt.image || opt.imageUrl || ''
        };
      }
      return {
        id: fallbackLetter,
        text: String(opt || '').trim(),
        textHi: ''
      };
    });
  }

  return [];
}

/**
 * Normalizes a single question into CanonicalQuestion
 */
export function normalizeSingleQuestion(
  rawQ: any, 
  idx: number, 
  defaultPosMarks = 2, 
  defaultNegMarks = 0.50,
  defaultSubject = 'General'
): CanonicalQuestion {
  const qNum = Number(rawQ.question_number || rawQ.questionNumber || rawQ.qNum || idx + 1);
  const rawPrompt = String(rawQ.question || rawQ.questionText || rawQ.question_text || rawQ.prompt || '').trim();
  const promptHi = String(rawQ.questionTextHi || rawQ.question_hi || rawQ.hindi || rawQ.text_hi || rawQ.questionText_hi || '').trim();

  const passage = rawQ.passage || rawQ.context || rawQ.reading_comprehension || '';
  const puzzleInfo = rawQ.puzzle_info || rawQ.puzzle || rawQ.seating_arrangement || '';

  // Attach context to prompt if not already present
  let fullPrompt = rawPrompt;
  if (passage && !fullPrompt.includes(String(passage).substring(0, 30))) {
    fullPrompt = `[Reading Comprehension / Passage]\n${String(passage).trim()}\n\n${fullPrompt}`;
  } else if (puzzleInfo && !fullPrompt.includes(String(puzzleInfo).substring(0, 30))) {
    fullPrompt = `[Information / Puzzle]\n${String(puzzleInfo).trim()}\n\n${fullPrompt}`;
  }

  const options = normalizeOptions(rawQ.options);

  // ── STRICT JSON ANSWER RESOLUTION (ZERO ARBITRARY GUESSWORK) ──
  // User Requirement: Exact answer in JSON must be honored without system inventing or shifting answers
  const rawAns = rawQ.correct_option || rawQ.correctOption || rawQ.correct_answer || rawQ.correctAnswer || rawQ.answer || rawQ.ans || rawQ.correct || '';
  const trimmedAns = String(rawAns).trim();
  let correctAnswer = trimmedAns;
  const cleanId = trimmedAns.replace(/[.)]+$/, '').trim().toUpperCase();

  // Priority 1: Direct match to an Option ID (e.g. "A", "B", "C", "D", "a", "b", "A.", "B)")
  if (options.some(o => o.id.toUpperCase() === cleanId)) {
    correctAnswer = cleanId;
  } else if (options.length > 0) {
    // Priority 2: Exact match to an Option's text (e.g. answer "4" and Option B has text "4", or answer "Jaipur" and Option A has text "Jaipur")
    const cleanAnsLower = trimmedAns.toLowerCase();
    const exactTextMatch = options.find(o => o.text.trim().toLowerCase() === cleanAnsLower);
    if (exactTextMatch) {
      correctAnswer = exactTextMatch.id;
    } else {
      // Priority 3: Explicit "Option X" prefix (e.g. "Option A", "Option 2")
      const optPrefixMatch = trimmedAns.match(/^Option\s*([A-Fa-f1-6])$/i);
      if (optPrefixMatch) {
        const val = optPrefixMatch[1].toUpperCase();
        if (['A', 'B', 'C', 'D', 'E', 'F'].includes(val) && options.some(o => o.id === val)) {
          correctAnswer = val;
        } else if (/^[1-6]$/.test(val)) {
          const optIdx = parseInt(val) - 1;
          if (optIdx >= 0 && optIdx < options.length) {
            correctAnswer = options[optIdx].id;
          }
        }
      }
    }
  }

  const explanation = String(rawQ.explanation || rawQ.solution || rawQ.soln || rawQ.exp || 'Detailed step-by-step verified explanation.').trim();
  const explanationHi = String(rawQ.explanationHi || rawQ.explanation_hi || rawQ.solution_hi || rawQ.soln_hi || rawQ.exp_hi || '').trim();

  const rawDiff = String(rawQ.difficulty || rawQ.level || 'medium').toLowerCase();
  const difficulty: 'easy' | 'medium' | 'hard' = ['easy', 'medium', 'hard'].includes(rawDiff) 
    ? (rawDiff as any) 
    : 'medium';

  const marks = Number(rawQ.marks !== undefined ? rawQ.marks : (rawQ.positiveMarks !== undefined ? rawQ.positiveMarks : defaultPosMarks));
  const negativeMarks = Math.abs(Number(rawQ.negativeMarks !== undefined ? rawQ.negativeMarks : defaultNegMarks));

  // Validation
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!fullPrompt) errors.push('Missing question prompt text');
  if (options.length < 2) errors.push(`Must have at least 2 options (found ${options.length})`);
  if (!correctAnswer) errors.push('Missing correct answer key (correct_option)');
  else if (options.length >= 2 && !options.some(o => o.id === correctAnswer)) {
    errors.push(`Correct option '${correctAnswer}' does not match any options (${options.map(o => o.id).join(', ')})`);
  }

  return {
    clientTempId: `q_temp_${Date.now()}_${idx}_${Math.random().toString(36).substr(2, 4)}`,
    questionNumber: qNum,
    questionText: fullPrompt,
    questionTextHi: promptHi,
    passage: passage ? String(passage) : undefined,
    puzzleInfo: puzzleInfo ? String(puzzleInfo) : undefined,
    questionType: (rawQ.type === 'numerical' || rawQ.questionType === 'numerical') ? 'numerical' : 'single_choice',
    options,
    correctAnswer,
    explanation,
    explanationHi,
    difficulty,
    marks,
    negativeMarks,
    subjectName: rawQ.subject || rawQ.subjectName || defaultSubject,
    topic: rawQ.topic || '',
    isValid: errors.length === 0,
    errors,
    warnings
  };
}

/**
 * Universal JSON Adapter: Takes any parsed JSON object or array and converts it to CanonicalTestPackage
 */
export function normalizeJsonToCanonicalPackage(
  parsedJson: any,
  fileName: string,
  manualContext?: Partial<CanonicalHierarchyContext>,
  availableExams: any[] = []
): CanonicalTestPackage {
  const packageId = `pkg_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
  
  // 1. Detect Metadata & Defaults from manualContext (Step 3 wizard configuration)
  const manualTitle = (manualContext as any)?.title || '';
  const manualDesc = (manualContext as any)?.description || '';
  const manualDuration = (manualContext as any)?.durationMinutes;
  const manualPosMarks = (manualContext as any)?.positiveMarks;
  const manualNegMarks = (manualContext as any)?.negativeMarks;

  let detectedTitle = manualTitle ? String(manualTitle).trim() : '';
  let detectedDesc = manualDesc ? String(manualDesc).trim() : '';
  let detectedDuration = manualDuration ? Number(manualDuration) : 60;
  let detectedPosMarks = manualPosMarks ? Number(manualPosMarks) : 2;
  let detectedNegMarks = manualNegMarks !== undefined ? Math.abs(Number(manualNegMarks)) : 0.50;
  let detectedExamQuery = '';
  let matchedExamId = '';
  let matchedExamName = '';
  let isMetaDetected = false;
  let detectedContentType: any = undefined;
  let detectedSubType: any = undefined;
  let detectedCategoryId = '';
  let detectedCategoryName = '';
  let detectedGroupId = '';
  let detectedGroupName = '';
  let detectedExamId = '';
  let detectedSubjectId = '';
  let detectedSubjectName = '';
  let detectedChapterId = '';
  let detectedChapterName = '';
  let detectedTopicId = '';
  let detectedTopicName = '';

  // 1. Detect Metadata
  if (typeof parsedJson === 'object' && !Array.isArray(parsedJson)) {
    if (parsedJson.test_title || parsedJson.title) {
      detectedTitle = String(parsedJson.test_title || parsedJson.title).trim();
      isMetaDetected = true;
    }
    if (parsedJson.description) {
      detectedDesc = String(parsedJson.description).trim();
    }
    if (parsedJson.total_time_minutes || parsedJson.duration) {
      detectedDuration = Number(parsedJson.total_time_minutes || parsedJson.duration);
      isMetaDetected = true;
    }
    if (parsedJson.marking_scheme?.correct !== undefined) {
      detectedPosMarks = Number(parsedJson.marking_scheme.correct);
      isMetaDetected = true;
    } else if (parsedJson.positiveMarks !== undefined) {
      detectedPosMarks = Number(parsedJson.positiveMarks);
    }
    if (parsedJson.marking_scheme?.incorrect !== undefined) {
      detectedNegMarks = Math.abs(Number(parsedJson.marking_scheme.incorrect));
      isMetaDetected = true;
    } else if (parsedJson.negativeMarks !== undefined) {
      detectedNegMarks = Math.abs(Number(parsedJson.negativeMarks));
    }
    if (parsedJson.exam || parsedJson.examName || parsedJson.examId) {
      detectedExamQuery = String(parsedJson.exam || parsedJson.examName || parsedJson.examId).trim();
      isMetaDetected = true;
    }
    if (parsedJson.contentType || parsedJson.type) {
      const ct = String(parsedJson.contentType || parsedJson.type).toLowerCase();
      if (['test', 'practice', 'notes', 'syllabus', 'pyq', 'live_test', 'questions', 'mock_test'].includes(ct)) {
        detectedContentType = ct;
      }
    }
    if (parsedJson.subType || parsedJson.subtype || parsedJson.test_type || parsedJson.testType) {
      const st = String(parsedJson.subType || parsedJson.subtype || parsedJson.test_type || parsedJson.testType).toLowerCase();
      if (['full_mock', 'practice_test', 'subject_test', 'topic_test', 'chapter_test', 'mini_mock', 'questions', 'drill', 'practice'].includes(st)) {
        detectedSubType = st === 'practice' ? 'practice_test' : st;
      }
    }
    if (parsedJson.categoryId || parsedJson.category_id) {
      detectedCategoryId = String(parsedJson.categoryId || parsedJson.category_id).trim();
    }
    if (parsedJson.category || parsedJson.categoryName || parsedJson.category_name) {
      detectedCategoryName = String(parsedJson.category || parsedJson.categoryName || parsedJson.category_name).trim();
    }
    if (parsedJson.groupId || parsedJson.group_id) {
      detectedGroupId = String(parsedJson.groupId || parsedJson.group_id).trim();
    }
    if (parsedJson.group || parsedJson.groupName || parsedJson.group_name) {
      detectedGroupName = String(parsedJson.group || parsedJson.groupName || parsedJson.group_name).trim();
    }
    if (parsedJson.examId || parsedJson.exam_id) {
      detectedExamId = String(parsedJson.examId || parsedJson.exam_id).trim();
    }
    if (parsedJson.subjectId || parsedJson.subject_id) {
      detectedSubjectId = String(parsedJson.subjectId || parsedJson.subject_id).trim();
    }
    if (parsedJson.subject || parsedJson.subjectName || parsedJson.subject_name || parsedJson.targetSubject) {
      detectedSubjectName = String(parsedJson.subject || parsedJson.subjectName || parsedJson.subject_name || parsedJson.targetSubject).trim();
    }
    if (parsedJson.chapterId || parsedJson.chapter_id) {
      detectedChapterId = String(parsedJson.chapterId || parsedJson.chapter_id).trim();
    }
    if (parsedJson.chapter || parsedJson.chapterName || parsedJson.chapter_name) {
      detectedChapterName = String(parsedJson.chapter || parsedJson.chapterName || parsedJson.chapter_name).trim();
    }
    if (parsedJson.topicId || parsedJson.topic_id) {
      detectedTopicId = String(parsedJson.topicId || parsedJson.topic_id).trim();
    }
    if (parsedJson.topic || parsedJson.topicName || parsedJson.targetTopic) {
      detectedTopicName = String(parsedJson.topic || parsedJson.topicName || parsedJson.targetTopic).trim();
    }
  }

  // Attempt fuzzy exam matching if exams are loaded
  if (detectedExamQuery && availableExams.length > 0) {
    const q = detectedExamQuery.toLowerCase().trim();
    let match = availableExams.find(ex => 
      ex._id === detectedExamQuery ||
      ex.name?.toLowerCase() === q ||
      ex.name?.toLowerCase().includes(q) ||
      q.includes(ex.name?.toLowerCase()) ||
      ex.shortName?.toLowerCase() === q
    );

    if (!match) {
      const stopWords = new Set(['mock', 'test', 'paper', 'exam', 'examination', 'prelims', 'prelim', 'pre', 'mains', 'main', 'cbt', 'cbt-1', 'cbt-2', 'tier', 'tier-1', 'tier-2', 'quiz', 'series', '2024', '2025', '2026', '2027', 'full']);
      const sigWords = q.split(/[\s\-_\/()]+/).filter(w => w.length >= 3 && !stopWords.has(w));
      if (sigWords.length > 0) {
        match = availableExams.find(ex => {
          const exName = (ex.name || '').toLowerCase();
          return sigWords.every(w => exName.includes(w));
        });
      }
    }

    if (match) {
      matchedExamId = match._id;
      matchedExamName = match.name;
    }
  }

  // 2. Extract Sections & Questions
  let rawSections: any[] = [];
  if (typeof parsedJson === 'object' && !Array.isArray(parsedJson) && Array.isArray(parsedJson.sections)) {
    rawSections = parsedJson.sections;
  } else {
    // Array or single questions object -> create single default section
    let rawQs: any[] = [];
    if (Array.isArray(parsedJson)) {
      rawQs = parsedJson;
    } else if (typeof parsedJson === 'object' && Array.isArray(parsedJson.questions)) {
      rawQs = parsedJson.questions;
    } else if (parsedJson.question || parsedJson.questionText) {
      rawQs = [parsedJson];
    }
    rawSections = [{
      section_name: 'General Section',
      questions: rawQs
    }];
  }

  const canonicalSections: CanonicalSection[] = rawSections.map((sec, sIdx) => {
    const secName = sec.section_name || sec.name || `Section ${sIdx + 1}`;
    const secPos = Number(sec.positiveMarks || detectedPosMarks);
    const secNeg = Math.abs(Number(sec.negativeMarks !== undefined ? sec.negativeMarks : detectedNegMarks));
    const rawQs = Array.isArray(sec.questions) ? sec.questions : [];

    const canonicalQuestions = rawQs.map((q: any, qIdx: number) => 
      normalizeSingleQuestion(q, qIdx, secPos, secNeg, secName)
    );

    return {
      id: sec.section_id || sec.id || `sec_${sIdx + 1}`,
      name: secName,
      subjectId: sec.subjectId || undefined,
      timeMinutes: sec.time_minutes ? Number(sec.time_minutes) : undefined,
      positiveMarks: secPos,
      negativeMarks: secNeg,
      questions: canonicalQuestions
    };
  });

  // Calculate stats
  let totalQuestions = 0;
  let validQuestions = 0;
  let invalidQuestions = 0;
  const errors: string[] = [];

  canonicalSections.forEach(s => {
    s.questions.forEach(q => {
      totalQuestions++;
      if (q.isValid) validQuestions++;
      else invalidQuestions++;
    });
  });

  if (totalQuestions === 0) {
    errors.push('No questions detected in JSON file');
  } else if (validQuestions === 0) {
    errors.push('All questions have validation errors');
  }

  const fallbackTitle = fileName.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ').replace(/\b\w/g, l => l.toUpperCase());

  const finalExamId = manualContext?.examId || matchedExamId || (detectedExamId.length === 24 ? detectedExamId : '');
  const finalCategoryId = manualContext?.categoryId || (detectedCategoryId.length === 24 ? detectedCategoryId : '');

  return {
    packageId,
    fileName,
    title: detectedTitle || (manualContext?.examName ? `${manualContext.examName} Mock Test` : fallbackTitle),
    description: detectedDesc || `Comprehensive assessment paper imported from ${fileName}`,
    contentType: (manualContext as any)?.contentType || detectedContentType || 'test',
    subType: (manualContext as any)?.subType || detectedSubType || 'full_mock',
    hierarchy: {
      categoryId: finalCategoryId,
      categoryName: manualContext?.categoryName || detectedCategoryName || '',
      groupId: manualContext?.groupId || (detectedGroupId.length === 24 ? detectedGroupId : ''),
      groupName: manualContext?.groupName || detectedGroupName || '',
      examId: finalExamId,
      examName: manualContext?.examName || matchedExamName || detectedExamQuery || '',
      subjectId: manualContext?.subjectId || (detectedSubjectId.length === 24 ? detectedSubjectId : ''),
      subjectName: manualContext?.subjectName || detectedSubjectName || '',
      chapterId: manualContext?.chapterId || (detectedChapterId.length === 24 ? detectedChapterId : ''),
      chapterName: manualContext?.chapterName || detectedChapterName || '',
      topicId: manualContext?.topicId || (detectedTopicId.length === 24 ? detectedTopicId : ''),
      topicName: manualContext?.topicName || detectedTopicName || ''
    },
    hierarchyContext: {
      categoryId: finalCategoryId,
      categoryName: manualContext?.categoryName || detectedCategoryName || '',
      groupId: manualContext?.groupId || detectedGroupId || '',
      groupName: manualContext?.groupName || detectedGroupName || '',
      examId: finalExamId,
      examName: manualContext?.examName || matchedExamName || detectedExamQuery || '',
      subjectId: manualContext?.subjectId || detectedSubjectId || '',
      subjectName: manualContext?.subjectName || detectedSubjectName || '',
      chapterId: manualContext?.chapterId || detectedChapterId || '',
      chapterName: manualContext?.chapterName || detectedChapterName || '',
      topicId: manualContext?.topicId || detectedTopicId || '',
      topicName: manualContext?.topicName || detectedTopicName || ''
    },
    durationMinutes: detectedDuration,
    totalMarks: totalQuestions * detectedPosMarks,
    positiveMarks: detectedPosMarks,
    negativeMarks: detectedNegMarks,
    difficulty: (manualContext as any)?.difficulty || 'medium',
    testMeta: {
      title: detectedTitle || (manualContext?.examName ? `${manualContext.examName} Mock Test` : fallbackTitle),
      description: detectedDesc || `Comprehensive assessment paper imported from ${fileName}`,
      durationMinutes: detectedDuration,
      totalMarks: totalQuestions * detectedPosMarks,
      positiveMarks: detectedPosMarks,
      negativeMarks: detectedNegMarks,
      difficulty: (manualContext as any)?.difficulty || 'medium',
      isFree: (manualContext as any)?.isFree !== undefined ? (manualContext as any).isFree : true
    },
    sections: canonicalSections,
    status: validQuestions > 0 ? 'READY_FOR_PREVIEW' : 'FAILED',
    validationSummary: {
      totalQuestions,
      validQuestions,
      invalidQuestions,
      duplicateQuestions: 0,
      errors,
      warnings: []
    },
    detectedMeta: {
      rawExamQuery: detectedExamQuery,
      matchedExamId,
      matchedExamName,
      isMetaDetected
    }
  };
}
