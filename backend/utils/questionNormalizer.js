/**
 * Universal EdTech Question Normalizer & Auto-Detector
 * 
 * Auto-detects and normalizes:
 * 1. Diagrams / Figures (image, imageUrl, diagramUrl, figureUrl, markdown ![...](url))
 * 2. Option Images (opt.image, opt.imageUrl)
 * 3. Fill in the Blanks / Numerical Questions (CBT Virtual Keypad ready, no fake options)
 * 4. Match the Following (Column A / Column B, List I / List II, matchPairs)
 * 5. Single / Multiple Choice MCQs
 */

export function extractImageUrl(rawQ) {
  if (!rawQ) return '';
  if (typeof rawQ.imageUrl === 'string' && rawQ.imageUrl.trim()) return rawQ.imageUrl.trim();
  if (typeof rawQ.diagramUrl === 'string' && rawQ.diagramUrl.trim()) return rawQ.diagramUrl.trim();
  if (typeof rawQ.figureUrl === 'string' && rawQ.figureUrl.trim()) return rawQ.figureUrl.trim();
  if (typeof rawQ.image === 'string' && rawQ.image.trim()) return rawQ.image.trim();
  if (typeof rawQ.figure === 'string' && rawQ.figure.trim()) return rawQ.figure.trim();
  if (typeof rawQ.img === 'string' && rawQ.img.trim()) return rawQ.img.trim();

  // Check markdown image in question text: ![alt](url)
  const qText = String(rawQ.questionText || rawQ.question || rawQ.prompt || '');
  const mdMatch = qText.match(/!\[.*?\]\((https?:\/\/[^\s\)]+|\/[^\s\)]+)\)/i);
  if (mdMatch) return mdMatch[1];

  // Check html <img src="...">
  const htmlMatch = qText.match(/<img[^>]+src=["'](https?:\/\/[^"']+|\/[^"']+)["']/i);
  if (htmlMatch) return htmlMatch[1];

  return '';
}

export function detectQuestionType(rawQ, parsedOptions) {
  const explicitType = String(rawQ.questionType || rawQ.type || '').toLowerCase().trim();

  // Canonical mapping for all common aliases
  if (['single_choice', 'mcq', 'single', 'scq', 'single_choice_question', 'objective'].includes(explicitType)) {
    return 'single_choice';
  }
  if (['multiple_choice', 'msq', 'multi', 'multiple', 'multi_choice'].includes(explicitType)) {
    return 'multiple_choice';
  }
  if (['passage', 'paragraph', 'comprehension', 'reading_comprehension', 'case_study'].includes(explicitType)) {
    return 'passage';
  }
  if (['diagram_based', 'diagram', 'image', 'figure', 'image_based'].includes(explicitType)) {
    return 'diagram_based';
  }
  if (['numerical', 'integer', 'nat'].includes(explicitType)) {
    return 'numerical';
  }
  if (['fill_blank', 'blank', 'fill_in_the_blank'].includes(explicitType)) {
    return 'fill_blank';
  }
  if (['match_the_following', 'matrix_match', 'matrix', 'matching'].includes(explicitType)) {
    return 'match_the_following';
  }
  if (['subjective', 'descriptive', 'theory', 'written', 'essay'].includes(explicitType)) {
    return 'subjective';
  }

  // 0. Check for Passage / Paragraph / Comprehension
  if (rawQ.passage || rawQ.passageHi || rawQ.comprehension || rawQ.paragraph) {
    return 'passage';
  }

  // 1. Check for Match the Following
  if (
    rawQ.columnA || rawQ.columnB || rawQ.matchPairs ||
    rawQ.listI || rawQ.listII || rawQ.list1 || rawQ.list2 ||
    /(?:match\s+the\s+following|list[\s\-]*i\b.*list[\s\-]*ii\b|column[\s\-]*a\b.*column[\s\-]*b\b)/i.test(String(rawQ.questionText || rawQ.question || ''))
  ) {
    return 'match_the_following';
  }

  // 2. Check for Numerical Entry
  const rawAns = String(rawQ.correctAnswer || rawQ.correct_option || rawQ.blankAnswer || rawQ.answer || rawQ.ans || '').trim();
  const hasNoOptions = !parsedOptions || parsedOptions.length === 0;

  if (rawQ.numericalRange || rawQ.tolerance !== undefined || /^(?:integer|numerical|nat)\b/i.test(explicitType)) {
    return 'numerical';
  }

  if (hasNoOptions && rawAns && /^[+-]?\d+(?:\.\d+)?$/.test(rawAns)) {
    return 'numerical';
  }

  // 3. Check for Fill in the Blanks / Short text answer
  if (hasNoOptions && (rawQ.blankAnswer || (rawAns && !/^[A-F]$/i.test(rawAns)))) {
    return 'fill_blank';
  }

  // 4. Check for Descriptive / Subjective
  if (rawQ.isSubjective || /(?:essay|descriptive|subjective)/i.test(explicitType)) {
    return 'subjective';
  }

  // 5. Check for Multiple Choice (multiple correct options, e.g. "A, C" or ["A", "C"])
  if (
    Array.isArray(rawQ.correctAnswers) ||
    Array.isArray(rawQ.correctOptions) ||
    /^[A-F](?:,\s*[A-F])+$/i.test(rawAns)
  ) {
    return 'multiple_choice';
  }

  // 6. Check for Diagram based
  const diagramUrl = extractImageUrl(rawQ);
  if (diagramUrl && parsedOptions.length >= 2) {
    return 'diagram_based';
  }

  // Default to standard single choice MCQ
  return 'single_choice';
}

