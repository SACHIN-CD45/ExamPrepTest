export interface ParsedQuestion {
  questionNumber?: number;
  questionText: string;
  options: Array<{ id: string; text: string }>;
  correctAnswer: string;
  explanation: string;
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
    } else if (Array.isArray(data.sections)) {
      qArray = data.sections.flatMap((s: any) => s.questions || []);
    } else if (data.question || data.questionText || data.question_text) {
      qArray = [data];
    }
  }

  if (!Array.isArray(qArray) || qArray.length === 0) return [];

  return qArray.map((q: any, idx: number) => {
    const qNum = Number(q.question_number || q.questionNumber || q.qNum || idx + 1);
    const rawPrompt = String(q.question || q.questionText || q.question_text || q.prompt || '').trim();

    // Attach reading comprehension passage or puzzle info if provided
    let fullQuestionText = rawPrompt;
    if (q.passage && !fullQuestionText.includes(String(q.passage).substring(0, 30))) {
      fullQuestionText = `[Reading Comprehension / Passage]\n${String(q.passage).trim()}\n\n${fullQuestionText}`;
    } else if (q.puzzle_info && !fullQuestionText.includes(String(q.puzzle_info).substring(0, 30))) {
      fullQuestionText = `[Information / Puzzle]\n${String(q.puzzle_info).trim()}\n\n${fullQuestionText}`;
    }

    // Extract options (support both { A: '...', B: '...' } and [ { id: 'A', text: '...' } ] and [ 'opt 1', 'opt 2' ])
    let options: Array<{ id: string; text: string }> = [];

    if (q.options && typeof q.options === 'object' && !Array.isArray(q.options)) {
      options = Object.entries(q.options).map(([key, val]) => ({
        id: String(key).toUpperCase().trim(),
        text: String(val).trim()
      })).sort((a, b) => a.id.localeCompare(b.id));
    } else if (Array.isArray(q.options)) {
      options = q.options.map((opt: any, oIdx: number) => {
        const fallbackLetter = ['A', 'B', 'C', 'D', 'E', 'F'][oIdx] || 'A';
        if (typeof opt === 'object' && opt !== null) {
          return {
            id: String(opt.id || opt.option || opt.key || fallbackLetter).toUpperCase().trim(),
            text: String(opt.text || opt.value || opt.optionText || '').trim()
          };
        }
        return {
          id: fallbackLetter,
          text: String(opt).trim()
        };
      });
    }

    // Extract correct answer
    const rawAns = q.correct_option || q.correctOption || q.correct_answer || q.correctAnswer || q.answer || q.ans || '';
    let correctAnswer = String(rawAns).toUpperCase().trim();

    // In case correct answer was given as full text instead of letter, match it to option id
    if (correctAnswer.length > 1 && !['A', 'B', 'C', 'D', 'E', 'F'].includes(correctAnswer)) {
      const match = options.find(o => o.text.toLowerCase() === correctAnswer.toLowerCase());
      if (match) correctAnswer = match.id;
    }

    // Extract explanation
    const explanation = String(q.explanation || q.solution || q.soln || q.exp || 'Analytical step-by-step logic provided.').trim();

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
    } else if (options.length < 2) {
      isValid = false;
      error = `Only ${options.length} options found. At least 2 options required.`;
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
      options,
      correctAnswer,
      explanation,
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
