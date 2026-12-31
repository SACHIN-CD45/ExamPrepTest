import express from 'express';
import { MistakeVault } from '../models/MistakeVault.js';
import { optionalAuth, protectStudent } from '../middleware/authMiddleware.js';

const router = express.Router();

// ── 1. GET USER MISTAKES ──
router.get('/', optionalAuth, async (req, res) => {
  try {
    const { subject, status = 'unmastered' } = req.query;

    // Strict access control: only return authenticated candidate's own mistakes
    if (!req.user?._id) {
      return res.json({
        success: true,
        totalMistakes: 0,
        masteredCount: 0,
        subjects: [],
        mistakes: []
      });
    }
    const effectiveUserId = req.user._id.toString();

    const filter = { userId: effectiveUserId };
    if (status === 'unmastered') {
      filter.isMastered = false;
    } else if (status === 'mastered') {
      filter.isMastered = true;
    }

    if (subject && subject !== 'all') {
      filter.subjectName = subject;
    }

    const mistakes = await MistakeVault.find(filter)
      .sort({ updatedAt: -1, reviewCount: -1 });

    const totalMistakes = await MistakeVault.countDocuments({ userId: effectiveUserId, isMastered: false });
    const masteredCount = await MistakeVault.countDocuments({ userId: effectiveUserId, isMastered: true });

    // Extract subjects
    const subjects = await MistakeVault.distinct('subjectName', { userId: effectiveUserId });

    res.json({
      success: true,
      totalMistakes,
      masteredCount,
      subjects,
      mistakes
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── 2. TOGGLE MASTERED STATUS ──
router.post('/toggle-mastered', protectStudent, async (req, res) => {
  try {
    const { mistakeId, isMastered } = req.body;
    const query = { _id: mistakeId };
    if (!['SUPER_ADMIN', 'ADMIN'].includes(req.user.role)) {
      query.userId = req.user._id.toString();
    }
    const updated = await MistakeVault.findOneAndUpdate(
      query,
      { isMastered: Boolean(isMastered) },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ success: false, error: 'Mistake record not found or unauthorized' });
    }

    res.json({ success: true, mistake: updated });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── 3. GENERATE 1-CLICK DRILL FROM MISTAKES ──
router.post('/generate-drill', protectStudent, async (req, res) => {
  try {
    const effectiveUserId = req.user._id.toString();
    const { subject, limit = 15 } = req.body;

    const filter = { userId: effectiveUserId, isMastered: false };
    if (subject && subject !== 'all') {
      filter.subjectName = subject;
    }

    const mistakes = await MistakeVault.find(filter).limit(Number(limit));

    if (mistakes.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No unmastered mistakes found in your vault to generate a drill.'
      });
    }

    // Map questions to test format
    const drillQuestions = mistakes.map((m) => ({
      _id: m.questionId,
      id: m.questionId,
      questionText: m.questionText,
      questionTextHi: m.questionTextHi,
      options: m.options,
      correctAnswer: m.correctAnswer,
      explanation: m.explanation,
      explanationHi: m.explanationHi,
      subjectName: m.subjectName,
      difficulty: m.difficulty
    }));

    const drillTest = {
      id: `mistake-drill-${Date.now()}`,
      _id: `mistake-drill-${Date.now()}`,
      title: subject && subject !== 'all' ? `Targeted Mistake Re-Test: ${subject}` : 'All Subjects Mistake Elimination Drill',
      subtitle: `Targeted practice of ${drillQuestions.length} previously incorrect questions`,
      examName: 'Error Elimination Drill',
      duration: Math.max(5, drillQuestions.length * 1.5),
      durationMinutes: Math.max(5, Math.ceil(drillQuestions.length * 1.5)),
      totalQuestions: drillQuestions.length,
      totalMarks: drillQuestions.length * 2,
      positiveMarks: 2,
      negativeMarks: 0.50,
      isMistakeDrill: true,
      questionIds: drillQuestions.map(q => q._id),
      questions: drillQuestions
    };

    res.json({ success: true, test: drillTest });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
