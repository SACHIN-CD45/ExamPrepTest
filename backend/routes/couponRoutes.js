import express from 'express';
import { Coupon } from '../models/Coupon.js';
import { Notification } from '../models/Notification.js';
import { protectAdmin, requireRole } from '../middleware/authMiddleware.js';

const router = express.Router();

const broadcastOfferNotification = async (coupon, isUpdate = false) => {
  try {
    if (!coupon?.isActive) return;
    const discountLabel = coupon.discountType === 'percentage'
      ? `${coupon.discountValue}% OFF`
      : `Flat ₹${coupon.discountValue} OFF`;
    const expiry = coupon.validTill
      ? ` Valid till ${new Date(coupon.validTill).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}.`
      : '';
    await Notification.create({
      title: isUpdate
        ? `Offer Updated: ${discountLabel} with ${coupon.code}`
        : `New Pass Offer: ${discountLabel} (${coupon.code})`,
      message: `${coupon.description || 'Limited-time discount on Examlyn Pass.'} Use code ${coupon.code} at checkout${coupon.minOrderAmount ? ` (min order ₹${coupon.minOrderAmount})` : ''}.${expiry}`,
      type: 'offer',
      targetAudience: 'All Candidates',
      promoCode: coupon.code,
      discountLabel,
      link: `/user/pass?coupon=${encodeURIComponent(coupon.code)}`,
    });
  } catch (err) {
    console.warn('[Offer Broadcast Warning]:', err?.message || err);
  }
};

// ── 0. PUBLIC: GET ACTIVE NON-EXPIRED OFFERS / COUPONS (For /user/pass & Landing) ──
router.get('/active', async (req, res) => {
  try {
    const now = new Date();
    const coupons = await Coupon.find({
      isActive: true,
      validTill: { $gte: now },
      $or: [{ validFrom: { $exists: false } }, { validFrom: null }, { validFrom: { $lte: now } }],
      $expr: { $lt: ['$usedCount', '$maxUses'] },
    })
      .select('code description discountType discountValue minOrderAmount maxDiscountAmount validTill')
      .sort({ discountValue: -1, createdAt: -1 })
      .limit(10)
      .lean();

    res.json({ success: true, count: coupons.length, coupons });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── 1. STUDENT: VALIDATE COUPON CODE (Public) ──
router.post('/validate', async (req, res) => {
  try {
    const { code, orderAmount = 0 } = req.body;
    if (!code) return res.status(400).json({ success: false, error: 'Promo code is required' });

    const cleanCode = code.trim().toUpperCase();
    const coupon = await Coupon.findOne({ code: cleanCode, isActive: true });

    if (!coupon) {
      return res.status(404).json({ success: false, error: 'Invalid or expired coupon code.' });
    }

    if (coupon.validFrom && new Date() < new Date(coupon.validFrom)) {
      return res.status(400).json({ success: false, error: 'This coupon code is not active yet.' });
    }

    if (new Date() > new Date(coupon.validTill)) {
      return res.status(400).json({ success: false, error: 'This coupon code has expired.' });
    }

    if (coupon.usedCount >= coupon.maxUses) {
      return res.status(400).json({ success: false, error: 'Coupon usage limit has been reached.' });
    }

    if (orderAmount < coupon.minOrderAmount) {
      return res.status(400).json({
        success: false,
        error: `Minimum order amount of ₹${coupon.minOrderAmount} required for this coupon.`
      });
    }

    // Calculate discount
    let discountAmount = 0;
    if (coupon.discountType === 'percentage') {
      discountAmount = Math.round((orderAmount * coupon.discountValue) / 100);
      if (coupon.maxDiscountAmount && discountAmount > coupon.maxDiscountAmount) {
        discountAmount = coupon.maxDiscountAmount;
      }
    } else {
      discountAmount = coupon.discountValue;
    }

    // Ensure discount doesn't exceed orderAmount (keep minimum ₹1 payable)
    if (discountAmount >= orderAmount) {
      discountAmount = Math.max(0, orderAmount - 1);
    }

    res.json({
      success: true,
      message: `Coupon '${coupon.code}' applied successfully!`,
      coupon: {
        code: coupon.code,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
        discountAmount,
        finalPayableAmount: Math.max(0, orderAmount - discountAmount)
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── 2. ADMIN: GET ALL COUPONS (Protected) ──
router.get('/', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    const coupons = await Coupon.find().sort({ createdAt: -1 });
    res.json({ success: true, count: coupons.length, coupons });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── 3. ADMIN: CREATE COUPON (Protected) ──
router.post('/', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    const { code, description, discountType, discountValue, minOrderAmount, maxDiscountAmount, maxUses, validTill, isActive, notifyUsers = true } = req.body;
    
    if (!code) {
      return res.status(400).json({ success: false, error: 'Coupon code is required.' });
    }

    const coupon = await Coupon.create({
      code: code.trim().toUpperCase(),
      description: description || 'Special Promo Offer',
      discountType: discountType || 'percentage',
      discountValue: Number(discountValue || 10),
      minOrderAmount: Number(minOrderAmount || 0),
      maxDiscountAmount: Number(maxDiscountAmount || 100),
      maxUses: Number(maxUses || 1000),
      validTill: validTill ? new Date(validTill) : new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
      isActive: isActive !== undefined ? isActive : true
    });

    if (notifyUsers && coupon.isActive) {
      await broadcastOfferNotification(coupon, false);
    }

    res.status(201).json({ success: true, coupon, notified: Boolean(notifyUsers && coupon.isActive) });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// ── 4. ADMIN: UPDATE COUPON (Protected) ──
router.patch('/:id', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    const { notifyUsers = false, ...updates } = req.body;
    if (updates.code) updates.code = String(updates.code).trim().toUpperCase();
    const coupon = await Coupon.findByIdAndUpdate(req.params.id, updates, { new: true });
    if (!coupon) return res.status(404).json({ success: false, error: 'Coupon not found' });

    if (notifyUsers && coupon.isActive) {
      await broadcastOfferNotification(coupon, true);
    }

    res.json({ success: true, coupon, notified: Boolean(notifyUsers && coupon.isActive) });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// ── 5. ADMIN: DELETE COUPON (Protected) ──
router.delete('/:id', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    await Coupon.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Coupon deleted successfully' });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

export default router;
