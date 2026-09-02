import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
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
  Sparkles,
  ArrowRight,
  Clock,
  ExternalLink,
  MessageCircle,
  AlertCircle
} from 'lucide-react';
import { studentApi } from '../../../lib/api';
import { useStore } from '../../../store/useStore';
import { Card, Badge, Button } from '../../../components/ui';
import { triggerHaptic } from '../../../lib/utils';

export const CheckoutScreen: React.FC = () => {
  const { planId } = useParams<{ planId: string }>();
  const navigate = useNavigate();
  const { user, isAuthenticated, openAuthModal } = useStore();

  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountPercent?: number; discountAmount?: number } | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [utrNumber, setUtrNumber] = useState('');
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [isSubmittingUtr, setIsSubmittingUtr] = useState(false);
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const [submittedRequest, setSubmittedRequest] = useState<any | null>(null);

  // 1. Fetch Dynamic UPI Gateway Configuration from SuperAdmin
  const { data: upiSettings } = useQuery({
    queryKey: ['student-payment-settings'],
    queryFn: () => studentApi.getPaymentSettings(),
    staleTime: 1000 * 60 * 10,
  });

  const upiId = upiSettings?.upiId || 'zk6388502-1@okhdfcbank';
  const merchantName = upiSettings?.merchantName || 'Examlyn EdTech';
  const customQrImageUrl = upiSettings?.customQrImageUrl || '';

  // 2. Fetch plan details by ID
  const { data: serverPlan } = useQuery({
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

  const plan = serverPlan || {
    _id: planId || 'pro_yearly',
    name: 'Examlyn Pass Pro (1 Year)',
    price: 99,
    originalPrice: 499,
    durationDays: 365,
    features: [
      '500+ Official CBT Exam Mocks',
      'All India Live Test Arena & AIR Rank',
      'Step-by-step Bilingual Explanations',
      'Unlimited Re-attempts & Mistake Notebook'
    ]
  };

  const basePrice = plan.price || 99;

  // Compute discount
  let discount = 0;
  if (appliedCoupon) {
    if (appliedCoupon.discountPercent) {
      discount = Math.round((basePrice * appliedCoupon.discountPercent) / 100);
    } else if (appliedCoupon.discountAmount) {
      discount = Math.min(basePrice, appliedCoupon.discountAmount);
    }
  }

  const priceAfterDiscount = Math.max(0, basePrice - discount);
  const gst = Math.round(priceAfterDiscount * 0.18);
  const finalPayable = priceAfterDiscount + gst;

  // Dynamic Clean UPI Intent URI
  const cleanMerchant = merchantName.replace(/[^a-zA-Z0-9\s]/g, '').trim() || 'Examlyn';
  const upiIntentUri = `upi://pay?pa=${encodeURIComponent(upiId.trim())}&pn=${encodeURIComponent(cleanMerchant)}&am=${finalPayable}&cu=INR&tn=${encodeURIComponent(`Pass ${plan.name}`.slice(0, 30))}`;
  
  // Custom QR Image or Pristine Dynamic QR Code
  const qrCodeImageUrl = customQrImageUrl || `https://api.qrserver.com/v1/create-qr-code/?size=350x350&data=${encodeURIComponent(upiIntentUri)}&margin=12`;

  const handleCopyUpi = () => {
    triggerHaptic('medium');
    navigator.clipboard.writeText(upiId);
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 2500);
  };

  const handleApplyCoupon = () => {
    triggerHaptic('light');
    setCouponError(null);
    const cleanCode = couponCode.trim().toUpperCase();

    if (cleanCode === 'EXAM50' || cleanCode === 'SUPER50') {
      setAppliedCoupon({ code: cleanCode, discountPercent: 50 });
    } else if (cleanCode === 'FIRST100' || cleanCode === 'PRO100') {
      setAppliedCoupon({ code: cleanCode, discountAmount: 100 });
    } else if (cleanCode === 'SUPER20') {
      setAppliedCoupon({ code: cleanCode, discountPercent: 20 });
    } else {
      setCouponError('Invalid coupon code. Try EXAM50 or SUPER20');
    }
  };

  const handleSubmitUtr = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmissionError(null);

    if (!isAuthenticated) {
      openAuthModal();
      return;
    }

    const cleanUtr = utrNumber.trim().toUpperCase();
    if (!cleanUtr || cleanUtr.length < 10) {
      setSubmissionError('Please enter a valid 12-digit UPI Reference / UTR Number from your banking app.');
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
        utrNumber: cleanUtr
      });

      setSubmittedRequest(res.request);
      triggerHaptic('success');
    } catch (err: any) {
      setSubmissionError(err?.response?.data?.error || err?.message || 'Failed to submit UTR. Please check and try again.');
    } finally {
      setIsSubmittingUtr(false);
    }
  };

  // WhatsApp verification bridge for instant priority unlock
  const handleOpenWhatsApp = () => {
    triggerHaptic('medium');
    const msg = `Hi Examlyn Team, I have completed the payment of ₹${finalPayable} for "${plan.name}".\n\n📌 My UTR: ${submittedRequest?.utrNumber || utrNumber}\n👤 Name: ${user?.name}\n📧 Email: ${user?.email}\n\nPlease verify and activate my Pro Pass.`;
    window.open(`https://wa.me/919939555555?text=${encodeURIComponent(msg)}`, '_blank');
  };

  // ── SUBMITTED: PENDING SUPERADMIN APPROVAL SCREEN ──
  if (submittedRequest) {
    return (
      <div className="py-8 max-w-lg mx-auto text-center space-y-6 animate-fade-in select-none px-4">
        <div className="h-20 w-20 rounded-full bg-amber-500/20 text-amber-500 border border-amber-500/30 flex items-center justify-center mx-auto shadow-xl">
          <Clock className="h-10 w-10 animate-pulse" />
        </div>

        <div className="space-y-2">
          <span className="text-[10px] font-black uppercase tracking-wider px-3.5 py-1 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30">
            ⏳ Payment Under Verification
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
            UTR Submitted Successfully!
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            Your reference has been sent to our SuperAdmin quality desk. Your <strong>{plan.name}</strong> will unlock automatically within <strong>5–15 minutes</strong>.
          </p>
        </div>

        <Card className="p-5 text-left text-xs space-y-3 bg-slate-50 dark:bg-slate-850 border border-slate-200/80 dark:border-slate-800 font-mono shadow-sm">
          <div className="flex justify-between">
            <span className="text-slate-400 font-sans">12-Digit UTR:</span>
            <span className="font-bold text-slate-900 dark:text-white">{submittedRequest.utrNumber}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400 font-sans">Pass Plan:</span>
            <span className="font-bold text-slate-900 dark:text-white">{plan.name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400 font-sans">Amount Payable:</span>
            <span className="font-bold text-emerald-600">₹{finalPayable}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400 font-sans">Status:</span>
            <span className="font-bold text-amber-500 flex items-center gap-1">
              <Clock className="w-3 h-3" /> PENDING VERIFICATION
            </span>
          </div>
        </Card>

        <div className="space-y-3">
          <button
            onClick={handleOpenWhatsApp}
            className="w-full py-3.5 px-6 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Need Instant Unlock? Send UTR on WhatsApp</span>
          </button>

          <button
            onClick={() => navigate('/user/home')}
            className="w-full py-3 px-6 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs transition-colors cursor-pointer"
          >
            Back to Dashboard (Practice Free Tests)
          </button>
        </div>
      </div>
    );
  }

  // ── MAIN PAYMENT SCREEN (DYNAMIC QR & UTR SUBMISSION) ──
  return (
    <div className="space-y-6 animate-fade-in max-w-4xl mx-auto pb-20 select-none px-4 sm:px-6">

      {/* ── TOP BACK BUTTON ── */}
      <button
        onClick={() => navigate('/user/pass')}
        className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-brand-600 transition-colors cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Pass Plans</span>
      </button>

      <div className="grid grid-cols-1 md:grid-cols-5 gap-6">

        {/* ── LEFT COLUMN: DYNAMIC UPI QR CODE & SCAN (3 COLS) ── */}
        <div className="md:col-span-3 space-y-5">
          
          {/* Branded Pass Hero Card */}
          <div className="p-6 rounded-3xl bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-950 text-white border border-indigo-500/30 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase tracking-wider px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 font-mono">
                ⚡ EXAMLYN PASS CHECKOUT
              </span>
              <span className="text-xs font-mono font-bold text-indigo-300">{plan.durationDays || 365} Days Access</span>
            </div>

            <div>
              <h2 className="text-xl sm:text-2xl font-black text-white">{plan.name}</h2>
              <p className="text-xs text-indigo-200/80 mt-1">Pay via any UPI App • 100% Secure Direct Bank Transfer</p>
            </div>
          </div>

          {/* DYNAMIC UPI QR SCAN CARD */}
          <Card className="p-6 space-y-5 border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 text-center shadow-lg">
            
            <div className="space-y-1">
              <span className="text-[11px] font-black uppercase tracking-wider text-brand-600 dark:text-brand-400">
                Step 1: Scan & Pay with any UPI App
              </span>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                GPay, PhonePe, Paytm, BHIM, or any Mobile Banking App
              </p>
            </div>

            {/* Centered QR Code with High-Contrast Border */}
            <div className="flex flex-col items-center justify-center p-4 bg-white rounded-3xl border-2 border-indigo-500/20 shadow-inner w-fit mx-auto">
              <img
                src={qrCodeImageUrl}
                alt="Examlyn UPI QR Code"
                className="w-52 h-52 sm:w-60 sm:h-60 object-contain rounded-2xl"
              />
              <div className="mt-2 text-center space-y-0.5">
                <span className="text-[12px] font-black text-slate-900 font-mono tracking-tight block">
                  Amount: ₹{finalPayable} (Examlyn Pass)
                </span>
                <span className="text-[10px] text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full font-bold inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Payee: {merchantName}
                </span>
              </div>
            </div>

            {/* Mobile Instant UPI Deep-Link Button */}
            <div className="space-y-2.5">
              <a
                href={upiIntentUri}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-600 text-white font-bold text-xs shadow-md shadow-indigo-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Smartphone className="w-4 h-4" />
                <span>Pay via UPI App (PhonePe / GPay / Paytm)</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-70" />
              </a>

              {/* Verified Payee Details & Copy UPI Bar */}
              <div className="space-y-2 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs">
                <div className="flex items-center justify-between">
                  <div className="text-left">
                    <span className="text-[10px] text-slate-400 block uppercase font-bold tracking-wider">Registered Payee Name</span>
                    <span className="font-extrabold text-slate-900 dark:text-white text-xs">{merchantName}</span>
                  </div>
                  <Badge variant="success" size="sm" className="text-[10px] font-bold">Verified VPA</Badge>
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-slate-200 dark:border-slate-700">
                  <div className="text-left font-mono">
                    <span className="text-[10px] text-slate-400 block font-sans">Official UPI ID:</span>
                    <span className="font-bold text-brand-600 dark:text-brand-400 select-all">{upiId}</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyUpi}
                    className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-xs font-bold text-brand-600 dark:text-brand-300 hover:bg-slate-50 flex items-center gap-1 transition-all cursor-pointer shadow-xs"
                  >
                    {copiedUpi ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedUpi ? 'Copied!' : 'Copy UPI'}</span>
                  </button>
                </div>
              </div>

              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                💡 <em>When scanning in Google Pay / PhonePe / Paytm, the app displays <strong>{merchantName}</strong> as the registered recipient.</em>
              </p>
            </div>

          </Card>

          {/* STEP 2: ENTER 12-DIGIT UTR FORM */}
          <Card className="p-6 space-y-4 border-2 border-brand-500/30 dark:border-brand-500/40 bg-brand-50/20 dark:bg-brand-950/20 shadow-md">
            
            <div className="space-y-1">
              <span className="text-[11px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                Step 2: Enter 12-Digit UTR / Reference No.
              </span>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                After paying in your UPI app, check the transaction details for the <strong>12-digit UTR</strong> or <strong>UPI Ref No.</strong> and paste it below:
              </p>
            </div>

            {submissionError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500 dark:text-rose-400 font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{submissionError}</span>
              </div>
            )}

            <form onSubmit={handleSubmitUtr} className="space-y-3">
              <input
                type="text"
                maxLength={24}
                required
                value={utrNumber}
                onChange={(e) => setUtrNumber(e.target.value.trim().toUpperCase())}
                placeholder="e.g. 423801928374 or UPI Ref No."
                className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono font-bold text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />

              <button
                type="submit"
                disabled={isSubmittingUtr}
                className="w-full py-3.5 px-6 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-sm shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-2 active:scale-98 transition-all disabled:opacity-50 cursor-pointer"
              >
                <Lock className="w-4 h-4" />
                <span>{isSubmittingUtr ? 'Submitting UTR...' : 'Submit UTR & Request Activation'}</span>
              </button>
            </form>

            <p className="text-[10px] text-center text-slate-400">
              ⚡ Anti-Cheat: Every UTR is uniquely logged. Duplicate UTR submissions are automatically flagged.
            </p>
          </Card>

        </div>

        {/* ── RIGHT COLUMN: ORDER SUMMARY & PROMOS (2 COLS) ── */}
        <div className="md:col-span-2 space-y-4">
          
          {/* Working Coupon Box */}
          <Card className="p-5 space-y-3 border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Tag className="h-3.5 w-3.5 text-brand-500" />
              Have a Promo Coupon?
            </h3>

            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Enter Coupon (e.g. EXAM50)"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 text-xs font-mono font-bold text-slate-900 dark:text-white uppercase placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
              <button
                type="button"
                onClick={handleApplyCoupon}
                className="py-2.5 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-black transition-all cursor-pointer"
              >
                Apply
              </button>
            </div>

            {appliedCoupon && (
              <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center justify-between">
                <span>🎉 '{appliedCoupon.code}' applied!</span>
                <button type="button" onClick={() => setAppliedCoupon(null)} className="underline text-[10px] cursor-pointer">Remove</button>
              </div>
            )}

            {couponError && (
              <p className="text-xs text-rose-500 font-semibold">{couponError}</p>
            )}
          </Card>

          {/* Price Breakdown */}
          <Card className="p-6 space-y-4 border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 sticky top-20">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
              Payment Breakdown
            </h3>

            <div className="space-y-2.5 text-xs text-slate-600 dark:text-slate-400 font-mono">
              <div className="flex justify-between">
                <span>Pass MRP</span>
                <span className="line-through text-slate-400">₹{plan.originalPrice || 499}</span>
              </div>

              <div className="flex justify-between font-bold text-slate-900 dark:text-white">
                <span>Offer Price</span>
                <span>₹{basePrice}</span>
              </div>

              {discount > 0 && (
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-bold">
                  <span>Discount ({appliedCoupon?.code})</span>
                  <span>-₹{discount}</span>
                </div>
              )}

              <div className="flex justify-between text-slate-500">
                <span>GST (18%)</span>
                <span>₹{gst}</span>
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-between text-sm font-black text-slate-900 dark:text-white font-sans">
                <span>Total Amount</span>
                <span className="text-xl text-emerald-600 font-mono font-black">₹{finalPayable}</span>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60 text-[11px] text-slate-600 dark:text-slate-400 space-y-1.5">
              <div className="font-bold text-slate-900 dark:text-slate-200 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> 100% Genuine Candidate Protection
              </div>
              <p>Your subscription is secured by SuperAdmin verified approval desk. Once approved, you enjoy uninterrupted CBT practice.</p>
            </div>
          </Card>
        </div>

      </div>

    </div>
  );
};
