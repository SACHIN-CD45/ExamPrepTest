import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  RotateCcw,
  CheckCircle2,
  XCircle,
  BookOpen,
  Filter,
  Flame,
  Zap,
  Target,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Award,
  Layers,
  ArrowRight,
  HelpCircle,
  Languages
} from 'lucide-react';
import { studentApi } from '../../../lib/api';
import { Card, Badge, Button, MistakeSkeleton } from '../../../components/ui';
import { triggerHaptic } from '../../../lib/utils';
import { useStore } from '../../../store/useStore';
import { MathRenderer } from '../../../components/common/MathRenderer';

export const MistakeNotebookScreen: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, requireAuth, isAuthenticated, openAuthModal } = useStore();
  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<'unmastered' | 'mastered'>('unmastered');
  const [expandedSolutions, setExpandedSolutions] = useState<Record<string, boolean>>({});
  const [langMap, setLangMap] = useState<Record<string, 'en' | 'hi'>>({});

  const userId = user?.id || '';

  const { data: mistakeData, isLoading } = useQuery({
    queryKey: ['student-mistakes', userId, selectedSubject, activeTab],
    queryFn: () => studentApi.getMistakes({ userId, subject: selectedSubject, status: activeTab }),
    enabled: Boolean(isAuthenticated && userId),
  });

  const toggleMasteredMutation = useMutation({
    mutationFn: ({ mistakeId, isMastered }: { mistakeId: string; isMastered: boolean }) =>
      studentApi.toggleMistakeMastered(mistakeId, isMastered),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['student-mistakes'] });
      triggerHaptic('medium');
    },
  });

  const totalMistakes = mistakeData?.totalMistakes || 0;
  const masteredCount = mistakeData?.masteredCount || 0;
  const subjects = mistakeData?.subjects || [];
  const mistakes = mistakeData?.mistakes || [];

  const toggleSolution = (id: string) => {
    triggerHaptic('light');
    setExpandedSolutions(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleLang = (id: string) => {
    triggerHaptic('light');
    setLangMap(prev => ({
      ...prev,
      [id]: prev[id] === 'hi' ? 'en' : 'hi'
    }));
  };

  const handleStartMistakeDrill = async () => {
    triggerHaptic('heavy');
    requireAuth(async () => {
      try {
        const drillTest = await studentApi.generateMistakeDrill({
          userId,
          subject: selectedSubject !== 'all' ? selectedSubject : undefined,
          limit: 20
        });

        if (drillTest && drillTest.id) {
          // Store test in store or navigate to test
          navigate(`/user/tests/${drillTest.id}/instructions`, { state: { customTest: drillTest } });
        }
      } catch (err: any) {
        alert(err?.response?.data?.error || 'No mistakes available to practice.');
      }
    });
  };

  // Strict EdTech Access Control: Guest users must authenticate before accessing personalized error vault
  if (!isAuthenticated) {
    return (
      <div className="space-y-6 sm:space-y-8 animate-fade-in w-full max-w-[1200px] mx-auto pb-16 pt-4">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-brand-950 to-slate-950 text-white p-8 sm:p-12 border border-brand-500/30 shadow-2xl text-center space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-brand-500/20 text-brand-400 border border-brand-500/30 flex items-center justify-center mx-auto shadow-inner">
            <RotateCcw className="w-8 h-8 text-brand-400" />
          </div>

          <div className="max-w-xl mx-auto space-y-2">
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-brand-500/20 text-brand-300 text-xs font-black border border-brand-500/30">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" /> PERSONALIZED MISTAKE NOTEBOOK
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              Sign In to Track & Eliminate Exam Errors
            </h1>
            <p className="text-sm text-brand-100/80 leading-relaxed">
              Every incorrect question from your tests and daily speed drills is automatically captured here. Review step-by-step solutions and practice until you achieve 100% mastery.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-2xl mx-auto text-left">
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-1">
              <span className="text-xs font-black text-white flex items-center gap-1.5">
                <Target className="w-4 h-4 text-emerald-400" /> Auto-Capture
              </span>
              <p className="text-[11px] text-slate-400">Errors recorded instantly upon test submission</p>
            </div>
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-1">
              <span className="text-xs font-black text-white flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-amber-400" /> 1-Click Drills
              </span>
              <p className="text-[11px] text-slate-400">Generate targeted practice from weak topics</p>
            </div>
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-1">
              <span className="text-xs font-black text-white flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-brand-400" /> Step Solutions
              </span>
              <p className="text-[11px] text-slate-400">Official bilingual explanations & shortcuts</p>
            </div>
          </div>

          <div className="pt-2">
            <button
              onClick={() => openAuthModal()}
              className="px-8 py-3.5 rounded-2xl bg-brand-600 hover:bg-brand-500 text-white font-black text-sm shadow-xl shadow-brand-600/40 transition-all cursor-pointer active:scale-95 inline-flex items-center gap-2"
            >
              Sign In / Create Free Account
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 sm:space-y-8 animate-fade-in w-full max-w-[1600px] mx-auto pb-16">
      
      {/* ─────────────────────────────────────────────────────────────
          1. MISTAKE VAULT HERO STATS CARD
      ───────────────────────────────────────────────────────────── */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-rose-950/60 to-slate-950 text-white p-6 sm:p-8 border border-rose-500/30 shadow-floating">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2 max-w-xl">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 text-[10px] font-black border border-rose-500/30 font-mono">
                <RotateCcw className="h-3 w-3 text-rose-400" />
                ERROR NOTEBOOK VAULT
              </span>
              <span className="text-xs text-rose-200/90">• AI Accuracy Booster</span>
            </div>

            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              Eliminate Your Exam Mistakes
            </h1>
            <p className="text-xs sm:text-sm text-rose-100/80 leading-relaxed">
              Every question you answered incorrectly in mock tests is permanently preserved here. Re-attempt them in a focused drill until you achieve 100% accuracy.
            </p>

            {/* Quick Metrics */}
            <div className="flex items-center gap-4 pt-2">
              <div>
                <p className="text-2xl font-black text-rose-400">{totalMistakes}</p>
                <p className="text-[10px] uppercase font-bold text-slate-400">Unmastered Errors</p>
              </div>
              <div className="h-8 w-px bg-slate-800" />
              <div>
                <p className="text-2xl font-black text-emerald-400">{masteredCount}</p>
                <p className="text-[10px] uppercase font-bold text-slate-400">Mastered & Cleared</p>
              </div>
            </div>
          </div>

          <div className="shrink-0">
            <Button
              onClick={handleStartMistakeDrill}
              disabled={totalMistakes === 0}
              className="bg-gradient-to-r from-brand-700 to-brand-800 hover:from-rose-400 hover:to-brand-600 text-white font-black shadow-lg shadow-rose-500/20 px-6 py-3.5 text-sm rounded-2xl flex items-center gap-2"
            >
              <Target className="h-4 w-4" />
              Start 1-Click Error Drill ({totalMistakes})
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          2. FILTER & SUBJECT SELECTION
      ───────────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Mastered vs Unmastered Tabs */}
        <div className="flex items-center gap-2 p-1 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <button
            onClick={() => setActiveTab('unmastered')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'unmastered'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Active Errors ({totalMistakes})
          </button>
          <button
            onClick={() => setActiveTab('mastered')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'mastered'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Mastered & Solved ({masteredCount})
          </button>
        </div>

        {/* Subject Filter Pills */}
        {subjects.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-hide">
            <button
              onClick={() => setSelectedSubject('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-colors ${
                selectedSubject === 'all'
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
              }`}
            >
              All Subjects
            </button>
            {subjects.map((sub: string) => (
              <button
                key={sub}
                onClick={() => setSelectedSubject(sub)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-colors ${
                  selectedSubject === sub
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                {sub}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ─────────────────────────────────────────────────────────────
          3. MISTAKE QUESTIONS LIST
      ───────────────────────────────────────────────────────────── */}
      {isLoading && mistakes.length === 0 ? (
        <MistakeSkeleton count={3} />
      ) : mistakes.length === 0 ? (
        <div className="text-center py-16 px-4 rounded-3xl border border-dashed border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
          <CheckCircle2 className="h-12 w-12 text-emerald-500 mx-auto" />
          <p className="text-base font-bold text-slate-700 dark:text-slate-300">
            {activeTab === 'unmastered' ? 'No active mistakes in your vault! 🎉' : 'No mastered questions yet.'}
          </p>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {activeTab === 'unmastered'
              ? 'Attempt full-length and sectional mock tests. Any questions you answer incorrectly will automatically be captured here for revision.'
              : 'When you review an incorrect question and master it, mark it as solved to move it here.'}
          </p>
          {activeTab === 'unmastered' && (
            <Button onClick={() => navigate('/user/tests')} className="text-xs">
              Explore Mock Tests
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {mistakes.map((m: any, idx: number) => {
            const isExpanded = expandedSolutions[m._id];
            const isHi = langMap[m._id] === 'hi' && (m.questionTextHi || m.explanationHi);
            const activeText = (isHi && m.questionTextHi) ? m.questionTextHi : m.questionText;
            const activeExpl = (isHi && m.explanationHi) ? m.explanationHi : m.explanation;

            return (
              <Card
                key={m._id}
                className={`p-5 sm:p-6 border transition-all ${
                  m.isMastered
                    ? 'border-emerald-500/30 bg-emerald-500/5'
                    : 'border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-rose-500/40'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-bold text-slate-400">
                      Q#{idx + 1}
                    </span>
                    <Badge variant="brand" size="sm">
                      {m.subjectName}
                    </Badge>
                    {m.topic && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-500 font-semibold">
                        {m.topic}
                      </span>
                    )}
                    <span className="text-[11px] text-slate-400 font-medium">
                      from {m.testTitle || 'Mock Test'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {/* Bilingual toggle */}
                    {(m.questionTextHi || m.explanationHi) && (
                      <button
                        onClick={() => toggleLang(m._id)}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-600 dark:text-brand-400 hover:underline"
                      >
                        <Languages className="h-3 w-3" />
                        {isHi ? 'English' : 'हिन्दी'}
                      </button>
                    )}

                    <button
                      onClick={() => toggleMasteredMutation.mutate({ mistakeId: m._id, isMastered: !m.isMastered })}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold border transition-colors ${
                        m.isMastered
                          ? 'bg-emerald-500 text-white border-emerald-500'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-emerald-500'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>{m.isMastered ? 'Mastered ✓' : 'Mark as Solved'}</span>
                    </button>
                  </div>
                </div>

                {/* Question Prompt */}
                <div className="space-y-3 pt-1">
                  <div className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-relaxed whitespace-pre-line">
                    <MathRenderer text={activeText} />
                  </div>

                  {/* Options Comparison */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {m.options?.map((opt: any) => {
                      const isCorrect = opt.id === m.correctAnswer;
                      const isUserChoice = opt.id === m.userSelectedAnswer;
                      const optText = (isHi && opt.textHi) ? opt.textHi : opt.text;

                      return (
                        <div
                          key={opt.id}
                          className={`p-3 rounded-xl border flex items-center justify-between ${
                            isCorrect
                              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500/50 text-emerald-900 dark:text-emerald-300 font-bold'
                              : isUserChoice
                              ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-500/50 text-rose-900 dark:text-rose-300 font-semibold'
                              : 'bg-slate-50/50 dark:bg-slate-850/50 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-400'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span className={`w-5 h-5 rounded-md flex items-center justify-center font-mono text-[11px] font-bold ${
                              isCorrect ? 'bg-emerald-600 text-white' : isUserChoice ? 'bg-rose-600 text-white' : 'bg-slate-200 dark:bg-slate-800'
                            }`}>
                              {opt.id}
                            </span>
                            <span><MathRenderer text={optText} inline /></span>
                          </div>

                          {isCorrect && (
                            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">
                              Correct Answer
                            </span>
                          )}
                          {isUserChoice && !isCorrect && (
                            <span className="text-[10px] text-rose-600 dark:text-rose-400 font-bold">
                              Your Choice (Wrong)
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Solution Accordion */}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    onClick={() => toggleSolution(m._id)}
                    className="w-full flex items-center justify-between text-xs font-bold text-brand-600 dark:text-brand-400 hover:underline py-1"
                  >
                    <span>{isExpanded ? 'Hide Step-by-Step Explanation' : 'View Verified Analytical Solution'}</span>
                    {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </button>

                  {isExpanded && (
                    <div className="mt-2 p-4 rounded-2xl bg-brand-500/5 dark:bg-slate-850 border border-brand-500/20 text-xs text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-line">
                      <p className="font-bold text-brand-600 dark:text-brand-400 mb-1 flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5" />
                        Step-by-Step Logic & Explanation:
                      </p>
                      <MathRenderer text={activeExpl} />
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
