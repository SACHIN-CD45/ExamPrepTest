import React from 'react';
import { 
  Bell, 
  BarChart3, 
  Clock, 
  Sparkles, 
  ArrowRight,
  ShieldCheck,
  CheckCircle2
} from 'lucide-react';
import { triggerHaptic } from '../../lib/utils';

interface NotificationStepProps {
  onEnable: () => void;
  onSkip: () => void;
}

export const NotificationStep: React.FC<NotificationStepProps> = ({
  onEnable,
  onSkip
}) => {
  const alerts = [
    {
      title: 'National Live Test Arenas',
      subtitle: 'Instant alerts before time-window closes so you never miss an All India Rank.',
      icon: <Bell className="h-5 w-5 text-purple-600 dark:text-purple-400" />,
      bg: 'bg-purple-500/10 border-purple-500/20'
    },
    {
      title: 'Real-Time Rank & Scorecards',
      subtitle: 'Get notified as soon as national scorecards and topper cutoffs are calculated.',
      icon: <BarChart3 className="h-5 w-5 text-emerald-500" />,
      bg: 'bg-emerald-500/10 border-emerald-500/20'
    },
    {
      title: 'Daily 10-Min Speed Drill',
      subtitle: 'Gentle morning reminder to complete your daily quiz and maintain exam streak.',
      icon: <Clock className="h-5 w-5 text-amber-500" />,
      bg: 'bg-amber-500/10 border-amber-500/20'
    }
  ];

  const handleEnable = () => {
    triggerHaptic('medium');
    if ('Notification' in window && Notification.permission !== 'granted') {
      Notification.requestPermission().catch(() => {});
    }
    onEnable();
  };

  return (
    <div className="flex-1 flex flex-col justify-between animate-fade-in w-full max-w-2xl mx-auto py-2">
      {/* Top 3D Bell Illustration */}
      <div className="flex flex-col items-center text-center space-y-3 pt-2">
        <div className="relative">
          <div className="absolute -inset-3 bg-purple-500/20 rounded-full blur-xl animate-pulse" />
          <div className="relative h-20 w-20 rounded-3xl bg-gradient-to-tr from-purple-600 via-indigo-600 to-brand-500 flex items-center justify-center text-white shadow-xl shadow-purple-500/30">
            <Bell className="h-10 w-10 animate-bounce" />
            <Sparkles className="absolute -top-1 -right-1 h-5 w-5 text-amber-300" />
          </div>
        </div>

        <div className="space-y-1">
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            Enable Live Test & Result Alerts
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium max-w-md">
            Stay ahead with live exam windows, AIR percentiles, and syllabus announcements.
          </p>
        </div>
      </div>

      {/* Feature List */}
      <div className="space-y-3 my-5">
        {alerts.map((item, i) => (
          <div
            key={i}
            className="p-3.5 sm:p-4 rounded-2xl bg-slate-50 dark:bg-slate-850/70 border border-slate-200/80 dark:border-slate-800/80 shadow-xs flex items-center gap-3.5"
          >
            <div className={`p-2.5 rounded-xl border ${item.bg} shrink-0`}>
              {item.icon}
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white leading-tight">
                {item.title}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 font-medium leading-relaxed">
                {item.subtitle}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Bottom Actions */}
      <div className="space-y-2.5 pt-2">
        <button
          type="button"
          onClick={handleEnable}
          className="w-full h-12 rounded-2xl bg-gradient-to-r from-brand-600 via-indigo-600 to-purple-600 hover:from-brand-700 hover:to-purple-700 text-white font-black text-sm shadow-lg shadow-brand-500/25 active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer"
        >
          <span>Enable Notifications</span>
          <ArrowRight className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onSkip}
          className="w-full text-center text-xs font-bold text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 py-1 cursor-pointer"
        >
          Skip for now
        </button>
      </div>
    </div>
  );
};
