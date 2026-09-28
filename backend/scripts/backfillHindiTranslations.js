import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { Question } from '../models/Question.js';
import { autoTranslateQuestion } from '../utils/autoTranslator.js';

dotenv.config({ path: './.env' });

async function run() {
  console.log('🔄 Connecting to MongoDB Atlas...');
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('✅ Connected to MongoDB.');

  const questionsWithoutHindi = await Question.find({
    $or: [
      { questionTextHi: { $exists: false } },
      { questionTextHi: '' },
      { questionTextHi: null }
    ]
  }).limit(100);

  console.log(`Found ${questionsWithoutHindi.length} questions without Hindi translation.`);

  let updatedCount = 0;
  for (const q of questionsWithoutHindi) {
    if (!q.questionText || !q.questionText.trim()) continue;
    try {
      const translated = await autoTranslateQuestion({
        questionText: q.questionText,
        options: q.options,
        explanation: q.explanation
      });

      await Question.findByIdAndUpdate(q._id, {
        questionTextHi: translated.questionTextHi,
        options: translated.options,
        explanationHi: translated.explanationHi
      });
      updatedCount++;
      console.log(`[${updatedCount}/${questionsWithoutHindi.length}] Translated: "${q.questionText.substring(0, 40)}..." -> "${translated.questionTextHi.substring(0, 40)}..."`);
    } catch (err) {
      console.error(`Error translating question ${q._id}:`, err.message);
    }
  }

  console.log(`🎉 Successfully backfilled Hindi translations for ${updatedCount} questions!`);
  await mongoose.disconnect();
  process.exit(0);
}

run().catch((err) => {
  console.error('Fatal backfill error:', err);
  process.exit(1);
});
