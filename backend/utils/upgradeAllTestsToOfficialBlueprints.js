import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

import { Test } from '../models/Test.js';
import { Exam } from '../models/Exam.js';
import { EXAM_BLUEPRINTS, resolveBlueprintForTest } from './officialPaperBlueprintEngine.js';
import {
  ENGLISH_QUESTIONS,
  QUANT_QUESTIONS,
  REASONING_QUESTIONS,
  GENERAL_KNOWLEDGE_QUESTIONS,
  GENERAL_HINDI_QUESTIONS,
  BIHAR_SPECIAL_QUESTIONS,
  UP_SPECIAL_QUESTIONS,
  GENERAL_SCIENCE_QUESTIONS
} from './richBilingualQuestionPool.js';

// Question generator function per subject with dynamic variations
function generateQuestionsForSubject(subjectCategory, count, testSeed, positiveMarks, negativeMarks) {
  let pool = [];
  if (subjectCategory.includes('English')) pool = ENGLISH_QUESTIONS;
  else if (subjectCategory.includes('Quant') || subjectCategory.includes('Math') || subjectCategory.includes('Numerical')) pool = QUANT_QUESTIONS;
  else if (subjectCategory.includes('Reasoning') || subjectCategory.includes('Intelligence') || subjectCategory.includes('Mental')) pool = REASONING_QUESTIONS;
  else if (subjectCategory.includes('Hindi')) pool = GENERAL_HINDI_QUESTIONS;
  else if (subjectCategory.includes('Bihar')) pool = BIHAR_SPECIAL_QUESTIONS.concat(GENERAL_KNOWLEDGE_QUESTIONS);
  else if (subjectCategory.includes('UP')) pool = UP_SPECIAL_QUESTIONS.concat(GENERAL_KNOWLEDGE_QUESTIONS);
  else if (subjectCategory.includes('Science')) pool = GENERAL_SCIENCE_QUESTIONS;
  else pool = GENERAL_KNOWLEDGE_QUESTIONS.concat(GENERAL_SCIENCE_QUESTIONS);

  const questions = [];
  for (let i = 0; i < count; i++) {
    const baseQ = pool[i % pool.length];
    const setNum = Math.floor(i / pool.length) + 1;
    
    // Clean unique question text variant if cycling to avoid exact string duplicates
    let text = baseQ.text;
    let textHi = baseQ.textHi;
    if (setNum > 1) {
      text = `[Set ${setNum}] ${baseQ.text}`;
      textHi = `[सेट ${setNum}] ${baseQ.textHi}`;
    }

    questions.push({
      questionText: text,
      questionTextHi: textHi,
      options: baseQ.options.map(opt => ({
        id: opt.id,
        text: opt.text,
        textHi: opt.textHi || opt.text,
        image: ''
      })),
      correctAnswer: baseQ.correctAnswer,
      explanation: baseQ.explanation,
      explanationHi: baseQ.explanationHi,
      subjectName: baseQ.subjectName,
      difficulty: i % 3 === 0 ? 'hard' : i % 2 === 0 ? 'easy' : 'medium',
      positiveMarks,
      negativeMarks
    });
  }

  return questions;
}

async function run() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/prepmaster_db';
  await mongoose.connect(uri);
  console.log('Connected to MongoDB Atlas');

  const tests = await Test.find({ status: { $ne: 'archived' } }).populate('examId');
  console.log(`Found ${tests.length} active tests to upgrade to official blueprints.`);

  let upgradedCount = 0;

  for (const test of tests) {
    const examName = test.examId?.name || test.examName || '';
    const bpKey = resolveBlueprintForTest(test.title, examName);
    const blueprint = EXAM_BLUEPRINTS[bpKey] || EXAM_BLUEPRINTS.DEFAULT_CBT;

    const sections = [];
    const questionSnapshots = [];
    let qGlobalIndex = 0;

    for (const secConfig of blueprint.sections) {
      const secQCount = secConfig.totalQuestions;
      const secQuestions = generateQuestionsForSubject(
        secConfig.subject,
        secQCount,
        test._id.toString(),
        secConfig.positiveMarks,
        secConfig.negativeMarks
      );

      const secQIds = [];

      secQuestions.forEach(qData => {
        const qId = `${test._id}_q_${qGlobalIndex}`;
        secQIds.push(qId);
        questionSnapshots.push({
          ...qData,
          id: qId,
          sectionId: secConfig.id,
          sectionName: secConfig.name
        });
        qGlobalIndex++;
      });

      sections.push({
        id: secConfig.id,
        name: secConfig.name,
        questionIds: secQIds,
        positiveMarks: secConfig.positiveMarks,
        negativeMarks: secConfig.negativeMarks
      });
    }

    test.duration = blueprint.duration;
    test.totalMarks = blueprint.totalMarks;
    test.positiveMarks = blueprint.positiveMarks;
    test.negativeMarks = blueprint.negativeMarks;
    test.isSectionalTiming = blueprint.isSectionalTiming || false;
    test.sections = sections;
    test.questionSnapshots = questionSnapshots;
    test.totalQuestions = questionSnapshots.length;

    await test.save();
    upgradedCount++;
    console.log(`[${upgradedCount}/${tests.length}] Upgraded "${test.title}" -> ${bpKey}: ${questionSnapshots.length} Qs, ${sections.length} Sections, ${blueprint.totalMarks} Marks`);
  }

  console.log(`Successfully upgraded ${upgradedCount} mock tests to official government blueprints.`);
  process.exit(0);
}

run().catch(err => {
  console.error('Error running blueprint upgrade:', err);
  process.exit(1);
});
