import dotenv from 'dotenv';
dotenv.config();
import mongoose from 'mongoose';
import { Test } from '../models/Test.js';

async function verify() {
  await mongoose.connect(process.env.MONGODB_URI);
  const test = await Test.findOne({ 'questionSnapshots.0': { $exists: true } }).lean();
  console.log('Selected Test:', test.title);
  console.log('Total snapshots:', test.questionSnapshots.length);

  const q0 = test.questionSnapshots[0];
  const q1 = test.questionSnapshots[1];
  console.log('Q0 Correct Answer:', q0.correctAnswer);
  console.log('Q1 Correct Answer:', q1.correctAnswer);

  const answers = {};
  // Q0: Candidate answers correctly
  answers[`${test._id}_q_0`] = { selectedOptionId: q0.correctAnswer };
  // Q1: Candidate answers wrong
  answers[`${test._id}_q_1`] = { selectedOptionId: q1.correctAnswer === 'A' ? 'B' : 'A' };
  // Remaining questions skipped

  const evaluatedAnswers = {};
  let score = 0;
  let correctCount = 0;
  let wrongCount = 0;
  let skippedCount = 0;
  const posMarks = test.positiveMarks || 2;
  const negMarks = test.negativeMarks || 0.5;

  test.questionSnapshots.forEach((q, idx) => {
    const possibleKeys = [
      q.id ? String(q.id) : null,
      `${test._id}_q_${idx}`,
      q.questionId ? String(q.questionId) : null,
      q._id ? String(q._id) : null,
      `q_${idx}`,
      String(idx)
    ].filter(Boolean);

    let studentAns = {};
    for (const key of possibleKeys) {
      if (answers[key] !== undefined && answers[key] !== null) {
        studentAns = answers[key];
        break;
      }
    }

    let rawSelected = null;
    if (typeof studentAns === 'string') rawSelected = studentAns;
    else if (studentAns && typeof studentAns === 'object') {
      rawSelected = studentAns.selectedOptionId || studentAns.chosenOption || studentAns.selectedOption || null;
    }
    const chosenOption = rawSelected ? String(rawSelected).toUpperCase().trim() : null;
    const qId = String(q.id || q.questionId || q._id || `${test._id}_q_${idx}`);

    const rawCorrect = q.correctAnswer;
    const validAnswerLetters = ['A', 'B', 'C', 'D', 'E', 'F'];
    const normalizedCorrect = rawCorrect ? String(rawCorrect).toUpperCase().trim() : null;
    const hasValidCorrectAnswer = normalizedCorrect && validAnswerLetters.includes(normalizedCorrect);

    if (!hasValidCorrectAnswer) {
      skippedCount++;
      return;
    }

    const correctKey = normalizedCorrect;
    let isCorrect = false;
    let isSkipped = true;
    let marksAwarded = 0;

    if (chosenOption) {
      isSkipped = false;
      if (chosenOption === correctKey) {
        isCorrect = true;
        correctCount++;
        marksAwarded = posMarks;
        score += posMarks;
      } else {
        wrongCount++;
        marksAwarded = -negMarks;
        score -= negMarks;
      }
    } else {
      skippedCount++;
    }

    evaluatedAnswers[qId] = {
      questionId: qId,
      correctAnswer: correctKey,
      chosenOption,
      isCorrect,
      isSkipped,
      marksAwarded,
      explanation: q.explanation || '',
      explanationHi: q.explanationHi || ''
    };
  });

  console.log('\n--- VERIFICATION METRICS ---');
  console.log('Correct Count:', correctCount, '(Expected: 1)');
  console.log('Wrong Count:', wrongCount, '(Expected: 1)');
  console.log('Skipped Count:', skippedCount, '(Expected:', test.questionSnapshots.length - 2, ')');
  console.log('Total Score:', score, '(Expected:', posMarks - negMarks, ')');
  
  const firstEval = Object.values(evaluatedAnswers)[0];
  console.log('\n--- FIRST EVALUATED QUESTION ---');
  console.log('Has Explanation:', Boolean(firstEval.explanation));
  console.log('Explanation snippet:', firstEval.explanation.substring(0, 50) + '...');
  console.log('isCorrect:', firstEval.isCorrect);

  if (correctCount === 1 && wrongCount === 1 && Math.abs(score - (posMarks - negMarks)) < 0.001 && firstEval.explanation) {
    console.log('\n>>> SUCCESS: ALL AUTHORITATIVE SCORING & EXPLANATION CHECKS PASSED <<<');
  } else {
    console.log('\n>>> FAIL: Scoring did not match expected values <<<');
    process.exit(1);
  }

  await mongoose.disconnect();
}

verify().catch((err) => {
  console.error(err);
  process.exit(1);
});
