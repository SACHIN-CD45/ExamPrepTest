import express from 'express';
import { SupportTicket } from '../models/SupportTicket.js';
import { protectAdmin, protectStudent, requireRole, optionalAuth } from '../middleware/authMiddleware.js';

const router = express.Router();

// ── 1. STUDENT: SUBMIT REPORT / DOUBT / QUESTION ISSUE (Public/Student) ──
router.post('/', optionalAuth, async (req, res) => {
  try {
    const { userName, userEmail, questionId, questionText, testId, testTitle, issueType, subject, description } = req.body;
    const effectiveUserId = req.user ? req.user._id.toString() : 'guest_student';
    const effectiveUserName = req.user?.name || String(userName || 'Aspirant').slice(0, 80);
    const effectiveEmail = req.user?.email || String(userEmail || '').slice(0, 120);

    const ticket = await SupportTicket.create({
      userId: effectiveUserId,
      userName: effectiveUserName,
      userEmail: effectiveEmail,
      questionId,
      questionText: String(questionText || '').slice(0, 2000),
      testId,
      testTitle: String(testTitle || '').slice(0, 200),
      issueType: issueType || 'QUESTION_TYPO',
      subject: String(subject || 'Question Report').slice(0, 200),
      description: String(description || 'Candidate reported an issue with this question.').slice(0, 3000),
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

// ── 1.5 STUDENT: GET MY TICKETS (Protected owner or admin) ──
router.get('/user/:userId', protectStudent, async (req, res) => {
  try {
    const isAdmin = ['SUPER_ADMIN', 'ADMIN', 'MODERATOR'].includes(req.user.role);
    if (req.params.userId !== req.user._id.toString() && !isAdmin) {
      return res.status(403).json({ success: false, error: 'Access denied.' });
    }
    const tickets = await SupportTicket.find({ userId: req.params.userId }).sort({ createdAt: -1 });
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

// ── 4. ADMIN: REPLY TO TICKET ──
router.post('/:id/reply', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN', 'MODERATOR'), async (req, res) => {
  try {
    const { message } = req.body;
    if (!message || !String(message).trim()) {
      return res.status(400).json({ success: false, error: 'Reply message is required.' });
    }
    const ticket = await SupportTicket.findByIdAndUpdate(
      req.params.id,
      {
        status: 'RESOLVED',
        resolutionNotes: String(message).trim().slice(0, 2000),
        resolvedBy: req.user?.name || 'Super Admin',
        resolvedAt: new Date()
      },
      { new: true }
    );
    if (!ticket) return res.status(404).json({ success: false, error: 'Ticket not found' });
    res.json({ success: true, message: 'Reply saved and ticket marked resolved.', ticket });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// ── 5. ADMIN: UPDATE TICKET STATUS ──
router.patch('/:id/status', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN', 'MODERATOR'), async (req, res) => {
  try {
    const allowed = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'REJECTED'];
    const nextStatus = String(req.body?.status || '').toUpperCase();
    if (!allowed.includes(nextStatus)) {
      return res.status(400).json({ success: false, error: 'Invalid status value.' });
    }
    const ticket = await SupportTicket.findByIdAndUpdate(
      req.params.id,
      { status: nextStatus, ...(nextStatus === 'RESOLVED' ? { resolvedBy: req.user?.name || 'Super Admin', resolvedAt: new Date() } : {}) },
      { new: true }
    );
    if (!ticket) return res.status(404).json({ success: false, error: 'Ticket not found' });
    res.json({ success: true, ticket });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

export default router;
