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
  questionType: 'single_choice' | 'multiple_choice' | 'numerical' | 'fill_blank' | 'match_the_following' | 'matrix_match' | 'diagram_based' | 'passage' | 'subjective' | 'descriptive' | string;
  image?: string;
  imageUrl?: string;
  diagramUrl?: string;
  columnA?: any[];
  columnB?: any[];
  matchPairs?: any[];
  blankAnswer?: string;
  numericalRange?: { min: number; max: number };
  options: CanonicalOption[];
  correctAnswer: string;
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
  mode?: 'online_cbt' | 'offline_omr' | 'hybrid';
  testMeta?: {
    title: string;
    description: string;
    durationMinutes: number;
    totalMarks: number;
    positiveMarks: number;
    negativeMarks: number;
    difficulty: string;
    isFree?: boolean;
    mode?: 'online_cbt' | 'offline_omr' | 'hybrid';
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
export function normalizeOptions(rawOptions: any, rawQ?: any): CanonicalOption[] {
  let opts: CanonicalOption[] = [];

  // Format 1: Key-Value Object e.g. { "A": "...", "B": "..." } or { "option1": "...", "option2": "..." }
  if (rawOptions && typeof rawOptions === 'object' && !Array.isArray(rawOptions)) {
    opts = Object.entries(rawOptions).map(([key, val], idx) => {
      let cleanKey = String(key).trim().toUpperCase();
      // Map option1 -> A, option2 -> B, 1 -> A, 2 -> B
      const numMatch = cleanKey.match(/(?:OPTION|OPT)?\s*([1-6])$/i);
      if (numMatch) {
        const letter = ['A', 'B', 'C', 'D', 'E', 'F'][parseInt(numMatch[1]) - 1];
        if (letter) cleanKey = letter;
      }
      const valObj = val as any;
      return {
        id: cleanKey,
        text: String(typeof val === 'object' && val !== null ? (valObj.text || valObj.value || '') : (val || '')).trim(),
        textHi: String(typeof val === 'object' && val !== null ? (valObj.textHi || valObj.text_hi || valObj.hindi || '') : '').trim(),
        image: typeof val === 'object' && val !== null ? (valObj.image || valObj.imageUrl || '') : ''
      };
    }).sort((a, b) => a.id.localeCompare(b.id));
  } else if (Array.isArray(rawOptions) && rawOptions.length > 0) {
    // Format 2 & 3: Array of objects or Array of strings
    opts = rawOptions.map((opt: any, oIdx: number) => {
      const fallbackLetter = ['A', 'B', 'C', 'D', 'E', 'F'][oIdx] || 'A';
      if (typeof opt === 'object' && opt !== null) {
        let optId = String(opt.id || opt.option || opt.key || fallbackLetter).toUpperCase().trim();
        const numMatch = optId.match(/(?:OPTION|OPT)?\s*([1-6])$/i);
        if (numMatch && !['A', 'B', 'C', 'D', 'E', 'F'].includes(optId)) {
          const letter = ['A', 'B', 'C', 'D', 'E', 'F'][parseInt(numMatch[1]) - 1];
          if (letter) optId = letter;
        }
        return {
          id: optId,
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

  // Format 4: Flat question options (e.g. option_a, option1, A, optA on rawQ directly)
  if (opts.length < 2 && rawQ && typeof rawQ === 'object') {
    const letters = ['A', 'B', 'C', 'D', 'E', 'F'];
    const flatOpts: CanonicalOption[] = [];

    letters.forEach((L, idx) => {
      const num = idx + 1;
      const lower = L.toLowerCase();
      const val = rawQ[`option_${lower}`] ?? rawQ[`option${lower}`] ?? rawQ[`option_${L}`] ?? rawQ[`option${L}`] ??
                  rawQ[`option_${num}`] ?? rawQ[`option${num}`] ?? rawQ[`opt_${lower}`] ?? rawQ[`opt${lower}`] ??
                  rawQ[`opt_${num}`] ?? rawQ[`opt${num}`] ?? rawQ[`opt${L}`] ?? rawQ[L] ?? rawQ[lower];

      const valHi = rawQ[`option_${lower}_hi`] ?? rawQ[`option${lower}_hi`] ?? rawQ[`option_${L}_hi`] ?? rawQ[`option${L}_hi`] ??
                    rawQ[`option_${num}_hi`] ?? rawQ[`option${num}_hi`] ?? rawQ[`hindi_${lower}`] ?? rawQ[`hindi_${num}`];

      if (val !== undefined && val !== null && String(val).trim()) {
        flatOpts.push({
          id: L,
          text: String(val).trim(),
          textHi: valHi ? String(valHi).trim() : ''
        });
      }
    });

    if (flatOpts.length >= 2) {
      opts = flatOpts;
    }
  }

  return opts;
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

  const options = normalizeOptions(rawQ.options || rawQ.choices || rawQ.answers, rawQ);

  // ── UNIVERSAL RESILIENT ANSWER RESOLUTION ──
  const rawAns = rawQ.correct_option ?? rawQ.correctOption ?? rawQ.correct_answer ?? rawQ.correctAnswer ?? 
                 rawQ.answer ?? rawQ.ans ?? rawQ.correct ?? rawQ.key ?? rawQ.answerKey ?? rawQ.ansKey ?? 
                 rawQ.right_option ?? rawQ.right_answer ?? rawQ.rightAns ?? rawQ.solution_key ?? rawQ.correctOpt ?? '';
  const trimmedAns = String(rawAns).trim();
  let correctAnswer = trimmedAns;
  const cleanId = trimmedAns.replace(/^[\s(\[{<"']+|[\s)\]}>"':.]+$/g, '').trim().toUpperCase();

  // Priority 1: Direct match to an Option ID (e.g. "A", "B", "C", "D")
  if (options.some(o => o.id.toUpperCase() === cleanId)) {
    correctAnswer = cleanId;
  } else if (options.length > 0) {
    // Priority 2: Pure Numeric 1, 2, 3, 4 or 0, 1, 2, 3
    if (/^[1-6]$/.test(cleanId)) {
      const optIdx = parseInt(cleanId) - 1;
      if (optIdx >= 0 && optIdx < options.length) {
        correctAnswer = options[optIdx].id;
      }
    } else if (cleanId === '0' && options.length > 0) {
      correctAnswer = options[0].id;
    } 
    // Priority 3: Roman numerals (I, II, III, IV)
    else if (['I', 'II', 'III', 'IV', 'V'].includes(cleanId)) {
      const rIdx = ['I', 'II', 'III', 'IV', 'V'].indexOf(cleanId);
      if (rIdx >= 0 && rIdx < options.length) {
        correctAnswer = options[rIdx].id;
      }
    }
    // Priority 4: Hindi alphabets (क, ख, ग, घ or अ, ब, स, द)
    else if (['क', 'अ'].includes(trimmedAns) && options[0]) correctAnswer = options[0].id;
    else if (['ख', 'ब'].includes(trimmedAns) && options[1]) correctAnswer = options[1].id;
    else if (['ग', 'स'].includes(trimmedAns) && options[2]) correctAnswer = options[2].id;
    else if (['घ', 'द'].includes(trimmedAns) && options[3]) correctAnswer = options[3].id;
    else {
      // Priority 5: Exact match to an Option's text
      const cleanAnsLower = trimmedAns.toLowerCase();
      const exactTextMatch = options.find(o => o.text.trim().toLowerCase() === cleanAnsLower);
      if (exactTextMatch) {
        correctAnswer = exactTextMatch.id;
      } else {
        // Priority 6: Explicit "Option X" prefix (e.g. "Option A", "Option 2")
        const optPrefixMatch = trimmedAns.match(/^(?:Option|Opt)\s*[:.-]?\s*([A-Fa-f1-6])$/i);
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
  }

  const explanation = String(rawQ.explanation || rawQ.solution || rawQ.soln || rawQ.exp || 'Detailed step-by-step verified explanation.').trim();
  const explanationHi = String(rawQ.explanationHi || rawQ.explanation_hi || rawQ.solution_hi || rawQ.soln_hi || rawQ.exp_hi || '').trim();

  const rawDiff = String(rawQ.difficulty || rawQ.level || 'medium').toLowerCase();
  const difficulty: 'easy' | 'medium' | 'hard' = ['easy', 'medium', 'hard'].includes(rawDiff) 
    ? (rawDiff as any) 
    : 'medium';

  const marks = Number(rawQ.marks !== undefined ? rawQ.marks : (rawQ.positiveMarks !== undefined ? rawQ.positiveMarks : defaultPosMarks));
  const negativeMarks = (defaultNegMarks === 0) ? 0 : Math.abs(Number(rawQ.negativeMarks !== undefined ? rawQ.negativeMarks : defaultNegMarks));

  // Extract Diagram / Figure image
  let diagramUrl = String(rawQ.imageUrl || rawQ.diagramUrl || rawQ.figureUrl || rawQ.image || rawQ.figure || '').trim();
  if (!diagramUrl) {
    const mdImg = fullPrompt.match(/!\[.*?\]\((https?:\/\/[^\s\)]+|\/[^\s\)]+)\)/i);
    if (mdImg) diagramUrl = mdImg[1];
  }

  // Auto-detect and normalize question type
  let detectedType = String(rawQ.type || rawQ.questionType || '').toLowerCase().trim();
  if (['mcq', 'single', 'scq', 'single_choice_question', 'objective'].includes(detectedType)) {
    detectedType = 'single_choice';
  } else if (['msq', 'multi', 'multiple', 'multi_choice'].includes(detectedType)) {
    detectedType = 'multiple_choice';
  } else if (['paragraph', 'comprehension', 'case_study', 'reading_comprehension'].includes(detectedType)) {
    detectedType = 'passage';
  } else if (['integer', 'nat'].includes(detectedType)) {
    detectedType = 'numerical';
  } else if (['diagram', 'image', 'figure', 'image_based'].includes(detectedType)) {
    detectedType = 'diagram_based';
  } else if (['blank', 'fill_in_the_blank'].includes(detectedType)) {
    detectedType = 'fill_blank';
  } else if (['matrix', 'matching'].includes(detectedType)) {
    detectedType = 'match_the_following';
  } else if (['theory', 'written', 'essay'].includes(detectedType)) {
    detectedType = 'subjective';
  }

  if (!detectedType) {
    if (passage || /reading\s+comprehension|passage/i.test(fullPrompt)) {
      detectedType = 'passage';
    } else if (rawQ.columnA || rawQ.columnB || rawQ.matchPairs || /(?:match\s+the\s+following|list[\s\-]*i\b.*list[\s\-]*ii\b)/i.test(fullPrompt)) {
      detectedType = 'match_the_following';
    } else if (rawQ.numericalRange || rawQ.tolerance !== undefined || (options.length === 0 && /^[+-]?\d+(?:\.\d+)?$/.test(String(rawAns || '')))) {
      detectedType = 'numerical';
    } else if (options.length === 0 && (rawQ.blankAnswer || rawAns)) {
      detectedType = 'fill_blank';
    } else if (diagramUrl && options.length >= 2) {
      detectedType = 'diagram_based';
    } else {
      detectedType = 'single_choice';
    }
  }

  // Validation
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!fullPrompt) errors.push('Missing question prompt text');

  if (detectedType === 'numerical' || detectedType === 'fill_blank') {
    if (!correctAnswer && !rawQ.blankAnswer) {
      errors.push('Missing numerical / blank answer');
    }
  } else if (detectedType === 'match_the_following') {
    if (!rawQ.columnA && options.length < 2) {
      errors.push('Match the following requires Column A/B or option choices');
    }
  } else if (detectedType === 'subjective' || detectedType === 'descriptive') {
    // Subjective questions don't require multiple choice options
  } else if (detectedType === 'passage') {
    if (options.length >= 2 && !correctAnswer) {
      errors.push('Missing correct answer key for comprehension question');
    }
  } else if (options.length < 2) {
    errors.push(`Must have at least 2 options for MCQs (found ${options.length})`);
  } else if (!correctAnswer) {
    errors.push('Missing correct answer key');
  } else if (options.length >= 2 && !options.some(o => o.id === correctAnswer)) {
    // If answer doesn't match option id directly, test text matching
    const textMatch = options.find(o => o.text.trim().toLowerCase() === trimmedAns.toLowerCase());
    if (textMatch) {
      correctAnswer = textMatch.id;
    } else {
      errors.push(`Invalid answer '${rawAns}': Does not match any option (A-${options[options.length - 1].id})`);
    }
  }

  return {
    clientTempId: `q_temp_${Date.now()}_${idx}_${Math.random().toString(36).substr(2, 4)}`,
    questionNumber: qNum,
    questionText: fullPrompt,
    questionTextHi: promptHi,
    passage: passage ? String(passage) : undefined,
    puzzleInfo: puzzleInfo ? String(puzzleInfo) : undefined,
    questionType: detectedType as any,
    image: diagramUrl || undefined,
    imageUrl: diagramUrl || undefined,
    diagramUrl: diagramUrl || undefined,
    options,
    columnA: rawQ.columnA || undefined,
    columnB: rawQ.columnB || undefined,
    matchPairs: rawQ.matchPairs || undefined,
    blankAnswer: rawQ.blankAnswer || (detectedType === 'numerical' || detectedType === 'fill_blank' ? correctAnswer : undefined),
    numericalRange: rawQ.numericalRange || undefined,
    correctAnswer,
    explanation,
    explanationHi,
    difficulty,
    marks,
    negativeMarks,
    subjectName: rawQ.subject || rawQ.subjectName || defaultSubject,
    topic: rawQ.topic || rawQ.chapter || rawQ.chapterName || '',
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
  const manualTotalMarks = (manualContext as any)?.totalMarks;

  let detectedTitle = manualTitle ? String(manualTitle).trim() : '';
  let detectedDesc = manualDesc ? String(manualDesc).trim() : '';
  let detectedDuration = (manualDuration !== undefined && manualDuration !== null && !isNaN(Number(manualDuration)) && Number(manualDuration) > 0) ? Number(manualDuration) : 60;
  let detectedPosMarks = (manualPosMarks !== undefined && manualPosMarks !== null && !isNaN(Number(manualPosMarks))) ? Number(manualPosMarks) : 2;
  let detectedNegMarks = (manualNegMarks !== undefined && manualNegMarks !== null && !isNaN(Number(manualNegMarks))) ? Math.abs(Number(manualNegMarks)) : 0.50;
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

  // 1. Detect Metadata (Only fallback to parsedJson if manualContext was not explicitly configured)
  if (typeof parsedJson === 'object' && !Array.isArray(parsedJson)) {
    if (!detectedTitle) {
      if (parsedJson.test_title || parsedJson.title) {
        detectedTitle = String(parsedJson.test_title || parsedJson.title).trim();
        isMetaDetected = true;
      } else if (parsedJson.exam && parsedJson.subject) {
        const pNum = parsedJson.paperNumber ? ` - Mock Paper ${parsedJson.paperNumber}` : '';
        detectedTitle = `${parsedJson.exam} - ${parsedJson.subject}${pNum}`;
        isMetaDetected = true;
      }
    }
    if (!detectedDesc && parsedJson.description) {
      detectedDesc = String(parsedJson.description).trim();
    }
    // Only override duration if user did not configure manualDuration
    if (manualDuration === undefined || manualDuration === null || isNaN(Number(manualDuration))) {
      if (parsedJson.durationMinutes || parsedJson.total_time_minutes || parsedJson.duration) {
        detectedDuration = Number(parsedJson.durationMinutes || parsedJson.total_time_minutes || parsedJson.duration);
        isMetaDetected = true;
      }
    }
    // Only override positive marks if user did not configure manualPosMarks
    if (manualPosMarks === undefined || manualPosMarks === null || isNaN(Number(manualPosMarks))) {
      if (parsedJson.marksPerQuestion !== undefined) {
        detectedPosMarks = Number(parsedJson.marksPerQuestion);
        isMetaDetected = true;
      } else if (parsedJson.marking_scheme?.correct !== undefined) {
        detectedPosMarks = Number(parsedJson.marking_scheme.correct);
        isMetaDetected = true;
      } else if (parsedJson.positiveMarks !== undefined) {
        detectedPosMarks = Number(parsedJson.positiveMarks);
      }
    }
    // Only override negative marks if user did not configure manualNegMarks
    if (manualNegMarks === undefined || manualNegMarks === null || isNaN(Number(manualNegMarks))) {
      if (parsedJson.negativeMarks !== undefined) {
        detectedNegMarks = Math.abs(Number(parsedJson.negativeMarks));
        isMetaDetected = true;
      } else if (parsedJson.marking_scheme?.incorrect !== undefined) {
        detectedNegMarks = Math.abs(Number(parsedJson.marking_scheme.incorrect));
        isMetaDetected = true;
      }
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
    } else if (typeof parsedJson === 'object' && parsedJson !== null) {
      if (Array.isArray(parsedJson.questions)) rawQs = parsedJson.questions;
      else if (Array.isArray(parsedJson.data)) rawQs = parsedJson.data;
      else if (Array.isArray(parsedJson.items)) rawQs = parsedJson.items;
      else if (Array.isArray(parsedJson.mcqs)) rawQs = parsedJson.mcqs;
      else if (Array.isArray(parsedJson.questionBank)) rawQs = parsedJson.questionBank;
      else if (Array.isArray(parsedJson.questionsList)) rawQs = parsedJson.questionsList;
      else if (parsedJson.test && Array.isArray(parsedJson.test.questions)) rawQs = parsedJson.test.questions;
      else if (parsedJson.paper && Array.isArray(parsedJson.paper.questions)) rawQs = parsedJson.paper.questions;
      else if (parsedJson.question || parsedJson.questionText || parsedJson.prompt) rawQs = [parsedJson];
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

  // Calculate stats & detect duplicate questions
  let totalQuestions = 0;
  let validQuestions = 0;
  let invalidQuestions = 0;
  let duplicateQuestions = 0;
  const errors: string[] = [];
  const warnings: string[] = [];
  const seenPrompts = new Map<string, number>();

  canonicalSections.forEach(s => {
    s.questions.forEach(q => {
      totalQuestions++;
      if (q.isValid) validQuestions++;
      else invalidQuestions++;

      // Check duplicates
      const promptNorm = (q.questionText || '')
        .toLowerCase()
        .replace(/[^a-z0-9\u0900-\u097F]/g, '')
        .trim();

      if (promptNorm.length > 15) {
        if (seenPrompts.has(promptNorm)) {
          q.duplicateStatus = 'EXACT_DUPLICATE';
          duplicateQuestions++;
          warnings.push(`Duplicate Q#${q.questionNumber}: Exact same question appears earlier at Q#${seenPrompts.get(promptNorm)}.`);
        } else {
          seenPrompts.set(promptNorm, q.questionNumber ?? 0);
          q.duplicateStatus = 'UNIQUE';
        }
      } else {
        q.duplicateStatus = 'UNIQUE';
      }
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
    totalMarks: (manualTotalMarks !== undefined && manualTotalMarks !== null && Number(manualTotalMarks) > 0) ? Number(manualTotalMarks) : (totalQuestions * detectedPosMarks),
    positiveMarks: detectedPosMarks,
    negativeMarks: detectedNegMarks,
    difficulty: (manualContext as any)?.difficulty || 'medium',
    testMeta: {
      title: detectedTitle || (manualContext?.examName ? `${manualContext.examName} Mock Test` : fallbackTitle),
      description: detectedDesc || `Comprehensive assessment paper imported from ${fileName}`,
      durationMinutes: detectedDuration,
      totalMarks: (manualTotalMarks !== undefined && manualTotalMarks !== null && Number(manualTotalMarks) > 0) ? Number(manualTotalMarks) : (totalQuestions * detectedPosMarks),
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
      duplicateQuestions,
      errors,
      warnings
    },
    detectedMeta: {
      rawExamQuery: detectedExamQuery,
      matchedExamId,
      matchedExamName,
      isMetaDetected
    }
  };
}

/**
 * ── PARSE CSV SPREADSHEETS INTO CANONICAL TEST PACKAGE ──
 */
export function normalizeCsvToCanonicalPackage(
  csvText: string,
  fileName: string,
  manualContext?: any,
  allExamsList: any[] = []
): CanonicalTestPackage {
  const lines = csvText.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);
  if (lines.length < 2) {
    throw new Error('CSV file must contain a header row and at least one data row.');
  }

  // Parse header columns
  const headerCols = lines[0].split(',').map(c => c.trim().toLowerCase().replace(/^["']|["']$/g, ''));
  const qIdx = headerCols.findIndex(c => c.includes('question') || c.includes('prompt') || c === 'q');
  const optAIdx = headerCols.findIndex(c => c === 'a' || c.includes('opt a') || c.includes('option a') || c.includes('option_a'));
  const optBIdx = headerCols.findIndex(c => c === 'b' || c.includes('opt b') || c.includes('option b') || c.includes('option_b'));
  const optCIdx = headerCols.findIndex(c => c === 'c' || c.includes('opt c') || c.includes('option c') || c.includes('option_c'));
  const optDIdx = headerCols.findIndex(c => c === 'd' || c.includes('opt d') || c.includes('option d') || c.includes('option_d'));
  const optEIdx = headerCols.findIndex(c => c === 'e' || c.includes('opt e') || c.includes('option e') || c.includes('option_e'));
  const ansIdx = headerCols.findIndex(c => c.includes('answer') || c.includes('correct') || c === 'ans');
  const expIdx = headerCols.findIndex(c => c.includes('explain') || c.includes('solution') || c === 'exp');
  const subIdx = headerCols.findIndex(c => c.includes('subject') || c.includes('section'));
  const topicIdx = headerCols.findIndex(c => c.includes('topic') || c.includes('chapter'));

  const parsedQuestions: CanonicalQuestion[] = [];
  const defaultPos = (manualContext?.positiveMarks !== undefined && manualContext?.positiveMarks !== null) ? Number(manualContext.positiveMarks) : 2;
  const defaultNeg = (manualContext?.negativeMarks !== undefined && manualContext?.negativeMarks !== null) ? Math.abs(Number(manualContext.negativeMarks)) : 0.50;

  for (let i = 1; i < lines.length; i++) {
    // Regex to split on commas not inside quotes
    const cols = lines[i].match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g) || lines[i].split(',');
    const cleanCols = cols.map(c => c.trim().replace(/^["']|["']$/g, ''));

    const questionText = cleanCols[qIdx >= 0 ? qIdx : 0] || `Question ${i}`;
    const optA = cleanCols[optAIdx >= 0 ? optAIdx : 1] || 'Option A';
    const optB = cleanCols[optBIdx >= 0 ? optBIdx : 2] || 'Option B';
    const optC = cleanCols[optCIdx >= 0 ? optCIdx : 3] || 'Option C';
    const optD = cleanCols[optDIdx >= 0 ? optDIdx : 4] || 'Option D';
    const optE = optEIdx >= 0 ? cleanCols[optEIdx] : '';

    const options: CanonicalOption[] = [
      { id: 'A', text: optA },
      { id: 'B', text: optB },
      { id: 'C', text: optC },
      { id: 'D', text: optD },
    ];
    if (optE) options.push({ id: 'E', text: optE });

    const rawAns = (ansIdx >= 0 ? cleanCols[ansIdx] : cleanCols[5] || 'A').toUpperCase().trim();
    const cleanAns = ['A', 'B', 'C', 'D', 'E'].includes(rawAns) ? rawAns : 'A';
    const explanation = expIdx >= 0 ? cleanCols[expIdx] : (cleanCols[6] || 'Official verified solution logic.');
    const subjectName = (subIdx >= 0 ? cleanCols[subIdx] : manualContext?.subjectName) || 'General Section';
    const topic = topicIdx >= 0 ? cleanCols[topicIdx] : (manualContext?.topicName || '');

    parsedQuestions.push({
      clientTempId: `csv_q_${i}_${Date.now()}`,
      questionNumber: i,
      questionText,
      questionType: 'single_choice',
      options,
      correctAnswer: cleanAns,
      explanation,
      difficulty: manualContext?.difficulty || 'medium',
      marks: defaultPos,
      negativeMarks: defaultNeg,
      subjectName,
      topic,
      isValid: Boolean(questionText.trim() && options.length >= 2),
      errors: [],
      warnings: []
    });
  }

  const cleanTitle = manualContext?.title || fileName.replace(/\.[^/.]+$/, "").replace(/_/g, ' ');

  return {
    packageId: `pkg_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
    fileName,
    title: cleanTitle,
    description: manualContext?.description || `Imported CSV Test Paper from ${fileName}`,
    contentType: manualContext?.contentType || 'mock_test',
    subType: manualContext?.subType || 'full_mock',
    hierarchy: {
      categoryId: manualContext?.categoryId || '',
      categoryName: manualContext?.categoryName || '',
      groupId: manualContext?.groupId || '',
      groupName: manualContext?.groupName || '',
      examId: manualContext?.examId || '',
      examName: manualContext?.examName || '',
      subjectId: manualContext?.subjectId || '',
      subjectName: manualContext?.subjectName || '',
      chapterId: manualContext?.chapterId || '',
      chapterName: manualContext?.chapterName || '',
      topicId: manualContext?.topicId || '',
      topicName: manualContext?.topicName || ''
    },
    hierarchyContext: manualContext || {},
    durationMinutes: Number(manualContext?.durationMinutes) || 60,
    totalMarks: parsedQuestions.length * defaultPos,
    positiveMarks: defaultPos,
    negativeMarks: defaultNeg,
    difficulty: manualContext?.difficulty || 'medium',
    testMeta: {
      title: cleanTitle,
      description: manualContext?.description || `Imported assessment with ${parsedQuestions.length} questions`,
      durationMinutes: Number(manualContext?.durationMinutes) || 60,
      totalMarks: parsedQuestions.length * defaultPos,
      positiveMarks: defaultPos,
      negativeMarks: defaultNeg,
      difficulty: manualContext?.difficulty || 'medium',
      isFree: manualContext?.isFree !== undefined ? manualContext.isFree : true
    },
    sections: [
      {
        id: 'sec_csv_main',
        name: manualContext?.subjectName || 'General Section',
        positiveMarks: defaultPos,
        negativeMarks: defaultNeg,
        questions: parsedQuestions
      }
    ],
    status: parsedQuestions.length > 0 ? 'READY_FOR_PREVIEW' : 'FAILED',
    validationSummary: {
      totalQuestions: parsedQuestions.length,
      validQuestions: parsedQuestions.filter(q => q.isValid).length,
      invalidQuestions: parsedQuestions.filter(q => !q.isValid).length,
      duplicateQuestions: 0,
      errors: [],
      warnings: []
    }
  };
}

/**
 * ── PARSE RAW EXAM PAPERS / TEXT / WORD / MARKDOWN INTO CANONICAL PACKAGE ──
 */
export function normalizeRawPaperToCanonicalPackage(
  rawText: string,
  fileName: string,
  manualContext?: any,
  allExamsList: any[] = []
): CanonicalTestPackage {
  const trimmed = rawText.trim();
  const defaultPos = (manualContext?.positiveMarks !== undefined && manualContext?.positiveMarks !== null) ? Number(manualContext.positiveMarks) : 2;
  const defaultNeg = (manualContext?.negativeMarks !== undefined && manualContext?.negativeMarks !== null) ? Math.abs(Number(manualContext.negativeMarks)) : 0.50;

  // Split raw text by question number boundaries (e.g. "1.", "Q1.", "Question 1:", "1)")
  const rawBlocks = trimmed.split(/(?:^|\n)(?:Q\.?\s*|\bQuestion\s*|(?=\d+[\.\)\:]\s+))(\d+)[\.\)\:]\s+/i);
  const parsedQuestions: CanonicalQuestion[] = [];

  const parseBlock = (block: string, qNum: number): CanonicalQuestion | null => {
    if (!block.trim()) return null;
    const lines = block.split('\n').map(l => l.trim()).filter(Boolean);
    if (lines.length === 0) return null;

    let questionText = lines[0];
    const options: CanonicalOption[] = [];
    let correctAnswer = 'A';
    let explanation = 'Official verified solution logic.';

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i];
      const optMatch = line.match(/^[\(\[]?([A-Ea-e1-5])[\)\.\:]\s*(.+)/);
      const ansMatch = line.match(/^(?:Answer|Ans|Correct)\s*[\:\-]?\s*([A-Ea-e1-5])/i);
      const expMatch = line.match(/^(?:Explanation|Solution|Exp)\s*[\:\-]?\s*(.+)/i);

      if (ansMatch) {
        correctAnswer = ansMatch[1].toUpperCase();
      } else if (expMatch) {
        explanation = expMatch[1];
      } else if (optMatch) {
        const id = optMatch[1].toUpperCase();
        const text = optMatch[2].trim();
        options.push({ id, text });
      } else if (options.length === 0) {
        questionText += ` ${line}`;
      } else {
        explanation += ` ${line}`;
      }
    }

    if (options.length < 2) {
      options.push({ id: 'A', text: 'Option A' }, { id: 'B', text: 'Option B' }, { id: 'C', text: 'Option C' }, { id: 'D', text: 'Option D' });
    }

    return {
      clientTempId: `raw_q_${qNum}_${Date.now()}`,
      questionNumber: qNum,
      questionText: questionText.trim(),
      questionType: 'single_choice',
      options,
      correctAnswer: ['A', 'B', 'C', 'D', 'E'].includes(correctAnswer) ? correctAnswer : 'A',
      explanation: explanation.trim(),
      difficulty: manualContext?.difficulty || 'medium',
      marks: defaultPos,
      negativeMarks: defaultNeg,
      subjectName: manualContext?.subjectName || 'General Section',
      topic: manualContext?.topicName || '',
      isValid: Boolean(questionText.trim() && options.length >= 2),
      errors: [],
      warnings: []
    };
  };

  if (rawBlocks.length <= 1) {
    const paragraphs = trimmed.split(/\n\s*\n/);
    paragraphs.forEach((p, idx) => {
      const q = parseBlock(p, idx + 1);
      if (q) parsedQuestions.push(q);
    });
  } else {
    for (let i = 1; i < rawBlocks.length; i += 2) {
      const qNum = parseInt(rawBlocks[i], 10) || ((i + 1) / 2);
      const content = rawBlocks[i + 1] || '';
      const q = parseBlock(content, qNum);
      if (q) parsedQuestions.push(q);
    }
  }

  const cleanTitle = manualContext?.title || fileName.replace(/\.[^/.]+$/, "").replace(/_/g, ' ');

  return {
    packageId: `pkg_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
    fileName,
    title: cleanTitle,
    description: manualContext?.description || `Imported Exam Paper from ${fileName}`,
    contentType: manualContext?.contentType || 'mock_test',
    subType: manualContext?.subType || 'full_mock',
    hierarchy: {
      categoryId: manualContext?.categoryId || '',
      categoryName: manualContext?.categoryName || '',
      groupId: manualContext?.groupId || '',
      groupName: manualContext?.groupName || '',
      examId: manualContext?.examId || '',
      examName: manualContext?.examName || '',
      subjectId: manualContext?.subjectId || '',
      subjectName: manualContext?.subjectName || '',
      chapterId: manualContext?.chapterId || '',
      chapterName: manualContext?.chapterName || '',
      topicId: manualContext?.topicId || '',
      topicName: manualContext?.topicName || ''
    },
    hierarchyContext: manualContext || {},
    durationMinutes: Number(manualContext?.durationMinutes) || 60,
    totalMarks: parsedQuestions.length * defaultPos,
    positiveMarks: defaultPos,
    negativeMarks: defaultNeg,
    difficulty: manualContext?.difficulty || 'medium',
    testMeta: {
      title: cleanTitle,
      description: manualContext?.description || `Imported assessment with ${parsedQuestions.length} questions`,
      durationMinutes: Number(manualContext?.durationMinutes) || 60,
      totalMarks: parsedQuestions.length * defaultPos,
      positiveMarks: defaultPos,
      negativeMarks: defaultNeg,
      difficulty: manualContext?.difficulty || 'medium',
      isFree: manualContext?.isFree !== undefined ? manualContext.isFree : true
    },
    sections: [
      {
        id: 'sec_raw_main',
        name: manualContext?.subjectName || 'General Section',
        positiveMarks: defaultPos,
        negativeMarks: defaultNeg,
        questions: parsedQuestions
      }
    ],
    status: parsedQuestions.length > 0 ? 'READY_FOR_PREVIEW' : 'FAILED',
    validationSummary: {
      totalQuestions: parsedQuestions.length,
      validQuestions: parsedQuestions.filter(q => q.isValid).length,
      invalidQuestions: parsedQuestions.filter(q => !q.isValid).length,
      duplicateQuestions: 0,
      errors: [],
      warnings: []
    }
  };
}

/**
 * ── UNIVERSAL SMART AUTO-DETECTOR (JSON, CSV, RAW TEXT, WORD) ──
 */
export function detectAndNormalizeAnyContent(
  rawContent: string,
  fileName: string,
  manualContext?: any,
  allExamsList: any[] = []
): CanonicalTestPackage {
  const trimmed = rawContent.trim();
  const lowerFile = fileName.toLowerCase();

  // 1. JSON Auto-Detection
  if (lowerFile.endsWith('.json') || (trimmed.startsWith('{') && trimmed.endsWith('}')) || (trimmed.startsWith('[') && trimmed.endsWith(']'))) {
    try {
      const parsed = JSON.parse(trimmed);
      return normalizeJsonToCanonicalPackage(parsed, fileName, manualContext, allExamsList);
    } catch {
      // Fall through to text/csv if JSON parse fails
    }
  }

  // 2. CSV Auto-Detection
  if (lowerFile.endsWith('.csv') || (trimmed.includes(',') && /question|option|marks/i.test(trimmed.split('\n')[0]))) {
    try {
      return normalizeCsvToCanonicalPackage(trimmed, fileName, manualContext, allExamsList);
    } catch {
      // Fall through to raw text parser
    }
  }

  // 3. Raw Exam Paper (Word / Text / Questions)
  return normalizeRawPaperToCanonicalPackage(trimmed, fileName, manualContext, allExamsList);
}

