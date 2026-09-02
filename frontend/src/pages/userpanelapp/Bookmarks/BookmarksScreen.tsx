import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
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
  Inbox
} from 'lucide-react';
import { Card, Badge, Button } from '../../../components/ui';
import { triggerHaptic } from '../../../lib/utils';

interface BookmarkedQuestion {
  id: string;
  subject: string;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
}

export const BookmarksScreen: React.FC = () => {
  const navigate = useNavigate();

  const [bookmarkedMap, setBookmarkedMap] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(localStorage.getItem('examlyn_bookmarks') || '{}');
    } catch {
      return {};
    }
  });

  const [bookmarkedQuestions, setBookmarkedQuestions] = useState<BookmarkedQuestion[]>(() => {
    try {
      const dataMap = JSON.parse(localStorage.getItem('examlyn_bookmarked_data') || '{}');
      return Object.values(dataMap);
    } catch {
      return [];
    }
  });

  const handleRemoveBookmark = (id: string) => {
    triggerHaptic('light');
    const updatedMap = { ...bookmarkedMap, [id]: false };
    setBookmarkedMap(updatedMap);
    localStorage.setItem('examlyn_bookmarks', JSON.stringify(updatedMap));

    try {
      const existingData = JSON.parse(localStorage.getItem('examlyn_bookmarked_data') || '{}');
      delete existingData[id];
      localStorage.setItem('examlyn_bookmarked_data', JSON.stringify(existingData));
      setBookmarkedQuestions(Object.values(existingData));
    } catch (e) {
      console.warn('Error removing bookmark data', e);
    }
  };

  const handleClearAll = () => {
    triggerHaptic('medium');
    setBookmarkedMap({});
    setBookmarkedQuestions([]);
    localStorage.removeItem('examlyn_bookmarks');
    localStorage.removeItem('examlyn_bookmarked_data');
  };

  return (
    <div className="space-y-6 sm:space-y-8 animate-fade-in w-full max-w-[1600px] mx-auto pb-20 select-none">

      {/* ── HEADER BANNER ── */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-amber-950 via-slate-900 to-slate-950 text-white p-6 sm:p-8 border border-amber-500/30 shadow-xl space-y-3">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 font-black text-[10px] border border-amber-500/30 font-mono">
            <Bookmark className="h-3.5 w-3.5 fill-current" />
            STARRED QUESTIONS REVISION VAULT
          </span>

          {bookmarkedQuestions.length > 0 && (
            <button
              onClick={handleClearAll}
              className="text-xs font-bold text-amber-300/80 hover:text-amber-200 hover:underline cursor-pointer"
            >
              Clear All
            </button>
          )}
        </div>

        <h1 className="text-xl sm:text-2xl lg:text-3xl font-black text-white leading-tight">
          Bookmarked Questions ({bookmarkedQuestions.length})
        </h1>

        <p className="text-xs sm:text-sm text-amber-200/80 max-w-xl leading-relaxed">
          Review tricky or high-yield questions you starred during mock test solution reviews to reinforce conceptual clarity.
        </p>
      </div>

      {/* ── QUESTIONS LIST OR EMPTY STATE ── */}
      {bookmarkedQuestions.length > 0 ? (
        <div className="space-y-4">
          {bookmarkedQuestions.map((q, idx) => (
            <Card key={q.id || idx} className="p-5 sm:p-6 space-y-4 border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20">
                  {q.subject || 'General Studies'}
                </span>

                <button
                  onClick={() => handleRemoveBookmark(q.id)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 transition-colors cursor-pointer"
                  title="Remove Bookmark"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-relaxed">
                {q.question}
              </h3>

              {q.options && q.options.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {q.options.map((opt, optIdx) => {
                    const isCorrect = optIdx === q.correctAnswer;
                    return (
                      <div
                        key={optIdx}
                        className={`p-3 rounded-xl border flex items-center justify-between ${
                          isCorrect
                            ? 'border-emerald-500/60 bg-emerald-50/60 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-100 font-bold'
                            : 'border-slate-200/80 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        <span>{String.fromCharCode(65 + optIdx)}. {opt}</span>
                        {isCorrect && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />}
                      </div>
                    );
                  })}
                </div>
              )}

              {q.explanation && (
                <div className="p-3.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-800/60 text-xs text-indigo-950 dark:text-indigo-200 space-y-1">
                  <p className="font-bold flex items-center gap-1">
                    <Sparkles className="h-3.5 w-3.5 text-brand-500" /> Solution & Shortcut:
                  </p>
                  <p>{q.explanation}</p>
                </div>
              )}
            </Card>
          ))}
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
