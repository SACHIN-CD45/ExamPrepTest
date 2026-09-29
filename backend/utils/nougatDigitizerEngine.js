/**
 * Examlyn Nougat & Academic Exam Paper Digitizer Engine
 * 
 * Inspired by Meta AI's Nougat (Neural Optical Understanding for Academic Documents).
 * Specially engineered for Indian competitive exams (SSC, UPSC, State PSCs, JEE, NEET, Banking, Railways, Boards)
 * with robust bilingual support (English + Hindi), multi-column options, LaTeX/KaTeX math formulas,
 * inline/end-of-paper answer keys, and detailed solutions.
 */

// ── 1. MATHEMATICAL FORMULA PRESERVATION & SANITIZATION ──
export function sanitizeMathFormulas(text) {
  if (!text || typeof text !== 'string') return '';

  let sanitized = text;

  // Protect standard display math $$ ... $$ and \[ ... \]
  sanitized = sanitized.replace(/\\\[([\s\S]*?)\\\]/g, '$$$1$$');

  // Convert \( ... \) to $ ... $
  sanitized = sanitized.replace(/\\\(([\s\S]*?)\\\)/g, '$$$1$$');

  // Common OCR and Nougat conversion fixes for LaTeX symbols
  sanitized = sanitized
    // Fix broken square roots e.g. \sqrt { x } or \sqrt[3]{ x }
    .replace(/\\sqrt\s*(\[[^\]]*\])?\s*\{/g, '\\sqrt$1{')
    // Fix broken fractions e.g. \frac { a } { b }
    .replace(/\\frac\s*\{/g, '\\frac{')
    // Fix subscript/superscript spaces e.g. x ^ { 2 } -> x^{2}
    .replace(/(\w|\})\s*\^\s*\{/g, '$1^{')
    .replace(/(\w|\})\s*_\s*\{/g, '$1_{')
    // Preserve chemical formulae like H2SO4, KMnO4 if isolated
    .replace(/\bH2SO4\b/g, '$H_2SO_4$')
    .replace(/\bHNO3\b/g, '$HNO_3$')
    .replace(/\bCaCO3\b/g, '$CaCO_3$')
    .replace(/\bCO2\b/g, '$CO_2$')
    .replace(/\bH2O\b/g, '$H_2O$');

  return sanitized;
}

// ── 2. METADATA EXTRACTION ──
export function extractPaperMetadata(text) {
  const meta = {
    title: '',
    durationMinutes: 60,
    totalMarks: 0,
    positiveMarks: 2,
    negativeMarks: 0.50,
    examType: '',
    detectedSections: []
  };

  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  const headerLines = lines.slice(0, 30);
  const headerText = headerLines.join('\n');

  // Title extraction: examine lines 0-10
  for (const line of headerLines.slice(0, 10)) {
    if (/^[=\-*_#\s]+$/.test(line)) continue;
    if (/(?:Mock|Test|Paper|Exam|अभ्यास|मॉडल|प्रश्न\s*पत्र)/i.test(line)) {
      meta.title = line.replace(/^[#*=\-\s]+|[#*=\-\s]+$/g, '').trim();
      break;
    }
  }
  if (!meta.title && lines.length > 0) {
    meta.title = lines[0].replace(/^[#*=\-\s]+|[#*=\-\s]+$/g, '').trim();
  }

  // Duration extraction (e.g. Time: 60 Mins, 2 Hours, समय: 1 घंटा)
  const timeMatch = headerText.match(/(?:Time|Duration|समय)\s*[:=\-]?\s*(\d+(?:\.\d+)?)\s*(hours?|hrs?|minutes?|mins?|घंटे?|मिनट)/i);
  if (timeMatch) {
    const val = parseFloat(timeMatch[1]);
    const unit = timeMatch[2].toLowerCase();
    if (unit.startsWith('h') || unit.startsWith('घं')) {
      meta.durationMinutes = Math.round(val * 60);
    } else {
      meta.durationMinutes = Math.round(val);
    }
  }

  // Marks extraction (e.g. Max Marks: 100, Total Marks: 200, पूर्णांक: 100)
  const marksMatch = headerText.match(/(?:Max(?:imum)?\s*Marks|Total\s*Marks|Marks|पूर्णांक)\s*[:=\-]?\s*(\d+)/i);
  if (marksMatch) {
    meta.totalMarks = parseInt(marksMatch[1], 10);
  }

  // Negative marks extraction (e.g. Negative: 0.25, 0.50, -0.33)
  const negMatch = headerText.match(/(?:Negative(?:\s*Marking)?|नकारात्मक\s*अंकन)\s*[:=\-]?\s*(-?0?\.\d+)/i);
  if (negMatch) {
    meta.negativeMarks = Math.abs(parseFloat(negMatch[1]));
  }

  return meta;
}

// ── 3. DETECT END-OF-PAPER ANSWER KEY & SOLUTIONS ──
export function splitPaperBodyAndAppendedKeys(text) {
  let mainBody = text;
  let answerKeyText = '';
  let solutionsText = '';

  // Patterns for start of Answer Key section
  const ansKeyRegex = /(?:^|\n)(?:[-=]{3,}\s*)?(?:ANSWER\s*KEYS?|ANSWERS?|उत्तर\s*कुंजी|ANSWER\s*SHEET|KEY\s*ANSWERS?)\s*[:\-–]?[\r\n]+/i;
  // Patterns for start of Solutions / Explanations section
  const solRegex = /(?:^|\n)(?:[-=]{3,}\s*)?(?:(?:DETAILED\s*)?(?:SOLUTIONS?|EXPLANATIONS?)(?:\s*(?:&|AND|एवं)\s*(?:SOLUTIONS?|EXPLANATIONS?|हल|व्याख्या))?|विस्तृत\s*हल|हल\s*एवं\s*व्याख्या|व्याख्या)\s*[:\-–]?[\r\n]+/i;

  const ansIndex = mainBody.search(ansKeyRegex);
  const solIndex = mainBody.search(solRegex);

  if (ansIndex !== -1 && (solIndex === -1 || ansIndex < solIndex)) {
    const preAns = mainBody.substring(0, ansIndex);
    const postAns = mainBody.substring(ansIndex);
    mainBody = preAns;

    const solInPost = postAns.search(solRegex);
    if (solInPost !== -1) {
      answerKeyText = postAns.substring(0, solInPost);
      solutionsText = postAns.substring(solInPost);
    } else {
      answerKeyText = postAns;
    }
  } else if (solIndex !== -1) {
    const preSol = mainBody.substring(0, solIndex);
    const postSol = mainBody.substring(solIndex);
    mainBody = preSol;

    const ansInPost = postSol.search(ansKeyRegex);
    if (ansInPost !== -1) {
      solutionsText = postSol.substring(0, ansInPost);
      answerKeyText = postSol.substring(ansInPost);
    } else {
      solutionsText = postSol;
    }
  }

  return { mainBody, answerKeyText, solutionsText };
}

// ── 4. PARSE END-OF-PAPER ANSWER KEY TABLE ──
export function parseAnswerKeyMap(answerKeyText) {
  const answerMap = new Map();
  if (!answerKeyText || typeof answerKeyText !== 'string') return answerMap;

  // Pattern 1: Table / inline list like "1. (A)  2. (C)  3. B  4. [D]" or "1-A, 2-B, 3-C"
  const itemRegex = /(?:Q\.?|प्रश्न)?\s*(\d+)\s*[:\.\-\)]\s*\(?([A-Fa-f1-6क-ङ])\)?/g;
  let match;
  while ((match = itemRegex.exec(answerKeyText)) !== null) {
    const qNum = parseInt(match[1], 10);
    const rawVal = match[2].trim().toUpperCase();
    const normalized = normalizeOptionLetter(rawVal);
    if (normalized) {
      answerMap.set(qNum, normalized);
    }
  }

  // Pattern 2: Multi-column key e.g. "1 A   26 C \n 2 B   27 D"
  if (answerMap.size === 0) {
    const altRegex = /(\d+)\s+([A-Fa-fक-ङ])/g;
    while ((match = altRegex.exec(answerKeyText)) !== null) {
      const qNum = parseInt(match[1], 10);
      const rawVal = match[2].trim().toUpperCase();
      const normalized = normalizeOptionLetter(rawVal);
      if (normalized) {
        answerMap.set(qNum, normalized);
      }
    }
  }

  return answerMap;
}

// ── 5. PARSE END-OF-PAPER EXPLANATIONS / SOLUTIONS ──
export function parseSolutionsMap(solutionsText) {
  const solutionsMap = new Map();
  if (!solutionsText || typeof solutionsText !== 'string') return solutionsMap;

  // Split solutions by "1. ", "Q.1", "Solution 1:", "हल 1:"
  const solBlocks = solutionsText.split(/(?:^|\n)(?=(?:Q(?:uestion|ue)?\.?|प्रश्न|Sol(?:ution)?\.?|हल)?\s*\d+\s*[:\.\-\)])/i);

  for (const block of solBlocks) {
    const trimBlock = block.trim();
    if (!trimBlock) continue;

    const numMatch = trimBlock.match(/^(?:Q(?:uestion|ue)?\.?|प्रश्न|Sol(?:ution)?\.?|हल)?\s*(\d+)\s*[:\.\-\)]\s*([\s\S]*)$/i);
    if (numMatch) {
      const qNum = parseInt(numMatch[1], 10);
      const expContent = numMatch[2].trim();
      if (expContent) {
        solutionsMap.set(qNum, sanitizeMathFormulas(expContent));
      }
    }
  }

  return solutionsMap;
}

// ── 6. HELPER: NORMALIZE OPTION LETTER (A, B, C, D) ──
export function normalizeOptionLetter(raw) {
  if (!raw) return 'A';
  const clean = String(raw).trim().toUpperCase();

  // Hindi mappings
  const hindiMap = { 'क': 'A', 'ख': 'B', 'ग': 'C', 'घ': 'D', 'ङ': 'E' };
  if (hindiMap[clean]) return hindiMap[clean];

  // Numeric mappings 1 -> A, 2 -> B, 3 -> C, 4 -> D
  const numMap = { '1': 'A', '2': 'B', '3': 'C', '4': 'D', '5': 'E', '6': 'F' };
  if (numMap[clean]) return numMap[clean];

  if (['A', 'B', 'C', 'D', 'E', 'F'].includes(clean)) {
    return clean;
  }

  return clean;
}

// ── 7. PARSE HORIZONTAL & VERTICAL OPTIONS ──
export function extractOptionsFromBlock(blockText) {
  const options = [];

  // Look for options like:
  // (A) text  (B) text  (C) text  (D) text
  // or (a) text  (b) text
  // or (क) text  (ख) text
  // or 1) text   2) text
  // or A. text   B. text
  const optRegex = /(?:^|\s)(?:\(([A-Fa-f1-4क-घ])\)|\[([A-Fa-f1-4क-घ])\]|([A-Fa-f1-4क-घ])[\.\)])\s+([\s\S]*?)(?=(?:\s*(?:\([A-Fa-f1-4क-घ]\)|\[[A-Fa-f1-4क-घ]\]|[A-Fa-f1-4क-घ][\.\)])\s+)|(?:Ans(?:wer)?|उत्तर|Exp(?:lanation)?|व्याख्या|हल|Sol(?:ution)?)|$)/gi;

  let match;
  while ((match = optRegex.exec(blockText)) !== null) {
    const rawId = match[1] || match[2] || match[3];
    const text = (match[4] || '').trim();

    if (rawId && text) {
      const id = normalizeOptionLetter(rawId);
      if (!options.some(o => o.id === id)) {
        // Check if option contains bilingual split e.g. "English / हिन्दी"
        const biParts = text.split(/\s*(?:\/|\|)\s*(?=[\u0900-\u097F])/);
        let optText = text;
        let optTextHi = '';
        if (biParts.length === 2) {
          optText = biParts[0].trim();
          optTextHi = biParts[1].trim();
        } else if (/[\u0900-\u097F]/.test(text) && !/[a-zA-Z]/.test(text)) {
          optTextHi = text;
        }

        options.push({
          id,
          text: sanitizeMathFormulas(optText),
          textHi: sanitizeMathFormulas(optTextHi)
        });
      }
    }
  }

  options.sort((a, b) => a.id.localeCompare(b.id));
  return options;
}

// ── 8. BILINGUAL PROMPT DETECTOR ──
export function dissectBilingualPrompt(rawPrompt) {
  let textEn = '';
  let textHi = '';

  const clean = rawPrompt.trim();
  const lines = clean.split('\n').map(l => l.trim()).filter(Boolean);

  if (lines.length >= 2) {
    const hindiLines = [];
    const englishLines = [];

    for (const line of lines) {
      const hasDevanagari = /[\u0900-\u097F]/.test(line);
      const hasLatin = /[a-zA-Z]/.test(line);

      if (hasDevanagari && !hasLatin) {
        hindiLines.push(line);
      } else if (!hasDevanagari && hasLatin) {
        englishLines.push(line);
      } else if (hasDevanagari && hasLatin) {
        const devanagariCount = (line.match(/[\u0900-\u097F]/g) || []).length;
        const latinCount = (line.match(/[a-zA-Z]/g) || []).length;
        if (devanagariCount > latinCount) {
          hindiLines.push(line);
        } else {
          englishLines.push(line);
        }
      } else {
        if (englishLines.length > 0) englishLines.push(line);
        if (hindiLines.length > 0) hindiLines.push(line);
      }
    }

    if (englishLines.length > 0 && hindiLines.length > 0) {
      textEn = englishLines.join('\n').trim();
      textHi = hindiLines.join('\n').trim();
    }
  }

  if (!textEn && !textHi) {
    if (/[\u0900-\u097F]/.test(clean) && !/[a-zA-Z]/.test(clean)) {
      textHi = clean;
      textEn = clean;
    } else {
      textEn = clean;
    }
  } else if (!textEn && textHi) {
    textEn = textHi;
  }

  return {
    questionText: sanitizeMathFormulas(textEn),
    questionTextHi: sanitizeMathFormulas(textHi)
  };
}

// ── 9. STATEFUL QUESTION & SECTION PARSER ──
export function parseRawQuestionBlocks(text) {
  // Universal question header regex: matches Q.1, Q1., Question 1:, प्रश्न 1:, 1., 1), etc.
  const qHeaderRegex = /^\s*(?:(?:Q(?:uestion|ue)?|प्रश्न|प्र)\.?\s*(\d+)[\.\:\)\-]?|(\d+)[\.\:\)\-])\s+(.*)$/i;
  // Section header regex: matches SECTION A: Quantitative Aptitude, खण्ड - 1, etc.
  const secHeaderRegex = /^\s*(?:SECTION|PART|खण्ड|भाग)[\s\-–:]*([A-Za-z0-9IVX]+)?[\s\-–:]*([^\n\r]+)/i;

  const lines = text.split('\n');
  const questionBlocks = [];
  let currentBlock = null;
  let currentSection = 'General';

  for (const rawLine of lines) {
    const trimLine = rawLine.trim();
    if (!trimLine) {
      if (currentBlock) currentBlock.lines.push('');
      continue;
    }

    // Check for Section break
    const sMatch = trimLine.match(secHeaderRegex);
    if (sMatch) {
      currentSection = (sMatch[2] || sMatch[1] || 'Section').trim();
      continue;
    }

    // Check for Question start
    const qMatch = trimLine.match(qHeaderRegex);
    if (qMatch) {
      if (currentBlock) {
        questionBlocks.push(currentBlock);
      }
      const qNum = parseInt(qMatch[1] || qMatch[2], 10);
      currentBlock = {
        questionNumber: qNum,
        subjectName: currentSection,
        lines: [qMatch[3]]
      };
    } else if (currentBlock) {
      currentBlock.lines.push(rawLine);
    }
  }

  if (currentBlock) {
    questionBlocks.push(currentBlock);
  }

  // Now process each question block
  const parsedQuestions = [];

  for (let idx = 0; idx < questionBlocks.length; idx++) {
    const block = questionBlocks[idx];
    let fullBlockText = block.lines.join('\n').trim();

    // 1. Extract Inline Answer Key if present e.g. "Ans: B", "Answer: (C)", "उत्तर: (क)"
    let inlineAnswer = '';
    const ansMatch = fullBlockText.match(/(?:^|\n)\s*(?:Ans(?:wer)?|उत्तर|Correct\s*Option|Key)\s*[:=\-–]?\s*\(?([A-Fa-f1-4क-घ])\)?/i);
    if (ansMatch) {
      inlineAnswer = normalizeOptionLetter(ansMatch[1]);
      fullBlockText = fullBlockText.replace(ansMatch[0], '\n');
    }

    // 2. Extract Inline Explanation if present
    let inlineExplanation = '';
    let inlineExplanationHi = '';
    const expMatch = fullBlockText.match(/(?:^|\n)\s*(?:Exp(?:lanation)?|व्याख्या|Solution|Sol|हल)\s*[:=\-–]?\s*([\s\S]*)$/i);
    if (expMatch) {
      const rawExp = expMatch[1].trim();
      const expBilingual = dissectBilingualPrompt(rawExp);
      inlineExplanation = expBilingual.questionText;
      inlineExplanationHi = expBilingual.questionTextHi;
      fullBlockText = fullBlockText.substring(0, expMatch.index).trim();
    }

    // 3. Extract Options
    const options = extractOptionsFromBlock(fullBlockText);

    // 4. Extract Question Prompt
    let promptPart = fullBlockText;
    if (options.length >= 2) {
      const firstOptMatch = fullBlockText.match(/(?:^|\s)(?:\([A-Fa-f1-4क-घ]\)|\[[A-Fa-f1-4क-घ]\]|[A-Fa-f1-4क-घ][\.\)])\s+/i);
      if (firstOptMatch && firstOptMatch.index !== undefined) {
        promptPart = fullBlockText.substring(0, firstOptMatch.index).trim();
      }
    }

    // 5. Bilingual separation
    const { questionText, questionTextHi } = dissectBilingualPrompt(promptPart);

    // 6. Question type detection
    let questionType = 'single_choice';
    if (options.length === 0) {
      if (inlineAnswer && /^[+-]?\d+(?:\.\d+)?$/.test(inlineAnswer)) {
        questionType = 'numerical';
      } else {
        questionType = 'fill_blank';
      }
    } else if (/(?:match\s+the\s+following|list[\s\-]*i\b.*list[\s\-]*ii\b)/i.test(questionText)) {
      questionType = 'match_the_following';
    }

    // 7. Diagram / figure detection
    let diagramUrl = '';
    const imgMatch = promptPart.match(/!\[.*?\]\((https?:\/\/[^\s\)]+|\/[^\s\)]+)\)/i);
    if (imgMatch) {
      diagramUrl = imgMatch[1];
      questionType = 'diagram_based';
    }

    parsedQuestions.push({
      questionNumber: block.questionNumber || (idx + 1),
      questionText: questionText || `Question ${block.questionNumber || (idx + 1)}`,
      questionTextHi,
      questionType,
      options,
      correctAnswer: inlineAnswer,
      explanation: inlineExplanation,
      explanationHi: inlineExplanationHi,
      diagramUrl,
      subjectName: block.subjectName || 'General',
      rawBlock: fullBlockText
    });
  }

  return parsedQuestions;
}

