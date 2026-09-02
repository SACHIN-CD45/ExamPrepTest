import mongoose from 'dotenv';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { Category } from '../models/Category.js';
import { State } from '../models/State.js';
import { Qualification } from '../models/Qualification.js';
import { Subject } from '../models/Subject.js';
import { Exam } from '../models/Exam.js';
import { Question } from '../models/Question.js';
import { Test } from '../models/Test.js';
import { Banner } from '../models/Banner.js';

export async function ensureSuperAdmin() {
  try {
    const adminEmails = ['adminjob@examlyn.com', 'support@examlyn.in'];
    const adminPassword = 'Swt@ss#35$1987';
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(adminPassword, salt);

    for (const adminEmail of adminEmails) {
      let admin = await User.findOne({ email: adminEmail });
      if (admin) {
        admin.name = 'Examlyn Master SuperAdmin';
        admin.role = 'SUPER_ADMIN';
        admin.passwordHash = passwordHash;
        admin.status = 'active';
        await admin.save();
      } else {
        admin = await User.create({
          name: 'Examlyn Master SuperAdmin',
          email: adminEmail,
          passwordHash,
          role: 'SUPER_ADMIN',
          status: 'active',
          selectedState: 'All India',
          qualification: 'Graduate'
        });
      }
    }
    console.log(`🔐 Verified SuperAdmin credentials for support@examlyn.in & adminjob@examlyn.com`);
  } catch (err) {
    console.error('SuperAdmin seed note:', err.message);
  }
}

export async function syncCleanDatabase() {
  try {
    // 1. Clean all test descriptions from dummy "TCS" mentions
    const tests = await Test.find();
    for (const t of tests) {
      let changed = false;
      if (t.description && t.description.includes('TCS')) {
        t.description = t.description.replace(/100% Latest TCS Exam Pattern/gi, 'Official Examination Pattern • All-India Leaderboard');
        t.description = t.description.replace(/TCS/gi, 'Official Examination');
        changed = true;
      }
      if (changed) {
        await t.save();
      }
    }

    // 2. Clean all banners from dummy mentions
    await Banner.updateMany({}, {
      $set: {
        subtitle: 'National Ranking Mock Test • 100 MCQs Full CBT Simulation • All-India Leaderboard'
      }
    });
    console.log('✅ Synchronized and cleaned live test papers & banners in MongoDB Atlas');
  } catch (err) {
    console.error('Database sync note:', err.message);
  }
}

