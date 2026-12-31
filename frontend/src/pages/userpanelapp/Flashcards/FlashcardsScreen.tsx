import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { 
  Brain, 
  RotateCw, 
  CheckCircle2, 
  Sparkles, 
  Flame, 
  Layers, 
  BookOpen, 
  Zap, 
  ChevronRight, 
  ChevronLeft, 
  Clock, 
  Trophy, 
  HelpCircle,
  ThumbsUp,
  Volume2
} from 'lucide-react';
import { Card, Badge, Button } from '../../../components/ui';
import { triggerHaptic } from '../../../lib/utils';
import { useStore } from '../../../store/useStore';
import { studentApi } from '../../../lib/api';
import { MathRenderer } from '../../../components/common/MathRenderer';

interface FlashcardItem {
  id: string;
  category: string;
  front: string;
  frontHi?: string;
  back: string;
  backHi?: string;
  keyRule: string;
  boxLevel: number; // 1 = Review Tomorrow, 2 = 3 Days, 3 = 7 Days (Mastered)
  lastReviewed?: string;
}

const INITIAL_DECKS: Record<string, FlashcardItem[]> = {};

export const FlashcardsScreen: React.FC = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useStore();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [cardIndex, setCardIndex] = useState<number>(0);
  const [isFlipped, setIsFlipped] = useState<boolean>(false);
  const [lang, setLang] = useState<'en' | 'hi'>('en');

  // Load persistent Leitner box review levels from localStorage
  const [leitnerBoxRatings, setLeitnerBoxRatings] = useState<Record<string, { level: number; reviewedAt: string }>>(() => {
    try {
      return JSON.parse(localStorage.getItem('examlyn_leitner_box_ratings') || '{}');
    } catch {
      return {};
    }
  });

  // Query live student bookmarks from MongoDB Atlas
  const { data: serverBookmarks = [] } = useQuery({
    queryKey: ['student-bookmarks-flashcards', user?.id],
    queryFn: () => (isAuthenticated ? studentApi.getBookmarks() : Promise.resolve([])),
    enabled: Boolean(isAuthenticated),
    staleTime: 1000 * 60 * 2,
  });

  // Query live student mistake vault from MongoDB Atlas
  const { data: mistakesData } = useQuery({
    queryKey: ['student-mistakes-flashcards', user?.id],
    queryFn: () => (isAuthenticated && user?.id ? studentApi.getMistakes({ userId: user.id }) : Promise.resolve({ mistakes: [] })),
    enabled: Boolean(isAuthenticated && user?.id),
    staleTime: 1000 * 60 * 2,
  });

  // Derive dynamic flashcards from Bookmarks & Mistakes
  const dynamicBookmarkCards: FlashcardItem[] = useMemo(() => {
    return (serverBookmarks || []).map((bm: any, idx: number) => {
      const q = bm.question || bm;
      const correctOpt = q.options?.find((o: any) => o.isCorrect || o.id === q.correctAnswer);
      const cardId = `bm_${bm._id || q._id || idx}`;
      const savedLevel = leitnerBoxRatings[cardId]?.level || 1;
      return {
        id: cardId,
        category: `⭐ Bookmarked: ${bm.subject || q.subjectName || 'Important Question'}`,
        front: q.questionText || 'Practice Question',
        frontHi: q.questionTextHi || undefined,
        back: `Correct Answer: ${correctOpt?.text || q.correctAnswer || 'Option'}\n\nExplanation: ${q.explanation || 'Detailed step-by-step logic.'}`,
        backHi: q.explanationHi ? `सही उत्तर: ${correctOpt?.textHi || correctOpt?.text || ''}\n\nव्याख्या: ${q.explanationHi}` : undefined,
        keyRule: `Subject: ${bm.subject || q.subjectName || 'General'} • Difficulty: ${q.difficulty || 'Medium'}`,
        boxLevel: savedLevel
      };
    });
  }, [serverBookmarks, leitnerBoxRatings]);

  const dynamicMistakeCards: FlashcardItem[] = useMemo(() => {
    return (mistakesData?.mistakes || []).map((m: any, idx: number) => {
      const q = m.question || m;
      const correctOpt = q.options?.find((o: any) => o.isCorrect || o.id === q.correctAnswer);
      const cardId = `mst_${m._id || idx}`;
      const savedLevel = leitnerBoxRatings[cardId]?.level || (m.isMastered ? 3 : 1);
      return {
        id: cardId,
        category: `❌ Error Vault: ${m.subjectName || 'Exam Correction'}`,
        front: q.questionText || m.questionText || 'Mistake from past test attempt',
        frontHi: q.questionTextHi || m.questionTextHi || undefined,
        back: `Correct Answer: ${correctOpt?.text || q.correctAnswer || 'Option'}\n\nCore Concept: ${q.explanation || m.explanation || 'Revise key concepts to eliminate repeat mistakes.'}`,
        backHi: (q.explanationHi || m.explanationHi) ? `सही उत्तर: ${correctOpt?.textHi || correctOpt?.text || ''}\n\nव्याख्या: ${q.explanationHi || m.explanationHi}` : undefined,
        keyRule: `Attempts: ${m.reviewCount || 1} • Status: ${m.isMastered ? 'Mastered' : 'Requires Spaced Practice'}`,
        boxLevel: savedLevel
      };
    });
  }, [mistakesData, leitnerBoxRatings]);

  const allCards: FlashcardItem[] = useMemo(() => {
    const baseCards = Object.values(INITIAL_DECKS).flat().map(c => ({
      ...c,
      boxLevel: leitnerBoxRatings[c.id]?.level || c.boxLevel
    }));
    return [...dynamicBookmarkCards, ...dynamicMistakeCards, ...baseCards];
  }, [dynamicBookmarkCards, dynamicMistakeCards, leitnerBoxRatings]);

  const dailyStreak = user?.streakDays || 1;

  const activeCards = allCards.filter(c => {
    if (selectedCategory === 'all') return true;
    if (selectedCategory === 'bookmarks') return c.id.startsWith('bm_');
    if (selectedCategory === 'mistakes') return c.id.startsWith('mst_');
    if (selectedCategory === 'polity') return c.category.includes('Polity');
    if (selectedCategory === 'quant') return c.category.includes('Maths');
    if (selectedCategory === 'vocab') return c.category.includes('Vocab') || c.category.includes('Hindi');
    return true;
  });

  const currentCard = activeCards[cardIndex] || activeCards[0];

  useEffect(() => {
    setIsFlipped(false);
  }, [cardIndex, selectedCategory]);

  const handleFlip = () => {
    triggerHaptic('light');
    setIsFlipped(prev => !prev);
  };

  const handleLeitnerResponse = (level: number) => {
    triggerHaptic('medium');
    if (!currentCard) return;

    const updatedRatings = {
      ...leitnerBoxRatings,
      [currentCard.id]: { level, reviewedAt: new Date().toISOString() }
    };
    setLeitnerBoxRatings(updatedRatings);
    try {
      localStorage.setItem('examlyn_leitner_box_ratings', JSON.stringify(updatedRatings));
    } catch {}

    setIsFlipped(false);

    if (cardIndex < activeCards.length - 1) {
      setCardIndex(prev => prev + 1);
    } else {
      setCardIndex(0);
    }
  };

  const categories = [
    { id: 'all', label: `🔥 All Cards (${allCards.length})` },
    ...(dynamicBookmarkCards.length > 0 ? [{ id: 'bookmarks', label: `⭐ My Bookmarks (${dynamicBookmarkCards.length})` }] : []),
    ...(dynamicMistakeCards.length > 0 ? [{ id: 'mistakes', label: `❌ Error Vault (${dynamicMistakeCards.length})` }] : []),
    { id: 'polity', label: '🏛️ Polity Articles' },
    { id: 'quant', label: '⚡ Maths Speed Formulas' },
    { id: 'vocab', label: '📖 Vocab & हिंदी व्याकरण' }
  ];

  return (
    <div className="space-y-6 sm:space-y-8 animate-fade-in w-full max-w-[1400px] mx-auto pb-16">
      
      {/* ── 1. HEADER & ACTIVE RECALL STATUS ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-3xl bg-gradient-to-r from-brand-900 via-brand-900 to-slate-950 text-white shadow-xl border border-brand-800/40">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-brand-500/20 text-brand-300 border border-brand-400/30 text-[10px] font-black uppercase tracking-wider">
              Scientific Leitner Active Recall
            </span>
            <span className="flex items-center gap-1 text-xs font-black text-amber-400">
              <Flame className="h-3.5 w-3.5 fill-current" />
              {dailyStreak} Day Streak 🔥
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
            Spaced-Repetition Smart Flashcards
          </h1>
          <p className="text-xs text-slate-300 max-w-xl">
            Retain 95%+ of GK Articles, Short Formulas, and High-Yield Vocab using scientifically spaced review intervals.
          </p>
        </div>

        {/* Language & Timer */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={() => {
              triggerHaptic('light');
              setLang(prev => prev === 'en' ? 'hi' : 'en');
            }}
            className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 text-xs font-bold transition-all"
          >
            {lang === 'hi' ? '🇮🇳 हिन्दी (Active)' : '🇬🇧 English (Active)'}
          </button>
        </div>
      </div>

      {/* ── 2. CATEGORY DECK SELECTOR ── */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => {
              triggerHaptic('light');
              setSelectedCategory(cat.id);
              setCardIndex(0);
            }}
            className={`px-4 py-2.5 rounded-2xl text-xs font-bold shrink-0 transition-all ${
              selectedCategory === cat.id
                ? 'bg-brand-600 text-white shadow-sm ring-2 ring-brand-500/30 font-black'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* ── 3. INTERACTIVE 3D FLASHCARD ARENA ── */}
      {currentCard ? (
        <div className="max-w-2xl mx-auto space-y-5">
          
          {/* Progress & Deck Info */}
          <div className="flex items-center justify-between text-xs font-bold text-slate-400 px-1">
            <span className="uppercase tracking-wider font-extrabold text-brand-600 dark:text-brand-400">
              {currentCard.category}
            </span>
            <span className="font-mono">
              Card {cardIndex + 1} of {activeCards.length}
            </span>
          </div>

          {/* Interactive Card with 3D Flip */}
          <div
            onClick={handleFlip}
            className="group relative h-[320px] sm:h-[360px] w-full cursor-pointer perspective-1000 select-none"
          >
            <div
              className={`relative h-full w-full rounded-3xl p-6 sm:p-8 flex flex-col justify-between border-2 shadow-xl transition-all duration-500 transform-style-3d ${
                isFlipped
                  ? 'bg-gradient-to-br from-brand-900 via-brand-950 to-slate-950 text-white border-brand-500/50 rotate-y-180'
                  : 'bg-gradient-to-br from-white via-brand-50/20 to-white dark:from-slate-900 dark:via-brand-950/20 dark:to-slate-900 text-slate-900 dark:text-white border-brand-200/80 dark:border-brand-900/60'
              }`}
            >
              {/* Card Top Pill */}
              <div className="flex items-center justify-between">
                <span className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-lg ${
                  isFlipped ? 'bg-brand-500/20 text-brand-300' : 'bg-brand-500/10 text-brand-600'
                }`}>
                  {isFlipped ? '💡 Answer & Core Rule' : '❓ Active Recall Prompt'}
                </span>

                <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1">
                  <RotateCw className="h-3.5 w-3.5 animate-spin-slow" />
                  Click to Flip Card
                </span>
              </div>

              {/* Card Main Content */}
              <div className="my-auto text-center space-y-3">
                <div className={`font-black tracking-tight leading-relaxed ${
                  isFlipped ? 'text-sm sm:text-base text-slate-100' : 'text-lg sm:text-2xl text-slate-900 dark:text-white'
                }`}>
                  <MathRenderer
                    text={
                      isFlipped
                        ? (lang === 'hi' && currentCard.backHi ? currentCard.backHi : currentCard.back)
                        : (lang === 'hi' && currentCard.frontHi ? currentCard.frontHi : currentCard.front)
                    }
                  />
                </div>

                {isFlipped && (
                  <div className="p-3 rounded-2xl bg-white/10 border border-white/15 text-xs text-amber-300 font-bold max-w-lg mx-auto">
                    ⭐ Key Exam Trap: {currentCard.keyRule}
                  </div>
                )}
              </div>

              {/* Card Bottom Hint */}
              <div className="text-center">
                <span className="text-[11px] text-slate-400 font-medium">
                  {isFlipped ? 'Rate your recall accuracy below:' : 'Try recalling the exact formula / article before flipping!'}
                </span>
              </div>
            </div>
          </div>

          {/* ── 4. SCIENTIFIC LEITNER INTERVAL RESPONSE BUTTONS ── */}
          <div className="grid grid-cols-3 gap-2.5 pt-2">
            <button
              onClick={() => handleLeitnerResponse(1)}
              className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/20 hover:bg-rose-100 dark:hover:bg-rose-900/40 border border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300 transition-all flex flex-col items-center justify-center gap-0.5 active:scale-95 shadow-2xs"
            >
              <span className="text-xs font-black">🔴 Hard / Forgot</span>
              <span className="text-[10px] font-medium text-rose-500">Review Tomorrow</span>
            </button>

            <button
              onClick={() => handleLeitnerResponse(2)}
              className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/20 hover:bg-amber-100 dark:hover:bg-amber-900/40 border border-amber-200 dark:border-amber-900/50 text-amber-700 dark:text-amber-300 transition-all flex flex-col items-center justify-center gap-0.5 active:scale-95 shadow-2xs"
            >
              <span className="text-xs font-black">🟡 Good / Polish</span>
              <span className="text-[10px] font-medium text-amber-500">Review in 3 Days</span>
            </button>

            <button
              onClick={() => handleLeitnerResponse(3)}
              className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/20 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 border border-emerald-200 dark:border-emerald-900/50 text-emerald-700 dark:text-emerald-300 transition-all flex flex-col items-center justify-center gap-0.5 active:scale-95 shadow-2xs"
            >
              <span className="text-xs font-black">🟢 Easy / Mastered</span>
              <span className="text-[10px] font-medium text-emerald-500">Review in 7 Days</span>
            </button>
          </div>

          {/* Navigation Arrows */}
          <div className="flex items-center justify-between pt-2">
            <button
              disabled={cardIndex === 0}
              onClick={() => {
                triggerHaptic('light');
                setCardIndex(prev => Math.max(0, prev - 1));
              }}
              className="py-2 px-4 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-600 dark:text-slate-400 disabled:opacity-30 flex items-center gap-1"
            >
              <ChevronLeft className="h-4 w-4" /> Previous Card
            </button>

            <button
              disabled={cardIndex === activeCards.length - 1}
              onClick={() => {
                triggerHaptic('light');
                setCardIndex(prev => Math.min(activeCards.length - 1, prev + 1));
              }}
              className="py-2 px-4 rounded-xl bg-brand-600 text-white text-xs font-bold disabled:opacity-30 flex items-center gap-1 shadow-2xs"
            >
              Next Card <ChevronRight className="h-4 w-4" />
            </button>
          </div>

        </div>
      ) : (
        <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 text-slate-400">
          No flashcards available in this deck.
        </div>
      )}

    </div>
  );
};
