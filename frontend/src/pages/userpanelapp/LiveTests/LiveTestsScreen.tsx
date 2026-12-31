import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Radio, 
  Clock, 
  Users, 
  Play, 
  Calendar, 
  Sparkles, 
  AlertCircle,
  Trophy,
  ArrowRight,
  Flame,
  FileText,
  Zap,
  Lock,
  Unlock,
  CheckCircle2,
  Target,
  Download,
  Share2,
  ShieldCheck,
  Check,
  Search,
  X
} from 'lucide-react';
import { useStore } from '../../../store/useStore';
import { Card, Badge, Button, Modal, TestGridSkeleton } from '../../../components/ui';
import { formatNumber, triggerHaptic, cn } from '../../../lib/utils';
import { studentApi } from '../../../lib/api';
import { isGoalMatch } from '../../../lib/goalEngine';
import { SeoHead } from '../../../components/seo/SeoHead';

import { useMemo } from 'react';

export const LiveTestsScreen: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, requireAuth, targetGoal } = useStore();
  const hasActivePass = user?.subscription?.status === 'active' || (user as any)?.isPro === true;

  const [filterByGoal, setFilterByGoal] = useState<boolean>(targetGoal?.examId !== 'all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'live' | 'upcoming' | 'completed' | 'all'>('live');
  const [currentTime, setCurrentTime] = useState(Date.now());

  // Registration & Admit Card Pass State
  const [registeredLiveTestIds, setRegisteredLiveTestIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('examlyn_registered_live_tests') || '[]');
    } catch {
      return [];
    }
  });
  const [admitCardTest, setAdmitCardTest] = useState<any | null>(null);

  // Sync 1-second countdown interval
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (targetGoal && targetGoal.examId !== 'all') {
      setFilterByGoal(true);
    }
  }, [targetGoal?.examId, targetGoal?.examName]);

  // Fetch tests from MongoDB Atlas
  const { data: serverTestsRaw = [], isLoading } = useQuery({
    queryKey: ['student-live-tests'],
    queryFn: () => studentApi.getTests(),
    staleTime: 1000 * 30,
  });

  // Fetch Today's Daily Live Test Series (IST slot-aware, strictly real DB)
  const { data: dailyLiveData } = useQuery({
    queryKey: ['student-daily-live-series'],
    queryFn: () => studentApi.getDailyLiveSeries(),
    staleTime: 1000 * 30,
  });
  const dailyTodayTests: any[] = dailyLiveData?.today || [];
  const dailyUpcomingTests: any[] = dailyLiveData?.upcoming || [];

  // Pre-registration mutation
  const registerMutation = useMutation({
    mutationFn: (testId: string) => studentApi.registerLiveTest(testId, user?.id),
    onSuccess: (data, testId) => {
      triggerHaptic('heavy');
      const updated = Array.from(new Set([...registeredLiveTestIds, testId]));
      setRegisteredLiveTestIds(updated);
      localStorage.setItem('examlyn_registered_live_tests', JSON.stringify(updated));
      queryClient.invalidateQueries({ queryKey: ['student-live-tests'] });
    },
    onError: (err, testId) => {
      // Optimistic local registration fallback
      const updated = Array.from(new Set([...registeredLiveTestIds, testId]));
      setRegisteredLiveTestIds(updated);
      localStorage.setItem('examlyn_registered_live_tests', JSON.stringify(updated));
    }
  });

  const handleRegisterClick = (test: any) => {
    triggerHaptic('medium');
    requireAuth(async () => {
      const testId = test._id || test.id;
      registerMutation.mutate(testId);
      setAdmitCardTest(test);
    });
  };

  // Fetch live categories from MongoDB Atlas (Zero hardcoding)
  const { data: serverCategories = [] } = useQuery({
    queryKey: ['student-categories-live'],
    queryFn: () => studentApi.getCategories(),
    staleTime: 1000 * 60 * 10,
  });

  const categoryFilters = useMemo(() => {
    const list = [{ id: 'all', name: 'All National Arenas', icon: '🌐' }];
    (serverCategories || []).forEach((c: any) => {
      if (c.isActive !== false) {
        list.push({
          id: String(c._id || c.slug),
          name: c.name,
          icon: c.icon || '🏛️'
        });
      }
    });
    return list;
  }, [serverCategories]);

  // Helper to test if test matches the selected category filter
  const matchesCategory = (t: any, catId: string) => {
    if (catId === 'all') return true;
    const catIds = (t.categoryIds || []).map((c: any) => String(c?._id || c));
    if (catIds.includes(catId) || String(t.categoryId?._id || t.categoryId) === catId) {
      return true;
    }
    const catObj = (serverCategories || []).find((c: any) => String(c._id) === catId || c.slug === catId);
    if (catObj) {
      const text = `${t.title || ''} ${t.examName || ''} ${t.examId?.name || ''} ${t.categoryName || ''} ${t.description || ''}`.toLowerCase();
      const catNameClean = catObj.name.toLowerCase();
      return text.includes(catNameClean);
    }
    return true;
  };

  // Deduplicate and filter by target goal & category
  const seenLiveTitles = new Set<string>();
  const serverTests = serverTestsRaw
    .filter((t: any) => {
      const cleanTitle = (t.title || '').trim().toLowerCase();
      if (!cleanTitle || seenLiveTitles.has(cleanTitle)) return false;
      seenLiveTitles.add(cleanTitle);
      return true;
    })
    .filter((t: any) => {
      if (filterByGoal && targetGoal && targetGoal.examId !== 'all') {
        if (!isGoalMatch(targetGoal, t)) return false;
      }
      return true;
    })
    .filter((t: any) => matchesCategory(t, selectedCategory))
    .filter((t: any) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const title = (t.title || '').toLowerCase();
        const exam = (t.examName || t.examId?.name || '').toLowerCase();
        return title.includes(q) || exam.includes(q);
      }
      return true;
    });

  const now = new Date(currentTime);

  // Categorize Tests based on real dates and statuses
  const liveTests = serverTests.filter((t: any) => {
    if (t.isLiveNow === true) return true;
    if (t.type === 'live' || t.status === 'live' || t.isLive) {
      if (t.endAt && new Date(t.endAt) < now) return false;
      if (t.startAt && new Date(t.startAt) > now) return false;
      return true;
    }
    return false;
  });

  const scheduledTests = serverTests.filter((t: any) => {
    if (t.liveStatus === 'upcoming' || t.status === 'scheduled') return true;
    if (t.startAt && new Date(t.startAt) > now) return true;
    return false;
  });

  const completedTests = serverTests.filter((t: any) => {
    if (t.liveStatus === 'completed' || t.status === 'completed') return true;
    if (t.endAt && new Date(t.endAt) < now && (t.type === 'live' || t.isLive)) return true;
    return false;
  });

  const handleJoinTest = (test: any) => {
    triggerHaptic('heavy');
    requireAuth(() => {
      if (!test.isFree && test.accessType !== 'free' && !hasActivePass) {
        navigate('/user/pass');
        return;
      }
      navigate(`/user/tests/${test._id || test.id}/instructions`);
    });
  };

  // Formatter for live countdown
  const getCountdownString = (dateStr?: string | Date) => {
    if (!dateStr) return 'Scheduled Soon';
    const diff = new Date(dateStr).getTime() - currentTime;
    if (diff <= 0) return 'Opening in seconds...';

    const secs = Math.floor(diff / 1000);
    const d = Math.floor(secs / 86400);
    const h = Math.floor((secs % 86400) / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;

    if (d > 0) return `${d}d : ${h}h : ${m}m : ${s}s`;
    return `${h}h : ${m}m : ${s}s`;
  };

  return (
    <div className="space-y-6 sm:space-y-8 animate-fade-in pb-16 w-full max-w-[1600px] mx-auto">
      <SeoHead
        title="Free Daily Live Mock Test Series & All-India Ranking | Examlyn"
        description="Join daily free live mock tests and All-India ranking tournaments for SSC CGL, RRB NTPC, Bihar Police, UP Police, Banking & Board exams on Examlyn."
        canonicalUrl="https://www.examlyn.in/user/live-tests"
        breadcrumbs={[
          { name: 'Home', url: '/' },
          { name: 'Live Test Series', url: '/user/live-tests' }
        ]}
      />
      
      {/* ── HEADER & SEARCH BAR ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-500/10 text-rose-500 text-[11px] font-extrabold border border-rose-500/20 uppercase tracking-wider">
              <span className="h-2 w-2 rounded-full bg-rose-500 animate-ping" />
              NATIONAL LIVE ARENA
            </span>
            <span className="text-xs text-slate-500 font-semibold">• Real-Time Examination Hall</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight mt-2 flex items-center gap-2">
            <Radio className="h-6 w-6 text-rose-500" />
            All-India Live Mock Examinations
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Compete simultaneously in scheduled live windows with thousands of verified candidates across India.
          </p>
        </div>

        {/* Live Test Search Bar */}
        <div className="relative w-full sm:w-72 shrink-0">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search live test or exam..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-9 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all shadow-2xs"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* ── CATEGORY-WISE LIVE EXAM SELECTOR (Testbook Standard) ── */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-bold text-slate-500">
          <span className="uppercase tracking-wider text-[11px]">Filter Live Exams by Category:</span>
          {selectedCategory !== 'all' && (
            <button
              onClick={() => setSelectedCategory('all')}
              className="text-brand-600 dark:text-brand-400 hover:underline cursor-pointer text-xs font-bold"
            >
              Reset to All
            </button>
          )}
        </div>
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {categoryFilters.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => {
                  triggerHaptic('light');
                  setSelectedCategory(cat.id);
                }}
                className={cn(
"px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 transition-all border flex items-center gap-1.5 cursor-pointer",
                  isSelected
                    ? "bg-rose-600 text-white border-rose-600 shadow-md shadow-rose-600/20 font-bold"
                    : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700"
                )}
              >
                <span>{cat.icon}</span>
                <span>{cat.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── TODAY'S DAILY LIVE TEST SERIES (1 Live Test Every Day from MongoDB) ── */}
      {(dailyTodayTests.length > 0 || dailyUpcomingTests.length > 0) && (
        <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-brand-800 via-brand-900 to-teal-950 text-white border border-brand-500/30 shadow-lg space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-500/20 border border-rose-400/40 text-rose-200 text-[10px] font-bold uppercase tracking-wider">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-ping" />
                Daily Live Series
              </span>
              <span className="text-xs font-bold text-brand-100">
                {dailyLiveData?.todayDateIst || ''}
              </span>
            </div>
            <span className="text-[11px] font-semibold text-teal-200">
              {dailyTodayTests.length > 0 ? `${dailyTodayTests.length} live today` : `${dailyUpcomingTests.length} upcoming`}
            </span>
          </div>

          {dailyTodayTests.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {dailyTodayTests.map((dt: any) => (
                <div key={dt.id || dt._id} className="p-4 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15 flex flex-col justify-between gap-3">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                      {dt.seriesName || 'Daily Live Series'} {dt.examName ? `• ${dt.examName}` : ''}
                    </div>
                    <h3 className="text-sm font-bold text-white mt-0.5">{dt.title}</h3>
                    <div className="text-[11px] text-brand-100/90 mt-1">
                      {dt.totalQuestions || 0} Qs • {dt.totalMarks || 0} Marks • {dt.duration || 60} Min
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('medium');
                      requireAuth(() => navigate(`/user/tests/${dt.id || dt._id}/instructions`));
                    }}
                    className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>{dt.isLiveNow ? 'Join Today’s Live Test' : 'View Live Slot'}</span>
                  </button>
                </div>
              ))}
            </div>
          )}

          {dailyUpcomingTests.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {dailyUpcomingTests.slice(0, 7).map((up: any) => (
                <div key={up.id || up._id} className="shrink-0 px-3 py-2 rounded-xl bg-white/10 border border-white/10 text-[11px]">
                  <div className="font-mono text-amber-300 font-bold text-[10px]">{up.dailySlotDate}</div>
                  <div className="font-bold text-white max-w-[170px] truncate">{up.title}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── ACTIVE GOAL LIVE ARENA BANNER ── */}
      {targetGoal && targetGoal.examId !== 'all' && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-brand-50/80 dark:bg-brand-950/40 border border-brand-200 dark:border-brand-800 text-xs shadow-xs">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-brand-500 shrink-0" />
            <div>
              <span className="text-slate-700 dark:text-slate-300">
                Live Arena for Target Goal: <strong className="text-brand-700 dark:text-brand-300">{targetGoal.examName}</strong> ({targetGoal.state})
              </span>
            </div>
            {filterByGoal && (
              <span className="px-2 py-0.5 rounded-full bg-brand-500/15 text-brand-600 dark:text-brand-400 font-bold text-[10px] border border-brand-500/20">
                Goal Filter Active
              </span>
            )}
          </div>
          <button
            onClick={() => {
              triggerHaptic('light');
              setFilterByGoal(!filterByGoal);
            }}
            className="px-3.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold text-slate-700 dark:text-slate-200 hover:text-brand-600 dark:hover:text-brand-400 transition-all cursor-pointer shadow-2xs text-[11px]"
          >
            {filterByGoal ? 'Show All Live Exams 🌐' : `Filter for ${targetGoal.examName.split(' ')[0]} Only 🎯`}
          </button>
        </div>
      )}

      {/* ── STATS / TABS ROW ── */}
      <div className="grid grid-cols-3 gap-3">
        <div 
          onClick={() => setActiveTab('live')}
          className={cn(
"p-3.5 rounded-2xl text-center cursor-pointer transition-all border",
            activeTab === 'live'
              ? "bg-rose-500/10 border-rose-500/50 shadow-md shadow-rose-500/10"
              : "bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:border-rose-300"
          )}
        >
          <p className="text-xl font-bold text-rose-600 dark:text-rose-400">{liveTests.length}</p>
          <p className="text-[10px] font-bold uppercase tracking-wider text-rose-500/90 flex items-center justify-center gap-1 mt-0.5">
            <span className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-ping" />
            Active Live
          </p>
        </div>

        <div 
          onClick={() => setActiveTab('upcoming')}
          className={cn(
"p-3.5 rounded-2xl text-center cursor-pointer transition-all border",
            activeTab === 'upcoming'
              ? "bg-amber-500/10 border-amber-500/50 shadow-md shadow-amber-500/10"
              : "bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:border-amber-300"
          )}
        >
          <p className="text-xl font-bold text-amber-600 dark:text-amber-400">{scheduledTests.length}</p>
          <p className="text-[10px] font-bold uppercase tracking-wider text-amber-500/90 mt-0.5">Upcoming Schedule</p>
        </div>

        <div 
          onClick={() => setActiveTab('completed')}
          className={cn(
"p-3.5 rounded-2xl text-center cursor-pointer transition-all border",
            activeTab === 'completed'
              ? "bg-emerald-500/10 border-emerald-500/50 shadow-md shadow-emerald-500/10"
              : "bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:border-emerald-300"
          )}
        >
          <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400">{completedTests.length}</p>
          <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-500/90 mt-0.5">Completed</p>
        </div>
      </div>

      {/* ── ACTIVE LIVE TESTS ── */}
      {(activeTab === 'live' || activeTab === 'all') && (
        <div className="space-y-4">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-rose-600 dark:text-rose-400 flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500 animate-ping" />
            Running Live Right Now
          </h2>

          {isLoading && serverTests.length === 0 ? (
            <TestGridSkeleton count={2} />
          ) : liveTests.length === 0 ? (
            <div className="text-center py-10 px-4 rounded-2xl border border-dashed border-rose-200 dark:border-rose-900/40 bg-white dark:bg-slate-900">
              <Radio className="h-9 w-9 text-rose-300 dark:text-rose-700 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-700 dark:text-slate-300">No live tests running at this moment</p>
              <p className="text-xs text-slate-500 mt-0.5">Explore scheduled upcoming tests below or attempt full mocks</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {liveTests.map((test: any) => (
                <div
                  key={test._id || test.id}
                  className="rounded-2xl bg-gradient-to-br from-white to-rose-50/40 dark:from-slate-900 dark:to-rose-950/20 border-2 border-rose-400 dark:border-rose-800 shadow-lg p-5 sm:p-6 space-y-4 hover:shadow-xl transition-all relative overflow-hidden"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-bold tracking-wider shadow-xs">
                          <span className="h-1.5 w-1.5 rounded-full bg-white animate-ping" />
                          LIVE ARENA OPEN
                        </span>
                        {test.isFree || test.accessType === 'free' ? (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-[10px] font-bold">
                            🟢 Free Demo
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-[10px] font-bold">
                            🔒 Test Pass
                          </span>
                        )}
                        <span className="text-[10px] font-mono text-slate-500">
                          {test.examName || test.examId?.name || 'All India Exam'}
                        </span>
                      </div>
                      <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mt-2">
                        {test.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {test.description || 'All India Live Test with real AIR percentiles and percentile projection.'}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Participants</span>
                      <span className="text-sm font-bold text-rose-600 dark:text-rose-400 flex items-center justify-end gap-1">
                        <Users className="h-3.5 w-3.5" />
                        {formatNumber(test.attemptsCount || 0)}
                      </span>
                    </div>
                  </div>

                  {/* Real Live Schedule Details */}
                  <div className="p-3.5 rounded-2xl bg-white/90 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5" />
                        {test.endAt 
                          ? `Closes at ${new Date(test.endAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                          : 'Live Window Open'}
                      </span>
                      <span className="text-slate-500 font-semibold font-mono">
                        {test.duration ? `${test.duration} Mins` : '60 Mins'} • {test.totalMarks || 200} Marks
                      </span>
                    </div>
                    {test.startAt && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        🗓️ Window: {new Date(test.startAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })} - {test.endAt ? new Date(test.endAt).toLocaleTimeString([], { timeStyle: 'short' }) : 'Open'}
                      </p>
                    )}
                  </div>

                  <button
                    onClick={() => handleJoinTest(test)}
                    className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-rose-600 via-rose-500 to-brand-700 hover:from-rose-700 hover:to-brand-700 text-white font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-lg shadow-rose-600/30 active:scale-98 cursor-pointer"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    Enter Live Examination Hall ➔
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── UPCOMING SCHEDULED TESTS (WITH 1-CLICK ENROLLMENT & COUNTDOWN) ── */}
      {(activeTab === 'upcoming' || activeTab === 'all') && scheduledTests.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-amber-500 dark:text-amber-400 flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Upcoming Scheduled Live Arenas ({scheduledTests.length})
            </h2>
            <span className="text-xs text-slate-400 font-medium hidden sm:inline">
              Pre-registration is 100% free • Instant roll number generation
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {scheduledTests.map((test: any) => {
              const testId = test._id || test.id;
              const isRegistered = registeredLiveTestIds.includes(testId) || test.registeredUserIds?.includes(user?.id);
              const countdownStr = getCountdownString(test.startAt || test.liveStartDate);
              const enrolledCount = (test.registeredCandidatesCount || test.registeredUserIds?.length || 0) + (isRegistered ? 1 : 0);

              return (
                <div
                  key={testId}
                  className="rounded-2xl bg-white dark:bg-slate-900 border border-amber-200/80 dark:border-amber-900/40 p-5 sm:p-6 space-y-4 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 text-[10px] font-bold border border-amber-500/20">
                            <Clock className="h-3 w-3" />
                            SCHEDULED ARENA
                          </span>
                          <span className="text-[10px] font-mono text-slate-500">
                            {test.examId?.name || test.examName || 'National Examination'}
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-slate-900 dark:text-white mt-1.5">
                          {test.title}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {test.description || 'All-India simulation with national percentile cutoffs & topper comparisons.'}
                        </p>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block">Aspirants</span>
                        <span className="text-xs font-bold text-amber-600 dark:text-amber-400 flex items-center justify-end gap-1">
                          <Users className="h-3.5 w-3.5" />
                          {formatNumber(enrolledCount)}
                        </span>
                      </div>
                    </div>

                    {/* Live Timing & Countdown Box */}
                    <div className="p-4 rounded-2xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/40 space-y-2 text-xs">
                      <div className="flex items-center justify-between text-amber-800 dark:text-amber-200">
                        <span className="font-bold flex items-center gap-1.5">
                          <Calendar className="h-4 w-4 text-amber-600" />
                          Live Date: {test.startAt ? new Date(test.startAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : 'Scheduled Soon'}
                        </span>
                        <span className="font-mono font-bold text-[11px] bg-amber-500/20 px-2 py-0.5 rounded-md text-amber-700 dark:text-amber-300">
                          {test.duration || 60} Mins
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400 pt-1 border-t border-amber-200/40 dark:border-amber-900/40">
                        <span>⏳ Countdown: <strong className="text-amber-600 dark:text-amber-400 font-mono font-bold">{countdownStr}</strong></span>
                        <span>{test.totalMarks || 200} Marks • Marking (+2 / -0.50)</span>
                      </div>
                    </div>
                  </div>

                  {/* Actions: Register vs Enrolled */}
                  <div className="pt-2">
                    {isRegistered ? (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setAdmitCardTest(test)}
                          className="flex-1 py-3 rounded-2xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/20 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          <span>✓ Registered (View Hall Ticket)</span>
                        </button>
                        <button
                          onClick={() => handleJoinTest(test)}
                          className="p-3 rounded-2xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                          title="View Exam Instructions"
                        >
                          <FileText className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => handleRegisterClick(test)}
                        disabled={registerMutation.isPending}
                        className="w-full py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-md shadow-amber-500/20 active:scale-98 cursor-pointer"
                      >
                        <Sparkles className="h-4 w-4 fill-current" />
                        <span>Pre-Register for Live Arena (Instant Seat Allotment) ➔</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── COMPLETED LIVE TESTS (RESULTS & LEADERBOARD PUBLISHED) ── */}
      {(activeTab === 'completed' || activeTab === 'all') && completedTests.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
            <Trophy className="h-4 w-4" />
            Completed Live Examinations (Official Ranks Published)
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {completedTests.map((test: any) => (
              <div
                key={test._id || test.id}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-emerald-200/70 dark:border-emerald-900/40 p-4 space-y-3 shadow-2xs"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded">
                    AIR Published
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {test.attemptsCount || 0} Candidates Ranked
                  </span>
                </div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white line-clamp-1">
                  {test.title}
                </h4>
                <p className="text-[11px] text-slate-500 line-clamp-1">
                  National scorecards, cutoffs & bilingual answer keys available.
                </p>
                <button
                  onClick={() => navigate(`/user/results/${test._id || test.id}`)}
                  className="w-full py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-emerald-600 hover:text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Trophy className="h-3.5 w-3.5" />
                  View National Leaderboard ➔
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── ALL TEST SERIES ARCHIVE ── */}
      <div className="space-y-4 pt-4 border-t border-slate-200/80 dark:border-slate-800">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Full CBT Test Series Repository
          </h2>
          <button
            onClick={() => navigate('/user/tests')}
            className="text-xs font-bold text-brand-600 dark:text-brand-400 hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>Browse All Full Mocks</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {isLoading && serverTests.length === 0 ? (
          <TestGridSkeleton count={3} />
        ) : serverTests.length === 0 ? (
          <div className="text-center py-12 px-4 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <FileText className="h-10 w-10 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
            <p className="text-sm font-bold text-slate-700 dark:text-slate-300">No tests available yet</p>
            <p className="text-xs text-slate-500 mt-0.5">Publish tests from Super Admin</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {serverTests.filter((t: any) => t.type !== 'live' && t.status !== 'live').slice(0, 6).map((test: any) => (
              <div
                key={test._id || test.id}
                onClick={() => handleJoinTest(test)}
                className="group rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 hover:border-brand-500/40 hover:shadow-lg hover:-translate-y-0.5 transition-all cursor-pointer space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-brand-600 dark:text-brand-400 truncate">
                    {test.examId?.name || test.examName || 'Exam'}
                  </span>
                  <span className="shrink-0 px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-[10px] font-bold capitalize">
                    {test.type === 'pyq' ? 'PYQ' : test.type === 'sectional' ? 'Subject' : test.type === 'daily_quiz' ? 'Daily' : 'Mock'}
                  </span>
                </div>

                <div>
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white line-clamp-1 group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
                    {test.title}
                  </h4>
                  <p className="text-[11px] text-slate-500 line-clamp-1">{test.description || 'Full Mock Test'}</p>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium pt-2 border-t border-slate-100 dark:border-slate-800">
                  <span>{test.duration ? `${test.duration} Mins` : 'Official Pattern'} {test.questionIds?.length > 0 ? `• ${test.questionIds.length} Qs` : ''}</span>
                  <span className="flex items-center gap-0.5 text-brand-600 dark:text-brand-400 font-bold group-hover:gap-1 transition-all">
                    Start <ArrowRight className="h-3 w-3" />
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── OFFICIAL DIGITAL HALL TICKET / ADMIT CARD MODAL ── */}
      {admitCardTest && (
        <Modal
          isOpen={true}
          onClose={() => setAdmitCardTest(null)}
          title="Official All-India Live Arena Admit Pass"
          subtitle="Seat reserved and verified on Examlyn National Testing Network"
        >
          <div className="space-y-5">
            {/* Admit Slip Header */}
            <div className="p-5 rounded-2xl bg-gradient-to-br from-brand-900 via-brand-950 to-slate-900 text-white space-y-3 border border-brand-500/30">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  ✓ Verified Hall Ticket
                </span>
                <span className="text-xs font-mono text-brand-300">
                  Roll: EXM-LIVE-{String(admitCardTest._id || admitCardTest.id).slice(-6).toUpperCase()}
                </span>
              </div>

              <div>
                <h3 className="text-base sm:text-lg font-bold">{admitCardTest.title}</h3>
                <p className="text-xs text-brand-200/80">
                  {admitCardTest.examName || admitCardTest.examId?.name || 'All India Competitive Exam'}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/10 text-xs font-mono">
                <div>
                  <span className="text-slate-400 block text-[10px]">Candidate:</span>
                  <span className="font-bold text-white">{user?.name || 'Aspirant Student'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Reporting Time:</span>
                  <span className="font-bold text-amber-300">15 Mins Before Start</span>
                </div>
              </div>
            </div>

            {/* Exam Slot Information */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
              <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
                <span className="text-slate-400">Scheduled Date:</span>
                <span className="font-bold">
                  {admitCardTest.startAt ? new Date(admitCardTest.startAt).toLocaleDateString([], { dateStyle: 'full' }) : 'Scheduled Window'}
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
                <span className="text-slate-400">Test Duration:</span>
                <span className="font-bold">{admitCardTest.duration || 60} Minutes ({admitCardTest.totalMarks || 200} Marks)</span>
              </div>
              <div className="flex items-center justify-between text-slate-700 dark:text-slate-300">
                <span className="text-slate-400">Security / Proctoring:</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">AI Browser Tab Lock & Anti-Cheat</span>
              </div>
            </div>

            {/* Guidelines Checklist */}
            <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
              <p className="font-bold text-slate-900 dark:text-white">Exam Guidelines:</p>
              <p>• Join promptly at test opening time to secure your real-time All India Rank (AIR).</p>
              <p>• Test window will close automatically at the scheduled end time.</p>
              <p>• All India Leaderboard and detailed step solutions will be published immediately after completion.</p>
            </div>

            <div className="flex items-center gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              <Button
                variant="primary"
                size="md"
                className="flex-1"
                onClick={() => setAdmitCardTest(null)}
              >
                Understood & Close
              </Button>
            </div>
          </div>
        </Modal>
      )}

    </div>
  );
};
