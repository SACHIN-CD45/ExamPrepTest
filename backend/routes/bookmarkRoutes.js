import express from 'express';
import { Bookmark } from '../models/Bookmark.js';
import { optionalAuth, protectStudent } from '../middleware/authMiddleware.js';

const router = express.Router();

// 1. GET ALL BOOKMARKS FOR AUTHENTICATED CANDIDATE
router.get('/', optionalAuth, async (req, res) => {
  try {
    if (!req.user?._id) {
      return res.json({ success: true, count: 0, bookmarks: [] });
    }

    const bookmarks = await Bookmark.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .lean();

    res.json({ success: true, count: bookmarks.length, bookmarks });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 2. TOGGLE / SAVE BOOKMARK
router.post('/toggle', protectStudent, async (req, res) => {
  try {
    const userId = req.user._id;
    const { questionId, question, questionHi, options, correctAnswer, explanation, explanationHi, subject, testId, testTitle, examName } = req.body;

    if (!questionId) {
      return res.status(400).json({ success: false, error: 'questionId is required' });
    }

    const existing = await Bookmark.findOne({ userId, questionId: String(questionId) });

    if (existing) {
      await Bookmark.deleteOne({ _id: existing._id });
      return res.json({ success: true, isBookmarked: false, message: 'Bookmark removed successfully' });
    }

    const newBookmark = await Bookmark.create({
      userId,
      questionId: String(questionId),
      question: String(question || 'Question').slice(0, 4000),
      questionHi: String(questionHi || '').slice(0, 4000),
      options: Array.isArray(options) ? options.slice(0, 8) : [],
      correctAnswer,
      explanation: String(explanation || '').slice(0, 6000),
      explanationHi: String(explanationHi || '').slice(0, 6000),
      subject: String(subject || 'General Studies').slice(0, 120),
      testId: String(testId || '').slice(0, 100),
      testTitle: String(testTitle || '').slice(0, 200),
      examName: String(examName || '').slice(0, 200)
    });

    res.status(201).json({ success: true, isBookmarked: true, bookmark: newBookmark });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 3. DELETE SPECIFIC BOOKMARK BY QUESTION ID
router.delete('/:questionId', protectStudent, async (req, res) => {
  try {
    const userId = req.user._id;
    const { questionId } = req.params;

    await Bookmark.deleteOne({ userId, questionId: String(questionId) });
    res.json({ success: true, message: 'Bookmark removed' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 4. CLEAR ALL BOOKMARKS FOR CANDIDATE
router.delete('/', protectStudent, async (req, res) => {
  try {
    const result = await Bookmark.deleteMany({ userId: req.user._id });
    res.json({ success: true, message: 'All bookmarks cleared', deletedCount: result.deletedCount });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
