import crypto from 'crypto';
import mongoose from 'mongoose';
import { SystemConfig } from '../models/SystemConfig.js';
import { SubscriptionRequest } from '../models/SubscriptionRequest.js';
import { User } from '../models/User.js';
import { Plan } from '../models/Plan.js';
import { Course } from '../models/Course.js';
import { Enrollment } from '../models/Enrollment.js';
import { Coupon } from '../models/Coupon.js';
import { sendPaymentSuccessEmail } from '../utils/emailService.js';

const MAX_WEBHOOK_SKEW_MS = 5 * 60 * 1000; // 5-minute replay-attack window

/**
 * SumioPay HMAC-SHA256 Raw-Body Webhook Auto-Verification Listener
 * Mount BEFORE express.json() using express.raw({ type: 'application/json', limit: '1mb' }).
 * Defenses: HMAC-SHA256 timingSafeEqual, 5-min replay window, underpayment rejection,
 * atomic idempotent approval lock (prevents double-credit race conditions).
 */
export async function handleSumioPayWebhook(req, res) {
  try {
    const signature = String(req.headers['x-sumiopay-signature'] || '').trim();
    const timestamp = String(req.headers['x-sumiopay-timestamp'] || '').trim();
    const rawBody = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : String(req.body || '');

    const cfg = await SystemConfig.findOne({ key: 'system_config' }).lean();
    const secret = cfg?.paymentGateway?.webhookSecret || process.env.SUMIOPAY_WEBHOOK_SECRET || '';
    if (!secret) {
      return res.status(503).json({ success: false, error: 'Webhook secret is not configured.' });
    }
    if (!signature || !timestamp) {
      return res.status(401).json({ success: false, error: 'Missing webhook signature headers.' });
    }

    // 1. Replay-attack defense: enforce strict 5-minute timestamp window (Unix seconds or ms)
    const parsedTs = Number(timestamp);
    if (!Number.isFinite(parsedTs) || parsedTs <= 0) {
      return res.status(401).json({ success: false, error: 'Invalid webhook timestamp.' });
    }
    const tsMs = parsedTs < 1e12 ? parsedTs * 1000 : parsedTs;
    if (Math.abs(Date.now() - tsMs) > MAX_WEBHOOK_SKEW_MS) {
      return res.status(401).json({ success: false, error: 'Webhook timestamp expired.' });
    }

    // 2. Constant-time HMAC-SHA256 verification over "${timestamp}.${rawBody}"
    const expected = crypto
      .createHmac('sha256', secret)
      .update(`${timestamp}.${rawBody}`)
      .digest('hex');

    const sigBuf = Buffer.from(signature, 'utf8');
    const expBuf = Buffer.from(expected, 'utf8');
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return res.status(401).send('Invalid signature');
    }

    const payload = JSON.parse(rawBody || '{}');
    const { type, data } = payload;

    if (type === 'payment.succeeded' && data) {
      const { orderId, userId, exactAmount, utr, metadata = {} } = data;
      const numericExactAmount = exactAmount !== undefined ? Number(exactAmount) : NaN;
      const cleanUtr = String(utr || orderId || `SP_${Date.now()}`)
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9_-]/g, '')
        .slice(0, 24);

      // Locate existing order by orderId first, then by UTR
      let request = null;
      if (orderId && mongoose.Types.ObjectId.isValid(orderId)) {
        request = await SubscriptionRequest.findById(orderId);
      }
      if (!request && cleanUtr) {
        request = await SubscriptionRequest.findOne({ utrNumber: cleanUtr });
      }

      // Already approved? Acknowledge idempotently
      if (request && request.status === 'approved') {
        return res.status(200).json({ received: true, duplicate: true });
      }

      // 3. Underpayment / amount tampering guard on existing server-priced order
      if (request && Number.isFinite(numericExactAmount)) {
        if (numericExactAmount + 0.01 < Number(request.finalAmount)) {
          await SubscriptionRequest.findByIdAndUpdate(request._id, {
            adminRemarks: `SECURITY ALERT: Underpayment rejected via webhook (Paid: ₹${numericExactAmount}, Expected: ₹${request.finalAmount})`,
          });
          return res.status(400).json({
            received: false,
            error: 'Amount mismatch: paid amount is less than order total.',
          });
        }
      }

      // Direct metadata fallback (when no pre-created SubscriptionRequest exists yet)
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

          // Reject suspicious zero/tiny payment when no coupon discount metadata accounts for it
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
            utrNumber: cleanUtr || `SP_${Date.now()}`,
            upiIdUsed: 'sumiopay-gateway',
            status: 'pending',
          });
        }
      }

      if (request) {
        const updateFields = {
          status: 'approved',
          approvedAt: new Date(),
          adminRemarks: `Auto-verified via SumioPay Webhook (Amount: ₹${Number.isFinite(numericExactAmount) ? numericExactAmount : request.finalAmount})`,
        };

        // Replace placeholder gateway ref with real bank UTR if unique
        if (cleanUtr && request.utrNumber?.startsWith('SP_') && cleanUtr !== request.utrNumber) {
          const existsUtr = await SubscriptionRequest.findOne({ utrNumber: cleanUtr }).select('_id').lean();
          if (!existsUtr) {
            updateFields.utrNumber = cleanUtr;
          }
        }

        // 4. Atomic status transition: prevents concurrent webhook deliveries from double-crediting
        const lockedRequest = await SubscriptionRequest.findOneAndUpdate(
          { _id: request._id, status: { $ne: 'approved' } },
          { $set: updateFields },
          { new: true }
        );

        if (!lockedRequest) {
          return res.status(200).json({ received: true, duplicate: true });
        }

        if (lockedRequest.couponCode) {
          await Coupon.findOneAndUpdate(
            { code: lockedRequest.couponCode, $expr: { $lt: ['$usedCount', '$maxUses'] } },
            { $inc: { usedCount: 1 } }
          ).catch(() => {});
        }

        const existingUser = await User.findById(lockedRequest.userId).select('subscription email name').lean();
        const existingExpiry = existingUser?.subscription?.expiresAt
          ? new Date(existingUser.subscription.expiresAt).getTime()
          : 0;
        const baseTime = existingExpiry > Date.now() ? existingExpiry : Date.now();
        const expiryDate = new Date(baseTime + (lockedRequest.planDurationDays || 365) * 86400000);

        if (lockedRequest.itemType === 'COURSE' && lockedRequest.courseId) {
          await Enrollment.findOneAndUpdate(
            { userId: lockedRequest.userId, courseId: lockedRequest.courseId },
            {
              enrollmentType: 'paid',
              amountPaid: Number(lockedRequest.finalAmount) || (Number.isFinite(numericExactAmount) ? numericExactAmount : 0),
              orderRef: lockedRequest.utrNumber,
              status: 'active',
              enrolledAt: new Date(),
              expiresAt: expiryDate,
            },
            { upsert: true, new: true }
          );
          const enrolledCount = await Enrollment.countDocuments({ courseId: lockedRequest.courseId, status: 'active' });
          await Course.findByIdAndUpdate(lockedRequest.courseId, { enrolledCount });
        } else {
          await User.findByIdAndUpdate(lockedRequest.userId, {
            subscription: {
              status: 'pro',
              planId: lockedRequest.planId,
              planName: lockedRequest.planName,
              purchasedAt: new Date(),
              expiresAt: expiryDate,
            },
          });
        }

        // Fire-and-forget confirmation email
        const recipientEmail = lockedRequest.userEmail || existingUser?.email;
        if (recipientEmail) {
          sendPaymentSuccessEmail(recipientEmail, lockedRequest.userName || existingUser?.name, {
            itemName: lockedRequest.courseTitle || lockedRequest.planName,
            amount: lockedRequest.finalAmount || numericExactAmount,
            utr: lockedRequest.utrNumber,
          }).catch(() => {});
        }
      }
    }

    return res.status(200).json({ received: true });
  } catch (err) {
    console.error('[SumioPay Webhook Error]:', err.message);
    return res.status(400).json({ received: false, error: 'Webhook processing failed.' });
  }
}
