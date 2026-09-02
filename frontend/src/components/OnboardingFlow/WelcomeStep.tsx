import React from 'react';
import { 
  FileText, 
  Trophy, 
  BarChart3, 
  BookOpen, 
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Zap,
  Target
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
      title: '500+ Full CBT Mocks',
      subtitle: '100% authentic CBT interface with sectional timers and bilingual questions.',
      tag: 'Official CBT',
      tagColor: 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60',
      icon: <FileText className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />,
      iconBg: 'bg-indigo-500/10 border-indigo-500/20'
    },
    {
      title: 'All India Live Arena',
      subtitle: 'Compete in scheduled national tests and get real AIR rank and percentile.',
      tag: 'AIR Telemetry',
      tagColor: 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/60',
      icon: <Trophy className="h-5 w-5 text-rose-500" />,
      iconBg: 'bg-rose-500/10 border-rose-500/20'
    },
    {
      title: 'AI Mistake Vault',
      subtitle: 'Auto-bookmarks incorrect questions with 1-click targeted concept drills.',
      tag: 'Smart Drill',
      tagColor: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60',
      icon: <BarChart3 className="h-5 w-5 text-emerald-500" />,
      iconBg: 'bg-emerald-500/10 border-emerald-500/20'
    },
    {
      title: 'Formulas & Daily Capsule',
      subtitle: 'High-yield revision notes, PYQs, and daily 10-minute bilingual current affairs.',
      tag: 'Bilingual',
      tagColor: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60',
      icon: <BookOpen className="h-5 w-5 text-amber-500" />,
      iconBg: 'bg-amber-500/10 border-amber-500/20'
    }
  ];

  return (
    <div className="flex-1 flex flex-col justify-between animate-fade-in w-full max-w-2xl mx-auto py-2">
      {/* Top Header & Branding */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-500/10 text-brand-600 dark:text-brand-400 text-[11px] font-extrabold border border-brand-500/20">
          <Sparkles className="h-3.5 w-3.5" />
          <span>India's Most Intelligent Exam Preparation Platform</span>
        </div>
        
        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-slate-900 dark:text-white leading-tight">
          Welcome to <span className="bg-gradient-to-r from-brand-600 via-indigo-600 to-purple-600 bg-clip-text text-transparent">Examlyn</span>
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium max-w-lg mx-auto leading-relaxed">
          Master Central Govt, Banking, Police, State PSC & School Boards with authentic computer-based testing.
        </p>
      </div>

      {/* 2x2 Feature Grid (Responsive on Tablet/Desktop) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 my-6">
        {features.map((item, idx) => (
          <div
            key={idx}
            className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-850/70 border border-slate-200/80 dark:border-slate-800/80 hover:border-brand-500/40 hover:shadow-md transition-all flex flex-col justify-between space-y-2 group cursor-default"
          >
            <div className="flex items-center justify-between">
              <div className={`p-2.5 rounded-xl border ${item.iconBg} shrink-0 group-hover:scale-105 transition-transform`}>
                {item.icon}
              </div>
              <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md ${item.tagColor}`}>
                {item.tag}
              </span>
            </div>

            <div>
              <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white leading-snug">
                {item.title}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                {item.subtitle}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Bottom CTA & Sign In Link */}
      <div className="space-y-3 pt-2">
        <button
          type="button"
          onClick={() => {
            triggerHaptic('medium');
            onNext();
          }}
          className="w-full h-12 rounded-2xl bg-gradient-to-r from-brand-600 via-indigo-600 to-purple-600 hover:from-brand-700 hover:to-purple-700 text-white font-black text-sm shadow-lg shadow-brand-500/25 active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer"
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
            className="font-bold text-brand-600 dark:text-brand-400 hover:underline cursor-pointer"
          >
            Sign In with OTP / Email
          </button>
        </div>
      </div>
    </div>
  );
};
