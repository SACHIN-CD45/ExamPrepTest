import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Capacitor } from '@capacitor/core';
import {
  ArrowLeft,
  ShieldCheck,
  Tag,
  Lock,
  Clock,
  ExternalLink,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Loader2,
  BadgeCheck,
  RefreshCw,
  Smartphone,
  QrCode,
  X,
} from 'lucide-react';
import { studentApi } from '../../../lib/api';
import { useStore } from '../../../store/useStore';
import { Card } from '../../../components/ui';
import { triggerHaptic, isSafeCheckoutUrl, isSafeUpiUri, cn } from '../../../lib/utils';

interface GatewaySession {
  orderId: string;
  sumioPayOrderId?: string;
  checkoutUrl?: string;
  qrImageUrl?: string;
  upiIntentUrl?: string;
  upiLinks?: {
    raw?: string;
    gpay?: string;
    phonepe?: string;
    paytm?: string;
    other?: string;
  };
  exactAmount: number;
  baseAmount: number;
  discountAmount: number;
  gstAmount: number;
  finalAmount: number;
  couponCode?: string;
  expiresAt: string;
  testMode?: boolean;
}

const isSafeDeepLink = (url?: string): boolean => {
  if (!url) return false;
  return /^(tez:\/\/upi\/pay\?|phonepe:\/\/pay\?|paytmmp:\/\/pay\?|upi:\/\/pay\?)/i.test(url.trim());
};

const formatTimer = (sec: number): string => {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
};

