export interface ParsedQuestion {
  questionNumber?: number;
  questionText: string;
  questionTextHi?: string;
  questionType?: string;
  image?: string;
  imageUrl?: string;
  diagramUrl?: string;
  options: Array<{ id: string; text: string; textHi?: string; image?: string; imageUrl?: string }>;
  columnA?: Array<{ id: string; text: string }>;
  columnB?: Array<{ id: string; text: string }>;
  matchPairs?: Array<{ left: string; right: string }>;
  blankAnswer?: string;
  numericalRange?: { min: number; max: number };
  correctAnswer: string;
  explanation: string;
  explanationHi?: string;
  subjectName?: string;
  difficulty: 'easy' | 'medium' | 'hard';
  isValid: boolean;
  error?: string;
}

/**
 * Parses questions from either JSON format (Array, Object with questions, or Section questions)
 * or Raw Exam Paper formatted in Word / Markdown / Text (Options A through E).
 */
export function parseRawExamPaper(rawText: string, defaultSubject: string = 'General'): ParsedQuestion[] {
  if (!rawText || !rawText.trim()) return [];

  const trimmed = rawText.trim();

  // ── 1. FAST-PATH: INTELLECTUAL JSON PARSER ──
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const parsedData = JSON.parse(trimmed);
      const jsonQuestions = parseJsonQuestions(parsedData, defaultSubject);
      if (jsonQuestions && jsonQuestions.length > 0) {
        return jsonQuestions;
      }
    } catch {
      // Fall through to text/regex parser if JSON parsing fails
    }
  }

  // ── 2. WORD / MARKDOWN / TEXT REGEX TOKENIZER ──
  const parsedQuestions: ParsedQuestion[] = [];
  
  // Split raw text by question number boundaries (e.g., "1.", "Q1.", "Question 1:", "1)")
  const rawBlocks = trimmed.split(/(?:^|\n)(?:Q\.?\s*|\bQuestion\s*|(?=\d+[\.\)\:]\s+))(\d+)[\.\)\:]\s+/i);

  if (rawBlocks.length <= 1) {
    // Fallback: split by double newlines if no question numbering is found
    const paragraphs = trimmed.split(/\n\s*\n/);
    paragraphs.forEach((p, idx) => {
      const q = parseSingleTextBlock(p, idx + 1, defaultSubject);
      if (q) parsedQuestions.push(q);
    });
    return parsedQuestions;
  }

  for (let i = 1; i < rawBlocks.length; i += 2) {
    const qNum = parseInt(rawBlocks[i], 10);
    const blockContent = rawBlocks[i + 1] || '';
    const q = parseSingleTextBlock(blockContent, qNum, defaultSubject);
    if (q) parsedQuestions.push(q);
  }

  return parsedQuestions;
}

/**
 * Helper to parse any JSON structure containing questions (Array, Object, or Section array)
 */
