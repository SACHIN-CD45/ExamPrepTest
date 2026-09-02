import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { Test } from '../models/Test.js';
import { TestAttempt } from '../models/TestAttempt.js';
import { cacheEngine } from '../utils/cache.js';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://zk6388502_db_user:gHei9psxxb0qoeJh@cluster0.y0qukn6.mongodb.net/ExamlynHub';

async function resetAllToRealCounts() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB Atlas.');

    // Count true attempts per test
    const attempts = await TestAttempt.find().select('testId').lean();
    const countMap = {};
    for (const a of attempts) {
      const tid = String(a.testId);
      countMap[tid] = (countMap[tid] || 0) + 1;
    }

    const tests = await Test.find();
    for (const t of tests) {
      const realCount = countMap[String(t._id)] || 0;
      t.attemptsCount = realCount;
      t.registeredCandidatesCount = 0;
      await t.save();
    }

    // Flush in-memory cache
    cacheEngine.flush();
    console.log(`✅ Successfully reset ${tests.length} tests to strictly genuine candidate counts (0 or real DB count) and flushed cache.`);
    process.exit(0);
  } catch (err) {
    console.error('Error:', err);
    process.exit(1);
  }
}

resetAllToRealCounts();
