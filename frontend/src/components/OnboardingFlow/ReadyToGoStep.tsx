import React from 'react';
import { 
  Rocket, 
  Sparkles, 
  Check, 
  ArrowRight,
  Target,
  Trophy,
  CheckCircle2,
  Zap
} from 'lucide-react';
import { triggerHaptic } from '../../lib/utils';
import { useStore } from '../../store/useStore';

interface ReadyToGoStepProps {
  onGoHome: () => void;
}

export const ReadyToGoStep: React.FC<ReadyToGoStepProps> = ({ onGoHome }) => {
  const { user, targetGoal } = useStore();

  const nextSteps = [
    { title: 'Attempt 1 Free Diagnostic Mock', desc: 'Find your baseline All India Rank & accuracy' },
    { title: 'Explore 500+ Official Exam Series', desc: 'Sectional drills with standard marking scheme' },
    { title: 'Review Mistakes in AI Notebook', desc: 'Eliminate wrong questions with 1-click drills' }
  ];

  return (
    <div className="flex-1 flex flex-col justify-between animate-fade-in w-full max-w-2xl mx-auto py-2">
      {/* Top Hero Rocket Illustration */}
      <div className="flex flex-col items-center text-center space-y-3 pt-2">
        <div className="relative">
          <div className="absolute -inset-4 bg-indigo-500/20 rounded-full blur-2xl animate-pulse" />
          <div className="relative h-24 w-24 rounded-3xl bg-gradient-to-tr from-indigo-600 via-brand-600 to-purple-600 flex items-center justify-center text-white shadow-2xl shadow-brand-500/30">
            <Rocket className="h-12 w-12 animate-bounce" />
            <Sparkles className="absolute -top-1 -right-1 h-6 w-6 text-amber-400" />
          </div>
        </div>

        <div className="space-y-1">
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight flex items-center justify-center gap-2">
            <span>You're All Set!</span>
            <span>🎉</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium max-w-md">
            Your personalized dashboard is calibrated for <strong className="text-brand-600 dark:text-brand-400">{targetGoal?.examId !== 'all' ? targetGoal?.examName : (user?.targetExams?.[0] || 'Your Chosen Examination')}</strong>.
          </p>
        </div>
      </div>

      {/* "What's Next?" Cards */}
      <div className="p-5 rounded-3xl bg-slate-50 dark:bg-slate-850/70 border border-slate-200/80 dark:border-slate-800/80 shadow-xs space-y-3 my-5">
        <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
          <Zap className="h-3.5 w-3.5 text-brand-500" />
          Recommended Next Steps
        </h3>

        <div className="space-y-2.5">
          {nextSteps.map((step, idx) => (
            <div key={idx} className="flex items-start gap-3 text-xs">
              <div className="h-5 w-5 rounded-full bg-brand-500/10 text-brand-600 dark:text-brand-400 flex items-center justify-center shrink-0 font-black text-[10px] mt-0.5">
                {idx + 1}
              </div>
              <div>
                <p className="font-bold text-slate-900 dark:text-white">{step.title}</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">{step.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Primary Button */}
      <div className="space-y-3 pt-2">
        <button
          type="button"
          onClick={() => {
            triggerHaptic('heavy');
            onGoHome();
          }}
          className="w-full h-12 rounded-2xl bg-gradient-to-r from-brand-600 via-indigo-600 to-purple-600 hover:from-brand-700 hover:to-purple-700 text-white font-black text-sm shadow-lg shadow-brand-500/25 active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer"
        >
          <span>Enter Candidate Dashboard</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
