import express from 'express';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import { processAssistantMessage, explainQuestionDetailed, solveDoubtWithTeacher } from '../utils/rasaAssistantEngine.js';
import { extractTextFromImage } from '../utils/documentIngestionService.js';
import { User } from '../models/User.js';
import { JWT_SECRET } from '../middleware/authMiddleware.js';

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 } // 15MB max photo size
});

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

/**
 * Primary photo reader using Gemini Vision REST API (accurate on math, LaTeX, Hindi & handwriting).
 * Falls back gracefully to null if GEMINI_API_KEY is unset or the request fails.
 */
async function readQuestionImageWithGeminiVision(imageBuffer, mimeType = 'image/jpeg') {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !imageBuffer) return null;

  try {
    const base64Data = imageBuffer.toString('base64');
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 18000);

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: 'Transcribe the academic question in this image accurately (keep Hindi/English wording, options A-D if visible, and write mathematical equations cleanly in plain or LaTeX form). Output ONLY the transcribed question text, nothing else.'
              },
              {
                inlineData: {
                  mimeType: mimeType || 'image/jpeg',
                  data: base64Data
                }
              }
            ]
          }
        ],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: 1024
        }
      })
    });
    clearTimeout(timer);

    if (!res.ok) return null;
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    return text.trim() || null;
  } catch (err) {
    console.warn('[Assistant Vision] Gemini Vision skipped:', err?.message);
    return null;
  }
}

/**
 * POST /api/assistant/solve-doubt
 * Multimodal AI Teacher doubt resolution (Gemini Vision + Tesseract fallback or typed question)
 */
router.post('/solve-doubt', upload.single('image'), extractStudentContext, async (req, res) => {
  try {
    let questionText = (req.body.questionText || '').trim();
    const subjectGuru = req.body.subjectGuru || 'auto';
    const examTarget = req.body.examTarget || '';
    let scanEngine = 'text';

    // If student uploaded or clicked photo, try Gemini Vision first (better for math/Hindi/handwriting), then Tesseract OCR
    if (req.file) {
      const mime = String(req.file.mimetype || 'image/jpeg').toLowerCase();
      if (!mime.startsWith('image/')) {
        return res.status(400).json({
          success: false,
          error: 'Please upload a valid image file (JPG, PNG, or WEBP).'
        });
      }

      let ocrText = await readQuestionImageWithGeminiVision(req.file.buffer, mime);
      if (ocrText) {
        scanEngine = 'gemini-vision';
      } else {
        try {
          const ocrResult = await extractTextFromImage(req.file.buffer, 'eng+hin');
          ocrText = (ocrResult?.text || '').trim();
          if (ocrText) scanEngine = 'tesseract-ocr';
        } catch (ocrErr) {
          console.warn('[Assistant OCR] Fallback failed:', ocrErr?.message);
        }
      }

      if (ocrText) {
        questionText = questionText ? `${questionText}\n\n[Scanned Question]:\n${ocrText}` : ocrText;
      } else if (!questionText) {
        return res.status(422).json({
          success: false,
          error: 'Could not read text clearly from this image. Please capture a brighter, focused photo or type the question.'
        });
      }
    }

    if (!questionText) {
      return res.status(400).json({
        success: false,
        error: 'Please provide a question text or upload a clear photo of the doubt.'
      });
    }

    const solutionResult = await solveDoubtWithTeacher({
      questionText,
      subjectGuru,
      examTarget,
      studentContext: {
        userId: req.student?.id || null
      }
    });

    res.json({ ...solutionResult, scanEngine });
  } catch (err) {
    console.error('💥 [Assistant Solve Doubt Error]:', err);
    res.status(500).json({
      success: false,
      error: err.message || 'Failed to solve doubt with AI Teacher.'
    });
  }
});

/**
 * GET /api/assistant/sample-doubts
 * Returns representative questions across subjects for 1-click test
 */
router.get('/sample-doubts', (req, res) => {
  const sampleDoubts = [
    {
      subject: 'maths',
      title: 'Quadratic Equation Roots',
      text: 'Find the nature of the roots of the quadratic equation 2x^2 - 4x + 3 = 0. Does it have real or imaginary roots?'
    },
    {
      subject: 'maths',
      title: 'Trigonometric Identity',
      text: 'Prove that (sin theta) / (1 + cos theta) + (1 + cos theta) / (sin theta) = 2 cosec theta.'
    },
    {
      subject: 'science',
      title: 'Kinetic Energy & Momentum',
      text: 'If the linear momentum of a body is increased by 50%, find the percentage increase in its kinetic energy.'
    },
    {
      subject: 'science',
      title: 'Ohm\'s Law & Resistance',
      text: 'A wire of resistance R is stretched to double its original length. What will be its new resistance?'
    },
    {
      subject: 'reasoning',
      title: 'Syllogism Deduction',
      text: 'Statements: All pens are books. Some books are pencils. Conclusions: I. Some pens are pencils. II. No pen is pencil.'
    },
    {
      subject: 'gs',
      title: 'Fundamental Rights & Article 21',
      text: 'Explain the scope of Article 21 of the Indian Constitution with respect to Right to Privacy and Menaka Gandhi case.'
    }
  ];

  res.json({
    success: true,
    samples: sampleDoubts
  });
});

export default router;