export function parseJsonQuestions(data: any, defaultSubject: string = 'General'): ParsedQuestion[] {
  if (!data) return [];

  let qArray: any[] = [];

  if (Array.isArray(data)) {
    qArray = data;
  } else if (typeof data === 'object') {
    if (Array.isArray(data.questions)) {
      qArray = data.questions;
    } else if (Array.isArray(data.items)) {
      qArray = data.items;
    } else if (Array.isArray(data.data)) {
      qArray = data.data;
    } else if (Array.isArray(data.mcqs)) {
      qArray = data.mcqs;
    } else if (Array.isArray(data.questionBank)) {
      qArray = data.questionBank;
    } else if (Array.isArray(data.sections)) {
      qArray = data.sections.flatMap((s: any) => s.questions || []);
    } else if (data.paper && Array.isArray(data.paper.questions)) {
      qArray = data.paper.questions;
    } else if (data.test && Array.isArray(data.test.questions)) {
      qArray = data.test.questions;
    } else if (data.question || data.questionText || data.question_text || data.prompt) {
      qArray = [data];
    }
  }

  if (!Array.isArray(qArray) || qArray.length === 0) return [];

  return qArray.map((q: any, idx: number) => {
    const qNum = Number(q.question_number || q.questionNumber || q.qNum || idx + 1);
    const rawPrompt = String(q.question || q.questionText || q.question_text || q.prompt || q.title || '').trim();

    // Attach reading comprehension passage or puzzle info if provided
    let fullQuestionText = rawPrompt;
    if (q.passage && !fullQuestionText.includes(String(q.passage).substring(0, 30))) {
      fullQuestionText = `[Reading Comprehension / Passage]\n${String(q.passage).trim()}\n\n${fullQuestionText}`;
    } else if (q.puzzle_info && !fullQuestionText.includes(String(q.puzzle_info).substring(0, 30))) {
      fullQuestionText = `[Information / Puzzle]\n${String(q.puzzle_info).trim()}\n\n${fullQuestionText}`;
    }

    // Extract Diagram / Figure image
    let diagramUrl = String(q.imageUrl || q.diagramUrl || q.figureUrl || q.image || q.figure || '').trim();
    if (!diagramUrl) {
      const mdImg = fullQuestionText.match(/!\[.*?\]\((https?:\/\/[^\s\)]+|\/[^\s\)]+)\)/i);
      if (mdImg) diagramUrl = mdImg[1];
    }

    // Extract options
    let options: Array<{ id: string; text: string; textHi?: string; image?: string; imageUrl?: string }> = [];
    const rawOpts = q.options || q.choices || q.answers;

    if (rawOpts && typeof rawOpts === 'object' && !Array.isArray(rawOpts)) {
      options = Object.entries(rawOpts).map(([key, val]) => {
        const valObj = val as any;
        const optImg = (typeof val === 'object' && val !== null ? (valObj.image || valObj.imageUrl || valObj.img) : '') || '';
        return {
          id: String(key).toUpperCase().trim(),
          text: String(typeof val === 'object' && val !== null ? (valObj.text || valObj.value || '') : (val || '')).trim(),
          textHi: String(typeof val === 'object' && val !== null ? (valObj.textHi || valObj.text_hi || valObj.hindi || '') : '').trim(),
          image: optImg,
          imageUrl: optImg
        };
      }).sort((a, b) => a.id.localeCompare(b.id));
    } else if (Array.isArray(rawOpts) && rawOpts.length > 0) {
      options = rawOpts.map((opt: any, oIdx: number) => {
        const fallbackLetter = ['A', 'B', 'C', 'D', 'E', 'F'][oIdx] || 'A';
        if (typeof opt === 'object' && opt !== null) {
          const optImg = opt.image || opt.imageUrl || opt.img || '';
          return {
            id: String(opt.id || opt.option || opt.key || fallbackLetter).toUpperCase().trim(),
            text: String(opt.text || opt.value || opt.optionText || '').trim(),
            textHi: String(opt.textHi || opt.text_hi || opt.option_hi || opt.hindi || '').trim(),
            image: optImg,
            imageUrl: optImg
          };
        }
        return {
          id: fallbackLetter,
          text: String(opt || '').trim()
        };
      });
    } else {
      // Check for flat options
      const flatKeys = [
        ['A', q.option_a || q.optionA || q.option1 || q.opt_a || q.optA || q.A || q.op1, q.option_a_image || q.optionAImage],
        ['B', q.option_b || q.optionB || q.option2 || q.opt_b || q.optB || q.B || q.op2, q.option_b_image || q.optionBImage],
        ['C', q.option_c || q.optionC || q.option3 || q.opt_c || q.optC || q.C || q.op3, q.option_c_image || q.optionCImage],
        ['D', q.option_d || q.optionD || q.option4 || q.opt_d || q.optD || q.D || q.op4, q.option_d_image || q.optionDImage],
        ['E', q.option_e || q.optionE || q.option5 || q.opt_e || q.optE || q.E || q.op5, q.option_e_image || q.optionEImage]
      ];
      const flatOpts = flatKeys.filter(([_, val]) => val !== undefined && val !== null && String(val).trim().length > 0);
      if (flatOpts.length >= 2) {
        options = flatOpts.map(([id, val, img]) => ({
          id,
          text: String(typeof val === 'object' && val !== null ? (val.text || val.value || '') : val).trim(),
          textHi: String(typeof val === 'object' && val !== null ? (val.textHi || val.text_hi || val.hindi || '') : (q[`option_${id.toLowerCase()}_hi`] || q[`option${id.toLowerCase()}_hi`] || '')).trim(),
          image: img || (typeof val === 'object' && val !== null ? (val.image || val.imageUrl) : '') || '',
          imageUrl: img || (typeof val === 'object' && val !== null ? (val.image || val.imageUrl) : '') || ''
        }));
      }
    }

    // Auto-detect and normalize question type
    let questionType = String(q.questionType || q.type || '').toLowerCase().trim();
    if (['mcq', 'single', 'scq', 'single_choice_question', 'objective'].includes(questionType)) {
      questionType = 'single_choice';
    } else if (['msq', 'multi', 'multiple', 'multi_choice'].includes(questionType)) {
      questionType = 'multiple_choice';
    } else if (['paragraph', 'comprehension', 'case_study', 'reading_comprehension'].includes(questionType)) {
      questionType = 'passage';
    } else if (['integer', 'nat'].includes(questionType)) {
      questionType = 'numerical';
    } else if (['diagram', 'image', 'figure', 'image_based'].includes(questionType)) {
      questionType = 'diagram_based';
    } else if (['blank', 'fill_in_the_blank'].includes(questionType)) {
      questionType = 'fill_blank';
    } else if (['matrix', 'matching'].includes(questionType)) {
      questionType = 'match_the_following';
    } else if (['theory', 'written', 'essay'].includes(questionType)) {
      questionType = 'subjective';
    }

    if (!questionType) {
      if (q.passage || /reading\s+comprehension|passage/i.test(fullQuestionText)) {
        questionType = 'passage';
      } else if (q.columnA || q.columnB || q.matchPairs || /(?:match\s+the\s+following|list[\s\-]*i\b.*list[\s\-]*ii\b)/i.test(fullQuestionText)) {
        questionType = 'match_the_following';
      } else if (q.numericalRange || q.tolerance !== undefined || (options.length === 0 && /^[+-]?\d+(?:\.\d+)?$/.test(String(q.correctAnswer || q.answer || '')))) {
        questionType = 'numerical';
      } else if (options.length === 0 && (q.blankAnswer || q.correctAnswer)) {
        questionType = 'fill_blank';
      } else if (diagramUrl && options.length >= 2) {
        questionType = 'diagram_based';
      } else {
        questionType = 'single_choice';
      }
    }

    // Extract Match the following columns
    let columnA: Array<{ id: string; text: string }> = [];
    let columnB: Array<{ id: string; text: string }> = [];
    let matchPairs: Array<{ left: string; right: string }> = [];
    const rawColA = q.columnA || q.listI || q.list1;
    if (Array.isArray(rawColA)) {
      columnA = rawColA.map((item: any, cIdx: number) => ({
        id: String(typeof item === 'object' && item !== null ? (item.id || ['A', 'B', 'C', 'D'][cIdx]) : ['A', 'B', 'C', 'D'][cIdx]).toUpperCase(),
        text: String(typeof item === 'object' && item !== null ? (item.text || item.value || '') : item)
      }));
    }
    const rawColB = q.columnB || q.listII || q.list2;
    if (Array.isArray(rawColB)) {
      columnB = rawColB.map((item: any, cIdx: number) => ({
        id: String(typeof item === 'object' && item !== null ? (item.id || ['1', '2', '3', '4'][cIdx]) : ['1', '2', '3', '4'][cIdx]),
        text: String(typeof item === 'object' && item !== null ? (item.text || item.value || '') : item)
      }));
    }
    if (Array.isArray(q.matchPairs)) {
      matchPairs = q.matchPairs.map((p: any) => ({ left: String(p.left || ''), right: String(p.right || '') }));
    }

    // Extract correct answer
    const rawAns = q.correct_option || q.correctOption || q.correct_answer || q.correctAnswer || q.answer || q.ans || q.correct || q.key || q.blankAnswer || '';
    let correctAnswer = String(rawAns).trim();
    const cleanId = correctAnswer.replace(/[.)]+$/, '').trim().toUpperCase();

    const hindiMap: Record<string, string> = { 'क': 'A', 'ख': 'B', 'ग': 'C', 'घ': 'D', 'ङ': 'E' };
    if (hindiMap[cleanId]) {
      correctAnswer = hindiMap[cleanId];
    } else if (options.some(o => o.id.toUpperCase() === cleanId)) {
      correctAnswer = cleanId;
    } else if (/^[1-6]$/.test(cleanId)) {
      const idx = parseInt(cleanId, 10) - 1;
      if (idx >= 0 && idx < options.length) {
        correctAnswer = options[idx].id;
      }
    } else if (cleanId === '0' && options.length > 0) {
      correctAnswer = options[0].id;
    } else if (options.length > 0) {
      const optPrefix = cleanId.match(/^(?:OPTION|ANS|ANSWER)?\s*[:.\-]?\s*([A-F1-6])$/i);
      if (optPrefix) {
        const val = optPrefix[1].toUpperCase();
        if (['A', 'B', 'C', 'D', 'E', 'F'].includes(val) && options.some(o => o.id === val)) {
          correctAnswer = val;
        } else if (/^[1-6]$/.test(val)) {
          const idx = parseInt(val, 10) - 1;
          if (idx >= 0 && idx < options.length) {
            correctAnswer = options[idx].id;
          }
        }
      } else {
        const match = options.find(o => o.text.toLowerCase() === correctAnswer.toLowerCase());
        if (match) correctAnswer = match.id;
      }
    }

    // Extract explanation
    const explanation = String(q.explanation || q.solution || q.soln || q.exp || 'Official detailed solution logic provided.').trim();

    // Extract difficulty
    const rawDiff = String(q.difficulty || q.level || '').toLowerCase();
    const difficulty: 'easy' | 'medium' | 'hard' = (['easy', 'medium', 'hard'].includes(rawDiff))
      ? (rawDiff as any)
      : 'medium';

    // Subject / Section name
    const subjectName = q.subject || q.subjectName || q.type || defaultSubject;

    // Validation
    let isValid = true;
    let error = '';

    if (!fullQuestionText) {
      isValid = false;
      error = 'Question prompt text is missing';
    } else if (questionType === 'numerical' || questionType === 'fill_blank') {
      if (!correctAnswer && !q.blankAnswer) {
        isValid = false;
        error = 'Correct numerical/blank answer is missing';
      }
    } else if (questionType === 'match_the_following') {
      if (columnA.length === 0 && options.length < 2) {
        isValid = false;
        error = 'Match the following requires Column A/B or match options';
      }
    } else if (questionType === 'subjective' || questionType === 'descriptive') {
      // Subjective questions don't require multiple choice options
    } else if (questionType === 'passage') {
      if (options.length >= 2 && !correctAnswer) {
        isValid = false;
        error = 'Correct answer key missing for passage question';
      }
    } else if (options.length < 2) {
      isValid = false;
      error = `Only ${options.length} options found. At least 2 options required for MCQs.`;
    } else if (!correctAnswer) {
      isValid = false;
      error = 'Correct answer key (correct_option: A/B/C/D/E) missing';
    } else if (!options.some(o => o.id === correctAnswer)) {
      isValid = false;
      error = `Correct answer '${correctAnswer}' does not match options (${options.map(o => o.id).join(', ')})`;
    }

    return {
      questionNumber: qNum,
      questionText: fullQuestionText,
      questionTextHi: q.questionTextHi || '',
      questionType,
      image: diagramUrl,
      imageUrl: diagramUrl,
      diagramUrl: diagramUrl,
      options,
      columnA: columnA.length > 0 ? columnA : undefined,
      columnB: columnB.length > 0 ? columnB : undefined,
      matchPairs: matchPairs.length > 0 ? matchPairs : undefined,
      blankAnswer: q.blankAnswer || (questionType === 'numerical' || questionType === 'fill_blank' ? correctAnswer : undefined),
      numericalRange: q.numericalRange || undefined,
      correctAnswer,
      explanation,
      explanationHi: q.explanationHi || '',
      subjectName,
      difficulty,
      isValid,
      error: error || undefined
    };
  });
}

