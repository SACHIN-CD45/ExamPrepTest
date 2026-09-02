import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { Test } from '../models/Test.js';
import { Question } from '../models/Question.js';
import { TestAttempt } from '../models/TestAttempt.js';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://zk6388502_db_user:gHei9psxxb0qoeJh@cluster0.y0qukn6.mongodb.net/ExamlynHub';

async function fullDatabaseSanitization() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB Atlas.');

    // 1. DEDUPLICATE TESTS BY TITLE
    const allTests = await Test.find().lean();
    console.log(`Total tests before cleanup: ${allTests.length}`);

    const seenTitles = new Map();
    let deletedTests = 0;

    for (const t of allTests) {
      const normalizedTitle = (t.title || '').trim().toLowerCase();
      if (!normalizedTitle) continue;

      if (seenTitles.has(normalizedTitle)) {
        console.log(`🗑️ Deleting duplicate test: "${t.title}" (ID: ${t._id})`);
        await Test.findByIdAndDelete(t._id);
        deletedTests++;
      } else {
        seenTitles.set(normalizedTitle, t._id);
        // Reset fake attempts to real counts
        const realAttemptsCount = await TestAttempt.countDocuments({ testId: String(t._id) });
        await Test.findByIdAndUpdate(t._id, {
          attemptsCount: realAttemptsCount,
          registeredCandidatesCount: 0
        });
      }
    }
    console.log(`✅ Removed ${deletedTests} duplicate tests.`);

    // 2. DEDUPLICATE QUESTIONS WITHIN EACH TEST SNAPSHOTS
    const updatedTests = await Test.find();
    for (const t of updatedTests) {
      if (t.questionSnapshots && t.questionSnapshots.length > 0) {
        const seenQTexts = new Set();
        const uniqueSnapshots = [];
        for (const snap of t.questionSnapshots) {
          const qText = (snap.questionText || snap.text || '').trim();
          if (!qText) continue;
          if (!seenQTexts.has(qText)) {
            seenQTexts.add(qText);
            uniqueSnapshots.push(snap);
          }
        }
        if (uniqueSnapshots.length !== t.questionSnapshots.length) {
          console.log(`Cleaned duplicate questions in test "${t.title}": reduced from ${t.questionSnapshots.length} to ${uniqueSnapshots.length}`);
          t.questionSnapshots = uniqueSnapshots;
          t.totalQuestions = uniqueSnapshots.length;
          await t.save();
        }
      }
    }

    console.log('🎉 Full Database Deduplication & Question Uniqueness Complete!');
    process.exit(0);
  } catch (err) {
    console.error('Error:', err);
    process.exit(1);
  }
}

fullDatabaseSanitization();
