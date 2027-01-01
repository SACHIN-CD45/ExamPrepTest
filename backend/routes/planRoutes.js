import express from 'express';
import mongoose from 'mongoose';
import { Plan } from '../models/Plan.js';
import { Course } from '../models/Course.js';
import { Enrollment } from '../models/Enrollment.js';
import { User } from '../models/User.js';
import { Coupon } from '../models/Coupon.js';
import { Notification } from '../models/Notification.js';
import { SubscriptionRequest } from '../models/SubscriptionRequest.js';
import { PaymentSettings } from '../models/PaymentSettings.js';
import { OMRSettings } from '../models/OMRSettings.js';
import { protectAdmin, protectStudent, requireRole, ADMIN_ROLES } from '../middleware/authMiddleware.js';
import { computeServerOrderTotals, createSumioPayGatewayOrder, verifySumioPayOrderStatus, unlockPaidOrderAtomic } from '../utils/paymentGatewayService.js';

const router = express.Router();
const DEFAULT_UPI_ID = process.env.DEFAULT_UPI_ID || '';

// ── 1. PUBLIC: GET ACTIVE SUBSCRIPTION PLANS (For Students) ──
router.get('/', async (req, res) => {
  try {
    const plans = await Plan.find({ isActive: true }).sort({ order: 1, price: 1 });
    res.json({ success: true, count: plans.length, plans });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── 2. STATIC SETTINGS & ADMIN ROUTES (MUST BE DEFINED BEFORE /:id) ──
router.get('/payment-settings', async (req, res) => {
  try {
    let settings = await PaymentSettings.findOne({ key: 'upi_config' });
    if (!settings) {
      settings = await PaymentSettings.create({
        key: 'upi_config',
        upiId: DEFAULT_UPI_ID,
        merchantName: 'Examlyn EdTech',
        qrNote: 'Examlyn Pass',
        instructions: 'Scan QR with any UPI app and enter the 12-digit UTR to submit for verification.',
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
    if (upiId !== undefined) settings.upiId = String(upiId).trim();
    if (merchantName !== undefined) settings.merchantName = String(merchantName).trim();
    if (qrNote !== undefined) settings.qrNote = String(qrNote).trim();
    if (instructions !== undefined) settings.instructions = String(instructions).trim();
    if (customQrImageUrl !== undefined) settings.customQrImageUrl = String(customQrImageUrl).trim();
    await settings.save();

    res.json({ success: true, message: 'UPI Payment settings updated successfully', settings });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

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

// ADMIN: GET ALL PLANS (Including Inactive/Drafts - Protected)
router.get('/admin/all', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    const plans = await Plan.find().sort({ order: 1, createdAt: -1 });
    res.json({ success: true, count: plans.length, plans });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ADMIN: GET ALL SUBSCRIPTION REQUESTS
router.get('/admin/requests', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    const { status, search } = req.query;
    const query = {};

    if (status && status !== 'all') {
      query.status = status;
    }

    if (search) {
      query.$or = [
        { userName: { $regex: String(search), $options: 'i' } },
        { userEmail: { $regex: String(search), $options: 'i' } },
        { utrNumber: { $regex: String(search), $options: 'i' } },
        { planName: { $regex: String(search), $options: 'i' } }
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
        all: pendingCount + approvedCount + rejectedCount,
        pending: pendingCount,
        approved: approvedCount,
        rejected: rejectedCount
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// CANDIDATE: CHECK STATUS OF THEIR LATEST REQUEST (Protected owner or admin)
router.get('/my-request/:userId', protectStudent, async (req, res) => {
  try {
    const isAdmin = ADMIN_ROLES.includes(req.user.role);
    if (req.params.userId !== req.user._id.toString() && !isAdmin) {
      return res.status(403).json({ success: false, error: 'Access denied.' });
    }
    const latestRequest = await SubscriptionRequest.findOne({
      userId: req.params.userId,
      itemType: { $ne: 'COURSE' },
    }).sort({ createdAt: -1 });
    res.json({ success: true, request: latestRequest });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PUBLIC: GET SINGLE PLAN BY ID (After all static routes!)
router.get('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ success: false, error: 'Plan not found' });
    }
    const plan = await Plan.findById(req.params.id);
    if (!plan) return res.status(404).json({ success: false, error: 'Plan not found' });
    res.json({ success: true, plan });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── 3. ADMIN: CREATE SUBSCRIPTION PLAN (Protected) ──
router.post('/', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    const { name, price, originalPrice, durationDays, durationLabel, badge, features, isPopular, isActive, order, notifyUsers = true } = req.body;
    
    if (!name || price === undefined) {
      return res.status(400).json({ success: false, error: 'Plan name and price are required.' });
    }

    const slug = req.body.slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-');

    const plan = await Plan.create({
      name,
      slug,
      description: req.body.description || '',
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

    if (notifyUsers && plan.isActive) {
      const savings = plan.originalPrice > plan.price ? ` (Save ₹${plan.originalPrice - plan.price})` : '';
      await Notification.create({
        title: `New Examlyn Pass: ${plan.name} at ₹${plan.price}`,
        message: `${plan.durationLabel || `${plan.durationDays} Days`} access${savings}. Unlock full mock tests, bilingual solutions & printable OMR kits.`,
        type: 'offer',
        targetAudience: 'All Candidates',
        discountLabel: `₹${plan.price}`,
        link: '/user/pass',
      }).catch(() => {});
    }

    res.status(201).json({ success: true, plan });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// ── 4. ADMIN: UPDATE PLAN (Protected) ──
router.patch('/:id', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ success: false, error: 'Plan not found' });
    }
    const { notifyUsers = false, ...updateData } = req.body;
    if (updateData.features && typeof updateData.features === 'string') {
      updateData.features = updateData.features.split(',').map(f => f.trim());
    }
    const plan = await Plan.findByIdAndUpdate(req.params.id, updateData, { new: true });
    if (!plan) return res.status(404).json({ success: false, error: 'Plan not found' });

    if (notifyUsers && plan.isActive) {
      const savings = plan.originalPrice > plan.price ? ` (Save ₹${plan.originalPrice - plan.price})` : '';
      await Notification.create({
        title: `Pass Updated: ${plan.name} — ₹${plan.price}`,
        message: `${plan.durationLabel || `${plan.durationDays} Days`} pass is now updated${savings}. Check the latest features on Examlyn Pass.`,
        type: 'offer',
        targetAudience: 'All Candidates',
        discountLabel: `₹${plan.price}`,
        link: '/user/pass',
      }).catch(() => {});
    }

    res.json({ success: true, plan });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// ── 5. ADMIN: DELETE PLAN (Protected) ──
router.delete('/:id', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ success: false, error: 'Plan not found' });
    }
    await Plan.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Plan removed successfully' });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// ── 5B. CANDIDATE: CREATE SUMIOPAY GATEWAY ORDER (Server-Authoritative Pricing + HTTPS Redirect) ──
router.post('/gateway/create-order', protectStudent, async (req, res) => {
  try {
    const { planId, couponCode, returnUrl } = req.body;
    const user = req.user;

    if (!planId || !mongoose.Types.ObjectId.isValid(planId)) {
      return res.status(400).json({ success: false, error: 'Invalid plan selected.' });
    }

    const plan = await Plan.findById(planId).lean();
    if (!plan || plan.isActive === false) {
      return res.status(404).json({ success: false, error: 'Selected plan not found or inactive.' });
    }

    const totals = await computeServerOrderTotals({
      baseAmount: plan.price,
      couponCode,
      includeGst: true,
    });

    const orderId = new mongoose.Types.ObjectId();
    const gwResult = await createSumioPayGatewayOrder({
      orderId,
      user,
      finalAmount: totals.finalAmount,
      itemTitle: plan.name,
      returnUrl: String(returnUrl || ''),
      metadata: {
        itemType: 'TEST_PASS',
        planId: String(plan._id),
        planName: plan.name,
        durationDays: plan.durationDays || 365,
        couponCode: totals.appliedCouponCode,
        discountAmount: totals.discountAmount,
      },
    });

    if (!gwResult.ok) {
      return res.status(200).json({
        success: false,
        error: gwResult.reason,
      });
    }

    const order = await SubscriptionRequest.create({
      _id: orderId,
      itemType: 'TEST_PASS',
      userId: user._id,
      userName: user.name || 'Candidate',
      userEmail: user.email,
      userPhone: user.phone || '',
      planId: plan._id,
      planName: plan.name,
      planDurationDays: plan.durationDays || 365,
      baseAmount: totals.baseAmount,
      discountAmount: totals.discountAmount,
      finalAmount: totals.finalAmount,
      couponCode: totals.appliedCouponCode,
      utrNumber: gwResult.gatewayRef,
      sumioPayOrderId: gwResult.sumioPayOrderId || '',
      exactPayableAmount: gwResult.exactAmount || totals.finalAmount,
      upiIntentUrl: gwResult.upiIntentUrl || '',
      checkoutUrl: gwResult.checkoutUrl || '',
      expiresAt: gwResult.expiresAt,
      upiIdUsed: 'sumiopay-gateway',
      status: 'pending',
    });

    res.status(201).json({
      success: true,
      orderId: order._id,
      sumioPayOrderId: gwResult.sumioPayOrderId,
      checkoutUrl: gwResult.checkoutUrl,
      qrImageUrl: gwResult.qrImageUrl,
      upiIntentUrl: gwResult.upiIntentUrl,
      upiLinks: gwResult.upiLinks,
      exactAmount: gwResult.exactAmount,
      baseAmount: totals.baseAmount,
      discountAmount: totals.discountAmount,
      gstAmount: totals.gstAmount,
      finalAmount: totals.finalAmount,
      couponCode: totals.appliedCouponCode,
      expiresAt: gwResult.expiresAt,
      provider: gwResult.provider,
      testMode: gwResult.testMode,
      request: order,
    });
  } catch (err) {
    res.status(err?.status || 500).json({ success: false, error: err.message });
  }
});

// ── 5C. CANDIDATE: CHECK & AUTO-VERIFY ORDER STATUS (Server-to-Server, Ownership Locked) ──
router.get('/gateway/status/:orderId', protectStudent, async (req, res) => {
  try {
    const { orderId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({ success: false, error: 'Invalid order ID.' });
    }
    const order = await SubscriptionRequest.findOne({ _id: orderId, userId: req.user._id });
    if (!order) {
      return res.status(404).json({ success: false, error: 'Order not found.' });
    }
    if (order.status === 'approved') {
      return res.json({ success: true, status: 'PAID', unlocked: true, order });
    }

    // Check SumioPay server-to-server first (handles payments finishing right before timer edge)
    if (order.sumioPayOrderId) {
      const remote = await verifySumioPayOrderStatus(order.sumioPayOrderId);
      if (remote.ok && remote.status === 'PAID') {
        const unlock = await unlockPaidOrderAtomic({
          request: order,
          numericExactAmount: remote.exactAmount,
          utr: remote.utrNumber,
          sourceLabel: 'SumioPay Status Verify',
        });
        if (unlock.unlocked) {
          return res.json({ success: true, status: 'PAID', unlocked: true, order: unlock.request });
        }
        return res.json({ success: true, status: 'ERROR', unlocked: false, error: unlock.error });
      }
      if (remote.ok && (remote.status === 'EXPIRED' || remote.status === 'CANCELLED')) {
        await SubscriptionRequest.findByIdAndUpdate(order._id, { status: 'expired' });
        return res.json({ success: true, status: remote.status, unlocked: false });
      }
    }

    if (order.expiresAt && Date.now() > new Date(order.expiresAt).getTime()) {
      await SubscriptionRequest.findByIdAndUpdate(order._id, { status: 'expired' });
      return res.json({ success: true, status: 'EXPIRED', unlocked: false });
    }

    return res.json({
      success: true,
      status: order.status === 'expired' ? 'EXPIRED' : 'PENDING',
      unlocked: false,
      expiresAt: order.expiresAt,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── 5D. TEACHER PORTAL: SERVER-AUTHORITATIVE QUOTA & COACHING PRO SUMIOPAY ──
const getCurrentMonthKey = () => {
  const d = new Date();
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
};

router.get('/teacher/status', protectStudent, async (req, res) => {
  try {
    let omr = await OMRSettings.findOne({ key: 'omr_config' }).lean();
    const freeQuotaMax = Number(omr?.teacherFreeQuota ?? 3);
    const teacherProPrice = Number(omr?.teacherProPrice ?? 199);
    const teacherProBooklets = Number(omr?.teacherProBooklets ?? 10);

    const user = await User.findById(req.user._id).select('teacherSubscription instituteName coachingWatermark').lean();
    const ts = user?.teacherSubscription || {};
    const monthKey = getCurrentMonthKey();
    const freeUsed = ts.freeQuotaMonth === monthKey ? Number(ts.freeQuotaUsed || 0) : 0;
    const isProActive = Boolean(
      ts.status === 'pro' &&
      (!ts.expiresAt || new Date(ts.expiresAt).getTime() > Date.now()) &&
      Number(ts.bookletsUsed || 0) < Number(ts.bookletsLimit || teacherProBooklets)
    );

    res.json({
      success: true,
      teacher: {
        isTeacherPro: isProActive,
        bookletsLimit: Number(ts.bookletsLimit || 0),
        bookletsUsed: Number(ts.bookletsUsed || 0),
        freeQuotaUsed: freeUsed,
        freeQuotaMax,
        teacherProPrice,
        teacherProBooklets,
        expiresAt: ts.expiresAt || null,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/teacher/consume-quota', protectStudent, async (req, res) => {
  try {
    const omr = await OMRSettings.findOne({ key: 'omr_config' }).lean();
    const freeQuotaMax = Number(omr?.teacherFreeQuota ?? 3);
    const monthKey = getCurrentMonthKey();

    const user = await User.findById(req.user._id).select('teacherSubscription').lean();
    const ts = user?.teacherSubscription || {};
    const isProValid = Boolean(ts.status === 'pro' && (!ts.expiresAt || new Date(ts.expiresAt).getTime() > Date.now()));

    if (isProValid && Number(ts.bookletsUsed || 0) < Number(ts.bookletsLimit || 10)) {
      const updated = await User.findOneAndUpdate(
        {
          _id: req.user._id,
          'teacherSubscription.status': 'pro',
          'teacherSubscription.bookletsUsed': { $lt: Number(ts.bookletsLimit || 10) },
        },
        { $inc: { 'teacherSubscription.bookletsUsed': 1 } },
        { new: true }
      ).select('teacherSubscription').lean();

      if (updated) {
        return res.json({
          success: true,
          mode: 'pro',
          bookletsUsed: updated.teacherSubscription.bookletsUsed,
          bookletsLimit: updated.teacherSubscription.bookletsLimit,
        });
      }
    }

    // Monthly Free Quota atomic check
    if (ts.freeQuotaMonth !== monthKey) {
      if (freeQuotaMax <= 0) {
        return res.status(402).json({ success: false, requireUpgrade: true, error: 'Coaching Pro required for branded booklet downloads.' });
      }
      await User.findByIdAndUpdate(req.user._id, {
        $set: { 'teacherSubscription.freeQuotaMonth': monthKey, 'teacherSubscription.freeQuotaUsed': 1 },
      });
      return res.json({ success: true, mode: 'free', freeQuotaUsed: 1, freeQuotaMax });
    }

    const updatedFree = await User.findOneAndUpdate(
      {
        _id: req.user._id,
        'teacherSubscription.freeQuotaMonth': monthKey,
        'teacherSubscription.freeQuotaUsed': { $lt: freeQuotaMax },
      },
      { $inc: { 'teacherSubscription.freeQuotaUsed': 1 } },
      { new: true }
    ).select('teacherSubscription').lean();

    if (!updatedFree) {
      return res.status(402).json({
        success: false,
        requireUpgrade: true,
        error: `Free monthly limit (${freeQuotaMax} booklets) reached. Upgrade to Coaching Pro via SumioPay to continue.`,
      });
    }

    return res.json({
      success: true,
      mode: 'free',
      freeQuotaUsed: updatedFree.teacherSubscription.freeQuotaUsed,
      freeQuotaMax,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/teacher/gateway/create-order', protectStudent, async (req, res) => {
  try {
    const omr = await OMRSettings.findOne({ key: 'omr_config' }).lean();
    const serverPrice = Math.max(1, Number(omr?.teacherProPrice ?? 199));
    const bookletsLimit = Math.max(1, Number(omr?.teacherProBooklets ?? 10));
    const user = req.user;

    const orderId = new mongoose.Types.ObjectId();
    const gwResult = await createSumioPayGatewayOrder({
      orderId,
      user,
      finalAmount: serverPrice,
      itemTitle: `Coaching Pro Pass (${bookletsLimit} Booklets)`,
      metadata: {
        itemType: 'TEACHER_PRO',
        bookletsLimit,
        durationDays: 30,
      },
    });

    if (!gwResult.ok) {
      return res.status(200).json({ success: false, error: gwResult.reason });
    }

    const order = await SubscriptionRequest.create({
      _id: orderId,
      itemType: 'TEACHER_PRO',
      teacherBookletsLimit: bookletsLimit,
      userId: user._id,
      userName: user.name || 'Educator',
      userEmail: user.email,
      userPhone: user.phone || '',
      planName: `Coaching Pro (${bookletsLimit} Booklets)`,
      planDurationDays: 30,
      baseAmount: serverPrice,
      discountAmount: 0,
      finalAmount: serverPrice,
      utrNumber: gwResult.gatewayRef,
      sumioPayOrderId: gwResult.sumioPayOrderId || '',
      exactPayableAmount: gwResult.exactAmount || serverPrice,
      upiIntentUrl: gwResult.upiIntentUrl || '',
      checkoutUrl: gwResult.checkoutUrl || '',
      expiresAt: gwResult.expiresAt,
      upiIdUsed: 'sumiopay-gateway',
      status: 'pending',
    });

    res.status(201).json({
      success: true,
      orderId: order._id,
      sumioPayOrderId: gwResult.sumioPayOrderId,
      checkoutUrl: gwResult.checkoutUrl,
      qrImageUrl: gwResult.qrImageUrl,
      upiLinks: gwResult.upiLinks,
      exactAmount: gwResult.exactAmount,
      finalAmount: serverPrice,
      bookletsLimit,
      expiresAt: gwResult.expiresAt,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/teacher/gateway/status/:orderId', protectStudent, async (req, res) => {
  try {
    const { orderId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({ success: false, error: 'Invalid order ID.' });
    }
    const order = await SubscriptionRequest.findOne({ _id: orderId, userId: req.user._id, itemType: 'TEACHER_PRO' });
    if (!order) return res.status(404).json({ success: false, error: 'Order not found.' });
    if (order.status === 'approved') {
      return res.json({ success: true, status: 'PAID', unlocked: true, order });
    }
    if (order.sumioPayOrderId) {
      const remote = await verifySumioPayOrderStatus(order.sumioPayOrderId);
      if (remote.ok && remote.status === 'PAID') {
        const unlock = await unlockPaidOrderAtomic({
          request: order,
          numericExactAmount: remote.exactAmount,
          utr: remote.utrNumber,
          sourceLabel: 'SumioPay Teacher Pro Verify',
        });
        if (unlock.unlocked) {
          return res.json({ success: true, status: 'PAID', unlocked: true, order: unlock.request });
        }
        return res.json({ success: true, status: 'ERROR', unlocked: false, error: unlock.error });
      }
      if (remote.ok && (remote.status === 'EXPIRED' || remote.status === 'CANCELLED')) {
        await SubscriptionRequest.findByIdAndUpdate(order._id, { status: 'expired' });
        return res.json({ success: true, status: remote.status, unlocked: false });
      }
    }
    if (order.expiresAt && Date.now() > new Date(order.expiresAt).getTime()) {
      await SubscriptionRequest.findByIdAndUpdate(order._id, { status: 'expired' });
      return res.json({ success: true, status: 'EXPIRED', unlocked: false });
    }
    return res.json({ success: true, status: 'PENDING', unlocked: false, expiresAt: order.expiresAt });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── 6. CANDIDATE: SUBMIT 12-DIGIT UTR PAYMENT FOR APPROVAL (Server-Side Pricing) ──
router.post('/submit-utr', protectStudent, async (req, res) => {
  try {
    const { planId, couponCode, utrNumber } = req.body;
    const user = req.user;

    if (!planId || !utrNumber) {
      return res.status(400).json({ success: false, error: 'Plan ID and 12-digit UTR number are required.' });
    }

    if (!mongoose.Types.ObjectId.isValid(planId)) {
      return res.status(400).json({ success: false, error: 'Invalid plan selected.' });
    }

    const cleanUtr = String(utrNumber).trim().toUpperCase();
    if (!/^[A-Z0-9]{10,24}$/.test(cleanUtr)) {
      return res.status(400).json({ success: false, error: 'Please enter a valid 12-digit UPI Reference / UTR Number.' });
    }

    // Anti-Fraud: Check if UTR already exists in database
    const existingUtr = await SubscriptionRequest.findOne({ utrNumber: cleanUtr });
    if (existingUtr) {
      return res.status(409).json({
        success: false,
        error: `This UTR number (${cleanUtr}) has already been submitted. If this is an error, please contact support.`
      });
    }

    const plan = await Plan.findById(planId);
    if (!plan || plan.isActive === false) {
      return res.status(404).json({ success: false, error: 'Selected plan not found or inactive.' });
    }

    // Server-authoritative pricing & coupon calculation
    const serverBaseAmount = Number(plan.price);
    let serverDiscountAmount = 0;
    let appliedCouponCode = '';

    if (couponCode && String(couponCode).trim()) {
      const cleanCode = String(couponCode).trim().toUpperCase();
      const coupon = await Coupon.findOne({ code: cleanCode, isActive: true });
      if (!coupon) {
        return res.status(400).json({ success: false, error: 'Invalid or inactive coupon code.' });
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
      if (serverBaseAmount < coupon.minOrderAmount) {
        return res.status(400).json({ success: false, error: `Minimum order of ₹${coupon.minOrderAmount} required for this coupon.` });
      }
      if (coupon.discountType === 'percentage') {
        serverDiscountAmount = Math.round((serverBaseAmount * coupon.discountValue) / 100);
        if (coupon.maxDiscountAmount && serverDiscountAmount > coupon.maxDiscountAmount) {
          serverDiscountAmount = coupon.maxDiscountAmount;
        }
      } else {
        serverDiscountAmount = coupon.discountValue;
      }
      serverDiscountAmount = Math.min(serverDiscountAmount, Math.max(0, serverBaseAmount - 1));
      appliedCouponCode = coupon.code;
    }

    const priceAfterDiscount = Math.max(0, serverBaseAmount - serverDiscountAmount);
    const gstAmount = Math.round(priceAfterDiscount * 0.18);
    const serverFinalAmount = priceAfterDiscount + gstAmount;

    // Fetch active UPI ID used
    const settings = await PaymentSettings.findOne({ key: 'upi_config' });
    const activeUpiId = settings?.upiId || DEFAULT_UPI_ID || 'unconfigured';

    const request = await SubscriptionRequest.create({
      userId: user._id,
      userName: user.name || 'Candidate',
      userEmail: user.email,
      userPhone: user.phone || '',
      planId: plan._id,
      planName: plan.name,
      planDurationDays: plan.durationDays || 365,
      baseAmount: serverBaseAmount,
      discountAmount: serverDiscountAmount,
      finalAmount: serverFinalAmount,
      couponCode: appliedCouponCode,
      utrNumber: cleanUtr,
      upiIdUsed: activeUpiId,
      status: 'pending'
    });

    res.status(201).json({
      success: true,
      message: 'Your payment reference (UTR) has been submitted for verification.',
      request
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ success: false, error: 'This UTR number has already been registered in our system.' });
    }
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── 7. ADMIN: APPROVE / REJECT SUBSCRIPTION REQUEST ──
router.patch('/admin/requests/:id/action', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, error: 'Invalid request ID.' });
    }
    const { action, remarks } = req.body; // action: 'approve' | 'reject'
    const request = await SubscriptionRequest.findById(req.params.id);

    if (!request) {
      return res.status(404).json({ success: false, error: 'Payment request record not found.' });
    }

    if (request.status !== 'pending') {
      return res.status(409).json({
        success: false,
        error: `This payment request has already been ${request.status}.`
      });
    }

    if (action === 'approve') {
      request.status = 'approved';
      request.approvedAt = new Date();
      request.approvedBy = req.user?._id || null;
      if (remarks) request.adminRemarks = String(remarks).slice(0, 500);
      await request.save();

      // Increment coupon usage atomically only if under maxUses cap
      if (request.couponCode) {
        await Coupon.findOneAndUpdate(
          { code: request.couponCode, $expr: { $lt: ['$usedCount', '$maxUses'] } },
          { $inc: { usedCount: 1 } }
        ).catch(() => {});
      }

      // Grant COURSE enrollment OR PRO PASS depending on itemType (extends active expiry rather than overwriting!)
      const existingUser = await User.findById(request.userId).select('subscription').lean();
      const existingExpiry = existingUser?.subscription?.expiresAt ? new Date(existingUser.subscription.expiresAt).getTime() : 0;
      const baseTime = existingExpiry > Date.now() ? existingExpiry : Date.now();
      const expiryDate = new Date(baseTime + (request.planDurationDays || 365) * 24 * 60 * 60 * 1000);
      if (request.itemType === 'COURSE' && request.courseId) {
        const enrollment = await Enrollment.findOneAndUpdate(
          { userId: request.userId, courseId: request.courseId },
          {
            enrollmentType: 'paid',
            amountPaid: Number(request.finalAmount) || 0,
            orderRef: request.utrNumber,
            status: 'active',
            enrolledAt: new Date(),
            expiresAt: expiryDate
          },
          { upsert: true, new: true }
        );
        const enrolledCount = await Enrollment.countDocuments({ courseId: request.courseId, status: 'active' });
        await Course.findByIdAndUpdate(request.courseId, { enrolledCount });
        return res.json({
          success: true,
          message: `Course payment approved! ${request.userName} now has full access to ${request.courseTitle || request.planName}.`,
          request,
          enrollment
        });
      }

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
      ).select('-passwordHash');

      return res.json({
        success: true,
        message: `Pass approved. ${request.userName} now has PRO access.`,
        request,
        user: updatedUser
      });
    } else if (action === 'reject') {
      request.status = 'rejected';
      request.adminRemarks = remarks ? String(remarks).slice(0, 500) : 'Payment could not be verified with bank records.';
      await request.save();

      return res.json({
        success: true,
        message: 'Payment request marked as rejected.',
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
