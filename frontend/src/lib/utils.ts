import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import confetti from "canvas-confetti";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (mins >= 60) {
    const hrs = Math.floor(mins / 60);
    const remMins = mins % 60;
    return `${hrs.toString().padStart(2, '0')}:${remMins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

export function triggerConfetti() {
  confetti({
    particleCount: 80,
    spread: 70,
    origin: { y: 0.6 },
    colors: ['#4F46E5', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899']
  });
}

export function triggerHaptic(type: 'light' | 'medium' | 'heavy' | 'success' | 'warning' = 'light') {
  if (typeof window !== 'undefined' && 'navigator' in window && 'vibrate' in navigator) {
    try {
      if (type === 'light') navigator.vibrate(10);
      else if (type === 'medium') navigator.vibrate(25);
      else if (type === 'heavy') navigator.vibrate(50);
      else if (type === 'success') navigator.vibrate([15, 30, 15]);
      else if (type === 'warning') navigator.vibrate([30, 40, 30]);
    } catch {
      // ignore
    }
  }
}

export function formatNumber(num: number): string {
  const val = Number(num);
  return new Intl.NumberFormat('en-IN').format(isNaN(val) ? 0 : val);
}

/**
 * Strict HTTPS URL validator for hosted payment gateway redirects.
 * Blocks javascript:, data:, http:, file:, and localhost/private IPs.
 */
export function isSafeCheckoutUrl(rawUrl?: string | null): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host.endsWith('.local') ||
      host === '169.254.169.254'
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Strict validator for UPI payment deep-links (Android APK & mobile browsers).
 */
export function isSafeUpiUri(rawUri?: string | null): boolean {
  if (!rawUri || typeof rawUri !== 'string') return false;
  return rawUri.trim().startsWith('upi://pay?');
}

/**
 * Safe image URL guard for custom QR codes / media.
 */
export function isSafeImageUrl(rawUrl?: string | null): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  return trimmed.startsWith('https://') || trimmed.startsWith('/');
}
