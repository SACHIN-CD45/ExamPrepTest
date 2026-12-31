import crypto from 'crypto';
import net from 'net';
import { SystemConfig } from '../models/SystemConfig.js';
import { Coupon } from '../models/Coupon.js';

/**
 * Check if a hostname or IP points to a private/loopback/metadata network (SSRF defense).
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
    if (parts[0] === 10) return true;
    if (parts[0] === 127) return true;
    if (parts[0] === 0) return true;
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

/**
 * Strict HTTPS URL validator for payment gateway redirects (prevents javascript:/http:/SSRF).
 */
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

/**
 * Strict URL validator for outbound gateway API calls (SSRF defense).
 */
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
 * Server-authoritative coupon calculation. Never trusts client discount/total values.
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
 * Initiates a hosted checkout order on the configured SumioPay gateway (server-to-server).
 * Returns { ok: true, checkoutUrl, gatewayRef } or { ok: false, fallbackToUpi: true, reason }.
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
  const cfg = await SystemConfig.findOne({ key: 'system_config' }).lean();
  const gw = cfg?.paymentGateway;

  if (!gw?.enabled || !gw?.apiKey) {
    return {
      ok: false,
      fallbackToUpi: true,
      reason: 'Instant payment gateway is not active yet. Please use Direct UPI QR & UTR verification.',
    };
  }

  const baseUrl = String(gw.apiBaseUrl || '').trim().replace(/\/+$/, '');
  if (!baseUrl || !isSafeGatewayApiUrl(baseUrl)) {
    return {
      ok: false,
      fallbackToUpi: true,
      reason: 'Payment gateway API endpoint is not configured with HTTPS yet. Please use Direct UPI QR & UTR.',
    };
  }

  const endpoint = /\/(orders|checkout|create-order|payment-links?)$/i.test(baseUrl)
    ? baseUrl
    : `${baseUrl}/orders`;

  const safeReturnUrl = isSafeCheckoutUrl(returnUrl) ? returnUrl : '';
  const placeholderRef = `SP_${crypto.randomBytes(6).toString('hex').toUpperCase()}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${gw.apiKey}`,
        'x-api-key': gw.apiKey,
        'x-idempotency-key': String(orderId),
      },
      body: JSON.stringify({
        orderId: String(orderId),
        userId: String(user._id),
        amount: finalAmount,
        exactAmount: finalAmount,
        currency,
        description: String(itemTitle || 'Examlyn Purchase').slice(0, 120),
        customer: {
          name: user.name || 'Student',
          email: user.email || '',
          phone: user.phone || '',
        },
        returnUrl: safeReturnUrl,
        metadata: {
          ...metadata,
          orderId: String(orderId),
          userId: String(user._id),
          platform: 'examlyn',
        },
      }),
      signal: controller.signal,
    });

    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      return {
        ok: false,
        fallbackToUpi: gw.upiFallbackEnabled !== false,
        reason: body?.error || body?.message || 'Gateway could not create checkout session. Please use UPI QR.',
      };
    }

    const candidateUrl =
      body?.checkoutUrl ||
      body?.paymentUrl ||
      body?.redirectUrl ||
      body?.url ||
      body?.data?.checkoutUrl ||
      body?.data?.paymentUrl ||
      body?.data?.url ||
      '';

    if (!isSafeCheckoutUrl(candidateUrl)) {
      return {
        ok: false,
        fallbackToUpi: gw.upiFallbackEnabled !== false,
        reason: 'Payment gateway did not return a verified HTTPS checkout link.',
      };
    }

    const gatewayRef = String(
      body?.paymentId || body?.orderRef || body?.data?.paymentId || body?.data?.id || placeholderRef
    )
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, '')
      .slice(0, 24) || placeholderRef;

    return {
      ok: true,
      checkoutUrl: candidateUrl.trim(),
      gatewayRef: gatewayRef.length >= 10 ? gatewayRef : placeholderRef,
      provider: gw.provider || 'sumiopay',
      testMode: Boolean(gw.testMode),
    };
  } catch (err) {
    return {
      ok: false,
      fallbackToUpi: gw.upiFallbackEnabled !== false,
      reason: err?.name === 'AbortError'
        ? 'Payment gateway timed out. Please retry or pay via Direct UPI QR.'
        : 'Unable to reach payment gateway right now. Please use Direct UPI QR & UTR.',
    };
  } finally {
    clearTimeout(timeout);
  }
}