export const CheckoutScreen: React.FC = () => {
  const { planId } = useParams<{ planId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, openAuthModal, setUser } = useStore();
  const isNativeApk = Capacitor.isNativePlatform();

  const initialCoupon = (searchParams.get('coupon') || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  const [couponCode, setCouponCode] = useState(initialCoupon);
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountAmount: number } | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);
  const autoCouponDoneRef = useRef(false);

  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);
  const [isStartingGateway, setIsStartingGateway] = useState(false);
  const [gatewayError, setGatewayError] = useState<string | null>(null);
  const [gatewaySession, setGatewaySession] = useState<GatewaySession | null>(null);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(300);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [unlockedSuccess, setUnlockedSuccess] = useState(false);
  const [paidRef, setPaidRef] = useState<string>('');

  // 1. Fetch Public Runtime Integrations
  const { data: publicIntegrations } = useQuery({
    queryKey: ['public-integrations'],
    queryFn: () => studentApi.getPublicIntegrations(),
    staleTime: 1000 * 60 * 2,
  });

  const gatewayEnabled = Boolean(publicIntegrations?.gatewayEnabled);
  const gatewayTestMode = Boolean(publicIntegrations?.gatewayTestMode);

  // 2. Fetch plan details by ID
  const { data: serverPlan, isLoading: loadingPlan } = useQuery({
    queryKey: ['student-checkout-plan', planId],
    queryFn: async () => {
      if (!planId) return null;
      try {
        return await studentApi.getPlanById(planId);
      } catch {
        const all = await studentApi.getPlans();
        return all.find((p: any) => p._id === planId || p.id === planId || p.slug === planId) || null;
      }
    },
    enabled: !!planId,
    staleTime: 1000 * 60 * 5,
  });

  const plan = serverPlan || null;
  const basePrice = Number(plan?.price || 0);
  const discount = appliedCoupon ? Math.min(Math.max(0, basePrice - 1), Number(appliedCoupon.discountAmount || 0)) : 0;
  const priceAfterDiscount = Math.max(0, basePrice - discount);
  const gst = Math.round(priceAfterDiscount * 0.18);
  const finalPayable = Math.max(1, priceAfterDiscount + gst);
  const mrpSavings = Math.max(0, Number(plan?.originalPrice || 0) - basePrice);

  // 3. Auto-apply coupon from ?coupon= URL param
  useEffect(() => {
    if (!plan || !initialCoupon || autoCouponDoneRef.current) return;
    autoCouponDoneRef.current = true;
    (async () => {
      setIsApplyingCoupon(true);
      try {
        const res = await studentApi.validateCoupon(initialCoupon, basePrice);
        if (res?.coupon) {
          setAppliedCoupon({
            code: res.coupon.code,
            discountAmount: Number(res.coupon.discountAmount || 0),
          });
        }
      } catch (err: any) {
        setCouponError(err?.response?.data?.error || 'Promo coupon could not be applied.');
      } finally {
        setIsApplyingCoupon(false);
      }
    })();
  }, [plan, initialCoupon, basePrice]);

  // 4. Create SumioPay auto-verify order (server-authoritative pricing & strict 5-min expiry)
  const createOrder = useCallback(async (couponOverride?: string | null) => {
    setGatewayError(null);
    if (!isAuthenticated) {
      openAuthModal();
      return;
    }
    if (!plan) return;

    setIsStartingGateway(true);
    setSessionExpired(false);
    triggerHaptic('medium');

    try {
      const returnUrl =
        !isNativeApk && typeof window !== 'undefined' && window.location.protocol === 'https:'
          ? `${window.location.origin}/user/checkout/${encodeURIComponent(plan._id || plan.id)}`
          : '';

      const effectiveCoupon = couponOverride !== undefined ? (couponOverride || undefined) : (appliedCoupon?.code || undefined);

      const res = await studentApi.createPlanGatewayOrder({
        planId: plan._id || plan.id,
        couponCode: effectiveCoupon,
        returnUrl: returnUrl || undefined,
      });

      if (!res?.success) {
        setGatewaySession(null);
        setGatewayError(res?.error || 'Unable to start SumioPay checkout right now. Please retry.');
        return;
      }

      const expMs = res.expiresAt
        ? Math.min(new Date(res.expiresAt).getTime(), Date.now() + 5 * 60 * 1000)
        : Date.now() + 5 * 60 * 1000;

      setGatewaySession({
        orderId: String(res.orderId),
        sumioPayOrderId: res.sumioPayOrderId || '',
        checkoutUrl: isSafeCheckoutUrl(res.checkoutUrl) ? res.checkoutUrl : '',
        qrImageUrl: res.qrImageUrl || '',
        upiIntentUrl: isSafeUpiUri(res.upiIntentUrl) ? res.upiIntentUrl : '',
        upiLinks: res.upiLinks || {},
        exactAmount: Number(res.exactAmount || res.finalAmount || finalPayable),
        baseAmount: Number(res.baseAmount || basePrice),
        discountAmount: Number(res.discountAmount || 0),
        gstAmount: Number(res.gstAmount || gst),
        finalAmount: Number(res.finalAmount || finalPayable),
        couponCode: res.couponCode || '',
        expiresAt: new Date(expMs).toISOString(),
        testMode: Boolean(res.testMode),
      });
      setRemainingSeconds(Math.max(0, Math.floor((expMs - Date.now()) / 1000)));
    } catch (err: any) {
      setGatewaySession(null);
      setGatewayError(err?.response?.data?.error || 'Could not create payment session. Please retry.');
    } finally {
      setIsStartingGateway(false);
    }
  }, [isAuthenticated, openAuthModal, plan, isNativeApk, appliedCoupon?.code, finalPayable, basePrice, gst]);

  // 5. Live 5-minute countdown timer synced to server expiresAt
  useEffect(() => {
    if (!gatewaySession || unlockedSuccess) return;
    const targetMs = new Date(gatewaySession.expiresAt).getTime();

    const tick = () => {
      const rem = Math.max(0, Math.floor((targetMs - Date.now()) / 1000));
      setRemainingSeconds(rem);
      if (rem === 0) {
        setSessionExpired(true);
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [gatewaySession, unlockedSuccess]);

  // 6. Auto-verify server-to-server polling every 3s (zero manual UTR needed!)
  const activeOrderId = gatewaySession?.orderId || '';
  const shouldPoll = Boolean(isAuthenticated && activeOrderId && !unlockedSuccess && !sessionExpired);

  const { data: statusRes } = useQuery({
    queryKey: ['student-gateway-status', activeOrderId],
    queryFn: () => studentApi.getPlanGatewayStatus(activeOrderId),
    enabled: shouldPoll,
    refetchInterval: shouldPoll ? 3000 : false,
    staleTime: 0,
  });

  useEffect(() => {
    if (!statusRes || unlockedSuccess) return;
    if (statusRes.unlocked || statusRes.status === 'PAID') {
      setUnlockedSuccess(true);
      setPaidRef(statusRes.order?.utrNumber || gatewaySession?.sumioPayOrderId || gatewaySession?.orderId || '');
      triggerHaptic('success');
      studentApi
        .getStudentProfile()
        .then((freshUser) => {
          if (freshUser) {
            setUser({
              ...freshUser,
              isPro: freshUser.subscription?.status === 'pro' || freshUser.subscription?.status === 'active',
            });
          }
        })
        .catch(() => {});
    } else if (statusRes.status === 'EXPIRED' || statusRes.status === 'CANCELLED') {
      setSessionExpired(true);
      setRemainingSeconds(0);
    } else if (statusRes.status === 'ERROR' && statusRes.error) {
      setGatewayError(statusRes.error);
    }
  }, [statusRes, unlockedSuccess, setUser, gatewaySession?.sumioPayOrderId, gatewaySession?.orderId]);

  const handleApplyCoupon = async () => {
    triggerHaptic('light');
    setCouponError(null);
    const cleanCode = couponCode.trim().toUpperCase();
    if (!cleanCode) {
      setCouponError('Please enter a coupon code.');
      return;
    }

    setIsApplyingCoupon(true);
    try {
      const res = await studentApi.validateCoupon(cleanCode, basePrice);
      if (res?.coupon) {
        const applied = {
          code: res.coupon.code,
          discountAmount: Number(res.coupon.discountAmount || 0),
        };
        setAppliedCoupon(applied);
        // Reset stale session and regenerate if one was already open
        if (gatewaySession && isAuthenticated) {
          await createOrder(applied.code);
        } else {
          setGatewaySession(null);
        }
      } else {
        setAppliedCoupon(null);
        setCouponError('Coupon could not be applied.');
      }
    } catch (err: any) {
      setAppliedCoupon(null);
      setCouponError(err?.response?.data?.error || 'Invalid or expired coupon code.');
    } finally {
      setIsApplyingCoupon(false);
    }
  };

  const handleRemoveCoupon = async () => {
    setAppliedCoupon(null);
    setCouponCode('');
    setCouponError(null);
    if (gatewaySession && isAuthenticated) {
      await createOrder(null);
    } else {
      setGatewaySession(null);
    }
  };

  if (loadingPlan) {
    return (
      <div className="max-w-lg mx-auto p-12 text-center space-y-3">
        <Loader2 className="w-7 h-7 animate-spin text-brand-700 mx-auto" />
        <p className="text-xs text-slate-500 font-medium">Loading secure checkout...</p>
      </div>
    );
  }

  if (!plan) {
    return (
      <div className="max-w-lg mx-auto p-8 my-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-4">
        <AlertCircle className="w-8 h-8 text-amber-500 mx-auto" />
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Plan Unavailable</h2>
        <p className="text-xs text-slate-500">
          This subscription plan could not be loaded from the server right now. Please return to Plans.
        </p>
        <button
          type="button"
          onClick={() => navigate('/user/pass')}
          className="px-5 py-2.5 rounded-xl bg-brand-700 text-white text-xs font-bold cursor-pointer min-h-[44px]"
        >
          View Active Plans
        </button>
      </div>
    );
  }

  // ── PAYMENT VERIFIED & PASS UNLOCKED ──
  if (unlockedSuccess) {
    return (
      <div className="py-10 max-w-lg mx-auto text-center space-y-6 animate-fade-in px-4">
        <div className="h-20 w-20 rounded-full bg-emerald-500/15 text-emerald-600 border border-emerald-500/30 flex items-center justify-center mx-auto shadow-lg">
          <BadgeCheck className="h-11 w-11" />
        </div>
        <div className="space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
            Payment Auto-Verified
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            {plan.name} Unlocked!
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Receipt emailed to <strong>{user?.email}</strong>. Full Pro mock tests, video batches &amp; PDF notes are active now.
          </p>
          {paidRef && (
            <p className="text-xs font-mono text-slate-500 pt-1">Ref: {paidRef}</p>
          )}
        </div>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            type="button"
            onClick={() => navigate('/user/tests')}
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-brand-700 hover:bg-brand-800 text-white font-bold text-sm cursor-pointer min-h-[48px]"
          >
            Start Mock Tests
          </button>
          <button
            type="button"
            onClick={() => navigate('/user/home')}
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold text-sm cursor-pointer min-h-[48px]"
          >
            Go to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const displayedTotal = gatewaySession ? gatewaySession.finalAmount : finalPayable;
  const displayedExact = gatewaySession ? gatewaySession.exactAmount : finalPayable;
  const displayedDiscount = gatewaySession ? gatewaySession.discountAmount : discount;
  const displayedGst = gatewaySession ? gatewaySession.gstAmount : gst;
  const displayedCoupon = gatewaySession?.couponCode || appliedCoupon?.code;

  const renderPriceBreakdown = () => (
    <div className="space-y-2.5 text-xs text-slate-600 dark:text-slate-400">
      <div className="flex justify-between">
        <span>Pass MRP</span>
        <span className="line-through text-slate-400 font-mono">₹{plan.originalPrice || basePrice}</span>
      </div>
      {mrpSavings > 0 && (
        <div className="flex justify-between text-emerald-700 dark:text-emerald-400 font-semibold">
          <span>Offer Savings</span>
          <span className="font-mono">-₹{mrpSavings}</span>
        </div>
      )}
      <div className="flex justify-between font-semibold text-slate-900 dark:text-white">
        <span>Base Price</span>
        <span className="font-mono">₹{basePrice}</span>
      </div>
      {displayedDiscount > 0 && (
        <div className="flex justify-between text-emerald-700 dark:text-emerald-400 font-semibold">
          <span>Coupon ({displayedCoupon})</span>
          <span className="font-mono">-₹{displayedDiscount}</span>
        </div>
      )}
      <div className="flex justify-between text-slate-500">
        <span>GST (18%)</span>
        <span className="font-mono">₹{displayedGst}</span>
      </div>
      <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-baseline justify-between">
        <span className="text-sm font-bold text-slate-900 dark:text-white">Total Payable</span>
        <span className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400">
          ₹{Number(displayedExact).toFixed(displayedExact % 1 === 0 ? 0 : 2)}
        </span>
      </div>
      <p className="text-[11px] text-slate-500 leading-relaxed pt-1">
        Server-verified pricing &amp; coupon discount. Exact paise amount enables instant automatic unlock without manual UTR entry.
      </p>
    </div>
  );

  const renderCouponBox = () => (
    <div className="space-y-2.5">
      <div className="flex gap-2">
        <input
          type="text"
          placeholder="Coupon code (e.g. EXAM50)"
          value={couponCode}
          onChange={(e) => setCouponCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))}
          className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-xs font-mono font-bold text-slate-900 dark:text-white uppercase placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-600/30 focus:border-brand-600"
        />
        <button
          type="button"
          disabled={isApplyingCoupon}
          onClick={handleApplyCoupon}
          className="min-h-[44px] px-4 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold transition-colors disabled:opacity-60 cursor-pointer shrink-0"
        >
          {isApplyingCoupon ? 'Checking...' : 'Apply'}
        </button>
      </div>
      {appliedCoupon && (
        <div className="px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-center justify-between gap-2">
          <span>Coupon &apos;{appliedCoupon.code}&apos; applied (-₹{appliedCoupon.discountAmount})</span>
          <button
            type="button"
            onClick={handleRemoveCoupon}
            className="inline-flex items-center gap-0.5 underline text-[11px] font-bold cursor-pointer"
          >
            <X className="w-3 h-3" /> Remove
          </button>
        </div>
      )}
      {couponError && <p className="text-xs text-rose-600 dark:text-rose-400 font-semibold">{couponError}</p>}
    </div>
  );

  const gpayUrl = isSafeDeepLink(gatewaySession?.upiLinks?.gpay) ? gatewaySession?.upiLinks?.gpay : '';
  const phonepeUrl = isSafeDeepLink(gatewaySession?.upiLinks?.phonepe) ? gatewaySession?.upiLinks?.phonepe : '';
  const paytmUrl = isSafeDeepLink(gatewaySession?.upiLinks?.paytm) ? gatewaySession?.upiLinks?.paytm : '';
  const otherUpiUrl = isSafeDeepLink(gatewaySession?.upiLinks?.other || gatewaySession?.upiIntentUrl)
    ? (gatewaySession?.upiLinks?.other || gatewaySession?.upiIntentUrl)
    : '';
  const hasAnyUpiButton = Boolean(gpayUrl || phonepeUrl || paytmUrl || otherUpiUrl);

  const timerTone = sessionExpired
    ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
    : remainingSeconds <= 60
      ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300'
      : 'bg-brand-50 dark:bg-brand-950/50 border-brand-200 dark:border-brand-800 text-brand-800 dark:text-brand-300';

  return (
    <div className="space-y-4 sm:space-y-6 animate-fade-in max-w-5xl mx-auto pb-28 md:pb-16 px-3 sm:px-6">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('/user/pass')}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-brand-700 min-h-[40px] cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Plans</span>
        </button>

        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-2.5 py-1 rounded-full">
          <Lock className="w-3 h-3" />
          <span>Auto-Verify · No UTR</span>
        </span>
      </div>

      {/* Compact Mobile Summary Accordion */}
      <div className="md:hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <button
          type="button"
          onClick={() => setMobileSummaryOpen((v) => !v)}
          className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left min-h-[56px] cursor-pointer"
        >
          <div className="min-w-0">
            <span className="text-[11px] font-semibold text-slate-500 block">
              {plan.name} · {plan.durationDays || 365} Days
            </span>
            <span className="text-base font-bold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
              Order Summary
              {mobileSummaryOpen ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
            </span>
          </div>
          <span className="text-xl font-bold font-mono text-emerald-600 dark:text-emerald-400 shrink-0">
            ₹{Number(displayedExact).toFixed(displayedExact % 1 === 0 ? 0 : 2)}
          </span>
        </button>
        {mobileSummaryOpen && (
          <div className="px-4 pb-4 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-4">
            {renderCouponBox()}
            {renderPriceBreakdown()}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-5 gap-5 sm:gap-6 items-start">
        {/* ── LEFT: PLAN HERO + SUMIOPAY AUTO-VERIFY CHECKOUT ── */}
        <div className="md:col-span-3 space-y-4 sm:space-y-5">
          <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-br from-[#041D3D] via-[#0B5CAD] to-[#08478A] text-white shadow-md space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full bg-white/15 border border-white/20">
                Examlyn Pass Checkout
              </span>
              <div className="flex items-center gap-2">
                {gatewayTestMode && (
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-amber-400 text-slate-950">
                    Test Mode
                  </span>
                )}
                <span className="text-xs font-mono font-bold text-brand-100">
                  {plan.durationDays || 365} Days Validity
                </span>
              </div>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold leading-snug">{plan.name}</h1>
            <p className="text-xs text-brand-100/90">
              Instant UPI auto-verification powered by SumioPay · Zero manual UTR entry required
            </p>
          </div>

          {gatewayError && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 font-semibold flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{gatewayError}</span>
            </div>
          )}

          <Card className="p-5 sm:p-6 space-y-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
            {!gatewaySession ? (
              <div className="space-y-5">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-brand-700/10 text-brand-700 dark:text-brand-400 flex items-center justify-center shrink-0">
                    <QrCode className="w-5 h-5" />
                  </div>
                  <div className="space-y-0.5">
                    <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                      Pay with GPay, PhonePe, Paytm or UPI QR
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      A secure 5-minute payment session is created with exact server-verified pricing. Your Pass unlocks automatically within seconds after paying.
                    </p>
                  </div>
                </div>

                {/* Mobile inline coupon box when drawer collapsed */}
                <div className="md:hidden pt-1">{renderCouponBox()}</div>

                <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700">
                    GPay / PhonePe
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700">
                    5-Min Secure QR
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700">
                    Auto Unlock
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isStartingGateway || !gatewayEnabled}
                  onClick={() => createOrder()}
                  className="w-full min-h-[52px] py-3.5 px-6 rounded-2xl bg-brand-700 hover:bg-brand-800 text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {isStartingGateway ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Generating Secure Payment QR...</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4" />
                      <span>Pay ₹{displayedTotal} Securely</span>
                    </>
                  )}
                </button>

                {!gatewayEnabled && (
                  <p className="text-[11px] text-center text-amber-700 dark:text-amber-300 font-semibold">
                    Payment gateway is being activated in SuperAdmin. Please check back in a moment.
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-5">
                {/* 5-Minute Live Expiry Timer */}
                <div className={cn('px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-3 text-xs font-bold', timerTone)}>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-4 h-4" />
                    {sessionExpired ? 'Payment session expired' : 'Session expires in'}
                  </span>
                  <span className="font-mono text-sm tracking-wider">{formatTimer(remainingSeconds)}</span>
                </div>

                {sessionExpired ? (
                  <div className="text-center space-y-4 py-4">
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      For your security, each payment QR expires after 5 minutes. Generate a fresh session to complete payment.
                    </p>
                    <button
                      type="button"
                      disabled={isStartingGateway}
                      onClick={() => createOrder()}
                      className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 rounded-xl bg-brand-700 hover:bg-brand-800 text-white font-bold text-sm cursor-pointer disabled:opacity-60"
                    >
                      <RefreshCw className={cn('w-4 h-4', isStartingGateway && 'animate-spin')} />
                      <span>{isStartingGateway ? 'Regenerating...' : 'Generate New Payment QR'}</span>
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Dynamic SumioPay QR Code */}
                    {gatewaySession.qrImageUrl && (
                      <div className="flex flex-col items-center space-y-2">
                        <div className="p-3 bg-white rounded-2xl border border-slate-200 shadow-xs">
                          <img
                            src={gatewaySession.qrImageUrl}
                            alt="SumioPay Auto-Verify UPI QR Code"
                            className="w-48 h-48 sm:w-52 sm:h-52 object-contain"
                          />
                        </div>
                        <div className="text-center space-y-0.5">
                          <p className="text-sm font-bold text-slate-900 dark:text-white font-mono">
                            Pay Exact Amount: ₹{Number(gatewaySession.exactAmount).toFixed(2)}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Scan with any UPI app — do not change the paise amount for instant auto-verification.
                          </p>
                        </div>
                      </div>
                    )}

                    {/* One-Tap Payment App Buttons */}
                    {hasAnyUpiButton && (
                      <div className="space-y-2">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 text-center">
                          Or Pay Directly With Your App
                        </p>
                        <div className="grid grid-cols-2 gap-2.5">
                          {gpayUrl && (
                            <a
                              href={gpayUrl}
                              className="min-h-[48px] px-3 py-2.5 rounded-xl bg-[#1A73E8] hover:bg-[#1557B0] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                            >
                              <Smartphone className="w-4 h-4" />
                              <span>Google Pay</span>
                            </a>
                          )}
                          {phonepeUrl && (
                            <a
                              href={phonepeUrl}
                              className="min-h-[48px] px-3 py-2.5 rounded-xl bg-[#5F259F] hover:bg-[#4A1C7C] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                            >
                              <Smartphone className="w-4 h-4" />
                              <span>PhonePe</span>
                            </a>
                          )}
                          {paytmUrl && (
                            <a
                              href={paytmUrl}
                              className="min-h-[48px] px-3 py-2.5 rounded-xl bg-[#00BAF2] hover:bg-[#009BC9] text-slate-950 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                            >
                              <Smartphone className="w-4 h-4" />
                              <span>Paytm</span>
                            </a>
                          )}
                          {otherUpiUrl && (
                            <a
                              href={otherUpiUrl}
                              className="min-h-[48px] px-3 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                            >
                              <QrCode className="w-4 h-4" />
                              <span>Other UPI</span>
                            </a>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Pay with UPI ID / Hosted SumioPay Page */}
                    {gatewaySession.checkoutUrl && (
                      <a
                        href={gatewaySession.checkoutUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full min-h-[46px] px-4 py-2.5 rounded-xl border border-brand-200 dark:border-brand-800 bg-brand-50 dark:bg-brand-950/40 text-brand-800 dark:text-brand-300 text-xs font-bold flex items-center justify-center gap-2 hover:bg-brand-100 dark:hover:bg-brand-950/70 transition-colors"
                      >
                        <ExternalLink className="w-4 h-4" />
                        <span>Pay with UPI ID / SumioPay Checkout</span>
                      </a>
                    )}

                    {/* Live Auto-Verification Indicator */}
                    <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 flex items-center justify-between gap-3 text-xs">
                      <span className="inline-flex items-center gap-2 font-semibold text-emerald-800 dark:text-emerald-300">
                        <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
                        Waiting for payment confirmation...
                      </span>
                      <span className="font-mono text-[10px] text-slate-500 shrink-0">
                        {gatewaySession.sumioPayOrderId || gatewaySession.orderId.slice(-8)}
                      </span>
                    </div>
                  </>
                )}
              </div>
            )}
          </Card>
        </div>

        {/* ── RIGHT: DESKTOP STICKY SUMMARY ── */}
        <div className="hidden md:block md:col-span-2 space-y-4">
          <Card className="p-5 space-y-3 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Tag className="h-3.5 w-3.5 text-brand-600" />
              Have a Promo Coupon?
            </h3>
            {renderCouponBox()}
          </Card>

          <Card className="p-6 space-y-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 sticky top-20">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Payment Breakdown
            </h3>
            {renderPriceBreakdown()}

            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 text-[11px] text-slate-600 dark:text-slate-400 space-y-1.5">
              <div className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                Examlyn by SumioTech · Protected Checkout
              </div>
              <p className="leading-relaxed">
                AES-256-GCM encrypted credentials, HMAC-SHA256 replay-protected webhooks &amp; 5-minute session expiry. Help:{' '}
                <a href="mailto:examlyn@sumiotech.in" className="text-brand-700 dark:text-brand-400 font-semibold hover:underline">
                  examlyn@sumiotech.in
                </a>{' '}
                ·{' '}
                <a href="tel:+919875182659" className="font-semibold hover:underline">
                  +91 9875182659
                </a>
              </p>
            </div>
          </Card>
        </div>
      </div>

      {/* Mobile Security Footer */}
      <div className="md:hidden p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-400 flex items-start gap-2">
        <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
        <span>
          <strong>Examlyn by SumioTech</strong> · Auto-verified via SumioPay. Support:{' '}
          <a href="mailto:examlyn@sumiotech.in" className="text-brand-700 dark:text-brand-400 font-semibold">
            examlyn@sumiotech.in
          </a>
        </span>
      </div>
    </div>
  );
};
