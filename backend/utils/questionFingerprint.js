import crypto from 'crypto';
import { Question } from '../models/Question.js';

/**
 * Normalizes string by trimming, removing excessive whitespaces and punctuation
 */
export function normalizeText(text = '') {
  return String(text)
    .toLowerCase()
    .replace(/<[^>]*>/g, '') // remove HTML tags if any
    .replace(/[^\w\s\u0900-\u097F]/gi, '') // preserve alphanumeric & Devanagari Unicode
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Computes exact SHA-256 fingerprint from Question Type, Normalized Text, Normalized Options, and Correct Answer
 */
export function computeExactFingerprint(q) {
  const normText = normalizeText(q.questionText || q.question || q.prompt || '');
  const normType = String(q.questionType || 'single_choice').toLowerCase().trim();
  const normAns = String(q.correctAnswer || q.correct_option || 'A').toUpperCase().trim();
  
  const rawOpts = Array.isArray(q.options) 
    ? q.options 
    : (q.options && typeof q.options === 'object' ? Object.values(q.options) : []);
  
  const normOpts = rawOpts
    .map(opt => normalizeText(typeof opt === 'object' ? (opt.text || '') : String(opt || '')))
    .sort()
    .join('||');

  return crypto.createHash('sha256')
    .update(`${normType}:::${normText}:::${normOpts}:::${normAns}`)
    .digest('hex');
}

/**
 * Computes fuzzy text fingerprint (for possible duplicate detection)
 */
export function computeFuzzyTextFingerprint(q) {
  const normText = normalizeText(q.questionText || q.question || q.prompt || '');
  return crypto.createHash('sha256')
    .update(normText)
    .digest('hex');
}

/**
 * Validates and classifies an array of questions against the existing Question Bank.
 * Returns questions decorated with duplicateStatus: 'EXACT_DUPLICATE' | 'POSSIBLE_DUPLICATE' | 'UNIQUE'
 */
export async function checkQuestionDuplicates(questions = []) {
  if (!Array.isArray(questions) || questions.length === 0) return [];

  // Compute fingerprints for incoming questions
  const decorated = questions.map(q => {
    return {
      ...q,
      exactFingerprint: computeExactFingerprint(q),
      fuzzyFingerprint: computeFuzzyTextFingerprint(q),
      duplicateStatus: 'UNIQUE',
      existingQuestionId: null
    };
  });

  // Extract non-empty text samples to query existing questions
  const sampleTexts = decorated
    .map(q => (q.questionText || q.question || '').substring(0, 60).trim())
    .filter(t => t.length >= 10);

  if (sampleTexts.length === 0) return decorated;

  // Search existing questions with potential text matches
  const potentialMatches = await Question.find({
    $or: sampleTexts.map(t => ({
      questionText: { $regex: escapeRegex(t.substring(0, 30)), $options: 'i' }
    }))
  }).select('_id questionText options correctAnswer questionType').lean();

  if (!potentialMatches || potentialMatches.length === 0) return decorated;

  // Build lookup maps for existing questions
  const existingExactMap = new Map();
  const existingFuzzyMap = new Map();

  for (const eq of potentialMatches) {
    const exFp = computeExactFingerprint(eq);
    const fzFp = computeFuzzyTextFingerprint(eq);
    existingExactMap.set(exFp, eq._id);
    if (!existingFuzzyMap.has(fzFp)) {
      existingFuzzyMap.set(fzFp, eq._id);
    }
  }

  // Tag incoming questions
  return decorated.map(q => {
    if (existingExactMap.has(q.exactFingerprint)) {
      return {
        ...q,
        duplicateStatus: 'EXACT_DUPLICATE',
        existingQuestionId: existingExactMap.get(q.exactFingerprint)
      };
    } else if (existingFuzzyMap.has(q.fuzzyFingerprint)) {
      return {
        ...q,
        duplicateStatus: 'POSSIBLE_DUPLICATE',
        existingQuestionId: existingFuzzyMap.get(q.fuzzyFingerprint)
      };
    }
    return {
      ...q,
      duplicateStatus: 'UNIQUE'
    };
  });
}

function escapeRegex(text) {
  return text.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
}
