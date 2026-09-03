import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { 
  Flame, 
  ArrowRight, 
  Clock, 
  Users, 
  ChevronLeft, 
  ChevronRight, 
  Sparkles, 
  Layers, 
  FileText, 
  BookOpen, 
  Trophy, 
  Target, 
  Zap, 
  BarChart3, 
  PlayCircle, 
  GraduationCap, 
  Brain, 
  Calculator, 
  Globe, 
  Languages, 
  CheckCircle2, 
  ShieldCheck, 
  Radio, 
  HelpCircle, 
  Building2,
  TrendingUp,
  Award,
  ChevronDown,
  ChevronUp,
  Inbox,
  Globe2,
  RotateCcw,
  School,
  Scale,
  Landmark as BankIcon
} from 'lucide-react';
import { useStore } from '../../../store/useStore';
import { isGoalMatch, getExamEligibility } from '../../../lib/goalEngine';
import { formatTime, formatNumber, triggerHaptic } from '../../../lib/utils';
import { studentApi, noteApi } from '../../../lib/api';
import { getEntityTheme } from '../../../lib/themeEngine';
import { 
  Card,
  HeroBannerSkeleton, 
  DailyHabitSkeleton, 
  SubjectGridSkeleton, 
  ExamGridSkeleton 
} from '../../../components/ui';
import { CategoryBrowserModal, MainCategoryType } from '../../../components/Categories/CategoryBrowserModal';
import { GOAL_PRESETS, GoalSelectorModal } from '../../../components/Goal/GoalSelectorModal';
import { HomeHeaderAbstractBackground } from '../../../components/layout/HomeHeaderAbstractBackground';

