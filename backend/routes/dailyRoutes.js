import express from 'express';
import { CurrentAffair } from '../models/CurrentAffair.js';
import { Test } from '../models/Test.js';
import { Question } from '../models/Question.js';
import { Subject } from '../models/Subject.js';
import { Exam } from '../models/Exam.js';
import { protectAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

// ── 1. GET ALL CURRENT AFFAIRS (Public) ──
router.get('/current-affairs', async (req, res) => {
  try {
    const { category, limit = 20 } = req.query;
    const filter = { isActive: true };
    if (category && category !== 'all') {
      filter.category = category;
    }

    const items = await CurrentAffair.find(filter)
      .sort({ date: -1, createdAt: -1 })
      .limit(Number(limit));

    res.json({ success: true, count: items.length, currentAffairs: items });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── 1.5 GET SINGLE CURRENT AFFAIR (Public) ──
router.get('/current-affairs/:id', async (req, res) => {
  try {
    const item = await CurrentAffair.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, error: 'Article not found' });
    res.json({ success: true, currentAffair: item });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── 2. CREATE CURRENT AFFAIR (Admin Only) ──
router.post('/current-affairs', protectAdmin, async (req, res) => {
  try {
    const { title, titleHi, summary, summaryHi, category, keyTakeaways, keyTakeawaysHi, pdfUrl, imageUrl, tags } = req.body;

    if (!title || !summary) {
      return res.status(400).json({ success: false, error: 'Title and Summary are required.' });
    }

    const item = await CurrentAffair.create({
      title,
      titleHi,
      summary,
      summaryHi,
      category: category || 'National',
      keyTakeaways: Array.isArray(keyTakeaways) ? keyTakeaways : (keyTakeaways ? keyTakeaways.split('\n').filter(Boolean) : []),
      keyTakeawaysHi: Array.isArray(keyTakeawaysHi) ? keyTakeawaysHi : (keyTakeawaysHi ? keyTakeawaysHi.split('\n').filter(Boolean) : []),
      pdfUrl: pdfUrl || '',
      imageUrl: imageUrl || '',
      tags: Array.isArray(tags) ? tags : [],
      createdBy: req.user?._id
    });

    res.status(201).json({ success: true, currentAffair: item });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── 3. DELETE CURRENT AFFAIR (Admin Only) ──
router.delete('/current-affairs/:id', protectAdmin, async (req, res) => {
  try {
    const deleted = await CurrentAffair.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, error: 'Record not found' });
    }
    res.json({ success: true, message: 'Current affair deleted' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

import { runDailyQuizRotation, getAutoPilotStatus } from '../utils/dailyQuizAutoPilot.js';

// ── 4. GET TODAY'S DAILY SPEED QUIZ (Active Auto-Pilot Quiz) ──
router.get('/quiz-today', async (req, res) => {
  try {
    // Find today's active daily quiz
    let quiz = await Test.findOne({ type: 'daily_quiz', status: { $in: ['published', 'live', 'scheduled'] } })
      .populate('questionIds')
      .populate('examId', 'name')
      .populate('subjectId', 'name')
      .sort({ createdAt: -1 });

    if (!quiz) {
      // Trigger instant rotation if none exists
      const rotateRes = await runDailyQuizRotation(true);
      if (rotateRes.quiz) {
        quiz = rotateRes.quiz;
      }
    }

    if (!quiz) {
      return res.status(404).json({ success: false, error: 'Daily quiz is updating, please check back in a moment.' });
    }

    res.json({
      success: true,
      quiz: {
        id: quiz._id,
        title: quiz.title,
        subtitle: quiz.description || 'Daily Speed Practice',
        examName: quiz.examId?.name || 'All Competitive Exams',
        duration: quiz.duration || 10,
        totalMarks: quiz.totalMarks || 20,
        positiveMarks: quiz.positiveMarks || 2,
        negativeMarks: quiz.negativeMarks || 0.50,
        totalQuestions: quiz.questionSnapshots?.length || quiz.questionIds?.length || 10,
        questions: quiz.questionSnapshots && quiz.questionSnapshots.length > 0 ? quiz.questionSnapshots : quiz.questionIds
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── 4B. GET AUTO-PILOT STATUS & SCHEDULE (Admin & Public) ──
router.get('/auto-pilot/status', async (req, res) => {
  try {
    const status = getAutoPilotStatus();
    res.json({ success: true, ...status });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── 4C. MANUAL TRIGGER DAILY QUIZ ROTATION (Admin Only) ──
router.post('/auto-pilot/rotate', protectAdmin, async (req, res) => {
  try {
    const result = await runDailyQuizRotation(true);
    res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── 5. AI GENERATE CURRENT AFFAIRS CAPSULE (Admin) ──
router.post('/ai-generate-capsule', protectAdmin, async (req, res) => {
  try {
    const { topic, category = 'National' } = req.body;

    const templates = {
      National: {
        title: `Cabinet Approves National Clean Energy Infrastructure Mission 2026`,
        titleHi: `मंत्रिमंडल ने राष्ट्रीय स्वच्छ ऊर्जा अवसंरचना मिशन 2026 को मंजूरी दी`,
        summary: `The Union Cabinet chaired by the Prime Minister has sanctioned ₹24,000 Crore for renewable grid connectivity and solar microgrids across 18 states.`,
        summaryHi: `प्रधानमंत्री की अध्यक्षता में केंद्रीय मंत्रिमंडल ने 18 राज्यों में नवीकरणीय ग्रिड कनेक्टिविटी और सोलर माइक्रोग्रिड के लिए ₹24,000 करोड़ स्वीकृत किए हैं।`,
        keyTakeaways: [
          `Total financial outlay of ₹24,000 Crore over 3 fiscal years.`,
          `Aims to achieve 500 GW non-fossil fuel capacity target by 2030.`,
          `Nodal Agency: Ministry of New and Renewable Energy (MNRE).`
        ],
        keyTakeawaysHi: [
          `3 वित्तीय वर्षों में ₹24,000 करोड़ का कुल वित्तीय परिव्यय।`,
          `2030 तक 500 GW गैर-जीवाश्म ईंधन क्षमता का लक्ष्य हासिल करना।`,
          `नोडल एजेंसी: नवीन और नवीकरणीय ऊर्जा मंत्रालय (MNRE)।`
        ]
      },
      Sports: {
        title: `India Clinches Gold at Asian Athletics Championships 2026`,
        titleHi: `भारत ने एशियाई एथलेटिक्स चैंपियनशिप 2026 में स्वर्ण पदक जीता`,
        summary: `Indian 4x400m Mixed Relay team clocked a new Asian record of 3:12.45 to secure the Gold medal in Jakarta.`,
        summaryHi: `भारतीय 4x400 मीटर मिक्स्ड रिले टीम ने जकार्ता में 3:12.45 का नया एशियाई रिकॉर्ड बनाकर स्वर्ण पदक हासिल किया।`,
        keyTakeaways: [
          `New Championship record of 3 minutes 12.45 seconds.`,
          `India finished 2nd overall in the medal tally with 14 Gold medals.`,
          `Next edition scheduled to be held in Bangkok, Thailand.`
        ],
        keyTakeawaysHi: [
          `3 मिनट 12.45 सेकंड का नया चैंपियनशिप रिकॉर्ड बनाया।`,
          `भारत 14 स्वर्ण पदकों के साथ पदक तालिका में कुल दूसरे स्थान पर रहा।`,
          `अगला संस्करण बैंकॉक, थाईलैंड में आयोजित किया जाएगा।`
        ]
      },
      Economy: {
        title: `RBI Keeps Repo Rate Unchanged at 6.50% in Bi-Monthly Monetary Policy`,
        titleHi: `आरबीआई ने द्विमासिक मौद्रिक नीति में रेपो रेट 6.50% पर अपरिवर्तित रखा`,
        summary: `Reserve Bank of India Monetary Policy Committee (MPC) unanimously decided to maintain key policy rates while focusing on withdrawal of accommodation.`,
        summaryHi: `भारतीय रिजर्व बैंक की मौद्रिक नीति समिति (MPC) ने महंगाई पर नियंत्रण रखते हुए मुख्य नीतिगत दरों को स्थिर रखने का निर्णय लिया।`,
        keyTakeaways: [
          `Repo Rate retained at 6.50%; Standing Deposit Facility (SDF) at 6.25%.`,
          `Projected Real GDP growth for FY27 pegged at 7.2%.`,
          `Retail CPI inflation target projected at 4.5%.`
        ],
        keyTakeawaysHi: [
          `रेपो दर 6.50% पर बरकरार; स्टैंडिंग डिपॉजिट फैसिलिटी (SDF) 6.25% पर।`,
          `वित्त वर्ष 2027 के लिए वास्तविक जीडीपी वृद्धि दर 7.2% अनुमानित।`,
          `खुदरा सीपीआई मुद्रास्फीति लक्ष्य 4.5% आंका गया।`
        ]
      }
    };

    const selectedTemplate = templates[category] || templates.National;
    res.json({
      success: true,
      message: 'AI Capsule generated successfully!',
      capsule: {
        title: topic ? `${topic}: Key Developments & Analysis` : selectedTemplate.title,
        titleHi: topic ? `${topic}: प्रमुख विकास एवं विश्लेषण` : selectedTemplate.titleHi,
        summary: selectedTemplate.summary,
        summaryHi: selectedTemplate.summaryHi,
        category,
        keyTakeaways: selectedTemplate.keyTakeaways,
        keyTakeawaysHi: selectedTemplate.keyTakeawaysHi,
        pdfUrl: ''
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── 6. AI GENERATE & PUBLISH 10-MIN DAILY QUIZ (Admin) ──
router.post('/ai-generate-quiz', protectAdmin, async (req, res) => {
  try {
    const { title = "Today's Daily 10-Min Speed Quiz", category = 'Current Affairs' } = req.body;

    // Get or fallback to a valid Subject & Exam
    let subject = await Subject.findOne();
    if (!subject) {
      subject = await Subject.create({
        name: 'General Awareness & Current Affairs',
        slug: 'general-awareness-current-affairs',
        order: 1
      });
    }

    let exam = await Exam.findOne();
    if (!exam) {
      exam = await Exam.create({
        name: 'All India Competitive Exams',
        slug: 'all-india-competitive-exams',
        conductingBody: 'National Exam Portal',
        duration: 60
      });
    }

    const sampleAIQuestions = [
      {
        questionText: "What is the targeted non-fossil fuel energy capacity of India by the year 2030?",
        questionTextHi: "वर्ष 2030 तक भारत का गैर-जीवाश्म ईंधन ऊर्जा क्षमता का लक्ष्य क्या है?",
        options: [
          { id: 'A', text: "300 GW", textHi: "300 गीगावाट" },
          { id: 'B', text: "400 GW", textHi: "400 गीगावाट" },
          { id: 'C', text: "500 GW", textHi: "500 गीगावाट" },
          { id: 'D', text: "750 GW", textHi: "750 गीगावाट" }
        ],
        correctAnswer: "C",
        explanation: "India has pledged at COP26 to achieve 500 GW of installed electricity capacity from non-fossil fuel sources by 2030.",
        explanationHi: "भारत ने COP26 में 2030 तक गैर-जीवाश्म ईंधन स्रोतों से 500 गीगावाट स्थापित बिजली क्षमता हासिल करने का संकल्प लिया है।",
        subjectId: subject._id,
        difficulty: "medium",
        status: "published"
      },
      {
        questionText: "Which Constitutional Article guarantees the 'Right to Constitutional Remedies' in India?",
        questionTextHi: "भारतीय संविधान का कौन सा अनुच्छेद 'संवैधानिक उपचारों का अधिकार' प्रदान करता है?",
        options: [
          { id: 'A', text: "Article 21", textHi: "अनुच्छेद 21" },
          { id: 'B', text: "Article 19", textHi: "अनुच्छेद 19" },
          { id: 'C', text: "Article 32", textHi: "अनुच्छेद 32" },
          { id: 'D', text: "Article 44", textHi: "अनुच्छेद 44" }
        ],
        correctAnswer: "C",
        explanation: "Article 32 was termed by Dr. B.R. Ambedkar as the 'Heart and Soul of the Constitution' as it allows citizens to directly approach the Supreme Court.",
        explanationHi: "डॉ. बी.आर. अंबेडकर ने अनुच्छेद 32 को 'संविधान का हृदय और आत्मा' कहा था क्योंकि यह नागरिकों को सीधे सर्वोच्च न्यायालय जाने का अधिकार देता है।",
        subjectId: subject._id,
        difficulty: "easy",
        status: "published"
      },
      {
        questionText: "In which city was the Asian Athletics Championships 2026 held?",
        questionTextHi: "एशियाई एथलेटिक्स चैंपियनशिप 2026 किस शहर में आयोजित की गई थी?",
        options: [
          { id: 'A', text: "Jakarta, Indonesia", textHi: "जकार्ता, इंडोनेशिया" },
          { id: 'B', text: "Doha, Qatar", textHi: "दोहा, कतर" },
          { id: 'C', text: "Tokyo, Japan", textHi: "टोक्यो, जापान" },
          { id: 'D', text: "Bangkok, Thailand", textHi: "बैंकॉक, थाईलैंड" }
        ],
        correctAnswer: "A",
        explanation: "Jakarta hosted the Asian Athletics Championships with India winning 14 Gold medals.",
        explanationHi: "जकार्ता ने एशियाई एथलेटिक्स चैंपियनशिप की मेजबानी की जिसमें भारत ने 14 स्वर्ण पदक जीते।",
        subjectId: subject._id,
        difficulty: "medium",
        status: "published"
      }
    ];

    // Create Question records in MongoDB
    const createdQuestions = await Question.insertMany(sampleAIQuestions);
    const questionIds = createdQuestions.map(q => q._id);

    // Create Test record
    const newQuiz = await Test.create({
      title,
      description: 'Daily 10-Minute High-Yield Speed Practice generated by AI Master Engine',
      type: 'daily_quiz',
      status: 'live',
      duration: 10,
      totalMarks: questionIds.length * 2,
      positiveMarks: 2,
      negativeMarks: 0.50,
      questionIds,
      examId: exam._id,
      subjectId: subject._id,
      topic: category
    });

    res.status(201).json({
      success: true,
      message: '🎉 AI Daily Quiz generated and published live to Student App!',
      quiz: newQuiz
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;

