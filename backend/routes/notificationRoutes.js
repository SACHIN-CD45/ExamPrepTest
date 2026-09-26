import express from 'express';
import { Notification } from '../models/Notification.js';
import { protectAdmin, requireRole } from '../middleware/authMiddleware.js';

const router = express.Router();

// GET all broadcast notifications
router.get('/', async (req, res) => {
  try {
    const notifications = await Notification.find().sort({ createdAt: -1 }).limit(50);
    res.json({ success: true, count: notifications.length, notifications });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST send / broadcast notification (from SuperAdmin or System)
router.post('/', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    const notif = new Notification(req.body);
    await notif.save();
    res.status(201).json({ success: true, notification: notif });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// POST broadcast alias (Admin Only)
router.post('/broadcast', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    const notif = new Notification(req.body);
    await notif.save();
    res.status(201).json({ success: true, notification: notif });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// DELETE notification by ID (Admin Only)
router.delete('/:id', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    const deleted = await Notification.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ success: false, error: 'Notification not found' });
    }
    res.json({ success: true, message: 'Notification deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
