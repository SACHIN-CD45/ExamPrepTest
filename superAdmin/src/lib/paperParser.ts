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
 * Intelligent Question Paper Regex Tokenizer
 * Parses raw exam papers formatted in Word, Markdown, Text, or PDF exports.
 * Supports patterns like:
 * 1. Question text
 * A. Option 1 / (A) Option 1 / A) Option 1
 * B. Option 2
 * C. Option 3
 * D. Option 4
 * Ans: B / Answer: B / Correct: B
 * Explanation: Solution logic...
 */
export function parseRawExamPaper(rawText: string, defaultSubject: string = 'General'): ParsedQuestion[] {
  if (!rawText || !rawText.trim()) return [];

  const parsedQuestions: ParsedQuestion[] = [];
  
  // Split raw text by question number boundaries (e.g., "1.", "Q1.", "Question 1:", "1)")
  const rawBlocks = rawText.split(/(?:^|\n)(?:Q\.?\s*|\bQuestion\s*|(?=\d+[\.\)\:]\s+))(\d+)[\.\)\:]\s+/i);

  if (rawBlocks.length <= 1) {
    // Fallback: split by double newlines if no question numbering is found
    const paragraphs = rawText.split(/\n\s*\n/);
    paragraphs.forEach((p, idx) => {
      const q = parseSingleBlock(p, idx + 1, defaultSubject);
      if (q) parsedQuestions.push(q);
    });
    return parsedQuestions;
  }

  for (let i = 1; i < rawBlocks.length; i += 2) {
    const qNum = parseInt(rawBlocks[i], 10);
    const blockContent = rawBlocks[i + 1] || '';
    const q = parseSingleBlock(blockContent, qNum, defaultSubject);
    if (q) parsedQuestions.push(q);
  }

  return parsedQuestions;
}

function parseSingleBlock(blockText: string, qNum: number, defaultSubject: string): ParsedQuestion | null {
  const text = blockText.trim();
  if (!text) return null;

  // Extract Correct Answer
  const ansMatch = text.match(/(?:Ans(?:wer)?|Correct(?:\s*Option)?|Key)[\s\:\-]+([A-D])/i);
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

  // Extract Options (A, B, C, D)
  const optionRegex = /(?:^|\n)\s*(?:\(?([A-D])\)|\b([A-D])[\.\:\-])\s+([\s\S]*?)(?=(?:^|\n)\s*(?:\(?[A-D]\)|\b[A-D][\.\:\-])|$)/gi;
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
    error = 'Correct answer key (Ans: A/B/C/D) missing';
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
    error
  };
}
