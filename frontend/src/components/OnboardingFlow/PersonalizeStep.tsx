import React, { useState } from 'react';
import { 
  ArrowLeft, 
  ArrowRight, 
  ChevronDown,
  Sparkles,
  Clock,
  MapPin,
  GraduationCap
} from 'lucide-react';
import { triggerHaptic } from '../../lib/utils';

interface PersonalizeStepProps {
  qualification: string;
  stateName: string;
  dailyGoal: string;
  onUpdate: (data: { qualification?: string; stateName?: string; dailyGoal?: string }) => void;
  onNext: () => void;
  onBack: () => void;
  onSkip: () => void;
}

export const PersonalizeStep: React.FC<PersonalizeStepProps> = ({
  qualification,
  stateName,
  dailyGoal,
  onUpdate,
  onNext,
  onBack,
  onSkip
}) => {
  const [currentQual, setCurrentQual] = useState(qualification || 'Graduate');
  const [currentState, setCurrentState] = useState(stateName || 'Uttar Pradesh');
  const [currentGoal, setCurrentGoal] = useState(dailyGoal || '1 hour');

  const qualifications = ['10th Matric', '12th Intermediate', 'Graduate Degree', 'Post Graduate', 'Diploma / ITI'];
  const dailyGoals = ['30 Mins (Rapid)', '1 Hour (Standard)', '2 Hours (Intense)', '3+ Hours (Full-Time)'];

  const indianStates = [
    'Uttar Pradesh', 'Bihar', 'Rajasthan', 'Madhya Pradesh', 'Delhi (NCR)',
    'Haryana', 'Punjab', 'Maharashtra', 'West Bengal', 'Jharkhand',
    'Uttarakhand', 'Chhattisgarh', 'Odisha', 'Gujarat', 'Other State'
  ];

  const handleContinue = () => {
    triggerHaptic('medium');
    onUpdate({
      qualification: currentQual,
      stateName: currentState,
      dailyGoal: currentGoal
    });
    onNext();
  };

  return (
    <div className="flex-1 flex flex-col justify-between animate-fade-in w-full max-w-2xl mx-auto py-2">
      {/* Header with Back Arrow */}
      <div>
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              onBack();
            }}
            className="p-2 -ml-2 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center gap-1 text-xs font-bold cursor-pointer"
            aria-label="Go Back"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back</span>
          </button>

          <button
            type="button"
            onClick={onSkip}
            className="text-xs font-bold text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
          >
            Skip for now
          </button>
        </div>

        <div className="text-center space-y-1.5 pt-2">
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            Personalize your study routine
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium">
            This configures your target cut-offs and daily speed booster schedules.
          </p>
        </div>

        <div className="space-y-4 sm:space-y-5 mt-6">
          {/* Section 1: Qualification */}
          <div className="space-y-2">
            <label className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
              <GraduationCap className="h-3.5 w-3.5 text-brand-500" />
              Highest Educational Qualification
            </label>
            <div className="flex flex-wrap gap-2">
              {qualifications.map((qual) => (
                <button
                  key={qual}
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setCurrentQual(qual);
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    currentQual === qual
                      ? 'bg-brand-50 dark:bg-brand-950/60 border-brand-500 text-brand-600 dark:text-brand-400 shadow-xs ring-2 ring-brand-500/20'
                      : 'bg-slate-50 dark:bg-slate-850/80 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                  }`}
                >
                  {qual}
                </button>
              ))}
            </div>
          </div>

          {/* Section 2: Home State for State PSC Quotas */}
          <div className="space-y-2">
            <label className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-rose-500" />
              Target / Home State
            </label>
            <div className="relative">
              <select
                value={currentState}
                onChange={(e) => setCurrentState(e.target.value)}
                className="w-full h-11 px-4 pr-10 rounded-2xl bg-slate-50 dark:bg-slate-850/80 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-900 dark:text-white appearance-none focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                {indianStates.map((st) => (
                  <option key={st} value={st} className="bg-white dark:bg-slate-900">
                    {st}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
            </div>
          </div>

          {/* Section 3: Daily Practice Commitment */}
          <div className="space-y-2">
            <label className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-amber-500" />
              Daily Mock Practice Commitment
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {dailyGoals.map((goal) => (
                <button
                  key={goal}
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setCurrentGoal(goal);
                  }}
                  className={`p-2.5 rounded-xl text-center text-xs font-bold border transition-all cursor-pointer ${
                    currentGoal === goal
                      ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-500 text-amber-700 dark:text-amber-300 shadow-xs ring-2 ring-amber-500/20'
                      : 'bg-slate-50 dark:bg-slate-850/80 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                  }`}
                >
                  {goal}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="space-y-3 pt-6">
        <button
          type="button"
          onClick={handleContinue}
          className="w-full h-12 rounded-2xl bg-gradient-to-r from-brand-600 via-indigo-600 to-purple-600 hover:from-brand-700 hover:to-purple-700 text-white font-black text-sm shadow-lg shadow-brand-500/25 active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer"
        >
          <span>Continue</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
