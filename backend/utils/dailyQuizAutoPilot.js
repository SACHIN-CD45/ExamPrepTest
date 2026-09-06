// ─────────────────────────────────────────────────────────────────────────────
// AUTONOMOUS DAILY QUIZ AUTO-PILOT SERVICE (Node.js + Groq + Gemini)
// Daily automatic topic rotation, AI generation, and archive lifecycle management.
// ─────────────────────────────────────────────────────────────────────────────

import mongoose from 'mongoose';
import { Test } from '../models/Test.js';
import { Question } from '../models/Question.js';
import { Subject } from '../models/Subject.js';
import { Exam } from '../models/Exam.js';
import { generateAIPaper } from './aiPaperSetterEngine.js';

// ── 30-DAY ROTATING HIGH-YIELD TOPIC CURRICULUM ──
export const ROTATING_DAILY_TOPICS = [
  { day: 1, subject: 'Quantitative Aptitude', topic: 'Profit and Loss & Marked Price Discount', exam: 'SSC CGL' },
  { day: 2, subject: 'General Intelligence & Reasoning', topic: 'Syllogisms & Possibility Conclusions', exam: 'SBI Clerk' },
  { day: 3, subject: 'General Awareness', topic: 'Indian Constitution & Fundamental Rights (Art 14-32)', exam: 'UP Police Constable' },
  { day: 4, subject: 'Language Comprehension', topic: 'Hindi Grammar - संधि एवं समास', exam: 'Bihar Police Constable' },
  { day: 5, subject: 'Quantitative Aptitude', topic: 'Simple and Compound Interest & Differences', exam: 'Railway RRB NTPC' },
  { day: 6, subject: 'General Intelligence & Reasoning', topic: 'Seating Arrangements & Linear Ranking', exam: 'IBPS Clerk' },
  { day: 7, subject: 'General Awareness', topic: 'Indian Modern History - 1857 Revolt & Freedom Struggle', exam: 'BPSC Civil Services' },
  { day: 8, subject: 'Language Comprehension', topic: 'English Vocabulary - High-Yield Synonyms & Antonyms', exam: 'SSC CGL' },
  { day: 9, subject: 'Quantitative Aptitude', topic: 'Time and Work & Pipes and Cisterns', exam: 'UP Police Constable' },
  { day: 10, subject: 'General Intelligence & Reasoning', topic: 'Coding-Decoding & Letter Series Shifts', exam: 'BCECE Bihar Combined' },
  { day: 11, subject: 'General Awareness', topic: 'Physical Geography - Indian Rivers, Basins & Dams', exam: 'Railway RRB NTPC' },
  { day: 12, subject: 'Language Comprehension', topic: 'Hindi Vocabulary - मुहावरे एवं लोकोक्तियाँ', exam: 'UP Police Constable' },
  { day: 13, subject: 'Quantitative Aptitude', topic: 'Speed, Time and Distance & Train Problems', exam: 'SSC CGL' },
  { day: 14, subject: 'General Intelligence & Reasoning', topic: 'Blood Relations & Direction Sense Tests', exam: 'SBI Clerk' },
  { day: 15, subject: 'General Awareness', topic: 'General Science - Biology (Vitamins, Diseases & Cell)', exam: 'BPSC Civil Services' },
  { day: 16, subject: 'Language Comprehension', topic: 'English Grammar - Spotting Errors & Subject-Verb Agreement', exam: 'SSC CGL' },
  { day: 17, subject: 'Quantitative Aptitude', topic: 'Ratio & Proportion, Mixture & Alligation', exam: 'Railway RRB NTPC' },
  { day: 18, subject: 'General Intelligence & Reasoning', topic: 'Logical Venn Diagrams & Dice Problems', exam: 'UP Police Constable' },
  { day: 19, subject: 'General Awareness', topic: 'Indian Economy & RBI Monetary Policy (Repo/CRR)', exam: 'SBI Clerk' },
  { day: 20, subject: 'Language Comprehension', topic: 'One Word Substitution & Idioms/Phrases', exam: 'BCECE Bihar Combined' },
  { day: 21, subject: 'Quantitative Aptitude', topic: 'Algebra & Quadratic Equations', exam: 'SSC CGL' },
  { day: 22, subject: 'General Intelligence & Reasoning', topic: 'Statement & Assumptions / Conclusion Logic', exam: 'BPSC Civil Services' },
  { day: 23, subject: 'General Awareness', topic: 'State Special GK - Bihar & UP History & Geography', exam: 'Bihar Police Constable' },
  { day: 24, subject: 'Language Comprehension', topic: 'Hindi व्याकरण - तत्सम एवं तद्भव शब्द', exam: 'UP Police Constable' },
  { day: 25, subject: 'Quantitative Aptitude', topic: 'Mensuration 2D & 3D (Area, Volume & Sphere)', exam: 'Railway RRB NTPC' },
  { day: 26, subject: 'General Intelligence & Reasoning', topic: 'Number Series & Pattern Analogy', exam: 'SSC CGL' },
  { day: 27, subject: 'General Awareness', topic: 'Indian Polity - Constitutional Amendments & President Powers', exam: 'BPSC Civil Services' },
  { day: 28, subject: 'Language Comprehension', topic: 'Reading Comprehension & Cloze Test', exam: 'SBI Clerk' },
  { day: 29, subject: 'Quantitative Aptitude', topic: 'Data Interpretation - Tables & Pie Charts', exam: 'SBI Clerk' },
  { day: 30, subject: 'General Awareness', topic: 'National Current Affairs & Awards Recap', exam: 'All Competitive Exams' }
];

