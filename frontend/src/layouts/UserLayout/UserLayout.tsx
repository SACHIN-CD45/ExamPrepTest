import React, { useState, useEffect } from 'react';
import { Outlet, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { 
  Home, 
  Layers, 
  FileText, 
  BookOpen, 
  User as UserIcon, 
  Flame, 
  Bell, 
  Search, 
  Trophy, 
  Radio, 
  ShieldCheck, 
  Menu, 
  X,
  Compass,
  CheckCircle2,
  Sparkles,
  ChevronRight,
  MoreHorizontal,
  GraduationCap,
  BarChart3,
  Moon,
  Sun,
  LogOut,
  LogIn,
  ExternalLink,
  Settings,
  Globe2,
  RotateCcw,
  Zap,
  Bookmark,
  LifeBuoy,
  Brain,
  Target,
  Camera,
  PanelLeftClose,
  PanelLeftOpen,
  TrendingUp,
  Bot,
  PlayCircle,
  ArrowLeft
} from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useStore } from '../../store/useStore';
import { ThemeToggle, Badge, Button, UserAvatar, BottomSheet } from '../../components/ui';
import { PullToRefresh } from '../../components/ui/PullToRefresh';
import { cn, triggerHaptic } from '../../lib/utils';
import { studentApi, clearApiReadCache } from '../../lib/api';
import { AuthModal } from '../../components/Auth/AuthModal';
import { GlobalSearchModal } from '../../components/Search/GlobalSearchModal';
import { OnboardingFlowContainer } from '../../components/OnboardingFlow/OnboardingFlowContainer';
import { GoalSelectorModal } from '../../components/Goal/GoalSelectorModal';
import { LanguageSelectorModal } from '../../components/Language/LanguageSelectorModal';
import { t, SUPPORTED_LANGUAGES, changePlatformLanguage } from '../../lib/i18n/translations';
import { ExamlynStudyAssistant } from '../../components/Assistant/ExamlynStudyAssistant';
import { AppUpdateChecker } from '../../components/AppDownload/AppUpdateChecker';

