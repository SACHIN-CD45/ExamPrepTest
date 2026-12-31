import React from 'react';
import {
  FileText,
  Trophy,
  BarChart3,
  BookOpen,
  ArrowRight,
} from 'lucide-react';
import { triggerHaptic } from '../../lib/utils';
import { useStore } from '../../store/useStore';

interface WelcomeStepProps {
  onNext: () => void;
}

export const WelcomeStep: React.FC<WelcomeStepProps> = ({ onNext }) => {
  const { openAuthModal } = useStore();

  const features = [
    {
      title: 'Timed CBT Mocks',
      subtitle: 'Real exam-hall timer, palette & bilingual switching.',
      icon: <FileText className="h-4 w-4 text-brand-700 dark:text-brand-400" />,
    },
    {
      title: 'Video Batches',
      subtitle: 'Chapter-wise classes & PDF notes synced live.',
      icon: <BookOpen className="h-4 w-4 text-brand-700 dark:text-brand-400" />,
    },
    {
      title: 'All-India Ranking',
      subtitle: 'Live tests with instant percentile & cutoff stats.',
      icon: <Trophy className="h-4 w-4 text-amber-600 dark:text-amber-400" />,
    },
    {
      title: 'Mistake Review',
      subtitle: 'Auto-saved wrong answers for targeted re-attempts.',
      icon: <BarChart3 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />,
    },
  ];

  return (
    <div className="flex-1 flex flex-col justify-between animate-fade-in w-full max-w-2xl mx-auto py-2 gap-5">
      {/* Official Welcome Hero Image */}
      <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 aspect-[16/9]">
        <img
          src="/images/hero-edtech-aspirants.jpg"
          alt="Students preparing for exams on Examlyn"
          className="w-full h-full object-cover"
          loading="eager"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#041D3D]/85 via-[#041D3D]/20 to-transparent" />
        <div className="absolute bottom-3.5 left-4 right-4 flex items-end justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <img
              src="/examlyn-icon-192.png"
              alt="Examlyn"
              className="w-9 h-9 rounded-lg border border-white/25 object-cover shrink-0"
            />
            <div>
              <h1 className="text-lg sm:text-xl font-bold text-white leading-tight">
                Welcome to Examlyn
              </h1>
              <p className="text-[11px] sm:text-xs text-slate-200">
                School Boards, Police, SSC, Railways &amp; Banking
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Clean 2x2 Feature Grid */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
        {features.map((item) => (
          <div
            key={item.title}
            className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-1.5"
          >
            <div className="w-8 h-8 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center">
              {item.icon}
            </div>
            <h3 className="text-[13px] font-semibold text-slate-900 dark:text-white leading-snug">
              {item.title}
            </h3>
            <p className="text-[11.5px] text-slate-500 dark:text-slate-400 leading-relaxed">
              {item.subtitle}
            </p>
          </div>
        ))}
      </div>

      {/* Primary Action */}
      <div className="space-y-2.5">
        <button
          type="button"
          onClick={() => {
            triggerHaptic('medium');
            onNext();
          }}
          className="w-full h-12 rounded-xl bg-brand-700 hover:bg-brand-800 text-white font-semibold text-sm active:scale-[0.99] transition-colors flex items-center justify-center gap-2 cursor-pointer"
        >
          <span>Choose Your Target Goal</span>
          <ArrowRight className="h-4 w-4" />
        </button>

        <div className="text-center text-xs text-slate-500 dark:text-slate-400 font-medium">
          Already have an account?{' '}
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              openAuthModal();
            }}
            className="font-semibold text-brand-700 dark:text-brand-400 hover:underline cursor-pointer"
          >
            Sign In
          </button>
        </div>
      </div>
    </div>
  );
};
