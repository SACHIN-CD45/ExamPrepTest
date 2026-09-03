import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Zap, 
  CheckCircle2, 
  Crown, 
  ShieldCheck, 
  Sparkles, 
  Tag, 
  ArrowRight, 
  Clock, 
  Flame, 
  Check, 
  IndianRupee, 
  HelpCircle,
  Lock,
  ChevronDown,
  Trophy
} from 'lucide-react';
import { useStore } from '../../../store/useStore';
import { Card, Badge, Button, Modal } from '../../../components/ui';
import { studentApi } from '../../../lib/api';
import { formatNumber, triggerHaptic } from '../../../lib/utils';

export const SubscriptionScreen: React.FC = () => {
  const navigate = useNavigate();
  const { user, setUser, isAuthenticated, openAuthModal } = useStore();
  const queryClient = useQueryClient();

  const [selectedPlan, setSelectedPlan] = useState<any | null>(null);
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<any | null>(null);
  const [couponError, setCouponError] = useState('');
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState(false);
  const [activeFaq, setActiveFaq] = useState<number | null>(null);

  // Fetch real plans from MongoDB
  const { data: plans = [], isLoading } = useQuery({
    queryKey: ['student-subscription-plans'],
    queryFn: () => studentApi.getPlans(),
    staleTime: 1000 * 60 * 5,
  });

  const validateCouponMutation = useMutation({
    mutationFn: ({ code, amount }: { code: string; amount: number }) => 
      studentApi.validateCoupon(code, amount),
    onSuccess: (data: any) => {
      triggerHaptic('success');
      setAppliedCoupon(data.coupon);
      setCouponError('');
    },
    onError: (err: any) => {
      triggerHaptic('heavy');
      setAppliedCoupon(null);
      setCouponError(err?.response?.data?.error || 'Invalid promo coupon');
    },
  });

  const subscribeMutation = useMutation({
    mutationFn: (payload: any) => studentApi.subscribePlan(payload),
    onSuccess: (data: any) => {
      triggerHaptic('success');
      setUser({
        ...user,
        ...data.user
      });
      setIsCheckoutOpen(false);
      setIsSuccessModalOpen(true);
    },
    onError: (err: any) => {
      alert(err?.response?.data?.error || 'Payment processing failed');
    },
  });

  const handleSelectPlan = (plan: any) => {
    triggerHaptic('heavy');
    const pId = plan._id || plan.id || plan.slug || 'pro_yearly';
    if (!isAuthenticated) {
      openAuthModal(() => {
        navigate(`/user/checkout/${pId}`);
      });
      return;
    }
    navigate(`/user/checkout/${pId}`);
  };

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim() || !selectedPlan) return;
    validateCouponMutation.mutate({ code: couponCode, amount: selectedPlan.price });
  };

  const calculateFinalPrice = () => {
    if (!selectedPlan) return 0;
    if (appliedCoupon) {
      return appliedCoupon.finalPayableAmount;
    }
    return selectedPlan.price;
  };

  const handlePayNow = () => {
    if (!selectedPlan) return;
    triggerHaptic('heavy');
    subscribeMutation.mutate({
      planId: selectedPlan._id || selectedPlan.id,
      userId: user.id,
      email: user.email,
      paymentId: `PAY_UPI_${Date.now()}`,
      couponCode: appliedCoupon?.code || '',
      finalAmount: calculateFinalPrice()
    });
  };

  const faqs = [
    {
      q: 'Kya subscription lene ke baad sare mock tests unlock ho jayenge?',
      a: 'Ji haan! Pass lene ke baad State PSC, SSC, Banking, Railway, aur Sunday Mega Mocks ke 500+ tests unmetered unlock ho jate hain.'
    },
    {
      q: 'Kya bilingual language switch dono English & Hindi me available hai?',
      a: 'Bikul! Har question aur explanation ko aap exam dete waqt 1-click me English ya हिन्दी me switch kar sakte hain.'
    },
    {
      q: 'Payment kaise ho sakta hai?',
      a: 'Aap UPI (Google Pay, PhonePe, Paytm), Debit/Credit Cards, ya NetBanking ke zariye 1-click me secure payment kar sakte hain.'
    },
    {
      q: 'Mistake Vault aur AI Performance Coach kaise kaam karega?',
      a: 'Aapke galat answers automatically aapke Mistake Vault me save ho jate hain jahan se aap unka 1-click custom re-attempt drill generate kar sakte hain.'
    }
  ];

  return (
    <div className="w-full max-w-[1600px] mx-auto space-y-8 animate-fade-in pb-16">
      
      {/* ── HERO BANNER ── */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white p-6 sm:p-10 shadow-2xl border border-indigo-500/20">
        <div className="relative z-10 max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-500/20 border border-brand-400/30 text-brand-300 text-xs font-black tracking-wider uppercase">
            <Sparkles className="h-3.5 w-3.5 text-amber-400" />
            India's Most Affordable Exam Pass
          </div>

          <h1 className="text-2xl sm:text-4xl font-black tracking-tight leading-tight">
            Unlock 500+ Official CBT Mocks Starting at Just <span className="text-amber-400">₹49</span>
          </h1>

          <p className="text-xs sm:text-sm text-indigo-200 leading-relaxed">
            All-India live rankings, bilingual dual-test engine, mistake notebook, and AI performance coaching designed for serious aspirants.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2 text-xs font-bold text-slate-300">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" /> 100% Official Blueprint
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" /> English + हिन्दी Switcher
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" /> AI Weakness Radar
            </span>
          </div>
        </div>

        {/* Decorative Golden Crown Glow */}
        <div className="absolute -right-6 -bottom-6 w-64 h-64 bg-brand-500/10 rounded-full blur-3xl pointer-events-none" />
        <Crown className="absolute right-8 top-1/2 -translate-y-1/2 h-44 w-44 text-white/5 pointer-events-none hidden sm:block" />
      </div>

      {/* ── PRICING PASSES CARDS GRID ── */}
      {isLoading ? (
        <div className="p-16 text-center text-xs text-slate-400">Loading live subscription passes...</div>
      ) : plans.length === 0 ? (
        <div className="text-center py-12 text-slate-400">No active passes available currently.</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {plans.map((p: any) => {
            const discountPct = p.originalPrice > p.price
              ? Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100)
              : 0;

            return (
              <Card
                key={p._id || p.id}
                className={`p-6 sm:p-7 flex flex-col justify-between border relative transition-all rounded-3xl ${
                  p.isPopular
                    ? 'border-brand-500 ring-4 ring-brand-500/20 shadow-xl bg-gradient-to-b from-brand-50/20 to-white dark:from-brand-950/20 dark:to-slate-900'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                {/* Header Tag */}
                <div className="flex items-center justify-between gap-2 mb-4">
                  {p.badge ? (
                    <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20">
                      {p.badge}
                    </span>
                  ) : <div />}
                  {p.isPopular && (
                    <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-500 text-slate-950 shadow-xs">
                      🔥 Most Popular
                    </span>
                  )}
                </div>

                {/* Plan Info */}
                <div>
                  <h3 className="text-xl font-black text-slate-900 dark:text-white">
                    {p.name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 min-h-[32px]">
                    {p.description}
                  </p>

                  <div className="mt-5 p-4 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200/80 dark:border-slate-800">
                    <div className="flex items-baseline gap-2">
                      <span className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white">
                        ₹{p.price}
                      </span>
                      {p.originalPrice > p.price && (
                        <span className="text-sm font-semibold text-slate-400 line-through">
                          ₹{p.originalPrice}
                        </span>
                      )}
                      {discountPct > 0 && (
                        <span className="text-xs font-black text-emerald-600 dark:text-emerald-400 ml-auto">
                          {discountPct}% OFF
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1 font-bold">
                      <Clock className="h-3.5 w-3.5 text-brand-500" />
                      Validity: {p.durationLabel || `${p.durationDays} Days`}
                    </p>

                    {/* Mock Tests & OMR Quotas */}
                    <div className="mt-3 pt-3 border-t border-slate-200/60 dark:border-slate-800 grid grid-cols-2 gap-2 text-[11px] font-bold">
                      <div className="p-2 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200/50 dark:border-indigo-900/50">
                        <span className="block text-[9px] uppercase font-black tracking-wider text-indigo-500">Mocks Included</span>
                        {p.mockTestsLimit === -1 || p.mockTestsLimit === undefined ? '🔥 Unlimited' : `🎯 ${p.mockTestsLimit} Tests`}
                      </div>
                      <div className="p-2 rounded-xl bg-purple-50/70 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-200/50 dark:border-purple-900/50">
                        <span className="block text-[9px] uppercase font-black tracking-wider text-purple-500">OMR Kits</span>
                        {p.omrDownloadsLimit === -1 || p.omrDownloadsLimit === undefined ? '🔥 Unlimited' : `📄 ${p.omrDownloadsLimit} OMRs`}
                      </div>
                    </div>
                  </div>

                  {/* Features */}
                  <div className="mt-5 space-y-2.5">
                    <p className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Features Included:</p>
                    <ul className="space-y-2">
                      {p.features && p.features.map((feat: string, idx: number) => (
                        <li key={idx} className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300">
                          <Check className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                          <span className="font-medium leading-snug">{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Select Pass CTA Button */}
                <div className="pt-6 mt-6 border-t border-slate-100 dark:border-slate-800">
                  <Button
                    variant={p.isPopular ? 'primary' : 'secondary'}
                    size="lg"
                    className="w-full font-black text-xs sm:text-sm shadow-md"
                    onClick={() => handleSelectPlan(p)}
                  >
                    Get {p.name} (₹{p.price})
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* ── FAQ SECTION ── */}
      <div className="space-y-4 pt-6 border-t border-slate-200 dark:border-slate-800">
        <div className="text-center space-y-1">
          <h2 className="text-xl font-black text-slate-900 dark:text-white">
            Frequently Asked Questions
          </h2>
          <p className="text-xs text-slate-500">
            Instant clarity on pass access, validity, and features
          </p>
        </div>

        <div className="space-y-3 max-w-3xl mx-auto">
          {faqs.map((faq, idx) => {
            const isOpen = activeFaq === idx;
            return (
              <Card
                key={idx}
                className="p-4 border-slate-200 dark:border-slate-800 cursor-pointer select-none"
                onClick={() => setActiveFaq(isOpen ? null : idx)}
              >
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <HelpCircle className="h-4 w-4 text-brand-500 shrink-0" />
                    {faq.q}
                  </h3>
                  <ChevronDown className={`h-4 w-4 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </div>
                {isOpen && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-2.5 pl-6 leading-relaxed">
                    {faq.a}
                  </p>
                )}
              </Card>
            );
          })}
        </div>
      </div>

      {/* ── CHECKOUT MODAL ── */}
      {selectedPlan && (
        <Modal
          isOpen={isCheckoutOpen}
          onClose={() => setIsCheckoutOpen(false)}
          title={`Activate ${selectedPlan.name}`}
          description="Complete your instant 1-click test pass checkout"
        >
          <div className="space-y-4">
            
            {/* Selected Plan Summary */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{selectedPlan.name}</span>
                <span className="text-sm font-black text-slate-900 dark:text-white">₹{selectedPlan.price}</span>
              </div>
              <div className="flex justify-between items-center text-xs text-slate-500">
                <span>Duration</span>
                <span>{selectedPlan.durationLabel || `${selectedPlan.durationDays} Days`}</span>
              </div>
              {appliedCoupon && (
                <div className="flex justify-between items-center text-xs text-emerald-600 dark:text-emerald-400 font-bold pt-2 border-t border-slate-200 dark:border-slate-700">
                  <span>Coupon Discount ({appliedCoupon.code})</span>
                  <span>-₹{appliedCoupon.discountAmount}</span>
                </div>
              )}
              <div className="flex justify-between items-center pt-2 border-t border-slate-200 dark:border-slate-700 text-sm font-black text-brand-600 dark:text-brand-400">
                <span>Total Payable:</span>
                <span>₹{calculateFinalPrice()}</span>
              </div>
            </div>

            {/* Coupon Box */}
            <form onSubmit={handleApplyCoupon} className="space-y-2">
              <label className="text-[11px] font-bold uppercase text-slate-500">Have a Promo Code?</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. FIRSTPASS or DIWALI50"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  className="flex-1 px-3 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 rounded-xl text-xs uppercase font-mono font-bold text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                />
                <Button
                  type="submit"
                  variant="outline"
                  size="sm"
                  isLoading={validateCouponMutation.isPending}
                >
                  Apply
                </Button>
              </div>
              {appliedCoupon && (
                <p className="text-xs text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Coupon '{appliedCoupon.code}' applied! Saved ₹{appliedCoupon.discountAmount}.
                </p>
              )}
              {couponError && (
                <p className="text-xs text-rose-600 font-bold">{couponError}</p>
              )}
            </form>

            {/* Simulated Payment Methods */}
            <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <label className="text-[11px] font-bold uppercase text-slate-500">Payment Mode:</label>
              <div className="grid grid-cols-3 gap-2">
                <div className="p-2.5 rounded-xl border border-brand-500 bg-brand-50/50 dark:bg-brand-950/30 text-center text-xs font-bold text-brand-700 dark:text-brand-300">
                  ⚡ Instant UPI
                </div>
                <div className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-center text-xs font-bold text-slate-600 dark:text-slate-400">
                  💳 Card
                </div>
                <div className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-center text-xs font-bold text-slate-600 dark:text-slate-400">
                  🏦 NetBanking
                </div>
              </div>
            </div>

            {/* Pay Button */}
            <div className="pt-3">
              <Button
                variant="primary"
                size="lg"
                className="w-full font-black"
                onClick={handlePayNow}
                isLoading={subscribeMutation.isPending}
              >
                Pay ₹{calculateFinalPrice()} & Unlock All Tests
              </Button>
              <p className="text-[10px] text-center text-slate-400 mt-2 flex items-center justify-center gap-1">
                <Lock className="h-3 w-3" /> 256-Bit SSL Encrypted Instant Payment Simulation
              </p>
            </div>
          </div>
        </Modal>
      )}

      {/* ── SUCCESS MODAL ── */}
      {isSuccessModalOpen && (
        <Modal
          isOpen={isSuccessModalOpen}
          onClose={() => setIsSuccessModalOpen(false)}
          title="🎉 Test Pass Activated Successfully!"
          description="Your account has been upgraded to Verified Pro Aspirant."
        >
          <div className="text-center space-y-4 py-3">
            <div className="h-16 w-16 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center mx-auto text-2xl shadow-inner">
              ✓
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                All 500+ Mocks & Mistake Drills Unlocked!
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                You can now attempt unlimited Sunday Mega Mocks, Sectional Timed tests, and high-yield revision capsules.
              </p>
            </div>

            <Button
              variant="primary"
              size="md"
              className="w-full font-bold"
              onClick={() => {
                setIsSuccessModalOpen(false);
                window.location.href = '/user/tests';
              }}
            >
              Start Practicing Mocks Now
            </Button>
          </div>
        </Modal>
      )}

    </div>
  );
};
