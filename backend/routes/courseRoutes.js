import express from 'express';
import mongoose from 'mongoose';
import { Course } from '../models/Course.js';
import { VideoLecture } from '../models/VideoLecture.js';
import { Enrollment } from '../models/Enrollment.js';
import { SubscriptionRequest } from '../models/SubscriptionRequest.js';
import { PaymentSettings } from '../models/PaymentSettings.js';
import { Coupon } from '../models/Coupon.js';
import { protectAdmin, protectStudent, optionalAuth, requireRole, ADMIN_ROLES } from '../middleware/authMiddleware.js';
import { logAdminAction } from '../utils/auditLogger.js';
import { computeServerOrderTotals, createSumioPayGatewayOrder, verifySumioPayOrderStatus, unlockPaidOrderAtomic } from '../utils/paymentGatewayService.js';

const router = express.Router();

const detectVideoProvider = (url = '') => {
  const lower = String(url).toLowerCase();
  if (lower.includes('youtube.com') || lower.includes('youtu.be')) return 'youtube';
  if (lower.includes('vimeo.com')) return 'vimeo';
  if (lower.includes('.m3u8')) return 'hls';
  return 'mp4';
};

const isSafeUrl = (url = '') => {
  if (!url) return false;
  const trimmed = String(url).trim();
  return trimmed.startsWith('https://') || trimmed.startsWith('http://') || trimmed.startsWith('/');
};

const toSlug = (text = '') =>
  String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80) + '-' + Math.random().toString(36).slice(2, 6);

const refreshCourseLectureCount = async (courseId) => {
  const count = await VideoLecture.countDocuments({ courseId, isPublished: { $ne: false } });
  await Course.findByIdAndUpdate(courseId, { totalLectures: count });
  return count;
};

/* ==========================================================================
   1. ADMIN ROUTES (MUST BE REGISTERED BEFORE /:id)
   ========================================================================== */
