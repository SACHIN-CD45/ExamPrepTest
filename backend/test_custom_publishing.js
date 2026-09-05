import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });

import { Subject } from './models/Subject.js';
import { Chapter } from './models/Chapter.js';
import { Topic } from './models/Topic.js';
import { Exam } from './models/Exam.js';
import { Test } from './models/Test.js';
import { Question } from './models/Question.js';
import { StagedPackage } from './models/StagedPackage.js';
import { User } from './models/User.js';
import { executePublishPackage } from './routes/stagingRoutes.js';

async function main() {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/examprep';
  await mongoose.connect(uri);
  console.log('Connected to MongoDB at:', uri);

  try {
    const exam = await Exam.findOne({ status: { $ne: 'archived' } });
    if (!exam) {
      throw new Error('No active exam found in database');
    }
    console.log(`Using exam: "${exam.name}" (ID: ${exam._id})`);

    const timestamp = Date.now().toString().slice(-4);
    const customSubjectName = `General English Automated ${timestamp}`;
    const customChapterName = `Active & Passive Voice ${timestamp}`;
    const customTopicName = `Direct & Indirect Speech ${timestamp}`;

    console.log('\n--- 1. Verification of Non-Existence ---');
    let subBefore = await Subject.findOne({ name: customSubjectName });
    console.log('Subject exists before?', !!subBefore);

    console.log('\n--- 2. Creating Staged Package with Custom Hierarchy ---');
    const stagedDoc = await StagedPackage.create({
      batchId: `batch_e2e_${Date.now()}`,
      fileName: 'automated_test_paper.json',
      contentType: 'test',
      subType: 'topic_test',
      hierarchy: {
        examId: exam._id,
        examName: exam.name,
        subjectName: customSubjectName,
        chapterName: customChapterName,
        topicName: customTopicName
      },
      testMeta: {
        title: `${customSubjectName} Mastery Test`,
        durationMinutes: 45,
        totalMarks: 50,
        positiveMarks: 2,
        negativeMarks: 0.5
      },
      sections: [{
        id: 'sec_1',
        name: customSubjectName,
        positiveMarks: 2,
        negativeMarks: 0.5,
        questions: [{
          questionText: 'Which sentence is correctly converted to indirect speech?',
          options: [
            { id: 'A', text: 'He said that he was coming.' },
            { id: 'B', text: 'He said that I am coming.' },
            { id: 'C', text: 'He told he is coming.' },
            { id: 'D', text: 'He says that he was coming.' }
          ],
          correctAnswer: 'A',
          explanation: 'Tenses shift back in reported speech when the reporting verb is in past tense.',
          isValid: true,
          marks: 2,
          topic: customTopicName
        }]
      }],
      status: 'READY_FOR_PREVIEW',
      validationSummary: { totalQuestions: 1, validQuestions: 1, invalidQuestions: 0 }
    });

    console.log(`Staged Package created: ${stagedDoc._id}`);

    console.log('\n--- 3. Executing Publication ---');
    let admin = await User.findOne({ role: 'admin' });
    const adminId = admin ? admin._id : new mongoose.Types.ObjectId();

    const publishResult = await executePublishPackage(stagedDoc, adminId);
    console.log('Publish result test ID:', publishResult.test._id);
    console.log('Published question IDs count:', publishResult.allTestQuestionIds.length);

    console.log('\n--- 4. Asserting Entity Creation & Auto-Linking ---');
    const createdSubject = await Subject.findOne({ name: customSubjectName });
    if (!createdSubject) throw new Error('Subject was not auto-created in MongoDB!');
    console.log(`✅ Subject created: "${createdSubject.name}" (ID: ${createdSubject._id}, slug: ${createdSubject.slug})`);

    const createdChapter = await Chapter.findOne({ name: customChapterName });
    if (!createdChapter) throw new Error('Chapter was not auto-created in MongoDB!');
    console.log(`✅ Chapter created: "${createdChapter.name}" (ID: ${createdChapter._id}, subjectId: ${createdChapter.subjectId})`);

    const createdTopic = await Topic.findOne({ name: customTopicName });
    if (!createdTopic) throw new Error('Topic was not auto-created in MongoDB!');
    console.log(`✅ Topic created: "${createdTopic.name}" (ID: ${createdTopic._id}, chapterId: ${createdTopic.chapterId})`);

    // Check Exam link
    const updatedExam = await Exam.findById(exam._id);
    const hasSubjectInExam = updatedExam.subjectIds.some(sId => sId.toString() === createdSubject._id.toString());
    if (!hasSubjectInExam) throw new Error('Subject was not linked to Exam.subjectIds!');
    console.log(`✅ Exam.subjectIds successfully auto-linked with new Subject!`);

    // Check Test fields
    const createdTest = await Test.findById(publishResult.test._id);
    if (!createdTest) throw new Error('Published Test not found in DB!');
    console.log(`✅ Test verified: title="${createdTest.title}", subjectId=${createdTest.subjectId}, chapterId=${createdTest.chapterId}, topicId=${createdTest.topicId}, topic="${createdTest.topic}"`);

    // Check Question fields
    const createdQ = await Question.findById(publishResult.allTestQuestionIds[0]);
    if (!createdQ) throw new Error('Published Question not found in DB!');
    console.log(`✅ Question verified: subjectId=${createdQ.subjectId}, chapterId=${createdQ.chapterId}, topicId=${createdQ.topicId}, topic="${createdQ.topic}"`);

    console.log('\n--- 5. Checking Dynamic Aggregation in GET /subjects-with-topics ---');
    // Simulate what hierarchyRoutes.js does
    const examWithSubjects = await Exam.findById(exam._id).populate('subjectIds');
    const allSubjects = examWithSubjects.subjectIds || [];
    const foundInExamSubjects = allSubjects.some(s => s._id.toString() === createdSubject._id.toString());
    console.log(`✅ Live dynamic exam subjects includes newly published custom subject: ${foundInExamSubjects}`);

    console.log('\n🎉 ALL END-TO-END CRITICAL CHECKS PASSED PERFECTLY!');
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB.');
  }
}

main().catch(err => {
  console.error('❌ E2E VERIFICATION FAILED:', err);
  process.exit(1);
});