export async function seedInitialDatabase() {
  try {
    const existingExamsCount = await Exam.countDocuments();
    if (existingExamsCount > 0) {
      console.log('MongoDB already contains data. Skipping initial seeding.');
      return;
    }

    console.log('🌱 Seeding initial MongoDB records for PrepMaster platform...');

    // 1. Categories
    const centralCat = await Category.create({ name: 'Staff Selection Commission (SSC)', slug: 'ssc-exams', type: 'central', level: 1, sortOrder: 1, isActive: true });
    const bankingCat = await Category.create({ name: 'Banking & Insurance', slug: 'banking-exams', type: 'central', level: 1, sortOrder: 2, isActive: true });
    const railwayCat = await Category.create({ name: 'Railways (RRB)', slug: 'railway-exams', type: 'central', level: 1, sortOrder: 3, isActive: true });
    const stateCat = await Category.create({ name: 'State Government PSC', slug: 'state-psc', type: 'state', level: 1, sortOrder: 4, isActive: true });

    // 2. Qualifications
    const qual12th = await Qualification.create({ name: '12th Intermediate', slug: '12th-pass', sortOrder: 1, isActive: true });
    const qualGrad = await Qualification.create({ name: 'Graduate (Bachelor Degree)', slug: 'graduate', sortOrder: 2, isActive: true });

    // 3. States
    const biharState = await State.create({ name: 'Bihar', code: 'BR', slug: 'bihar', type: 'State', isActive: true });
    const upState = await State.create({ name: 'Uttar Pradesh', code: 'UP', slug: 'uttar-pradesh', type: 'State', isActive: true });

    // 4. Subjects
    const quantSub = await Subject.create({ name: 'Quantitative Aptitude', slug: 'quantitative-aptitude', sortOrder: 1, isActive: true });
    const reasoningSub = await Subject.create({ name: 'General Intelligence & Reasoning', slug: 'reasoning', sortOrder: 2, isActive: true });
    const gaSub = await Subject.create({ name: 'General Awareness', slug: 'general-awareness', sortOrder: 3, isActive: true });
    const englishSub = await Subject.create({ name: 'English Comprehension', slug: 'english', sortOrder: 4, isActive: true });

    // 5. Exams
    const sscCgl = await Exam.create({
      name: 'SSC CGL',
      slug: 'ssc-cgl',
      conductingBody: 'Staff Selection Commission',
      categoryIds: [centralCat._id],
      qualificationIds: [qualGrad._id],
      subjectIds: [quantSub._id, reasoningSub._id, gaSub._id, englishSub._id],
      duration: 60,
      totalMarks: 200,
      positiveMarks: 2,
      negativeMarks: 0.50,
      eligibility: 'GRADUATE',
      description: 'Combined Graduate Level Examination for Group B & C central posts.',
      status: 'published'
    });

    const sbiPo = await Exam.create({
      name: 'SBI PO',
      slug: 'sbi-po',
      conductingBody: 'State Bank of India',
      categoryIds: [bankingCat._id],
      qualificationIds: [qualGrad._id],
      subjectIds: [quantSub._id, reasoningSub._id, englishSub._id],
      duration: 60,
      totalMarks: 100,
      positiveMarks: 1,
      negativeMarks: 0.25,
      eligibility: 'GRADUATE',
      description: 'Probationary Officer recruitment across SBI branches nationwide.',
      status: 'published'
    });

    const rrbNtpc = await Exam.create({
      name: 'RRB NTPC',
      slug: 'rrb-ntpc',
      conductingBody: 'Railway Recruitment Board',
      categoryIds: [railwayCat._id],
      qualificationIds: [qual12th._id],
      subjectIds: [quantSub._id, reasoningSub._id, gaSub._id],
      duration: 90,
      totalMarks: 100,
      positiveMarks: 1,
      negativeMarks: 0.33,
      eligibility: '12TH',
      description: 'Non-Technical Popular Categories recruitment for Indian Railways.',
      status: 'published'
    });

    const bpsc = await Exam.create({
      name: 'BPSC CCE',
      slug: 'bpsc-cce',
      conductingBody: 'Bihar Public Service Commission',
      categoryIds: [stateCat._id],
      stateId: biharState._id,
      qualificationIds: [qualGrad._id],
      subjectIds: [gaSub._id],
      duration: 120,
      totalMarks: 150,
      positiveMarks: 1,
      negativeMarks: 0.33,
      eligibility: 'GRADUATE',
      description: 'Combined Competitive Examination for Bihar Administrative Services.',
      status: 'published'
    });

    // 6. Questions
    const questionsList = await Question.insertMany([
      {
        questionText: 'If the speed of a train is 72 km/hr, its speed in meters per second is:',
        options: [
          { id: 'A', text: '20 m/s' },
          { id: 'B', text: '25 m/s' },
          { id: 'C', text: '18 m/s' },
          { id: 'D', text: '15 m/s' }
        ],
        correctAnswer: 'A',
        explanation: 'Speed in m/s = 72 * (5/18) = 4 * 5 = 20 m/s.',
        subjectId: quantSub._id,
        difficulty: 'easy',
        status: 'published'
      },
      {
        questionText: 'Which planet is known as the Red Planet in our Solar System?',
        options: [
          { id: 'A', text: 'Venus' },
          { id: 'B', text: 'Mars' },
          { id: 'C', text: 'Jupiter' },
          { id: 'D', text: 'Saturn' }
        ],
        correctAnswer: 'B',
        explanation: 'Mars is known as the Red Planet due to the large presence of iron oxide on its surface.',
        subjectId: gaSub._id,
        difficulty: 'easy',
        status: 'published'
      },
      {
        questionText: 'Complete the series: 4, 9, 16, 25, 36, ?',
        options: [
          { id: 'A', text: '45' },
          { id: 'B', text: '48' },
          { id: 'C', text: '49' },
          { id: 'D', text: '64' }
        ],
        correctAnswer: 'C',
        explanation: 'The series consists of consecutive perfect squares: 2^2, 3^2, 4^2, 5^2, 6^2, 7^2 = 49.',
        subjectId: reasoningSub._id,
        difficulty: 'easy',
        status: 'published'
      },
      {
        questionText: 'Choose the correct synonym for the word "BENEVOLENT":',
        options: [
          { id: 'A', text: 'Cruel' },
          { id: 'B', text: 'Kind and Generous' },
          { id: 'C', text: 'Greedy' },
          { id: 'D', text: 'Cautious' }
        ],
        correctAnswer: 'B',
        explanation: 'Benevolent means well meaning, kind, and charitable.',
        subjectId: englishSub._id,
        difficulty: 'easy',
        status: 'published'
      }
    ]);

    // 7. Tests with Snapshots
    const questionSnapshots = questionsList.map(q => ({
      questionId: q._id,
      questionText: q.questionText,
      options: q.options,
      correctAnswer: q.correctAnswer,
      explanation: q.explanation,
      subjectName: 'General Section',
      difficulty: q.difficulty,
      positiveMarks: 2,
      negativeMarks: 0.50
    }));

    await Test.create({
      title: 'SSC CGL Tier-I All India Mega Mock #01',
      description: 'National Ranking Mock Test • 100% Latest TCS Exam Pattern • All India Leaderboard',
      examId: sscCgl._id,
      categoryIds: [centralCat._id],
      type: 'live',
      duration: 60,
      totalMarks: 200,
      positiveMarks: 2,
      negativeMarks: 0.50,
      questionIds: questionsList.map(q => q._id),
      questionSnapshots,
      status: 'live',
      attemptsCount: 0
    });

    await Test.create({
      title: 'SBI PO Prelims Full Length Speed Mock #01',
      description: 'Standard prelims speed test with sectional timer and high-speed quant drill.',
      examId: sbiPo._id,
      categoryIds: [bankingCat._id],
      type: 'full_mock',
      duration: 60,
      totalMarks: 100,
      positiveMarks: 1,
      negativeMarks: 0.25,
      questionIds: questionsList.map(q => q._id),
      questionSnapshots,
      status: 'scheduled',
      attemptsCount: 0
    });

    console.log('✅ Initial MongoDB platform seeding completed successfully!');
  } catch (err) {
    console.error('Seeding error:', err);
  }
}