export function normalizeOptions(rawOpts, rawQ = {}) {
  let safeOpts = [];

  if (rawOpts && typeof rawOpts === 'object' && !Array.isArray(rawOpts)) {
    safeOpts = Object.entries(rawOpts).map(([key, val]) => {
      const valObj = typeof val === 'object' && val !== null ? val : {};
      const img = valObj.image || valObj.imageUrl || valObj.img || '';
      return {
        id: String(key).toUpperCase().trim(),
        text: String(valObj.text || valObj.value || val || '').trim(),
        textHi: String(valObj.textHi || valObj.text_hi || valObj.hindi || '').trim(),
        image: img,
        imageUrl: img
      };
    }).sort((a, b) => a.id.localeCompare(b.id));
  } else if (Array.isArray(rawOpts) && rawOpts.length > 0) {
    safeOpts = rawOpts.map((opt, oIdx) => {
      const fallbackLetter = ['A', 'B', 'C', 'D', 'E', 'F'][oIdx] || 'A';
      if (typeof opt === 'object' && opt !== null) {
        const img = opt.image || opt.imageUrl || opt.img || '';
        return {
          id: String(opt.id || opt.option || opt.key || fallbackLetter).toUpperCase().trim(),
          text: String(opt.text || opt.value || opt.optionText || '').trim(),
          textHi: String(opt.textHi || opt.text_hi || opt.option_hi || opt.hindi || '').trim(),
          image: img,
          imageUrl: img
        };
      }
      return {
        id: fallbackLetter,
        text: String(opt || '').trim(),
        textHi: '',
        image: '',
        imageUrl: ''
      };
    });
  } else {
    // Check flat options option_a, option_b, etc.
    const flatKeys = [
      ['A', rawQ.option_a || rawQ.optionA || rawQ.option1 || rawQ.opt_a || rawQ.optA || rawQ.A || rawQ.op1, rawQ.option_a_image || rawQ.optionAImage],
      ['B', rawQ.option_b || rawQ.optionB || rawQ.option2 || rawQ.opt_b || rawQ.optB || rawQ.B || rawQ.op2, rawQ.option_b_image || rawQ.optionBImage],
      ['C', rawQ.option_c || rawQ.optionC || rawQ.option3 || rawQ.opt_c || rawQ.optC || rawQ.C || rawQ.op3, rawQ.option_c_image || rawQ.optionCImage],
      ['D', rawQ.option_d || rawQ.optionD || rawQ.option4 || rawQ.opt_d || rawQ.optD || rawQ.D || rawQ.op4, rawQ.option_d_image || rawQ.optionDImage],
      ['E', rawQ.option_e || rawQ.optionE || rawQ.option5 || rawQ.opt_e || rawQ.optE || rawQ.E || rawQ.op5, rawQ.option_e_image || rawQ.optionEImage]
    ];
    const flatOpts = flatKeys.filter(([_, val]) => val !== undefined && val !== null && String(val).trim().length > 0);
    if (flatOpts.length >= 2) {
      safeOpts = flatOpts.map(([id, val, img]) => ({
        id,
        text: String(typeof val === 'object' && val !== null ? (val.text || val.value || '') : val).trim(),
        textHi: String(typeof val === 'object' && val !== null ? (val.textHi || val.text_hi || val.hindi || '') : (rawQ[`option_${id.toLowerCase()}_hi`] || rawQ[`option${id.toLowerCase()}_hi`] || '')).trim(),
        image: img || (typeof val === 'object' && val !== null ? (val.image || val.imageUrl) : '') || '',
        imageUrl: img || (typeof val === 'object' && val !== null ? (val.image || val.imageUrl) : '') || ''
      }));
    }
  }

  return safeOpts;
}

