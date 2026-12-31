import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Capacitor } from '@capacitor/core';
import {
  ArrowLeft,
  ShieldCheck,
  Zap,
  CheckCircle2,
  Tag,
  Copy,
  Check,
  QrCode,
  Smartphone,
  Lock,
  Clock,
  ExternalLink,
  MessageCircle,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Loader2,
  BadgeCheck,
} from 'lucide-react';
import { studentApi } from '../../../lib/api';
import { useStore } from '../../../store/useStore';
import { Card, Badge } from '../../../components/ui';
import { triggerHaptic, isSafeCheckoutUrl, isSafeUpiUri, isSafeImageUrl, cn } from '../../../lib/utils';

type PaymentTab = 'gateway' | 'upi';

export const CheckoutScreen: React.FC = () => {
  const { planId } = useParams<{ planId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, openAuthModal, setUser } = useStore();
  const isNativeApk = Capacitor.isNativePlatform();

  const initialCoupon = (searchParams.get('coupon') || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  const [couponCode, setCouponCode] = useState(initialCoupon);
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountPercent?: number; discountAmount?: number } | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);

  const [paymentTab, setPaymentTab] = useState<PaymentTab>('upi');
  const [hasInitializedTab, setHasInitializedTab] = useState(false);
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);

  const [utrNumber, setUtrNumber] = useState('');
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [isSubmittingUtr, setIsSubmittingUtr] = useState(false);
  const [isStartingGateway, setIsStartingGateway] = useState(false);
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const [gatewaySession, setGatewaySession] = useState<{ orderId: string; checkoutUrl: string; finalAmount: number; testMode?: boolean } | null>(null);
  const [submittedRequest, setSubmittedRequest] = useState<any | null>(null);
  const [unlockedSuccess, setUnlockedSuccess] = useState(false);

  // 1. Fetch Dynamic UPI Gateway Configuration from SuperAdmin
  const { data: upiSettings } = useQuery({
    queryKey: ['student-payment-settings'],
    queryFn: () => studentApi.getPaymentSettings(),
    staleTime: 1000 * 60 * 10,
  });

  // 2. Fetch Public Runtime Integrations (SumioPay Gateway availability)
  const { data: publicIntegrations } = useQuery({
    queryKey: ['public-integrations'],
    queryFn: () => studentApi.getPublicIntegrations(),
    staleTime: 1000 * 60 * 2,
  });

  const gatewayEnabled = Boolean(publicIntegrations?.gatewayEnabled);
  const gatewayTestMode = Boolean(publicIntegrations?.gatewayTestMode);
  const upiFallbackEnabled = publicIntegrations?.upiFallbackEnabled !== false;

  useEffect(() => {
    if (!hasInitializedTab && publicIntegrations) {
      setPaymentTab(gatewayEnabled ? 'gateway' : 'upi');
      setHasInitializedTab(true);
    }
  }, [publicIntegrations, gatewayEnabled, hasInitializedTab]);

  // 3. Fetch plan details by ID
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

  // 4. Auto-poll order status once gateway checkout or UTR submission is active
  const activeOrderId = gatewaySession?.orderId || submittedRequest?._id || '';
  const shouldPoll = Boolean(isAuthenticated && user?.id && activeOrderId && !unlockedSuccess);

  const { data: polledRequest } = useQuery({
    queryKey: ['student-checkout-poll', user?.id, activeOrderId],
    queryFn: () => studentApi.getMySubscriptionRequest(user!.id),
    enabled: shouldPoll,
    refetchInterval: shouldPoll ? 4000 : false,
    staleTime: 0,
  });

  useEffect(() => {
    if (!polledRequest || unlockedSuccess) return;
    const isMatch = !activeOrderId || String(polledRequest._id) === String(activeOrderId);
    if (isMatch && polledRequest.status === 'approved') {
      setUnlockedSuccess(true);
      setSubmittedRequest(polledRequest);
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
    }
  }, [polledRequest, activeOrderId, unlockedSuccess, setUser]);

  const upiId = upiSettings?.upiId || '';
  const merchantName = upiSettings?.merchantName || 'Examlyn EdTech';
  const rawQrUrl = upiSettings?.customQrImageUrl || '';
  const customQrImageUrl = isSafeImageUrl(rawQrUrl) ? rawQrUrl : '';
  const isUpiConfigured = Boolean((upiId && upiId.trim().length > 3) || customQrImageUrl);

  const plan = serverPlan || null;
  const basePrice = Number(plan?.price || 0);

  // Preview discount calculation (authoritative math runs server-side on order creation!)
  let discount = 0;
  if (appliedCoupon) {
    if (appliedCoupon.discountPercent) {
      discount = Math.round((basePrice * appliedCoupon.discountPercent) / 100);
    } else if (appliedCoupon.discountAmount) {
      discount = Math.min(Math.max(0, basePrice - 1), appliedCoupon.discountAmount);
    }
  }

  const priceAfterDiscount = Math.max(0, basePrice - discount);
  const gst = Math.round(priceAfterDiscount * 0.18);
  const finalPayable = Math.max(1, priceAfterDiscount + gst);
  const mrpSavings = Math.max(0, Number(plan?.originalPrice || 0) - basePrice);

  // Strict UPI deep-link URI
  const cleanMerchant = merchantName.replace(/[^a-zA-Z0-9\s]/g, '').trim() || 'Examlyn';
  const candidateUpiUri =
    isUpiConfigured && plan && upiId.trim()
      ? `upi://pay?pa=${encodeURIComponent(upiId.trim())}&pn=${encodeURIComponent(cleanMerchant)}&am=${finalPayable}&cu=INR&tn=${encodeURIComponent(`Pass ${plan.name}`.slice(0, 30))}`
      : '';
  const upiIntentUri = isSafeUpiUri(candidateUpiUri) ? candidateUpiUri : '';

  const qrCodeImageUrl =
    customQrImageUrl ||
    (upiIntentUri
      ? `https://api.qrserver.com/v1/create-qr-code/?size=320x320&data=${encodeURIComponent(upiIntentUri)}&margin=12`
      : '');

  const handleCopyUpi = () => {
    if (!upiId) return;
    triggerHaptic('medium');
    navigator.clipboard?.writeText(upiId);
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 2500);
  };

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
        setAppliedCoupon({
          code: res.coupon.code,
          discountAmount: res.coupon.discountAmount,
        });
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

  const handleStartGatewayCheckout = async () => {
    setSubmissionError(null);
    if (!isAuthenticated) {
      openAuthModal();
      return;
    }
    if (!plan) return;

    setIsStartingGateway(true);
    triggerHaptic('medium');

    try {
      const returnUrl =
        !isNativeApk && typeof window !== 'undefined' && window.location.protocol === 'https:'
          ? `${window.location.origin}/user/checkout/${encodeURIComponent(plan._id || plan.id)}`
          : '';

      const res = await studentApi.createPlanGatewayOrder({
        planId: plan._id || plan.id,
        couponCode: appliedCoupon?.code || undefined,
        returnUrl: returnUrl || undefined,
      });

      if (!res?.success || !isSafeCheckoutUrl(res?.checkoutUrl)) {
        const msg = res?.error || 'Instant payment gateway is temporarily unavailable.';
        setSubmissionError(msg);
        if (res?.fallbackToUpi && upiFallbackEnabled) {
          setPaymentTab('upi');
        }
        return;
      }

      setGatewaySession({
        orderId: String(res.orderId),
        checkoutUrl: res.checkoutUrl,
        finalAmount: Number(res.finalAmount || finalPayable),
        testMode: Boolean(res.testMode),
      });

      // Open verified HTTPS checkout in external browser / new tab (keeps APK WebView safe & sandboxed)
      window.open(res.checkoutUrl, '_blank', 'noopener,noreferrer');
      triggerHaptic('success');
    } catch (err: any) {
      setSubmissionError(
        err?.response?.data?.error || 'Unable to start instant checkout. You can use Direct UPI QR & UTR below.'
      );
      if (upiFallbackEnabled) {
        setPaymentTab('upi');
      }
    } finally {
      setIsStartingGateway(false);
    }
  };

  const handleSubmitUtr = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmissionError(null);

    if (!isAuthenticated) {
      openAuthModal();
      return;
    }
    if (!plan) return;

    const cleanUtr = utrNumber.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!/^[A-Z0-9]{10,24}$/.test(cleanUtr)) {
      setSubmissionError('Please enter a valid 10–24 character alphanumeric UPI Reference / UTR Number.');
      return;
    }

    setIsSubmittingUtr(true);
    triggerHaptic('heavy');

    try {
      const res = await studentApi.submitUtrPayment({
        planId: plan._id || plan.id,
        userId: user!.id,
        userName: user!.name,
        userEmail: user!.email,
        userPhone: user!.phone,
        finalAmount: finalPayable,
        baseAmount: basePrice,
        discountAmount: discount,
        couponCode: appliedCoupon?.code,
        utrNumber: cleanUtr,
      });

      setSubmittedRequest(res.request);
      triggerHaptic('success');
    } catch (err: any) {
      setSubmissionError(err?.response?.data?.error || err?.message || 'Failed to submit UTR. Please check and try again.');
    } finally {
      setIsSubmittingUtr(false);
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
      <div className="max-w-lg mx-auto p-8 my-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-4">
        <AlertCircle className="w-8 h-8 text-amber-500 mx-auto" />
        <h2 className="text-lg font-black text-slate-900 dark:text-white">Plan Unavailable</h2>
        <p className="text-xs text-slate-500">
          This subscription plan could not be loaded from the server right now. Please check your connection or return to Plans.
        </p>
        <button
          type="button"
          onClick={() => navigate('/user/pass')}
          className="px-5 py-2.5 rounded-xl bg-brand-700 text-white text-xs font-black cursor-pointer min-h-[44px]"
        >
          View Active Plans
        </button>
      </div>
    );
  }

  // ── STATE 1: PAYMENT VERIFIED & PASS UNLOCKED ──
  if (unlockedSuccess) {
    return (
      <div className="py-10 max-w-lg mx-auto text-center space-y-6 animate-fade-in px-4">
        <div className="h-20 w-20 rounded-full bg-emerald-500/15 text-emerald-600 border border-emerald-500/30 flex items-center justify-center mx-auto shadow-lg">
          <BadgeCheck className="h-11 w-11" />
        </div>
        <div className="space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
            Payment Verified
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
            {plan.name} Unlocked!
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Your receipt has been emailed to <strong>{user?.email}</strong>. Full Pro mock tests, solutions &amp; PDF notes are active now.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            type="button"
            onClick={() => navigate('/user/mocks')}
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

  // ── STATE 2: SUBMITTED UTR PENDING SCREEN (AUTO-POLLING) ──
  if (submittedRequest) {
    return (
      <div className="py-8 max-w-lg mx-auto text-center space-y-6 animate-fade-in px-4">
        <div className="h-20 w-20 rounded-full bg-amber-500/15 text-amber-600 border border-amber-500/30 flex items-center justify-center mx-auto shadow-lg">
          <Clock className="h-10 w-10 animate-pulse" />
        </div>

        <div className="space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider px-3.5 py-1 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/30">
            Verification in Progress · Auto-Refreshing
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
            UTR Submitted Successfully
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
            Our billing desk has received your reference. Keep this screen open or check back later — your <strong>{plan.name}</strong> unlocks automatically once verified (typically 5–15 min).
          </p>
        </div>

        <Card className="p-5 text-left text-xs space-y-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-mono shadow-sm">
          <div className="flex justify-between gap-2">
            <span className="text-slate-500 font-sans">UTR Reference</span>
            <span className="font-bold text-slate-900 dark:text-white">{submittedRequest.utrNumber}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-500 font-sans">Pass Plan</span>
            <span className="font-bold text-slate-900 dark:text-white text-right">{plan.name}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-500 font-sans">Server-Verified Total</span>
            <span className="font-bold text-emerald-600">₹{submittedRequest.finalAmount ?? finalPayable}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-500 font-sans">Status</span>
            <span className="font-bold text-amber-600 inline-flex items-center gap-1">
              <Loader2 className="w-3 h-3 animate-spin" /> PENDING VERIFICATION
            </span>
          </div>
        </Card>

        <div className="space-y-3">
          <button
            type="button"
            onClick={() => navigate('/user/support')}
            className="w-full py-3 px-6 rounded-xl bg-brand-700 hover:bg-brand-800 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer min-h-[48px]"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Need Help? Contact Support</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/user/home')}
            className="w-full py-3 px-6 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs transition-colors cursor-pointer min-h-[44px]"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  // Reusable order breakdown JSX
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
      {discount > 0 && (
        <div className="flex justify-between text-emerald-700 dark:text-emerald-400 font-semibold">
          <span>Coupon ({appliedCoupon?.code})</span>
          <span className="font-mono">-₹{discount}</span>
        </div>
      )}
      <div className="flex justify-between text-slate-500">
        <span>GST (18%)</span>
        <span className="font-mono">₹{gst}</span>
      </div>
      <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-baseline justify-between">
        <span className="text-sm font-black text-slate-900 dark:text-white">Total Payable</span>
        <span className="text-2xl font-black font-mono text-emerald-600 dark:text-emerald-400">₹{finalPayable}</span>
      </div>
      <p className="text-[11px] text-slate-500 leading-relaxed pt-1">
        Final price &amp; coupon eligibility are verified server-side before order creation. Client totals cannot be altered.
      </p>
    </div>
  );

  // Reusable coupon input JSX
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
          <span>Coupon &apos;{appliedCoupon.code}&apos; applied (-₹{discount})</span>
          <button
            type="button"
            onClick={() => setAppliedCoupon(null)}
            className="underline text-[11px] font-bold cursor-pointer"
          >
            Remove
          </button>
        </div>
      )}
      {couponError && <p className="text-xs text-rose-600 dark:text-rose-400 font-semibold">{couponError}</p>}
    </div>
  );

  // ── MAIN CHECKOUT (ANDROID APK STACKED + DESKTOP 2-COLUMN STICKY) ──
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
          <span>TLS 1.3 Secure</span>
        </span>
      </div>

      {/* Compact Mobile / APK Order Summary Drawer */}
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
            <span className="text-base font-black text-slate-900 dark:text-white inline-flex items-center gap-1.5">
              Order Summary
              {mobileSummaryOpen ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
            </span>
          </div>
          <span className="text-xl font-black font-mono text-emerald-600 dark:text-emerald-400 shrink-0">
            ₹{finalPayable}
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
        {/* ── LEFT COLUMN: PLAN HERO + PAYMENT METHODS (3 COLS) ── */}
        <div className="md:col-span-3 space-y-4 sm:space-y-5">
          {/* Branded Plan Hero */}
          <div className="p-5 sm:p-6 rounded-2xl sm:rounded-3xl bg-gradient-to-br from-[#0B4F4A] via-[#0F766E] to-[#115E59] text-white shadow-md space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full bg-white/15 border border-white/20">
                Examlyn Pass Checkout
              </span>
              <div className="flex items-center gap-2">
                {gatewayTestMode && (
                  <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-amber-400 text-slate-950">
                    Test Mode
                  </span>
                )}
                <span className="text-xs font-mono font-bold text-teal-100">
                  {plan.durationDays || 365} Days Validity
                </span>
              </div>
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black leading-snug">{plan.name}</h1>
              <p className="text-xs text-teal-100/90 mt-1">
                {isNativeApk
                  ? 'Android APK Secure Checkout · Verified external payment launch'
                  : 'Server-locked pricing · Instant webhook auto-unlock'}
              </p>
            </div>
          </div>

          {/* Payment Method Tabs (when both SumioPay & UPI are enabled) */}
          {gatewayEnabled && upiFallbackEnabled && (
            <div
              role="tablist"
              aria-label="Payment method"
              className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700"
            >
              <button
                type="button"
                role="tab"
                aria-selected={paymentTab === 'gateway'}
                onClick={() => {
                  triggerHaptic('light');
                  setSubmissionError(null);
                  setPaymentTab('gateway');
                }}
                className={cn(
                  'min-h-[46px] px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer',
                  paymentTab === 'gateway'
                    ? 'bg-white dark:bg-slate-900 text-brand-800 dark:text-teal-300 shadow-sm border border-slate-200 dark:border-slate-700'
                    : 'text-slate-600 dark:text-slate-400'
                )}
              >
                <Zap className="w-4 h-4 text-amber-500" />
                <span>Instant Verify</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={paymentTab === 'upi'}
                onClick={() => {
                  triggerHaptic('light');
                  setSubmissionError(null);
                  setPaymentTab('upi');
                }}
                className={cn(
                  'min-h-[46px] px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer',
                  paymentTab === 'upi'
                    ? 'bg-white dark:bg-slate-900 text-brand-800 dark:text-teal-300 shadow-sm border border-slate-200 dark:border-slate-700'
                    : 'text-slate-600 dark:text-slate-400'
                )}
              >
                <QrCode className="w-4 h-4 text-brand-600" />
                <span>UPI QR &amp; UTR</span>
              </button>
            </div>
          )}

          {submissionError && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300 font-semibold flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{submissionError}</span>
            </div>
          )}

          {/* ── TAB A: INSTANT AUTO-VERIFY (SUMIOPAY GATEWAY) ── */}
          {paymentTab === 'gateway' && gatewayEnabled && (
            <Card className="p-5 sm:p-6 space-y-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-brand-700/10 text-brand-700 dark:text-teal-400 flex items-center justify-center shrink-0">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div className="space-y-0.5">
                  <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                    SumioPay Instant Checkout
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    Pay with UPI, Cards, or NetBanking. Signed HMAC-SHA256 webhook unlocks your Pass within seconds after payment confirmation.
                  </p>
                </div>
              </div>

              {gatewaySession ? (
                <div className="p-4 rounded-2xl bg-brand-50 dark:bg-brand-950/40 border border-brand-200 dark:border-brand-800 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-brand-800 dark:text-teal-300">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Waiting for payment confirmation (auto-checks every 4s)...</span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 font-mono">
                    Order ID: {gatewaySession.orderId} · ₹{gatewaySession.finalAmount}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <a
                      href={gatewaySession.checkoutUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 min-h-[46px] px-4 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold flex items-center justify-center gap-2"
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span>Re-open Payment Page</span>
                    </a>
                    {upiFallbackEnabled && (
                      <button
                        type="button"
                        onClick={() => setPaymentTab('upi')}
                        className="min-h-[46px] px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                      >
                        Use UPI QR
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700">
                      UPI / QR
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700">
                      HMAC Verified
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700">
                      Auto Unlock
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isStartingGateway}
                    onClick={handleStartGatewayCheckout}
                    className="w-full min-h-[52px] py-3.5 px-6 rounded-2xl bg-brand-700 hover:bg-brand-800 text-white font-black text-sm shadow-md flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    {isStartingGateway ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Creating Secure Order...</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-4 h-4" />
                        <span>Pay ₹{finalPayable} Securely</span>
                        <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                      </>
                    )}
                  </button>

                  <p className="text-[11px] text-center text-slate-500">
                    {isNativeApk
                      ? 'Opens verified HTTPS payment page in your device browser — never inside an untrusted frame.'
                      : 'Redirects to a verified HTTPS checkout session. Your card/UPI credentials never touch Examlyn servers.'}
                  </p>
                </div>
              )}
            </Card>
          )}

          {/* ── TAB B: DIRECT UPI QR & 12-DIGIT UTR ── */}
          {paymentTab === 'upi' && (
            <>
              <Card className="p-5 sm:p-6 space-y-5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center shadow-sm">
                <div className="space-y-1">
                  <span className="text-[11px] font-black uppercase tracking-wider text-brand-700 dark:text-teal-400">
                    Step 1: Scan &amp; Pay with any UPI App
                  </span>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    GPay, PhonePe, Paytm, BHIM, or any Mobile Banking App
                  </p>
                </div>

                {isUpiConfigured && qrCodeImageUrl ? (
                  <div className="flex flex-col items-center justify-center p-3.5 bg-white rounded-2xl border border-slate-200 w-fit mx-auto">
                    <img
                      src={qrCodeImageUrl}
                      alt="Examlyn UPI QR Code"
                      className="w-48 h-48 sm:w-52 sm:h-52 object-contain rounded-lg"
                    />
                    <div className="mt-2 text-center space-y-1">
                      <span className="text-sm font-black text-slate-900 font-mono block">
                        Pay ₹{finalPayable}
                      </span>
                      <span className="text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full font-semibold inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" /> {merchantName}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="p-5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200">
                    UPI payment details are not configured yet. Please contact support to activate this pass.
                  </div>
                )}

                {isUpiConfigured && (
                  <div className="space-y-2.5">
                    {upiIntentUri && (
                      <a
                        href={upiIntentUri}
                        className="w-full min-h-[48px] py-3 px-4 rounded-xl bg-brand-700 hover:bg-brand-800 text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors"
                      >
                        <Smartphone className="w-4 h-4" />
                        <span>Open UPI App (PhonePe / GPay / Paytm)</span>
                        <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                      </a>
                    )}

                    {upiId && (
                      <div className="space-y-2 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs">
                        <div className="flex items-center justify-between">
                          <div className="text-left">
                            <span className="text-[10px] text-slate-500 block uppercase font-semibold tracking-wider">
                              Registered Payee
                            </span>
                            <span className="font-semibold text-slate-900 dark:text-white">{merchantName}</span>
                          </div>
                          <Badge variant="success" size="sm">Verified VPA</Badge>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                          <div className="text-left font-mono min-w-0">
                            <span className="text-[10px] text-slate-500 block font-sans">Official UPI ID</span>
                            <span className="font-semibold text-brand-700 dark:text-teal-400 break-all select-all">
                              {upiId}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={handleCopyUpi}
                            className="min-h-[40px] px-3 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-xs font-semibold text-brand-700 dark:text-teal-300 flex items-center gap-1 shrink-0 cursor-pointer"
                          >
                            {copiedUpi ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                            <span>{copiedUpi ? 'Copied' : 'Copy'}</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </Card>

              <Card className="p-5 sm:p-6 space-y-4 border-2 border-brand-600/30 dark:border-brand-500/40 bg-brand-50/20 dark:bg-brand-950/20 shadow-sm">
                <div className="space-y-1">
                  <span className="text-[11px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    Step 2: Enter 12-Digit UTR / Reference No.
                  </span>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Copy the <strong>12-digit UTR</strong> or <strong>UPI Ref No.</strong> from your payment receipt and submit below:
                  </p>
                </div>

                <form onSubmit={handleSubmitUtr} className="space-y-3">
                  <input
                    type="text"
                    maxLength={24}
                    required
                    value={utrNumber}
                    onChange={(e) => setUtrNumber(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                    placeholder="e.g. 423801928374"
                    className="w-full min-h-[48px] px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono font-bold text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-600"
                  />
                  <button
                    type="submit"
                    disabled={isSubmittingUtr || utrNumber.trim().length < 10}
                    className="w-full min-h-[50px] py-3.5 px-6 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-sm shadow-md flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    <Lock className="w-4 h-4" />
                    <span>{isSubmittingUtr ? 'Submitting UTR...' : 'Submit UTR & Unlock Pass'}</span>
                  </button>
                </form>

                <p className="text-[11px] text-center text-slate-500">
                  Every UTR is strictly unique in MongoDB. Duplicate or tampered UTR submissions are automatically blocked.
                </p>
              </Card>
            </>
          )}
        </div>

        {/* ── RIGHT COLUMN: DESKTOP STICKY ORDER SUMMARY (2 COLS) ── */}
        <div className="hidden md:block md:col-span-2 space-y-4">
          <Card className="p-5 space-y-3 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Tag className="h-3.5 w-3.5 text-brand-600" />
              Have a Promo Coupon?
            </h3>
            {renderCouponBox()}
          </Card>

          <Card className="p-6 space-y-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 sticky top-20">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
              Payment Breakdown
            </h3>
            {renderPriceBreakdown()}

            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 text-[11px] text-slate-600 dark:text-slate-400 space-y-1.5">
              <div className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                Examlyn by SumioTech · Protected Checkout
              </div>
              <p className="leading-relaxed">
                HMAC-SHA256 replay-protected webhooks, server-side pricing &amp; instant email receipt. Help:{' '}
                <a href="mailto:examlyn@sumiotech.in" className="text-brand-700 dark:text-teal-400 font-semibold hover:underline">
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

      {/* Compact Security Footer for Mobile / APK */}
      <div className="md:hidden p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-400 flex items-start gap-2">
        <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
        <span>
          <strong>Examlyn by SumioTech</strong> · Replay-protected HMAC-SHA256 verification. Support:{' '}
          <a href="mailto:examlyn@sumiotech.in" className="text-brand-700 dark:text-teal-400 font-semibold">
            examlyn@sumiotech.in
          </a>
        </span>
      </div>
    </div>
  );
};
