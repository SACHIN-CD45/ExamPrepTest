import React, { useState, useRef } from 'react';
import { 
  FileText, 
  Radio, 
  RotateCcw, 
  Zap, 
  ArrowRight, 
  Check, 
  Sparkles, 
  ShieldCheck, 
  Trophy, 
  ChevronRight,
  GraduationCap,
  Target
} from 'lucide-react';
import { useStore } from '../../store/useStore';
import { triggerHaptic } from '../../lib/utils';

interface OnboardingModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({ isOpen, onClose }) => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [selectedGoal, setSelectedGoal] = useState<string>('SSC CGL 2026');
  const touchStartX = useRef<number | null>(null);
  const { user, setUser } = useStore();

  if (!isOpen) return null;

  const slides = [
    {
      badge: '🎯 100% CBT PATTERN SIMULATION',
      badgeColor: 'bg-brand-500/10 text-brand-600 dark:text-brand-400 border-brand-500/20',
      title: '500+ Sectional & Full Mocks',
      subtitle: 'Experience the authentic official computer-based test layout with real countdown timers, question palette, and negative marking (+2 / -0.50).',
      icon: <FileText className="h-12 w-12 text-brand-500" />,
      bgGradient: 'from-brand-500/15 via-indigo-500/10 to-transparent',
      highlights: ['Official CBT Exam Interface', 'Bilingual Hindi & English Questions', 'Sectional Timing & Jumping']
    },
    {
      badge: '🏆 NATIONAL LIVE ARENA',
      badgeColor: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
      title: 'Real Live Mocks & AIR Ranking',
      subtitle: 'Compete in nationwide live scheduled test windows with candidates across India. Get instant All India Rank and category-wise cut-off predictions.',
      icon: <Radio className="h-12 w-12 text-rose-500 animate-pulse" />,
      bgGradient: 'from-rose-500/15 via-amber-500/10 to-transparent',
      highlights: ['Scheduled Real-Time Windows', 'Zero Fake Ranks - MongoDB Telemetry', 'National Percentile & Scorecards']
    },
    {
      badge: '🧠 ERROR ELIMINATOR',
      badgeColor: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20',
      title: 'AI Mistake Notebook Vault',
      subtitle: 'Every question you answer incorrectly is automatically preserved in your private Mistake Vault for 1-click re-attempts to achieve 100% mastery.',
      icon: <RotateCcw className="h-12 w-12 text-purple-500" />,
      bgGradient: 'from-purple-500/15 via-pink-500/10 to-transparent',
      highlights: ['Automatic Mistake Auto-Saving', 'Targeted Re-Attempt Mode', 'Concept & Trick Explanations']
    },
    {
      badge: '⚡ AFFORDABLE EXAM PASS',
      badgeColor: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
      title: 'Examlyn Pass Starting @ ₹49',
      subtitle: 'Unlock unlimited access to 260+ mock tests, daily speed drills, formula revision capsules, and AI performance weakness analysis.',
      icon: <Zap className="h-12 w-12 text-amber-500" />,
      bgGradient: 'from-amber-500/15 via-emerald-500/10 to-transparent',
      highlights: ['260+ Full Mock Series', 'All India Live Arena Access', 'Formula Capsules & GK Notes']
    },
    {
      badge: '🎓 ASPIRANT PERSONALIZATION',
      badgeColor: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
      title: 'Select Your Target Goal',
      subtitle: 'Personalize your dashboard and test recommendations according to your upcoming recruitment exam.',
      icon: <GraduationCap className="h-12 w-12 text-emerald-500" />,
      bgGradient: 'from-emerald-500/15 via-teal-500/10 to-transparent',
      highlights: ['Customized Test Series & Mocks', 'Daily Habit Drills for Your Syllabus', 'Real-time Rank Comparison']
    }
  ];

  const goalOptions = [
    'SSC CGL 2026',
    'Railway RRB NTPC',
    'Banking SBI / IBPS PO',
    'UP Police Constable',
    'SSC CHSL 10+2',
    'State PSC Exams'
  ];

  const handleNext = () => {
    triggerHaptic('light');
    if (currentSlide < slides.length - 1) {
      setCurrentSlide(prev => prev + 1);
    } else {
      handleFinish();
    }
  };

  const handleFinish = () => {
    triggerHaptic('medium');
    localStorage.setItem('examlyn_onboarding_completed', 'true');
    if (user && selectedGoal) {
      setUser({ targetExams: [selectedGoal] });
    }
    onClose();
  };

  const handleSkip = () => {
    triggerHaptic('light');
    localStorage.setItem('examlyn_onboarding_completed', 'true');
    onClose();
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const diffX = touchStartX.current - e.changedTouches[0].clientX;
    if (diffX > 50) {
      // Swiped left -> Next
      if (currentSlide < slides.length - 1) {
        triggerHaptic('light');
        setCurrentSlide(prev => prev + 1);
      }
    } else if (diffX < -50) {
      // Swiped right -> Prev
      if (currentSlide > 0) {
        triggerHaptic('light');
        setCurrentSlide(prev => prev - 1);
      }
    }
    touchStartX.current = null;
  };

  const slide = slides[currentSlide];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/85 backdrop-blur-lg animate-fade-in">
      <div 
        className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] animate-scale-up"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {/* ── TOP HEADER: Logo + Slide Step indicator + Skip ── */}
        <div className="p-4 sm:p-5 flex items-center justify-between border-b border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-xl bg-gradient-to-tr from-brand-600 to-indigo-600 flex items-center justify-center text-white shadow-xs">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <div className="font-extrabold text-sm tracking-tight text-slate-900 dark:text-white flex items-center gap-1.5 leading-tight">
                Examlyn <span className="text-[9px] px-1.5 py-0.2 rounded bg-brand-500 text-white font-bold">PRO</span>
              </div>
              <span className="text-[10px] text-slate-400 font-mono">Step {currentSlide + 1} of 5</span>
            </div>
          </div>

          <button
            onClick={handleSkip}
            className="text-xs font-bold text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 px-3 py-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            Skip Intro
          </button>
        </div>

        {/* ── MAIN SLIDE CONTENT ── */}
        <div className="p-6 sm:p-8 flex-1 overflow-y-auto space-y-6">
          
          {/* Visual Hero Area */}
          <div className={`relative overflow-hidden rounded-3xl p-6 bg-gradient-to-br ${slide.bgGradient} border border-slate-200/60 dark:border-slate-800 flex flex-col items-center justify-center text-center min-h-[150px]`}>
            <div className="p-4 rounded-2xl bg-white/80 dark:bg-slate-800/80 shadow-md backdrop-blur-md mb-2">
              {slide.icon}
            </div>
            <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border ${slide.badgeColor}`}>
              {slide.badge}
            </span>
          </div>

          {/* Text Information */}
          <div className="space-y-1.5 text-center sm:text-left">
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              {slide.title}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {slide.subtitle}
            </p>
          </div>

          {/* Slide Highlights or Goal Picker */}
          {currentSlide < 4 ? (
            <div className="space-y-2">
              {slide.highlights.map((h, i) => (
                <div key={i} className="flex items-center gap-2.5 text-xs font-bold text-slate-700 dark:text-slate-200">
                  <div className="h-5 w-5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <Check className="h-3.5 w-3.5" />
                  </div>
                  <span>{h}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-2.5">
              <label className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <Target className="h-4 w-4 text-brand-500" />
                Select Your Dream Exam:
              </label>
              <div className="grid grid-cols-2 gap-2">
                {goalOptions.map((goal) => (
                  <button
                    key={goal}
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      setSelectedGoal(goal);
                    }}
                    className={`p-2.5 rounded-xl border text-xs font-bold text-left transition-all ${
                      selectedGoal === goal
                        ? 'bg-brand-50 dark:bg-brand-950/60 border-brand-500 text-brand-600 dark:text-brand-400 shadow-xs'
                        : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-400'
                    }`}
                  >
                    {goal}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ── BOTTOM CONTROLS (Dots + Next/Finish) ── */}
        <div className="p-4 sm:p-6 bg-slate-50 dark:bg-slate-950 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
          {/* Slide Progress Dots (5 Dots) */}
          <div className="flex items-center gap-1.5">
            {slides.map((_, i) => (
              <button
                key={i}
                onClick={() => {
                  triggerHaptic('light');
                  setCurrentSlide(i);
                }}
                className={`h-2 rounded-full transition-all ${
                  i === currentSlide 
                    ? 'w-6 bg-brand-600 dark:bg-brand-400' 
                    : 'w-2 bg-slate-300 dark:bg-slate-700 hover:bg-slate-400'
                }`}
                aria-label={`Go to slide ${i + 1}`}
              />
            ))}
          </div>

          {/* Action Button */}
          <button
            onClick={handleNext}
            className="py-3 px-6 rounded-2xl bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-700 hover:to-indigo-700 text-white font-black text-xs sm:text-sm shadow-md shadow-brand-500/20 active:scale-98 transition-all flex items-center gap-2"
          >
            <span>{currentSlide === 4 ? 'Start Practicing 🚀' : 'Next'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