export const UserLayout: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const handleGlobalRefresh = React.useCallback(async () => {
    triggerHaptic('light');
    clearApiReadCache();
    await queryClient.invalidateQueries();
    await queryClient.refetchQueries({ type: 'active' });
  }, [queryClient]);
  const { 
    user, 
    setUser, 
    notifications, 
    isDarkMode, 
    toggleDarkMode, 
    isAuthenticated, 
    openAuthModal, 
    logoutStudent, 
    targetGoal, 
    setTargetGoal,
    hasSelectedGoal,
    goalModalOpen,
    openGoalModal,
    closeGoalModal,
    language,
    setLanguage
  } = useStore();
  const [moreSheetOpen, setMoreSheetOpen] = useState(false);
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [showOnboardingFlow, setShowOnboardingFlow] = useState(false);
  const [langModalOpen, setLangModalOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  // Desktop sidebar collapse/minimize state with localStorage persistence
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('examlyn_user_sidebar_collapsed') === 'true';
    }
    return false;
  });

  const toggleSidebarCollapsed = () => {
    triggerHaptic('light');
    setIsSidebarCollapsed(prev => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        localStorage.setItem('examlyn_user_sidebar_collapsed', String(next));
      }
      return next;
    });
  };

  // Keyboard shortcut: Ctrl+B or Cmd+B to toggle sidebar minimize
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        toggleSidebarCollapsed();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Auto-collapse header rows 2 & 3 on scroll to save mobile screen real estate
  React.useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 30) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const currentLang = SUPPORTED_LANGUAGES.find(l => l.code === language) || SUPPORTED_LANGUAGES[0];

  // Real-time synchronization of chosen regional language across in-place DOM
  React.useEffect(() => {
    if (language && language !== 'en') {
      const timer = setTimeout(() => {
        changePlatformLanguage(language);
      }, 120);
    return () => clearTimeout(timer);
    }
  }, [language, location.pathname]);

  // Dynamic Greeting based on time of day and active regional language
  const hour = new Date().getHours();
  const greetingKey = hour < 12 ? 'good_morning' : hour < 17 ? 'good_afternoon' : 'good_evening';
  const greeting = t(greetingKey, language);

  // Smart student greeting display name resolver (handles raw IDs, roll numbers, and names cleanly)
  const studentDisplayName = React.useMemo(() => {
    if (!isAuthenticated || !user?.name) return t('sign_in_register', language);
    const raw = user.name.trim();
    // Check if name looks like an auto-generated alphanumeric ID (e.g. "user_12345" or "abc987654")
    const isGeneratedId = /^[a-z0-9_-]{5,}$/i.test(raw) && /\d{2,}/.test(raw);
    if (isGeneratedId) {
      return 'Aspirant';
    }
    const firstWord = raw.split(' ')[0];
    return firstWord.charAt(0).toUpperCase() + firstWord.slice(1);
  }, [isAuthenticated, user?.name, language]);

  // First-time pre-login goal selection prompt (PW / Khan Global Studies style)
  React.useEffect(() => {
    if (!hasSelectedGoal && !goalModalOpen && location.pathname === '/user/home') {
      const timer = setTimeout(() => {
        openGoalModal();
      }, 250);
    return () => clearTimeout(timer);
    }
  }, [hasSelectedGoal, goalModalOpen, location.pathname, openGoalModal]);

  // ── 0. REMOTE PROFILE SYNC FOR RETURNING USERS (Auto-sync targetGoal from MongoDB) ──
  const { data: remoteProfile } = useQuery({
    queryKey: ['student-remote-profile', isAuthenticated],
    queryFn: () => studentApi.getStudentProfile(),
    enabled: !!isAuthenticated,
    staleTime: 1000 * 60 * 5,
  });

  React.useEffect(() => {
    if (remoteProfile) {
      setUser(remoteProfile);
      const primaryTarget = remoteProfile.targetExams?.[0];
      // Only set initial targetGoal from remote profile if user hasn't explicitly chosen a goal yet
      if (targetGoal.examId === 'all' && primaryTarget && typeof primaryTarget === 'string' && primaryTarget.trim() !== '') {
        const goalId = primaryTarget.toLowerCase().replace(/[^a-z0-9]/g, '_');
        setTargetGoal(goalId, primaryTarget, remoteProfile.selectedState || 'All India');
      }
    }
  }, [remoteProfile]);

  const { data: serverNotifs = [] } = useQuery({
    queryKey: ['live-notifications'],
    queryFn: () => studentApi.getNotifications(),
    refetchInterval: 1000 * 20, // 20s live sync with SuperAdmin broadcast
  });

  const unreadNotifsCount = serverNotifs.length > 0 ? serverNotifs.length : notifications.filter(n => !n.isRead).length;

  const isCustomGoalActive = targetGoal && targetGoal.examId !== 'all';

  // ── GOAL-ADAPTIVE CURRICULUM & SUBJECTS HANDSHAKE (MongoDB Real-Time Sync) ──
  const { data: goalContext } = useQuery({
    queryKey: ['sidebar-goal-context', targetGoal.examId, targetGoal.examName],
    queryFn: () => studentApi.getExamContext(targetGoal.examId, targetGoal.examName),
    enabled: Boolean(isCustomGoalActive),
    staleTime: 1000 * 30, // 30s
  });

  // Live App Control Config from SuperAdmin (/app-control)
  const { data: appConfig } = useQuery({
    queryKey: ['app-runtime-config'],
    queryFn: () => studentApi.getAppConfig(),
    staleTime: 1000 * 60,
  });
  const appVisibility = appConfig?.appVisibility || {};
  const showAIDoubtSolver = appVisibility.showAIDoubtSolver !== false;
  const showVideoBatches = appVisibility.showVideoBatches !== false;
  const showOMRPortal = appVisibility.showOMRPortal !== false;
  const showCurrentAffairs = appVisibility.showCurrentAffairs !== false;
  const showDailyLiveSeries = appVisibility.showDailyLiveSeries !== false;
  const showTestPassBanner = appVisibility.showTestPassBanner !== false;
  const showSamplePapers = appVisibility.showSamplePapers !== false;

  useEffect(() => {
    const def = appVisibility.defaultLanguage;
    if (def && !localStorage.getItem('examlyn_lang') && !localStorage.getItem('examlyn_preferred_lang')) {
      setLanguage(def);
    }
  }, [appVisibility.defaultLanguage, setLanguage]);

  const isVisiblePath = React.useCallback((p: string) => {
    if (p.startsWith('/user/courses') && !showVideoBatches) return false;
    if (p.startsWith('/user/omr-portal') && !showOMRPortal) return false;
    if (p.startsWith('/user/ai-teacher') && !showAIDoubtSolver) return false;
    if (p.startsWith('/user/current-affairs') && !showCurrentAffairs) return false;
    if (p.startsWith('/user/live-tests') && !showDailyLiveSeries) return false;
    if (p.startsWith('/user/pass') && !showTestPassBanner) return false;
    if (p.startsWith('/user/sample-papers') && !showSamplePapers) return false;
    return true;
  }, [showVideoBatches, showOMRPortal, showAIDoubtSolver, showCurrentAffairs, showDailyLiveSeries, showTestPassBanner, showSamplePapers]);

  const goalSubjects = React.useMemo(() => {
    if (!goalContext?.subjects || goalContext.subjects.length === 0) return [];
    const seen = new Set<string>();
    return goalContext.subjects.filter((s: any) => {
      const clean = (s.name || '').trim().toLowerCase();
      if (!clean || seen.has(clean)) return false;
      seen.add(clean);
      return true;
    });
  }, [goalContext?.subjects]);

  const getSubjectSidebarIcon = (subName: string, subSlug?: string) => {
    const s = `${subName} ${subSlug || ''}`.toLowerCase();
    if (s.includes('reason') || s.includes('intellig') || s.includes('logic')) {
      return <Brain className="h-4 w-4 text-brand-600 dark:text-brand-400" />;
    }
    if (s.includes('quant') || s.includes('math') || s.includes('arith') || s.includes('numer') || s.includes('aptitude')) {
      return <TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />;
    }
    if (s.includes('english') || s.includes('hindi') || s.includes('language') || s.includes('comprehen') || s.includes('verbal')) {
      return <BookOpen className="h-4 w-4 text-sky-600 dark:text-sky-400" />;
    }
    if (s.includes('aware') || s.includes('current') || s.includes('gk') || s.includes('know') || s.includes('science') || s.includes('affair')) {
      return <Globe2 className="h-4 w-4 text-amber-600 dark:text-amber-400" />;
    }
    return <BookOpen className="h-4 w-4 text-brand-600 dark:text-brand-400" />;
  };

  // ── MOBILE BOTTOM NAVBAR (5 Distinct Native Tabs: Home, Batches, Tests, Notes, More) ──
  const mobileNavItems = [
    {
      id: 'home',
      label: t('nav_home', language),
      path: '/user/home',
      icon: <Home className="h-5 w-5" />,
      exact: true
    },
    {
      id: 'courses',
      label: language === 'hi' ? 'बैच' : language === 'mr' ? 'बॅच' : 'Batches',
      path: '/user/courses',
      icon: <PlayCircle className="h-5 w-5" />,
      exact: false
    },
    {
      id: 'tests',
      label: language === 'hi' ? 'टेस्ट' : language === 'mr' ? 'टेस्ट' : 'Tests',
      path: '/user/tests',
      icon: <FileText className="h-5 w-5" />,
      exact: false
    },
    {
      id: 'notes',
      label: language === 'hi' ? 'नोट्स' : language === 'mr' ? 'नोट्स' : 'Notes',
      path: '/user/notes',
      icon: <BookOpen className="h-5 w-5" />,
      exact: false
    },
  ].filter(item => item.id !== 'courses' || showVideoBatches);

  // ── MORE BOTTOM SHEET QUICK NAVIGATION OPTIONS ──
  const moreSheetItems = [
    {
      label: 'Live Mega Arena',
      subtitle: 'Attempt scheduled All-India live mock tests',
      path: '/user/live-tests',
      icon: <Radio className="h-5 w-5 text-rose-500" />,
      badge: 'Live',
      badgeColor: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700'
    },
    {
      label: 'Video Batches & Courses',
      subtitle: 'Structured free & Pro video lectures with notes',
      path: '/user/courses',
      icon: <PlayCircle className="h-5 w-5 text-brand-700 dark:text-brand-400" />,
      badge: 'Classes',
      badgeColor: 'bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300 border-brand-200 dark:border-brand-800'
    },
    {
      label: 'Examlyn Test Pass',
      subtitle: 'Unlock full mock tests and printable OMR packs',
      path: '/user/pass',
      icon: <Zap className="h-5 w-5 text-amber-500" />,
      badge: 'Pass',
      badgeColor: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800'
    },
    {
      label: 'AI Guru & Doubt Solver',
      subtitle: 'Get step-by-step explanations with math rendering',
      path: '/user/ai-teacher',
      icon: <Bot className="h-5 w-5 text-brand-500" />,
      badge: 'Tutor',
      badgeColor: 'bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300 border-brand-200 dark:border-brand-800'
    },
    {
      label: 'OMR Portal & Scanner',
      subtitle: 'Print custom OMR booklets and scan response sheets',
      path: '/user/omr-portal',
      icon: <Camera className="h-5 w-5 text-brand-500" />,
      badge: 'OMR',
      badgeColor: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700'
    },
    {
      label: 'Daily Current Affairs',
      subtitle: 'Bilingual news updates and quick quizzes',
      path: '/user/current-affairs',
      icon: <Globe2 className="h-5 w-5 text-brand-500" />,
      badge: 'Daily',
      badgeColor: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700'
    },
    {
      label: 'Mistake Notebook',
      subtitle: 'Re-attempt and review previously wrong answers',
      path: '/user/mistakes',
      icon: <RotateCcw className="h-5 w-5 text-rose-500" />,
      badge: 'Review',
      badgeColor: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700'
    },
    {
      label: 'Leaderboard',
      subtitle: 'Compare scores and percentile rankings',
      path: '/user/leaderboard',
      icon: <Trophy className="h-5 w-5 text-amber-500" />,
      badge: 'Ranks',
      badgeColor: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700'
    },
    {
      label: 'Study Notes',
      subtitle: 'Formulas, revision sheets, and topic summaries',
      path: '/user/notes',
      icon: <BookOpen className="h-5 w-5 text-slate-600 dark:text-slate-300" />,
      badge: 'Notes',
      badgeColor: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700'
    },
    {
      label: 'Syllabus Checklist',
      subtitle: 'Exam pattern, chapter weightage, and topics',
      path: '/user/syllabus',
      icon: <Layers className="h-5 w-5 text-slate-600 dark:text-slate-300" />,
      badge: 'Syllabus',
      badgeColor: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700'
    },
    {
      label: 'Flashcards',
      subtitle: 'Active recall practice for GK and formulas',
      path: '/user/flashcards',
      icon: <Brain className="h-5 w-5 text-slate-600 dark:text-slate-300" />,
      badge: 'Recall',
      badgeColor: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700'
    },
    {
      label: 'Exam Guides & Blog',
      subtitle: 'Cut-offs, study plans, and exam analysis',
      path: '/blog',
      icon: <FileText className="h-5 w-5 text-slate-600 dark:text-slate-300" />,
      badge: 'Guides',
      badgeColor: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700'
    },
    {
      label: 'Results & Scorecards',
      subtitle: 'Accuracy breakdown, timing, and solutions',
      path: '/user/results',
      icon: <BarChart3 className="h-5 w-5 text-emerald-600" />,
      badge: 'Reports',
      badgeColor: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
    },
    {
      label: 'Notifications',
      subtitle: 'Live test alerts and announcements',
      path: '/user/notifications',
      icon: <Bell className="h-5 w-5 text-slate-600 dark:text-slate-300" />,
      badge: unreadNotifsCount > 0 ? `${unreadNotifsCount} New` : undefined,
      badgeColor: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700'
    },
    {
      label: 'App Tour',
      subtitle: 'Walk through features and pick your target goal',
      path: '#tour',
      icon: <Sparkles className="h-5 w-5 text-brand-500" />,
      badge: 'Tour',
      badgeColor: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700'
    },
    {
      label: 'Bookmarked Questions',
      subtitle: 'Questions saved for quick revision',
      path: '/user/bookmarks',
      icon: <Bookmark className="h-5 w-5 text-amber-500" />,
      badge: 'Saved',
      badgeColor: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700'
    },
    {
      label: 'Help & Support',
      subtitle: 'FAQs, question reports, and tickets',
      path: '/user/support',
      icon: <LifeBuoy className="h-5 w-5 text-slate-600 dark:text-slate-300" />,
      badge: 'Help',
      badgeColor: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700'
    },
    {
      label: 'Profile & Target Goal',
      subtitle: 'Account settings, target exam, and stats',
      path: '/user/profile',
      icon: <UserIcon className="h-5 w-5 text-brand-500" />,
      badge: isAuthenticated ? 'Active' : 'Guest',
      badgeColor: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700'
    },
  ];

  // ── CATEGORIZED DESKTOP SIDEBAR NAVIGATION GROUPS (GOAL-ADAPTIVE) ──
  const goalNavGroups = React.useMemo(() => {
    const goalTitle = (goalContext?.name || targetGoal.examName || 'TARGET GOAL').toUpperCase();
    const modules = goalContext?.enabledModules;

    const baseWorkspaceItems: Array<{ label: string; path: string; icon: React.ReactNode; badge?: string; badgeColor?: string }> = [
      { label: 'Goal Dashboard', path: '/user/home', icon: <Home className="h-4 w-4 text-brand-700 dark:text-brand-400" /> },
      { 
        label: 'Video Batches & Classes', 
        path: '/user/courses', 
        icon: <PlayCircle className="h-4 w-4 text-brand-700 dark:text-brand-400" />, 
        badge: 'Batches', 
        badgeColor: 'bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300 border-brand-200 dark:border-brand-800' 
      },
    ];

    if (!modules || modules.mockTests !== false) {
      baseWorkspaceItems.push({ 
        label: 'Full Mock Test Series', 
        path: '/user/tests?type=full_mock', 
        icon: <FileText className="h-4 w-4 text-sky-600 dark:text-sky-400" />, 
        badge: 'CBT', 
        badgeColor: 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300 border-sky-200 dark:border-sky-800' 
      });
    }

    if (!modules || modules.syllabus !== false) {
      baseWorkspaceItems.push({ 
        label: 'Official Syllabus Blueprint', 
        path: '/user/syllabus', 
        icon: <Layers className="h-4 w-4 text-brand-700 dark:text-brand-400" />, 
        badge: 'Syllabus', 
        badgeColor: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700' 
      });
    }

    if (!modules || modules.notes !== false) {
      baseWorkspaceItems.push({ 
        label: 'Formulas & Short Notes', 
        path: '/user/notes', 
        icon: <BookOpen className="h-4 w-4 text-amber-600 dark:text-amber-400" />, 
        badge: 'PDF', 
        badgeColor: 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800' 
      });
    }

    baseWorkspaceItems.push({ 
      label: '24x7 AI Personal Guru', 
      path: '/user/ai-teacher', 
      icon: <Bot className="h-4 w-4 text-brand-700 dark:text-brand-400" />, 
      badge: 'Doubts', 
      badgeColor: 'bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300 border-brand-200 dark:border-brand-800' 
    });

    if (modules?.liveTests === true) {
      baseWorkspaceItems.push({ 
        label: 'Live Mega Arena', 
        path: '/user/live-tests', 
        icon: <Radio className="h-4 w-4 text-rose-500" />, 
        badge: 'Live', 
        badgeColor: 'bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300 border-brand-200 dark:border-brand-800' 
      });
    }

    const baseWorkspaceGroup = {
      group: `${goalTitle} WORKSPACE`,
      items: baseWorkspaceItems
    };

    // DYNAMIC MAPPED CURRICULUM SUBJECTS GROUP FOR THE ACTIVE GOAL
    const isPracticeEnabled = !modules || modules.practice !== false || modules.subjectTests !== false || modules.topicPractice !== false;
    const subjectsGroup = isPracticeEnabled ? {
      group: `CURRICULUM & SUBJECTS (${goalSubjects.length > 0 ? goalSubjects.length : 'ALL'})`,
      items: goalSubjects.length > 0 
        ? goalSubjects.map((sub: any) => ({
            label: sub.name,
            path: `/user/tests?subject=${encodeURIComponent(sub.id || sub.slug || sub.name)}`,
            icon: getSubjectSidebarIcon(sub.name, sub.slug),
            badge: sub.chaptersCount > 0 ? `${sub.chaptersCount} Chaps` : 'Papers',
            badgeColor: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
          }))
        : [
            {
              label: 'Subject & Topic Practice',
              path: '/user/tests',
              icon: <Target className="h-4 w-4 text-emerald-500" />,
              badge: 'Tests',
              badgeColor: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
            }
          ]
    } : null;

    const performanceGroup = {
      group: 'PERFORMANCE & TOOLS',
      items: [
        { label: 'AI Mistake Notebook', path: '/user/mistakes', icon: <RotateCcw className="h-4 w-4 text-rose-500" />, badge: 'AI Vault', badgeColor: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700' },
        { label: 'All India Leaderboard', path: '/user/leaderboard', icon: <Trophy className="h-4 w-4 text-amber-500" />, badge: 'AIR Rank', badgeColor: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20' },
        { label: 'My Scorecards', path: '/user/results', icon: <BarChart3 className="h-4 w-4 text-emerald-500" /> },
        { label: 'Question Bookmarks', path: '/user/bookmarks', icon: <Bookmark className="h-4 w-4 text-amber-500" /> },
        { label: 'Examlyn Test Pass', path: '/user/pass', icon: <Zap className="h-4 w-4 text-amber-500" />, badge: 'Pro', badgeColor: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30' },
        { label: 'Switch / Browse All Exams', path: '/user/exams', icon: <Compass className="h-4 w-4 text-brand-500" />, badge: 'All Govt', badgeColor: 'bg-brand-500/10 text-brand-600 dark:text-brand-400 border-brand-500/20' },
      ]
    };

    const groups = [baseWorkspaceGroup];
    if (subjectsGroup) groups.push(subjectsGroup);
    groups.push(performanceGroup);
    return groups;
  }, [goalContext, targetGoal, goalSubjects]);

  const desktopNavGroups = [
    {
      group: 'MAIN ARENA',
      items: [
        { label: 'Dashboard', path: '/user/home', icon: <Home className="h-4 w-4" /> },
        { label: 'Video Batches & Classes', path: '/user/courses', icon: <PlayCircle className="h-4 w-4 text-brand-700 dark:text-brand-400" />, badge: 'Classes', badgeColor: 'bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300 border-brand-200 dark:border-brand-800' },
        { label: 'All Exams & Boards', path: '/user/exams', icon: <Compass className="h-4 w-4 text-brand-700 dark:text-brand-400" />, badge: 'All Govt', badgeColor: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700' },
        { label: 'Examlyn Pass', path: '/user/pass', icon: <Zap className="h-4 w-4 text-amber-600 dark:text-amber-400" />, badge: 'Pro', badgeColor: 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800' },
        { label: 'Live Mega Arena', path: '/user/live-tests', icon: <Radio className="h-4 w-4 text-rose-500" />, badge: 'Live', badgeColor: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700' },
      ]
    },
    {
      group: 'PRACTICE & TESTS',
      items: [
        { label: 'AI Guru & Doubt Solver', path: '/user/ai-teacher', icon: <Bot className="h-4 w-4 text-brand-700 dark:text-brand-400" />, badge: 'Doubts', badgeColor: 'bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300 border-brand-200 dark:border-brand-800' },
        { label: 'Mock Test Series', path: '/user/tests?type=full_mock', icon: <FileText className="h-4 w-4 text-sky-600 dark:text-sky-400" /> },
        { label: 'Board Sample Papers', path: '/user/sample-papers', icon: <BookOpen className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />, badge: '10th & 12th', badgeColor: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800' },
        { label: 'Subject & Topic Practice', path: '/user/tests?type=topic_wise', icon: <Target className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />, badge: 'Drills', badgeColor: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800' },
        { label: 'Coaching OMR Arena', path: '/user/omr-portal', icon: <Camera className="h-4 w-4 text-brand-700 dark:text-brand-400" />, badge: 'Print', badgeColor: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700' },
        { label: 'Daily Affairs & Quiz', path: '/user/current-affairs', icon: <Globe2 className="h-4 w-4 text-brand-600 dark:text-brand-400" />, badge: 'Daily', badgeColor: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700' },
        { label: 'Mistake Notebook', path: '/user/mistakes', icon: <RotateCcw className="h-4 w-4 text-rose-500" />, badge: 'Review', badgeColor: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700' },
        { label: 'Question Bookmarks', path: '/user/bookmarks', icon: <Bookmark className="h-4 w-4 text-amber-500" /> },
      ]
    },
    {
      group: 'PERFORMANCE & STUDY',
      items: [
        { label: 'Official Syllabus Checklist', path: '/user/syllabus', icon: <Layers className="h-4 w-4 text-brand-700 dark:text-brand-400" /> },
        { label: 'All India Leaderboard', path: '/user/leaderboard', icon: <Trophy className="h-4 w-4 text-amber-500" /> },
        { label: 'My Scorecards', path: '/user/results', icon: <BarChart3 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" /> },
        { label: 'Smart Flashcards', path: '/user/flashcards', icon: <Brain className="h-4 w-4 text-brand-600 dark:text-brand-400" />, badge: 'Recall', badgeColor: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700' },
        { label: 'Revision Notes & PDFs', path: '/user/notes', icon: <BookOpen className="h-4 w-4 text-amber-600 dark:text-amber-400" />, badge: 'Free', badgeColor: 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800' },
        { label: 'Exam Guides & Blog', path: '/blog', icon: <FileText className="h-4 w-4 text-brand-700 dark:text-brand-400" />, badge: 'Guides', badgeColor: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700' },
        { label: 'Helpdesk & Doubts', path: '/user/support', icon: <LifeBuoy className="h-4 w-4 text-brand-600 dark:text-brand-400" /> },
      ]
    }
  ];

  const activeSidebarNavGroups = isCustomGoalActive ? goalNavGroups : desktopNavGroups;

  const handleOpenMoreItem = (path: string) => {
    triggerHaptic('light');
    setMoreSheetOpen(false);
    if (path === '#tour') {
      setShowOnboardingFlow(true);
      return;
    }
    navigate(path);
  };

  const handleLogout = () => {
    triggerHaptic('medium');
    logoutStudent();
    navigate('/user/home');
  };

  const isRootTab = ['/user/home', '/user/courses', '/user/tests', '/user/notes'].includes(location.pathname);

  const getMobilePageTitle = (pathname: string): string => {
    if (pathname.startsWith('/user/courses/')) return language === 'hi' ? 'कोर्स विवरण' : 'Course Details';
    if (pathname.startsWith('/user/omr')) return 'OMR Portal';
    if (pathname.startsWith('/user/ai-teacher')) return 'AI Doubt Solver';
    if (pathname.startsWith('/user/live-tests')) return 'Live Arena';
    if (pathname.startsWith('/user/results')) return 'Scorecard';
    if (pathname.startsWith('/user/leaderboard')) return 'Leaderboard';
    if (pathname.startsWith('/user/mistakes')) return 'Mistake Vault';
    if (pathname.startsWith('/user/bookmarks')) return 'Bookmarks';
    if (pathname.startsWith('/user/syllabus')) return 'Syllabus';
    if (pathname.startsWith('/user/flashcards')) return 'Flashcards';
    if (pathname.startsWith('/user/pass')) return 'Test Pass';
    if (pathname.startsWith('/user/checkout')) return 'Checkout';
    if (pathname.startsWith('/user/profile')) return 'Profile';
    if (pathname.startsWith('/user/support')) return 'Help & Support';
    if (pathname.startsWith('/user/notifications')) return 'Notifications';
    if (pathname.startsWith('/user/current-affairs')) return 'Current Affairs';
    if (pathname.startsWith('/user/sample-papers')) return 'Sample Papers';
    if (pathname.startsWith('/user/explore')) return 'Explore';
    if (pathname.startsWith('/user/exams')) return 'Exams';
    return 'Examlyn';
  };

  const handleMobileBack = () => {
    triggerHaptic('light');
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/user/home');
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B0F14] flex font-sans antialiased text-slate-900 dark:text-slate-100">
      
      {/* ─────────────────────────────────────────────────────────────
          ENTERPRISE DESKTOP SIDEBAR (>= 1024px) (COLLAPSIBLE)
      ───────────────────────────────────────────────────────────── */}
      <aside className={cn(
        "hidden lg:flex flex-col border-r border-slate-200/80 dark:border-slate-800/80 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl sticky top-0 h-screen z-30 shrink-0 shadow-xs transition-all duration-300 ease-in-out",
        isSidebarCollapsed ? "w-20 min-w-20 max-w-20" : "w-64 min-w-64 max-w-64"
      )}>
        
        {/* Brand Header & Minimize Toggle */}
        {isSidebarCollapsed ? (
          <div className="py-3 px-2 flex flex-col items-center justify-center border-b border-slate-100 dark:border-slate-800/80 gap-2">
            <img 
              src="/mobileappexamlyn.webp" 
              alt="Examlyn" 
              className="h-8 w-8 object-contain cursor-pointer hover:scale-105 transition-transform" 
              onClick={() => navigate('/user/home')}
              title="Examlyn PRO"
            />
            <button
              onClick={toggleSidebarCollapsed}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              title="Expand sidebar (Ctrl+B)"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <div className="px-4 py-3.5 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
            <div className="cursor-pointer hover:opacity-95 transition-opacity" onClick={() => navigate('/user/home')}>
              <img 
                src="/weblogoexamlyn.webp" 
                alt="Examlyn CBT PRO" 
                className="h-9 w-auto max-w-[145px] object-contain drop-shadow-2xs" 
              />
            </div>
            <button
              onClick={toggleSidebarCollapsed}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              title="Minimize sidebar to icon rail (Ctrl+B)"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Target Goal Selector Card */}
        {isSidebarCollapsed ? (
          <div className="px-2 pt-2.5 pb-1 flex justify-center">
            <button 
              onClick={() => {
                triggerHaptic('medium');
                openGoalModal();
              }}
              title={`Active Target Goal: ${targetGoal.examId !== 'all' ? (goalContext?.name || targetGoal.examName) : 'All Govt & Academic Exams'} (Click to switch)`}
              className="p-2.5 rounded-xl bg-brand-500/10 text-brand-600 dark:text-brand-400 hover:bg-brand-500 hover:text-white transition-all cursor-pointer relative group shadow-2xs"
            >
              <Target className="h-4 w-4" />
              <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900" />
              <div className="absolute left-full ml-3 px-3 py-1.5 bg-slate-900/95 dark:bg-slate-800/95 text-white text-xs font-bold rounded-xl shadow-xl whitespace-nowrap pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity z-50 flex items-center gap-2 border border-slate-700">
                <span>Goal: {targetGoal.examId !== 'all' ? (goalContext?.name || targetGoal.examName) : 'All Exams'}</span>
                <span className="text-[10px] px-1.5 py-0.2 bg-brand-500 text-white rounded">Switch</span>
              </div>
            </button>
          </div>
        ) : (
          <div className="px-3 pt-2.5 pb-1">
            <div className="p-2 rounded-xl bg-slate-100/70 dark:bg-slate-950/70 border border-slate-200/70 dark:border-slate-800/70 flex items-center justify-between group">
              <div className="min-w-0 pr-1.5 overflow-hidden">
                <div className="flex items-center gap-1.5 text-[9px] uppercase font-black tracking-wider text-slate-400 dark:text-slate-500 truncate">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0"></span>
                  <span className="truncate">{isCustomGoalActive ? (goalContext?.conductingBody || 'Target Examination') : 'Ecosystem Scope'}</span>
                </div>
                <p className="text-xs font-black text-brand-600 dark:text-brand-400 truncate mt-0.5" title={targetGoal.examName}>
                  {targetGoal.examId !== 'all' ? (goalContext?.name || targetGoal.examName) : 'All Govt & Academic Exams'}
                </p>
              </div>
              <button 
                onClick={() => {
                  triggerHaptic('medium');
                  openGoalModal();
                }}
                className="text-[10px] font-extrabold px-2 py-1 rounded-lg bg-brand-500/10 text-brand-600 dark:text-brand-400 hover:bg-brand-500 hover:text-white transition-all shrink-0 cursor-pointer"
              >
                Switch
              </button>
            </div>
          </div>
        )}

        {/* Scrollable Navigation Groups */}
        <div className="flex-1 px-2 py-2 space-y-4 overflow-y-auto custom-scrollbar">
          {activeSidebarNavGroups.map((group) => (
            <div key={group.group} className="space-y-1">
              {!isSidebarCollapsed ? (
                <p className="px-2.5 text-[9px] font-black uppercase tracking-widest text-slate-400/80 dark:text-slate-500/80 truncate" title={group.group}>
                  {group.group}
                </p>
              ) : (
                <div className="w-8 mx-auto border-t border-slate-200/60 dark:border-slate-800/60 my-2" />
              )}
              <div className="space-y-0.5">
                {group.items.filter(item => isVisiblePath(item.path)).map((item) => {
                  const itemPath = item.path.split('?')[0];
                  const itemQuery = item.path.includes('?') ? item.path.split('?')[1] : '';
                  let isActive = false;
                  if (itemQuery) {
                    const itemParams = new URLSearchParams(itemQuery);
                    const currentParams = new URLSearchParams(location.search);
                    let match = location.pathname === itemPath;
                    itemParams.forEach((val, key) => {
                      if (currentParams.get(key) !== val) match = false;
                    });
                    isActive = match;
                  } else {
                    const hasTypeParam = new URLSearchParams(location.search).has('type');
                    isActive = (location.pathname === item.path && !hasTypeParam) || 
                               (item.path !== '/user/home' && location.pathname.startsWith(item.path) && !hasTypeParam && !location.search);
                  }
    return (
                    <NavLink
                      key={item.path + item.label}
                      to={item.path}
                      className={cn(
                        "flex items-center rounded-xl text-xs font-bold transition-all duration-150 group relative my-0.5",
                        isSidebarCollapsed 
                          ? "justify-center p-2.5" 
                          : "justify-between px-3 py-2",
                        isActive
                          ? "bg-brand-500/10 dark:bg-brand-500/15 text-brand-600 dark:text-brand-400 shadow-2xs font-extrabold"
                          : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/80 dark:hover:bg-slate-800/60"
                      )}
                    >
                      {isActive && (
                        <span className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-brand-600 dark:bg-brand-400" />
                      )}
                      <div className={cn("flex items-center min-w-0 overflow-hidden", isSidebarCollapsed ? "justify-center" : "gap-2.5")}>
                        <span className={cn(
                          "transition-transform duration-150 group-hover:scale-110 shrink-0", 
                          isActive ? "text-brand-600 dark:text-brand-400" : "text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300"
                        )}>
                          {item.icon}
                        </span>
                        {!isSidebarCollapsed && <span className="truncate">{item.label}</span>}
                      </div>
                      {!isSidebarCollapsed && item.badge && (
                        <span className={cn("text-[10px] font-black px-1.5 py-0.5 rounded-md border shrink-0 ml-1.5", item.badgeColor || 'bg-brand-500/10 text-brand-600 border-brand-500/20')}>
                          {item.badge}
                        </span>
                      )}

                      {/* Sleek Flyout Tooltip when sidebar is collapsed */}
                      {isSidebarCollapsed && (
                        <div className="absolute left-full ml-3 px-3 py-1.5 bg-slate-900/95 dark:bg-slate-800/95 text-white text-xs font-bold rounded-xl shadow-xl whitespace-nowrap pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity z-50 flex items-center gap-2 border border-slate-700/80 backdrop-blur-md">
                          <span>{item.label}</span>
                          {item.badge && (
                            <span className={cn("text-[9px] font-black px-1.5 py-0.5 rounded border", item.badgeColor)}>
                              {item.badge}
                            </span>
                          )}
                        </div>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}

          {/* Escape Hatch Button: Switch Back to All Streams */}
          {isCustomGoalActive && (
            <div className="pt-2 px-1">
              {isSidebarCollapsed ? (
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('medium');
                    setTargetGoal('all', 'All Competitive Exams', 'All India');
                    navigate('/user/explore');
                  }}
                  className="w-full flex items-center justify-center p-2.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50 hover:bg-brand-50/50 dark:hover:bg-slate-800/80 text-slate-600 dark:text-slate-300 transition-all cursor-pointer group relative"
                  title="Browse All Streams"
                >
                  <Globe2 className="h-4 w-4 text-slate-400 group-hover:text-brand-500 transition-colors" />
                  <div className="absolute left-full ml-3 px-3 py-1.5 bg-slate-900/95 dark:bg-slate-800/95 text-white text-xs font-bold rounded-xl shadow-xl whitespace-nowrap pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity z-50 border border-slate-700">
                    Browse All Streams
                  </div>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('medium');
                    setTargetGoal('all', 'All Competitive Exams', 'All India');
                    navigate('/user/explore');
                  }}
                  className="w-full flex items-center justify-between p-2.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/50 hover:bg-brand-50/50 dark:hover:bg-slate-800/80 text-slate-600 dark:text-slate-300 transition-all text-xs font-bold cursor-pointer group"
                >
                  <span className="flex items-center gap-2">
                    <Globe2 className="h-3.5 w-3.5 text-slate-400 group-hover:text-brand-500 transition-colors" />
                    <span>Browse All Streams</span>
                  </span>
                  <ChevronRight className="h-3 w-3 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Student Profile & Session Footer */}
        {isSidebarCollapsed ? (
          <div className="p-2.5 border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-950/40 flex flex-col items-center gap-2">
            {isAuthenticated ? (
              <button
                onClick={() => navigate('/user/profile')}
                className="p-1 rounded-full hover:ring-2 hover:ring-brand-500 transition-all cursor-pointer relative group"
                title={`Candidate: ${user.name}`}
              >
                <UserAvatar avatarId={user.avatar} name={user.name} size="xs" />
                <div className="absolute left-full ml-3 px-3 py-1.5 bg-slate-900/95 dark:bg-slate-800/95 text-white text-xs font-bold rounded-xl shadow-xl whitespace-nowrap pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity z-50 border border-slate-700">
                  {user.name} (Profile)
                </div>
              </button>
            ) : (
              <button
                onClick={() => openAuthModal()}
                className="p-2 rounded-xl bg-brand-600 text-white hover:bg-brand-700 transition-colors cursor-pointer"
                title="Sign In / Register"
              >
                <LogIn className="h-4 w-4" />
              </button>
            )}
            <ThemeToggle />
          </div>
        ) : (
          <div className="p-3 border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-950/40 space-y-2">
            {isAuthenticated ? (
              <div className="flex items-center justify-between">
                <button
                  onClick={() => navigate('/user/profile')}
                  className="flex items-center gap-2.5 hover:opacity-80 transition-opacity min-w-0 pr-2 text-left cursor-pointer"
                >
                  <UserAvatar avatarId={user.avatar} name={user.name} size="xs" />
                  <div className="min-w-0">
                    <p className="text-xs font-black text-slate-900 dark:text-white truncate">{user.name}</p>
                    <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                      <span>Candidate Online</span>
                    </p>
                  </div>
                </button>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={handleLogout}
                    className="p-1.5 text-slate-400 hover:text-rose-500 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    title="Sign Out"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                  <ThemeToggle />
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2">
                <button
                  onClick={() => openAuthModal()}
                  className="grow py-2 px-3 rounded-xl bg-brand-700 hover:bg-brand-800 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-xs"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>Sign In / Register</span>
                </button>
                <ThemeToggle />
              </div>
            )}
            {!isSidebarCollapsed && (
              <p className="text-[10px] text-center text-slate-400 dark:text-slate-500 font-medium pt-1">
                Examlyn • Developed by SumioTech
              </p>
            )}
          </div>
        )}
      </aside>

      {/* ─────────────────────────────────────────────────────────────
          MAIN CONTENT WRAPPER
      ───────────────────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        
        {/* ── NATIVE ANDROID APP HEADER (< 1024px) ── */}
        <header
          className={cn(
            "lg:hidden sticky top-0 z-40 w-full bg-white dark:bg-[#0F141B] border-b transition-all pt-safe",
            isScrolled
              ? "border-slate-200 dark:border-slate-800 shadow-[0_1px_4px_rgba(15,23,42,0.06)]"
              : "border-slate-200/70 dark:border-slate-800/70"
          )}
        >
          {!isRootTab ? (
            /* Sub-page Material 3 Back Header */
            <div className="w-full h-14 px-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1 min-w-0 flex-1">
                <button
                  type="button"
                  onClick={handleMobileBack}
                  aria-label="Go back"
                  className="w-10 h-10 -ml-1 rounded-full text-slate-800 dark:text-slate-100 active:bg-slate-100 dark:active:bg-slate-800 flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <ArrowLeft className="w-5 h-5" strokeWidth={2.2} />
                </button>
                <span className="text-[16px] font-semibold tracking-tight text-slate-900 dark:text-white truncate">
                  {getMobilePageTitle(location.pathname)}
                </span>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setLangModalOpen(true);
                  }}
                  aria-label="Change language"
                  className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 text-[11px] font-bold flex items-center justify-center cursor-pointer"
                >
                  {currentLang.shortLabel}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    navigate('/user/notifications');
                  }}
                  aria-label="Notifications"
                  className="relative w-10 h-10 rounded-full text-slate-700 dark:text-slate-200 active:bg-slate-100 dark:active:bg-slate-800 flex items-center justify-center cursor-pointer"
                >
                  <Bell className="w-5 h-5" strokeWidth={2} />
                  {unreadNotifsCount > 0 && (
                    <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-brand-700" />
                  )}
                </button>
              </div>
            </div>
          ) : (
            /* Root Tab Clean Native App Header: Row 1 (Examlyn | Profile), Row 2 (Search | Lang | Bell) */
            <div className="w-full px-3.5">
              {/* Row 1: Official Brand Left, Profile Right */}
              <div className="h-[52px] flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    navigate('/user/home');
                  }}
                  className="flex items-center gap-2 min-w-0 cursor-pointer"
                  aria-label="Examlyn Home"
                >
                  <img
                    src="/examlyn-icon-192.png"
                    alt="Examlyn"
                    className="w-8 h-8 rounded-lg object-cover shrink-0 shadow-xs"
                  />
                  <div className="flex flex-col text-left leading-none">
                    <span className="text-[17px] font-extrabold tracking-tight text-slate-900 dark:text-white">
                      Examlyn
                    </span>
                    <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 truncate max-w-[160px] mt-0.5">
                      {targetGoal.examId !== 'all' ? targetGoal.examName : 'Mock Tests & Batches'}
                    </span>
                  </div>
                </button>

                <div className="flex items-center gap-2 shrink-0">
                  {isAuthenticated ? (
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('light');
                        navigate('/user/profile');
                      }}
                      aria-label="Open profile"
                      className="flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 active:bg-slate-100 cursor-pointer"
                    >
                      <UserAvatar avatarId={user.avatar} name={user.name} size="xs" />
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 max-w-[72px] truncate">
                        {studentDisplayName}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('light');
                        openAuthModal();
                      }}
                      className="h-9 px-3.5 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <UserIcon className="w-3.5 h-3.5" />
                      <span>Sign In</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Row 2: Compact Search + Language Switcher + Notification Bell (collapses smoothly on scroll) */}
              <div
                className={cn(
                  "overflow-hidden transition-all duration-200 ease-out",
                  isScrolled ? "max-h-0 opacity-0 pb-0 pointer-events-none" : "max-h-14 opacity-100 pb-2.5"
                )}
              >
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      setSearchModalOpen(true);
                    }}
                    className="flex-1 h-10 px-3 rounded-xl bg-slate-100 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80 flex items-center gap-2 text-left text-xs text-slate-500 dark:text-slate-400 cursor-pointer"
                  >
                    <Search className="w-4 h-4 shrink-0 text-slate-400" />
                    <span className="truncate">
                      {language === 'hi' ? 'टेस्ट, परीक्षा, नोट्स खोजें...' : 'Search exams, tests, notes...'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      setLangModalOpen(true);
                    }}
                    aria-label="Change language"
                    className="h-10 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Globe2 className="w-3.5 h-3.5 text-brand-700 dark:text-teal-400" />
                    <span>{currentLang.shortLabel}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      navigate('/user/notifications');
                    }}
                    aria-label="Notifications"
                    className="relative w-10 h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <Bell className="w-4 h-4" strokeWidth={2} />
                    {unreadNotifsCount > 0 && (
                      <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-brand-700 ring-2 ring-white dark:ring-slate-900" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}
        </header>

        {/* ── DESKTOP TOP COMMAND BAR (>= 1024px) ── */}
        <header className="hidden lg:flex items-center justify-between h-16 px-8 bg-white/95 dark:bg-[#0F141B]/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80 sticky top-0 z-20">

          <div className="flex items-center gap-3 relative z-10">
            {/* Desktop Sidebar Quick Collapse/Expand Toggle */}
            <button
              onClick={toggleSidebarCollapsed}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 transition-all cursor-pointer shadow-2xs"
              title={isSidebarCollapsed ? "Expand sidebar (Ctrl+B)" : "Minimize sidebar (Ctrl+B)"}
            >
              {isSidebarCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            </button>

            <div className="w-80">
              <button
                onClick={() => setSearchModalOpen(true)}
                className="flex items-center justify-between w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-950/60 text-xs text-slate-400 hover:border-brand-500 hover:text-slate-600 dark:hover:text-slate-200 transition-all text-left group cursor-pointer shadow-2xs"
              >
                <div className="flex items-center gap-2.5">
                  <Search className="h-4 w-4 text-slate-400 group-hover:text-brand-500 transition-colors" />
                  <span className="text-slate-500 dark:text-slate-400 font-medium">Search mock tests, exams, notes...</span>
                </div>
                <kbd className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-500 border border-slate-300 dark:border-slate-700">
                  /
                </kbd>
              </button>
            </div>

            {/* Desktop Goal Switcher Badge */}
            <button
              onClick={() => {
                triggerHaptic('medium');
                openGoalModal();
              }}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-brand-50 dark:bg-brand-950/60 border border-brand-200 dark:border-brand-800 text-xs font-bold text-brand-700 dark:text-brand-300 hover:bg-brand-100 dark:hover:bg-brand-900/50 transition-all cursor-pointer shadow-xs"
            >
              <Target className="w-4 h-4 text-brand-500" />
              <span>Goal: <strong className="text-brand-900 dark:text-brand-100">{targetGoal.examName}</strong></span>
              <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-brand-200/80 dark:bg-brand-900 text-brand-800 dark:text-brand-200 font-mono">
                Switch ▾
              </span>
            </button>
          </div>

          <div className="flex items-center gap-4 relative z-10">
            {isAuthenticated && user.streakDays > 0 && (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-200/60 dark:border-amber-900/50 text-amber-700 dark:text-amber-300 text-xs font-extrabold shadow-2xs">
                <Flame className="h-4 w-4 text-amber-500 fill-amber-500 animate-bounce" />
                <span>{user.streakDays} Day Streak 🔥</span>
              </div>
            )}

            {!isAuthenticated && (
              <button
                onClick={() => openAuthModal()}
                className="py-2 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-xs transition-all"
              >
                Sign In / Register
              </button>
            )}

            <button
              onClick={() => {
                triggerHaptic('light');
                navigate('/user/notifications');
              }}
              className="relative p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadNotifsCount > 0 && (
                <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white dark:ring-slate-900"></span>
              )}
            </button>

            {/* Desktop Language Switcher Tag */}
            <button
              onClick={() => {
                triggerHaptic('light');
                setLangModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-brand-200 dark:border-brand-800 bg-brand-50/70 dark:bg-brand-950/40 hover:bg-brand-100 dark:hover:bg-brand-900/50 text-xs font-bold text-brand-800 dark:text-brand-300 transition-all cursor-pointer shadow-xs active:scale-95"
              title="Change Platform Language"
            >
              <Globe2 className="h-4 w-4 text-brand-700 dark:text-brand-400" />
              <span>{currentLang.nativeName} ({currentLang.shortLabel})</span>
            </button>

            <ThemeToggle />
          </div>
        </header>

        {/* Native-feeling Swipe-Down Pull-to-Refresh for Android / Mobile Web */}
        <PullToRefresh onRefresh={handleGlobalRefresh} disabled={moreSheetOpen || goalModalOpen || searchModalOpen || langModalOpen} />
        <AppUpdateChecker />

        {/* ── ROUTE OUTLET CONTENT (CRISP DESKTOP MAX-WIDTH & ANDROID MOBILE PADDING) ── */}
        <main className="flex-1 px-4 py-3.5 sm:p-5 lg:p-8 pb-24 lg:pb-10 w-full max-w-[1440px] mx-auto overflow-x-clip">
          <Outlet />
        </main>

        {/* ─────────────────────────────────────────────────────────────
            ANDROID MATERIAL 3 NAVIGATION BAR (< 1024px)
            (Edge-to-edge anchored bar with M3 active indicator pill)
        ───────────────────────────────────────────────────────────── */}
        <nav
          aria-label="Primary mobile navigation"
          className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white dark:bg-[#0D1414] border-t border-slate-200/85 dark:border-slate-800 pb-safe"
        >
          <div className="grid grid-cols-5 h-[68px] w-full max-w-2xl mx-auto items-center">
            {mobileNavItems.map((item) => {
              const isActive = item.exact
                ? location.pathname === item.path
                : (location.pathname === item.path || location.pathname.startsWith(item.path + '/'));
    return (
                <NavLink
                  key={item.id}
                  to={item.path}
                  id={`mobile-nav-${item.id}`}
                  onClick={() => triggerHaptic('light')}
                  className="flex flex-col items-center justify-center h-full gap-1 active:opacity-80 transition-opacity"
                >
                  <span
                    className={cn(
                      "w-14 h-7 rounded-full flex items-center justify-center transition-colors",
                      isActive
                        ? "bg-brand-100 dark:bg-brand-900/70 text-brand-800 dark:text-brand-200"
                        : "text-slate-600 dark:text-slate-400"
                    )}
                  >
                    {item.icon}
                  </span>
                  <span
                    className={cn(
                      "text-[11px] leading-none truncate max-w-[68px]",
                      isActive
                        ? "font-bold text-slate-900 dark:text-white"
                        : "font-medium text-slate-600 dark:text-slate-400"
                    )}
                  >
                    {item.label}
                  </span>
                </NavLink>
              );
            })}

            <button
              type="button"
              id="mobile-nav-more"
              onClick={() => {
                triggerHaptic('medium');
                setMoreSheetOpen(true);
              }}
              className="flex flex-col items-center justify-center h-full gap-1 active:opacity-80 transition-opacity cursor-pointer"
            >
              <span
                className={cn(
                  "w-14 h-7 rounded-full flex items-center justify-center transition-colors",
                  moreSheetOpen
                    ? "bg-brand-100 dark:bg-brand-900/70 text-brand-800 dark:text-brand-200"
                    : "text-slate-600 dark:text-slate-400"
                )}
              >
                <Menu className="h-5 w-5" />
              </span>
              <span
                className={cn(
                  "text-[11px] leading-none truncate max-w-[68px]",
                  moreSheetOpen
                    ? "font-bold text-slate-900 dark:text-white"
                    : "font-medium text-slate-600 dark:text-slate-400"
                )}
              >
                {language === 'hi' ? 'अधिक' : language === 'mr' ? 'अधिक' : language === 'gu' ? 'વધુ' : language === 'te' ? 'మరిన్ని' : language === 'bn' ? 'আরও' : 'More'}
              </span>
            </button>
          </div>
        </nav>

        {/* ─────────────────────────────────────────────────────────────
            MORE BOTTOM SHEET — iOS GROUPED SETTINGS & QUICK MENU
        ───────────────────────────────────────────────────────────── */}
        <BottomSheet
          isOpen={moreSheetOpen}
          onClose={() => setMoreSheetOpen(false)}
          title={language === 'hi' ? 'मेनू और सेटिंग्स' : 'Menu & Settings'}
        >
          <div className="space-y-4 pb-2">
            {/* Candidate / Sign-In Card */}
            {isAuthenticated ? (
              <div 
                onClick={() => handleOpenMoreItem('/user/profile')}
                className="p-3.5 rounded-2xl bg-brand-700 text-white flex items-center justify-between cursor-pointer active:scale-[0.98] transition-transform"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <UserAvatar avatarId={user.avatar} name={user.name} size="sm" />
                  <div className="min-w-0">
                    <h4 className="text-[14px] font-semibold leading-tight truncate">{user.name}</h4>
                    <p className="text-[11.5px] text-brand-100 mt-0.5 truncate">
                      {targetGoal.examId !== 'all' ? targetGoal.examName : 'All Active Categories'}
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4.5 w-4.5 text-brand-100 shrink-0" />
              </div>
            ) : (
              <div 
                onClick={() => {
                  setMoreSheetOpen(false);
                  openAuthModal();
                }}
                className="p-3.5 rounded-2xl bg-brand-700 text-white flex items-center justify-between cursor-pointer active:scale-[0.98] transition-transform"
              >
                <div className="space-y-0.5">
                  <h4 className="text-[14px] font-semibold">Sign In / Register</h4>
                  <p className="text-[11.5px] text-brand-100">Save progress, batches, ranks &amp; bookmarks</p>
                </div>
                <div className="py-1.5 px-3.5 rounded-full bg-white text-brand-800 font-semibold text-xs shrink-0">
                  Log In
                </div>
              </div>
            )}

            {/* iOS Preferences Group */}
            <div className="space-y-1.5">
              <p className="px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {language === 'hi' ? 'पसंद' : 'Preferences'}
              </p>
              <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60 divide-y divide-slate-200/60 dark:divide-slate-700/60 overflow-hidden">
                <button
                  type="button"
                  onClick={() => {
                    setMoreSheetOpen(false);
                    openGoalModal();
                  }}
                  className="w-full px-3.5 py-3 flex items-center justify-between text-left cursor-pointer hover:bg-slate-100/70 dark:hover:bg-slate-800"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Target className="h-4.5 w-4.5 text-brand-700 dark:text-brand-400 shrink-0" />
                    <span className="text-[13.5px] font-medium text-slate-900 dark:text-white">Target Goal</span>
                  </div>
                  <div className="flex items-center gap-1 min-w-0 max-w-[160px]">
                    <span className="text-[12px] text-slate-500 dark:text-slate-400 truncate">
                      {targetGoal.examId !== 'all' ? targetGoal.examName : 'All'}
                    </span>
                    <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" />
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMoreSheetOpen(false);
                    setLangModalOpen(true);
                  }}
                  className="w-full px-3.5 py-3 flex items-center justify-between text-left cursor-pointer hover:bg-slate-100/70 dark:hover:bg-slate-800"
                >
                  <div className="flex items-center gap-3">
                    <Globe2 className="h-4.5 w-4.5 text-brand-700 dark:text-brand-400 shrink-0" />
                    <span className="text-[13.5px] font-medium text-slate-900 dark:text-white">Language</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-[12px] text-slate-500 dark:text-slate-400">{currentLang.nativeName}</span>
                    <ChevronRight className="h-4 w-4 text-slate-400" />
                  </div>
                </button>

                <button
                  type="button"
                  role="switch"
                  aria-checked={isDarkMode}
                  onClick={() => {
                    triggerHaptic('light');
                    toggleDarkMode();
                  }}
                  className="w-full px-3.5 py-3 flex items-center justify-between text-left cursor-pointer hover:bg-slate-100/70 dark:hover:bg-slate-800"
                >
                  <div className="flex items-center gap-3">
                    {isDarkMode ? <Moon className="h-4.5 w-4.5 text-amber-400 shrink-0" /> : <Sun className="h-4.5 w-4.5 text-amber-600 shrink-0" />}
                    <span className="text-[13.5px] font-medium text-slate-900 dark:text-white">Dark Mode</span>
                  </div>
                  <span
                    className={cn(
                      "w-11 h-6 rounded-full p-0.5 transition-colors flex items-center",
                      isDarkMode ? "bg-brand-600 justify-end" : "bg-slate-300 dark:bg-slate-600 justify-start"
                    )}
                  >
                    <span className="w-5 h-5 rounded-full bg-white shadow-sm" />
                  </span>
                </button>
              </div>
            </div>

            {/* Feature Links Grouped List */}
            <div className="space-y-1.5">
              <p className="px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {language === 'hi' ? 'अध्ययन और टूल्स' : 'Learning & Tools'}
              </p>
              <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/60 divide-y divide-slate-200/60 dark:divide-slate-700/60 overflow-hidden">
                {moreSheetItems.filter(it => isVisiblePath(it.path)).map((item) => (
                  <button
                    type="button"
                    key={item.path}
                    onClick={() => handleOpenMoreItem(item.path)}
                    className="w-full px-3.5 py-3 hover:bg-slate-100/70 dark:hover:bg-slate-800 flex items-center justify-between gap-3 cursor-pointer active:bg-slate-100 text-left transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-700 flex items-center justify-center shrink-0">
                        {item.icon}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="text-[13.5px] font-semibold text-slate-900 dark:text-white leading-tight truncate">
                            {item.label}
                          </p>
                          {item.badge && (
                            <span className={cn("text-[9.5px] font-semibold px-1.5 py-0.5 rounded-md border shrink-0", item.badgeColor)}>
                              {item.badge}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {item.subtitle}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-slate-400 shrink-0" />
                  </button>
                ))}
              </div>
            </div>

            {isAuthenticated && (
              <button
                type="button"
                onClick={() => {
                  setMoreSheetOpen(false);
                  handleLogout();
                }}
                className="w-full py-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200/70 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 text-[13.5px] font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
            )}

            <p className="text-[11px] text-center text-slate-400 dark:text-slate-500 pt-1">
              Examlyn • Developed by SumioTech
            </p>
          </div>
        </BottomSheet>

        {/* Global Search Command Modal */}
        <GlobalSearchModal isOpen={searchModalOpen} onClose={() => setSearchModalOpen(false)} />

        {/* 7-Screen Onboarding Flow Container (Splash -> Welcome -> Goal -> Exam -> Personalize -> Alerts -> Ready) */}
        <OnboardingFlowContainer 
          isOpen={showOnboardingFlow} 
          onComplete={() => setShowOnboardingFlow(false)} 
        />

        {/* Global Auth Modal */}
        <AuthModal />

        {/* 1-Click Goal Switcher Modal */}
        <GoalSelectorModal isOpen={goalModalOpen} onClose={closeGoalModal} />

        {/* 1-Click Multi-Language Indian Selector Modal */}
        <LanguageSelectorModal isOpen={langModalOpen} onClose={() => setLangModalOpen(false)} />

        {/* Live SuperAdmin Maintenance Banner & Announcement Ticker */}
        {appVisibility.maintenanceMode && (
          <div className="bg-amber-600 text-white text-[11px] font-bold px-3 py-2 text-center">
            {appVisibility.maintenanceMessage || 'Scheduled maintenance in progress. Some features may be temporarily unavailable.'}
          </div>
        )}
        {!appVisibility.maintenanceMode && appConfig?.announcementActive && appConfig?.announcementText && (
          <button
            type="button"
            onClick={() => navigate(appConfig.announcementLink || '/user/live-tests')}
            className="w-full bg-brand-700 text-white text-[11px] font-bold px-3 py-1.5 text-center truncate hover:bg-brand-800 transition-colors cursor-pointer"
          >
            {appConfig.announcementText}
          </button>
        )}

        {/* Global Floating AI Study Assistant & Doubt Copilot */}
        {showAIDoubtSolver && <ExamlynStudyAssistant />}

      </div>
    </div>
  );
};
