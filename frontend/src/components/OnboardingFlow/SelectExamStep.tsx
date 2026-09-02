import React, { useState } from 'react';
import { 
  Search, 
  Check, 
  ArrowLeft, 
  ArrowRight,
  Sparkles,
  Award
} from 'lucide-react';
import { triggerHaptic } from '../../lib/utils';

interface SelectExamStepProps {
  selectedExam: string;
  onSelectExam: (exam: string) => void;
  onNext: () => void;
  onBack: () => void;
  onSkip: () => void;
}

export const SelectExamStep: React.FC<SelectExamStepProps> = ({
  selectedExam,
  onSelectExam,
  onNext,
  onBack,
  onSkip
}) => {
  const [search, setSearch] = useState('');
  const [currentSelected, setCurrentSelected] = useState<string>(
    selectedExam || 'SSC CGL'
  );

  const defaultExams = [
    { name: 'SSC CGL', org: 'Staff Selection Commission', badge: 'Tier-1 CBT' },
    { name: 'SSC CHSL', org: 'Staff Selection Commission', badge: '10+2 Level' },
    { name: 'Railway RRB NTPC', org: 'Railway Recruitment Board', badge: 'Graduate & Under-Grad' },
    { name: 'IBPS PO / Clerk', org: 'Institute of Banking Personnel', badge: 'National Banks' },
    { name: 'SBI PO / Clerk', org: 'State Bank of India', badge: 'Banking' },
    { name: 'UP Police Constable', org: 'UPPRPB Recruitment', badge: 'Defence' },
    { name: 'BPSC / State PSC', org: 'State Public Service Commission', badge: 'Civil Services' },
    { name: 'CBSE Class 12 Boards', org: 'Central Board of Secondary Education', badge: 'Science & Commerce' },
    { name: 'NEET UG', org: 'National Testing Agency', badge: 'Medical Entrance' },
    { name: 'JEE Main', org: 'National Testing Agency', badge: 'Engineering Entrance' }
  ];

  const filteredExams = search.trim()
    ? defaultExams.filter(e => e.name.toLowerCase().includes(search.toLowerCase()) || e.org.toLowerCase().includes(search.toLowerCase()))
    : defaultExams;

  const handleSelect = (examName: string) => {
    triggerHaptic('light');
    setCurrentSelected(examName);
  };

  const handleContinue = () => {
    triggerHaptic('medium');
    onSelectExam(currentSelected);
    onNext();
  };

  return (
    <div className="flex-1 flex flex-col justify-between animate-fade-in w-full max-w-2xl mx-auto py-2">
      {/* Top Header with Back Arrow */}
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
            Select your target primary exam
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium">
            We will calibrate your test difficulty, countdown timers, and readiness benchmarks.
          </p>
        </div>

        {/* Search Input */}
        <div className="relative mt-4">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search exam (e.g. SSC, RRB, Banking, NEET, Class 12)..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-11 pl-10 pr-4 rounded-2xl bg-slate-50 dark:bg-slate-850/80 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>

        {/* 2-Column Grid of Selectable Exam Cards on Desktop */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[280px] sm:max-h-[320px] overflow-y-auto pr-1">
          {filteredExams.map((exam) => {
            const isSelected = currentSelected === exam.name;
            return (
              <div
                key={exam.name}
                onClick={() => handleSelect(exam.name)}
                className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 cursor-pointer transition-all ${
                  isSelected
                    ? 'bg-brand-50/50 dark:bg-brand-950/40 border-brand-500 shadow-xs ring-2 ring-brand-500/20'
                    : 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800/80 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className={`text-xs font-black truncate ${
                      isSelected ? 'text-brand-600 dark:text-brand-400' : 'text-slate-900 dark:text-white'
                    }`}>
                      {exam.name}
                    </p>
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 shrink-0">
                      {exam.badge}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400 truncate mt-0.5">
                    {exam.org}
                  </p>
                </div>

                <div className="shrink-0">
                  {isSelected ? (
                    <div className="h-5 w-5 rounded-full bg-brand-600 text-white flex items-center justify-center shadow-xs">
                      <Check className="h-3 w-3" />
                    </div>
                  ) : (
                    <div className="h-4 w-4 rounded-full border border-slate-300 dark:border-slate-700" />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="space-y-3 pt-4">
        <button
          type="button"
          onClick={handleContinue}
          className="w-full h-12 rounded-2xl bg-gradient-to-r from-brand-600 via-indigo-600 to-purple-600 hover:from-brand-700 hover:to-purple-700 text-white font-black text-sm shadow-lg shadow-brand-500/25 active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer"
        >
          <span>Confirm Target: {currentSelected}</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
