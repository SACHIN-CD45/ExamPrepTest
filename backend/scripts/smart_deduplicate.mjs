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

async function smartDeduplicate() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('MongoDB Connected');

  const canonicalReasoningId = new mongoose.Types.ObjectId('6a958ea94ff059b27c5c6188');
  const dupReasoningId = new mongoose.Types.ObjectId('6a958f6f4ff059b27c5c6280');
  const canonicalReasoningChapId = new mongoose.Types.ObjectId('6a99b7606fb1ddcf41740271');
  const dupReasoningChapId = new mongoose.Types.ObjectId('6a99b7686fb1ddcf417402d2');

  const canonicalEnglishId = new mongoose.Types.ObjectId('6a958eaa4ff059b27c5c618c');
  const dupEnglishId = new mongoose.Types.ObjectId('6a9822c36a4c5ea7f66ad36f');
  const automatedSubjectIds = [
    new mongoose.Types.ObjectId('6a9b83d281be380d8c93712d'),
    new mongoose.Types.ObjectId('6a9b83fcf461233219e45f67'),
    new mongoose.Types.ObjectId('6a9b8a3908b137d6d7fd2426')
  ];

  console.log('\n--- 1. MERGING REASONING ---');
  // Re-point any tests, questions, notes pointing to dupReasoningChapId -> canonicalReasoningChapId
  await Test.updateMany({ chapterId: dupReasoningChapId }, { $set: { chapterId: canonicalReasoningChapId, subjectId: canonicalReasoningId } });
  await Question.updateMany({ chapterId: dupReasoningChapId }, { $set: { chapterId: canonicalReasoningChapId, subjectId: canonicalReasoningId } });
  await Note.updateMany({ chapterId: dupReasoningChapId }, { $set: { chapterId: canonicalReasoningChapId, subjectId: canonicalReasoningId } });
  
  // Re-point topics under duplicate reasoning chapter to canonical reasoning chapter if slug not already there
  const canonicalTopics = await Topic.find({ chapterId: canonicalReasoningChapId }).lean();
  const canonicalTopicSlugs = new Set(canonicalTopics.map(t => t.slug));
  const dupTopics = await Topic.find({ chapterId: dupReasoningChapId }).lean();
  for (const dt of dupTopics) {
    if (canonicalTopicSlugs.has(dt.slug)) {
      // Find the canonical topic with same slug
      const ct = canonicalTopics.find(t => t.slug === dt.slug);
      if (ct) {
        await Question.updateMany({ topicId: dt._id }, { $set: { topicId: ct._id, chapterId: canonicalReasoningChapId, subjectId: canonicalReasoningId } });
        await Test.updateMany({ topicId: dt._id }, { $set: { topicId: ct._id, chapterId: canonicalReasoningChapId, subjectId: canonicalReasoningId } });
      }
      await Topic.findByIdAndDelete(dt._id);
    } else {
      await Topic.findByIdAndUpdate(dt._id, { chapterId: canonicalReasoningChapId, subjectId: canonicalReasoningId });
    }
  }

  // Delete duplicate reasoning chapter
  await Chapter.findByIdAndDelete(dupReasoningChapId);
  console.log('Duplicate reasoning chapter deleted and topics merged.');

  // Migrate any remaining reasoning references
  await Exam.updateMany({ subjectIds: dupReasoningId }, { $addToSet: { subjectIds: canonicalReasoningId } });
  await Exam.updateMany({}, { $pull: { subjectIds: dupReasoningId } });
  await Exam.updateMany(
    { 'sections.subjectId': dupReasoningId },
    { $set: { 'sections.$[elem].subjectId': canonicalReasoningId } },
    { arrayFilters: [{ 'elem.subjectId': dupReasoningId }] }
  );
  await Test.updateMany({ subjectId: dupReasoningId }, { $set: { subjectId: canonicalReasoningId } });
  await Question.updateMany({ subjectId: dupReasoningId }, { $set: { subjectId: canonicalReasoningId } });
  await Note.updateMany({ subjectId: dupReasoningId }, { $set: { subjectId: canonicalReasoningId } });
  await Subject.findByIdAndDelete(dupReasoningId);
  console.log('Duplicate reasoning subject deleted and references migrated to canonical reasoning.');

  console.log('\n--- 2. MERGING ENGLISH ---');
  // Move chapters from dupEnglishId to canonicalEnglishId
  const engChaps = await Chapter.find({ subjectId: dupEnglishId });
  for (const ec of engChaps) {
    await Chapter.findByIdAndUpdate(ec._id, { subjectId: canonicalEnglishId });
    await Topic.updateMany({ chapterId: ec._id }, { $set: { subjectId: canonicalEnglishId } });
  }

  await Exam.updateMany({ subjectIds: dupEnglishId }, { $addToSet: { subjectIds: canonicalEnglishId } });
  await Exam.updateMany({}, { $pull: { subjectIds: dupEnglishId } });
  await Exam.updateMany(
    { 'sections.subjectId': dupEnglishId },
    { $set: { 'sections.$[elem].subjectId': canonicalEnglishId } },
    { arrayFilters: [{ 'elem.subjectId': dupEnglishId }] }
  );
  await Test.updateMany({ subjectId: dupEnglishId }, { $set: { subjectId: canonicalEnglishId } });
  await Question.updateMany({ subjectId: dupEnglishId }, { $set: { subjectId: canonicalEnglishId } });
  await Note.updateMany({ subjectId: dupEnglishId }, { $set: { subjectId: canonicalEnglishId } });
  await Subject.findByIdAndDelete(dupEnglishId);
  console.log('Duplicate english-comprehension deleted and chapters moved to canonical english.');

  console.log('\n--- 3. CLEANING AUTOMATED TEST JUNK SUBJECTS ---');
  for (const autoId of automatedSubjectIds) {
    const autoChaps = await Chapter.find({ subjectId: autoId });
    for (const ac of autoChaps) {
      await Topic.deleteMany({ chapterId: ac._id });
      await Chapter.findByIdAndDelete(ac._id);
    }
    await Exam.updateMany({}, { $pull: { subjectIds: autoId } });
    await Exam.updateMany(
      { 'sections.subjectId': autoId },
      { $set: { 'sections.$[elem].subjectId': canonicalEnglishId } },
      { arrayFilters: [{ 'elem.subjectId': autoId }] }
    );
    await Subject.findByIdAndDelete(autoId);
  }
  console.log('Automated test subjects deleted.');

  // 4. Verification
  const remainingSubs = await Subject.find({}).sort({ name: 1 }).lean();
  console.log(`\n=== All Clean Subjects in System (${remainingSubs.length}) ===`);
  remainingSubs.forEach(s => console.log(` - ${s.name} (${s.slug}) [${s._id}]`));

  await mongoose.disconnect();
  console.log('\nSystem audit & deduplication completed cleanly!');
}

smartDeduplicate().catch(console.error);
