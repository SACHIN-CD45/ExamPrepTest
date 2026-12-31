import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  CheckCircle2,
  Tag,
  Clock,
  Check,
  Copy,
  HelpCircle,
  ChevronDown,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';
import { useStore } from '../../../store/useStore';
import { Card, Button } from '../../../components/ui';
import { studentApi } from '../../../lib/api';
import { triggerHaptic } from '../../../lib/utils';

export const SubscriptionScreen: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { isAuthenticated, openAuthModal } = useStore();

  const initialCoupon = (searchParams.get('coupon') || '').trim().toUpperCase();
  const [selectedCoupon, setSelectedCoupon] = useState(initialCoupon);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [activeFaq, setActiveFaq] = useState<number | null>(null);

  const { data: plans = [], isLoading } = useQuery({
    queryKey: ['student-subscription-plans'],
    queryFn: () => studentApi.getPlans(),
    staleTime: 1000 * 60 * 2,
  });

  const { data: activeOffers = [] } = useQuery({
    queryKey: ['student-active-offers'],
    queryFn: () => studentApi.getActiveCoupons(),
    staleTime: 1000 * 60 * 2,
  });

  const handleCopyCode = (code: string) => {
    triggerHaptic('light');
    navigator.clipboard?.writeText(code);
    setSelectedCoupon(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleSelectPlan = (plan: any) => {
    triggerHaptic('medium');
    const pId = plan._id || plan.id || plan.slug;
    const targetUrl = selectedCoupon
      ? `/user/checkout/${pId}?coupon=${encodeURIComponent(selectedCoupon)}`
      : `/user/checkout/${pId}`;
    if (!isAuthenticated) {
      openAuthModal(() => navigate(targetUrl));
      return;
    }
    navigate(targetUrl);
  };

  const faqs = [
    {
      q: 'Will all mock tests unlock right after activating the pass?',
      a: 'Yes. Once your payment is verified via SumioPay webhook or Admin approval, all full-length CBT mocks, previous year papers, and solutions unlock automatically.',
    },
    {
      q: 'Are both English and Hindi available in every test?',
      a: 'Yes. You can switch question language live between English, Hindi, and regional languages during any mock test or solution review.',
    },
    {
      q: 'How do offer codes work?',
      a: 'Select or copy any active offer code shown above. It is automatically validated on the server during checkout and the discount is deducted before payment.',
    },
    {
      q: 'Can coaching teachers also use OMR kits with a pass?',
      a: 'Yes. Check the OMR Kits quota displayed on each pass card — unlimited passes let teachers print A4 papers and QR answer keys freely.',
    },
  ];

  return (
    <div className="w-full max-w-6xl mx-auto space-y-8 animate-fade-in pb-16">
      {/* Minimal Header */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-4">
        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold">
          Examlyn Pass
        </div>

        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight max-w-2xl">
          One pass for all mock tests, PYQs, and printable OMR sheets
        </h1>

        <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">
          Simple pricing managed directly from Examlyn. Choose a plan below and apply any active offer code at checkout.
        </p>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1 text-xs font-medium text-slate-700 dark:text-slate-300">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-brand-700 dark:text-brand-400" /> Instant activation on verify
          </span>
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-brand-700 dark:text-brand-400" /> Bilingual Hindi &amp; English
          </span>
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-brand-700 dark:text-brand-400" /> Server-verified secure checkout
          </span>
        </div>
      </div>

      {/* Live Offers Strip (Controlled by SuperAdmin Coupons) */}
      {activeOffers.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Tag className="w-4 h-4 text-brand-700 dark:text-brand-400" />
              Active Offers
            </h2>
            {selectedCoupon && (
              <span className="text-xs font-medium text-brand-700 dark:text-brand-400">
                Selected for checkout: <strong className="font-mono">{selectedCoupon}</strong>
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {activeOffers.map((offer: any) => {
              const isSelected = selectedCoupon === offer.code;
              const discountText =
                offer.discountType === 'percentage'
                  ? `${offer.discountValue}% OFF`
                  : `Flat ₹${offer.discountValue} OFF`;

              return (
                <div
                  key={offer.code}
                  className={`p-4 rounded-xl bg-white dark:bg-slate-900 border flex items-center justify-between gap-3 transition-colors ${
                    isSelected
                      ? 'border-brand-700 dark:border-teal-500 ring-1 ring-brand-700/20'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700">
                        {offer.code}
                      </span>
                      <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                        {discountText}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">
                      {offer.description || 'Applicable on Examlyn Pass'}
                      {offer.minOrderAmount > 0 ? ` · Min ₹${offer.minOrderAmount}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyCode(offer.code)}
                    className="shrink-0 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-brand-700 inline-flex items-center gap-1 cursor-pointer min-h-[36px]"
                  >
                    {copiedCode === offer.code ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Applied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Use</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Plans Grid */}
      {isLoading ? (
        <div className="p-16 text-center text-sm text-slate-500">Loading active passes...</div>
      ) : plans.length === 0 ? (
        <div className="text-center py-12 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-500">
          No passes are published right now. Please check back shortly.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {plans.map((p: any) => {
            const discountPct =
              p.originalPrice > p.price
                ? Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100)
                : 0;

            return (
              <Card
                key={p._id || p.id}
                className={`p-6 flex flex-col justify-between rounded-2xl border bg-white dark:bg-slate-900 transition-colors ${
                  p.isPopular
                    ? 'border-brand-700 dark:border-teal-500 ring-1 ring-brand-700/15 shadow-sm'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4 min-h-[24px]">
                    {p.badge ? (
                      <span className="px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        {p.badge}
                      </span>
                    ) : <span />}
                    {p.isPopular && (
                      <span className="px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-brand-700 text-white">
                        Recommended
                      </span>
                    )}
                  </div>

                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">{p.name}</h3>
                  {p.description && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                      {p.description}
                    </p>
                  )}

                  <div className="mt-5 pb-5 border-b border-slate-100 dark:border-slate-800 space-y-2">
                    <div className="flex items-baseline gap-2">
                      <span className="text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                        ₹{p.price}
                      </span>
                      {p.originalPrice > p.price && (
                        <span className="text-sm text-slate-400 line-through tabular-nums">
                          ₹{p.originalPrice}
                        </span>
                      )}
                      {discountPct > 0 && (
                        <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 ml-auto">
                          Save {discountPct}%
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 font-medium">
                      <Clock className="h-3.5 w-3.5" />
                      {p.durationLabel || `${p.durationDays} Days Validity`}
                    </p>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                    <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700">
                      <span className="block text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                        Mock Tests
                      </span>
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {p.mockTestsLimit === -1 || p.mockTestsLimit === undefined
                          ? 'Unlimited'
                          : `${p.mockTestsLimit} Tests`}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700">
                      <span className="block text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                        OMR Kits
                      </span>
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {p.omrDownloadsLimit === -1 || p.omrDownloadsLimit === undefined
                          ? 'Unlimited'
                          : `${p.omrDownloadsLimit} Kits`}
                      </span>
                    </div>
                  </div>

                  <ul className="mt-5 space-y-2.5">
                    {(p.features || []).map((feat: string, idx: number) => (
                      <li key={idx} className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300">
                        <Check className="h-4 w-4 text-brand-700 dark:text-brand-400 shrink-0 mt-0.5" />
                        <span className="leading-snug">{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-6 mt-6">
                  <Button
                    variant={p.isPopular ? 'primary' : 'outline'}
                    size="lg"
                    className="w-full font-semibold text-sm rounded-xl"
                    rightIcon={<ArrowRight className="w-4 h-4" />}
                    onClick={() => handleSelectPlan(p)}
                  >
                    {selectedCoupon ? `Continue with ${selectedCoupon}` : `Get ${p.name}`}
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* FAQ */}
      <div className="space-y-4 pt-6 border-t border-slate-200 dark:border-slate-800">
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Frequently asked questions</h2>
          <p className="text-xs text-slate-500">Clear details on activation, offers, and validity</p>
        </div>

        <div className="space-y-2.5 max-w-3xl">
          {faqs.map((faq, idx) => {
            const isOpen = activeFaq === idx;
            return (
              <div
                key={idx}
                className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 cursor-pointer"
                onClick={() => setActiveFaq(isOpen ? null : idx)}
              >
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                    <HelpCircle className="h-4 w-4 text-slate-400 shrink-0" />
                    {faq.q}
                  </h3>
                  <ChevronDown className={`h-4 w-4 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </div>
                {isOpen && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-2.5 pl-6 leading-relaxed">
                    {faq.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
