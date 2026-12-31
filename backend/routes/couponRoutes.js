import express from 'express';
import { Coupon } from '../models/Coupon.js';
import { protectAdmin, requireRole } from '../middleware/authMiddleware.js';

const router = express.Router();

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
    const { code, description, discountType, discountValue, minOrderAmount, maxDiscountAmount, maxUses, validTill, isActive } = req.body;
    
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

    res.status(201).json({ success: true, coupon });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// ── 4. ADMIN: UPDATE COUPON (Protected) ──
router.patch('/:id', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    const coupon = await Coupon.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!coupon) return res.status(404).json({ success: false, error: 'Coupon not found' });
    res.json({ success: true, coupon });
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