// In-memory / MongoDB execution tracking
let autoPilotState = {
  lastRotatedAt: null,
  activeTopic: null,
  activeQuizId: null,
  status: 'active',
  totalRotations: 0,
  history: []
};

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * RUN DAILY QUIZ ROTATION (ARCHIVES YESTERDAY'S QUIZ & LAUNCHES TODAY'S FRESH QUIZ)
 * ─────────────────────────────────────────────────────────────────────────────
 */
export async function runDailyQuizRotation(force = false) {
  try {
    const today = new Date();
    const todayDateStr = today.toISOString().split('T')[0];

    // If already rotated today and not forced, skip
    if (!force && autoPilotState.lastRotatedAt && autoPilotState.lastRotatedAt.startsWith(todayDateStr)) {
      console.log(`[Auto-Pilot] Daily quiz already generated for ${todayDateStr}. Skipping.`);
      return { success: true, message: 'Already up to date', quizId: autoPilotState.activeQuizId };
    }

    console.log(`🚀 [Auto-Pilot] Initializing Autonomous Daily Quiz Rotation for ${todayDateStr}...`);

    // Calculate day index for topic curriculum (1 to 30)
    const startOfYear = new Date(today.getFullYear(), 0, 0);
    const dayOfYear = Math.floor((today - startOfYear) / (1000 * 60 * 60 * 24));
    const topicConfig = ROTATING_DAILY_TOPICS[dayOfYear % ROTATING_DAILY_TOPICS.length];

    console.log(`📌 [Auto-Pilot] Today's Topic: "${topicConfig.topic}" (${topicConfig.subject} for ${topicConfig.exam})`);

    // 1. Archive previous day's daily quizzes
    const archiveResult = await Test.updateMany(
      { type: 'daily_quiz', status: { $in: ['scheduled', 'live', 'published'] } },
      { $set: { status: 'archived' } }
    );
    console.log(`📦 [Auto-Pilot] Archived ${archiveResult.modifiedCount} previous daily speed quizzes.`);

    // 2. Generate 10 fresh, educational MCQs via Groq / Gemini AI Engine
    const generatedPaper = await generateAIPaper({
      examName: topicConfig.exam,
      subjectName: topicConfig.subject,
      topic: topicConfig.topic,
      totalQuestions: 10,
      difficulty: 'medium',
      type: 'daily_quiz'
    });

    // 3. Resolve Subject & Exam documents in MongoDB
    let targetSubject = await Subject.findOne({ name: { $regex: new RegExp(topicConfig.subject, 'i') } });
    if (!targetSubject) {
      targetSubject = await Subject.findOne() || await Subject.create({ name: topicConfig.subject, slug: 'general-studies' });
    }

    let targetExam = await Exam.findOne({ name: { $regex: new RegExp(topicConfig.exam, 'i') } }) || await Exam.findOne();

    // 4. Save individual Question documents in MongoDB Question Bank
    const insertedQuestions = await Promise.all(
      generatedPaper.questions.map(q => Question.create({
        questionText: q.questionText,
        questionTextHi: q.questionTextHi || '',
        questionType: 'single_choice',
        options: q.options || [],
        correctAnswer: q.correctAnswer || null,
        explanation: q.explanation || 'Official verified solution logic.',
        explanationHi: q.explanationHi || '',
        subjectId: targetSubject._id,
        topic: q.topic || topicConfig.topic,
        difficulty: q.difficulty || 'medium',
        status: 'published'
      }))
    );

    const questionIds = insertedQuestions.map(q => q._id);
    const questionSnapshots = insertedQuestions.map(q => ({
      id: String(q._id),
      questionId: q._id,
      subjectName: targetSubject.name,
      topic: q.topic || topicConfig.topic,
      questionText: q.questionText,
      questionTextHi: q.questionTextHi,
      text: q.questionText,
      textHi: q.questionTextHi,
      options: q.options,
      correctAnswer: q.correctAnswer,
      correctOptionId: q.correctAnswer,
      explanation: q.explanation,
      explanationHi: q.explanationHi,
      positiveMarks: 2,
      negativeMarks: 0.50
    }));

    // 5. Create and publish Today's Daily Speed Quiz
    const quizTitle = `Today's Speed Quiz: ${topicConfig.topic} (${today.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })})`;

    const newQuiz = await Test.create({
      title: quizTitle,
      description: `Daily 10-Minute High-Yield Speed Practice on "${topicConfig.topic}". Marking: +2 / -0.50.`,
      examId: targetExam ? targetExam._id : null,
      subjectId: targetSubject._id,
      categoryIds: targetExam ? targetExam.categoryIds : [],
      topic: topicConfig.topic,
      type: 'daily_quiz',
      duration: 10,
      totalMarks: 20,
      positiveMarks: 2,
      negativeMarks: 0.50,
      questionIds,
      questionSnapshots,
      status: 'published',
      createdAt: today
    });

    // Update Auto-Pilot State
    autoPilotState.lastRotatedAt = today.toISOString();
    autoPilotState.activeTopic = topicConfig.topic;
    autoPilotState.activeQuizId = newQuiz._id;
    autoPilotState.totalRotations += 1;
    autoPilotState.history.unshift({
      date: todayDateStr,
      quizId: newQuiz._id,
      title: quizTitle,
      topic: topicConfig.topic,
      subject: topicConfig.subject,
      exam: topicConfig.exam,
      questionCount: insertedQuestions.length,
      createdAt: today.toISOString()
    });

    // Keep history capped at 30 items
    if (autoPilotState.history.length > 30) autoPilotState.history.pop();

    console.log(`🎉 [Auto-Pilot] Today's Daily Quiz successfully published live: "${quizTitle}"!`);
    return {
      success: true,
      message: `🎉 Successfully rotated to topic: "${topicConfig.topic}"`,
      quiz: newQuiz
    };
  } catch (err) {
    console.error('❌ [Auto-Pilot] Rotation error:', err);
    return { success: false, error: err.message };
  }
}

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * GET AUTO-PILOT STATUS & SCHEDULE QUEUE FOR SUPERADMIN
 * ─────────────────────────────────────────────────────────────────────────────
 */
