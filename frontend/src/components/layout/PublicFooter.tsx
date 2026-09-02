import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  Building, 
  GraduationCap, 
  BookOpen, 
  Scale, 
  ShieldCheck, 
  Lock, 
  ChevronRight,
  Zap,
  Brain
} from 'lucide-react';

export const PublicFooter: React.FC = () => {
  const navigate = useNavigate();

  return (
    <footer className="mt-auto border-t border-slate-800/90 bg-slate-950 w-full text-slate-400">
      <div className="w-full max-w-[1700px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 xl:px-12 2xl:px-16 pt-16 pb-8">
        
        <div className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8 pb-12 border-b border-slate-800/80">
          
          {/* Column 1: Brand & Security Badges */}
          <div className="space-y-4 sm:col-span-2 lg:col-span-1">
            <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate('/')}>
              <img 
                src="/weblogoexamlyn.webp" 
                alt="Examlyn Enterprise" 
                className="h-12 sm:h-14 w-auto max-w-[220px] sm:max-w-[280px] object-contain brightness-110" 
              />
            </div>

            <p className="text-xs text-slate-400 leading-relaxed pr-2">
              Examlyn is India's dedicated competitive examination platform providing authentic computer-based test simulation, All-India real-time ranking, smart mistake analytics, and daily bilingual news speed drills.
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-[11px] font-bold text-slate-300">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" /> 256-Bit SSL Encrypted
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-[11px] font-bold text-slate-300">
                <Lock className="h-3.5 w-3.5 text-amber-400" /> DPDP Act 2023 Compliant
              </span>
            </div>
          </div>

          {/* Column 2: Popular Central & Railway Exams */}
          <div className="space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-white flex items-center gap-1.5">
              <Building className="h-3.5 w-3.5 text-brand-400" /> Central & Technical
            </h4>
            <ul className="space-y-2 text-xs">
              <li><button onClick={() => navigate('/user/tests')} className="hover:text-white transition-colors text-left cursor-pointer">SSC CGL Tier-1 & Tier-2 Series</button></li>
              <li><button onClick={() => navigate('/user/tests')} className="hover:text-white transition-colors text-left cursor-pointer">SSC CHSL 10+2 Practice Sets</button></li>
              <li><button onClick={() => navigate('/user/tests')} className="hover:text-white transition-colors text-left cursor-pointer">SSC GD & MTS Constable CBT</button></li>
              <li><button onClick={() => navigate('/user/tests')} className="hover:text-white transition-colors text-left cursor-pointer">Railway RRB NTPC Non-Tech</button></li>
              <li><button onClick={() => navigate('/user/tests')} className="hover:text-white transition-colors text-left cursor-pointer">RRB Group D & ALP Speed Drill</button></li>
              <li><button onClick={() => navigate('/user/tests')} className="hover:text-white transition-colors text-left cursor-pointer">Banking IBPS & SBI PO / Clerk</button></li>
            </ul>
          </div>

          {/* Column 3: State Exams & Defence */}
          <div className="space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-white flex items-center gap-1.5">
              <GraduationCap className="h-3.5 w-3.5 text-amber-400" /> State Govt Exams
            </h4>
            <ul className="space-y-2 text-xs">
              <li><button onClick={() => navigate('/user/tests')} className="hover:text-white transition-colors text-left cursor-pointer">All State Police SI & Constable</button></li>
              <li><button onClick={() => navigate('/user/tests')} className="hover:text-white transition-colors text-left cursor-pointer">State Combined Civil Services (PSC)</button></li>
              <li><button onClick={() => navigate('/user/tests')} className="hover:text-white transition-colors text-left cursor-pointer">State Administrative Prelims & Mains</button></li>
              <li><button onClick={() => navigate('/user/tests')} className="hover:text-white transition-colors text-left cursor-pointer">All State Combined Eligibility (CET)</button></li>
              <li><button onClick={() => navigate('/user/tests')} className="hover:text-white transition-colors text-left cursor-pointer">CTET & All State TET Teaching</button></li>
              <li><button onClick={() => navigate('/user/tests')} className="hover:text-white transition-colors text-left cursor-pointer">All Law & Judicial Services</button></li>
            </ul>
          </div>

          {/* Column 4: Exam Guides & SEO Articles (HIGH IMPACT SEO ENGINE) */}
          <div className="space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-white flex items-center gap-1.5">
              <BookOpen className="h-3.5 w-3.5 text-indigo-400" /> Exam Guides & Blog
            </h4>
            <ul className="space-y-2 text-xs">
              <li><Link to="/blog/up-police-constable-2026-expected-cut-off-analysis" className="hover:text-white transition-colors text-left block">UP Police Cut-Off 2026 Guide</Link></li>
              <li><Link to="/blog/ssc-cgl-2026-tier-1-complete-syllabus-study-plan" className="hover:text-white transition-colors text-left block">SSC CGL 60-Day Strategy</Link></li>
              <li><Link to="/blog/railway-rrb-ntpc-shift-wise-question-trends-repeated-patterns" className="hover:text-white transition-colors text-left block">RRB NTPC Repeated Patterns</Link></li>
              <li><Link to="/blog" className="hover:text-indigo-300 font-bold text-indigo-400 flex items-center gap-1"><span>Explore All Exam Articles</span> <ChevronRight className="h-3 w-3" /></Link></li>
              <li><button onClick={() => navigate('/user/flashcards')} className="hover:text-white transition-colors text-amber-400 font-bold text-left cursor-pointer flex items-center gap-1"><Brain className="h-3.5 w-3.5" /> Spaced Smart Flashcards</button></li>
            </ul>
          </div>

          {/* Column 5: Legal Policies & Support */}
          <div className="space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-white flex items-center gap-1.5">
              <Scale className="h-3.5 w-3.5 text-indigo-400" /> Legal & Policies
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link to="/privacy-policy" className="hover:text-white transition-colors font-medium flex items-center gap-1">
                  <span>Privacy Policy</span>
                </Link>
              </li>
              <li>
                <Link to="/terms-and-conditions" className="hover:text-white transition-colors font-medium flex items-center gap-1">
                  <span>Terms & Conditions</span>
                </Link>
              </li>
              <li>
                <Link to="/refund-policy" className="hover:text-white transition-colors font-medium flex items-center gap-1">
                  <span>Refund & Cancellation</span>
                </Link>
              </li>
              <li><button onClick={() => navigate('/user/pass')} className="hover:text-amber-300 transition-colors font-bold text-amber-400 text-left cursor-pointer">⚡ Test Pass (From ₹49)</button></li>
              <li><button onClick={() => navigate('/user/support')} className="hover:text-white transition-colors text-left cursor-pointer">Contact Aspirant Helpdesk</button></li>
            </ul>
          </div>

        </div>

        {/* Bottom Bar with Registered Entity and Disclaimers */}
        <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-4 pt-8 text-[11px] text-slate-500">
          <div>
            © 2026 EXAMLYN.IN All rights reserved. • India's Premier Online Assessment Platform.
          </div>

          <div className="flex flex-wrap items-center gap-4 sm:gap-6">
            <Link to="/privacy-policy" className="hover:text-slate-300">Privacy</Link>
            <Link to="/terms-and-conditions" className="hover:text-slate-300">Terms</Link>
            <Link to="/refund-policy" className="hover:text-slate-300">Refunds</Link>
            <button onClick={() => navigate('/user/support')} className="hover:text-slate-300 cursor-pointer">Support</button>
            <span className="text-slate-700 hidden sm:inline">|</span>
            <span className="text-slate-400 font-medium">Server-Authoritative Evaluation Engine</span>
          </div>
        </div>

      </div>
    </footer>
  );
};
