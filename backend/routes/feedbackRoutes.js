import express from 'express';
import { Feedback } from '../models/Feedback.js';
import { protectAdmin, optionalAuth } from '../middleware/authMiddleware.js';

const router = express.Router();

// ── 1. PUBLIC: GET APPROVED FEEDBACKS & STATS FOR LANDING WEBSITE ──
router.get('/public', async (req, res) => {
  try {
    const reviews = await Feedback.find({ status: 'approved' })
      .sort({ isFeatured: -1, createdAt: -1 })
      .limit(20);

    const totalCount = await Feedback.countDocuments({ status: 'approved' });
    
    // Calculate real aggregate average rating
    const aggregate = await Feedback.aggregate([
      { $match: { status: 'approved' } },
      {
        $group: {
          _id: null,
          avgRating: { $avg: '$rating' },
          totalReviews: { $sum: 1 }
        }
      }
    ]);

    const avgRating = aggregate.length > 0 ? Number(aggregate[0].avgRating.toFixed(1)) : 5.0;
    const totalReviews = aggregate.length > 0 ? aggregate[0].totalReviews : 0;

    res.json({
      success: true,
      reviews,
      stats: {
        avgRating,
        totalReviews: totalReviews || reviews.length,
        totalCount
      }
    });
  } catch (err) {
    console.error('Error fetching public feedbacks:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch reviews', reviews: [] });
  }
});

// ── 2. CANDIDATE: SUBMIT POST-MOCK TEST FEEDBACK ──
router.post('/', optionalAuth, async (req, res) => {
  try {
    const {
      userName,
      userAvatar,
      targetExam,
      state,
      rating,
      comment,
      testId,
      testTitle
    } = req.body;

    if (!userName || !rating || !comment) {
      return res.status(400).json({
        success: false,
        message: 'Name, star rating, and feedback comment are required.'
      });
    }

    const cleanComment = String(comment).trim().slice(0, 1500);
    const cleanName = String(req.user?.name || userName).trim().slice(0, 80);

    const newFeedback = await Feedback.create({
      userId: req.user?._id ? String(req.user._id) : null,
      userName: cleanName,
      userAvatar: typeof userAvatar === 'string' && (userAvatar.startsWith('https://') || userAvatar.startsWith('/')) ? userAvatar.slice(0, 500) : '',
      targetExam: String(targetExam || 'Competitive Exams').trim().slice(0, 100),
      state: String(state || 'India').trim().slice(0, 60),
      rating: Math.max(1, Math.min(5, Number(rating) || 5)),
      comment: cleanComment,
      testId: testId ? String(testId).slice(0, 80) : null,
      testTitle: String(testTitle || '').slice(0, 160),
      status: 'pending', // Requires SuperAdmin verification before going live
      isFeatured: false,
    });

    res.status(201).json({
      success: true,
      message: 'Thank you for your valuable feedback! It will appear on the portal once verified by our quality desk.',
      feedback: newFeedback
    });
  } catch (err) {
    console.error('Error creating feedback:', err);
    res.status(500).json({ success: false, message: err.message || 'Failed to submit feedback' });
  }
});

// ── 3. SUPERADMIN: GET ALL FEEDBACKS (PENDING, APPROVED, REJECTED) ──
router.get('/admin', protectAdmin, async (req, res) => {
  try {
    const { status, search } = req.query;
    const query = {};

    if (status && status !== 'all') {
      query.status = status;
    }

    if (search) {
      query.$or = [
        { userName: { $regex: search, $options: 'i' } },
        { targetExam: { $regex: search, $options: 'i' } },
        { comment: { $regex: search, $options: 'i' } },
        { state: { $regex: search, $options: 'i' } },
      ];
    }

    const feedbacks = await Feedback.find(query).sort({ createdAt: -1 });
    const pendingCount = await Feedback.countDocuments({ status: 'pending' });
    const approvedCount = await Feedback.countDocuments({ status: 'approved' });
    const rejectedCount = await Feedback.countDocuments({ status: 'rejected' });

    res.json({
      success: true,
      feedbacks,
      counts: {
        all: feedbacks.length,
        pending: pendingCount,
        approved: approvedCount,
        rejected: rejectedCount,
      }
    });
  } catch (err) {
    console.error('Admin feedback fetch error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch admin feedback records' });
  }
});

// ── 4. SUPERADMIN: APPROVE / REJECT / TOGGLE FEATURED STATUS ──
router.patch('/admin/:id/status', protectAdmin, async (req, res) => {
  try {
    const { status, isFeatured } = req.body;
    const feedback = await Feedback.findById(req.params.id);

    if (!feedback) {
      return res.status(404).json({ success: false, message: 'Feedback record not found' });
    }

    if (status) feedback.status = status;
    if (typeof isFeatured === 'boolean') feedback.isFeatured = isFeatured;

    await feedback.save();

    res.json({
      success: true,
      message: `Feedback marked as ${feedback.status.toUpperCase()}`,
      feedback
    });
  } catch (err) {
    console.error('Feedback status update error:', err);
    res.status(500).json({ success: false, message: 'Failed to update feedback status' });
  }
});

// ── 5. SUPERADMIN: DELETE FEEDBACK ──
router.delete('/admin/:id', protectAdmin, async (req, res) => {
  try {
    const feedback = await Feedback.findByIdAndDelete(req.params.id);
    if (!feedback) {
      return res.status(404).json({ success: false, message: 'Feedback not found' });
    }
    res.json({ success: true, message: 'Feedback record deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to delete feedback' });
  }
});

export default router;