router.get('/admin/all', protectAdmin, async (req, res) => {
  try {
    const courses = await Course.find()
      .populate('categoryId', 'name slug')
      .populate('examId', 'name slug')
      .sort({ sortOrder: 1, createdAt: -1 })
      .lean();

    const courseIds = courses.map(c => c._id);
    const lectureCounts = await VideoLecture.aggregate([
      { $match: { courseId: { $in: courseIds } } },
      { $group: { _id: '$courseId', count: { $sum: 1 }, freeCount: { $sum: { $cond: ['$isFreePreview', 1, 0] } } } }
    ]);
    const enrollCounts = await Enrollment.aggregate([
      { $match: { courseId: { $in: courseIds }, status: 'active' } },
      { $group: { _id: '$courseId', total: { $sum: 1 }, free: { $sum: { $cond: [{ $eq: ['$enrollmentType', 'free'] }, 1, 0] } }, paid: { $sum: { $cond: [{ $eq: ['$enrollmentType', 'paid'] }, 1, 0] } } } }
    ]);

    const lecMap = Object.fromEntries(lectureCounts.map(l => [String(l._id), l]));
    const enrMap = Object.fromEntries(enrollCounts.map(e => [String(e._id), e]));

    const enriched = courses.map(c => ({
      ...c,
      totalLectures: lecMap[String(c._id)]?.count || 0,
      freePreviewCount: lecMap[String(c._id)]?.freeCount || 0,
      enrolledTotal: enrMap[String(c._id)]?.total || 0,
      freeEnrolledCount: enrMap[String(c._id)]?.free || 0,
      paidEnrolledCount: enrMap[String(c._id)]?.paid || 0
    }));

    res.json({ success: true, count: enriched.length, courses: enriched });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/admin/enrollments', protectAdmin, async (req, res) => {
  try {
    const { type, courseId } = req.query;
    const filter = {};
    if (type && ['free', 'paid', 'admin_grant'].includes(type)) filter.enrollmentType = type;
    if (courseId && mongoose.Types.ObjectId.isValid(courseId)) filter.courseId = courseId;

    const enrollments = await Enrollment.find(filter)
      .populate('userId', 'name email phone role')
      .populate('courseId', 'title isFree price targetLabel')
      .sort({ enrolledAt: -1 })
      .limit(200)
      .lean();

    const [freeCount, paidCount, adminGrantCount] = await Promise.all([
      Enrollment.countDocuments({ enrollmentType: 'free', status: 'active' }),
      Enrollment.countDocuments({ enrollmentType: 'paid', status: 'active' }),
      Enrollment.countDocuments({ enrollmentType: 'admin_grant', status: 'active' })
    ]);

    res.json({
      success: true,
      counts: { free: freeCount, paid: paidCount, adminGrant: adminGrantCount, total: freeCount + paidCount + adminGrantCount },
      enrollments
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/admin/:id/lectures', protectAdmin, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, error: 'Invalid course ID' });
    }
    const lectures = await VideoLecture.find({ courseId: req.params.id })
      .populate('linkedTestId', 'title duration totalQuestions')
      .sort({ chapterName: 1, order: 1, createdAt: 1 })
      .lean();
    res.json({ success: true, count: lectures.length, lectures });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN', 'CONTENT_MANAGER'), async (req, res) => {
  try {
    const {
      title, subtitle, description, thumbnailUrl, categoryId, examId, targetLabel,
      instructorName, instructorTitle, language, isFree, price, originalPrice,
      validityDays, syllabusHighlights, tags, isPublished, isFeatured, sortOrder
    } = req.body;

    if (!title || !String(title).trim()) {
      return res.status(400).json({ success: false, error: 'Course title is required.' });
    }

    const freeFlag = isFree !== undefined ? Boolean(isFree) : Number(price || 0) === 0;
    const course = await Course.create({
      title: String(title).trim().slice(0, 180),
      slug: req.body.slug ? String(req.body.slug).toLowerCase().trim() : toSlug(title),
      subtitle: String(subtitle || '').trim().slice(0, 260),
      description: String(description || '').trim(),
      thumbnailUrl: isSafeUrl(thumbnailUrl) ? String(thumbnailUrl).trim() : '',
      categoryId: categoryId && mongoose.Types.ObjectId.isValid(categoryId) ? categoryId : null,
      examId: examId && mongoose.Types.ObjectId.isValid(examId) ? examId : null,
      targetLabel: String(targetLabel || '').trim().slice(0, 100),
      instructorName: String(instructorName || 'Examlyn Faculty').trim().slice(0, 100),
      instructorTitle: String(instructorTitle || 'Subject Expert').trim().slice(0, 100),
      language: ['Bilingual', 'Hindi', 'English'].includes(language) ? language : 'Bilingual',
      isFree: freeFlag,
      price: freeFlag ? 0 : Math.max(0, Number(price) || 0),
      originalPrice: freeFlag ? 0 : Math.max(0, Number(originalPrice) || Number(price) || 0),
      validityDays: Math.max(1, Number(validityDays) || 365),
      syllabusHighlights: Array.isArray(syllabusHighlights)
        ? syllabusHighlights.map(s => String(s).trim()).filter(Boolean)
        : (typeof syllabusHighlights === 'string' ? syllabusHighlights.split('\n').map(s => s.trim()).filter(Boolean) : []),
      tags: Array.isArray(tags)
        ? tags.map(s => String(s).trim()).filter(Boolean)
        : (typeof tags === 'string' ? tags.split(',').map(s => s.trim()).filter(Boolean) : []),
      isPublished: isPublished !== undefined ? Boolean(isPublished) : true,
      isFeatured: Boolean(isFeatured),
      sortOrder: Number(sortOrder) || 0,
      createdBy: req.user._id
    });

    await logAdminAction(req, 'CREATE_COURSE', 'COURSE', course._id, { title: course.title });
    res.status(201).json({ success: true, course });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.patch('/:id', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN', 'CONTENT_MANAGER'), async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, error: 'Invalid course ID' });
    }
    const ALLOWED_COURSE_FIELDS = [
      'title', 'slug', 'subtitle', 'description', 'thumbnailUrl', 'categoryId', 'examId',
      'targetLabel', 'instructorName', 'instructorTitle', 'language', 'isFree', 'price',
      'originalPrice', 'validityDays', 'syllabusHighlights', 'tags', 'isPublished', 'isFeatured', 'sortOrder'
    ];
    const updates = {};
    for (const field of ALLOWED_COURSE_FIELDS) {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    }
    if (updates.thumbnailUrl !== undefined && updates.thumbnailUrl !== '' && !isSafeUrl(updates.thumbnailUrl)) {
      return res.status(400).json({ success: false, error: 'Invalid thumbnail URL.' });
    }
    if (updates.title !== undefined) updates.title = String(updates.title).trim().slice(0, 180);
    if (updates.subtitle !== undefined) updates.subtitle = String(updates.subtitle).trim().slice(0, 260);
    if (updates.targetLabel !== undefined) updates.targetLabel = String(updates.targetLabel).trim().slice(0, 100);
    if (updates.categoryId === '' || updates.categoryId === null) updates.categoryId = null;
    if (updates.examId === '' || updates.examId === null) updates.examId = null;
    if (typeof updates.syllabusHighlights === 'string') {
      updates.syllabusHighlights = updates.syllabusHighlights.split('\n').map(s => s.trim()).filter(Boolean);
    }
    if (typeof updates.tags === 'string') {
      updates.tags = updates.tags.split(',').map(s => s.trim()).filter(Boolean);
    }
    if (updates.price !== undefined) updates.price = Math.max(0, Number(updates.price) || 0);
    if (updates.originalPrice !== undefined) updates.originalPrice = Math.max(0, Number(updates.originalPrice) || 0);
    if (updates.validityDays !== undefined) updates.validityDays = Math.max(1, Number(updates.validityDays) || 365);
    if (updates.isFree === true) {
      updates.price = 0;
      updates.originalPrice = 0;
    }

    const course = await Course.findByIdAndUpdate(req.params.id, updates, { new: true });
    if (!course) return res.status(404).json({ success: false, error: 'Course not found' });
    await logAdminAction(req, 'UPDATE_COURSE', 'COURSE', course._id, { title: course.title });
    res.json({ success: true, course });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.delete('/:id', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, error: 'Invalid course ID' });
    }
    await VideoLecture.deleteMany({ courseId: req.params.id });
    await Enrollment.deleteMany({ courseId: req.params.id });
    await Course.findByIdAndDelete(req.params.id);
    await logAdminAction(req, 'DELETE_COURSE', 'COURSE', req.params.id, {});
    res.json({ success: true, message: 'Course and its lectures removed.' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Check student's latest payment request for a course
router.get('/:id/my-request', protectStudent, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, error: 'Invalid course ID.' });
    }
    const request = await SubscriptionRequest.findOne({
      itemType: 'COURSE',
      courseId: req.params.id,
      userId: req.user._id
    }).sort({ createdAt: -1 }).lean();
    res.json({ success: true, request: request || null });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Direct Paid Course Purchase via SumioPay Gateway (Server-authoritative pricing + HTTPS redirect)
router.post('/:id/gateway/create-order', protectStudent, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, error: 'Invalid course ID.' });
    }
    const { couponCode, returnUrl } = req.body;
    const course = await Course.findById(req.params.id).lean();
    if (!course) return res.status(404).json({ success: false, error: 'Course not found.' });
    if (course.isFree || Number(course.price || 0) <= 0) {
      return res.status(400).json({ success: false, error: 'This batch is free — click Enroll Free instead.' });
    }

    const totals = await computeServerOrderTotals({
      baseAmount: course.price,
      couponCode,
      includeGst: false,
    });

    const orderId = new mongoose.Types.ObjectId();
    const gwResult = await createSumioPayGatewayOrder({
      orderId,
      user: req.user,
      finalAmount: totals.finalAmount,
      itemTitle: `Batch: ${course.title}`,
      returnUrl: String(returnUrl || ''),
      metadata: {
        itemType: 'COURSE',
        courseId: String(course._id),
        courseTitle: course.title,
        durationDays: course.validityDays || 365,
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
      itemType: 'COURSE',
      userId: req.user._id,
      userName: req.user.name || 'Student',
      userEmail: req.user.email,
      userPhone: req.user.phone || '',
      courseId: course._id,
      courseTitle: course.title,
      planName: `Course: ${course.title}`,
      planDurationDays: course.validityDays || 365,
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

// Check & Auto-Verify Course Order Status (Server-to-Server, Ownership Locked)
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

// Direct Paid Course Purchase via UPI / UTR (Server-verified pricing & coupon math)
router.post('/:id/submit-utr', protectStudent, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, error: 'Invalid course ID.' });
    }
    const { utrNumber, couponCode } = req.body;
    const cleanUtr = String(utrNumber || '').trim().toUpperCase();
    if (!/^[A-Z0-9]{10,24}$/.test(cleanUtr)) {
      return res.status(400).json({ success: false, error: 'Please enter a valid 10-24 character alphanumeric UPI UTR / Transaction ID.' });
    }

    const course = await Course.findById(req.params.id).lean();
    if (!course) return res.status(404).json({ success: false, error: 'Course not found.' });
    if (course.isFree || Number(course.price || 0) <= 0) {
      return res.status(400).json({ success: false, error: 'This batch is free — click Enroll Free instead.' });
    }

    const existingUtr = await SubscriptionRequest.findOne({ utrNumber: cleanUtr }).lean();
    if (existingUtr) {
      return res.status(409).json({ success: false, error: 'This UTR / Transaction ID has already been submitted.' });
    }

    const baseAmount = Number(course.price);
    let discountAmount = 0;
    let appliedCode = '';
    if (couponCode && String(couponCode).trim()) {
      const code = String(couponCode).trim().toUpperCase();
      const coupon = await Coupon.findOne({ code, isActive: true }).lean();
      if (!coupon) {
        return res.status(400).json({ success: false, error: 'Invalid or inactive coupon code.' });
      }
      if (coupon.validFrom && new Date() < new Date(coupon.validFrom)) {
        return res.status(400).json({ success: false, error: 'This coupon is not active yet.' });
      }
      if (coupon.validTill && new Date() > new Date(coupon.validTill)) {
        return res.status(400).json({ success: false, error: 'This coupon code has expired.' });
      }
      if (coupon.maxUses && (coupon.usedCount || 0) >= coupon.maxUses) {
        return res.status(400).json({ success: false, error: 'This coupon usage limit has been reached.' });
      }
      if (coupon.minOrderAmount && baseAmount < coupon.minOrderAmount) {
        return res.status(400).json({ success: false, error: `Minimum order ₹${coupon.minOrderAmount} required for this coupon.` });
      }
      if (coupon.discountType === 'percentage') {
        discountAmount = Math.round((baseAmount * Number(coupon.discountValue || 0)) / 100);
        if (coupon.maxDiscountAmount) discountAmount = Math.min(discountAmount, Number(coupon.maxDiscountAmount));
      } else {
        discountAmount = Number(coupon.discountValue || 0);
      }
      discountAmount = Math.min(discountAmount, Math.max(0, baseAmount - 1));
      appliedCode = code;
    }

    const finalAmount = Math.max(1, baseAmount - discountAmount);
    const paySettings = await PaymentSettings.findOne({ key: 'upi_config' }).lean();

    const order = await SubscriptionRequest.create({
      itemType: 'COURSE',
      userId: req.user._id,
      userName: req.user.name || 'Student',
      userEmail: req.user.email,
      userPhone: req.user.phone || '',
      courseId: course._id,
      courseTitle: course.title,
      planName: `Course: ${course.title}`,
      planDurationDays: course.validityDays || 365,
      baseAmount,
      discountAmount,
      finalAmount,
      couponCode: appliedCode,
      utrNumber: cleanUtr,
      upiIdUsed: paySettings?.upiId || '',
      status: 'pending'
    });

    res.status(201).json({
      success: true,
      message: 'Course payment submitted! Access unlocks automatically once verified by Admin.',
      request: order
    });
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ success: false, error: 'This UTR / Transaction ID has already been submitted.' });
    }
    res.status(500).json({ success: false, error: err.message });
  }
});