// ── 10. MAIN DIGITIZER PIPELINE ──
export function digitizeAcademicPaper(fullText, options = {}) {
  const {
    defaultMarks = 2,
    defaultNegativeMarks = 0.50,
    targetSubject = 'General'
  } = options;

  const cleanText = (fullText || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  // Extract Metadata
  const meta = extractPaperMetadata(cleanText);
  if (!meta.positiveMarks) meta.positiveMarks = defaultMarks;
  if (!meta.negativeMarks) meta.negativeMarks = defaultNegativeMarks;

  // Separate main body from end answer key and solutions
  const { mainBody, answerKeyText, solutionsText } = splitPaperBodyAndAppendedKeys(cleanText);

  // Parse appended keys
  const endAnswerKeyMap = parseAnswerKeyMap(answerKeyText);
  const endSolutionsMap = parseSolutionsMap(solutionsText);

  // Parse questions
  const rawQuestions = parseRawQuestionBlocks(mainBody);

  // Reconcile and validate
  let validCount = 0;
  let missingAnswerCount = 0;
  let mathFormulaCount = 0;
  const detectedSectionSet = new Set();

  const finalQuestions = rawQuestions.map((q, idx) => {
    if (q.subjectName) detectedSectionSet.add(q.subjectName);

    let resolvedAnswer = q.correctAnswer;
    if (!resolvedAnswer && endAnswerKeyMap.has(q.questionNumber)) {
      resolvedAnswer = endAnswerKeyMap.get(q.questionNumber);
    }
    if (!resolvedAnswer && endAnswerKeyMap.has(idx + 1)) {
      resolvedAnswer = endAnswerKeyMap.get(idx + 1);
    }

    if (!resolvedAnswer) {
      if (q.options.length >= 2) {
        resolvedAnswer = q.options[0].id;
        missingAnswerCount++;
      } else {
        resolvedAnswer = 'A';
      }
    }

    let resolvedExplanation = q.explanation;
    if (!resolvedExplanation && endSolutionsMap.has(q.questionNumber)) {
      resolvedExplanation = endSolutionsMap.get(q.questionNumber);
    }
    if (!resolvedExplanation && endSolutionsMap.has(idx + 1)) {
      resolvedExplanation = endSolutionsMap.get(idx + 1);
    }
    if (!resolvedExplanation) {
      resolvedExplanation = 'Official answer verification. Refer to syllabus reference.';
    }

    const allText = `${q.questionText} ${q.questionTextHi} ${q.options.map(o => o.text).join(' ')} ${resolvedExplanation}`;
    const mathMatches = allText.match(/\$[^$]+\$|\\frac|\\sqrt/g);
    if (mathMatches) {
      mathFormulaCount += mathMatches.length;
    }

    const isValid = Boolean(q.questionText && (q.options.length >= 2 || q.questionType === 'numerical' || q.questionType === 'fill_blank'));
    if (isValid) validCount++;

    return {
      questionNumber: q.questionNumber,
      questionText: q.questionText,
      questionTextHi: q.questionTextHi || '',
      questionType: q.questionType,
      options: q.options,
      correctAnswer: resolvedAnswer,
      explanation: resolvedExplanation,
      explanationHi: q.explanationHi || '',
      diagramUrl: q.diagramUrl || '',
      subjectName: q.subjectName || targetSubject,
      positiveMarks: meta.positiveMarks,
      negativeMarks: meta.negativeMarks,
      difficulty: 'medium',
      isValid
    };
  });

  meta.detectedSections = Array.from(detectedSectionSet);

  return {
    meta: {
      title: meta.title || 'Digitized Exam Assessment Paper',
      durationMinutes: meta.durationMinutes || 60,
      totalMarks: meta.totalMarks || (finalQuestions.length * meta.positiveMarks),
      positiveMarks: meta.positiveMarks,
      negativeMarks: meta.negativeMarks,
      totalQuestions: finalQuestions.length,
      validQuestions: validCount,
      missingAnswerKeysAutoFilled: missingAnswerCount,
      detectedMathFormulas: mathFormulaCount,
      detectedSections: meta.detectedSections,
      hasAnswerKeyAppended: endAnswerKeyMap.size > 0,
      hasSolutionsAppended: endSolutionsMap.size > 0
    },
    questions: finalQuestions
  };
}
