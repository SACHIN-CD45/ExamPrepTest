import mongoose from 'mongoose';
import { Test } from '../models/Test.js';
import { Exam } from '../models/Exam.js';
import { Question } from '../models/Question.js';

export async function seedLiveMegaArena() {
  try {
    const sbiExam = await Exam.findOne({ name: /SBI Clerk/i }) || await Exam.findOne();
    if (!sbiExam) return;

    // Ensure only 1 pristine unique live test exists for SBI Clerk Mega Mock
    await Test.deleteMany({
      title: 'All India Live Mega Mock: SBI Clerk Prelims 2026 (Live National Ranking)'
    });

    const liveStart = new Date('2026-09-02T10:00:00.000Z'); // 2 Sep 2026 10:00 AM UTC (03:30 PM IST)
    const liveEnd = new Date('2026-09-02T22:00:00.000Z');

    const allQuestions = await Question.find().limit(100);

    const quantQs = allQuestions.filter(q => q.subjectName?.includes('Quant')).slice(0, 35);
    const reasonQs = allQuestions.filter(q => q.subjectName?.includes('Reason')).slice(0, 35);
    const engQs = allQuestions.filter(q => q.subjectName?.includes('Lang') || q.subjectName?.includes('General')).slice(0, 30);

    const questionSnapshots = [...quantQs, ...reasonQs, ...engQs].map((q, idx) => ({
      id: String(q._id),
      questionId: q._id,
      subjectName: q.subjectName || (idx < 35 ? 'Quantitative Aptitude' : idx < 70 ? 'General Intelligence & Reasoning' : 'Language Comprehension'),
      topic: q.topic || 'Core Subject Drill',
      questionText: q.questionText,
      questionTextHi: q.questionTextHi,
      text: q.questionText,
      textHi: q.questionTextHi,
      options: q.options,
      correctAnswer: q.correctAnswer,
      correctOptionId: q.correctAnswer,
      explanation: q.explanation,
      explanationHi: q.explanationHi,
      positiveMarks: 1,
      negativeMarks: 0.25
    }));

    const testData = {
      title: 'All India Live Mega Mock: SBI Clerk Prelims 2026 (Live National Ranking)',
      description: 'Official National Level Scholarship & All India Benchmark Examination. AI Video & Audio Proctored with real SBI Clerk difficulty.',
      examId: sbiExam._id,
      examName: 'SBI Clerk Prelims',
      type: 'live',
      isLive: true,
      isLiveMegaArena: true,
      status: 'live',
      duration: 60,
      durationMinutes: 60,
      totalMarks: 100,
      positiveMarks: 1,
      negativeMarks: 0.25,
      liveStartDate: liveStart,
      liveEndDate: liveEnd,
      startAt: liveStart,
      endAt: liveEnd,
      registeredCandidatesCount: 0,
      isFree: true,
      accessType: 'free',
      requiresPass: false,
      securityMode: 'secure',
      isSectionalTiming: true,
      questionSnapshots: questionSnapshots.length > 0 ? questionSnapshots : undefined,
      questionIds: questionSnapshots.map(q => q.questionId)
    };

    const liveTest = new Test(testData);
    await liveTest.save();

    console.log('✅ Seeded Flagship Live Mega Arena: "All India Live Mega Mock: SBI Clerk Prelims 2026 (2 Sep 2026)"');
  } catch (err) {
    console.error('Live mega arena seed error:', err);
  }
}
