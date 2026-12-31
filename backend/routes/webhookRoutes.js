import crypto from 'crypto';
import mongoose from 'mongoose';
import { SubscriptionRequest } from '../models/SubscriptionRequest.js';
import { User } from '../models/User.js';
import { Plan } from '../models/Plan.js';
import { Course } from '../models/Course.js';
import {
  getDecryptedGatewayConfig,
  verifySumioPayOrderStatus,
  unlockPaidOrderAtomic,
} from '../utils/paymentGatewayService.js';

const MAX_WEBHOOK_SKEW_MS = 5 * 60 * 1000; // 5-minute replay-attack window

/**
 * SumioPay HMAC-SHA256 Raw-Body Webhook Auto-Verification Listener
 * Supports BOTH:
 *  - Format A: { type: 'payment.succeeded', data: { orderId, userId, exactAmount, utr, metadata } }
 *              signed over "${timestamp}.${rawBody}" with 5-min replay check
 *  - Format B: { event: 'PAYMENT_CONFIRMED', orderId, amount, exactAmount, utrNumber, status: 'PAID', metadata }
 *              signed over rawBody (plus mandatory server-to-server status verification when no timestamp header is sent)
 */
export async function handleSumioPayWebhook(req, res) {
  try {
    const signature = String(req.headers['x-sumiopay-signature'] || '').trim();
    const timestamp = String(req.headers['x-sumiopay-timestamp'] || '').trim();
    const rawBody = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : String(req.body || '');

    const gw = await getDecryptedGatewayConfig();
    const secret = gw.webhookSecret;
    if (!secret) {
      return res.status(503).json({ success: false, error: 'Webhook secret is not configured.' });
    }
    if (!signature) {
      return res.status(401).json({ success: false, error: 'Missing webhook signature header.' });
    }

    // 1. Constant-time HMAC-SHA256 signature verification
    let verifiedWithTimestamp = false;
    if (timestamp) {
      const parsedTs = Number(timestamp);
      if (!Number.isFinite(parsedTs) || parsedTs <= 0) {
        return res.status(401).json({ success: false, error: 'Invalid webhook timestamp.' });
      }
      const tsMs = parsedTs < 1e12 ? parsedTs * 1000 : parsedTs;
      if (Math.abs(Date.now() - tsMs) > MAX_WEBHOOK_SKEW_MS) {
        return res.status(401).json({ success: false, error: 'Webhook timestamp expired.' });
      }
      const expected = crypto.createHmac('sha256', secret).update(`${timestamp}.${rawBody}`).digest('hex');
      const sigBuf = Buffer.from(signature, 'utf8');
      const expBuf = Buffer.from(expected, 'utf8');
      if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
        return res.status(401).send('Invalid signature');
      }
      verifiedWithTimestamp = true;
    } else {
      const expectedRaw = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
      const sigBuf = Buffer.from(signature, 'utf8');
      const expBuf = Buffer.from(expectedRaw, 'utf8');
      if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
        return res.status(401).send('Invalid signature');
      }
    }

    const payload = JSON.parse(rawBody || '{}');
    const isFormatA = payload?.type === 'payment.succeeded' && payload?.data;
    const isFormatB =
      payload?.event === 'PAYMENT_CONFIRMED' ||
      String(payload?.status || '').toUpperCase() === 'PAID';

    if (!isFormatA && !isFormatB) {
      return res.status(200).json({ received: true, ignored: true });
    }

    const data = isFormatA ? payload.data : payload;
    const externalOrderId = String(data.orderId || '').trim();
    const userId = String(data.userId || data.metadata?.userId || '').trim();
    const metadata = data.metadata || {};
    const numericExactAmount =
      data.exactAmount !== undefined
        ? Number(data.exactAmount)
        : data.amount !== undefined
          ? Number(data.amount)
          : NaN;
    const utr = String(data.utr || data.utrNumber || externalOrderId || `SP_${Date.now()}`)
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, '')
      .slice(0, 24);

    // Extra replay defense when legacy Format B has no timestamp: re-confirm PAID server-to-server
    if (!verifiedWithTimestamp && externalOrderId) {
      const remote = await verifySumioPayOrderStatus(externalOrderId);
      if (remote.ok && remote.status !== 'PAID') {
        return res.status(409).json({ received: false, error: 'Order is not confirmed PAID on SumioPay.' });
      }
    }

    // Locate order by Mongo _id, metadata.orderId, sumioPayOrderId, or utrNumber
    let request = null;
    const mongoCandidate = metadata.orderId && mongoose.Types.ObjectId.isValid(metadata.orderId)
      ? metadata.orderId
      : mongoose.Types.ObjectId.isValid(externalOrderId)
        ? externalOrderId
        : '';
    if (mongoCandidate) {
      request = await SubscriptionRequest.findById(mongoCandidate);
    }
    if (!request && externalOrderId) {
      request = await SubscriptionRequest.findOne({ sumioPayOrderId: externalOrderId });
    }
    if (!request && utr) {
      request = await SubscriptionRequest.findOne({ utrNumber: utr });
    }

    if (request && request.status === 'approved') {
      return res.status(200).json({ received: true, duplicate: true });
    }

    // Direct metadata creation fallback (if no pre-created SubscriptionRequest exists yet)
    if (!request && userId && mongoose.Types.ObjectId.isValid(userId)) {
      if (!Number.isFinite(numericExactAmount) || numericExactAmount <= 0) {
        return res.status(400).json({ received: false, error: 'Invalid payment amount.' });
      }
      const user = await User.findById(userId).lean();
      if (user) {
        const itemType = metadata.itemType === 'COURSE' ? 'COURSE' : 'TEST_PASS';
        let verifiedPrice = null;
        let resolvedDuration = Number(metadata.durationDays) || 365;
        let resolvedName = metadata.planName || (itemType === 'COURSE' ? `Course: ${metadata.courseTitle || 'Batch'}` : 'Examlyn Pass Pro');

        if (itemType === 'COURSE' && mongoose.Types.ObjectId.isValid(metadata.courseId)) {
          const course = await Course.findById(metadata.courseId).select('price validityDays title').lean();
          if (course) {
            verifiedPrice = Number(course.price) || 0;
            resolvedDuration = course.validityDays || resolvedDuration;
            resolvedName = `Course: ${course.title}`;
          }
        } else if (mongoose.Types.ObjectId.isValid(metadata.planId)) {
          const plan = await Plan.findById(metadata.planId).select('price durationDays name').lean();
          if (plan) {
            verifiedPrice = Number(plan.price) || 0;
            resolvedDuration = plan.durationDays || resolvedDuration;
            resolvedName = plan.name;
          }
        }

        if (verifiedPrice !== null && verifiedPrice > 0) {
          const claimedDiscount = Math.max(0, Number(metadata.discountAmount) || 0);
          const minExpected = Math.max(1, verifiedPrice - claimedDiscount);
          if (numericExactAmount + 0.01 < minExpected) {
            return res.status(400).json({ received: false, error: 'Direct webhook amount below catalog minimum.' });
          }
        }

        request = await SubscriptionRequest.create({
          itemType,
          userId: user._id,
          userName: user.name || 'Student',
          userEmail: user.email,
          userPhone: user.phone || '',
          planId: mongoose.Types.ObjectId.isValid(metadata.planId) ? metadata.planId : null,
          courseId: mongoose.Types.ObjectId.isValid(metadata.courseId) ? metadata.courseId : null,
          courseTitle: metadata.courseTitle || '',
          planName: resolvedName,
          planDurationDays: resolvedDuration,
          baseAmount: verifiedPrice ?? numericExactAmount,
          discountAmount: Math.max(0, Number(metadata.discountAmount) || 0),
          finalAmount: numericExactAmount,
          couponCode: String(metadata.couponCode || '').trim().toUpperCase(),
          utrNumber: utr || `SP_${Date.now()}`,
          sumioPayOrderId: externalOrderId,
          exactPayableAmount: numericExactAmount,
          upiIdUsed: 'sumiopay-gateway',
          status: 'pending',
        });
      }
    }

    if (request) {
      const result = await unlockPaidOrderAtomic({
        request,
        numericExactAmount,
        utr,
        sourceLabel: 'SumioPay Webhook',
      });
      if (result.underpayment) {
        return res.status(400).json({ received: false, error: result.error });
      }
      if (result.duplicate) {
        return res.status(200).json({ received: true, duplicate: true });
      }
    }

    return res.status(200).json({ received: true });
  } catch (err) {
    console.error('[SumioPay Webhook Error]:', err.message);
    return res.status(400).json({ received: false, error: 'Webhook processing failed.' });
  }
}