// Admin grant course access to a student
router.post('/:id/grant-access', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN'), async (req, res) => {
  try {
    const { userId } = req.body;
    if (!mongoose.Types.ObjectId.isValid(req.params.id) || !mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ success: false, error: 'Valid course ID and user ID are required.' });
    }
    const course = await Course.findById(req.params.id);
    if (!course) return res.status(404).json({ success: false, error: 'Course not found.' });

    const enrollment = await Enrollment.findOneAndUpdate(
      { userId, courseId: course._id },
      {
        enrollmentType: 'admin_grant',
        status: 'active',
        enrolledAt: new Date(),
        expiresAt: new Date(Date.now() + (course.validityDays || 365) * 86400000)
      },
      { upsert: true, new: true }
    );
    const enrolledCount = await Enrollment.countDocuments({ courseId: course._id, status: 'active' });
    await Course.findByIdAndUpdate(course._id, { enrolledCount });
    res.json({ success: true, enrollment });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Lectures CRUD
router.post('/:id/lectures', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN', 'CONTENT_MANAGER'), async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, error: 'Invalid course ID' });
    }
    const { title, chapterName, subjectName, description, videoUrl, durationMinutes, order, isFreePreview, notesPdfUrl, linkedTestId, isPublished } = req.body;
    if (!title || !videoUrl || !isSafeUrl(videoUrl)) {
      return res.status(400).json({ success: false, error: 'Lecture title and a valid http/https video URL are required.' });
    }

    const lecture = await VideoLecture.create({
      courseId: req.params.id,
      chapterName: String(chapterName || 'Chapter 1: Foundations').trim().slice(0, 140),
      subjectName: String(subjectName || '').trim().slice(0, 100),
      title: String(title).trim().slice(0, 200),
      description: String(description || '').trim(),
      videoUrl: String(videoUrl).trim(),
      videoProvider: req.body.videoProvider || detectVideoProvider(videoUrl),
      durationMinutes: Math.max(0, Number(durationMinutes) || 0),
      order: Number(order) || (await VideoLecture.countDocuments({ courseId: req.params.id })) + 1,
      isFreePreview: Boolean(isFreePreview),
      notesPdfUrl: notesPdfUrl && isSafeUrl(notesPdfUrl) ? String(notesPdfUrl).trim() : '',
      linkedTestId: linkedTestId && mongoose.Types.ObjectId.isValid(linkedTestId) ? linkedTestId : null,
      isPublished: isPublished !== undefined ? Boolean(isPublished) : true
    });

    await refreshCourseLectureCount(req.params.id);
    await logAdminAction(req, 'ADD_LECTURE', 'VIDEO_LECTURE', lecture._id, { courseId: req.params.id, title: lecture.title });
    res.status(201).json({ success: true, lecture });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.patch('/:id/lectures/:lectureId', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN', 'CONTENT_MANAGER'), async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.lectureId)) {
      return res.status(400).json({ success: false, error: 'Invalid lecture ID' });
    }
    const ALLOWED_LECTURE_FIELDS = [
      'chapterName', 'subjectName', 'title', 'description', 'videoUrl',
      'videoProvider', 'durationMinutes', 'order', 'isFreePreview', 'notesPdfUrl',
      'linkedTestId', 'isPublished'
    ];
    const updates = {};
    for (const field of ALLOWED_LECTURE_FIELDS) {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    }
    if (updates.title !== undefined) updates.title = String(updates.title).trim().slice(0, 200);
    if (updates.chapterName !== undefined) updates.chapterName = String(updates.chapterName).trim().slice(0, 140);
    if (updates.videoUrl !== undefined) {
      if (!isSafeUrl(updates.videoUrl)) {
        return res.status(400).json({ success: false, error: 'Invalid video URL.' });
      }
      updates.videoUrl = String(updates.videoUrl).trim();
      updates.videoProvider = updates.videoProvider || detectVideoProvider(updates.videoUrl);
    }
    if (updates.notesPdfUrl !== undefined && updates.notesPdfUrl !== '' && !isSafeUrl(updates.notesPdfUrl)) {
      return res.status(400).json({ success: false, error: 'Invalid Notes PDF URL.' });
    }
    if (updates.durationMinutes !== undefined) updates.durationMinutes = Math.max(0, Number(updates.durationMinutes) || 0);
    if (updates.order !== undefined) updates.order = Math.max(1, Number(updates.order) || 1);
    if (updates.linkedTestId === '' || updates.linkedTestId === null) updates.linkedTestId = null;

    const lecture = await VideoLecture.findOneAndUpdate(
      { _id: req.params.lectureId, courseId: req.params.id },
      updates,
      { new: true }
    );
    if (!lecture) return res.status(404).json({ success: false, error: 'Lecture not found' });
    await refreshCourseLectureCount(req.params.id);
    res.json({ success: true, lecture });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