export async function ensureDefaultBanner() {
  try {
    const bannerCount = await Banner.countDocuments();
    if (bannerCount === 0) {
      const liveTest = await Test.findOne({ type: 'live' });
      await Banner.create({
        title: liveTest ? liveTest.title : 'SSC CGL Tier-I All India Mega Mock #01',
        subtitle: 'National Ranking Mock Test • 100% Latest TCS Exam Pattern • All India Leaderboard',
        badgeText: 'LIVE MEGA ARENA',
        ctaText: 'Join Live Test Now',
        targetUrl: liveTest ? `/user/tests/${liveTest._id}/instructions` : '/user/live-tests',
        testId: liveTest ? liveTest._id : null,
        candidateCount: 0,
        sortOrder: 1,
        isActive: true
      });
      console.log('✅ Created default Live Arena Banner in MongoDB');
    }
  } catch (e) {
    console.error('Banner check note:', e.message);
  }
}

export async function seedApprovedFeedbacks() {
  try {
    const FeedbackModel = (await import('../models/Feedback.js')).default;
    const count = await FeedbackModel.countDocuments();
    if (count === 0) {
      await FeedbackModel.insertMany([
        {
          userName: 'Priya Sharma',
          targetExam: 'UP Police Constable',
          state: 'Uttar Pradesh',
          rating: 5,
          comment: 'Examlyn ka CBT interface bilkul official exam hall jaisa hai. AI mistake notebook se meri Hindi aur Reasoning ki silly mistakes 70% kam ho gayi!',
          status: 'approved',
          isFeatured: true
        },
        {
          userName: 'Rahul Verma',
          targetExam: 'SSC CGL Tier-1',
          state: 'Bihar',
          rating: 5,
          comment: '1-click printable OMR sheet feature bahut hi lajawab hai! Sunday ko ghar par pen-paper mock test solve karke real examination wali feeling aati hai.',
          status: 'approved',
          isFeatured: true
        },
        {
          userName: 'Anjali Deshmukh',
          targetExam: 'SBI Clerk Prelims',
          state: 'Maharashtra',
          rating: 5,
          comment: 'Live Mega Arena me timer countdown aur All-India Leaderboard se real competition ka pata chalta hai. ₹49 starter pass is totally worth it.',
          status: 'approved',
          isFeatured: true
        },
        {
          userName: 'Vikramaditya Singh',
          targetExam: 'Railway RRB NTPC',
          state: 'Rajasthan',
          rating: 5,
          comment: 'Bilingual language switch bina kisi delay ke fast chalta hai. Solutions me step-by-step shortcuts aur formula notes bahut helpful hain.',
          status: 'approved',
          isFeatured: true
        }
      ]);
      console.log('✅ Seeded initial verified aspirant reviews in MongoDB');
    }
  } catch (err) {
    console.error('Feedback seed note:', err.message);
  }
}
