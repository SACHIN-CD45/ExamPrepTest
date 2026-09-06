import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

import { Chapter } from '../models/Chapter.js';
import { Topic } from '../models/Topic.js';

await mongoose.connect(process.env.MONGODB_URI);

const chaps = await Chapter.find({ subjectId: { $in: ['6a958ea94ff059b27c5c6188', '6a958f6f4ff059b27c5c6280', '6a958eaa4ff059b27c5c618c', '6a9822c36a4c5ea7f66ad36f', '6a9b83d281be380d8c93712d', '6a9b83fcf461233219e45f67'] } }).lean();

console.log('Chapters found:');
for (const c of chaps) {
  const topics = await Topic.find({ chapterId: c._id }).lean();
  console.log(`Chapter: [${c._id}] "${c.name}" (slug: ${c.slug}), subjectId: ${c.subjectId}, topics: ${topics.length}`);
  topics.forEach(t => console.log(`   - Topic: [${t._id}] "${t.name}" (slug: ${t.slug})`));
}

await mongoose.disconnect();
