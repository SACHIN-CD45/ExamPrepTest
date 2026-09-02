import express from 'express';
import { Banner } from '../models/Banner.js';
import { cacheEngine } from '../utils/cache.js';

const router = express.Router();

// GET /api/banners — Public list of active banners for student home screen (Lean & Cached)
router.get('/', cacheEngine.middleware(60, 'banners'), async (req, res) => {
  try {
    const banners = await Banner.find({ isActive: true })
      .populate('testId', 'title duration totalMarks positiveMarks negativeMarks type status examId attemptsCount')
      .sort({ sortOrder: 1, createdAt: -1 })
      .lean();

    res.json({ success: true, count: banners.length, banners });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