function parseSingleTextBlock(blockText: string, qNum: number, defaultSubject: string): ParsedQuestion | null {
  const text = blockText.trim();
  if (!text) return null;

  // Extract Correct Answer (Supports A through E)
  const ansMatch = text.match(/(?:Ans(?:wer)?|Correct(?:\s*Option)?|Key)[\s\:\-]+([A-E])/i);
  const correctAnswer = ansMatch ? ansMatch[1].toUpperCase() : '';

  // Extract Explanation / Solution
  const expMatch = text.match(/(?:Explanation|Solution|Soln|Exp)[\s\:\-]+([\s\S]*?)$/i);
  const explanation = expMatch ? expMatch[1].trim() : 'Analytical step-by-step logic provided.';

  // Strip answer and explanation to isolate question text and options
  let mainBody = text;
  if (ansMatch) mainBody = mainBody.substring(0, ansMatch.index);
  if (expMatch && (!ansMatch || expMatch.index! < ansMatch.index!)) {
    mainBody = mainBody.substring(0, expMatch.index);
  }

  // Extract Options (Supports A, B, C, D, E)
  const optionRegex = /(?:^|\n)\s*(?:\(?([A-E])\)|\b([A-E])[\.\:\-])\s+([\s\S]*?)(?=(?:^|\n)\s*(?:\(?[A-E]\)|\b[A-E][\.\:\-])|$)/gi;
  const options: Array<{ id: string; text: string }> = [];
  let optMatch;
  let firstOptIndex = -1;

  while ((optMatch = optionRegex.exec(mainBody)) !== null) {
    if (firstOptIndex === -1) firstOptIndex = optMatch.index;
    const optId = (optMatch[1] || optMatch[2]).toUpperCase();
    const optText = optMatch[3].trim();
    if (optText) {
      options.push({ id: optId, text: optText });
    }
  }

  // Extract question prompt text
  let questionPrompt = firstOptIndex !== -1 ? mainBody.substring(0, firstOptIndex).trim() : mainBody.trim();
  // Remove leading numbers if present
  questionPrompt = questionPrompt.replace(/^\d+[\.\)\:]\s*/, '');

  let isValid = true;
  let error = '';

  if (!questionPrompt) {
    isValid = false;
    error = 'Question prompt text is missing';
  } else if (options.length < 2) {
    isValid = false;
    error = `Only ${options.length} options found. At least 2 options (A, B) required.`;
  } else if (!correctAnswer) {
    isValid = false;
    error = 'Correct answer key (Ans: A/B/C/D/E) missing';
  } else if (!options.some(o => o.id === correctAnswer)) {
    isValid = false;
    error = `Correct answer '${correctAnswer}' does not match any provided options.`;
  }

  return {
    questionNumber: qNum,
    questionText: questionPrompt,
    options,
    correctAnswer,
    explanation,
    subjectName: defaultSubject,
    difficulty: 'medium',
    isValid,
    error: error || undefined
  };
}
