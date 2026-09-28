import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Bookmark,
  Sparkles,
  Trash2,
  BookOpen,
  ArrowRight,
  Zap,
  CheckCircle2,
  HelpCircle,
  Clock,
  Inbox,
  Languages,
  RotateCcw,
  Download,
  Share2
} from 'lucide-react';
import { Card, Badge, Button } from '../../../components/ui';
import { triggerHaptic } from '../../../lib/utils';
import { useStore } from '../../../store/useStore';
import { studentApi } from '../../../lib/api';
import { downloadQuestionPaperPDF } from '../../../lib/pdfExport';
import { MathRenderer } from '../../../components/common/MathRenderer';

interface BookmarkedQuestion {
  id: string;
  questionId?: string;
  subject: string;
  question: string;
  questionHi?: string;
  options: any[];
  correctAnswer: any;
  explanation: string;
  explanationHi?: string;
  testTitle?: string;
  examName?: string;
}

export const BookmarksScreen: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, isAuthenticated } = useStore();

  const [activeLang, setActiveLang] = useState<'bilingual' | 'en' | 'hi'>('bilingual');

  // 1. Local fallback data
  const [localBookmarks, setLocalBookmarks] = useState<BookmarkedQuestion[]>(() => {
    try {
      const dataMap = JSON.parse(localStorage.getItem('examlyn_bookmarked_data') || '{}');
      return Object.values(dataMap);
    } catch {
      return [];
    }
  });

  // 2. Query Real Bookmarks from MongoDB Atlas
  const { data: serverBookmarks = [], isLoading } = useQuery({
    queryKey: ['student-bookmarks', user?.id],
    queryFn: () => (user?.id ? studentApi.getBookmarks(user.id) : Promise.resolve([])),
    enabled: !!user?.id,
    staleTime: 1000 * 30,
  });

  // Merge server & local bookmarks
  const displayQuestions: BookmarkedQuestion[] = React.useMemo(() => {
    if (serverBookmarks && serverBookmarks.length > 0) {
      return serverBookmarks.map((b: any) => ({
        id: b.questionId || b._id,
        questionId: b.questionId || b._id,
        subject: b.subject || 'General Studies',
        question: b.question || '',
        questionHi: b.questionHi || '',
        options: b.options || [],
        correctAnswer: b.correctAnswer,
        explanation: b.explanation || '',
        explanationHi: b.explanationHi || '',
        testTitle: b.testTitle || '',
        examName: b.examName || ''
      }));
    }
    return localBookmarks;
  }, [serverBookmarks, localBookmarks]);

  // Remove single bookmark mutation
  const removeMutation = useMutation({
    mutationFn: async (id: string) => {
      if (user?.id) {
        await studentApi.removeBookmark(id, user.id);
      }
      return id;
    },
    onSuccess: (id) => {
      queryClient.invalidateQueries({ queryKey: ['student-bookmarks', user?.id] });
      // Update local storage
      try {
        const existingData = JSON.parse(localStorage.getItem('examlyn_bookmarked_data') || '{}');
        delete existingData[id];
        localStorage.setItem('examlyn_bookmarked_data', JSON.stringify(existingData));
        setLocalBookmarks(Object.values(existingData));

        const existingMap = JSON.parse(localStorage.getItem('examlyn_bookmarks') || '{}');
        delete existingMap[id];
        localStorage.setItem('examlyn_bookmarks', JSON.stringify(existingMap));
      } catch (e) {
        console.warn('Local storage sync error:', e);
      }
    }
  });

  // Clear all bookmarks mutation
  const clearAllMutation = useMutation({
    mutationFn: async () => {
      if (user?.id) {
        await studentApi.clearBookmarks(user.id);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['student-bookmarks', user?.id] });
      localStorage.removeItem('examlyn_bookmarks');
      localStorage.removeItem('examlyn_bookmarked_data');
      setLocalBookmarks([]);
    }
  });

  const handleRemoveBookmark = (id: string) => {
    triggerHaptic('light');
    removeMutation.mutate(id);
  };

  const handleClearAll = () => {
    if (window.confirm('Are you sure you want to remove all bookmarked questions?')) {
      triggerHaptic('medium');
      clearAllMutation.mutate();
    }
  };

  const handleDownloadPDF = () => {
    triggerHaptic('medium');
    const exportQuestions = displayQuestions.map((q, idx) => ({
      id: q.id || `q_${idx + 1}`,
      questionText: q.question,
      questionTextHi: q.questionHi,
      options: (q.options || []).map((opt: any, oIdx: number) => {
        if (typeof opt === 'string') {
          return { id: String.fromCharCode(65 + oIdx), text: opt };
        }
        return {
          id: opt.id || String.fromCharCode(65 + oIdx),
          text: opt.text || String(opt),
          textHi: opt.textHi
        };
      }),
      correctAnswer: typeof q.correctAnswer === 'number' ? String.fromCharCode(65 + q.correctAnswer) : String(q.correctAnswer || 'A'),
      explanation: q.explanation,
      explanationHi: q.explanationHi,
      subjectName: q.subject
    }));

    downloadQuestionPaperPDF(
      'Starred Bookmarked Questions Vault',
      'Personalized Candidate Revision Collection',
      exportQuestions
    );
  };

  return (
    <div className="space-y-6 sm:space-y-8 animate-fade-in w-full max-w-[1600px] mx-auto pb-20 select-none">

      {/* ── HEADER BANNER ── */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-amber-950 via-slate-900 to-slate-950 text-white p-6 sm:p-8 border border-amber-500/30 shadow-xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 font-black text-[10px] border border-amber-500/30 font-mono">
            <Bookmark className="h-3.5 w-3.5 fill-current" />
            STARRED QUESTIONS REVISION VAULT
          </span>

          <div className="flex items-center gap-2">
            {/* Language Switcher */}
            <div className="flex items-center gap-1 bg-black/40 border border-white/10 rounded-xl p-1 text-xs">
              <Languages className="w-3.5 h-3.5 text-amber-400 ml-1.5 mr-0.5" />
              <button
                onClick={() => setActiveLang('bilingual')}
                className={`px-2 py-1 rounded-lg font-bold text-[11px] transition-all ${
                  activeLang === 'bilingual' ? 'bg-amber-500 text-black shadow-xs' : 'text-slate-300 hover:text-white'
                }`}
              >
                Bilingual
              </button>
              <button
                onClick={() => setActiveLang('en')}
                className={`px-2 py-1 rounded-lg font-bold text-[11px] transition-all ${
                  activeLang === 'en' ? 'bg-amber-500 text-black shadow-xs' : 'text-slate-300 hover:text-white'
                }`}
              >
                English
              </button>
              <button
                onClick={() => setActiveLang('hi')}
                className={`px-2 py-1 rounded-lg font-bold text-[11px] transition-all ${
                  activeLang === 'hi' ? 'bg-amber-500 text-black shadow-xs' : 'text-slate-300 hover:text-white'
                }`}
              >
                हिन्दी
              </button>
            </div>

            {displayQuestions.length > 0 && (
              <>
                <button
                  onClick={handleDownloadPDF}
                  className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold text-white flex items-center gap-1.5 transition-all cursor-pointer"
                  title="Download Bookmarks as PDF"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Export PDF</span>
                </button>

                <button
                  onClick={handleClearAll}
                  className="px-3 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/30 text-xs font-bold text-rose-300 transition-all cursor-pointer"
                >
                  Clear All
                </button>
              </>
            )}
          </div>
        </div>

        <div>
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-black text-white leading-tight">
            Bookmarked Questions ({displayQuestions.length})
          </h1>
          <p className="text-xs sm:text-sm text-amber-200/80 max-w-xl leading-relaxed mt-1">
            Review tricky or high-yield questions you starred during mock test solution reviews. Cloud-synchronized with your account for revision anytime.
          </p>
        </div>
      </div>

      {/* ── QUESTIONS LIST OR EMPTY STATE ── */}
      {isLoading && displayQuestions.length === 0 ? (
        <div className="py-16 text-center space-y-3">
          <div className="w-8 h-8 rounded-full border-3 border-amber-500 border-t-transparent animate-spin mx-auto" />
          <p className="text-xs font-bold text-slate-500">Loading your synchronized bookmarks...</p>
        </div>
      ) : displayQuestions.length > 0 ? (
        <div className="space-y-4">
          {displayQuestions.map((q, idx) => {
            const hasHindi = Boolean(q.questionHi && q.questionHi.trim());
            const showEnglish = activeLang === 'bilingual' || activeLang === 'en' || !hasHindi;
            const showHindi = (activeLang === 'bilingual' || activeLang === 'hi') && hasHindi;

            return (
              <Card key={q.id || idx} className="p-5 sm:p-6 space-y-4 border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20">
                      {q.subject || 'General Studies'}
                    </span>
                    {q.testTitle && (
                      <span className="text-[11px] text-slate-400 font-medium truncate max-w-[200px] sm:max-w-xs">
                        {q.testTitle}
                      </span>
                    )}
                  </div>

                  <button
                    onClick={() => handleRemoveBookmark(q.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                    title="Remove Bookmark"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {/* Question Prompts */}
                <div className="space-y-2">
                  {showEnglish && (
                    <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-relaxed flex items-baseline">
                      <span className="text-brand-600 dark:text-brand-400 font-mono font-black mr-1.5 shrink-0">Q{idx + 1}.</span>
                      <MathRenderer text={q.question} inline />
                    </div>
                  )}

                  {showHindi && (
                    <div className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 leading-relaxed pl-5 border-l-2 border-amber-500/40">
                      <MathRenderer text={q.questionHi} inline />
                    </div>
                  )}
                </div>

                {/* Options Grid */}
                {q.options && q.options.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {q.options.map((opt: any, optIdx: number) => {
                      const optLabel = typeof opt === 'string' ? opt : (opt.text || '');
                      const optLabelHi = typeof opt === 'object' ? opt.textHi : '';
                      const optId = typeof opt === 'object' ? opt.id : String.fromCharCode(65 + optIdx);
                      const isCorrect = optIdx === q.correctAnswer || optId === q.correctAnswer;

                      return (
                        <div
                          key={optIdx}
                          className={`p-3 rounded-xl border flex items-center justify-between ${
                            isCorrect
                              ? 'border-emerald-500/60 bg-emerald-50/60 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-100 font-bold'
                              : 'border-slate-200/80 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          <div>
                            <span className="font-mono font-black mr-1.5">({optId})</span>
                            {showEnglish && <span><MathRenderer text={optLabel} inline /></span>}
                            {showHindi && optLabelHi && (
                              <span className="block text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                <MathRenderer text={optLabelHi} inline />
                              </span>
                            )}
                          </div>
                          {isCorrect && <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 ml-2" />}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Explanation */}
                {(q.explanation || q.explanationHi) && (
                  <div className="p-3.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-800/60 text-xs text-indigo-950 dark:text-indigo-200 space-y-1">
                    <p className="font-bold flex items-center gap-1 text-brand-600 dark:text-brand-400">
                      <Sparkles className="h-3.5 w-3.5" /> Solution & Concept Guide:
                    </p>
                    {showEnglish && q.explanation && <MathRenderer text={q.explanation} />}
                    {showHindi && q.explanationHi && (
                      <div className="mt-1 pt-1 border-t border-indigo-200/50 dark:border-indigo-800/50 text-indigo-900/90 dark:text-indigo-300">
                        <MathRenderer text={q.explanationHi} />
                      </div>
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      ) : (
        <Card className="p-8 sm:p-12 text-center border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
          <div className="h-16 w-16 mx-auto rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-500 border border-amber-500/20">
            <Bookmark className="h-8 w-8" />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              No Bookmarked Questions Yet
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              When reviewing your test solutions, click the <strong>Star / Bookmark</strong> button on any challenging question to save it here for targeted revision.
            </p>
          </div>
          <div className="pt-2">
            <button
              onClick={() => navigate('/user/tests')}
              className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold transition-all shadow-sm active:scale-95 cursor-pointer"
            >
              Start Practice Mock Tests ➔
            </button>
          </div>
        </Card>
      )}

    </div>
  );
};
