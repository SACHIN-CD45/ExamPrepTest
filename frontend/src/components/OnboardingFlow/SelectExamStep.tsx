import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Check, ArrowLeft, ArrowRight, Loader2 } from 'lucide-react';
import { triggerHaptic } from '../../lib/utils';
import { studentApi } from '../../lib/api';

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
  onSkip,
}) => {
  const [search, setSearch] = useState('');
  const [currentSelected, setCurrentSelected] = useState<string>(selectedExam || '');

  const { data: liveExams = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['onboarding-live-exams'],
    queryFn: () => studentApi.getExams(),
    staleTime: 1000 * 60 * 3,
    retry: 1,
  });

  const filteredExams = search.trim()
    ? liveExams.filter(
        (e: any) =>
          (e.name || '').toLowerCase().includes(search.toLowerCase()) ||
          (e.conductingBody || '').toLowerCase().includes(search.toLowerCase())
      )
    : liveExams;

  const handleContinue = () => {
    triggerHaptic('medium');
    onSelectExam(currentSelected);
    onNext();
  };

  return (
    <div className="flex-1 flex flex-col justify-between animate-fade-in w-full max-w-2xl mx-auto py-2">
      <div>
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              onBack();
            }}
            className="p-2 -ml-2 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white flex items-center gap-1 text-xs font-semibold cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back</span>
          </button>
          <button
            type="button"
            onClick={onSkip}
            className="text-xs font-semibold text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
          >
            Skip
          </button>
        </div>

        <div className="space-y-1 pt-2">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Select your primary exam
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Active exams synced live from Examlyn Cloud.
          </p>
        </div>

        <div className="relative mt-4">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="search"
            placeholder="Search active exams..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-11 pl-10 pr-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-[15px] text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-600/40"
          />
        </div>

        <div className="mt-4 max-h-[280px] sm:max-h-[320px] overflow-y-auto divide-y divide-slate-200/80 dark:divide-slate-800">
          {isLoading ? (
            <div className="py-10 flex items-center justify-center gap-2 text-xs text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin text-brand-700" />
              Loading exams...
            </div>
          ) : isError ? (
            <div className="py-10 text-center space-y-2">
              <p className="text-xs text-slate-500">Unable to load exams from server.</p>
              <button type="button" onClick={() => refetch()} className="px-4 py-1.5 rounded-full bg-brand-700 text-white text-xs font-semibold cursor-pointer">
                Retry
              </button>
            </div>
          ) : filteredExams.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500">
              No active exams found. You can skip and browse all categories.
            </div>
          ) : (
            filteredExams.map((exam: any) => {
              const isSelected = currentSelected === exam.name;
              return (
                <button
                  key={exam._id || exam.id || exam.name}
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setCurrentSelected(exam.name);
                  }}
                  className="w-full py-3 px-2 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/60"
                >
                  <div className="min-w-0">
                    <p className={`text-sm font-semibold truncate ${isSelected ? 'text-brand-700 dark:text-brand-400' : 'text-slate-900 dark:text-white'}`}>
                      {exam.name}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {exam.conductingBody || 'Active Exam'}
                    </p>
                  </div>
                  {isSelected && (
                    <span className="h-5 w-5 rounded-full bg-brand-700 text-white flex items-center justify-center shrink-0">
                      <Check className="h-3 w-3" />
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>

      <div className="pt-4">
        <button
          type="button"
          onClick={handleContinue}
          className="w-full h-11 rounded-full bg-brand-700 hover:bg-brand-800 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
        >
          <span>{currentSelected ? `Continue with ${currentSelected}` : 'Continue'}</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
