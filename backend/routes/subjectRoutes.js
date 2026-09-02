import express from 'express';
import { Subject } from '../models/Subject.js';
import { cacheEngine } from '../utils/cache.js';

const router = express.Router();

// GET /api/subjects — Public list of active subjects (Lean & Cached)
router.get('/', cacheEngine.middleware(120, 'subjects'), async (req, res) => {
  try {
    const subjects = await Subject.find().sort({ sortOrder: 1, name: 1 }).lean();
    res.json({ success: true, count: subjects.length, subjects });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
