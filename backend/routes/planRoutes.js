import express from 'express';
import mongoose from 'mongoose';
import { Plan } from '../models/Plan.js';
import { User } from '../models/User.js';
import { protectAdmin, requireRole } from '../middleware/authMiddleware.js';

const router = express.Router();

// ── 1. PUBLIC: GET ACTIVE SUBSCRIPTION PLANS (For Students) ──
router.get('/', async (req, res) => {
  try {
    const plans = await Plan.find({ isActive: true }).sort({ order: 1, price: 1 });
    res.json({ success: true, count: plans.length, plans });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const plan = await Plan.findById(req.params.id);
    if (!plan) return res.status(404).json({ success: false, error: 'Plan not found' });
    res.json({ success: true, plan });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── 2. ADMIN: GET ALL PLANS (Including Inactive/Drafts - Protected) ──
router.get('/admin/all', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    const plans = await Plan.find().sort({ order: 1, createdAt: -1 });
    res.json({ success: true, count: plans.length, plans });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── 3. ADMIN: CREATE SUBSCRIPTION PLAN (Protected) ──
router.post('/', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    const { name, price, originalPrice, durationDays, durationLabel, badge, features, isPopular, isActive, order } = req.body;
    
    if (!name || price === undefined) {
      return res.status(400).json({ success: false, error: 'Plan name and price are required.' });
    }

    const slug = req.body.slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-');

    const plan = await Plan.create({
      name,
      slug,
      price: Number(price),
      originalPrice: Number(originalPrice || price * 2),
      durationDays: Number(durationDays || 30),
      durationLabel: durationLabel || `${durationDays} Days`,
      badge: badge || '',
      features: Array.isArray(features) ? features : (features ? features.split(',').map(f => f.trim()) : []),
      isPopular: !!isPopular,
      isActive: isActive !== undefined ? isActive : true,
      order: Number(order || 0)
    });

    res.status(201).json({ success: true, plan });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// ── 4. ADMIN: UPDATE PLAN (Protected) ──
router.patch('/:id', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    const updateData = { ...req.body };
    if (updateData.features && typeof updateData.features === 'string') {
      updateData.features = updateData.features.split(',').map(f => f.trim());
    }
    const plan = await Plan.findByIdAndUpdate(req.params.id, updateData, { new: true });
    if (!plan) return res.status(404).json({ success: false, error: 'Plan not found' });
    res.json({ success: true, plan });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// ── 5. ADMIN: DELETE PLAN (Protected) ──
router.delete('/:id', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    await Plan.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Plan removed successfully' });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// ── 6. STUDENT: PURCHASE / ACTIVATE PASS (Instant Payment Simulation) ──
router.post('/subscribe', async (req, res) => {
  try {
    const { planId, userId, email, paymentId, couponCode, finalAmount } = req.body;

    const plan = await Plan.findById(planId);
    if (!plan) return res.status(404).json({ success: false, error: 'Subscription plan not found' });

    const expiryDate = new Date(Date.now() + plan.durationDays * 24 * 60 * 60 * 1000);

    const query = userId && userId !== 'guest_student' && mongoose.Types.ObjectId.isValid(userId)
      ? { _id: userId }
      : (email ? { email: email.toLowerCase().trim() } : null);

    let updatedUser = null;
    if (query) {
      updatedUser = await User.findOneAndUpdate(
        query,
        {
          subscription: {
            status: 'pro',
            planId: plan._id,
            planName: plan.name,
            purchasedAt: new Date(),
            expiresAt: expiryDate
          }
        },
        { new: true }
      );
    }

    res.json({
      success: true,
      message: `🎉 Congratulations! ${plan.name} has been activated successfully on your account.`,
      subscription: {
        status: 'pro',
        planName: plan.name,
        expiresAt: expiryDate,
        amountPaid: finalAmount || plan.price,
        transactionId: paymentId || `TXN_${Date.now()}`
      },
      user: updatedUser
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
