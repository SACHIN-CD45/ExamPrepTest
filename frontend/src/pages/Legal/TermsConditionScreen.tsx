import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  Scale, 
  ShieldCheck, 
  FileText, 
  CheckCircle2, 
  AlertCircle, 
  AlertTriangle, 
  Building, 
  Mail, 
  Lock, 
  Clock, 
  ChevronRight,
  Bookmark,
  Zap,
  Users,
  CreditCard,
  Ban,
  HelpCircle,
  Award
} from 'lucide-react';
import { PublicHeader } from '../../components/layout/PublicHeader';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { SeoHead } from '../../components/seo/SeoHead';

export const TermsConditionScreen: React.FC = () => {
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState<string>('agreement');

  const sections = [
    { id: 'agreement', title: '1. User Agreement & Binding Contract' },
    { id: 'account', title: '2. Account Registration & Security' },
    { id: 'disclaimer', title: '3. Government Non-Affiliation' },
    { id: 'services', title: '4. CBT Simulation & OMR Services' },
    { id: 'proctoring', title: '5. Anti-Cheating & Fair Testing' },
    { id: 'ip', title: '6. Intellectual Property & Copyright' },
    { id: 'fees', title: '7. Pass Subscriptions & Payments' },
    { id: 'cancellation', title: '8. Termination & Debarment' },
    { id: 'conduct', title: '9. Prohibited Conduct & Misuse' },
    { id: 'liability', title: '10. Limitation of Liability' },
    { id: 'jurisdiction', title: '11. Governing Law & Arbitration' },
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
        title="Terms & Conditions of Service | Master Candidate Agreement | EXAMLYN.IN"
        description="Statutory terms of service, fair usage agreement, and candidate testing rules governing the EXAMLYN.IN CBT examination engine."
        canonicalUrl="https://www.examlyn.in/terms-and-conditions"
        breadcrumbs={[
          { name: 'Home', url: '/' },
          { name: 'Terms & Conditions', url: '/terms-and-conditions' }
        ]}
      />
      
      {/* ── 1. LOCKED STICKY TOP HEADER ── */}
      <PublicHeader />

      {/* ── 2. HERO COMPLIANCE HEADER ── */}
      <section className="bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950 text-white pt-12 pb-14 px-4 sm:px-6 md:px-8 border-b border-slate-800">
        <div className="max-w-6xl mx-auto space-y-4 text-center sm:text-left">
          
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/15 text-blue-300 border border-blue-500/30 text-xs font-black uppercase tracking-wider shadow-xs">
              <Scale className="h-3.5 w-3.5 text-blue-400" /> Master Candidate User Agreement
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-xs font-bold">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" /> Indian Contract Act, 1872 Compliant
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight text-white">
            Terms & Conditions of Service
          </h1>

          <p className="text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed font-medium">
            Please read these terms carefully before accessing the Examlyn CBT examination simulation engine, purchasing test passes, or utilizing our educational assessment tools.
          </p>

          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 pt-2 text-xs text-slate-400 font-mono">
            <span>• Version: 2.6.0 (Enterprise Legal Edition)</span>
            <span>• Last Updated: August 31, 2026</span>
            <span>• Governing Law: Republic of India</span>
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
                <p><strong>Official Contact:</strong> examlyn@sumiotech.in</p>
                <p><strong>Response Time:</strong> Under 24 Hours</p>
              </div>
            </div>
          </aside>

          {/* ── RIGHT LEGAL CLAUSES (8 COLS) ── */}
          <div className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-10 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-10 text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            
            {/* SECTION 1 */}
            <section id="agreement" className="space-y-3 scroll-mt-28">
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2 pt-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                <FileText className="h-5 w-5 text-brand-600 shrink-0" /> 
                <span>1. User Agreement & Binding Contract</span>
              </h2>
              <p>
                These Terms and Conditions constitute a legally binding electronic agreement between you (<strong>"Candidate"</strong>, <strong>"User"</strong>, or <strong>"Student"</strong>) and <strong>EXAMLYN.IN</strong> (operating as <strong>"Examlyn"</strong>).
              </p>
              <p>
                By creating an account, attempting free or paid mock tests, accessing revision notes, or purchasing an Examlyn Pass subscription, you acknowledge that you have read, understood, and agree to be bound by these terms. If you do not agree with any provision herein, you must immediately terminate your use of our services.
              </p>
            </section>

            {/* SECTION 2 */}
            <section id="eligibility" className="space-y-3 scroll-mt-28">
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2 pt-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                <Users className="h-5 w-5 text-brand-700 shrink-0" /> 
                <span>2. Candidate Eligibility & Account Security</span>
              </h2>
              <p>
                To maintain authentic All-India ranking percentiles:
              </p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li><strong>One-Account Policy:</strong> Each registered account is strictly for individual personal use. Account credential sharing, simultaneous multi-device logins, or commercial reselling of test credentials is strictly prohibited.</li>
                <li><strong>Dynamic Watermarking:</strong> For exam security, your candidate roll number and registered identifiers are dynamically watermarked across all CBT test screens, solution keys, and generated PDF scorecards.</li>
                <li><strong>Accurate Credentials:</strong> You agree to provide genuine contact details for OTP verification and score validation.</li>
              </ul>
            </section>

            {/* SECTION 3 */}
            <section id="disclaimer" className="space-y-3 scroll-mt-28">
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2 pt-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0" /> 
                <span>3. Exam Simulation & Official Non-Affiliation Disclaimer</span>
              </h2>
              <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 text-amber-950 dark:text-amber-200 space-y-2">
                <div className="font-bold flex items-center gap-1.5">
                  <AlertCircle className="h-4 w-4 text-amber-600" /> Statutory Educational Disclaimer:
                </div>
                <p className="text-xs leading-relaxed">
                  Examlyn is an independent private educational technology and CBT assessment preparation platform. <strong>Examlyn is NOT affiliated with, authorized by, or associated with any government body, ministry, or recruitment commission</strong> (including but not limited to UPSC, SSC, RRB, IBPS, NTA, CSBC, UPPRPB, or State Public Service Commissions).
                </p>
                <p className="text-xs leading-relaxed">
                  All test blueprints, simulated percentile rankings, safe score estimates, and question papers are educational practice simulations authored by our independent faculty and do not represent official government exam papers.
                </p>
              </div>
            </section>

            {/* SECTION 4 */}
            <section id="pricing" className="space-y-3 scroll-mt-28">
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2 pt-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                <CreditCard className="h-5 w-5 text-emerald-600 shrink-0" /> 
                <span>4. Pass Subscriptions, Pricing & INR Transactions</span>
              </h2>
              <p>
                Examlyn offers candidate-friendly digital test pass subscriptions:
              </p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li><strong>Starter 30-Day Pass (₹49):</strong> Full access to all 260+ mock test series and AI Weakness Radar for 30 calendar days.</li>
                <li><strong>Super Saver 6-Month Pass (₹79):</strong> Extended access including shift PYQs and live mega mock arenas for 180 days.</li>
                <li><strong>Pro Annual All-Access Pass (₹99):</strong> Unlimited 365-day access to all central and state examination test suites.</li>
              </ul>
              <p>
                All prices are denominated in Indian Rupees (INR) and inclusive of applicable Goods and Services Tax (GST). Pass access activates instantly upon successful payment authorization.
              </p>
            </section>

            {/* SECTION 5 */}
            <section id="conduct" className="space-y-3 scroll-mt-28">
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2 pt-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                <Lock className="h-5 w-5 text-rose-600 shrink-0" /> 
                <span>5. CBT Engine Code of Conduct & Anti-Cheating</span>
              </h2>
              <p>
                To protect the sanctity and fairness of our All-India Leaderboard percentiles, users agree NOT to:
              </p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>Deploy automated bots, screen scrapers, browser extensions, or script injectors to extract question banks or manipulate timers.</li>
                <li>Attempt to bypass the server-authoritative submission engine or falsify scores.</li>
                <li>Engage in repeated tab switching or full-screen departure during proctored All-India Mega Mocks.</li>
              </ul>
              <p>
                Violation of proctoring standards will result in immediate disqualification of the test attempt and forfeiture of leaderboard ranking.
              </p>
            </section>

            {/* SECTION 6 */}
            <section id="ip" className="space-y-3 scroll-mt-28">
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2 pt-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                <Award className="h-5 w-5 text-brand-700 shrink-0" /> 
                <span>6. Intellectual Property & Question Bank Copyright</span>
              </h2>
              <p>
                All software code, question explanations, mathematical derivations, bilingual translations, OMR generation algorithms, graphics, and trademarks are the exclusive intellectual property of <strong>EXAMLYN.IN</strong>
              </p>
              <p>
                Users are granted a limited, personal, revocable, and non-transferable license to access content solely for preparation. You may not copy, record, republish, print for commercial sale, or upload our question bank to third-party portals or Telegram channels.
              </p>
            </section>

            {/* SECTION 7 */}
            <section id="community" className="space-y-3 scroll-mt-28">
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2 pt-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                <HelpCircle className="h-5 w-5 text-teal-600 shrink-0" /> 
                <span>7. Doubts Forum & Community Conduct</span>
              </h2>
              <p>
                When submitting support tickets or posting academic doubts, users must maintain civil conduct. Abusive, defamatory, politically inflammatory, or obscene language will lead to immediate permanent ban without refund.
              </p>
            </section>

            {/* SECTION 8 */}
            <section id="uptime" className="space-y-3 scroll-mt-28">
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2 pt-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                <Clock className="h-5 w-5 text-sky-600 shrink-0" /> 
                <span>8. Platform Availability, Service Uptime & Maintenance</span>
              </h2>
              <p>
                While Examlyn strives for 99.9% platform availability on cloud infrastructure, temporary service interruptions may occur due to planned database maintenance or third-party telecom network outages. We are not liable for transient local network failures during test attempts.
              </p>
            </section>

            {/* SECTION 9 */}
            <section id="termination" className="space-y-3 scroll-mt-28">
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2 pt-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                <Ban className="h-5 w-5 text-rose-600 shrink-0" /> 
                <span>9. Account Suspension & Anti-Abuse Termination</span>
              </h2>
              <p>
                Examlyn reserves the right to suspend or permanently terminate user accounts found guilty of:
              </p>
              <ul className="list-disc pl-5 space-y-1">
                <li>Commercial account sharing across multiple coaching institutes.</li>
                <li>Attempting Distributed Denial of Service (DDoS) attacks or API vulnerability scanning.</li>
                <li>Fraudulent chargebacks or payment disputes.</li>
              </ul>
            </section>

            {/* SECTION 10 */}
            <section id="liability" className="space-y-3 scroll-mt-28">
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2 pt-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                <ShieldCheck className="h-5 w-5 text-amber-600 shrink-0" /> 
                <span>10. Limitation of Liability & Educational Warranty</span>
              </h2>
              <p>
                Examlyn provides simulated mock tests strictly on an "AS IS" and "AS AVAILABLE" basis. <strong>We do NOT guarantee selection, appointment, or specific marks in actual government examinations.</strong> In no event shall Examlyn's total liability exceed the subscription fee paid by the candidate for the active billing cycle.
              </p>
            </section>

            {/* SECTION 11 */}
            <section id="jurisdiction" className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800 scroll-mt-28">
              <div className="flex items-center gap-2">
                <Scale className="h-5 w-5 text-brand-600 shrink-0" />
                <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                  11. Governing Law, Arbitration & Dispute Jurisdiction
                </h2>
              </div>
              <p>
                These terms shall be governed by and construed in accordance with the substantive laws of the <strong>Republic of India</strong>.
              </p>
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 text-xs space-y-2">
                <p>
                  Any dispute, controversy, or claim arising out of or relating to these terms shall first be referred to amicable resolution via our Grievance Desk (<strong>examlyn@sumiotech.in</strong>).
                </p>
                <p>
                  If unresolved within thirty (30) days, the dispute shall be subject to the exclusive jurisdiction of the competent courts located in <strong>Gautam Buddha Nagar (Noida), Uttar Pradesh / New Delhi, India</strong>.
                </p>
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