export const HomeScreen: React.FC = () => {
  const navigate = useNavigate();
  const { requireAuth, user, isAuthenticated, openAuthModal, targetGoal } = useStore();
  const hasActivePass = user?.subscription?.status === 'active' || (user as any)?.isPro === true;
  const [categoryBrowserOpen, setCategoryBrowserOpen] = useState(false);
  const [goalModalOpen, setGoalModalOpen] = useState(false);

  // ── LIVE QUERIES FROM MONGODB ATLAS (Fast Cached Lean Queries) ──
  const { data: serverBanners = [], isLoading: isBannersLoading } = useQuery({
    queryKey: ['student-home-banners'],
    queryFn: () => studentApi.getBanners(),
    staleTime: 1000 * 60 * 2,
  });

  const { data: serverTests = [], isLoading: isTestsLoading } = useQuery({
    queryKey: ['student-home-tests'],
    queryFn: () => studentApi.getTests(),
    staleTime: 1000 * 60 * 2,
  });

  const { data: serverExams = [], isLoading: isExamsLoading } = useQuery({
    queryKey: ['student-home-exams'],
    queryFn: () => studentApi.getExams(),
    staleTime: 1000 * 60 * 5,
  });

  const { data: serverSubjects = [], isLoading: isSubjectsLoading } = useQuery({
    queryKey: ['student-home-subjects'],
    queryFn: () => studentApi.getSubjects(),
    staleTime: 1000 * 60 * 5,
  });

  const { data: serverLeaderboard = [] } = useQuery({
    queryKey: ['student-home-leaderboard'],
    queryFn: () => studentApi.getLeaderboard(),
    staleTime: 1000 * 60 * 2,
  });

  const { data: serverNotes = [] } = useQuery({
    queryKey: ['student-home-notes'],
    queryFn: () => studentApi.getNotes(),
    staleTime: 1000 * 60 * 5,
  });

  const { data: dailyQuiz } = useQuery({
    queryKey: ['student-home-daily-quiz'],
    queryFn: () => studentApi.getDailyQuiz(),
    staleTime: 1000 * 60 * 5,
  });

  const { data: mistakesData } = useQuery({
    queryKey: ['student-home-mistakes', user?.id],
    queryFn: () => studentApi.getMistakes({ userId: user?.id || 'guest_student' }),
    staleTime: 1000 * 60 * 2,
  });

  // Filter Live Tests from MongoDB
  const liveTests = serverTests.filter((t: any) => t.type === 'live' || t.status === 'live' || t.isLive);
  
  // Construct carousel items: prioritize SuperAdmin controlled Banners, fallback to real live tests
  const carouselItems = serverBanners.length > 0 
    ? serverBanners 
    : liveTests.length > 0 
      ? liveTests.map((t: any) => ({
          _id: t._id || t.id,
          title: t.title,
          subtitle: t.description || 'Simulated National Test • 100% Official Exam Pattern',
          badgeText: 'LIVE ARENA',
          ctaText: 'Join Live Test Now',
          targetUrl: `/user/tests/${t._id || t.id}/instructions`,
          testId: t,
          candidateCount: t.attemptsCount || 0,
          isFree: t.isFree === true || t.accessType === 'free',
          startAt: t.startAt,
          endAt: t.endAt,
          bgGradient: 'from-[#12132e] via-[#1a1b49] to-[#0d0e24]'
        }))
      : [];

  // ── SLIDER AUTO-PLAY & SLIDE TIMING ──
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [selectedExamCategory, setSelectedExamCategory] = useState<'all' | 'central' | 'state'>('all');
  const [showAllExams, setShowAllExams] = useState(false);
  const [showAllSubjects, setShowAllSubjects] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const streamsScrollRef = useRef<HTMLDivElement>(null);

  const scrollStreams = (direction: 'left' | 'right') => {
    triggerHaptic('light');
    if (streamsScrollRef.current) {
      const scrollAmount = direction === 'left' ? -260 : 260;
      streamsScrollRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  useEffect(() => {
    if (carouselItems.length <= 1 || isPaused) return;
    const interval = setInterval(() => {
      setCurrentSlide(prev => (prev + 1) % carouselItems.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [carouselItems.length, isPaused]);

  const handlePrevSlide = () => {
    triggerHaptic('light');
    setCurrentSlide(prev => (prev - 1 + carouselItems.length) % carouselItems.length);
  };

  const handleNextSlide = () => {
    triggerHaptic('light');
    setCurrentSlide(prev => (prev + 1) % carouselItems.length);
  };

  const handleBannerAction = (banner: any) => {
    triggerHaptic('heavy');
    requireAuth(() => {
      if (banner.targetUrl) {
        navigate(banner.targetUrl);
      } else if (banner.testId?._id || banner.testId) {
        const testObj = typeof banner.testId === 'object' ? banner.testId : null;
        const tId = testObj?._id || banner.testId;
        const isFree = testObj?.isFree === true || testObj?.accessType === 'free';
        if (!isFree && !hasActivePass) {
          navigate('/user/pass');
          return;
        }
        navigate(`/user/tests/${tId}/instructions`);
      } else {
        navigate('/user/live-tests');
      }
    });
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

  // Greeting
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening';

  const activeTargetGoal = targetGoal.examId !== 'all' ? targetGoal.examName : (user?.targetExams?.[0] || 'All Competitive Exams');
  const activePreset = GOAL_PRESETS.find(p => p.id === targetGoal.examId);
  const isCustomGoalActive = targetGoal.examId !== 'all';

  // Smart AI Recommended Mock Tests for the active goal
  const matchedRecommendedTests = serverTests.filter((t: any) => {
    if (!t) return false;
    return isGoalMatch(targetGoal, t);
  });

  const recommendedMockTest = isCustomGoalActive
    ? (matchedRecommendedTests[0] || null)
    : (matchedRecommendedTests[0] || serverTests[0] || null);

  // Smart AI Recommended Study Note
  const matchedRecommendedNote = isCustomGoalActive
    ? (serverNotes.find((n: any) => n && isGoalMatch(targetGoal, n)) || null)
    : (serverNotes.find((n: any) => n && isGoalMatch(targetGoal, n)) || serverNotes[0] || null);

  // Filter exams by category and active target goal
  const filteredExams = serverExams.filter((exam: any) => {
    if (isCustomGoalActive && !isGoalMatch(targetGoal, exam)) {
      return false;
    }
    if (selectedExamCategory === 'all') return true;
    return exam.type === selectedExamCategory;
  });

  const displayedExams = showAllExams ? filteredExams : filteredExams.slice(0, 6);
  const displayedSubjects = showAllSubjects ? serverSubjects : serverSubjects.slice(0, 4);

  return (
    <div className="space-y-5 sm:space-y-6 animate-fade-in w-full max-w-[1700px] mx-auto pb-12">
      
      {/* ─────────────────────────────────────────────────────────────
          1. CANDIDATE COMMAND BAR (Greeting, Active Goal & 1-Click Goal Switcher)
      ───────────────────────────────────────────────────────────── */}
      <div className="relative overflow-hidden flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 p-4 sm:p-5 rounded-2xl sm:rounded-3xl bg-gradient-to-r from-white via-indigo-50/20 to-white dark:from-slate-900 dark:via-indigo-950/30 dark:to-slate-900 border border-slate-200/80 dark:border-slate-800/90 shadow-sm transition-all">
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-brand-500 via-indigo-500 to-purple-500 z-10" />

        {/* Premium Decorative Abstract Background: Subtle Flowing Contour Wave Lines, Soft Radial Purple Glows, Gradient Mesh & Minimal Particles */}
        <HomeHeaderAbstractBackground />

        <div className="space-y-0.5 relative z-10">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">{greeting} 👋</span>
            <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20">
              {isAuthenticated ? 'Enrolled Student' : 'Guest Mode'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <h1 className="text-sm sm:text-base font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-1.5">
              <span>Target Goal:</span>
              <span className="bg-gradient-to-r from-brand-600 to-indigo-600 bg-clip-text text-transparent">{activeTargetGoal}</span>
            </h1>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('medium');
                setGoalModalOpen(true);
              }}
              className="px-2.5 py-1 rounded-xl bg-brand-50 dark:bg-brand-950/50 hover:bg-brand-100 dark:hover:bg-brand-900/50 border border-brand-200 dark:border-brand-800 text-[11px] font-black text-brand-600 dark:text-brand-400 transition-all flex items-center gap-1 active:scale-95 shadow-2xs cursor-pointer"
            >
              <Target className="h-3.5 w-3.5 text-brand-500" />
              <span>Switch Goal ▾</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 relative z-10">
          {user?.streakDays > 0 && (
            <div className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-300 text-xs font-bold shadow-2xs">
              <Flame className="h-3.5 w-3.5 text-amber-500 fill-amber-500 animate-bounce" />
              <span>{user.streakDays}d Streak</span>
            </div>
          )}
          {!isAuthenticated && (
            <button
              onClick={() => openAuthModal()}
              className="py-1.5 px-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-xs transition-all active:scale-98"
            >
              Sign In
            </button>
          )}
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          2. ENTERPRISE DUAL-COLUMN DESKTOP DASHBOARD (Main Feed + Right Widgets)
      ───────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        
        {/* ── LEFT & CENTER MAIN FEED (xl:col-span-8) ── */}
        <div className="xl:col-span-8 space-y-5 sm:space-y-6">
          
          {/* 1.5 SIX CORE ACADEMIC & EXAM DOMAIN TILES (HORIZONTAL SLIDING TRACK) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                  <Target className="h-3.5 w-3.5 text-brand-500" />
                  Select Domain & Streams
                </span>
                <span className="hidden sm:inline-flex text-[10px] font-bold text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-slate-800/80 px-2 py-0.5 rounded-full">
                  Swipe / Slide ➔
                </span>
              </div>

              <div className="flex items-center gap-2">
                {/* Left & Right Slide Controls */}
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => scrollStreams('left')}
                    aria-label="Scroll left"
                    className="p-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-brand-50 dark:hover:bg-slate-800 hover:text-brand-600 transition-all active:scale-95 shadow-2xs cursor-pointer"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollStreams('right')}
                    aria-label="Scroll right"
                    className="p-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-brand-50 dark:hover:bg-slate-800 hover:text-brand-600 transition-all active:scale-95 shadow-2xs cursor-pointer"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => navigate('/user/explore')}
                  className="text-[11px] font-bold text-brand-600 dark:text-brand-400 hover:underline flex items-center gap-0.5 ml-1 cursor-pointer"
                >
                  <span>Browse All ({serverExams.length > 0 ? serverExams.length : '18+'} Exams)</span>
                  <ChevronRight className="h-3 w-3" />
                </button>
              </div>
            </div>

            {/* Horizontally Slideable Track */}
            <div 
              ref={streamsScrollRef}
              className="flex items-stretch gap-2.5 sm:gap-3 overflow-x-auto pb-2 scrollbar-none snap-x snap-mandatory scroll-smooth -mx-1 px-1 touch-pan-x"
            >
              {/* Tile 1: School */}
              <button
                type="button"
                onClick={() => { triggerHaptic('light'); navigate('/user/explore/school'); }}
                className="snap-start shrink-0 w-[125px] sm:w-[145px] p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-purple-500 hover:shadow-md transition-all flex flex-col items-center text-center justify-between gap-1.5 group cursor-pointer active:scale-95 shadow-2xs"
              >
                <div className="p-2 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20 group-hover:scale-110 transition-transform">
                  <School className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
                <div>
                  <span className="text-xs font-black text-slate-800 dark:text-slate-200 block leading-tight">School</span>
                  <span className="text-[10px] text-purple-600 dark:text-purple-400 font-semibold block mt-0.5">9th-12th Boards</span>
                </div>
              </button>

              {/* Tile 2: College & Entrance */}
              <button
                type="button"
                onClick={() => { triggerHaptic('light'); navigate('/user/explore/college'); }}
                className="snap-start shrink-0 w-[125px] sm:w-[145px] p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-emerald-500 hover:shadow-md transition-all flex flex-col items-center text-center justify-between gap-1.5 group cursor-pointer active:scale-95 shadow-2xs"
              >
                <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 group-hover:scale-110 transition-transform">
                  <GraduationCap className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
                <div>
                  <span className="text-xs font-black text-slate-800 dark:text-slate-200 block leading-tight">College</span>
                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold block mt-0.5">NEET • JEE • CUET</span>
                </div>
              </button>

              {/* Tile 3: Central Govt */}
              <button
                type="button"
                onClick={() => { triggerHaptic('light'); navigate('/user/explore/central-govt'); }}
                className="snap-start shrink-0 w-[125px] sm:w-[145px] p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-blue-500 hover:shadow-md transition-all flex flex-col items-center text-center justify-between gap-1.5 group cursor-pointer active:scale-95 shadow-2xs"
              >
                <div className="p-2 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 group-hover:scale-110 transition-transform">
                  <Building2 className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
                <div>
                  <span className="text-xs font-black text-slate-800 dark:text-slate-200 block leading-tight">SSC & Railway</span>
                  <span className="text-[10px] text-blue-600 dark:text-blue-400 font-semibold block mt-0.5">CGL • GD • NTPC</span>
                </div>
              </button>

              {/* Tile 4: Banking & Insurance */}
              <button
                type="button"
                onClick={() => { triggerHaptic('light'); navigate('/user/explore/banking'); }}
                className="snap-start shrink-0 w-[125px] sm:w-[145px] p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-amber-500 hover:shadow-md transition-all flex flex-col items-center text-center justify-between gap-1.5 group cursor-pointer active:scale-95 shadow-2xs"
              >
                <div className="p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 group-hover:scale-110 transition-transform">
                  <BankIcon className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
                <div>
                  <span className="text-xs font-black text-slate-800 dark:text-slate-200 block leading-tight">Banking</span>
                  <span className="text-[10px] text-amber-600 dark:text-amber-400 font-semibold block mt-0.5">SBI • IBPS • RBI</span>
                </div>
              </button>

              {/* Tile 5: Police & Defence */}
              <button
                type="button"
                onClick={() => { triggerHaptic('light'); navigate('/user/explore/police'); }}
                className="snap-start shrink-0 w-[125px] sm:w-[145px] p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-rose-500 hover:shadow-md transition-all flex flex-col items-center text-center justify-between gap-1.5 group cursor-pointer active:scale-95 shadow-2xs"
              >
                <div className="p-2 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20 group-hover:scale-110 transition-transform">
                  <ShieldCheck className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
                <div>
                  <span className="text-xs font-black text-slate-800 dark:text-slate-200 block leading-tight">Defence</span>
                  <span className="text-[10px] text-rose-600 dark:text-rose-400 font-semibold block mt-0.5">Police • NDA • CDS</span>
                </div>
              </button>

              {/* Tile 6: State PSC */}
              <button
                type="button"
                onClick={() => { triggerHaptic('light'); navigate('/user/explore/state-psc'); }}
                className="snap-start shrink-0 w-[125px] sm:w-[145px] p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-teal-500 hover:shadow-md transition-all flex flex-col items-center text-center justify-between gap-1.5 group cursor-pointer active:scale-95 shadow-2xs"
              >
                <div className="p-2 rounded-xl bg-teal-500/10 text-teal-600 dark:text-teal-400 border border-teal-500/20 group-hover:scale-110 transition-transform">
                  <Award className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
                <div>
                  <span className="text-xs font-black text-slate-800 dark:text-slate-200 block leading-tight">State PSC</span>
                  <span className="text-[10px] text-teal-600 dark:text-teal-400 font-semibold block mt-0.5">BPSC • UPPSC • PCS</span>
                </div>
              </button>

              {/* Tile 7: Teaching & TET */}
              <button
                type="button"
                onClick={() => { triggerHaptic('light'); navigate('/user/explore/teaching'); }}
                className="snap-start shrink-0 w-[125px] sm:w-[145px] p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-fuchsia-500 hover:shadow-md transition-all flex flex-col items-center text-center justify-between gap-1.5 group cursor-pointer active:scale-95 shadow-2xs"
              >
                <div className="p-2 rounded-xl bg-fuchsia-500/10 text-fuchsia-600 dark:text-fuchsia-400 border border-fuchsia-500/20 group-hover:scale-110 transition-transform">
                  <BookOpen className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
                <div>
                  <span className="text-xs font-black text-slate-800 dark:text-slate-200 block leading-tight">Teaching</span>
                  <span className="text-[10px] text-fuchsia-600 dark:text-fuchsia-400 font-semibold block mt-0.5">CTET • STET • KVS</span>
                </div>
              </button>

              {/* Tile 8: Engineering & AE/JE */}
              <button
                type="button"
                onClick={() => { triggerHaptic('light'); navigate('/user/explore/engineering'); }}
                className="snap-start shrink-0 w-[125px] sm:w-[145px] p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-cyan-500 hover:shadow-md transition-all flex flex-col items-center text-center justify-between gap-1.5 group cursor-pointer active:scale-95 shadow-2xs"
              >
                <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border border-cyan-500/20 group-hover:scale-110 transition-transform">
                  <Brain className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
                <div>
                  <span className="text-xs font-black text-slate-800 dark:text-slate-200 block leading-tight">Engineering</span>
                  <span className="text-[10px] text-cyan-600 dark:text-cyan-400 font-semibold block mt-0.5">GATE • PSU • AE/JE</span>
                </div>
              </button>

              {/* Tile 9: Law & Judiciary */}
              <button
                type="button"
                onClick={() => { triggerHaptic('light'); navigate('/user/explore/law'); }}
                className="snap-start shrink-0 w-[125px] sm:w-[145px] p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-indigo-500 hover:shadow-md transition-all flex flex-col items-center text-center justify-between gap-1.5 group cursor-pointer active:scale-95 shadow-2xs"
              >
                <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 group-hover:scale-110 transition-transform">
                  <Scale className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
                <div>
                  <span className="text-xs font-black text-slate-800 dark:text-slate-200 block leading-tight">Law & Justice</span>
                  <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-semibold block mt-0.5">CLAT • PCS-J</span>
                </div>
              </button>

              {/* Tile 10: All Categories Explorer */}
              <button
                type="button"
                onClick={() => { triggerHaptic('light'); navigate('/user/explore'); }}
                className="snap-start shrink-0 w-[125px] sm:w-[145px] p-3 rounded-2xl bg-gradient-to-br from-brand-50 to-indigo-50 dark:from-brand-950/40 dark:to-indigo-950/40 border border-brand-300 dark:border-brand-800 hover:border-brand-500 hover:shadow-md transition-all flex flex-col items-center text-center justify-between gap-1.5 group cursor-pointer active:scale-95 shadow-2xs"
              >
                <div className="p-2 rounded-xl bg-brand-500 text-white shadow-md shadow-brand-500/30 group-hover:scale-110 transition-transform">
                  <Layers className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
                <div>
                  <span className="text-xs font-black text-brand-700 dark:text-brand-300 block leading-tight">All Streams</span>
                  <span className="text-[10px] text-brand-600 dark:text-brand-400 font-semibold block mt-0.5">260+ Mocks ➔</span>
                </div>
              </button>
            </div>
          </div>

          {/* 1.8 HYPER-PERSONALIZED GOAL MISSION COMMAND HUB (CTO ENGINE) */}
          {isCustomGoalActive && (
            <div className="p-5 rounded-3xl bg-gradient-to-br from-slate-900 via-brand-950 to-indigo-950 text-white border border-brand-500/40 shadow-xl relative overflow-hidden space-y-4">
              <div className="absolute top-0 right-0 w-64 h-64 bg-brand-500/10 rounded-full blur-3xl pointer-events-none" />
              
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative z-10">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-500/20 text-brand-300 border border-brand-500/30 text-[11px] font-bold">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" /> Mission 2026 Target Exam Command
                  </div>
                  <h2 className="text-lg sm:text-xl font-black text-white tracking-tight">
                    {targetGoal.examName}
                  </h2>
                  <p className="text-xs text-slate-300 font-medium">
                    State Jurisdiction: <strong className="text-white">{targetGoal.state}</strong> • 100% TCS CBT Pattern
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      triggerHaptic('medium');
                      if (matchedRecommendedTests.length > 0) {
                        navigate(`/user/tests/${matchedRecommendedTests[0]._id || matchedRecommendedTests[0].id}/instructions`);
                      } else {
                        navigate('/user/tests');
                      }
                    }}
                    className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-black shadow-lg shadow-brand-600/30 flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <PlayCircle className="w-4 h-4" /> Start Next Mock
                  </button>
                  <button
                    onClick={() => {
                      triggerHaptic('light');
                      setGoalModalOpen(true);
                    }}
                    className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/20 transition-all cursor-pointer"
                  >
                    Switch Goal
                  </button>
                </div>
              </div>

              {/* Goal Metrics Strip */}
              <div className="grid grid-cols-3 gap-2.5 pt-2 border-t border-white/10 text-center text-xs">
                <div className="p-2.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xs">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Estimated Window</span>
                  <span className="text-sm sm:text-base font-black text-amber-400 mt-0.5 block">{activePreset?.daysLeft || 45} Days Left</span>
                </div>
                <div className="p-2.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xs">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Target Cut-Off</span>
                  <span className="text-sm sm:text-base font-black text-emerald-400 mt-0.5 block">{activePreset?.targetCutoff || 78}/100</span>
                </div>
                <div className="p-2.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xs">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Available Series</span>
                  <span className="text-sm sm:text-base font-black text-brand-300 mt-0.5 block">{matchedRecommendedTests.length || 15}+ Mocks</span>
                </div>
              </div>

              {/* Quick Goal Navigation Chips */}
              <div className="flex items-center gap-2 overflow-x-auto pt-1 scrollbar-none">
                <button
                  onClick={() => navigate('/user/tests')}
                  className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white border border-white/15 whitespace-nowrap transition-colors flex items-center gap-1"
                >
                  <FileText className="w-3.5 h-3.5 text-brand-300" /> Full Mocks & PYQs
                </button>
                <button
                  onClick={() => navigate('/user/exams')}
                  className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white border border-white/15 whitespace-nowrap transition-colors flex items-center gap-1"
                >
                  <Layers className="w-3.5 h-3.5 text-indigo-300" /> Syllabus Checklist
                </button>
                <button
                  onClick={() => navigate('/user/notes')}
                  className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white border border-white/15 whitespace-nowrap transition-colors flex items-center gap-1"
                >
                  <BookOpen className="w-3.5 h-3.5 text-purple-300" /> Goal Formula Notes
                </button>
                <button
                  onClick={() => navigate('/user/mistakes')}
                  className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white border border-white/15 whitespace-nowrap transition-colors flex items-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-rose-300" /> AI Mistakes Drill
                </button>
              </div>
            </div>
          )}

          {/* 2. HERO SLIDING BANNER & CAROUSEL */}
          {isBannersLoading && carouselItems.length === 0 ? (
            <HeroBannerSkeleton />
          ) : carouselItems.length > 0 ? (
            <div 
              className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#12132e] via-[#1a1b49] to-[#0d0e24] text-white p-4 sm:p-5 shadow-lg border border-indigo-500/30 select-none"
              onMouseEnter={() => setIsPaused(true)}
              onMouseLeave={() => setIsPaused(false)}
              onTouchStart={(e) => { touchStartX.current = e.touches[0].clientX; }}
              onTouchEnd={(e) => {
                if (touchStartX.current === null) return;
                const diff = touchStartX.current - e.changedTouches[0].clientX;
                if (diff > 50) handleNextSlide();
                if (diff < -50) handlePrevSlide();
                touchStartX.current = null;
              }}
            >
              <div className="absolute -top-16 -right-16 w-48 h-48 bg-brand-500/20 rounded-full blur-3xl pointer-events-none" />
              
              {carouselItems[currentSlide] && (
                <div className="relative z-10 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-rose-500/20 text-rose-300 border border-rose-500/30 flex items-center gap-1">
                      <Radio className="h-3 w-3 animate-pulse text-rose-400" />
                      {carouselItems[currentSlide].badgeText || 'LIVE MOCK ARENA'}
                    </span>
                    <span className="text-[11px] text-slate-400 font-mono">
                      {currentSlide + 1} / {carouselItems.length}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <h2 className="text-base sm:text-lg font-black text-white leading-snug">
                      {carouselItems[currentSlide].title}
                    </h2>
                    <p className="text-xs text-indigo-200/80 line-clamp-2">
                      {carouselItems[currentSlide].subtitle}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <button
                      onClick={() => handleBannerAction(carouselItems[currentSlide])}
                      className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs shadow-md shadow-brand-600/30 flex items-center gap-1.5 active:scale-95 transition-all"
                    >
                      <span>{carouselItems[currentSlide].ctaText || 'Join Live Arena'}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={handlePrevSlide}
                        className="h-8 w-8 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors flex items-center justify-center"
                        aria-label="Previous Slide"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        onClick={handleNextSlide}
                        className="h-8 w-8 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors flex items-center justify-center"
                        aria-label="Next Slide"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : null}

          {/* 2.8 AI RECOMMENDED STUDY TRACK (Dynamic User Profile Match) */}
          <div className="p-4 sm:p-4.5 rounded-2xl bg-gradient-to-br from-[#0e102e] via-[#16184a] to-[#0c0d24] text-white border border-brand-500/30 shadow-md space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-brand-500/20 text-brand-300 border border-brand-500/30 shrink-0">
                  <Sparkles className="h-4 w-4 animate-pulse text-brand-400" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-white flex items-center gap-2">
                    AI Recommended Track
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-brand-500/20 text-brand-300 border border-brand-500/30 font-mono">
                      {activeTargetGoal}
                    </span>
                  </h3>
                  <p className="text-[11px] text-indigo-200/80">
                    Personalized full mocks, speed boosters & formula capsules.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setCategoryBrowserOpen(true);
                }}
                className="text-xs font-bold text-indigo-300 hover:text-white flex items-center gap-1 self-start sm:self-auto px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 transition-colors"
              >
                <span>Change Stream</span>
                <ChevronRight className="h-3 w-3" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-0.5">
              {/* Card 1: Top Recommended Full Mock */}
              {recommendedMockTest ? (
                <div
                  onClick={() => {
                    triggerHaptic('light');
                    requireAuth(() => {
                      navigate(`/user/tests/${recommendedMockTest._id || recommendedMockTest.id}/instructions`);
                    });
                  }}
                  className="p-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 hover:border-brand-400/50 transition-all cursor-pointer flex flex-col justify-between space-y-2 group"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[9px] font-bold uppercase tracking-wider text-emerald-300 bg-emerald-500/20 px-1.5 py-0.5 rounded border border-emerald-500/30">
                        Top Mock
                      </span>
                      <span className="text-[10px] text-indigo-200 font-mono">
                        {recommendedMockTest.duration || 60}m
                      </span>
                    </div>
                    <h4 className="text-xs font-bold text-white group-hover:text-brand-300 transition-colors line-clamp-1">
                      {recommendedMockTest.title}
                    </h4>
                    <p className="text-[10px] text-indigo-200/80 line-clamp-1">
                      Official CBT pattern • Bilingual step solutions
                    </p>
                  </div>

                  <div className="pt-1.5 border-t border-white/10 flex items-center justify-between text-xs font-bold text-brand-300 group-hover:text-brand-200">
                    <span>Start Mock</span>
                    <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </div>
              ) : (
                <div
                  onClick={() => {
                    triggerHaptic('light');
                    setCategoryBrowserOpen(true);
                  }}
                  className="p-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 hover:border-brand-400/50 transition-all cursor-pointer flex flex-col justify-between space-y-2 group"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[9px] font-bold uppercase tracking-wider text-purple-300 bg-purple-500/20 px-1.5 py-0.5 rounded border border-purple-500/30">
                        Target Series
                      </span>
                      <span className="text-[10px] text-indigo-200 font-mono">
                        {activeTargetGoal}
                      </span>
                    </div>
                    <h4 className="text-xs font-bold text-white group-hover:text-brand-300 transition-colors line-clamp-1">
                      {activeTargetGoal} Papers
                    </h4>
                    <p className="text-[10px] text-indigo-200/80 line-clamp-1">
                      Browse board papers, syllabus & chapter tests
                    </p>
                  </div>

                  <div className="pt-1.5 border-t border-white/10 flex items-center justify-between text-xs font-bold text-purple-300 group-hover:text-purple-200">
                    <span>Explore Stream</span>
                    <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </div>
              )}

              {/* Card 2: Recommended Speed Booster */}
              <div
                onClick={handleStartDailyQuiz}
                className="p-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 hover:border-amber-400/50 transition-all cursor-pointer flex flex-col justify-between space-y-2 group"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-bold uppercase tracking-wider text-amber-300 bg-amber-500/20 px-1.5 py-0.5 rounded border border-amber-500/30 flex items-center gap-0.5">
                      <Flame className="h-2.5 w-2.5 fill-amber-300" /> Speed Drill
                    </span>
                    <span className="text-[10px] text-indigo-200 font-mono">10 MCQs</span>
                  </div>
                  <h4 className="text-xs font-bold text-white group-hover:text-amber-300 transition-colors line-clamp-1">
                    {dailyQuiz?.title || "Daily Speed Drill"}
                  </h4>
                  <p className="text-[10px] text-indigo-200/80 line-clamp-1">
                    Rapid accuracy builder
                  </p>
                </div>

                <div className="pt-1.5 border-t border-white/10 flex items-center justify-between text-xs font-bold text-amber-300 group-hover:text-amber-200">
                  <span>10-Min Quiz</span>
                  <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </div>

              {/* Card 3: Recommended Formula & Revision Capsule */}
              <div
                onClick={() => {
                  triggerHaptic('light');
                  if (matchedRecommendedNote?._id) {
                    navigate(`/user/notes/${matchedRecommendedNote._id}`);
                  } else {
                    navigate('/user/notes');
                  }
                }}
                className="p-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 hover:border-purple-400/50 transition-all cursor-pointer flex flex-col justify-between space-y-2 group"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-bold uppercase tracking-wider text-purple-300 bg-purple-500/20 px-1.5 py-0.5 rounded border border-purple-500/30">
                      Formula Capsule
                    </span>
                    <span className="text-[10px] text-indigo-200 font-mono">5 Min</span>
                  </div>
                  <h4 className="text-xs font-bold text-white group-hover:text-purple-300 transition-colors line-clamp-1">
                    {matchedRecommendedNote?.title || "High-Yield Formulas"}
                  </h4>
                  <p className="text-[10px] text-indigo-200/80 line-clamp-1">
                    Quick memory revision notes
                  </p>
                </div>

                <div className="pt-1.5 border-t border-white/10 flex items-center justify-between text-xs font-bold text-purple-300 group-hover:text-purple-200">
                  <span>Read Notes</span>
                  <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </div>

              {/* Card 4: Spaced-Repetition Smart Flashcards (Leitner Algorithm) */}
              <div
                onClick={() => {
                  triggerHaptic('light');
                  navigate('/user/flashcards');
                }}
                className="p-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 hover:border-fuchsia-400/50 transition-all cursor-pointer flex flex-col justify-between space-y-2 group"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-bold uppercase tracking-wider text-fuchsia-300 bg-fuchsia-500/20 px-1.5 py-0.5 rounded border border-fuchsia-500/30 flex items-center gap-0.5">
                      <Brain className="h-2.5 w-2.5 text-fuchsia-300" /> Active Recall
                    </span>
                    <span className="text-[10px] text-indigo-200 font-mono">Leitner AI</span>
                  </div>
                  <h4 className="text-xs font-bold text-white group-hover:text-fuchsia-300 transition-colors line-clamp-1">
                    Smart Flashcards
                  </h4>
                  <p className="text-[10px] text-indigo-200/80 line-clamp-1">
                    Polity Articles & Short Formulas
                  </p>
                </div>

                <div className="pt-1.5 border-t border-white/10 flex items-center justify-between text-xs font-bold text-fuchsia-300 group-hover:text-fuchsia-200">
                  <span>Practice Deck</span>
                  <ArrowRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </div>
            </div>
          </div>

          {/* 3. OFFICIAL EXAM SERIES GRID */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                  Official Recruitment Exam Series
                </h2>
                <p className="text-xs text-slate-500">15-mock comprehensive blueprint series</p>
              </div>
              <button
                onClick={() => navigate('/user/exams')}
                className="text-xs font-bold text-brand-600 dark:text-brand-400 hover:underline flex items-center gap-0.5"
              >
                <span>View All ({serverExams.length})</span>
                <ChevronRight className="h-3 w-3" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {displayedExams.map((exam: any) => {
                const examTheme = getEntityTheme(exam.name, exam.conductingBody);
                const actualExamTests = serverTests.filter((t: any) => {
                  const examRefId = exam._id || exam.id;
                  return (t.examId?._id === examRefId) || (t.examId === examRefId);
                }).length;
                return (
                  <Card
                    key={exam._id || exam.id}
                    hoverEffect
                    className="p-3.5 sm:p-4 rounded-2xl flex flex-col justify-between space-y-2.5 border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 cursor-pointer"
                    onClick={() => {
                      triggerHaptic('light');
                      navigate(`/user/exams/${exam._id || exam.id}`);
                    }}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[9px] font-extrabold uppercase tracking-wider text-brand-600 dark:text-brand-400">
                          {exam.conductingBody || 'Examination Authority'}
                        </span>
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500">
                          {getExamEligibility(exam)}
                        </span>
                      </div>

                      <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white line-clamp-1">
                        {exam.name}
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                        {exam.description || 'Full standard simulation mock papers with detailed solutions.'}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-bold">
                      <span className="text-[11px] text-slate-400">
                        {actualExamTests > 0 ? `${actualExamTests} Full Mocks` : `${exam.mocksCount || 10} Mocks`}
                      </span>
                      <span className="text-brand-600 dark:text-brand-400 flex items-center gap-0.5 text-xs">
                        Exam Hub <ChevronRight className="h-3 w-3" />
                      </span>
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>

          {/* 4. SUBJECT & SECTIONAL MASTERY */}
          {serverSubjects.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                    Subject Wise Chapter Mastery
                  </h2>
                  <p className="text-xs text-slate-500">Strengthen core subjects with targeted topic tests</p>
                </div>
                <button
                  onClick={() => navigate('/user/tests')}
                  className="text-xs font-bold text-brand-600 dark:text-brand-400 hover:underline flex items-center gap-0.5"
                >
                  <span>All Tests</span>
                  <ChevronRight className="h-3 w-3" />
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {displayedSubjects.map((sub: any) => {
                  const testCount = serverTests.filter((t: any) => t.subjectId === sub._id || t.subjectId?._id === sub._id).length;
                  return (
                    <div
                      key={sub._id}
                      onClick={() => {
                        triggerHaptic('light');
                        navigate('/user/tests');
                      }}
                      className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-brand-500/50 hover:shadow-xs transition-all cursor-pointer flex flex-col justify-between space-y-2"
                    >
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 rounded-lg bg-brand-500/10 text-brand-600 dark:text-brand-400 shrink-0">
                          <BookOpen className="h-4 w-4" />
                        </div>
                        <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {sub.name}
                        </h4>
                      </div>

                      <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800/60 font-medium">
                        <span>{testCount > 0 ? `${testCount} Tests` : 'Practice Sets'}</span>
                        <span className="text-brand-600 dark:text-brand-400 font-bold">Practice ➔</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

        </div>

        {/* ── RIGHT DESKTOP SIDEBAR WIDGET PANEL (xl:col-span-4 - Sticky Desktop Dashboard) ── */}
        <div className="hidden xl:block xl:col-span-4 space-y-4 sticky top-20">
          
          {/* Widget 1: Target Goal Readiness Ring */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-brand-600 dark:text-brand-400">
                AI Readiness Coach
              </span>
              <span className="text-xs font-bold text-slate-500">Benchmark</span>
            </div>

            {isAuthenticated ? (
              <>
                <div className="flex items-center gap-3">
                  <div className="relative h-12 w-12 flex items-center justify-center shrink-0">
                    <svg className="w-12 h-12 transform -rotate-90" viewBox="0 0 36 36">
                      <path
                        className="text-slate-100 dark:text-slate-800"
                        strokeWidth="3.5"
                        stroke="currentColor"
                        fill="none"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      />
                      <path
                        className={user?.testsAttempted > 0 ? "text-emerald-500" : "text-slate-300 dark:text-slate-700"}
                        strokeDasharray={`${user?.testsAttempted > 0 ? Math.min(100, Math.max(0, Math.round(user?.accuracy || 0))) : 0}, 100`}
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        stroke="currentColor"
                        fill="none"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      />
                    </svg>
                    <span className="absolute font-mono font-black text-xs text-slate-900 dark:text-white">
                      {user?.testsAttempted > 0 ? `${Math.round(user?.accuracy || 0)}%` : '0%'}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {activeTargetGoal} Readiness
                    </p>
                    <p className="text-[10px] text-slate-500">
                      {user?.testsAttempted > 0 
                        ? `${user.testsAttempted} tests evaluated • ${user.avgScore?.toFixed(0) || 0} avg score` 
                        : 'Take your first mock to calculate accuracy & cutoff ranking'}
                    </p>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800/60 flex items-center justify-between text-xs font-bold">
                  {user?.testsAttempted > 0 ? (
                    <span className={`flex items-center gap-1 text-[11px] ${
                      (user?.accuracy || 0) >= 75 ? 'text-emerald-600 dark:text-emerald-400' :
                      (user?.accuracy || 0) >= 50 ? 'text-blue-600 dark:text-blue-400' : 'text-amber-600 dark:text-amber-400'
                    }`}>
                      <CheckCircle2 className="h-3 w-3" />
                      {(user?.accuracy || 0) >= 75 ? 'On Track for Top Tier' :
                       (user?.accuracy || 0) >= 50 ? 'Consistent Progress' : 'Needs Practice'}
                    </span>
                  ) : (
                    <span className="text-slate-400 dark:text-slate-500 flex items-center gap-1 text-[11px]">
                      <Target className="h-3 w-3" /> Baseline Pending
                    </span>
                  )}
                  <button
                    onClick={() => navigate(user?.testsAttempted > 0 ? '/user/profile' : '/user/tests')}
                    className="text-[11px] text-brand-600 dark:text-brand-400 hover:underline cursor-pointer"
                  >
                    {user?.testsAttempted > 0 ? 'Full Analytics' : 'Start Mock ➔'}
                  </button>
                </div>
              </>
            ) : (
              <div className="space-y-2.5">
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-snug">
                  Attempt a free mock test to benchmark your All-India percentile, accuracy & cut-off readiness.
                </p>
                <button
                  onClick={() => requireAuth(() => navigate('/user/tests'))}
                  className="w-full py-2 px-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-xs transition-all cursor-pointer"
                >
                  <span>Start Free Diagnostic Mock ➔</span>
                </button>
              </div>
            )}
          </div>

          {/* Widget 2: Live Leaderboard Podium */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-400 flex items-center gap-1">
                <Trophy className="h-3 w-3" /> Live AIR Podium
              </span>
              <button
                onClick={() => navigate('/user/leaderboard')}
                className="text-[11px] font-bold text-slate-500 hover:text-brand-600 cursor-pointer"
              >
                View All
              </button>
            </div>

            {serverLeaderboard.length > 0 ? (
              <div className="space-y-1.5">
                {serverLeaderboard.slice(0, 3).map((entry: any, idx: number) => {
                  const medals = ['🥇', '🥈', '🥉'];
                  return (
                    <div key={idx} className="flex items-center justify-between p-2 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-sm">{medals[idx]}</span>
                        <div className="min-w-0">
                          <span className="font-bold text-slate-800 dark:text-slate-200 truncate max-w-[130px] block">
                            {entry.userName}
                          </span>
                          <span className="text-[9px] text-slate-400 truncate max-w-[130px] block">
                            {entry.testTitle}
                          </span>
                        </div>
                      </div>
                      <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 text-xs">
                        {entry.score} pts
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-2 space-y-2">
                <p className="text-xs text-slate-500">No student attempts evaluated yet today.</p>
                <button
                  onClick={() => navigate('/user/tests')}
                  className="w-full py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 dark:text-amber-400 text-xs font-bold transition-all cursor-pointer"
                >
                  Be First to Rank #1 ➔
                </button>
              </div>
            )}
          </div>

          {/* Widget 3: AI Mistake Notebook */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-purple-950/20 to-indigo-950/20 border border-purple-500/20 shadow-xs space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-purple-600 dark:text-purple-400 flex items-center gap-1">
                <RotateCcw className="h-3 w-3" /> Error Eliminator
              </span>
              <span className="text-[10px] text-slate-400">Auto Saved</span>
            </div>

            {isAuthenticated ? (
              <>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-snug">
                  You have <strong className="text-purple-600 dark:text-purple-400 font-mono">{mistakesData?.mistakes?.length || 0}</strong> bookmarked questions for revision.
                </p>

                <button
                  onClick={() => navigate('/user/mistakes')}
                  className="w-full py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-xs transition-all flex items-center justify-center gap-1 cursor-pointer"
                >
                  <span>Practice Mistakes</span>
                  <ArrowRight className="h-3 w-3" />
                </button>
              </>
            ) : (
              <>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-snug">
                  Log in to auto-save every test mistake and eliminate weak chapters with 1-click re-tests.
                </p>

                <button
                  onClick={() => openAuthModal()}
                  className="w-full py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-xs transition-all flex items-center justify-center gap-1 cursor-pointer"
                >
                  <span>Sign In to Track Mistakes ➔</span>
                </button>
              </>
            )}
          </div>

          {/* Widget 4: Pass Pro Monetization Card */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-500/10 via-orange-500/10 to-amber-500/5 border border-amber-500/30 shadow-xs space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="px-2 py-0.5 rounded-md bg-amber-500 text-white text-[9px] font-black uppercase tracking-wider">
                TEST PASS PRO
              </span>
              <span className="text-xs font-mono font-black text-amber-600 dark:text-amber-400">From ₹49</span>
            </div>

            <p className="text-xs text-slate-700 dark:text-slate-300 font-medium">
              Unlock all 260+ full mocks, live national arena tests & bilingual formula capsules.
            </p>

            <button
              onClick={() => navigate('/user/pass')}
              className="w-full py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white font-bold text-xs shadow-sm transition-all"
            >
              Get Test Pass ⚡
            </button>
          </div>

        </div>

      </div>

      {/* ── STREAM & CATEGORY BROWSER MODAL (128 Categories across 6 Domains) ── */}
      <CategoryBrowserModal
        isOpen={categoryBrowserOpen}
        onClose={() => setCategoryBrowserOpen(false)}
      />

      {/* ── 1-CLICK TARGET GOAL SELECTOR MODAL ── */}
      <GoalSelectorModal
        isOpen={goalModalOpen}
        onClose={() => setGoalModalOpen(false)}
      />

    </div>
  );
};
