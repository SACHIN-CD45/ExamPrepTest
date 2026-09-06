import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

import { Subject } from '../models/Subject.js';
import { Chapter } from '../models/Chapter.js';
import { Topic } from '../models/Topic.js';
import { Exam } from '../models/Exam.js';
import { Test } from '../models/Test.js';
import { Question } from '../models/Question.js';
import { Note } from '../models/Note.js';

async function mergeDuplicateSubjects() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('MongoDB Connected');

  // Define canonical mappings
  // Reasoning:
  const canonicalReasoningId = new mongoose.Types.ObjectId('6a958ea94ff059b27c5c6188');
  const dupReasoningIds = [new mongoose.Types.ObjectId('6a958f6f4ff059b27c5c6280')];

  // English:
  const canonicalEnglishId = new mongoose.Types.ObjectId('6a958eaa4ff059b27c5c618c');
  const dupEnglishIds = [
    new mongoose.Types.ObjectId('6a9822c36a4c5ea7f66ad36f'),
    new mongoose.Types.ObjectId('6a9b83d281be380d8c93712d'),
    new mongoose.Types.ObjectId('6a9b83fcf461233219e45f67'),
    new mongoose.Types.ObjectId('6a9b8a3908b137d6d7fd2426')
  ];

  async function merge(canonicalId, dupIds, label) {
    console.log(`\n=== Merging for ${label} into ${canonicalId} ===`);
    for (const dupId of dupIds) {
      const dupSub = await Subject.findById(dupId);
      if (!dupSub) {
        console.log(`Duplicate subject ${dupId} not found, skipping.`);
        continue;
      }
      console.log(`Processing duplicate subject: "${dupSub.name}" (${dupSub.slug}) [${dupId}]`);

      // 1. Chapters
      const chapRes = await Chapter.updateMany({ subjectId: dupId }, { $set: { subjectId: canonicalId } });
      console.log(` - Chapters updated: ${chapRes.modifiedCount}`);

      // 2. Topics
      const topicRes = await Topic.updateMany({ subjectId: dupId }, { $set: { subjectId: canonicalId } });
      console.log(` - Topics updated: ${topicRes.modifiedCount}`);

      // 3. Exams subjectIds & sections
      await Exam.updateMany(
        { subjectIds: dupId },
        { $addToSet: { subjectIds: canonicalId } }
      );
      await Exam.updateMany(
        {},
        { $pull: { subjectIds: dupId } }
      );
      const examSecRes = await Exam.updateMany(
        { 'sections.subjectId': dupId },
        { $set: { 'sections.$[elem].subjectId': canonicalId } },
        { arrayFilters: [{ 'elem.subjectId': dupId }] }
      );
      console.log(` - Exam sections updated: ${examSecRes.modifiedCount}`);

      // 4. Tests
      const testRes = await Test.updateMany({ subjectId: dupId }, { $set: { subjectId: canonicalId } });
      const testSecRes = await Test.updateMany(
        { 'sections.subjectId': dupId },
        { $set: { 'sections.$[elem].subjectId': canonicalId } },
        { arrayFilters: [{ 'elem.subjectId': dupId }] }
      );
      console.log(` - Tests updated: ${testRes.modifiedCount} (sections: ${testSecRes.modifiedCount})`);

      // 5. Questions
      const qRes = await Question.updateMany({ subjectId: dupId }, { $set: { subjectId: canonicalId } });
      console.log(` - Questions updated: ${qRes.modifiedCount}`);

      // 6. Notes
      const noteRes = await Note.updateMany({ subjectId: dupId }, { $set: { subjectId: canonicalId } });
      console.log(` - Notes updated: ${noteRes.modifiedCount}`);

      // 7. Delete duplicate subject
      await Subject.findByIdAndDelete(dupId);
      console.log(` - Deleted duplicate subject: ${dupId}`);
    }
  }

  await merge(canonicalReasoningId, dupReasoningIds, 'Reasoning');
  await merge(canonicalEnglishId, dupEnglishIds, 'English');

  // Verify remaining subjects
  const remainingSubjects = await Subject.find({}).sort({ name: 1 }).lean();
  console.log(`\n=== Verification: Remaining Clean Subjects in DB: ${remainingSubjects.length} ===`);
  remainingSubjects.forEach(s => console.log(` - "${s.name}" (slug: ${s.slug}) [${s._id}]`));

  await mongoose.disconnect();
  console.log('\nSubject deduplication finished successfully!');
}

mergeDuplicateSubjects().catch(console.error);
