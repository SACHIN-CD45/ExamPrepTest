import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { 
  Globe2, 
  Search, 
  Calendar, 
  Flame, 
  Zap, 
  Download, 
  ExternalLink, 
  CheckCircle2, 
  BookOpen, 
  Sparkles, 
  ArrowRight,
  Share2,
  Languages
} from 'lucide-react';
import { studentApi } from '../../../lib/api';
import { Card, Badge, Button, CurrentAffairsSkeleton } from '../../../components/ui';
import { triggerHaptic } from '../../../lib/utils';
import { useStore } from '../../../store/useStore';

const CATEGORIES = [
  'National', 'International', 'Economy & Banking', 'Defense & Security',
  'Sports', 'Science & Tech', 'Awards & Appointments', 'State Current Affairs'
];

export const CurrentAffairsScreen: React.FC = () => {
  const navigate = useNavigate();
  const { requireAuth } = useStore();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [langMap, setLangMap] = useState<Record<string, 'en' | 'hi'>>({});

  const { data: currentAffairs = [], isLoading } = useQuery({
    queryKey: ['student-current-affairs', selectedCategory],
    queryFn: () => studentApi.getCurrentAffairs({ category: selectedCategory }),
  });

  const { data: dailyQuiz } = useQuery({
    queryKey: ['student-daily-quiz'],
    queryFn: () => studentApi.getDailyQuiz(),
    staleTime: 1000 * 60 * 10,
  });

  const toggleLang = (id: string) => {
    triggerHaptic('light');
    setLangMap(prev => ({
      ...prev,
      [id]: prev[id] === 'hi' ? 'en' : 'hi'
    }));
  };

  const handleStartDailyQuiz = () => {
    triggerHaptic('heavy');
    requireAuth(() => {
      if (dailyQuiz?.id) {
        navigate(`/user/tests/${dailyQuiz.id}/instructions`);
      } else {
        navigate('/user/tests');
      }
    });
  };

  const filteredItems = currentAffairs.filter((item: any) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch = 
      item.title?.toLowerCase().includes(q) ||
      item.titleHi?.toLowerCase().includes(q) ||
      item.summary?.toLowerCase().includes(q) ||
      item.summaryHi?.toLowerCase().includes(q);
    return matchesSearch;
  });

  return (
    <div className="space-y-6 sm:space-y-8 animate-fade-in w-full max-w-[1600px] mx-auto pb-16">
      
      {/* ─────────────────────────────────────────────────────────────
          1. DAILY SPEED QUIZ HERO PROMO
      ───────────────────────────────────────────────────────────── */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-950 via-slate-900 to-brand-950 text-white p-6 sm:p-8 border border-indigo-500/30 shadow-floating">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2 max-w-xl">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-black border border-amber-500/30 font-mono">
                <Flame className="h-3 w-3 fill-amber-400 text-amber-400" />
                DAILY HABIT ARENA
              </span>
              <span className="text-xs text-indigo-200">• 10 MCQs in 10 Mins</span>
            </div>

            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              Today's Current Affairs & Daily Speed Drill
            </h1>
            <p className="text-xs sm:text-sm text-indigo-200/90 leading-relaxed">
              Solve today's high-yield government exam MCQs, maintain your 7-Day Flame Streak, and rank on the All India Daily Leaderboard.
            </p>
          </div>

          <div className="shrink-0">
            <Button
              onClick={handleStartDailyQuiz}
              className="bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-slate-950 font-black shadow-lg shadow-amber-500/20 px-6 py-3 text-sm rounded-2xl flex items-center gap-2"
            >
              <Zap className="h-4 w-4 fill-slate-950" />
              Take Today's 10-Min Quiz
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          2. HEADER & SEARCH BAR
      ───────────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20">
              Exam Target Capsules
            </span>
            <span className="text-xs text-slate-500 font-bold">• Bilingual Ready (English & हिन्दी)</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight mt-1 flex items-center gap-2">
            <Globe2 className="h-6 w-6 text-brand-600 dark:text-brand-400" />
            Daily News & General Awareness
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Bite-sized daily exam capsules prepared specifically for SSC, Banking, Railways and State PSC exams.
          </p>
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search news headline..."
            className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 transition-all shadow-xs"
          />
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          3. CATEGORY PILLS
      ───────────────────────────────────────────────────────────── */}
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide -mx-1 px-1">
        <button
          onClick={() => setSelectedCategory('all')}
          className={`shrink-0 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            selectedCategory === 'all'
              ? 'bg-brand-600 text-white shadow-xs'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          All Topics ({currentAffairs.length})
        </button>
        {CATEGORIES.map(cat => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`shrink-0 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              selectedCategory === cat
                ? 'bg-brand-600 text-white shadow-xs'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* ─────────────────────────────────────────────────────────────
          4. CURRENT AFFAIRS CARDS GRID
      ───────────────────────────────────────────────────────────── */}
      {isLoading && currentAffairs.length === 0 ? (
        <CurrentAffairsSkeleton count={3} />
      ) : filteredItems.length === 0 ? (
        <div className="text-center py-16 px-4 rounded-3xl border border-dashed border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
          <Globe2 className="h-12 w-12 text-slate-300 dark:text-slate-600 mx-auto" />
          <p className="text-base font-bold text-slate-700 dark:text-slate-300">No Current Affairs for this category</p>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Today's capsules are updated every morning by the editorial team.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredItems.map((item: any) => {
            const isHi = langMap[item._id] === 'hi' && (item.titleHi || item.summaryHi);
            const activeTitle = (isHi && item.titleHi) ? item.titleHi : item.title;
            const activeSummary = (isHi && item.summaryHi) ? item.summaryHi : item.summary;
            const activeTakeaways = (isHi && item.keyTakeawaysHi?.length > 0) ? item.keyTakeawaysHi : item.keyTakeaways;

            return (
              <Card
                key={item._id}
                className="p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 hover:border-brand-500/40 transition-all space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <Badge variant="brand" size="sm">
                      {item.category}
                    </Badge>
                    <span className="text-xs text-slate-400 font-mono flex items-center gap-1">
                      <Calendar className="h-3 w-3 text-brand-500" />
                      {new Date(item.date || item.createdAt).toLocaleDateString([], { day: '2-digit', month: 'short', year: 'numeric' })}
                    </span>
                  </div>

                  {/* Dual Language Switcher Button */}
                  {(item.titleHi || item.summaryHi) && (
                    <button
                      onClick={() => toggleLang(item._id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold border transition-colors ${
                        isHi
                          ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <Languages className="h-3.5 w-3.5" />
                      <span>{isHi ? 'हिन्दी Mode' : 'English Mode'}</span>
                    </button>
                  )}
                </div>

                <div className="space-y-2">
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-snug">
                    {activeTitle}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                    {activeSummary}
                  </p>
                </div>

                {activeTakeaways?.length > 0 && (
                  <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-850/70 border border-slate-100 dark:border-slate-800 space-y-1.5">
                    <p className="text-[11px] uppercase font-bold text-brand-600 dark:text-brand-400 flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5" />
                      High-Yield Exam Highlights:
                    </p>
                    <ul className="text-xs text-slate-700 dark:text-slate-300 space-y-1 list-disc pl-4 leading-relaxed">
                      {activeTakeaways.map((pt: string, idx: number) => (
                        <li key={idx}>{pt}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800 text-xs">
                  <span className="text-[11px] text-slate-400 font-medium">Examlyn Daily Capsule</span>
                  
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => navigate(`/user/current-affairs/${item._id}`)}
                      className="text-xs font-bold"
                    >
                      Read Full Analysis ➔
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={handleStartDailyQuiz}
                      leftIcon={<Zap className="h-3.5 w-3.5" />}
                      className="text-xs font-bold"
                    >
                      Daily Quiz
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