router.delete('/:id/lectures/:lectureId', protectAdmin, requireRole('SUPER_ADMIN', 'ADMIN', 'CONTENT_MANAGER'), async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.lectureId)) {
      return res.status(400).json({ success: false, error: 'Invalid lecture ID' });
    }
    await VideoLecture.findOneAndDelete({ _id: req.params.lectureId, courseId: req.params.id });
    await refreshCourseLectureCount(req.params.id);
    res.json({ success: true, message: 'Lecture deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/* ==========================================================================
   2. STUDENT / PUBLIC ROUTES
   ========================================================================== */
router.get('/my/enrollments', protectStudent, async (req, res) => {
  try {
    const enrollments = await Enrollment.find({ userId: req.user._id, status: 'active' })
      .populate('courseId')
      .sort({ lastWatchedAt: -1, enrolledAt: -1 })
      .lean();
    res.json({ success: true, count: enrollments.length, enrollments: enrollments.filter(e => e.courseId) });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/', optionalAuth, async (req, res) => {
  try {
    const { categoryId, examId, isFree, search, featured } = req.query;
    const filter = { isPublished: true };
    if (categoryId && mongoose.Types.ObjectId.isValid(categoryId)) filter.categoryId = categoryId;
    if (examId && mongoose.Types.ObjectId.isValid(examId)) filter.examId = examId;
    if (isFree === 'true') filter.isFree = true;
    if (isFree === 'false') filter.isFree = false;
    if (featured === 'true') filter.isFeatured = true;
    if (search && String(search).trim()) {
      const rx = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ title: rx }, { subtitle: rx }, { targetLabel: rx }, { instructorName: rx }, { tags: rx }];
    }

    const courses = await Course.find(filter)
      .populate('categoryId', 'name slug')
      .populate('examId', 'name slug')
      .sort({ isFeatured: -1, sortOrder: 1, createdAt: -1 })
      .lean();

    let enrolledSet = new Set();
    if (req.user?._id) {
      const myEnrollments = await Enrollment.find({ userId: req.user._id, status: 'active' }).select('courseId progressPercent').lean();
      enrolledSet = new Map(myEnrollments.map(e => [String(e.courseId), e.progressPercent || 0]));
    }

    const enriched = courses.map(c => ({
      ...c,
      isEnrolled: enrolledSet instanceof Map ? enrolledSet.has(String(c._id)) : false,
      progressPercent: enrolledSet instanceof Map ? (enrolledSet.get(String(c._id)) || 0) : 0
    }));

    res.json({ success: true, count: enriched.length, courses: enriched });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const idOrSlug = req.params.id;
    const course = mongoose.Types.ObjectId.isValid(idOrSlug)
      ? await Course.findById(idOrSlug).populate('categoryId', 'name slug').populate('examId', 'name slug').lean()
      : await Course.findOne({ slug: idOrSlug }).populate('categoryId', 'name slug').populate('examId', 'name slug').lean();

    if (!course || (!course.isPublished && !(req.user && ADMIN_ROLES.includes(req.user.role)))) {
      return res.status(404).json({ success: false, error: 'Course not found.' });
    }

    let enrollment = null;
    if (req.user?._id) {
      enrollment = await Enrollment.findOne({ userId: req.user._id, courseId: course._id, status: 'active' }).lean();
    }
    const isAdmin = req.user && ADMIN_ROLES.includes(req.user.role);
    const hasProSub = req.user?.subscription?.status === 'pro' || req.user?.subscription?.status === 'active';
    const hasAccess = Boolean(course.isFree || enrollment || hasProSub || isAdmin);

    const lectures = await VideoLecture.find({ courseId: course._id, isPublished: { $ne: false } })
      .populate('linkedTestId', 'title duration totalQuestions isFree')
      .sort({ chapterName: 1, order: 1, createdAt: 1 })
      .lean();

    // Hide full video URL & PDF notes for locked paid lectures
    const safeLectures = lectures.map(lec => {
      const unlocked = hasAccess || lec.isFreePreview;
      return {
        ...lec,
        isUnlocked: unlocked,
        videoUrl: unlocked ? lec.videoUrl : '',
        notesPdfUrl: unlocked ? lec.notesPdfUrl : '',
        isCompleted: Boolean(enrollment?.completedLectureIds?.some(cid => String(cid) === String(lec._id)))
      };
    });

    res.json({
      success: true,
      course: { ...course, isEnrolled: Boolean(enrollment), hasAccess },
      enrollment,
      lectures: safeLectures
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/:id/enroll-free', protectStudent, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, error: 'Invalid course ID.' });
    }
    const course = await Course.findById(req.params.id);
    if (!course || !course.isPublished) {
      return res.status(404).json({ success: false, error: 'Course not found.' });
    }
    const hasProSub = req.user.subscription?.status === 'pro' || req.user.subscription?.status === 'active';
    if (!course.isFree && !hasProSub) {
      return res.status(403).json({ success: false, error: 'This is a paid batch. Activate Examlyn Pass or purchase this course to enroll.' });
    }

    const existing = await Enrollment.findOne({ userId: req.user._id, courseId: course._id });
    if (existing) {
      return res.json({ success: true, alreadyEnrolled: true, enrollment: existing });
    }

    const enrollment = await Enrollment.create({
      userId: req.user._id,
      courseId: course._id,
      enrollmentType: course.isFree ? 'free' : 'paid',
      amountPaid: 0,
      enrolledAt: new Date(),
      expiresAt: new Date(Date.now() + (course.validityDays || 365) * 86400000),
      status: 'active'
    });

    const enrolledCount = await Enrollment.countDocuments({ courseId: course._id, status: 'active' });
    await Course.findByIdAndUpdate(course._id, { enrolledCount });

    res.status(201).json({ success: true, message: 'Enrolled successfully!', enrollment });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/:id/lectures/:lectureId/progress', protectStudent, async (req, res) => {
  try {
    const { id: courseId, lectureId } = req.params;
    const { completed } = req.body;
    if (!mongoose.Types.ObjectId.isValid(courseId) || !mongoose.Types.ObjectId.isValid(lectureId)) {
      return res.status(400).json({ success: false, error: 'Invalid course or lecture ID.' });
    }

    const course = await Course.findById(courseId).lean();
    if (!course) return res.status(404).json({ success: false, error: 'Course not found.' });

    let enrollment = await Enrollment.findOne({ userId: req.user._id, courseId });
    if (!enrollment && course.isFree) {
      enrollment = await Enrollment.create({
        userId: req.user._id,
        courseId,
        enrollmentType: 'free',
        status: 'active'
      });
    }
    if (!enrollment) {
      return res.status(403).json({ success: false, error: 'Please enroll in this course first.' });
    }

    const lecIdStr = String(lectureId);
    const currentSet = new Set((enrollment.completedLectureIds || []).map(String));
    if (completed === true) currentSet.add(lecIdStr);
    else if (completed === false) currentSet.delete(lecIdStr);

    enrollment.completedLectureIds = Array.from(currentSet).map(id => new mongoose.Types.ObjectId(id));
    enrollment.lastLectureId = new mongoose.Types.ObjectId(lectureId);
    enrollment.lastWatchedAt = new Date();

    const totalLectures = Math.max(1, await VideoLecture.countDocuments({ courseId, isPublished: { $ne: false } }));
    enrollment.progressPercent = Math.min(100, Math.round((enrollment.completedLectureIds.length / totalLectures) * 100));
    await enrollment.save();

    res.json({ success: true, enrollment });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