export function normalizeMatchColumns(rawQ) {
  let columnA = [];
  let columnB = [];
  let matchPairs = [];

  const rawColA = rawQ.columnA || rawQ.listI || rawQ.list1 || rawQ.column_a;
  if (Array.isArray(rawColA)) {
    columnA = rawColA.map((item, idx) => {
      const id = typeof item === 'object' && item !== null ? String(item.id || ['A', 'B', 'C', 'D', 'E'][idx] || `A${idx+1}`) : ['A', 'B', 'C', 'D', 'E'][idx] || `A${idx+1}`;
      const text = typeof item === 'object' && item !== null ? String(item.text || item.value || '') : String(item || '');
      return { id: id.toUpperCase(), text };
    });
  } else if (rawColA && typeof rawColA === 'object') {
    columnA = Object.entries(rawColA).map(([k, v]) => ({ id: String(k).toUpperCase(), text: String(v) }));
  }

  const rawColB = rawQ.columnB || rawQ.listII || rawQ.list2 || rawQ.column_b;
  if (Array.isArray(rawColB)) {
    columnB = rawColB.map((item, idx) => {
      const id = typeof item === 'object' && item !== null ? String(item.id || ['1', '2', '3', '4', '5'][idx] || `${idx+1}`) : ['1', '2', '3', '4', '5'][idx] || `${idx+1}`;
      const text = typeof item === 'object' && item !== null ? String(item.text || item.value || '') : String(item || '');
      return { id, text };
    });
  } else if (rawColB && typeof rawColB === 'object') {
    columnB = Object.entries(rawColB).map(([k, v]) => ({ id: String(k), text: String(v) }));
  }

  if (Array.isArray(rawQ.matchPairs)) {
    matchPairs = rawQ.matchPairs.map((p) => ({
      left: String(p.left || p.colA || p.from || ''),
      right: String(p.right || p.colB || p.to || '')
    }));
  }

  return { columnA, columnB, matchPairs };
}

