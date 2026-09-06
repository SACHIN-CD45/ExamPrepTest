import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

import { Subject } from '../models/Subject.js';
import { Chapter } from '../models/Chapter.js';
import { Topic } from '../models/Topic.js';
import { Exam } from '../models/Exam.js';
import { Test } from '../models/Test.js';
import { Question } from '../models/Question.js';

async function checkSubjectRefs() {
  await mongoose.connect(process.env.MONGODB_URI);

  const targetIds = [
    '6a958f6f4ff059b27c5c6280', // duplicate reasoning
    '6a9822c36a4c5ea7f66ad36f', // duplicate english
    '6a9b83d281be380d8c93712d', // automated 0931
    '6a9b83fcf461233219e45f67', // automated 3272
    '6a9b8a3908b137d6d7fd2426'  // english-language-1
  ];

  for (const id of targetIds) {
    const s = await Subject.findById(id);
    console.log(`\n--- Subject: ${s?.name} (${s?.slug}) [${id}] ---`);
    const chapters = await Chapter.countDocuments({ subjectId: id });
    const topics = await Topic.countDocuments({ subjectId: id });
    const exams = await Exam.find({
      $or: [{ subjectIds: id }, { 'sections.subjectId': id }]
    }, { name: 1 });
    const tests = await Test.countDocuments({
      $or: [{ subjectId: id }, { 'sections.subjectId': id }]
    });
    const questions = await Question.countDocuments({ subjectId: id });

    console.log({ chapters, topics, exams: exams.map(e => e.name), tests, questions });
  }

  // Also check the PRIMARY reasoning and english subjects
  const primaryIds = [
    '6a958ea94ff059b27c5c6188', // primary reasoning
    '6a958eaa4ff059b27c5c618c'  // primary english
  ];
  for (const id of primaryIds) {
    const s = await Subject.findById(id);
    console.log(`\n--- PRIMARY Subject: ${s?.name} (${s?.slug}) [${id}] ---`);
    const chapters = await Chapter.countDocuments({ subjectId: id });
    const topics = await Topic.countDocuments({ subjectId: id });
    const exams = await Exam.find({
      $or: [{ subjectIds: id }, { 'sections.subjectId': id }]
    }, { name: 1 });
    const tests = await Test.countDocuments({
      $or: [{ subjectId: id }, { 'sections.subjectId': id }]
    });
    const questions = await Question.countDocuments({ subjectId: id });

    console.log({ chapters, topics, exams: exams.map(e => e.name), tests, questions });
  }

  await mongoose.disconnect();
}

checkSubjectRefs().catch(console.error);
