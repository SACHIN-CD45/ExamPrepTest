import crypto from 'crypto';
import net from 'net';
import { SystemConfig } from '../models/SystemConfig.js';
import { Coupon } from '../models/Coupon.js';
import { SubscriptionRequest } from '../models/SubscriptionRequest.js';
import { User } from '../models/User.js';
import { Course } from '../models/Course.js';
import { Enrollment } from '../models/Enrollment.js';
import { decryptSecret } from './cryptoVault.js';
import { sendPaymentSuccessEmail } from './emailService.js';

export const DEFAULT_SUMIOPAY_API = 'https://apipay.sumiotech.in/api';
export const DEFAULT_SUMIOPAY_PAY_WEB = 'https://sumiopay.sumiotech.in';
export const ORDER_EXPIRY_MS = 5 * 60 * 1000; // Strict 5-minute checkout expiry

/**
 * SSRF defense: block loopback, RFC1918 private networks, link-local & cloud metadata hosts.
 */
function isPrivateOrBlockedHost(hostname = '') {
  const host = String(hostname || '').toLowerCase().trim();
  if (!host) return true;
  if (host === 'localhost' || host === '::1' || host === '[::1]' || host.endsWith('.local') || host.endsWith('.internal')) {
    return true;
  }
  if (host === '169.254.169.254' || host === 'metadata.google.internal') {
    return true;
  }
  if (net.isIPv4(host)) {
    const parts = host.split('.').map(Number);
    if (parts[0] === 10 || parts[0] === 127 || parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
  }
  if (net.isIPv6(host)) {
    if (host.startsWith('fc') || host.startsWith('fd') || host.startsWith('fe80') || host === '::1') {
      return true;
    }
  }
  return false;
}

export function isSafeCheckoutUrl(rawUrl = '') {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return false;
    if (isPrivateOrBlockedHost(parsed.hostname)) return false;
    return true;
  } catch {
    return false;
  }
}

