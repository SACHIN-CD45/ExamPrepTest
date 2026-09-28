import express from 'express';
import mongoose from 'mongoose';
import { Bookmark } from '../models/Bookmark.js';
import { optionalAuth, authMiddleware } from '../middleware/authMiddleware.js';

const router = express.Router();

// Parse optional student JWT token if provided
router.use(optionalAuth);

// Helper to extract effective user ID from JWT auth or query/body
const getEffectiveUserId = (req) => {
  if (req.user?._id) return req.user._id;
  const paramId = req.query.userId || req.body.userId;
  if (paramId && mongoose.Types.ObjectId.isValid(paramId)) {
    return new mongoose.Types.ObjectId(paramId);
  }
  return null;
};

// 1. GET ALL BOOKMARKS FOR CANDIDATE
router.get('/', async (req, res) => {
  try {
    const userId = getEffectiveUserId(req);
    if (!userId) {
      return res.json({ success: true, count: 0, bookmarks: [] });
    }

    const bookmarks = await Bookmark.find({ userId })
      .sort({ createdAt: -1 })
      .lean();

    res.json({ success: true, count: bookmarks.length, bookmarks });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 2. TOGGLE / SAVE BOOKMARK
router.post('/toggle', async (req, res) => {
  try {
    const userId = getEffectiveUserId(req);
    const { questionId, question, questionHi, options, correctAnswer, explanation, explanationHi, subject, testId, testTitle, examName } = req.body;

    if (!userId) {
      return res.status(401).json({ success: false, error: 'Candidate authentication required to sync bookmarks' });
    }

    if (!questionId) {
      return res.status(400).json({ success: false, error: 'questionId is required' });
    }

    const existing = await Bookmark.findOne({ userId, questionId });

    if (existing) {
      await Bookmark.deleteOne({ _id: existing._id });
      return res.json({ success: true, isBookmarked: false, message: 'Bookmark removed successfully' });
    }

    const newBookmark = await Bookmark.create({
      userId,
      questionId: String(questionId),
      question: question || 'Question',
      questionHi: questionHi || '',
      options: Array.isArray(options) ? options : [],
      correctAnswer,
      explanation: explanation || '',
      explanationHi: explanationHi || '',
      subject: subject || 'General Studies',
      testId: testId || '',
      testTitle: testTitle || '',
      examName: examName || ''
    });

    res.status(201).json({ success: true, isBookmarked: true, bookmark: newBookmark });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 3. DELETE SPECIFIC BOOKMARK BY QUESTION ID
router.delete('/:questionId', async (req, res) => {
  try {
    const userId = getEffectiveUserId(req);
    const { questionId } = req.params;

    if (!userId) {
      return res.status(401).json({ success: false, error: 'Candidate authentication required' });
    }

    await Bookmark.deleteOne({ userId, questionId });
    res.json({ success: true, message: 'Bookmark removed' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 4. CLEAR ALL BOOKMARKS FOR CANDIDATE
router.delete('/', async (req, res) => {
  try {
    const userId = getEffectiveUserId(req);
    if (!userId) {
      return res.status(401).json({ success: false, error: 'Candidate authentication required' });
    }

    const result = await Bookmark.deleteMany({ userId });
    res.json({ success: true, message: 'All bookmarks cleared', deletedCount: result.deletedCount });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
