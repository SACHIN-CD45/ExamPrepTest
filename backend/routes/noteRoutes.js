import express from 'express';
import { Note } from '../models/Note.js';
import { cacheEngine } from '../utils/cache.js';
import { protectAdmin, requireRole } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', cacheEngine.middleware(60, 'notes'), async (req, res) => {
  try {
    const nowGate = new Date();
    const filter = {
      status: { $ne: 'archived' },
      $and: [
        {
          $or: [
            { status: { $in: ['published', null] } },
            { status: { $exists: false } },
            { status: 'scheduled', scheduledAt: { $lte: nowGate } }
          ]
        }
      ]
    };
    if (req.query.categoryId) filter.categoryId = req.query.categoryId;
    if (req.query.subjectId) filter.subjectId = req.query.subjectId;
    if (req.query.examId) filter.examIds = req.query.examId;

    const notes = await Note.find(filter)
      .populate({ path: 'subjectId', select: 'name icon', strictPopulate: false })
      .populate({ path: 'examIds', select: 'name conductingBody', strictPopulate: false })
      .populate({ path: 'categoryIds', select: 'name', strictPopulate: false })
      .sort({ createdAt: -1 })
      .lean();

    res.json({ success: true, count: notes.length, notes });
  } catch (err) {
    console.error('Note fetch error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const note = await Note.findById(req.params.id)
      .populate({ path: 'subjectId', select: 'name icon', strictPopulate: false })
      .populate({ path: 'examIds', select: 'name conductingBody', strictPopulate: false })
      .lean();

    if (!note) return res.status(404).json({ success: false, error: 'Note capsule not found' });
    res.json({ success: true, note });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    const note = new Note(req.body);
    await note.save();
    cacheEngine.invalidateByTag('notes');
    cacheEngine.delPattern('*note*');
    res.status(201).json({ success: true, note });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.put('/:id', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    const note = await Note.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!note) return res.status(404).json({ success: false, error: 'Note not found' });
    cacheEngine.invalidateByTag('notes');
    cacheEngine.delPattern('*note*');
    res.json({ success: true, note });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.delete('/:id', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    await Note.findByIdAndDelete(req.params.id);
    cacheEngine.invalidateByTag('notes');
    cacheEngine.delPattern('*note*');
    res.json({ success: true, message: 'Note permanently removed from MongoDB database' });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

export default router;
