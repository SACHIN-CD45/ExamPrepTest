import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  Sparkles, 
  ShieldCheck, 
  Trophy, 
  CheckCircle2, 
  ArrowRight, 
  Zap, 
  Radio, 
  Layers, 
  BookOpen, 
  RotateCcw,
  Globe2,
  Smartphone,
  Star,
  Flame,
  Award,
  Users,
  Clock,
  ChevronRight,
  Headphones,
  Mail,
  FileCheck,
  Building,
  GraduationCap,
  Scale,
  RefreshCw,
  Lock,
  Menu,
  X,
  Search,
  Check,
  FileText
} from 'lucide-react';
import { useStore } from '../../store/useStore';
import { Button, Badge } from '../../components/ui';
import { triggerHaptic } from '../../lib/utils';
import { AuthModal } from '../../components/Auth/AuthModal';
import { useQuery } from '@tanstack/react-query';
import { studentApi, feedbackApi } from '../../lib/api';
import { PublicHeader } from '../../components/layout/PublicHeader';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { SeoHead } from '../../components/seo/SeoHead';

export const LandingScreen: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated, openAuthModal } = useStore();

  // Dynamic Public Stats from MongoDB Atlas (Controlled by SuperAdmin)
  const { data: dynamicStats } = useQuery({
    queryKey: ['public-platform-stats'],
    queryFn: () => studentApi.getPlatformStats(),
    staleTime: 1000 * 60 * 5,
  });

  // Dynamic Verified Candidate Reviews from MongoDB Atlas (Moderated by SuperAdmin)
  const { data: feedbackData } = useQuery({
    queryKey: ['public-feedbacks'],
    queryFn: () => feedbackApi.getPublicReviews(),
    staleTime: 1000 * 60 * 5,
  });

  const verifiedReviews = feedbackData?.reviews || [];
  const reviewStats = feedbackData?.stats;

  const totalExamsDisplay = dynamicStats?.totalExams ? `${dynamicStats.totalExams}+` : '23+';
  const totalMockTestsDisplay = dynamicStats?.totalMockTests ? `${dynamicStats.totalMockTests}+` : '280+';
  const startingPriceDisplay = dynamicStats?.startingPrice ? `₹${dynamicStats.startingPrice}` : '₹49';

  const handleLaunchApp = () => {
    triggerHaptic('medium');
    navigate('/user/home');
  };

  const handleOpenAuth = () => {
    triggerHaptic('light');
    openAuthModal();
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-50/40 via-white to-slate-50 text-slate-800 flex flex-col font-sans selection:bg-brand-500 selection:text-white w-full">
      <SeoHead 
        title="Examlyn: Premier AI-Proctored CBT & OMR Mock Test Platform | School, College & Competitive Exams"
        description="Attempt 100% authentic Online CBT Mock Tests, Live National Arena Tournaments, 1-Click Printable OMR Sheets, AI Weakness Radar, Daily Speed Quizzes & Notes for SSC, Banking, Railways, State Police (UP/Bihar/MP/Rajasthan), State PSC, College Degrees & Board Exams."
        canonicalUrl="https://www.examlyn.in/"
        reviewStats={reviewStats?.totalReviews ? reviewStats : undefined}
        breadcrumbs={[
          { name: 'Home', url: '/' }
        ]}
        faqs={[
          {
            question: "How does Examlyn's AI Monitoring & Anti-Cheat Proctoring system work?",
            answer: "Examlyn features an advanced multi-layered AI monitoring engine that tracks tab switches, full-screen departures, and background session activity in real time. It applies dynamic candidate roll number and timestamp watermarking across all test screens to prevent screen scraping, while server-side authoritative timing ensures 100% fair and authentic All-India Leaderboard rankings."
          },
          {
            question: "Can I practice both Online CBT tests and Offline Printable OMR sheets on Examlyn?",
            answer: "Yes. Examlyn provides a Dual Mode Engine: candidates can practice in real online CBT test halls with live countdown timers, or generate and download 1-Click Printable OMR question papers for realistic offline exam hall practice."
          },
          {
            question: "What exam categories and boards are covered on Examlyn?",
            answer: "Examlyn covers all major exam tiers: SSC (CGL, CHSL, GD), Railways (NTPC, Group D), Banking (SBI, IBPS), State Police (UP, Bihar, MP, Rajasthan), State PSC (BPSC, UPPSC, MPPSC), College Degrees (BTech, BCA, BSc, BCom, BA), and School Boards (CBSE, ICSE, UP Board, Bihar Board BSEB)."
          }
        ]}
      />
      


      {/* ── TOP NAVIGATION BAR (LOCKED STICKY HEADER) ── */}
      <PublicHeader />

      {/* ── 2-COLUMN HERO SECTION WITH 3D ISOMETRIC EDTECH VISUAL ── */}
      <section className="relative pt-8 pb-16 lg:pt-14 lg:pb-22 w-full overflow-hidden">
        
        {/* Soft Warm Ambient Lighting */}
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[85vw] max-w-[1400px] h-[480px] bg-gradient-to-tr from-amber-200/25 via-brand-200/20 to-indigo-200/20 rounded-full blur-3xl pointer-events-none" />

        <div className="w-full max-w-[1700px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 xl:px-12 2xl:px-16">
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-10 items-center">
            
            {/* ── LEFT COLUMN: HIGH IMPACT VALUE & CTAS ── */}
            <div className="lg:col-span-6 space-y-6 text-left">
              
              {/* Live Pill Ticker */}
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-amber-200/90 shadow-xs backdrop-blur-md">
                <span className="flex h-2 w-2 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500" />
                </span>
                <span className="text-xs font-black text-amber-700">All-India Live Mega Arena:</span>
                <span className="text-xs text-slate-600 font-semibold hidden sm:inline">Real-Time AIR & Cutoff Benchmark</span>
              </div>

              {/* Main H1 Headline for SEO */}
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-slate-900 leading-[1.15]">
                India's Premier <br />
                <span className="bg-gradient-to-r from-brand-600 via-indigo-600 to-amber-600 bg-clip-text text-transparent">
                  CBT Mock Test & Exam Prep
                </span> Platform
              </h1>

              <p className="text-sm sm:text-base text-slate-600 leading-relaxed font-medium">
                Comprehensive preparation for <strong>All Central Government Exams (SSC, Railways, Banking, Defence)</strong> & <strong>All State Government Exams (State Police, State PSC, Teaching & State CET)</strong>. Experience real countdown timers, All-India rank percentiles, AI mistake notebooks, and bilingual speed drills.
              </p>

              {/* Core Feature Checklist */}
              <div className="grid grid-cols-2 gap-2.5 pt-1 text-xs font-bold text-slate-700">
                <div className="flex items-center gap-2">
                  <div className="h-5 w-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
                    <Check className="h-3.5 w-3.5" />
                  </div>
                  <span>260+ Full CBT Mock Papers</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-5 w-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
                    <Check className="h-3.5 w-3.5" />
                  </div>
                  <span>Real-Time All-India Ranking</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-5 w-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
                    <Check className="h-3.5 w-3.5" />
                  </div>
                  <span>Bilingual (हिन्दी & English)</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-5 w-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
                    <Check className="h-3.5 w-3.5" />
                  </div>
                  <span>AI Mistake Vault & Drills</span>
                </div>
              </div>

              {/* Primary Action Buttons */}
              <div className="flex flex-col sm:flex-row items-center gap-3.5 pt-2">
                <Button
                  size="lg"
                  onClick={handleLaunchApp}
                  className="w-full sm:w-auto h-12 px-7 text-sm font-black rounded-2xl bg-gradient-to-r from-brand-600 via-indigo-600 to-brand-700 hover:from-brand-700 hover:to-indigo-800 text-white shadow-xl shadow-brand-500/25 flex items-center justify-center gap-2 border border-brand-500/30"
                >
                  <span>Start Free Mock Test</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>

                <Button
                  variant="secondary"
                  size="lg"
                  onClick={() => navigate('/user/pass')}
                  className="w-full sm:w-auto h-12 px-6 text-sm font-extrabold rounded-2xl bg-white hover:bg-amber-50/80 border border-amber-300 text-amber-900 shadow-xs flex items-center justify-center gap-2"
                >
                  <Zap className="h-4 w-4 text-amber-600" />
                  <span>Test Pass (From ₹49)</span>
                </Button>
              </div>

              {/* Quick Exam Shortcut Pills (Central & All State Categorization) */}
              <div className="pt-2">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                  All Central & State Exam Series:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    'SSC (CGL, CHSL, GD, MTS)',
                    'Railways (NTPC, Group D, ALP)',
                    'Banking (IBPS, SBI, RBI)',
                    'All State Police (SI & Constable)',
                    'All State PSC & Civil Services',
                    'Defence & Paramilitary',
                    'Teaching & State TET'
                  ].map((tag, idx) => (
                    <button
                      key={idx}
                      onClick={() => navigate('/user/tests')}
                      className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-600 hover:border-brand-400 hover:text-brand-700 text-xs font-semibold shadow-2xs transition-colors"
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>

            </div>

            {/* ── RIGHT COLUMN: 3D ISOMETRIC CBT TEST ENGINE HERO VISUAL ── */}
            <div className="lg:col-span-6 relative flex justify-center">
              
              {/* Main Visual Card Container */}
              <div className="relative w-full max-w-[580px] lg:max-w-[620px] rounded-3xl overflow-hidden border-2 border-slate-200/90 shadow-2xl bg-white group">
                
                {/* Official Brand Logo Badge over 3D Hero Visual */}
                <div className="absolute top-3.5 left-3.5 z-20 px-3.5 py-1.5 rounded-2xl bg-white/95 backdrop-blur-md border border-slate-200/90 shadow-lg flex items-center gap-2.5">
                  <img 
                    src="/weblogoexamlyn.webp" 
                    alt="Examlyn" 
                    className="h-6 sm:h-7 w-auto object-contain" 
                  />
                  <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-brand-50 text-brand-700 border border-brand-200">
                    CBT LIVE
                  </span>
                </div>

                <img 
                  src="/images/cbt-3d-hero.jpg" 
                  alt="3D isometric illustration of Indian student boy and girl taking online CBT examination with floating live clock, rank trophy, and question analytics" 
                  className="w-full h-auto object-cover object-center group-hover:scale-102 transition-transform duration-700"
                  loading="eager"
                />

                {/* Bottom Overlay Pill Bar */}
                <div className="absolute bottom-3 left-3 right-3 bg-slate-950/85 backdrop-blur-md px-3.5 py-2 rounded-2xl border border-white/10 flex items-center justify-between text-white text-xs">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="font-bold text-white text-[11px]">Proctored CBT Hall</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-300 text-[11px] font-semibold">
                    <span>⏱️ Timer Sync</span>
                    <span>•</span>
                    <span>🏆 Live AIR</span>
                    <span>•</span>
                    <span>🇮🇳 Dual Language</span>
                  </div>
                </div>
              </div>

              {/* Floating Widget 1: Top-Right Live Clock Badge */}
              <div className="absolute -top-3 -right-2 sm:-right-4 bg-white/95 backdrop-blur-md border border-slate-200 shadow-xl rounded-2xl p-2.5 sm:p-3 flex items-center gap-2.5 animate-fade-in hover:scale-105 transition-transform">
                <div className="h-9 w-9 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
                  <Clock className="h-4 w-4" />
                </div>
                <div>
                  <div className="flex items-center gap-1">
                    <span className="text-xs font-extrabold text-slate-900">Live CBT Clock</span>
                    <span className="px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 text-[9px] font-bold">Active</span>
                  </div>
                  <p className="text-[10px] text-slate-500 font-bold mt-0.5">Time: <span className="font-mono text-emerald-600">00:32:45</span></p>
                </div>
              </div>

              {/* Floating Widget 2: Bottom-Left Rank 1 Trophy */}
              <div className="absolute -bottom-4 -left-2 sm:-left-4 bg-white/95 backdrop-blur-md border border-slate-200 shadow-xl rounded-2xl p-2.5 sm:p-3 flex items-center gap-2.5 animate-fade-in hover:scale-105 transition-transform">
                <div className="h-9 w-9 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
                  <Trophy className="h-4 w-4" />
                </div>
                <div>
                  <span className="text-xs font-black text-slate-900 block">AIR #01 Ranking</span>
                  <p className="text-[10px] text-amber-700 font-bold mt-0.5">99.8%ile • 94.8% Accuracy</p>
                </div>
              </div>

            </div>

          </div>

          {/* ── KEY PLATFORM METRICS STATS BAR (100% DYNAMIC MONGODB DATA) ── */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-6 mt-14 w-full">
            <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 shadow-xs text-center">
              <div className="text-2xl sm:text-3xl font-black text-slate-900">{totalExamsDisplay}</div>
              <div className="text-xs font-semibold text-slate-500 mt-1">Official Exam Streams</div>
            </div>

            <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 shadow-xs text-center">
              <div className="text-2xl sm:text-3xl font-black text-emerald-600">{totalMockTestsDisplay}</div>
              <div className="text-xs font-semibold text-slate-500 mt-1">Full-Length CBT Mocks</div>
            </div>

            <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 shadow-xs text-center">
              <div className="text-2xl sm:text-3xl font-black text-amber-600">{startingPriceDisplay}</div>
              <div className="text-xs font-semibold text-slate-500 mt-1">Affordable Starting Pass</div>
            </div>

            <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 shadow-xs text-center">
              <div className="text-2xl sm:text-3xl font-black text-indigo-600">100%</div>
              <div className="text-xs font-semibold text-slate-500 mt-1">Official Syllabus Aligned</div>
            </div>
          </div>

        </div>
      </section>

      {/* ── 4 CORE ECOSYSTEM PILLARS ── */}
      <section className="py-16 bg-gradient-to-b from-slate-50 to-amber-50/30 border-y border-slate-200/80 w-full">
        <div className="w-full max-w-[1700px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 xl:px-12 2xl:px-16 space-y-10">
          <div className="text-center space-y-2">
            <span className="text-xs font-black uppercase tracking-wider text-brand-600 bg-brand-50 px-3 py-1 rounded-full border border-brand-200">
              Enterprise Learning Suite
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              Engineered for Serious Govt Exam Aspirants
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 max-w-2xl mx-auto font-medium">
              Real-time server-authoritative scoring, instant cut-off prediction, and complete distraction-free CBT test hall interface.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 w-full">
            {/* Pillar 1 */}
            <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs hover:shadow-xl hover:border-brand-300 transition-all space-y-4">
              <div className="h-12 w-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
                <Radio className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Authentic Computer-Based Test Engine</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Standard question palette (Answered, Marked for Review, Visited), bilingual Hindi & English switcher, +2 / -0.50 negative marking, and timer sync.
              </p>
            </div>

            {/* Pillar 2 */}
            <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs hover:shadow-xl hover:border-amber-300 transition-all space-y-4">
              <div className="h-12 w-12 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
                <Trophy className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">All India Live Mega Arena</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Compete in real-time scheduled national mocks with live candidate leaderboards, category-wise expected cut-offs, and instant All India Rank (AIR).
              </p>
            </div>

            {/* Pillar 3 */}
            <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs hover:shadow-xl hover:border-rose-300 transition-all space-y-4">
              <div className="h-12 w-12 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600">
                <RotateCcw className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">AI Mistake Notebook Vault</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Every wrong answer is automatically cataloged with step-by-step explanations. Take 1-click re-tests on past mistakes to guarantee mastery.
              </p>
            </div>

            {/* Pillar 4 */}
            <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs hover:shadow-xl hover:border-indigo-300 transition-all space-y-4">
              <div className="h-12 w-12 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600">
                <Globe2 className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Daily News & 10-Min Speed Drill</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Curated national & international news capsules in Hindi & English, paired with a daily 10-question high-yield current affairs speed quiz.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── EXAM CATEGORIES SHOWCASE ── */}
      <section className="py-16 w-full">
        <div className="w-full max-w-[1700px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 xl:px-12 2xl:px-16 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span className="text-xs font-black uppercase tracking-wider text-amber-700 bg-amber-50 px-3 py-1 rounded-full border border-amber-200">
                Complete Exam Coverage
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-2">
                Supported Government Examinations
              </h2>
            </div>
            <button
              onClick={() => navigate('/user/exams')}
              className="text-xs font-bold text-brand-600 hover:text-brand-700 flex items-center gap-1"
            >
              <span>View All Exams & Syllabi</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 w-full">
            {[
              { title: 'SSC (CGL, CHSL, GD, MTS)', desc: 'Full Mocks & Speed Drills', count: '120+ Tests', tag: 'Central' },
              { title: 'Railways (NTPC, Group D, ALP)', desc: 'General Science & Reasoning', count: '95+ Tests', tag: 'Railway' },
              { title: 'Banking & Insurance (IBPS, SBI)', desc: 'Quant, Puzzles & DI', count: '85+ Tests', tag: 'Banking' },
              { title: 'All State Police (SI & Constable)', desc: 'Law, GK & Mental Aptitude', count: '75+ Tests', tag: 'Police' },
              { title: 'All State PSC & Civil Services', desc: 'GS Papers, Prelims & Mains', count: '60+ Tests', tag: 'State PSC' },
              { title: 'Teaching, CTET & State TET / CET', desc: 'Child Pedagogy & GS', count: '55+ Tests', tag: 'Teaching' },
            ].map((exam, idx) => (
              <div
                key={idx}
                onClick={() => navigate('/user/tests')}
                className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs hover:shadow-lg hover:border-brand-400 cursor-pointer transition-all space-y-2.5 group flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-slate-100 text-slate-700">
                      {exam.tag}
                    </span>
                    <span className="text-xs font-extrabold text-emerald-600">{exam.count}</span>
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 group-hover:text-brand-600 transition-colors mt-2">
                    {exam.title}
                  </h4>
                  <p className="text-[11px] text-slate-500 leading-relaxed mt-1">
                    {exam.desc}
                  </p>
                </div>
                <span className="text-[10px] font-bold text-indigo-600 group-hover:underline flex items-center gap-1 mt-2">
                  Explore Mocks <ChevronRight className="h-3 w-3" />
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── 100% GENUINE CANDIDATE REVIEWS (MODERATED & VERIFIED BY SUPERADMIN) ── */}
      {verifiedReviews.length > 0 && (
        <section className="py-16 bg-slate-900 text-white w-full border-t border-b border-slate-800">
          <div className="w-full max-w-[1700px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 xl:px-12 2xl:px-16 space-y-10">
            
            <div className="text-center space-y-3 max-w-3xl mx-auto">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/30 text-xs font-bold">
                <Star className="w-3.5 h-3.5 fill-amber-400" /> Verified Aspirant Experiences
              </div>
              <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white">
                Trusted by Serious Candidates Across India
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed font-medium">
                Real feedback from candidates practicing on our CBT examination engine and offline printable OMR test series.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 w-full">
              {verifiedReviews.map((rev: any) => (
                <div
                  key={rev._id}
                  className="p-6 rounded-3xl bg-slate-950 border border-slate-800 hover:border-brand-500/50 shadow-lg hover:shadow-xl transition-all space-y-4 flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-0.5">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={`w-3.5 h-3.5 ${
                              i < rev.rating
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-slate-800'
                            }`}
                          />
                        ))}
                      </div>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
                        <CheckCircle2 className="w-2.5 h-2.5" /> Verified
                      </span>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed italic">
                      "{rev.comment}"
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between">
                    <div>
                      <div className="font-bold text-white text-xs">{rev.userName}</div>
                      <div className="text-[11px] text-brand-400 font-semibold">{rev.targetExam}</div>
                    </div>
                    <span className="text-[10px] text-slate-500 font-medium">{rev.state}</span>
                  </div>
                </div>
              ))}
            </div>

          </div>
        </section>
      )}

      {/* ── TEST PASS PRICING BANNER ── */}
      <section className="py-16 bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 text-slate-950 w-full shadow-inner">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-6">
          <span className="px-3.5 py-1 rounded-full bg-slate-950 text-amber-300 text-xs font-black uppercase tracking-wider shadow-sm">
            ⚡ Examlyn Test Pass Starting at ₹49
          </span>
          <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-950">
            Unlimited Mock Tests at Candidate-Friendly Pricing
          </h2>
          <p className="text-xs sm:text-sm text-amber-950/80 max-w-2xl mx-auto font-semibold">
            Get complete access to all test series, chapter sectionals, previous year question papers, and national leaderboard rankings.
          </p>

          <div className="pt-2">
            <Button
              size="lg"
              onClick={() => navigate('/user/pass')}
              className="h-12 px-8 text-sm font-black rounded-2xl bg-slate-950 hover:bg-slate-900 text-white shadow-xl shadow-slate-950/30 border border-slate-800"
            >
              ⚡ View Test Pass Plans (₹49 / ₹79 / ₹99)
            </Button>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────
          ENTERPRISE COMPREHENSIVE DARK FOOTER (SLEEK & BALANCED MARGINS)
      ───────────────────────────────────────────────────────────── */}
      <PublicFooter />

      <AuthModal />
    </div>
  );
};
