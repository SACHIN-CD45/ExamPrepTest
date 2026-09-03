import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

import { Subject } from '../models/Subject.js';
import { Exam } from '../models/Exam.js';
import { Question } from '../models/Question.js';
import { Test } from '../models/Test.js';

async function seedTopicAndSubjectTests() {
  try {
    const mongoUri = process.env.MONGODB_URI || 'mongodb+srv://zk6388502_db_user:gHei9psxxb0qoeJh@cluster0.y0qukn6.mongodb.net/ExamlynHub';
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB Atlas');

    const sscExam = await Exam.findOne({ name: 'SSC CGL' });
    const quantSub = await Subject.findOne({ name: 'Quantitative Aptitude' });
    const reasoningSub = await Subject.findOne({ name: 'General Intelligence & Reasoning' });

    if (!sscExam || !quantSub || !reasoningSub) {
      console.log('Required master records not found');
      process.exit(1);
    }

    // 1. Create Questions for Percentage & Profit Loss
    const q1 = await Question.create({
      questionText: 'If the cost price of 15 articles is equal to the selling price of 12 articles, what is the profit percentage?',
      options: [
        { id: 'A', text: '20%' },
        { id: 'B', text: '25%' },
        { id: 'C', text: '30%' },
        { id: 'D', text: '16.66%' }
      ],
      correctAnswer: 'B',
      explanation: 'Let CP of 1 article = ₹1. Then CP of 12 articles = ₹12. SP of 12 articles = CP of 15 articles = ₹15. Profit = 15 - 12 = ₹3. Profit % = (3/12) * 100 = 25%.',
      subjectId: quantSub._id,
      topic: 'Percentage & Profit Loss',
      difficulty: 'medium',
      examIds: [sscExam._id],
      status: 'published'
    });

    const q2 = await Question.create({
      questionText: 'A shopkeeper offers a 10% discount on the marked price and still earns a 20% profit. If the cost price is ₹500, find the marked price.',
      options: [
        { id: 'A', text: '₹600' },
        { id: 'B', text: '₹666.67' },
        { id: 'C', text: '₹700' },
        { id: 'D', text: '₹650' }
      ],
      correctAnswer: 'B',
      explanation: 'SP = CP * 1.20 = 500 * 1.20 = ₹600. SP = MP * (1 - 0.10) = 0.90 * MP. Therefore, MP = 600 / 0.90 = ₹666.67.',
      subjectId: quantSub._id,
      topic: 'Percentage & Profit Loss',
      difficulty: 'medium',
      examIds: [sscExam._id],
      status: 'published'
    });

    // 2. Create Topic-Wise Test
    const topicTest = await Test.create({
      title: 'Quantitative Aptitude: Percentage & Profit Loss Chapter Test',
      description: 'High-yield 20-question concept and calculation drill based on previous 5 years official exam questions.',
      examId: sscExam._id,
      subjectId: quantSub._id,
      topic: 'Percentage & Profit Loss',
      difficulty: 'medium',
      type: 'topic_wise',
      duration: 30,
      totalMarks: 50,
      positiveMarks: 2,
      negativeMarks: 0.50,
      questionIds: [q1._id, q2._id],
      questionSnapshots: [
        {
          questionId: q1._id,
          questionText: q1.questionText,
          options: q1.options,
          correctAnswer: q1.correctAnswer,
          explanation: q1.explanation,
          subjectName: 'Quantitative Aptitude',
          difficulty: 'medium',
          positiveMarks: 2,
          negativeMarks: 0.50
        },
        {
          questionId: q2._id,
          questionText: q2.questionText,
          options: q2.options,
          correctAnswer: q2.correctAnswer,
          explanation: q2.explanation,
          subjectName: 'Quantitative Aptitude',
          difficulty: 'medium',
          positiveMarks: 2,
          negativeMarks: 0.50
        }
      ],
      status: 'scheduled'
    });

    // 3. Create Reasoning Sectional Test
    const q3 = await Question.create({
      questionText: 'Statements: All pens are pencils. Some pencils are erasers. Conclusions: I. Some pens are erasers. II. No pen is an eraser.',
      options: [
        { id: 'A', text: 'Only conclusion I follows' },
        { id: 'B', text: 'Only conclusion II follows' },
        { id: 'C', text: 'Either I or II follows' },
        { id: 'D', text: 'Neither I nor II follows' }
      ],
      correctAnswer: 'C',
      explanation: 'Since pen and eraser share a complementary relation (Some + No) with common subject and predicate where neither individual conclusion definitely follows, Either I or II follows.',
      subjectId: reasoningSub._id,
      topic: 'Syllogism',
      difficulty: 'medium',
      examIds: [sscExam._id],
      status: 'published'
    });

    const sectionalTest = await Test.create({
      title: 'General Intelligence & Reasoning 25-MCQ Sectional Test',
      description: 'Comprehensive sectional speed simulation covering Syllogism, Coding-Decoding and Series.',
      examId: sscExam._id,
      subjectId: reasoningSub._id,
      topic: 'Syllogism & Logical Deduction',
      difficulty: 'medium',
      type: 'sectional',
      duration: 20,
      totalMarks: 50,
      positiveMarks: 2,
      negativeMarks: 0.50,
      questionIds: [q3._id],
      questionSnapshots: [
        {
          questionId: q3._id,
          questionText: q3.questionText,
          options: q3.options,
          correctAnswer: q3.correctAnswer,
          explanation: q3.explanation,
          subjectName: 'General Intelligence & Reasoning',
          difficulty: 'medium',
          positiveMarks: 2,
          negativeMarks: 0.50
        }
      ],
      status: 'scheduled'
    });

    console.log('✅ Successfully seeded Topic-Wise and Sectional tests into MongoDB Atlas!');
    process.exit(0);
  } catch (err) {
    console.error('Error seeding topic tests:', err);
    process.exit(1);
  }
}

seedTopicAndSubjectTests();
