import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

import { Exam } from '../models/Exam.js';
import { Subject } from '../models/Subject.js';
import { Test } from '../models/Test.js';
import { Question } from '../models/Question.js';
import { cacheEngine } from '../utils/cache.js';

async function main() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB Atlas...');

  // 1. Tag existing board tests
  const boardExams = await Exam.find({
    $or: [
      { slug: /cbse/i },
      { slug: /bseb/i },
      { slug: /bihar-board/i },
      { slug: /up-board/i },
      { slug: /icse/i }
    ]
  });

  const boardExamIds = boardExams.map(e => e._id);
  console.log(`Found ${boardExams.length} board exams in DB.`);

  for (const exam of boardExams) {
    let board = 'STATE_BOARD';
    if (/bseb|bihar/i.test(exam.slug || exam.name)) board = 'BSEB';
    else if (/cbse/i.test(exam.slug || exam.name)) board = 'CBSE';
    else if (/up-board|upmsp/i.test(exam.slug || exam.name)) board = 'UPMSP';
    else if (/icse/i.test(exam.slug || exam.name)) board = 'ICSE';

    let classLevel = 'Class 10';
    if (/12|inter|senior/i.test(exam.slug || exam.name)) classLevel = 'Class 12';

    const result = await Test.updateMany(
      { examId: exam._id },
      {
        $set: {
          type: 'sample_paper',
          isSamplePaper: true,
          board,
          classLevel
        }
      }
    );
    console.log(`Updated ${result.modifiedCount} tests for ${exam.name} -> board: ${board}, class: ${classLevel}`);
  }

  // Also tag tests where title contains 'मॉडल', 'Model Paper', or 'Sample Paper'
  const titleResult = await Test.updateMany(
    {
      $or: [
        { title: /मॉडल/i },
        { title: /Model Paper/i },
        { title: /Sample Paper/i }
      ]
    },
    {
      $set: {
        isSamplePaper: true
      }
    }
  );
  console.log(`Updated ${titleResult.modifiedCount} tests by title keywords.`);

  // 2. Check how many sample papers exist now
  const count = await Test.countDocuments({ isSamplePaper: true });
  console.log(`Total sample papers now tagged in database: ${count}`);

  // Flush Redis / memory cache
  await cacheEngine.flushAll();
  console.log('Flushed cacheEngine successfully.');

  await mongoose.disconnect();
  console.log('Done!');
}

main().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
