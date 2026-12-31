import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  RefreshCw, 
  CheckCircle2, 
  Clock, 
  HelpCircle, 
  ShieldCheck, 
  Mail, 
  CreditCard, 
  AlertCircle, 
  Building, 
  Scale, 
  ChevronRight,
  Bookmark,
  Zap,
  DollarSign,
  Ban
} from 'lucide-react';
import { PublicHeader } from '../../components/layout/PublicHeader';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { SeoHead } from '../../components/seo/SeoHead';

export const RefundPolicyScreen: React.FC = () => {
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState<string>('nature');

  const sections = [
    { id: 'nature', title: '1. Nature of Digital Services & Instant Activation' },
    { id: 'eligibility', title: '2. 48-Hour Fair Refund Eligibility Criteria' },
    { id: 'nonrefundable', title: '3. Non-Refundable Situations & Exceptions' },
    { id: 'procedure', title: '4. Step-by-Step Refund Application Protocol' },
    { id: 'timelines', title: '5. Bank Disbursal Timelines (3-5 Days SLA)' },
    { id: 'upgrades', title: '6. Plan Upgrades & Prorated Adjustments' },
    { id: 'chargebacks', title: '7. Chargebacks & Payment Disputes' },
    { id: 'helpdesk', title: '8. Dedicated Billing Help Desk' }
  ];

  const scrollToSection = (id: string) => {
    setActiveSection(id);
    const element = document.getElementById(id);
    if (element) {
      const yOffset = -80;
      const y = element.getBoundingClientRect().top + window.pageYOffset + yOffset;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 font-sans flex flex-col selection:bg-brand-500 selection:text-white">
      <SeoHead 
        title="Refund & Cancellation Policy | 48-Hour Fair Guarantee | EXAMLYN.IN"
        description="Comprehensive 48-hour fair refund policy, eligibility criteria, and instant billing support for EXAMLYN.IN test pass subscriptions."
        canonicalUrl="https://www.examlyn.in/refund-policy"
        breadcrumbs={[
          { name: 'Home', url: '/' },
          { name: 'Refund Policy', url: '/refund-policy' }
        ]}
      />
      
      {/* ── 1. LOCKED STICKY TOP HEADER ── */}
      <PublicHeader />

      {/* ── 2. HERO COMPLIANCE HEADER ── */}
      <section className="bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950 text-white pt-12 pb-14 px-4 sm:px-6 md:px-8 border-b border-slate-800">
        <div className="max-w-6xl mx-auto space-y-4 text-center sm:text-left">
          
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 text-xs font-black uppercase tracking-wider shadow-xs">
              <RefreshCw className="h-3.5 w-3.5 text-amber-400" /> Fair Transparency & Refund Guarantee
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-xs font-bold">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" /> Consumer Protection (E-Commerce) Rules, 2020
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight text-white">
            Refund & Cancellation Policy
          </h1>

          <p className="text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed font-medium">
            Examlyn maintains transparent, fair, and candidate-friendly subscription policies for all digital test series, pass plans, and assessment modules.
          </p>

          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 pt-2 text-xs text-slate-400 font-mono">
            <span>• Version: 2.6.0 (Enterprise Legal Edition)</span>
            <span>• Last Updated: August 31, 2026</span>
            <span>• Support SLA: 24-48 Hours</span>
          </div>

        </div>
      </section>

      {/* ── 3. MAIN LEGAL CONTENT WITH STICKY TABLE OF CONTENTS ── */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex-1 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* ── LEFT STICKY TABLE OF CONTENTS (4 COLS) ── */}
          <aside className="hidden lg:block lg:col-span-4 sticky top-24 space-y-4">
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs space-y-3">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                <Bookmark className="h-4 w-4 text-brand-500" />
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-white">
                  Table of Contents
                </h3>
              </div>

              <nav className="space-y-1 text-xs font-semibold">
                {sections.map((sec) => (
                  <button
                    key={sec.id}
                    onClick={() => scrollToSection(sec.id)}
                    className={`w-full text-left py-2 px-3 rounded-xl transition-all flex items-center justify-between cursor-pointer ${
                      activeSection === sec.id
                        ? 'bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300 font-black border border-brand-200 dark:border-brand-800'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-850 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <span className="truncate">{sec.title}</span>
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-60" />
                  </button>
                ))}
              </nav>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 space-y-1">
                <p><strong>Official Helpdesk:</strong> examlyn@sumiotech.in</p>
                <p><strong>Response Time:</strong> Under 24 Hours</p>
              </div>
            </div>
          </aside>

          {/* ── RIGHT LEGAL CLAUSES (8 COLS) ── */}
          <div className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-10 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-10 text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            
            {/* SECTION 1 */}
            <section id="nature" className="space-y-3 scroll-mt-28">
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2 pt-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                <Zap className="h-5 w-5 text-brand-600 shrink-0" /> 
                <span>1. Nature of Digital Educational Services</span>
              </h2>
              <p>
                Examlyn provides digital subscription passes (e.g. <strong>Starter Pass @ ₹49</strong>, <strong>Super Saver Pass @ ₹79</strong>, and <strong>Annual Pass @ ₹99</strong>) that grant immediate, instant, and unencumbered access to proprietary full-length mock tests, shift-wise previous year question papers, AI mistake notebooks, and step-by-step bilingual solutions.
              </p>
              <p>
                Because digital content is unlocked and consumable immediately upon transaction confirmation, cancellation policies are structured to prevent fraudulent consumption while protecting genuine student rights.
              </p>
            </section>

            {/* SECTION 2 */}
            <section id="eligibility" className="space-y-3 scroll-mt-28">
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2 pt-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" /> 
                <span>2. 48-Hour Fair Refund Eligibility Criteria</span>
              </h2>
              <p>
                You are entitled to a full 100% refund within <strong>forty-eight (48) hours</strong> of purchase under the following verified conditions:
              </p>
              <div className="space-y-2 pt-1">
                <div className="p-3.5 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-500/20 text-emerald-900 dark:text-emerald-300 text-xs space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" /> A. Duplicate / Double Debiting
                  </div>
                  <p>If your bank account or UPI was charged multiple times for a single subscription transaction due to a payment gateway timeout.</p>
                </div>

                <div className="p-3.5 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-500/20 text-emerald-900 dark:text-emerald-300 text-xs space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" /> B. Server-Side Activation Failure
                  </div>
                  <p>If payment was successfully deducted but test series access failed to unlock within 24 hours after reporting to support.</p>
                </div>

                <div className="p-3.5 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-500/20 text-emerald-900 dark:text-emerald-300 text-xs space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" /> C. Zero Consumption Guarantee
                  </div>
                  <p>If the user has attempted <strong>zero (0) full mock tests</strong> and raised a refund request within 48 hours of pass purchase.</p>
                </div>
              </div>
            </section>

            {/* SECTION 3 */}
            <section id="nonrefundable" className="space-y-3 scroll-mt-28">
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2 pt-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                <Ban className="h-5 w-5 text-rose-600 shrink-0" /> 
                <span>3. Non-Refundable Scenarios & Exceptions</span>
              </h2>
              <p>Refunds will NOT be granted under the following circumstances:</p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>If the candidate has attempted one or more full-length mock tests or downloaded printable OMR question papers.</li>
                <li>If more than 48 hours have elapsed since transaction timestamp.</li>
                <li>If the candidate changes their mind regarding exam preparation or career choice.</li>
                <li>If an official government recruitment body postpones, reschedules, or alters the examination syllabus (as Examlyn provides continuous practice regardless of board dates).</li>
                <li>If the account has been banned or suspended for cheating, proctoring violations, or illegal account sharing.</li>
              </ul>
            </section>

            {/* SECTION 4 */}
            <section id="procedure" className="space-y-3 scroll-mt-28">
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2 pt-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                <Mail className="h-5 w-5 text-brand-700 shrink-0" /> 
                <span>4. Step-by-Step Refund Application Protocol</span>
              </h2>
              <p>To request a refund, follow these simple steps:</p>
              <ol className="list-decimal pl-5 space-y-1.5">
                <li>Send an email to <strong>examlyn@sumiotech.in</strong> from your registered account email.</li>
                <li>Use Subject Line: <code className="bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded font-mono text-xs">Refund Request - [Order / Transaction ID]</code>.</li>
                <li>Include: Registered Mobile Number, Payment Date, and screenshot of bank debit message or payment receipt.</li>
              </ol>
            </section>

            {/* SECTION 5 */}
            <section id="timelines" className="space-y-3 scroll-mt-28">
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2 pt-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                <Clock className="h-5 w-5 text-teal-600 shrink-0" /> 
                <span>5. Bank Disbursal Timelines (3-5 Days SLA)</span>
              </h2>
              <p>
                Once approved by our billing desk, refunds are credited back to the <strong>original payment source</strong> (Bank Account / UPI / Debit Card) via the payment gateway:
              </p>
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 flex items-center gap-3">
                <CreditCard className="h-6 w-6 text-emerald-500 shrink-0" />
                <div className="text-xs">
                  <strong>Standard Bank Credit Timeline:</strong> 3 to 5 business working days (depending on your issuing bank's clearing cycle).
                </div>
              </div>
            </section>

            {/* SECTION 6 */}
            <section id="upgrades" className="space-y-3 scroll-mt-28">
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2 pt-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                <DollarSign className="h-5 w-5 text-amber-600 shrink-0" /> 
                <span>6. Plan Upgrades & Prorated Adjustments</span>
              </h2>
              <p>
                Candidates holding a 30-Day Starter Pass (₹49) can upgrade to the Super Saver (₹79) or Annual All-Access Pass (₹99) at any time. The amount already paid will be adjusted as a credit towards the higher pass plan.
              </p>
            </section>

            {/* SECTION 7 */}
            <section id="chargebacks" className="space-y-3 scroll-mt-28">
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2 pt-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                <AlertCircle className="h-5 w-5 text-rose-600 shrink-0" /> 
                <span>7. Chargebacks & Payment Disputes</span>
              </h2>
              <p>
                We strongly encourage candidates to reach out directly to <strong>examlyn@sumiotech.in</strong> prior to initiating a bank chargeback. Unwarranted chargebacks on consumed test papers will lead to permanent account debarment across all Examlyn educational applications.
              </p>
            </section>

            {/* SECTION 8 */}
            <section id="helpdesk" className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800 scroll-mt-28">
              <div className="flex items-center gap-2">
                <Building className="h-5 w-5 text-brand-600 shrink-0" />
                <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                  8. Dedicated Billing Help Desk & Resolution
                </h2>
              </div>
              
              <div className="p-5 rounded-3xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 space-y-3 shadow-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-slate-400 block font-bold">Billing & Invoicing Desk:</span>
                    <a href="mailto:examlyn@sumiotech.in" className="font-bold text-brand-600 dark:text-brand-400 text-sm hover:underline">
                      examlyn@sumiotech.in
                    </a>
                    <span className="text-[11px] text-slate-500 block">Direct refund escalations</span>
                  </div>

                  <div>
                    <span className="text-slate-400 block font-bold">Statutory Entity:</span>
                    <span className="font-bold text-slate-900 dark:text-white">EXAMLYN.IN</span>
                    <span className="text-[11px] text-slate-500 block">India's Premier Online Assessment Platform</span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-400 flex items-center gap-2">
                  <Clock className="h-4 w-4 text-amber-500 shrink-0" />
                  <span>
                    <strong>Support Hours:</strong> Monday to Saturday (9:30 AM - 6:30 PM IST) • Average Resolution: Under 24 Hours.
                  </span>
                </div>
              </div>
            </section>

          </div>

        </div>
      </main>

      {/* ── 4. COMPLETE DARK ENTERPRISE FOOTER ── */}
      <PublicFooter />

    </div>
  );
};
