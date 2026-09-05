import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Sparkles, 
  ShieldCheck, 
  Trophy, 
  CheckCircle2, 
  ArrowRight, 
  ChevronRight, 
  Zap, 
  Radio,
  RotateCcw,
  FileText,
  GraduationCap,
  Target,
  Building2,
  Train,
  Landmark,
  School,
  Award,
  PlayCircle
} from 'lucide-react';
import { useStore } from '../../store/useStore';
import { Button } from '../../components/ui';
import { triggerHaptic } from '../../lib/utils';
import { AuthModal } from '../../components/Auth/AuthModal';

export const WelcomeScreen: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated, openAuthModal, user, setUser, targetGoal, setTargetGoal } = useStore();
  const [activeSlide, setActiveSlide] = useState(0);
  const [selectedGoal, setSelectedGoal] = useState(targetGoal?.examId !== 'all' ? targetGoal.examName : 'Banking SBI / IBPS PO');

  const slides = [
    {
      id: 'cbt',
      badge: '🎯 100% CBT PATTERN SIMULATION',
      badgeColor: 'bg-brand-500/20 text-brand-300 border-brand-500/30',
      title: '500+ Sectional & Full Mocks',
      subtitle: 'Experience authentic computer-based testing with official countdown timer, question palette, and bilingual Hindi & English questions.',
      icon: <FileText className="h-6 w-6 text-brand-400" />,
      features: ['Sectional timing & jumping', 'Negative marking (+2 / -0.50)', 'Official examination blueprint standards']
    },
    {
      id: 'ranks',
      badge: '🏆 NATIONAL LIVE ARENA',
      badgeColor: 'bg-rose-500/20 text-rose-300 border-rose-500/30',
      title: 'All India Live Arena & AIR',
      subtitle: 'Compete live with dedicated aspirants across India in scheduled time windows. Get instant All India Rank and percentile scorecards.',
      icon: <Radio className="h-6 w-6 text-rose-400 animate-pulse" />,
      features: ['Real-time national leaderboard', 'Zero fake ranks (MongoDB telemetry)', 'Live candidate attempts']
    },
    {
      id: 'mistakes',
      badge: '🧠 ERROR ELIMINATOR',
      badgeColor: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
      title: 'AI Mistake Vault & Notes',
      subtitle: 'Turn your wrong answers into top scores. Automatic mistake bookmarking + daily bilingual current affairs speed drills in 10 minutes.',
      icon: <RotateCcw className="h-6 w-6 text-purple-400" />,
      features: ['Auto-saved mistake questions', '1-Click re-test on weak topics', 'Targeted concept explanations']
    },
    {
      id: 'pass',
      badge: '⚡ AFFORDABLE TEST PASS',
      badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
      title: 'Examlyn Pass from ₹49',
      subtitle: 'Unlock 260+ full mock series, All India live arena tests, bilingual trick solutions, and high-yield formula capsules.',
      icon: <Zap className="h-6 w-6 text-amber-400" />,
      features: ['Unlimited 260+ mock tests', 'All India live arena access', 'Formula capsules & GK notes']
    }
  ];

  const goalOptions = [
    { name: 'SSC CGL 2026', cat: 'Central Govt', icon: <Building2 className="h-4 w-4 text-purple-400" /> },
    { name: 'Railway RRB NTPC', cat: 'Railways', icon: <Train className="h-4 w-4 text-rose-400" /> },
    { name: 'Banking SBI / IBPS PO', cat: 'Banking', icon: <Landmark className="h-4 w-4 text-emerald-400" /> },
    { name: 'UP Police Constable', cat: 'Defence', icon: <ShieldCheck className="h-4 w-4 text-teal-400" /> },
    { name: 'State PSC Exams', cat: 'Civil Services', icon: <Award className="h-4 w-4 text-amber-400" /> },
    { name: 'CBSE / School 9-12', cat: 'Boards', icon: <School className="h-4 w-4 text-indigo-400" /> }
  ];

  const handleSkipToHome = () => {
    triggerHaptic('light');
    localStorage.setItem('examlyn_seen_welcome', 'true');
    localStorage.setItem('examlyn_onboarding_completed', 'true');
    navigate('/user/home');
  };

  const handleGetStarted = () => {
    triggerHaptic('medium');
    localStorage.setItem('examlyn_seen_welcome', 'true');
    if (selectedGoal) {
      setUser({ targetExams: [selectedGoal] });
      setTargetGoal(selectedGoal.toLowerCase().replace(/[^a-z0-9]/g, '_'), selectedGoal, 'All India');
    }
    navigate('/user/home');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0a0c1e] via-[#0f1230] to-[#080917] text-white flex flex-col justify-between p-4 sm:p-6 lg:p-10 relative overflow-hidden select-none w-full">
      {/* Background glow accents */}
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-brand-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none" />

      {/* ── TOP HEADER / NAV BAR ── */}
      <div className="relative z-10 flex items-center justify-between w-full max-w-7xl mx-auto pt-safe">
        <div className="flex items-center gap-3">
          <img 
            src="/mobileappexamlyn.webp" 
            alt="Examlyn Mobile App" 
            className="h-11 sm:h-13 w-auto object-contain" 
          />
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {!isAuthenticated && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                openAuthModal();
              }}
              className="px-4 py-2 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 hover:text-white transition-all cursor-pointer shadow-xs"
            >
              Sign In
            </button>
          )}

          <button
            type="button"
            onClick={handleSkipToHome}
            className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-xs font-black text-white transition-all flex items-center gap-1.5 active:scale-95 shadow-md shadow-brand-600/20 cursor-pointer"
          >
            <span>Explore Dashboard</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* ── ENTERPRISE RESPONSIVE SHOWCASE GRID (Desktop: 2-Column, Mobile: Stacked) ── */}
      <div className="relative z-10 my-auto py-6 sm:py-8 w-full max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          
          {/* LEFT COLUMN: HERO VALUE PROPOSITION (lg:col-span-7) */}
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-500/15 border border-brand-500/30 text-brand-300 text-xs font-black uppercase tracking-wider">
                <Sparkles className="h-3.5 w-3.5" />
                <span>100% Authentic National Blueprint Standards</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-tight">
                Ace Your Exams with <br />
                <span className="bg-gradient-to-r from-brand-400 via-indigo-300 to-purple-400 bg-clip-text text-transparent">
                  Real Computer-Based Tests
                </span>
              </h1>

              <p className="text-sm sm:text-base text-indigo-200/80 leading-relaxed max-w-xl">
                Master All Central Government Exams (SSC, Railways, Banking) & All State Government Exams (Police, State PSC, TET) with live All India rankings, AI mistake analytics, and verified bilingual solutions.
              </p>
            </div>

            {/* 4 Interactive Slide Tabs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
              {slides.map((s, idx) => {
                const isActive = activeSlide === idx;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      setActiveSlide(idx);
                    }}
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                      isActive
                        ? 'bg-brand-600/30 border-brand-400 shadow-lg shadow-brand-500/20 ring-2 ring-brand-500/30'
                        : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="p-2 rounded-xl bg-slate-800/80 w-fit mb-2">
                      {s.icon}
                    </div>
                    <p className={`text-xs font-black leading-tight ${isActive ? 'text-white' : 'text-slate-300'}`}>
                      {s.title.split('&')[0]}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Active Slide Feature Showcase Card */}
            <div className="p-5 sm:p-6 rounded-3xl bg-slate-900/80 border border-slate-800 shadow-xl space-y-3">
              <div className="flex items-center justify-between">
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${slides[activeSlide].badgeColor}`}>
                  {slides[activeSlide].badge}
                </span>
                <span className="text-xs text-slate-400 font-mono">0{activeSlide + 1} / 04</span>
              </div>

              <h3 className="text-base sm:text-lg font-black text-white">
                {slides[activeSlide].title}
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {slides[activeSlide].subtitle}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-800/80">
                {slides[activeSlide].features.map((feat, idx) => (
                  <div key={idx} className="flex items-center gap-1.5 text-xs text-emerald-300 font-bold">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    <span className="truncate">{feat}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Live Trust Metrics Bar */}
            <div className="grid grid-cols-3 gap-3 p-3 rounded-2xl bg-white/5 border border-white/10 text-center font-mono">
              <div>
                <p className="text-base sm:text-lg font-black text-white">500+</p>
                <p className="text-[10px] text-indigo-300 font-sans font-bold">Official Mocks</p>
              </div>
              <div>
                <p className="text-base sm:text-lg font-black text-emerald-400">100% Real</p>
                <p className="text-[10px] text-indigo-300 font-sans font-bold">AIR Telemetry</p>
              </div>
              <div>
                <p className="text-base sm:text-lg font-black text-amber-400">₹49 / Mo</p>
                <p className="text-[10px] text-indigo-300 font-sans font-bold">Pro Test Pass</p>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: INTERACTIVE GOAL LAUNCHPAD (lg:col-span-5) */}
          <div className="lg:col-span-5">
            <div className="p-6 sm:p-7 rounded-3xl bg-slate-900/90 border border-slate-800 shadow-2xl space-y-5 backdrop-blur-xl">
              <div className="space-y-1">
                <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-brand-500/20 text-brand-300 border border-brand-500/30">
                  🎯 Quick Goal Launchpad
                </span>
                <h3 className="text-lg font-black text-white pt-1">
                  Select Your Exam & Start Instantly
                </h3>
                <p className="text-xs text-slate-400">
                  Personalize your dashboard with one click.
                </p>
              </div>

              {/* Goal Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {goalOptions.map((goal) => {
                  const isSelected = selectedGoal === goal.name;
                  return (
                    <button
                      key={goal.name}
                      type="button"
                      onClick={() => {
                        triggerHaptic('light');
                        setSelectedGoal(goal.name);
                      }}
                      className={`p-3 rounded-2xl border text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-brand-600/30 border-brand-400 shadow-xs ring-2 ring-brand-500/30'
                          : 'bg-slate-800/60 border-slate-700/80 hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="p-1.5 rounded-lg bg-slate-800 shrink-0">
                          {goal.icon}
                        </div>
                        <div className="min-w-0">
                          <p className={`text-xs font-bold truncate ${isSelected ? 'text-brand-300' : 'text-slate-200'}`}>
                            {goal.name}
                          </p>
                          <span className="text-[9px] text-slate-400 block">{goal.cat}</span>
                        </div>
                      </div>

                      {isSelected && (
                        <div className="h-4 w-4 rounded-full bg-brand-500 text-white flex items-center justify-center text-[10px] font-bold shrink-0">
                          ✓
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Primary Action Launch Button */}
              <div className="space-y-3 pt-2">
                <button
                  type="button"
                  onClick={handleGetStarted}
                  className="w-full h-12 rounded-2xl bg-gradient-to-r from-brand-500 via-indigo-600 to-purple-600 hover:from-brand-600 hover:to-purple-700 text-white font-black text-sm shadow-xl shadow-brand-500/25 active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <PlayCircle className="h-4 w-4 fill-current" />
                  <span>Start Practicing ({selectedGoal})</span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
                  <span>✓ 100% Free Guest Mode</span>
                  <span>✓ No Credit Card Required</span>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Bottom Footer Note */}
      <div className="relative z-10 text-center text-[11px] text-slate-500 w-full max-w-7xl mx-auto border-t border-slate-900 pt-4">
        © 2026 Examlyn Enterprise. All Indian Recruitment Exams & Boards Simulated to Official Standards.
      </div>

      <AuthModal />
    </div>
  );
};