export function getAutoPilotStatus() {
  const today = new Date();
  const startOfYear = new Date(today.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((today - startOfYear) / (1000 * 60 * 60 * 24));

  // Compute next 7 days rotation queue
  const upcomingQueue = [];
  for (let i = 1; i <= 7; i++) {
    const nextDate = new Date(today);
    nextDate.setDate(today.getDate() + i);
    const nextDayIndex = (dayOfYear + i) % ROTATING_DAILY_TOPICS.length;
    const config = ROTATING_DAILY_TOPICS[nextDayIndex];
    upcomingQueue.push({
      date: nextDate.toISOString().split('T')[0],
      dayName: nextDate.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }),
      topic: config.topic,
      subject: config.subject,
      exam: config.exam
    });
  }

  return {
    status: autoPilotState.status,
    lastRotatedAt: autoPilotState.lastRotatedAt,
    activeTopic: autoPilotState.activeTopic,
    activeQuizId: autoPilotState.activeQuizId,
    totalRotations: autoPilotState.totalRotations,
    todayTopic: ROTATING_DAILY_TOPICS[dayOfYear % ROTATING_DAILY_TOPICS.length],
    upcomingQueue,
    history: autoPilotState.history
  };
}

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * INITIALIZE BACKGROUND CRON SCHEDULER (CHECKS HOURLY FOR MIDNIGHT ROTATION)
 * ─────────────────────────────────────────────────────────────────────────────
 */
export function initDailyQuizCron() {
  console.log('⏰ Initializing Autonomous Daily Quiz Cron Worker (Checks every 60 mins)...');
  
  // Initial check on boot
  runDailyQuizRotation(false).catch(e => console.warn('[Auto-Pilot Boot Check Note]:', e.message));

  // Run periodic hourly check
  setInterval(() => {
    runDailyQuizRotation(false).catch(e => console.warn('[Auto-Pilot Periodic Check Note]:', e.message));
  }, 1000 * 60 * 60); // Every 1 hour
}
