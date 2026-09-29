import express from 'express';
import jwt from 'jsonwebtoken';
import { processAssistantMessage, explainQuestionDetailed } from '../utils/rasaAssistantEngine.js';
import { User } from '../models/User.js';

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'prepmaster_super_admin_jwt_secret_key_2026';

// Optional Student Context Middleware
const extractStudentContext = async (req, res, next) => {
  try {
    let token = req.headers.authorization;
    if (token && token.startsWith('Bearer ')) {
      token = token.split(' ')[1];
      const decoded = jwt.verify(token, JWT_SECRET);
      if (decoded?.id) {
        req.student = { id: decoded.id };
      }
    }
  } catch (e) {
    // Session token invalid or guest - proceed gracefully without crashing
  }
  next();
};

/**
 * POST /api/assistant/chat
 * Multi-turn conversational endpoint powered by Rasa NLU & DB grounding
 */
router.post('/chat', extractStudentContext, async (req, res) => {
  try {
    const { message, conversationHistory = [], studentContext = {} } = req.body;

    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Message content is required.'
      });
    }

    const context = {
      ...studentContext,
      userId: req.student?.id || studentContext.userId || null
    };

    const response = await processAssistantMessage({
      message: message.trim(),
      conversationHistory,
      studentContext: context
    });

    res.json(response);
  } catch (err) {
    console.error('💥 [Assistant Chat Error]:', err);
    res.status(500).json({
      success: false,
      error: err.message || 'Assistant failed to generate response.'
    });
  }
});

/**
 * POST /api/assistant/explain-question
 * Detailed pedagogical explanation of a question and distractor analysis
 */
router.post('/explain-question', async (req, res) => {
  try {
    const {
      questionId,
      questionText,
      questionTextHi,
      options,
      correctAnswer,
      explanation,
      userSelectedAnswer
    } = req.body;

    const explanationResult = await explainQuestionDetailed({
      questionId,
      questionText,
      questionTextHi,
      options,
      correctAnswer,
      explanation,
      userSelectedAnswer
    });

    res.json(explanationResult);
  } catch (err) {
    console.error('💥 [Assistant Explain Question Error]:', err);
    res.status(500).json({
      success: false,
      error: err.message || 'Failed to explain question.'
    });
  }
});

/**
 * GET /api/assistant/quick-prompts
 * Returns contextual quick prompt pills based on target exam or goal
 */
router.get('/quick-prompts', (req, res) => {
  const { examName = '' } = req.query;
  const exam = String(examName).trim();

  const basePrompts = [
    'Show My Weak Areas & Mistakes',
    'Important Formulas & Identities',
    exam ? `${exam} Syllabus & Pattern` : 'Exam Syllabus & Marking Pattern',
    exam ? `Recommend Best ${exam} Mock Test` : 'Recommend Best Mock Test for Me',
    '30-Day Preparation Timetable',
    'How to Reduce Negative Marking?'
  ];

  res.json({
    success: true,
    prompts: basePrompts
  });
});

export default router;
