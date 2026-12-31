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
      <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 pt-12 pb-8">
        
        <div className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8 pb-10 border-b border-slate-800/80">
          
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
              Timed Computer-Based Test (CBT) practice, leaderboards, mistake tracking, and printable OMR question papers with bilingual Hindi-English solutions.
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-900 border border-slate-800 text-[11px] font-medium text-slate-300">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" /> HTTPS Encrypted
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-900 border border-slate-800 text-[11px] font-medium text-slate-300">
                <Lock className="h-3.5 w-3.5 text-slate-400" /> Private Data
              </span>
            </div>
          </div>

          {/* Column 2: Popular Central & Railway Exams */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white flex items-center gap-1.5">
              <Building className="h-3.5 w-3.5 text-brand-400" /> Central & Technical
            </h4>
            <ul className="space-y-2 text-xs">
              <li><button onClick={() => navigate('/user/tests?search=SSC+CGL')} className="hover:text-white transition-colors text-left cursor-pointer">SSC CGL Tier-1 & Tier-2</button></li>
              <li><button onClick={() => navigate('/user/tests?search=SSC+CHSL')} className="hover:text-white transition-colors text-left cursor-pointer">SSC CHSL 10+2 Practice Sets</button></li>
              <li><button onClick={() => navigate('/user/tests?search=SSC+GD')} className="hover:text-white transition-colors text-left cursor-pointer">SSC GD & MTS Constable</button></li>
              <li><button onClick={() => navigate('/user/tests?search=RRB+NTPC')} className="hover:text-white transition-colors text-left cursor-pointer">Railway RRB NTPC</button></li>
              <li><button onClick={() => navigate('/user/tests?search=Group+D')} className="hover:text-white transition-colors text-left cursor-pointer">RRB Group D & ALP</button></li>
              <li><button onClick={() => navigate('/user/tests?search=IBPS')} className="hover:text-white transition-colors text-left cursor-pointer">Banking IBPS & SBI PO / Clerk</button></li>
            </ul>
          </div>

          {/* Column 3: State Exams & Defence */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white flex items-center gap-1.5">
              <GraduationCap className="h-3.5 w-3.5 text-slate-300" /> State & Defence
            </h4>
            <ul className="space-y-2 text-xs">
              <li><button onClick={() => navigate('/user/tests?search=Police')} className="hover:text-white transition-colors text-left cursor-pointer">State Police SI & Constable</button></li>
              <li><button onClick={() => navigate('/user/tests?search=BPSC')} className="hover:text-white transition-colors text-left cursor-pointer">State Civil Services (PSC)</button></li>
              <li><button onClick={() => navigate('/user/tests?search=CTET')} className="hover:text-white transition-colors text-left cursor-pointer">CTET & State TET</button></li>
              <li><Link to="/user/sample-papers?board=BSEB" className="hover:text-white transition-colors text-left block">Bihar Board (BSEB) 10th &amp; 12th</Link></li>
              <li><Link to="/user/sample-papers?board=CBSE" className="hover:text-white transition-colors text-left block">CBSE Class 10th, 11th &amp; 12th</Link></li>
              <li><Link to="/user/sample-papers?board=UPMSP" className="hover:text-white transition-colors text-left block">UP Board (UPMSP) 10th &amp; 12th</Link></li>
              <li><Link to="/user/sample-papers?board=MPBSE" className="hover:text-white transition-colors text-left block">MP Board (MPBSE) &amp; RBSE</Link></li>
              <li><Link to="/user/omr-portal" className="hover:text-white transition-colors text-left block">Printable OMR Kits</Link></li>
            </ul>
          </div>

          {/* Column 4: Exam Guides & SEO Articles */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white flex items-center gap-1.5">
              <BookOpen className="h-3.5 w-3.5 text-brand-400" /> Guides & Study
            </h4>
            <ul className="space-y-2 text-xs">
              <li><Link to="/blog/up-police-constable-2026-expected-cut-off-analysis" className="hover:text-white transition-colors text-left block">UP Police Cut-Off Guide</Link></li>
              <li><Link to="/blog/bihar-police-constable-free-mock-test-repeated-questions-2027" className="hover:text-white transition-colors text-left block">Bihar Police Repeated Questions</Link></li>
              <li><Link to="/blog/ssc-cgl-2026-tier-1-complete-syllabus-study-plan" className="hover:text-white transition-colors text-left block">SSC CGL Study Plan</Link></li>
              <li><Link to="/blog/railway-rrb-ntpc-shift-wise-question-trends-repeated-patterns" className="hover:text-white transition-colors text-left block">RRB NTPC Question Trends</Link></li>
              <li><Link to="/blog/bihar-board-class-10-most-important-questions-2027" className="hover:text-white transition-colors text-left block">10th Bihar Board Important Qs</Link></li>
              <li><button onClick={() => navigate('/user/courses')} className="hover:text-white transition-colors text-brand-400 font-semibold text-left cursor-pointer">Free Video Batches &amp; Classes</button></li>
              <li><Link to="/blog" className="hover:text-brand-300 font-semibold text-brand-400 flex items-center gap-1"><span>All Exam Articles</span> <ChevronRight className="h-3 w-3" /></Link></li>
              <li><button onClick={() => navigate('/user/flashcards')} className="hover:text-white transition-colors text-slate-300 font-medium text-left cursor-pointer flex items-center gap-1"><Brain className="h-3.5 w-3.5" /> Flashcards</button></li>
            </ul>
          </div>

          {/* Column 5: Legal Policies & Support */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white flex items-center gap-1.5">
              <Scale className="h-3.5 w-3.5 text-slate-300" /> Policies & Support
            </h4>
            <ul className="space-y-2 text-xs">
              <li><Link to="/privacy-policy" className="hover:text-white transition-colors font-medium block">Privacy Policy</Link></li>
              <li><Link to="/terms-and-conditions" className="hover:text-white transition-colors font-medium block">Terms & Conditions</Link></li>
              <li><Link to="/refund-policy" className="hover:text-white transition-colors font-medium block">Refund & Cancellation</Link></li>
              <li><button onClick={() => navigate('/user/pass')} className="hover:text-amber-300 transition-colors font-semibold text-amber-400 text-left cursor-pointer inline-flex items-center gap-1"><Zap className="h-3 w-3" /> Test Pass Plans</button></li>
              <li><button onClick={() => navigate('/user/support')} className="hover:text-white transition-colors text-left cursor-pointer">Helpdesk & Support</button></li>
              <li><a href="mailto:examlyn@sumiotech.in" className="hover:text-white transition-colors text-brand-400 font-semibold block">examlyn@sumiotech.in</a></li>
              <li><a href="tel:+919875182659" className="hover:text-white transition-colors text-slate-300 font-medium block">+91 9875182659</a></li>
            </ul>
          </div>

        </div>

        {/* Bottom Bar */}
        <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-4 pt-8 text-xs text-slate-500">
          <div>
            © {new Date().getFullYear()} <strong className="text-slate-200">Examlyn</strong> by <span className="text-slate-200 font-semibold">SumioTech</span> • <a href="mailto:examlyn@sumiotech.in" className="hover:text-white">examlyn@sumiotech.in</a> • <a href="tel:+919875182659" className="hover:text-white">+91 9875182659</a>
          </div>

          <div className="flex flex-wrap items-center gap-4 sm:gap-6">
            <Link to="/privacy-policy" className="hover:text-slate-300">Privacy</Link>
            <Link to="/terms-and-conditions" className="hover:text-slate-300">Terms</Link>
            <Link to="/refund-policy" className="hover:text-slate-300">Refunds</Link>
            <button onClick={() => navigate('/user/support')} className="hover:text-slate-300 cursor-pointer">Support</button>
          </div>
        </div>

      </div>
    </footer>
  );
};
