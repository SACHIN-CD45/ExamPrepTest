import express from 'express';
import { Question } from '../models/Question.js';
import { protectAdmin, requireRole } from '../middleware/authMiddleware.js';

const router = express.Router();

// List questions
router.get('/', async (req, res) => {
  try {
    const { subjectId, difficulty } = req.query;
    const filter = {};
    if (subjectId) filter.subjectId = subjectId;
    if (difficulty) filter.difficulty = difficulty;

    const questions = await Question.find(filter);
    res.json({ success: true, count: questions.length, questions });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Add question (Admin Only)
router.post('/', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    const newQ = new Question(req.body);
    await newQ.save();
    res.status(201).json({ success: true, question: newQ });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// Bulk Import Questions (Admin Only)
router.post('/bulk', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    const { questions } = req.body;
    if (!Array.isArray(questions)) {
      return res.status(400).json({ success: false, error: 'questions array is required' });
    }
    const inserted = await Question.insertMany(questions);
    res.status(201).json({ success: true, count: inserted.length, questions: inserted });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// Get single question by ID
router.get('/:id', async (req, res) => {
  try {
    const question = await Question.findById(req.params.id).populate('subjectId', 'name slug');
    if (!question) return res.status(404).json({ success: false, error: 'Question not found' });
    res.json({ success: true, question });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Update / Edit Question (SuperAdmin Control)
router.put('/:id', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    const updated = await Question.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    );
    if (!updated) return res.status(404).json({ success: false, error: 'Question not found' });
    res.json({ success: true, question: updated, message: 'Question updated successfully' });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// Delete question (Admin Only)
router.delete('/:id', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    await Question.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Question deleted successfully' });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

export default router;
