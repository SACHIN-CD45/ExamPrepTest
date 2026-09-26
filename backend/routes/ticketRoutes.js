import express from 'express';
import { SupportTicket } from '../models/SupportTicket.js';
import { protectAdmin, requireRole, optionalAuth } from '../middleware/authMiddleware.js';

const router = express.Router();

// ── 1. STUDENT: SUBMIT REPORT / DOUBT / QUESTION ISSUE (Public/Student) ──
router.post('/', optionalAuth, async (req, res) => {
  try {
    const { userId, userName, userEmail, questionId, questionText, testId, testTitle, issueType, subject, description } = req.body;
    const effectiveUserId = req.user ? req.user._id.toString() : (userId || 'guest_student');
    const effectiveUserName = req.user?.name || userName || 'Aspirant';
    const effectiveEmail = req.user?.email || userEmail || '';

    const ticket = await SupportTicket.create({
      userId: effectiveUserId,
      userName: effectiveUserName,
      userEmail: effectiveEmail,
      questionId,
      questionText: questionText || '',
      testId,
      testTitle: testTitle || '',
      issueType: issueType || 'QUESTION_TYPO',
      subject: subject || 'Question Report',
      description: description || 'Candidate reported an issue with this question.',
      status: 'OPEN',
      priority: issueType === 'WRONG_ANSWER_KEY' ? 'HIGH' : 'MEDIUM'
    });

    res.status(201).json({
      success: true,
      message: 'Your report has been submitted to the academic board. Ticket ID #' + ticket._id.toString().slice(-6),
      ticket
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── 1.5 STUDENT: GET MY TICKETS (Public/Student by userId) ──
router.get('/user/:userId', optionalAuth, async (req, res) => {
  try {
    const targetUserId = req.user ? req.user._id.toString() : req.params.userId;
    if (req.user && req.params.userId !== req.user._id.toString() && !['SUPER_ADMIN', 'ADMIN'].includes(req.user.role)) {
      return res.status(403).json({ success: false, error: 'Access denied.' });
    }
    const tickets = await SupportTicket.find({ userId: targetUserId }).sort({ createdAt: -1 });
    res.json({ success: true, count: tickets.length, tickets });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── 2. ADMIN: GET ALL TICKETS WITH FILTERS (Protected) ──
router.get('/', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN', 'MODERATOR'), async (req, res) => {
  try {
    const { status, issueType } = req.query;
    const filter = {};
    if (status && status !== 'all') filter.status = status;
    if (issueType && issueType !== 'all') filter.issueType = issueType;

    const tickets = await SupportTicket.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, count: tickets.length, tickets });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── 3. ADMIN: RESOLVE / UPDATE TICKET (Protected) ──
router.patch('/:id/resolve', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN', 'MODERATOR'), async (req, res) => {
  try {
    const { status, resolutionNotes, resolvedBy } = req.body;
    const ticket = await SupportTicket.findByIdAndUpdate(
      req.params.id,
      {
        status: status || 'RESOLVED',
        resolutionNotes: resolutionNotes || 'Reviewed and corrected by academic board.',
        resolvedBy: resolvedBy || req.user?.name || 'Super Admin',
        resolvedAt: new Date()
      },
      { new: true }
    );
    if (!ticket) return res.status(404).json({ success: false, error: 'Ticket not found' });
    res.json({ success: true, message: 'Ticket updated successfully', ticket });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

export default router;
