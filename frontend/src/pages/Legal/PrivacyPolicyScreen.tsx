import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  ShieldCheck, 
  Lock, 
  Eye, 
  FileText, 
  CheckCircle2, 
  Mail, 
  Building, 
  Scale, 
  AlertCircle, 
  Server, 
  Clock, 
  Globe2, 
  Users, 
  ChevronRight,
  Bookmark,
  Shield,
  HelpCircle,
  Database,
  Smartphone,
  CreditCard
} from 'lucide-react';
import { PublicHeader } from '../../components/layout/PublicHeader';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { SeoHead } from '../../components/seo/SeoHead';

export const PrivacyPolicyScreen: React.FC = () => {
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState<string>('intro');

  const sections = [
    { id: 'intro', title: '1. Introduction & Statutory Scope' },
    { id: 'collection', title: '2. Information We Collect' },
    { id: 'purpose', title: '3. Legal Basis & Purpose of Processing' },
    { id: 'proctoring', title: '4. Anti-Cheat & Candidate Security' },
    { id: 'storage', title: '5. Data Retention & Infrastructure' },
    { id: 'thirdparty', title: '6. Third-Party Integrations' },
    { id: 'rights', title: '7. Candidate Privacy Rights' },
    { id: 'cookies', title: '8. Cookies & Local Storage' },
    { id: 'grievance', title: '9. Grievance Redressal Desk' },
  ];

  const scrollToSection = (id: string) => {
    setActiveSection(id);
    const element = document.getElementById(id);
    if (element) {
      const yOffset = -90;
      const y = element.getBoundingClientRect().top + window.pageYOffset + yOffset;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 font-sans flex flex-col selection:bg-brand-500 selection:text-white">
      <SeoHead 
        title="Privacy Policy & Data Protection Charter | EXAMLYN.IN"
        description="Comprehensive DPDP Act 2023 compliant data protection and privacy charter for EXAMLYN.IN candidates and aspirants."
        canonicalUrl="https://www.examlyn.in/privacy-policy"
        breadcrumbs={[
          { name: 'Home', url: '/' },
          { name: 'Privacy Policy', url: '/privacy-policy' }
        ]}
      />
      
      {/* ── 1. LOCKED STICKY TOP HEADER ── */}
      <PublicHeader />

      {/* ── 2. HERO COMPLIANCE HEADER ── */}
      <section className="bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950 text-white pt-12 pb-14 px-4 sm:px-6 md:px-8 border-b border-slate-800">
        <div className="max-w-6xl mx-auto space-y-4 text-center sm:text-left">
          
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-xs font-black uppercase tracking-wider shadow-xs">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" /> Digital Personal Data Protection (DPDP) Act, 2023 Compliant
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-500/15 text-brand-300 border border-brand-500/30 text-xs font-bold">
              <Lock className="h-3.5 w-3.5 text-amber-400" /> 256-Bit SSL/TLS Encrypted
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight text-white">
            Privacy Policy & Data Protection Charter
          </h1>

          <p className="text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed font-medium">
            This comprehensive charter outlines how EXAMLYN.IN collects, processes, encrypts, and protects the personal and assessment data of candidates preparing for competitive examinations.
          </p>

          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 pt-2 text-xs text-slate-400 font-mono">
            <span>• Platform: EXAMLYN.IN</span>
            <span>• Last Updated: August 31, 2026</span>
            <span>• Contact: examlyn@sumiotech.in</span>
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
            <section id="intro" className="space-y-3 scroll-mt-28">
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2 pt-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                <Scale className="h-5 w-5 text-brand-600 shrink-0" /> 
                <span>1. Introduction & Statutory Framework</span>
              </h2>
              <p>
                EXAMLYN.IN (operating as <strong>"Examlyn"</strong>, <strong>"we"</strong>, <strong>"us"</strong>, or <strong>"our"</strong>) provides authentic computer-based test (CBT) simulations, All-India leaderboards, AI mistake analytics, and revision resources for competitive government examinations across India.
              </p>
              <p>
                This Privacy Policy is formulated in strict adherence to:
              </p>
              <ul className="list-disc pl-5 space-y-1">
                <li>The <strong>Digital Personal Data Protection Act, 2023 (DPDP Act)</strong> of the Republic of India.</li>
                <li>The <strong>Information Technology Act, 2000</strong> (Section 43A) and the <strong>Information Technology (Reasonable Security Practices and Procedures and Sensitive Personal Data or Information) Rules, 2011</strong> (SPDI Rules).</li>
                <li>The <strong>Consumer Protection (E-Commerce) Rules, 2020</strong>.</li>
              </ul>
              <p>
                By registering an account, accessing our web portal, downloading our mobile applications, or attempting any test series, you explicitly consent to the collection, storage, and processing of your personal and telemetry data as set forth herein.
              </p>
            </section>

            {/* SECTION 2 */}
            <section id="collection" className="space-y-3 scroll-mt-28">
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2 pt-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                <Database className="h-5 w-5 text-brand-700 shrink-0" /> 
                <span>2. Categories of Information We Collect</span>
              </h2>
              <p>
                To provide fair, non-duplicative, and accurate testing rankings, we collect the following categories of information:
              </p>
              
              <div className="space-y-3">
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 space-y-1">
                  <h4 className="font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Users className="h-4 w-4 text-brand-500" /> A. Candidate Identity & Profile Data
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Full name, verified mobile phone number (used for SMS OTP verification), email address, secure password hash, target competitive exams (e.g., SSC CGL, RRB NTPC, UP Police Constable, Banking), academic qualification (10th/12th/Graduate), social category (UR/OBC/EWS/SC/ST for cut-off calculations), and state domicile.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 space-y-1">
                  <h4 className="font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-emerald-500" /> B. Assessment & Telemetry Data (CBT Engine)
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Exact timestamps per question, option selection logs, review-flagged statuses, section switching logs, total score, negative marking deductions, accuracy percentages, percentile rankings, and AI Weakness Radar heatmaps.
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 space-y-1">
                  <h4 className="font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                    <CreditCard className="h-4 w-4 text-amber-500" /> C. Billing & Transaction Records
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Subscription plan type (Starter ₹49, Super Saver ₹79, Annual Pass ₹99), transaction IDs, invoice generation timestamps, and payment statuses. <strong>Note:</strong> We strictly DO NOT store your credit/debit card numbers, CVV, or UPI PINs. All financial payments are encrypted and processed by RBI-licensed payment aggregators (e.g. Razorpay/Cashfree).
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 space-y-1">
                  <h4 className="font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Smartphone className="h-4 w-4 text-rose-500" /> D. Anti-Cheating & Device Diagnostics
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    IP address, device model, operating system, browser user-agent, full-screen departure counts, and proctoring focus events to guarantee the integrity of All-India Live Mega Mocks.
                  </p>
                </div>
              </div>
            </section>

            {/* SECTION 3 */}
            <section id="usage" className="space-y-3 scroll-mt-28">
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2 pt-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" /> 
                <span>3. Legal Grounds & How We Use Data</span>
              </h2>
              <p>
                We process candidate personal data under the following legitimate grounds:
              </p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li><strong>Delivery of Educational Services:</strong> To simulate exact CBT examination interfaces, compute negative marking, calculate All-India leaderboards, and produce personalized 1-Click Printable OMR reports.</li>
                <li><strong>AI Diagnostics & Weakness Elimination:</strong> To auto-populate your personal Mistake Notebook, track time-trap questions, and curate targeted 15-minute corrective drills.</li>
                <li><strong>Security & Authentication:</strong> To verify login sessions, prevent account sharing, enforce concurrent device limits, and mitigate proctoring fraud.</li>
                <li><strong>Statutory Compliance:</strong> To generate GST-compliant digital invoices and maintain statutory accounting logs.</li>
              </ul>
              <div className="p-4 rounded-2xl bg-brand-50/80 dark:bg-brand-950/40 border border-brand-200 dark:border-brand-900 text-brand-900 dark:text-brand-200 font-medium">
                🛡️ <strong>Zero Data Selling Guarantee:</strong> Examlyn will NEVER sell, lease, monetize, or trade candidate contact lists or assessment records to third-party marketing brokers or predatory lead-generation firms.
              </div>
            </section>

            {/* SECTION 4 */}
            <section id="security" className="space-y-3 scroll-mt-28">
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2 pt-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                <Lock className="h-5 w-5 text-amber-600 shrink-0" /> 
                <span>4. Enterprise Security & Encryption Architecture</span>
              </h2>
              <p>
                We enforce multi-tiered defense-in-depth security measures to protect your data from unauthorized access, breach, or alteration:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800">
                  <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Shield className="h-4 w-4 text-emerald-500" /> TLS 1.3 Encryption
                  </div>
                  <p className="text-xs text-slate-500 mt-1">All data transmitted between your browser and our servers is secured via 256-bit SSL/TLS encryption.</p>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800">
                  <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Server className="h-4 w-4 text-brand-500" /> Isolated Cloud Clusters
                  </div>
                  <p className="text-xs text-slate-500 mt-1">Database instances are hosted on dedicated MongoDB Atlas clusters with VPC peering and automated backups.</p>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800">
                  <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <KeyIcon className="h-4 w-4 text-amber-500" /> Salted Password Hashing
                  </div>
                  <p className="text-xs text-slate-500 mt-1">Candidate passwords are encrypted using one-way bcrypt hashing with randomized salt rounds.</p>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800">
                  <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <FileText className="h-4 w-4 text-rose-500" /> Role-Based Access (RBAC)
                  </div>
                  <p className="text-xs text-slate-500 mt-1">Strict server-side RBAC ensures only authorized academic personnel access question editorial tools.</p>
                </div>
              </div>
            </section>

            {/* SECTION 5 */}
            <section id="sharing" className="space-y-3 scroll-mt-28">
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2 pt-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                <Globe2 className="h-5 w-5 text-sky-600 shrink-0" /> 
                <span>5. Third-Party Data Processors</span>
              </h2>
              <p>
                We only share minimal, necessary information with audited sub-processors who adhere to strict data protection agreements:
              </p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li><strong>Payment Aggregators:</strong> RBI-authorized entities (e.g., Razorpay / Cashfree) for secure UPI, debit card, and net banking billing.</li>
                <li><strong>Transactional SMS & Email Gateways:</strong> For sending login OTPs, live mock test schedule alerts, and purchase receipts.</li>
                <li><strong>Cloud Infrastructure Providers:</strong> AWS / DigitalOcean / Vercel for scalable high-speed content delivery across Indian data centers.</li>
              </ul>
            </section>

            {/* SECTION 6 */}
            <section id="cookies" className="space-y-3 scroll-mt-28">
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2 pt-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                <Eye className="h-5 w-5 text-purple-600 shrink-0" /> 
                <span>6. Cookies & Client-Side Local Storage</span>
              </h2>
              <p>
                We use localized storage mechanisms solely to enhance your test-taking speed and persist active test state in case of sudden network disconnection:
              </p>
              <div className="overflow-x-auto my-2 rounded-2xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 dark:bg-slate-850 font-bold text-slate-900 dark:text-white">
                    <tr>
                      <th className="p-3">Key / Cookie Name</th>
                      <th className="p-3">Purpose</th>
                      <th className="p-3">Type</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    <tr>
                      <td className="p-3 font-mono font-bold">student_token</td>
                      <td className="p-3">JWT authorization token for secure API requests</td>
                      <td className="p-3">Essential / Session</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-mono font-bold">examlyn_preferred_lang</td>
                      <td className="p-3">Remembers bilingual preference (English vs Hindi)</td>
                      <td className="p-3">Preference</td>
                    </tr>
                    <tr>
                      <td className="p-3 font-mono font-bold">examlyn_bookmarks</td>
                      <td className="p-3">Locally caches saved tough questions for quick revision</td>
                      <td className="p-3">Functional</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            {/* SECTION 7 */}
            <section id="retention" className="space-y-3 scroll-mt-28">
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2 pt-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                <Clock className="h-5 w-5 text-teal-600 shrink-0" /> 
                <span>7. Data Retention & Account Erasure Policy</span>
              </h2>
              <p>
                We retain candidate profile and historical test performance data as long as your account remains active. If you request account closure or data deletion:
              </p>
              <ul className="list-disc pl-5 space-y-1">
                <li>Your personal identifiers (name, mobile number, email) will be purged within thirty (30) business days.</li>
                <li>Anonymized aggregate scoring metrics may be retained strictly for historical cut-off percentile normalization algorithms.</li>
                <li>Statutory tax invoices are retained for the duration mandated by Indian Goods and Services Tax (GST) laws.</li>
              </ul>
            </section>

            {/* SECTION 8 */}
            <section id="rights" className="space-y-3 scroll-mt-28">
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2 pt-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0" /> 
                <span>8. Candidate Rights Under DPDP Act 2023</span>
              </h2>
              <p>
                As a Data Principal under Indian law, you possess the following statutory rights:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800">
                  <h5 className="font-bold text-slate-900 dark:text-white">1. Right to Access & Summary</h5>
                  <p className="text-xs text-slate-500">Request a summary of your personal data and assessment attempts.</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800">
                  <h5 className="font-bold text-slate-900 dark:text-white">2. Right to Correction</h5>
                  <p className="text-xs text-slate-500">Update inaccurate contact details or domicile in your profile settings.</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800">
                  <h5 className="font-bold text-slate-900 dark:text-white">3. Right to Erasure</h5>
                  <p className="text-xs text-slate-500">Request permanent deletion of your account and test attempt history.</p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800">
                  <h5 className="font-bold text-slate-900 dark:text-white">4. Right to Nominate</h5>
                  <p className="text-xs text-slate-500">Designate an individual to exercise data rights in the event of incapacitation.</p>
                </div>
              </div>
            </section>

            {/* SECTION 9 */}
            <section id="minors" className="space-y-3 scroll-mt-28">
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2 pt-2 border-b border-slate-100 dark:border-slate-800 pb-2">
                <Users className="h-5 w-5 text-brand-700 shrink-0" /> 
                <span>9. Children & Minor Protection Policy</span>
              </h2>
              <p>
                Our test series are designed for candidates appearing for 10th pass, 12th pass, and graduate-level government recruitment examinations (typically ages 16 and above).
              </p>
              <p>
                Candidates under 18 years of age must review these terms with a parent or legal guardian prior to purchasing paid subscription passes. We do not engage in targeted behavioral advertising aimed at minors.
              </p>
            </section>

            {/* SECTION 10 */}
            <section id="grievance" className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800 scroll-mt-28">
              <div className="flex items-center gap-2">
                <Mail className="h-5 w-5 text-rose-600 shrink-0" />
                <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                  10. Statutory Grievance Redressal & Escalation Matrix
                </h2>
              </div>
              <p>
                In compliance with Rule 3(2) of the Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021 and Section 13 of the DPDP Act 2023, the details of our Grievance Redressal Officer are published below:
              </p>

              <div className="p-5 rounded-3xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 space-y-3 shadow-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-slate-400 block font-bold">Grievance & Support Desk:</span>
                    <span className="font-bold text-slate-900 dark:text-white text-sm">Aspirant Support & Grievance Redressal</span>
                    <span className="text-[11px] text-slate-500 block">EXAMLYN.IN Candidate Care</span>
                  </div>

                  <div>
                    <span className="text-slate-400 block font-bold">Platform Entity:</span>
                    <span className="font-bold text-slate-900 dark:text-white">EXAMLYN.IN</span>
                    <span className="text-[11px] text-slate-500 block">India's Premier Online Assessment Platform</span>
                  </div>

                  <div>
                    <span className="text-slate-400 block font-bold">Official Support & Privacy Email:</span>
                    <a href="mailto:examlyn@sumiotech.in" className="text-brand-600 dark:text-brand-400 font-bold hover:underline">
                      examlyn@sumiotech.in
                    </a>
                    <span className="text-[11px] text-slate-500 block">Single Point of Contact for All Queries</span>
                  </div>

                  <div>
                    <span className="text-slate-400 block font-bold">Jurisdiction:</span>
                    <span className="text-slate-700 dark:text-slate-300">
                      Republic of India
                    </span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-400 flex items-center gap-2">
                  <Clock className="h-4 w-4 text-amber-500 shrink-0" />
                  <span>
                    <strong>Support SLA:</strong> All candidate emails and queries are acknowledged and resolved promptly within 24 to 48 hours.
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

// Helper icon
function KeyIcon(props: any) {
  return <Lock {...props} />;
}