export function isSafeGatewayApiUrl(rawUrl = '') {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  try {
    const parsed = new URL(rawUrl.trim());
    const isProd = process.env.NODE_ENV === 'production';
    if (isProd) {
      if (parsed.protocol !== 'https:') return false;
      if (isPrivateOrBlockedHost(parsed.hostname)) return false;
    } else {
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
      if (parsed.protocol === 'http:' && parsed.hostname !== 'localhost' && parsed.hostname !== '127.0.0.1') {
        return false;
      }
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Normalize SumioPay API base URL to .../api (safely handles accidental full path).
 */
export function normalizeSumioPayBase(rawBase = '') {
  let clean = String(rawBase || '').trim().replace(/\/+$/, '');
  if (!clean || /^(sp_live_|sp_test_|sp_sec|whsec_)/i.test(clean)) {
    return DEFAULT_SUMIOPAY_API;
  }
  clean = clean
    .replace(/\/v1\/payments\/orders$/i, '')
    .replace(/\/order\/create$/i, '')
    .replace(/\/orders$/i, '');
  if (!/\/api$/i.test(clean)) {
    clean = `${clean}/api`;
  }
  return clean;
}

/**
 * Validate UPI intent URI and build GPay / PhonePe / Paytm / generic deep links safely.
 */
export function buildUpiLinks(rawUpiIntent = '') {
  const s = String(rawUpiIntent || '').trim();
  if (!/^upi:\/\/pay\?/i.test(s) || s.length > 600) {
    return { raw: '', gpay: '', phonepe: '', paytm: '', other: '' };
  }
  const qIdx = s.indexOf('?');
  const query = qIdx >= 0 ? s.slice(qIdx + 1) : '';
  if (!query || /[<>'"]/.test(query)) {
    return { raw: '', gpay: '', phonepe: '', paytm: '', other: '' };
  }
  return {
    raw: s,
    gpay: `tez://upi/pay?${query}`,
    phonepe: `phonepe://pay?${query}`,
    paytm: `paytmmp://pay?${query}`,
    other: `upi://pay?${query}`,
  };
}

/**
 * Fetch and decrypt SumioPay gateway config strictly inside backend memory.
 */
export async function getDecryptedGatewayConfig() {
  const cfg = await SystemConfig.findOne({ key: 'system_config' }).lean();
  const gw = cfg?.paymentGateway || {};
  return {
    provider: gw.provider || 'sumiopay',
    enabled: Boolean(gw.enabled),
    testMode: Boolean(gw.testMode),
    apiBaseUrl: normalizeSumioPayBase(gw.apiBaseUrl),
    apiKey: decryptSecret(gw.apiKey || ''),
    apiSecret: decryptSecret(gw.apiSecret || ''),
    webhookSecret: decryptSecret(gw.webhookSecret || '') || process.env.SUMIOPAY_WEBHOOK_SECRET || '',
    upiFallbackEnabled: Boolean(gw.upiFallbackEnabled),
  };
}

/**
 * Server-authoritative coupon & GST calculation. Client totals are never trusted.
 */
export async function computeServerOrderTotals({ baseAmount, couponCode, includeGst = false }) {
  const safeBase = Math.max(0, Number(baseAmount) || 0);
  let discountAmount = 0;
  let appliedCouponCode = '';

  if (couponCode && String(couponCode).trim()) {
    const cleanCode = String(couponCode).trim().toUpperCase();
    const coupon = await Coupon.findOne({ code: cleanCode, isActive: true }).lean();
    if (!coupon) {
      const err = new Error('Invalid or inactive coupon code.');
      err.status = 400;
      throw err;
    }
    const now = new Date();
    if (coupon.validFrom && now < new Date(coupon.validFrom)) {
      const err = new Error('This coupon code is not active yet.');
      err.status = 400;
      throw err;
    }
    if (coupon.validTill && now > new Date(coupon.validTill)) {
      const err = new Error('This coupon code has expired.');
      err.status = 400;
      throw err;
    }
    if (coupon.maxUses && (coupon.usedCount || 0) >= coupon.maxUses) {
      const err = new Error('Coupon usage limit has been reached.');
      err.status = 400;
      throw err;
    }
    if (coupon.minOrderAmount && safeBase < coupon.minOrderAmount) {
      const err = new Error(`Minimum order of ₹${coupon.minOrderAmount} required for this coupon.`);
      err.status = 400;
      throw err;
    }
    if (coupon.discountType === 'percentage') {
      discountAmount = Math.round((safeBase * Number(coupon.discountValue || 0)) / 100);
      if (coupon.maxDiscountAmount) {
        discountAmount = Math.min(discountAmount, Number(coupon.maxDiscountAmount));
      }
    } else {
      discountAmount = Number(coupon.discountValue || 0);
    }
    discountAmount = Math.min(discountAmount, Math.max(0, safeBase - 1));
    appliedCouponCode = coupon.code;
  }

  const priceAfterDiscount = Math.max(0, safeBase - discountAmount);
  const gstAmount = includeGst ? Math.round(priceAfterDiscount * 0.18) : 0;
  const finalAmount = Math.max(1, priceAfterDiscount + gstAmount);

  return { baseAmount: safeBase, discountAmount, gstAmount, finalAmount, appliedCouponCode };
}

/**
 * Initiates a verified SumioPay auto-verify UPI order (server-to-server).
 * Returns exact unique-paise amount, UPI intent + GPay/PhonePe/Paytm deep links,
 * first-party QR SVG URL, hosted checkout URL, and strict 5-minute expiresAt.
 */
export async function createSumioPayGatewayOrder({
  orderId,
  user,
  finalAmount,
  currency = 'INR',
  itemTitle,
  metadata = {},
  returnUrl = '',
}) {
  const gw = await getDecryptedGatewayConfig();

  if (!gw.enabled || !gw.apiKey) {
    return {
      ok: false,
      reason: 'Payment gateway is temporarily disabled. Please contact support.',
    };
  }

  const apiBase = gw.apiBaseUrl;
  if (!isSafeGatewayApiUrl(apiBase)) {
    return {
      ok: false,
      reason: 'Payment gateway API URL must be a valid HTTPS endpoint (e.g. https://apipay.sumiotech.in/api).',
    };
  }

  const safeReturnUrl = isSafeCheckoutUrl(returnUrl) ? returnUrl : '';
  const placeholderRef = `SP_${crypto.randomBytes(6).toString('hex').toUpperCase()}`;

  const payload = {
    baseAmount: Number(finalAmount),
    amount: Number(finalAmount),
    currency,
    appName: 'EXAMLYN',
    description: String(itemTitle || 'Examlyn Purchase').slice(0, 120),
    customerUserId: String(user._id),
    customerName: user.name || 'Student',
    customerEmail: user.email || '',
    customerPhone: user.phone || '',
    returnUrl: safeReturnUrl,
    expiresInSeconds: 300,
    metadata: {
      ...metadata,
      orderId: String(orderId),
      userId: String(user._id),
      platform: 'examlyn',
    },
  };

  const headers = {
    'Content-Type': 'application/json',
    'x-api-key': gw.apiKey,
    'x-idempotency-key': String(orderId),
    ...(gw.apiSecret ? { 'x-api-secret': gw.apiSecret } : {}),
  };

  // Try official SumioPay v1 endpoint first, then fallback to /order/create on 404
  const endpoints = [`${apiBase}/v1/payments/orders`, `${apiBase}/order/create`];
  let lastError = 'Unable to reach SumioPay right now. Please try again.';

  for (const endpoint of endpoints) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      const body = await response.json().catch(() => ({}));
      if (response.status === 404 && endpoint === endpoints[0]) {
        continue;
      }

      if (!response.ok || body?.success === false) {
        const msg =
          (typeof body?.error === 'string' ? body.error : body?.error?.message) ||
          body?.message ||
          `Gateway rejected order (HTTP ${response.status}).`;
        lastError = msg;
        break;
      }

      const data = body?.data && typeof body.data === 'object' ? body.data : body;
      const sumioPayOrderId = String(data?.orderId || data?.id || '').trim();
      const rawUpiIntent = String(data?.upiIntentUrl || data?.upiIntent || data?.upiUri || '').trim();
      const upiLinks = buildUpiLinks(rawUpiIntent);

      const exactRaw =
        typeof data?.exactAmount === 'number'
          ? data.exactAmount
          : typeof data?.exactAmountInPaise === 'number'
            ? data.exactAmountInPaise / 100
            : Number(data?.amount || finalAmount);
      const exactAmount = Number.isFinite(exactRaw) && exactRaw > 0 ? Number(exactRaw.toFixed(2)) : Number(finalAmount);

      // Strict 5-minute maximum expiry
      const maxExpiry = Date.now() + ORDER_EXPIRY_MS;
      const upstreamExpiry = data?.expiresAt ? new Date(data.expiresAt).getTime() : NaN;
      const expiresAtMs = Number.isFinite(upstreamExpiry) && upstreamExpiry > Date.now()
        ? Math.min(upstreamExpiry, maxExpiry)
        : maxExpiry;

      const hostedCandidate =
        data?.checkoutUrl ||
        data?.paymentUrl ||
        data?.redirectUrl ||
        data?.url ||
        (sumioPayOrderId ? `${DEFAULT_SUMIOPAY_PAY_WEB}/pay/${encodeURIComponent(sumioPayOrderId)}` : '');
      const checkoutUrl = isSafeCheckoutUrl(hostedCandidate) ? hostedCandidate.trim() : '';

      const qrImageUrl = upiLinks.raw
        ? `${apiBase}/public/qr?data=${encodeURIComponent(upiLinks.raw)}`
        : '';

      if (!upiLinks.raw && !checkoutUrl) {
        lastError = 'SumioPay did not return a payment QR or checkout URL.';
        break;
      }

      const cleanRef = (sumioPayOrderId || placeholderRef)
        .toUpperCase()
        .replace(/[^A-Z0-9_-]/g, '')
        .slice(0, 24);

      return {
        ok: true,
        sumioPayOrderId,
        gatewayRef: cleanRef.length >= 6 ? cleanRef : placeholderRef,
        exactAmount,
        upiIntentUrl: upiLinks.raw,
        upiLinks,
        qrImageUrl,
        checkoutUrl,
        expiresAt: new Date(expiresAtMs),
        provider: gw.provider,
        testMode: gw.testMode,
      };
    } catch (err) {
      lastError = err?.name === 'AbortError'
        ? 'SumioPay gateway timed out. Please retry.'
        : 'Unable to connect to SumioPay gateway right now.';
    } finally {
      clearTimeout(timeout);
    }
  }

  return { ok: false, reason: lastError };
}

/**
 * Server-to-server status verification against SumioPay (prevents client spoofing & lag).
 */
export async function verifySumioPayOrderStatus(sumioPayOrderId) {
  const cleanId = String(sumioPayOrderId || '').trim();
  if (!cleanId) return { ok: false, status: 'PENDING' };

  const gw = await getDecryptedGatewayConfig();
  if (!isSafeGatewayApiUrl(gw.apiBaseUrl)) {
    return { ok: false, status: 'PENDING' };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(`${gw.apiBaseUrl}/order/status/${encodeURIComponent(cleanId)}`, {
      method: 'GET',
      headers: {
        ...(gw.apiKey ? { 'x-api-key': gw.apiKey } : {}),
        ...(gw.apiSecret ? { 'x-api-secret': gw.apiSecret } : {}),
      },
      signal: controller.signal,
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || body?.success === false) {
      return { ok: false, status: 'PENDING' };
    }
    const d = body?.data && typeof body.data === 'object' ? body.data : body;
    const rawStatus = String(d?.status || 'PENDING').toUpperCase();
    const exactRaw =
      typeof d?.exactAmount === 'number'
        ? d.exactAmount
        : typeof d?.exactAmountInPaise === 'number'
          ? d.exactAmountInPaise / 100
          : typeof d?.amount === 'number'
            ? d.amount
            : NaN;
    return {
      ok: true,
      status: rawStatus,
      exactAmount: Number.isFinite(exactRaw) ? Number(exactRaw.toFixed(2)) : NaN,
      utrNumber: String(d?.utrNumber || d?.utr || '').trim().toUpperCase(),
    };
  } catch {
    return { ok: false, status: 'PENDING' };
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Shared atomic order unlock helper used by BOTH Webhook & Server-to-Server Status Poll.
 * Enforces underpayment rejection, atomic double-credit lock, coupon count cap, and email receipt.
 */
export async function unlockPaidOrderAtomic({ request, numericExactAmount, utr, sourceLabel = 'SumioPay Auto-Verify' }) {
  if (!request) return { unlocked: false, duplicate: false, error: 'Order not found.' };
  if (request.status === 'approved') return { unlocked: true, duplicate: true, request };

  const expectedMin = Number(request.finalAmount || 0);
  if (Number.isFinite(numericExactAmount) && expectedMin > 0) {
    if (numericExactAmount + 0.01 < expectedMin) {
      await SubscriptionRequest.findByIdAndUpdate(request._id, {
        adminRemarks: `SECURITY ALERT: Underpayment rejected via ${sourceLabel} (Paid: ₹${numericExactAmount}, Expected: ₹${expectedMin})`,
      });
      return { unlocked: false, underpayment: true, error: 'Paid amount is less than order total.' };
    }
  }

  const cleanUtr = String(utr || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 24);

  const updateFields = {
    status: 'approved',
    approvedAt: new Date(),
    adminRemarks: `Auto-verified via ${sourceLabel} (₹${Number.isFinite(numericExactAmount) ? numericExactAmount : expectedMin})`,
  };

  if (cleanUtr && cleanUtr !== request.utrNumber) {
    const existsUtr = await SubscriptionRequest.findOne({ utrNumber: cleanUtr }).select('_id').lean();
    if (!existsUtr) {
      updateFields.utrNumber = cleanUtr;
    }
  }

  const locked = await SubscriptionRequest.findOneAndUpdate(
    { _id: request._id, status: { $ne: 'approved' } },
    { $set: updateFields },
    { new: true }
  );
  if (!locked) {
    return { unlocked: true, duplicate: true, request };
  }

  if (locked.couponCode) {
    await Coupon.findOneAndUpdate(
      { code: locked.couponCode, $expr: { $lt: ['$usedCount', '$maxUses'] } },
      { $inc: { usedCount: 1 } }
    ).catch(() => {});
  }

  const existingUser = await User.findById(locked.userId).select('subscription email name').lean();
  const existingExpiry = existingUser?.subscription?.expiresAt
    ? new Date(existingUser.subscription.expiresAt).getTime()
    : 0;
  const baseTime = existingExpiry > Date.now() ? existingExpiry : Date.now();
  const expiryDate = new Date(baseTime + (locked.planDurationDays || 365) * 86400000);

  if (locked.itemType === 'TEACHER_PRO') {
    const teacherDoc = await User.findById(locked.userId).select('teacherSubscription').lean();
    const curExpiry = teacherDoc?.teacherSubscription?.expiresAt
      ? new Date(teacherDoc.teacherSubscription.expiresAt).getTime()
      : 0;
    const tBase = curExpiry > Date.now() ? curExpiry : Date.now();
    const tExpiry = new Date(tBase + (locked.planDurationDays || 30) * 86400000);
    const limitToGrant = Number(locked.teacherBookletsLimit || 10);
    await User.findByIdAndUpdate(locked.userId, {
      teacherSubscription: {
        status: 'pro',
        bookletsLimit: limitToGrant,
        bookletsUsed: 0,
        freeQuotaMonth: teacherDoc?.teacherSubscription?.freeQuotaMonth || '',
        freeQuotaUsed: teacherDoc?.teacherSubscription?.freeQuotaUsed || 0,
        purchasedAt: new Date(),
        expiresAt: tExpiry,
      },
      isEducatorVerified: true,
    });
  } else if (locked.itemType === 'COURSE' && locked.courseId) {
    await Enrollment.findOneAndUpdate(
      { userId: locked.userId, courseId: locked.courseId },
      {
        enrollmentType: 'paid',
        amountPaid: Number(locked.finalAmount) || (Number.isFinite(numericExactAmount) ? numericExactAmount : 0),
        orderRef: locked.utrNumber,
        status: 'active',
        enrolledAt: new Date(),
        expiresAt: expiryDate,
      },
      { upsert: true, new: true }
    );
    const enrolledCount = await Enrollment.countDocuments({ courseId: locked.courseId, status: 'active' });
    await Course.findByIdAndUpdate(locked.courseId, { enrolledCount });
  } else {
    await User.findByIdAndUpdate(locked.userId, {
      subscription: {
        status: 'pro',
        planId: locked.planId,
        planName: locked.planName,
        purchasedAt: new Date(),
        expiresAt: expiryDate,
      },
    });
  }

  const recipientEmail = locked.userEmail || existingUser?.email;
  if (recipientEmail) {
    sendPaymentSuccessEmail(recipientEmail, locked.userName || existingUser?.name, {
      itemName: locked.courseTitle || locked.planName,
      amount: locked.finalAmount || numericExactAmount,
      utr: locked.utrNumber,
    }).catch(() => {});
  }

  return { unlocked: true, duplicate: false, request: locked };
}
