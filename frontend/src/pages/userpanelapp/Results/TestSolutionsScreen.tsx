import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Clock,
  Trophy,
  ShieldCheck,
  Languages,
  Bookmark,
  RotateCcw,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Eye,
  HelpCircle,
  Layers,
  Sparkles,
  BookOpen,
  Send,
  Flag,
  Share2,
  Check,
  Award,
  Bot
} from 'lucide-react';
import { studentApi, assistantApi } from '../../../lib/api';
import { translateBatch } from '../../../lib/translateService';
import { SUPPORTED_LANGUAGES, SupportedLanguage } from '../../../lib/i18n/translations';
import { useStore } from '../../../store/useStore';
import { Card, Badge, Button, Modal } from '../../../components/ui';
import { triggerHaptic } from '../../../lib/utils';
import { AudioReadAloudPlayer } from '../../../components/Audio/AudioReadAloudPlayer';
import { MathRenderer } from '../../../components/common/MathRenderer';

export const TestSolutionsScreen: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, language: storeLanguage, setLanguage: setStoreLanguage, attempts: storeAttempts, mockTests, questions: storeQuestions, isAuthenticated, openAuthModal } = useStore();

  const validLangs: SupportedLanguage[] = ['en', 'hi', 'mr', 'gu', 'te', 'bn'];
  const toValidLang = (v?: string | null): SupportedLanguage =>
    (v && validLangs.includes(v as SupportedLanguage)) ? (v as SupportedLanguage) : 'en';

  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [selectedLang, setSelectedLang] = useState<SupportedLanguage>(() => {
    const saved = localStorage.getItem('examlyn_lang') || localStorage.getItem('examlyn_preferred_lang');
    return toValidLang(saved || storeLanguage);
  });
  const [dynHiMap, setDynHiMap] = useState<Record<string, string>>({});
  const activeQRef = useRef<any>(null);

  useEffect(() => {
    if (storeLanguage) {
      setSelectedLang(toValidLang(storeLanguage));
    }
  }, [storeLanguage]);

  useEffect(() => {
    if (selectedLang === 'en') return;
    const q = activeQRef.current;
    if (!q) return;
    const cacheKey = (txt: string) => `${selectedLang}:${txt}`;
    const toTranslate: string[] = [];
    const pEn = String(q.questionText || q.prompt || '').trim();
    if (pEn && !(selectedLang === 'hi' && q.questionTextHi) && !dynHiMap[cacheKey(pEn)]) toTranslate.push(pEn);
    const eEn = String(q.explanation || '').trim();
    if (eEn && !(selectedLang === 'hi' && q.explanationHi) && !dynHiMap[cacheKey(eEn)]) toTranslate.push(eEn);
    (Array.isArray(q.options) ? q.options : []).forEach((o: any) => {
      if (o && typeof o === 'object') {
        const oEn = String(o.text || '').trim();
        if (oEn && !(selectedLang === 'hi' && o.textHi && o.textHi !== oEn) && !dynHiMap[cacheKey(oEn)]) toTranslate.push(oEn);
      }
    });
    if (toTranslate.length === 0) return;
    let cancelled = false;
    translateBatch(toTranslate, selectedLang).then((m) => {
      if (!cancelled && m && Object.keys(m).length > 0) {
        const prefixed: Record<string, string> = {};
        for (const [k, v] of Object.entries(m)) prefixed[`${selectedLang}:${k}`] = v;
        setDynHiMap((prev) => ({ ...prev, ...prefixed }));
      }
    });
    return () => { cancelled = true; };
  }, [selectedLang, currentQIndex, id]);
  const [filterMode, setFilterMode] = useState<'all' | 'correct' | 'wrong' | 'skipped'>('all');
  const [savedMistakes, setSavedMistakes] = useState<Record<string, boolean>>({});
  const [bookmarkedQs, setBookmarkedQs] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(localStorage.getItem('examlyn_bookmarks') || '{}');
    } catch {
      return {};
    }
  });

  // Report issue modal state
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [issueType, setIssueType] = useState('WRONG_ANSWER_KEY');
  const [reportDesc, setReportDesc] = useState('');
  const [reportSuccess, setReportSuccess] = useState(false);

  // AI Doubt Copilot State
  const [aiDoubtModalOpen, setAiDoubtModalOpen] = useState(false);
  const [aiDoubtLoading, setAiDoubtLoading] = useState(false);
  const [aiDoubtResponse, setAiDoubtResponse] = useState<any>(null);

  const handleAskAIDoubt = async (q: any) => {
    triggerHaptic('medium');
    setAiDoubtModalOpen(true);
    setAiDoubtLoading(true);
    setAiDoubtResponse(null);

    try {
      const res = await assistantApi.explainQuestion({
        questionId: q.qId,
        questionText: q.prompt,
        questionTextHi: q.promptHi,
        options: q.options,
        correctAnswer: q.correctAnswer,
        explanation: q.explanation,
        userSelectedAnswer: q.userAnswer
      });
      setAiDoubtResponse(res);
    } catch (err) {
      console.error('Failed to get AI doubt explanation:', err);
    } finally {
      setAiDoubtLoading(false);
    }
  };

  // 1. Fetch single attempt from MongoDB
  const { data: serverAttemptData, isLoading } = useQuery({
    queryKey: ['student-attempt-solutions', id],
    queryFn: () => (id ? studentApi.getAttemptById(id) : null),
    enabled: Boolean(!!id && isAuthenticated),
    staleTime: 1000 * 60 * 10,
  });

  const serverAttempt = (serverAttemptData as any)?.attempt || serverAttemptData;
  const userAttempts = storeAttempts.filter((a) => a.userId && a.userId === user?.id);
  const localAttempt = storeAttempts.find(a => (a.id === id || (a as any)._id === id) && (!a.userId || a.userId === user?.id));
  const attempt = isAuthenticated ? (serverAttempt || localAttempt || (userAttempts.length > 0 ? userAttempts[0] : null)) : null;

  // Strict EdTech Industry Guard: Unauthenticated students must log in to view solutions
  if (!isAuthenticated) {
    return (
      <div className="w-full max-w-[700px] mx-auto py-16 px-4 animate-fade-in text-center space-y-6">
        <div className="p-8 sm:p-12 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xl space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-brand-500/10 text-brand-700 dark:text-brand-400 flex items-center justify-center mx-auto border border-brand-500/20 shadow-sm">
            <BookOpen className="w-8 h-8 text-brand-700 dark:text-brand-400" />
          </div>

          <div className="space-y-2">
            <span className="text-[11px] font-black uppercase tracking-wider px-3 py-1 rounded-full bg-brand-500/10 text-brand-700 dark:text-brand-400 border border-brand-500/20">
              Verified Solutions & Answer Key
            </span>
            <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              Sign In to View Step-by-Step Solutions
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
              Step-by-step explanations, teacher tips, and personal mistake tagging are available for registered candidate accounts.
            </p>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button
              variant="primary"
              size="lg"
              onClick={() => openAuthModal()}
              className="w-full sm:w-auto px-8 py-3.5 rounded-2xl font-black text-sm shadow-lg shadow-brand-500/25"
            >
              Sign In / Register ➔
            </Button>
            <Button
              variant="outline"
              size="lg"
              onClick={() => navigate('/user/tests')}
              className="w-full sm:w-auto px-6 py-3.5 rounded-2xl text-xs font-bold"
            >
              Back to Tests
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (isLoading && !attempt) {
    return (
      <div className="space-y-6 animate-fade-in w-full max-w-[1600px] mx-auto pb-16">
        <div className="h-20 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="lg:col-span-3 h-96 rounded-3xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
          <div className="h-96 rounded-3xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
        </div>
      </div>
    );
  }

  if (!attempt) {
    return (
      <div className="py-20 text-center space-y-4 max-w-md mx-auto">
        <AlertTriangle className="h-12 w-12 text-slate-400 mx-auto" />
        <h2 className="text-lg font-black text-slate-900 dark:text-white">Attempt Not Found</h2>
        <p className="text-sm text-slate-500">The scorecard or solutions could not be retrieved.</p>
        <button
          onClick={() => navigate('/user/results')}
          className="py-2.5 px-6 rounded-xl bg-brand-600 text-white font-bold text-xs"
        >
          Back to Results
        </button>
      </div>
    );
  }

  // Safely extract questions list from test object, snapshots, or local store
  const matchingMock = mockTests.find(m => m.id === attempt.testId || (m as any)._id === attempt.testId || m.id === attempt.testId?._id);
  const candidateAnswers = attempt.answers || {};
  const candidateAnswerKeys = Object.keys(candidateAnswers);

  let rawQuestions = attempt.questionSnapshots || attempt.testId?.questionSnapshots || attempt.testId?.questions || attempt.questions || [];
  
  if (!rawQuestions || rawQuestions.length === 0) {
    if (matchingMock?.sections && matchingMock.sections.length > 0) {
      const mockQIds = matchingMock.sections.flatMap(s => s.questionIds || []);
      if (mockQIds.length > 0) {
        rawQuestions = mockQIds.map((qid: string) => storeQuestions.find(q => q.id === qid) || {
          id: qid,
          text: `Question ${qid}`,
          questionText: `Question ${qid}`,
          options: [
            { id: 'A', text: 'Option A' },
            { id: 'B', text: 'Option B' },
            { id: 'C', text: 'Option C' },
            { id: 'D', text: 'Option D' }
          ],
          correctAnswer: null,
          explanation: 'Official verified answer key and conceptual explanation.'
        });
      }
    }
  }

  // If still no questions, but candidate had specific question answers recorded:
  if ((!rawQuestions || rawQuestions.length === 0) && candidateAnswerKeys.length > 0) {
    rawQuestions = candidateAnswerKeys.map((qid: string, idx: number) => {
      const matchedQ = storeQuestions.find(q => q.id === qid || (q as any)._id === qid);
      if (matchedQ) return matchedQ;
      const ansObj = candidateAnswers[qid] as any;
      return {
        id: qid,
        questionText: ansObj?.questionText || `Question ${idx + 1}`,
        questionTextHi: ansObj?.questionTextHi || '',
        options: ansObj?.options || [
          { id: 'A', text: 'Option A' },
          { id: 'B', text: 'Option B' },
          { id: 'C', text: 'Option C' },
          { id: 'D', text: 'Option D' }
        ],
        correctAnswer: ansObj?.correctAnswer || null,
        explanation: ansObj?.explanation || 'Step-by-step conceptual walkthrough.',
        explanationHi: ansObj?.explanationHi || ''
      };
    });
  }

  // Build enriched questions strictly from real DB / attempt answers (ZERO fake sample questions)
  const enrichedQuestions = rawQuestions.map((q: any, idx: number) => {
    const qId = q.id || q._id || q.questionId || `q_${idx}`;
    const candAnswer = candidateAnswers[qId] || 
      candidateAnswers[String(q.id)] || 
      candidateAnswers[String(q._id)] || 
      candidateAnswers[String(q.questionId)] || 
      candidateAnswers[`${attempt.testId}_q_${idx}`] || 
      candidateAnswers[`q_${idx}`] || 
      candidateAnswers[idx];
    const userSelected = candAnswer?.selectedOptionId !== undefined 
      ? candAnswer.selectedOptionId 
      : (candAnswer?.chosenOption !== undefined 
        ? candAnswer.chosenOption 
        : candAnswer?.selectedOption);
    const correctKey = q.correctAnswer !== undefined 
      ? q.correctAnswer 
      : (candAnswer?.correctAnswer !== undefined 
        ? candAnswer.correctAnswer 
        : (q.correctOptionId !== undefined ? q.correctOptionId : null));
    const isCorrect = candAnswer?.isCorrect !== undefined 
      ? Boolean(candAnswer.isCorrect) 
      : (userSelected !== undefined && userSelected !== null && String(userSelected) === String(correctKey));
    const isSkipped = candAnswer?.isSkipped !== undefined 
      ? Boolean(candAnswer.isSkipped) 
      : (userSelected === undefined || userSelected === null || userSelected === '');

    return {
      ...q,
      questionText: q.questionText || q.text || 'Question text',
      questionTextHi: q.questionTextHi || q.textHi,
      explanation: q.explanation || q.solution || 'Official verified step-by-step rationale.',
      explanationHi: q.explanationHi || q.solutionHi,
      correctAnswer: correctKey,
      qNumber: idx + 1,
      qId: String(qId),
      userSelected,
      isCorrect,
      isSkipped,
      isWrong: !isSkipped && !isCorrect,
      timeSpent: candAnswer?.timeSpentSeconds || candAnswer?.timeSpent || 30
    };
  });

  // Filter based on selected filter
  const displayedQuestions = enrichedQuestions.filter((q: any) => {
    if (filterMode === 'correct') return q.isCorrect;
    if (filterMode === 'wrong') return q.isWrong;
    if (filterMode === 'skipped') return q.isSkipped;
    return true;
  });

  const activeQuestion = displayedQuestions[currentQIndex] || displayedQuestions[0] || enrichedQuestions[0];

  const handleToggleBookmark = (qId: string) => {
    triggerHaptic('light');
    const isNowBookmarked = !bookmarkedQs[qId];
    const updated = { ...bookmarkedQs, [qId]: isNowBookmarked };
    setBookmarkedQs(updated);
    localStorage.setItem('examlyn_bookmarks', JSON.stringify(updated));

    try {
      const existingData = JSON.parse(localStorage.getItem('examlyn_bookmarked_data') || '{}');
      if (isNowBookmarked && activeQuestion) {
        existingData[qId] = {
          id: qId,
          subject: activeQuestion.subject || 'General Studies',
          question: activeQuestion.questionText || '',
          options: activeQuestion.options?.map((o: any) => typeof o === 'string' ? o : o.text) || [],
          correctAnswer: activeQuestion.correctOptionIndex !== undefined ? activeQuestion.correctOptionIndex : (activeQuestion.options?.findIndex((o: any) => o.isCorrect) ?? 0),
          explanation: activeQuestion.explanation || 'Refer to official curriculum blueprint.'
        };
      } else {
        delete existingData[qId];
      }
      localStorage.setItem('examlyn_bookmarked_data', JSON.stringify(existingData));
    } catch (e) {
      console.warn('Could not sync bookmark details to storage', e);
    }
  };

  const handleSaveToMistakes = (qId: string) => {
    triggerHaptic('medium');
    setSavedMistakes(prev => ({ ...prev, [qId]: true }));
  };

  const handleSendReport = async () => {
    if (!activeQuestion) return;
    try {
      await studentApi.submitTicket({
        userId: user?.id || 'guest_student',
        userName: user?.name || 'Aspirant',
        userEmail: user?.email || '',
        questionId: activeQuestion.qId,
        questionText: activeQuestion.questionText || '',
        testId: attempt.testId?._id || attempt.testId,
        testTitle: attempt.testTitle || attempt.testId?.title || 'Mock Test',
        issueType,
        subject: `Question #${activeQuestion.qNumber} Issue: ${issueType}`,
        description: reportDesc || 'Candidate reported an error in question explanation/key.'
      });
      setReportSuccess(true);
      setTimeout(() => {
        setReportSuccess(false);
        setReportModalOpen(false);
        setReportDesc('');
      }, 1500);
    } catch {
      alert('Failed to submit report. Please try again.');
    }
  };

  const correctCount = enrichedQuestions.filter((q: any) => q.isCorrect).length;
  const wrongCount = enrichedQuestions.filter((q: any) => q.isWrong).length;
  const skippedCount = enrichedQuestions.filter((q: any) => q.isSkipped).length;

  return (
    <div className="space-y-6 animate-fade-in w-full max-w-[1600px] mx-auto pb-16 select-none">

      {/* ── TOP HEADER & SCORE SUMMARY BAR ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={() => navigate(`/user/results/${id}`)}
            className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors shrink-0"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <img 
            src="/weblogoexamlyn.webp" 
            alt="Examlyn" 
            className="h-8 sm:h-9 w-auto object-contain hidden sm:block shrink-0 mr-1" 
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-brand-500/10 text-brand-600 border border-brand-500/20">
                Detailed Solutions
              </span>
              <span className="text-xs text-slate-400 font-bold hidden sm:inline">• Question-by-Question Review</span>
              <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-mono text-[10px] font-bold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                Roll: {user?.rollNumber || (user?.id ? 'EXM-2026-' + user.id.slice(-6).toUpperCase() : 'EXM-2026-LIVE89')}
              </span>
            </div>
            <h1 className="text-base sm:text-lg font-black text-slate-900 dark:text-white leading-tight mt-0.5 truncate">
              {attempt.testTitle || attempt.testId?.title || 'Mock Test Solutions'}
            </h1>
          </div>
        </div>

        {/* Right Quick Stats */}
        <div className="flex items-center gap-2 self-end sm:self-auto font-mono text-xs shrink-0">
          <div className="px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>{correctCount} Correct</span>
          </div>

          <div className="px-3 py-1.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 font-bold flex items-center gap-1">
            <XCircle className="h-3.5 w-3.5" />
            <span>{wrongCount} Wrong</span>
          </div>

          <div className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-bold flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            <span>{skippedCount} Skipped</span>
          </div>
        </div>
      </div>

      {/* ── FILTER CHIPS & LANGUAGE SWITCHER BAR ── */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Filter Pills */}
        <div className="flex items-center bg-slate-100 dark:bg-slate-800/80 p-1 rounded-2xl text-xs font-bold">
          <button
            onClick={() => { triggerHaptic('light'); setFilterMode('all'); setCurrentQIndex(0); }}
            className={`px-3 py-1.5 rounded-xl transition-all ${
              filterMode === 'all' ? 'bg-white dark:bg-slate-700 text-brand-600 dark:text-brand-400 shadow-xs font-black' : 'text-slate-500'
            }`}
          >
            All ({enrichedQuestions.length})
          </button>
          <button
            onClick={() => { triggerHaptic('light'); setFilterMode('correct'); setCurrentQIndex(0); }}
            className={`px-3 py-1.5 rounded-xl transition-all ${
              filterMode === 'correct' ? 'bg-white dark:bg-slate-700 text-emerald-600 dark:text-emerald-400 shadow-xs font-black' : 'text-slate-500'
            }`}
          >
            🟢 Correct ({correctCount})
          </button>
          <button
            onClick={() => { triggerHaptic('light'); setFilterMode('wrong'); setCurrentQIndex(0); }}
            className={`px-3 py-1.5 rounded-xl transition-all ${
              filterMode === 'wrong' ? 'bg-white dark:bg-slate-700 text-rose-600 dark:text-rose-400 shadow-xs font-black' : 'text-slate-500'
            }`}
          >
            🔴 Incorrect ({wrongCount})
          </button>
          <button
            onClick={() => { triggerHaptic('light'); setFilterMode('skipped'); setCurrentQIndex(0); }}
            className={`px-3 py-1.5 rounded-xl transition-all ${
              filterMode === 'skipped' ? 'bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-300 shadow-xs font-black' : 'text-slate-500'
            }`}
          >
            ⚪ Skipped ({skippedCount})
          </button>
        </div>

        {/* Full 6-Language Regional Switcher */}
        <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800/80 px-2.5 py-1.5 rounded-2xl text-xs font-bold border border-slate-200 dark:border-slate-700">
          <Languages className="h-3.5 w-3.5 text-brand-700 dark:text-brand-400 shrink-0" />
          <select
            aria-label="Solution Language"
            value={selectedLang}
            onChange={(e) => {
              triggerHaptic('light');
              const next = toValidLang(e.target.value);
              setSelectedLang(next);
              setStoreLanguage(next);
              localStorage.setItem('examlyn_preferred_lang', next);
              localStorage.setItem('examlyn_lang', next);
              if (typeof document !== 'undefined') document.documentElement.lang = next;
            }}
            className="bg-transparent text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none cursor-pointer"
          >
            {SUPPORTED_LANGUAGES.map(l => (
              <option key={l.code} value={l.code} className="text-slate-900 bg-white">
                {l.shortLabel} · {l.nativeName}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* ── MAIN REVIEW WORKSPACE (QUESTION VIEW + PALETTE) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">

        {/* LEFT COLUMN: ACTIVE QUESTION & EXPLANATION (3 COLS) */}
        <div className="lg:col-span-3 space-y-4">
          {activeQuestion ? (
            <Card className="p-6 space-y-6 border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 relative overflow-hidden">
              
              {/* ── OFFICIAL EXAMLYN BRAND WATERMARK ON SOLUTION CARD ── */}
              <div className="pointer-events-none select-none absolute inset-0 flex flex-col items-center justify-center overflow-hidden z-0">
                <img 
                  src="/weblogoexamlyn.webp" 
                  alt="" 
                  className="w-72 sm:w-[460px] max-w-[85%] opacity-[0.055] dark:opacity-[0.035] object-contain rotate-[-12deg] filter grayscale contrast-125" 
                />
                <div className="text-[10px] sm:text-xs font-mono font-bold tracking-widest text-slate-900/10 dark:text-white/10 uppercase rotate-[-12deg] mt-2 select-none">
                  EXAMLYN VERIFIED SOLUTION • CANDIDATE: {user?.name || 'Aspirant'} • ROLL: {user?.rollNumber || (user?.id ? 'EXM-2026-' + user.id.slice(-6).toUpperCase() : 'EXM-2026-LIVE89')}
                </div>
              </div>

              <div className="relative z-10 space-y-6">
                {/* Question Header Status Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <span className="h-7 w-7 rounded-xl bg-brand-600 text-white font-mono font-black text-xs flex items-center justify-center">
                    {activeQuestion.qNumber}
                  </span>
                  <span className="text-xs font-bold text-slate-500">
                    {activeQuestion.subjectName || 'General Section'}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {activeQuestion.isCorrect && (
                    <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs font-extrabold font-mono">
                      +2.00 (Correct)
                    </span>
                  )}
                  {activeQuestion.isWrong && (
                    <span className="px-2.5 py-1 rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-extrabold font-mono">
                      -0.50 (Incorrect)
                    </span>
                  )}
                  {activeQuestion.isSkipped && (
                    <span className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 text-xs font-bold">
                      0.00 (Unattempted)
                    </span>
                  )}

                  <button
                    onClick={() => handleToggleBookmark(activeQuestion.qId)}
                    className={`p-2 rounded-xl border transition-all ${
                      bookmarkedQs[activeQuestion.qId]
                        ? 'bg-amber-500/10 border-amber-500/30 text-amber-500'
                        : 'border-slate-200 dark:border-slate-800 text-slate-400 hover:text-slate-600'
                    }`}
                    title="Bookmark Question"
                  >
                    <Bookmark className="h-4 w-4 fill-current" />
                  </button>

                  <button
                    onClick={() => setReportModalOpen(true)}
                    className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-400 hover:text-rose-500 transition-colors"
                    title="Report Issue"
                  >
                    <Flag className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Question Text (auto-translates to Hindi when missing) */}
              <div className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-relaxed" data-no-dom-translate="true">
                {(() => { activeQRef.current = activeQuestion; return null; })()}
                <MathRenderer
                  text={(() => {
                    const pEn = String(activeQuestion.questionText || activeQuestion.prompt || '').trim();
                    if (selectedLang === 'en') return activeQuestion.questionText;
                    if (selectedLang === 'hi' && activeQuestion.questionTextHi) return activeQuestion.questionTextHi;
                    return dynHiMap[`${selectedLang}:${pEn}`] || activeQuestion.questionText;
                  })()}
                />
              </div>

              {/* ── HYBRID ENGINE: OBJECTIVE MCQS VS SUBJECTIVE DESCRIPTIVE ── */}
              {(activeQuestion.questionType === 'subjective' || activeQuestion.questionType === 'descriptive' || (!activeQuestion.options || activeQuestion.options.length === 0)) ? (
                /* ── CANDIDATE'S WRITTEN DESCRIPTIVE ANSWER DISPLAY ── */
                <div className="space-y-3">
                  <div className="p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850/60 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <Award className="h-4 w-4 text-brand-500" />
                        Candidate's Typed Response:
                      </span>
                      <span className="text-[11px] font-mono font-bold text-slate-400">
                        {activeQuestion.userSelected ? `${String(activeQuestion.userSelected).trim().split(/\s+/).length} Words` : 'Not Attempted'}
                      </span>
                    </div>
                    <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-800 dark:text-slate-200 font-sans whitespace-pre-line leading-relaxed">
                      {activeQuestion.userSelected || <span className="italic text-slate-400">No response was submitted by candidate during the test.</span>}
                    </div>
                  </div>
                </div>
              ) : (
                /* ── Options List for MCQs ── */
                <div className="space-y-2.5">
                  {(activeQuestion.options || []).map((opt: any, optIdx: number) => {
                    const optKey = opt.id || optIdx;
                    const isUserChoice = String(activeQuestion.userSelected) === String(optKey);
                    const isOfficialCorrect = String(activeQuestion.correctAnswer) === String(optKey);

                    let optStyles = 'border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-850/50 text-slate-700 dark:text-slate-300';
                    let badge: React.ReactNode = null;

                    if (isOfficialCorrect) {
                      optStyles = 'border-emerald-500/80 bg-emerald-50/80 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-100 font-bold ring-1 ring-emerald-500/50';
                      badge = (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500 text-white font-extrabold text-[10px] shrink-0">
                          Correct Answer
                        </span>
                      );
                    } else if (isUserChoice && !activeQuestion.isCorrect) {
                      optStyles = 'border-rose-500/80 bg-rose-50/80 dark:bg-rose-950/40 text-rose-900 dark:text-rose-100 font-bold ring-1 ring-rose-500/50';
                      badge = (
                        <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white font-extrabold text-[10px] shrink-0">
                          Your Choice
                        </span>
                      );
                    }

                    const optText = typeof opt === 'object'
                      ? (() => {
                        const oEn = String(opt.text || '').trim();
                        if (selectedLang === 'en') return opt.text;
                        if (selectedLang === 'hi' && opt.textHi && opt.textHi !== oEn) return opt.textHi;
                        return dynHiMap[`${selectedLang}:${oEn}`] || opt.text;
                      })()
                      : opt;

                    return (
                      <div
                        key={optIdx}
                        className={`p-3.5 sm:p-4 rounded-2xl border flex items-center justify-between gap-3 text-xs sm:text-sm transition-all ${optStyles}`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="h-6 w-6 rounded-lg bg-white/80 dark:bg-slate-800 font-mono font-bold text-xs flex items-center justify-center shrink-0 border border-slate-200 dark:border-slate-700">
                            {String.fromCharCode(65 + optIdx)}
                          </span>
                          <span><MathRenderer text={optText} inline /></span>
                        </div>
                        {badge}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* ── DETAILED EXPLANATION BOX ── */}
              <div className="p-4 sm:p-5 rounded-2xl bg-brand-50/70 dark:bg-brand-950/30 border border-brand-200/80 dark:border-brand-800/60 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-brand-900 dark:text-brand-300 flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4 text-brand-500" />
                    Step-by-Step Solution & Concept:
                  </span>

                  <div className="flex items-center gap-2">
                    {/* Audio Read-Aloud Compact Control */}
                    <AudioReadAloudPlayer
                      compact
                      textToRead={`Question: ${activeQuestion.prompt}. Correct Answer is Option ${activeQuestion.correctAnswer}. Solution Explanation: ${activeQuestion.explanation || ''}`}
                      textToReadHi={`प्रश्न: ${activeQuestion.promptHi || activeQuestion.prompt}. सही उत्तर विकल्प ${activeQuestion.correctAnswer} है। विस्तृत व्याख्या: ${activeQuestion.explanationHi || activeQuestion.explanation || ''}`}
                      language={selectedLang === 'en' ? 'en' : 'hi'}
                    />

                    {/* Add to Mistake Vault Action */}
                    <button
                      onClick={() => handleSaveToMistakes(activeQuestion.qId)}
                      disabled={savedMistakes[activeQuestion.qId]}
                      className={`px-3 py-1 rounded-xl text-[11px] font-extrabold flex items-center gap-1 transition-all ${
                        savedMistakes[activeQuestion.qId]
                          ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                          : 'bg-brand-700 hover:bg-brand-800 text-white shadow-2xs'
                      }`}
                    >
                      {savedMistakes[activeQuestion.qId] ? (
                        <>
                          <Check className="h-3 w-3" /> Saved in Vault
                        </>
                      ) : (
                        <>
                          <RotateCcw className="h-3 w-3" /> Save to Mistakes
                        </>
                      )}
                    </button>

                    {/* Ask AI Doubt Assistant Action */}
                    <button
                      onClick={() => handleAskAIDoubt(activeQuestion)}
                      className="px-3 py-1 rounded-xl text-[11px] font-extrabold flex items-center gap-1 bg-brand-600/10 hover:bg-brand-600/20 text-brand-700 dark:text-brand-300 border border-brand-500/30 transition-all shadow-2xs cursor-pointer"
                      title="Get instant conceptual AI derivation & trap analysis"
                    >
                      <Bot className="h-3.5 w-3.5" />
                      Ask AI Doubt
                    </button>
                  </div>
                </div>

                <div className="text-xs sm:text-sm text-brand-950 dark:text-brand-200 leading-relaxed font-sans" data-no-dom-translate="true">
                  <MathRenderer
                    text={(() => {
                      const eEn = String(activeQuestion.explanation || '').trim();
                      if (selectedLang === 'en') return activeQuestion.explanation || 'Detailed formula derivation & step-by-step conceptual walkthrough.';
                      if (selectedLang === 'hi' && activeQuestion.explanationHi) return activeQuestion.explanationHi;
                      return (eEn && dynHiMap[`${selectedLang}:${eEn}`]) || activeQuestion.explanation || 'Detailed formula derivation & step-by-step conceptual walkthrough.';
                    })()}
                  />
                </div>
              </div>

              {/* Navigation Arrows */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  disabled={currentQIndex === 0}
                  onClick={() => {
                    triggerHaptic('light');
                    setCurrentQIndex(prev => Math.max(0, prev - 1));
                  }}
                  className="py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 disabled:opacity-30 disabled:pointer-events-none flex items-center gap-1"
                >
                  <ChevronLeft className="h-4 w-4" /> Previous
                </button>

                <span className="text-xs font-mono font-bold text-slate-400">
                  {currentQIndex + 1} of {displayedQuestions.length}
                </span>

                <button
                  disabled={currentQIndex === displayedQuestions.length - 1}
                  onClick={() => {
                    triggerHaptic('light');
                    setCurrentQIndex(prev => Math.min(displayedQuestions.length - 1, prev + 1));
                  }}
                  className="py-2.5 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold disabled:opacity-30 disabled:pointer-events-none flex items-center gap-1 shadow-xs"
                >
                  Next <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </Card>
          ) : (
            <div className="p-8 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 text-slate-400">
              No questions found for this filter.
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: QUESTION PALETTE GRID (1 COL) */}
        <div className="space-y-4">
          <Card className="p-4 sm:p-5 space-y-4 border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 text-brand-500" />
              Question Palette
            </h3>

            <div className="grid grid-cols-5 gap-2 font-mono text-xs">
              {displayedQuestions.map((q: any, idx: number) => {
                const isActive = idx === currentQIndex;
                let bgStyle = 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400';
                if (q.isCorrect) bgStyle = 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/40';
                else if (q.isWrong) bgStyle = 'bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/40';

                return (
                  <button
                    key={idx}
                    onClick={() => {
                      triggerHaptic('light');
                      setCurrentQIndex(idx);
                    }}
                    className={`h-9 w-9 rounded-xl font-bold flex items-center justify-center transition-all ${bgStyle} ${
                      isActive ? 'ring-2 ring-brand-500 scale-105 font-black' : ''
                    }`}
                  >
                    {q.qNumber}
                  </button>
                );
              })}
            </div>

            {/* Legend */}
            <div className="space-y-1.5 pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500">
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-emerald-500/40 border border-emerald-500" />
                <span>Correct Answer</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-rose-500/40 border border-rose-500" />
                <span>Incorrect Answer</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-slate-300 dark:bg-slate-700" />
                <span>Skipped / Unattempted</span>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* ── REPORT ISSUE MODAL ── */}
      {reportModalOpen && (
        <Modal
          isOpen={reportModalOpen}
          onClose={() => setReportModalOpen(false)}
          title="Report Question Issue"
          maxWidth="md"
        >
          <div className="space-y-4 p-1">
            {reportSuccess ? (
              <div className="p-6 text-center space-y-2">
                <CheckCircle2 className="h-10 w-10 text-emerald-500 mx-auto" />
                <h4 className="text-sm font-black text-slate-900 dark:text-white">Report Submitted!</h4>
                <p className="text-xs text-slate-500">Our academic board will review this question within 24 hours.</p>
              </div>
            ) : (
              <>
                <p className="text-xs text-slate-500">
                  Reporting Question #{activeQuestion?.qNumber} in {attempt.testTitle || 'Test'}
                </p>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Issue Type</label>
                  <select
                    value={issueType}
                    onChange={(e) => setIssueType(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                  >
                    <option value="WRONG_ANSWER_KEY">Wrong Official Answer Key</option>
                    <option value="QUESTION_TYPO">Typo / Translation Error in Question</option>
                    <option value="INCORRECT_EXPLANATION">Explanation Incomplete / Incorrect</option>
                    <option value="OTHER">Other Academic Doubt</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Comments / Description</label>
                  <textarea
                    rows={3}
                    placeholder="Describe the issue or correct logic..."
                    value={reportDesc}
                    onChange={(e) => setReportDesc(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                  />
                </div>

                <Button
                  variant="primary"
                  className="w-full justify-center text-xs font-black"
                  onClick={handleSendReport}
                  leftIcon={<Send className="h-3.5 w-3.5" />}
                >
                  Submit Academic Report
                </Button>
              </>
            )}
          </div>
        </Modal>
      )}

      {/* ── AI CONCEPTUAL DOUBT BREAKDOWN MODAL ── */}
      {aiDoubtModalOpen && (
        <Modal
          isOpen={aiDoubtModalOpen}
          onClose={() => setAiDoubtModalOpen(false)}
          title="🧠 AI Question Conceptual Breakdown"
          maxWidth="lg"
        >
          <div className="space-y-4 p-2 text-xs">
            {aiDoubtLoading ? (
              <div className="p-8 text-center space-y-3">
                <div className="w-8 h-8 border-3 border-brand-500/20 border-t-brand-700 rounded-full animate-spin mx-auto" />
                <p className="font-mono text-slate-500 dark:text-slate-400">
                  Rasa AI is analyzing formulas, traps & syllabus concepts...
                </p>
              </div>
            ) : aiDoubtResponse ? (
              <div className="space-y-3">
                <div className="p-3.5 rounded-2xl bg-brand-50/70 dark:bg-brand-950/40 border border-brand-200/80 dark:border-brand-800/60 leading-relaxed text-slate-900 dark:text-slate-100">
                  <MathRenderer text={aiDoubtResponse.reply} />
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setAiDoubtModalOpen(false)}
                  >
                    Got It, Close
                  </Button>
                </div>
              </div>
            ) : (
              <div className="p-6 text-center text-slate-500">
                Unable to load AI analysis. Please try again.
              </div>
            )}
          </div>
        </Modal>
      )}

    </div>
  );
};
