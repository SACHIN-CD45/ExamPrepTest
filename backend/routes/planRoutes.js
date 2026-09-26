import express from 'express';
import mongoose from 'mongoose';
import { Plan } from '../models/Plan.js';
import { User } from '../models/User.js';
import { protectAdmin, requireRole, optionalAuth } from '../middleware/authMiddleware.js';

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
      mockTestsLimit: req.body.mockTestsLimit !== undefined ? Number(req.body.mockTestsLimit) : -1,
      omrDownloadsLimit: req.body.omrDownloadsLimit !== undefined ? Number(req.body.omrDownloadsLimit) : -1,
      targetRole: req.body.targetRole || 'ALL',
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

import { SubscriptionRequest } from '../models/SubscriptionRequest.js';
import { PaymentSettings } from '../models/PaymentSettings.js';

// ── 6. PAYMENT SETTINGS (Active UPI ID & Merchant Name) ──
router.get('/payment-settings', async (req, res) => {
  try {
    let settings = await PaymentSettings.findOne({ key: 'upi_config' });
    if (!settings) {
      settings = await PaymentSettings.create({
        key: 'upi_config',
        upiId: 'zk6388502-1@okhdfcbank',
        merchantName: 'Examlyn EdTech',
        qrNote: 'Examlyn Pass',
        instructions: 'Scan QR with Google Pay, PhonePe, or Paytm. Enter 12-digit UTR to unlock instantly.',
        isActive: true
      });
    }
    res.json({ success: true, settings });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.put('/admin/payment-settings', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    const { upiId, merchantName, qrNote, instructions, customQrImageUrl } = req.body;
    let settings = await PaymentSettings.findOne({ key: 'upi_config' });
    if (!settings) {
      settings = new PaymentSettings({ key: 'upi_config' });
    }
    if (upiId !== undefined) settings.upiId = upiId.trim();
    if (merchantName !== undefined) settings.merchantName = merchantName.trim();
    if (qrNote !== undefined) settings.qrNote = qrNote.trim();
    if (instructions !== undefined) settings.instructions = instructions.trim();
    if (customQrImageUrl !== undefined) settings.customQrImageUrl = customQrImageUrl.trim();
    await settings.save();

    res.json({ success: true, message: 'UPI Payment settings updated successfully', settings });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── 6B. OMR SETTINGS & MONETIZATION (SuperAdmin Configurable) ──
import { OMRSettings } from '../models/OMRSettings.js';

router.get('/omr-settings', async (req, res) => {
  try {
    let settings = await OMRSettings.findOne({ key: 'omr_config' });
    if (!settings) {
      settings = await OMRSettings.create({
        key: 'omr_config',
        teacherFreeQuota: 3,
        teacherProPrice: 199,
        teacherProBooklets: 10,
        studentPassPrice: 49,
        enableAiCameraScan: true,
      });
    }
    res.json({ success: true, settings });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.put('/admin/omr-settings', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    const { teacherFreeQuota, teacherProPrice, teacherProBooklets, studentPassPrice, enableAiCameraScan } = req.body;
    let settings = await OMRSettings.findOne({ key: 'omr_config' });
    if (!settings) {
      settings = new OMRSettings({ key: 'omr_config' });
    }

    if (teacherFreeQuota !== undefined) settings.teacherFreeQuota = Number(teacherFreeQuota);
    if (teacherProPrice !== undefined) settings.teacherProPrice = Number(teacherProPrice);
    if (teacherProBooklets !== undefined) settings.teacherProBooklets = Number(teacherProBooklets);
    if (studentPassPrice !== undefined) settings.studentPassPrice = Number(studentPassPrice);
    if (enableAiCameraScan !== undefined) settings.enableAiCameraScan = !!enableAiCameraScan;

    await settings.save();
    res.json({ success: true, message: 'OMR settings updated successfully', settings });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── 7. CANDIDATE: SUBMIT 12-DIGIT UTR PAYMENT FOR APPROVAL ──
router.post('/submit-utr', optionalAuth, async (req, res) => {
  try {
    const { planId, userId, userName, userEmail, userPhone, finalAmount, baseAmount, discountAmount, couponCode, utrNumber } = req.body;
    const effectiveUserId = req.user ? req.user._id : userId;

    if (!planId || !effectiveUserId || !utrNumber) {
      return res.status(400).json({ success: false, error: 'Plan ID, User ID, and 12-digit UTR number are required.' });
    }

    const cleanUtr = String(utrNumber).trim().toUpperCase();
    if (cleanUtr.length < 10) {
      return res.status(400).json({ success: false, error: 'Please enter a valid 12-digit UPI Reference / UTR Number.' });
    }

    // Anti-Fraud: Check if UTR already exists in database
    const existingUtr = await SubscriptionRequest.findOne({ utrNumber: cleanUtr });
    if (existingUtr) {
      return res.status(409).json({
        success: false,
        error: `This UTR number (${cleanUtr}) has already been submitted. If this is an error, please contact support@examlyn.in.`
      });
    }

    const plan = await Plan.findById(planId);
    if (!plan) {
      return res.status(404).json({ success: false, error: 'Selected plan not found.' });
    }

    const user = await User.findById(effectiveUserId);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User account not found. Please log in first.' });
    }

    // Fetch active UPI ID used
    const settings = await PaymentSettings.findOne({ key: 'upi_config' });
    const activeUpiId = settings?.upiId || 'zk6388502-1@okhdfcbank';

    const request = await SubscriptionRequest.create({
      userId: user._id,
      userName: userName || user.name || 'Candidate',
      userEmail: userEmail || user.email,
      userPhone: userPhone || user.phone || '',
      planId: plan._id,
      planName: plan.name,
      planDurationDays: plan.durationDays || 365,
      baseAmount: Number(baseAmount || plan.price),
      discountAmount: Number(discountAmount || 0),
      finalAmount: Number(finalAmount || plan.price),
      couponCode: couponCode || '',
      utrNumber: cleanUtr,
      upiIdUsed: activeUpiId,
      status: 'pending'
    });

    res.status(201).json({
      success: true,
      message: '✅ Your payment reference (UTR) has been submitted successfully! SuperAdmin will verify and activate your pass shortly.',
      request
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ success: false, error: 'This UTR number has already been registered in our system.' });
    }
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── 8. CANDIDATE: CHECK STATUS OF THEIR LATEST REQUEST ──
router.get('/my-request/:userId', optionalAuth, async (req, res) => {
  try {
    const targetUserId = req.user ? req.user._id.toString() : req.params.userId;
    if (req.user && req.params.userId !== req.user._id.toString() && !['SUPER_ADMIN', 'ADMIN'].includes(req.user.role)) {
      return res.status(403).json({ success: false, error: 'Access denied.' });
    }
    const latestRequest = await SubscriptionRequest.findOne({ userId: targetUserId }).sort({ createdAt: -1 });
    res.json({ success: true, request: latestRequest });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── 9. ADMIN: GET ALL SUBSCRIPTION REQUESTS ──
router.get('/admin/requests', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    const { status, search } = req.query;
    const query = {};

    if (status && status !== 'all') {
      query.status = status;
    }

    if (search) {
      query.$or = [
        { userName: { $regex: search, $options: 'i' } },
        { userEmail: { $regex: search, $options: 'i' } },
        { utrNumber: { $regex: search, $options: 'i' } },
        { planName: { $regex: search, $options: 'i' } }
      ];
    }

    const requests = await SubscriptionRequest.find(query).sort({ createdAt: -1 });
    const pendingCount = await SubscriptionRequest.countDocuments({ status: 'pending' });
    const approvedCount = await SubscriptionRequest.countDocuments({ status: 'approved' });
    const rejectedCount = await SubscriptionRequest.countDocuments({ status: 'rejected' });

    res.json({
      success: true,
      requests,
      counts: {
        all: requests.length,
        pending: pendingCount,
        approved: approvedCount,
        rejected: rejectedCount
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── 10. ADMIN: APPROVE / REJECT SUBSCRIPTION REQUEST ──
router.patch('/admin/requests/:id/action', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    const { action, remarks } = req.body; // action: 'approve' | 'reject'
    const request = await SubscriptionRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({ success: false, error: 'Payment request record not found.' });
    }

    if (action === 'approve') {
      request.status = 'approved';
      request.approvedAt = new Date();
      request.approvedBy = req.user?._id || null;
      if (remarks) request.adminRemarks = remarks;
      await request.save();

      // Instantly grant PRO status to candidate
      const expiryDate = new Date(Date.now() + (request.planDurationDays || 365) * 24 * 60 * 60 * 1000);
      const updatedUser = await User.findByIdAndUpdate(
        request.userId,
        {
          subscription: {
            status: 'pro',
            planId: request.planId,
            planName: request.planName,
            purchasedAt: new Date(),
            expiresAt: expiryDate
          }
        },
        { new: true }
      );

      return res.json({
        success: true,
        message: `✅ Pass Approved! ${request.userName} has been successfully granted PRO access.`,
        request,
        user: updatedUser
      });
    } else if (action === 'reject') {
      request.status = 'rejected';
      request.adminRemarks = remarks || 'Payment could not be verified with bank records.';
      await request.save();

      return res.json({
        success: true,
        message: `Payment request marked as Rejected.`,
        request
      });
    } else {
      return res.status(400).json({ success: false, error: 'Invalid action. Must be approve or reject.' });
    }
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