export function normalizeSingleQuestion(rawQ, qIndex = 0, defaultSubjectId = null, defaultMarks = 1, defaultNegMarks = 0) {
  const diagramUrl = extractImageUrl(rawQ);
  const rawOpts = rawQ.options || rawQ.choices || rawQ.answers;
  const parsedOptions = normalizeOptions(rawOpts, rawQ);
  const questionType = detectQuestionType(rawQ, parsedOptions);

  let fullPrompt = String(rawQ.questionText || rawQ.question || rawQ.prompt || rawQ.title || `Question ${qIndex + 1}`).trim();
  if (rawQ.passage && !fullPrompt.includes(String(rawQ.passage).substring(0, 30))) {
    fullPrompt = `[Reading Comprehension / Passage]\n${String(rawQ.passage).trim()}\n\n${fullPrompt}`;
  } else if (rawQ.puzzle_info && !fullPrompt.includes(String(rawQ.puzzle_info).substring(0, 30))) {
    fullPrompt = `[Information / Puzzle]\n${String(rawQ.puzzle_info).trim()}\n\n${fullPrompt}`;
  }

  let rawAns = rawQ.correct_option || rawQ.correctOption || rawQ.correct_answer || rawQ.correctAnswer || rawQ.answer || rawQ.ans || rawQ.correct || rawQ.blankAnswer || null;
  if (!rawAns && Array.isArray(rawOpts)) {
    const correctOpt = rawOpts.find(o => typeof o === 'object' && o !== null && (o.isCorrect || o.correct));
    if (correctOpt) {
      rawAns = correctOpt.id || correctOpt.option || correctOpt.key;
      if (!rawAns) {
        const foundIdx = rawOpts.indexOf(correctOpt);
        rawAns = ['A', 'B', 'C', 'D', 'E', 'F'][foundIdx] || 'A';
      }
    }
  }
  let normAns = rawAns !== null && rawAns !== undefined ? String(rawAns).trim() : null;

  // Handle MCQ letter resolution
  if (questionType === 'single_choice' || questionType === 'diagram_based' || questionType === 'match_the_following') {
    if (normAns) {
      const cleanId = normAns.replace(/[.)]+$/, '').trim().toUpperCase();
      const hindiMap = { 'क': 'A', 'ख': 'B', 'ग': 'C', 'घ': 'D', 'ङ': 'E' };
      if (hindiMap[cleanId]) {
        normAns = hindiMap[cleanId];
      } else if (parsedOptions.some(o => o.id.toUpperCase() === cleanId)) {
        normAns = cleanId;
      } else if (/^[1-6]$/.test(cleanId) && parseInt(cleanId, 10) - 1 < parsedOptions.length) {
        normAns = parsedOptions[parseInt(cleanId, 10) - 1].id;
      } else if (parsedOptions.length > 0) {
        const exactMatch = parsedOptions.find(o => o.text.trim().toLowerCase() === normAns.toLowerCase());
        if (exactMatch) normAns = exactMatch.id;
      }
    }
  }

  // Handle Match the Following columns
  const { columnA, columnB, matchPairs } = normalizeMatchColumns(rawQ);

  // Blank answer for numerical / fill in the blanks
  let blankAnswer = rawQ.blankAnswer ? String(rawQ.blankAnswer).trim() : '';
  if (!blankAnswer && (questionType === 'numerical' || questionType === 'fill_blank') && normAns) {
    blankAnswer = normAns;
  }

  // Numerical range if provided
  let numericalRange = null;
  const tol = rawQ.tolerance !== undefined ? Math.abs(Number(rawQ.tolerance)) : (rawQ.numericalTolerance !== undefined ? Math.abs(Number(rawQ.numericalTolerance)) : undefined);
  if (rawQ.numericalRange && typeof rawQ.numericalRange === 'object') {
    numericalRange = {
      min: Number(rawQ.numericalRange.min),
      max: Number(rawQ.numericalRange.max)
    };
  } else if (tol !== undefined && !isNaN(Number(normAns))) {
    const val = Number(normAns);
    numericalRange = { min: val - tol, max: val + tol };
  }

  return {
    questionText: fullPrompt,
    questionTextHi: rawQ.questionTextHi || '',
    questionType,
    imageUrl: diagramUrl,
    diagramUrl: diagramUrl,
    image: diagramUrl,
    options: parsedOptions,
    columnA,
    columnB,
    matchPairs,
    blankAnswer,
    numericalRange,
    tolerance: tol,
    correctOptionId: normAns,
    correctAnswer: normAns,
    explanation: rawQ.explanation || rawQ.solution || 'Official verified step-by-step solution logic.',
    explanationHi: rawQ.explanationHi || '',
    subjectId: rawQ.subjectId || defaultSubjectId,
    topic: rawQ.topic || '',
    difficulty: rawQ.difficulty || 'medium',
    marks: Number(rawQ.marks) || defaultMarks,
    negativeMarks: Math.abs(Number(rawQ.negativeMarks !== undefined ? rawQ.negativeMarks : defaultNegMarks)),
    status: 'published'
  };
}
