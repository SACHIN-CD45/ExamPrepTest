import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Sparkles, X, Loader2, Play, Layers } from 'lucide-react';
import { studentApi } from '../../lib/api';
import { useStore } from '../../store/useStore';
import { triggerHaptic } from '../../lib/utils';

interface CustomTopicTestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStartTest: (testObj: any, questionsList: any[]) => void;
}

export const CustomTopicTestModal: React.FC<CustomTopicTestModalProps> = ({
  isOpen,
  onClose,
  onStartTest,
}) => {
  const { targetGoal, language } = useStore();
  const [topic, setTopic] = useState('');
  const [questionCount, setQuestionCount] = useState<number>(30);
  const [difficulty, setDifficulty] = useState<'mixed' | 'easy' | 'medium' | 'hard'>('mixed');
  const [lang, setLang] = useState<'both' | 'hi' | 'en'>(language === 'hi' ? 'hi' : 'both');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = topic.trim();
    if (clean.length < 2) {
      setError('Please enter a topic name (e.g. Trigonometry, Modern History, Electricity).');
      return;
    }
    setError(null);
    setLoading(true);
    triggerHaptic('medium');
    try {
      const res = await studentApi.generateTopicDrill({
        topic: clean,
        questionCount,
        difficulty,
        language: lang,
        examId: targetGoal?.examId && targetGoal.examId !== 'all' ? targetGoal.examId : undefined,
        examLabel: targetGoal?.examId && targetGoal.examId !== 'all' ? targetGoal.examName : undefined,
      });
      if (!res?.success || !Array.isArray(res?.questions) || res.questions.length === 0) {
        setError(res?.error || 'Could not generate questions right now. Please try again.');
        return;
      }
      const mappedQuestions = res.questions.map((q: any, i: number) => ({
        ...q,
        id: q.id || `ai_q_${i}`,
        text: q.questionText,
        textHi: q.questionTextHi || '',
        correctOptionId: q.correctAnswer,
      }));
      const testObj = {
        ...res.test,
        durationMinutes: res.test?.duration || Math.max(10, Math.round(mappedQuestions.length * 1.1)),
        examName: targetGoal?.examName || 'Custom Practice',
      };
      onStartTest(testObj, mappedQuestions);
      onClose();
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Generation timed out or rate limit reached. Try 15 or 30 questions.');
    } finally {
      setLoading(false);
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Generate Custom Topic Practice Test"
      className="fixed inset-0 z-[99999] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={() => !loading && onClose()}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-400/30 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h3 className="text-sm font-bold leading-tight">Instant Custom Topic Test</h3>
              <p className="text-[11px] text-slate-300">Enter any topic — get up to 50 live MCQs</p>
            </div>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleGenerate} className="p-5 space-y-4">
          {targetGoal?.examId && targetGoal.examId !== 'all' && (
            <div className="px-3 py-2 rounded-xl bg-brand-50 dark:bg-brand-950/40 border border-brand-200 dark:border-brand-800 text-[11px] font-semibold text-brand-800 dark:text-brand-300 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 shrink-0" />
              Tailored for: <strong>{targetGoal.examName}</strong>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1.5">
              Topic or Chapter Name *
            </label>
            <input
              type="text"
              required
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. Trigonometry, Electricity, Indian Constitution"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            {[15, 30, 50].map((cnt) => (
              <button
                key={cnt}
                type="button"
                onClick={() => setQuestionCount(cnt)}
                className={`py-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                  questionCount === cnt
                    ? 'bg-brand-700 border-brand-700 text-white shadow-sm'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                {cnt} Questions
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Difficulty</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
              >
                <option value="mixed">Exam Ready (Mixed)</option>
                <option value="easy">Easy (Foundation)</option>
                <option value="medium">Medium (Standard)</option>
                <option value="hard">Hard (Advanced)</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Language</label>
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
              >
                <option value="both">Bilingual (EN + HI)</option>
                <option value="hi">Hindi (हिंदी)</option>
                <option value="en">English</option>
              </select>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs font-semibold text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[48px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-sm flex items-center justify-center gap-2 disabled:opacity-65 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Preparing {questionCount} Questions...</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4" />
                <span>Start Instant {questionCount}-Q Test</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>,
    document.body
  );
};
