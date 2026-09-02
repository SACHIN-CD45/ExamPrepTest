import express from 'express';
import { TestAttempt } from '../models/TestAttempt.js';
import { User } from '../models/User.js';
import { protectAdmin, requireRole } from '../middleware/authMiddleware.js';

const router = express.Router();

// ── 1. ADMIN: GET ALL PROCTORING & FLAGGED TEST ATTEMPTS (Protected) ──
router.get('/flagged-attempts', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    const attempts = await TestAttempt.find()
      .sort({ createdAt: -1 })
      .limit(100);

    // Map and enrich with proctoring telemetry
    const proctoringLogs = attempts.map((att) => {
      const antiCheatEvents = att.antiCheatEvents || [];
      const tabSwitches = antiCheatEvents.filter(e => e.type === 'TAB_SWITCH' || e.type === 'BLUR').length;
      const fullscreenExits = antiCheatEvents.filter(e => e.type === 'FULLSCREEN_EXIT').length;
      const isSuspicious = tabSwitches >= 2 || fullscreenExits >= 2;

      return {
        attemptId: att._id,
        testId: att.testId,
        testTitle: att.testTitle,
        userName: att.userName,
        userAvatar: att.userAvatar,
        score: att.score,
        totalMarks: att.totalMarks,
        accuracy: att.accuracy,
        timeSpentSeconds: att.timeSpentSeconds,
        tabSwitches,
        fullscreenExits,
        proctoringStatus: isSuspicious ? 'FLAGGED' : 'CLEAN',
        events: antiCheatEvents,
        submittedAt: att.createdAt
      };
    });

    res.json({
      success: true,
      count: proctoringLogs.length,
      flaggedCount: proctoringLogs.filter(p => p.proctoringStatus === 'FLAGGED').length,
      logs: proctoringLogs
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── 2. ADMIN: DISQUALIFY CANDIDATE ATTEMPT (Protected) ──
router.post('/disqualify', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    const { attemptId, reason } = req.body;
    const attempt = await TestAttempt.findByIdAndUpdate(
      attemptId,
      {
        score: 0,
        percentile: 0,
        disqualified: true,
        disqualificationReason: reason || 'Anti-Cheat Violation (Excessive Tab Switching)'
      },
      { new: true }
    );

    res.json({
      success: true,
      message: 'Candidate has been disqualified from Leaderboard.',
      attempt
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
