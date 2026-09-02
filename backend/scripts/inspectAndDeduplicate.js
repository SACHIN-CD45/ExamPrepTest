import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { Test } from '../models/Test.js';
import { Question } from '../models/Question.js';
import { TestAttempt } from '../models/TestAttempt.js';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/prepmaster_db';

async function inspectAndClean() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB.');

    // 1. Check real attempts count per test
    const allTests = await Test.find().lean();
    console.log(`Total tests in DB: ${allTests.length}`);

    // Map attempts per test
    const realAttempts = await TestAttempt.find().select('testId score userId').lean();
    console.log(`Total real attempts in DB: ${realAttempts.length}`);

    const attemptCountMap = {};
    for (const att of realAttempts) {
      const tid = String(att.testId);
      attemptCountMap[tid] = (attemptCountMap[tid] || 0) + 1;
    }

    // 2. Remove duplicate tests with same/identical titles
    const seenTitles = new Map();
    let duplicateTestsRemoved = 0;

    for (const t of allTests) {
      const cleanTitle = (t.title || '').trim().toLowerCase();
      if (!cleanTitle) continue;

      if (seenTitles.has(cleanTitle)) {
        // Remove duplicate test
        const originalId = seenTitles.get(cleanTitle);
        console.log(`Removing duplicate test "${t.title}" (ID: ${t._id}) in favor of ${originalId}`);
        await Test.findByIdAndDelete(t._id);
        duplicateTestsRemoved++;
      } else {
        seenTitles.set(cleanTitle, t._id);
        // Ensure attemptsCount matches EXACT real attempts
        const realCount = attemptCountMap[String(t._id)] || 0;
        await Test.findByIdAndUpdate(t._id, {
          attemptsCount: realCount,
          registeredCandidatesCount: 0
        });
      }
    }
    console.log(`✅ Removed ${duplicateTestsRemoved} duplicate tests.`);

    // 3. Check and Deduplicate Questions
    const allQuestions = await Question.find().lean();
    console.log(`Total questions in DB: ${allQuestions.length}`);

    const seenQuestionTexts = new Map();
    let duplicateQuestionsRemoved = 0;

    for (const q of allQuestions) {
      const cleanText = (q.questionText || q.text || '').trim().toLowerCase();
      if (!cleanText) continue;

      if (seenQuestionTexts.has(cleanText)) {
        console.log(`Removing duplicate question (ID: ${q._id})`);
        await Question.findByIdAndDelete(q._id);
        duplicateQuestionsRemoved++;
      } else {
        seenQuestionTexts.set(cleanText, q._id);
      }
    }
    console.log(`✅ Removed ${duplicateQuestionsRemoved} duplicate questions.`);

    console.log('🎉 Database Cleanup & Real Count Sanitization Complete!');
    process.exit(0);
  } catch (err) {
    console.error('Error during cleanup:', err);
    process.exit(1);
  }
}

inspectAndClean();
