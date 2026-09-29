import React, { useState } from 'react';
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
  Bot
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useStore } from '../../store/useStore';
import { ThemeToggle, Badge, Button, UserAvatar, BottomSheet } from '../../components/ui';
import { cn, triggerHaptic } from '../../lib/utils';
import { studentApi } from '../../lib/api';
import { AuthModal } from '../../components/Auth/AuthModal';
import { GlobalSearchModal } from '../../components/Search/GlobalSearchModal';
import { OnboardingFlowContainer } from '../../components/OnboardingFlow/OnboardingFlowContainer';
import { GoalSelectorModal } from '../../components/Goal/GoalSelectorModal';
import { LanguageSelectorModal } from '../../components/Language/LanguageSelectorModal';
import { HomeHeaderAbstractBackground } from '../../components/layout/HomeHeaderAbstractBackground';
import { t, SUPPORTED_LANGUAGES, changePlatformLanguage } from '../../lib/i18n/translations';
import { ExamlynStudyAssistant } from '../../components/Assistant/ExamlynStudyAssistant';

export const UserLayout: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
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
    goalModalOpen,
    openGoalModal,
    closeGoalModal,
    language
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
    // Check if name is an auto-generated id like "zk6388502" or starts with "user_" or all lowercase with digits
    const isGeneratedId = /^[a-z0-9_-]{5,}$/i.test(raw) && /\d{2,}/.test(raw);
    if (isGeneratedId) {
      return 'Aspirant';
    }
    const firstWord = raw.split(' ')[0];
    return firstWord.charAt(0).toUpperCase() + firstWord.slice(1);
  }, [isAuthenticated, user?.name, language]);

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
      return <Brain className="h-4 w-4 text-purple-500" />;
    }
    if (s.includes('quant') || s.includes('math') || s.includes('arith') || s.includes('numer') || s.includes('aptitude')) {
      return <TrendingUp className="h-4 w-4 text-emerald-500" />;
    }
    if (s.includes('english') || s.includes('hindi') || s.includes('language') || s.includes('comprehen') || s.includes('verbal')) {
      return <BookOpen className="h-4 w-4 text-blue-500" />;
    }
    if (s.includes('aware') || s.includes('current') || s.includes('gk') || s.includes('know') || s.includes('science') || s.includes('affair')) {
      return <Globe2 className="h-4 w-4 text-amber-500" />;
    }
    return <BookOpen className="h-4 w-4 text-brand-500" />;
  };

  // ── MOBILE BOTTOM NAVBAR (Exact 5 Distinct Tabs: Home, Tests, Notes, Live Arena, More) ──
  const mobileNavItems = [
    {
      id: 'home',
      label: t('nav_home', language),
      path: '/user/home',
      icon: <Home className="h-5 w-5" />,
      exact: true
    },
    {
      id: 'tests',
      label: isCustomGoalActive ? (language === 'hi' ? 'मॉक टेस्ट' : 'Mock Tests') : t('nav_tests', language),
      path: '/user/tests',
      icon: <FileText className="h-5 w-5 text-blue-500" />,
      exact: false
    },
    {
      id: 'notes',
      label: language === 'hi' ? 'नोट्स' : language === 'mr' ? 'नोट्स' : 'Notes',
      path: '/user/notes',
      icon: <BookOpen className="h-5 w-5 text-purple-500" />,
      exact: false
    },
    {
      id: 'live',
      label: t('nav_live_tests', language),
      path: '/user/live-tests',
      icon: <Radio className="h-5 w-5 text-rose-500" />,
      isLive: true,
      exact: false
    },
  ];

  // ── MORE BOTTOM SHEET QUICK NAVIGATION OPTIONS ──
  const moreSheetItems = [
    {
      label: '⚡ Examlyn Test Pass',
      subtitle: 'Unlock 260+ full mocks starting at ₹49',
      path: '/user/pass',
      icon: <Zap className="h-5 w-5 text-amber-500" />,
      badge: 'From ₹49',
      badgeColor: 'bg-amber-500/20 text-amber-600 dark:text-amber-400 border-amber-500/30'
    },
    {
      label: '👨‍🏫 24x7 AI Guru & Doubt Solver',
      subtitle: 'Snap photo of NCERT / PYQ doubt for instant KaTeX solution',
      path: '/user/ai-teacher',
      icon: <Bot className="h-5 w-5 text-indigo-500" />,
      badge: 'Free AI Tutor',
      badgeColor: 'bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 border-indigo-500/30'
    },
    {
      label: '🏛️ Coaching OMR & AI Scanner',
      subtitle: 'Print custom OMR booklets & scan physical sheets',
      path: '/user/omr-portal',
      icon: <Camera className="h-5 w-5 text-indigo-500" />,
      badge: 'Hybrid AI',
      badgeColor: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border-indigo-500/30'
    },
    {
      label: 'Daily Current Affairs',
      subtitle: 'Bilingual news & 10-min speed drill',
      path: '/user/current-affairs',
      icon: <Globe2 className="h-5 w-5 text-indigo-500" />,
      badge: 'Daily',
      badgeColor: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20'
    },
    {
      label: 'Mistake Notebook Vault',
      subtitle: 'Re-attempt & eliminate test errors',
      path: '/user/mistakes',
      icon: <RotateCcw className="h-5 w-5 text-rose-500" />,
      badge: 'AI Vault',
      badgeColor: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'
    },
    {
      label: 'All India Leaderboard',
      subtitle: 'Real-time national ranking & percentile',
      path: '/user/leaderboard',
      icon: <Trophy className="h-5 w-5 text-amber-500" />,
      badge: 'AIR Ranks',
      badgeColor: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
    },
    {
      label: 'Short Notes & E-Books',
      subtitle: 'Formulas, revision capsules & GS notes',
      path: '/user/notes',
      icon: <BookOpen className="h-5 w-5 text-purple-500" />,
      badge: 'Free Notes',
      badgeColor: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20'
    },
    {
      label: '📋 Official Syllabus Checklist',
      subtitle: 'Official exam pattern, chapter weightage & status',
      path: '/user/syllabus',
      icon: <Layers className="h-5 w-5 text-indigo-500" />,
      badge: 'Syllabus',
      badgeColor: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20'
    },
    {
      label: '🧠 Smart Flashcards',
      subtitle: 'Leitner active recall for GK & formulas',
      path: '/user/flashcards',
      icon: <Brain className="h-5 w-5 text-fuchsia-500" />,
      badge: 'Active Recall',
      badgeColor: 'bg-fuchsia-500/10 text-fuchsia-600 dark:text-fuchsia-400 border-fuchsia-500/20'
    },
    {
      label: 'Exam Guides & Articles',
      subtitle: 'Official cut-offs, syllabus & exam tips',
      path: '/blog',
      icon: <FileText className="h-5 w-5 text-indigo-500" />,
      badge: 'SEO Guides',
      badgeColor: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20'
    },
    {
      label: 'My Results & Scorecards',
      subtitle: 'Detailed accuracy, speed & solutions',
      path: '/user/results',
      icon: <BarChart3 className="h-5 w-5 text-emerald-500" />,
      badge: 'AI Insights',
      badgeColor: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
    },
    {
      label: 'Notifications & Alerts',
      subtitle: 'Live mock alerts, syllabus & exams',
      path: '/user/notifications',
      icon: <Bell className="h-5 w-5 text-rose-500" />,
      badge: unreadNotifsCount > 0 ? `${unreadNotifsCount} New` : undefined,
      badgeColor: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'
    },
    {
      label: '🚀 Interactive App Tour',
      subtitle: 'Explore features & set your target goal',
      path: '#tour',
      icon: <Sparkles className="h-5 w-5 text-brand-500" />,
      badge: 'Tour',
      badgeColor: 'bg-brand-500/10 text-brand-600 dark:text-brand-400 border-brand-500/20'
    },
    {
      label: 'Starred Question Bookmarks',
      subtitle: 'Tricky questions saved for revision',
      path: '/user/bookmarks',
      icon: <Bookmark className="h-5 w-5 text-amber-500" />,
      badge: 'Revision',
      badgeColor: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
    },
    {
      label: 'Helpdesk & Support',
      subtitle: 'FAQs, question reports & doubt tickets',
      path: '/user/support',
      icon: <LifeBuoy className="h-5 w-5 text-teal-500" />,
      badge: 'Help',
      badgeColor: 'bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-500/20'
    },
    {
      label: 'Candidate Profile & Goal',
      subtitle: 'Target exam, avatar & personal stats',
      path: '/user/profile',
      icon: <UserIcon className="h-5 w-5 text-brand-500" />,
      badge: isAuthenticated ? 'Active' : 'Guest',
      badgeColor: 'bg-brand-500/10 text-brand-600 dark:text-brand-400 border-brand-500/20'
    },
  ];

  // ── CATEGORIZED DESKTOP SIDEBAR NAVIGATION GROUPS (GOAL-ADAPTIVE) ──
  const goalNavGroups = React.useMemo(() => {
    const goalTitle = (goalContext?.name || targetGoal.examName || 'TARGET GOAL').toUpperCase();
    const modules = goalContext?.enabledModules;

    const baseWorkspaceItems: Array<{ label: string; path: string; icon: React.ReactNode; badge?: string; badgeColor?: string }> = [
      { label: 'Goal Dashboard', path: '/user/home', icon: <Home className="h-4 w-4 text-brand-500" /> },
    ];

    if (!modules || modules.mockTests !== false) {
      baseWorkspaceItems.push({ 
        label: 'Full Mock Test Series', 
        path: '/user/tests?type=full_mock', 
        icon: <FileText className="h-4 w-4 text-blue-500" />, 
        badge: 'CBT Series', 
        badgeColor: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20' 
      });
    }

    if (!modules || modules.syllabus !== false) {
      baseWorkspaceItems.push({ 
        label: 'Official Syllabus Blueprint', 
        path: '/user/syllabus', 
        icon: <Layers className="h-4 w-4 text-indigo-500" />, 
        badge: 'Syllabus', 
        badgeColor: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20' 
      });
    }

    if (!modules || modules.notes !== false) {
      baseWorkspaceItems.push({ 
        label: 'Formulas & Short Notes', 
        path: '/user/notes', 
        icon: <BookOpen className="h-4 w-4 text-purple-500" />, 
        badge: 'PDF', 
        badgeColor: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20' 
      });
    }

    baseWorkspaceItems.push({ 
      label: '24x7 AI Personal Guru', 
      path: '/user/ai-teacher', 
      icon: <Bot className="h-4 w-4 text-indigo-500" />, 
      badge: 'Photo Doubt', 
      badgeColor: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border-indigo-500/30' 
    });

    if (modules?.liveTests === true) {
      baseWorkspaceItems.push({ 
        label: 'Live Mega Arena', 
        path: '/user/live-tests', 
        icon: <Radio className="h-4 w-4 text-rose-500" />, 
        badge: 'Live', 
        badgeColor: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30 animate-pulse' 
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
        { label: 'AI Mistake Notebook', path: '/user/mistakes', icon: <RotateCcw className="h-4 w-4 text-rose-500" />, badge: 'AI Vault', badgeColor: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20' },
        { label: 'All India Leaderboard', path: '/user/leaderboard', icon: <Trophy className="h-4 w-4 text-amber-500" />, badge: 'AIR Rank', badgeColor: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20' },
        { label: 'My Scorecards', path: '/user/results', icon: <BarChart3 className="h-4 w-4 text-emerald-500" /> },
        { label: 'Question Bookmarks', path: '/user/bookmarks', icon: <Bookmark className="h-4 w-4 text-amber-500" /> },
        { label: 'Examlyn Test Pass', path: '/user/pass', icon: <Zap className="h-4 w-4 text-amber-500" />, badge: '₹49', badgeColor: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30' },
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
        { label: 'All Recruitment Exams', path: '/user/exams', icon: <Compass className="h-4 w-4 text-brand-500" />, badge: 'All Govt', badgeColor: 'bg-brand-500/10 text-brand-600 dark:text-brand-400 border-brand-500/20' },
        { label: 'Examlyn Pass', path: '/user/pass', icon: <Zap className="h-4 w-4 text-amber-500" />, badge: '₹49', badgeColor: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30' },
        { label: 'Live Mega Arena', path: '/user/live-tests', icon: <Radio className="h-4 w-4 text-rose-500" />, badge: 'Live', badgeColor: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30 animate-pulse' },
      ]
    },
    {
      group: 'PRACTICE & TESTS',
      items: [
        { label: '24x7 AI Guru & Doubt Solver', path: '/user/ai-teacher', icon: <Bot className="h-4 w-4 text-indigo-500" />, badge: 'Photo Doubt', badgeColor: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border-indigo-500/30' },
        { label: 'Mock Test Series', path: '/user/tests?type=full_mock', icon: <FileText className="h-4 w-4 text-blue-500" /> },
        { label: 'Board Sample Papers', path: '/user/sample-papers', icon: <BookOpen className="h-4 w-4 text-emerald-500" />, badge: '10th & 12th', badgeColor: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20' },
        { label: 'Subject & Topic Practice', path: '/user/tests?type=topic_wise', icon: <Target className="h-4 w-4 text-emerald-500" />, badge: 'Drills', badgeColor: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20' },
        { label: 'Coaching OMR Arena', path: '/user/omr-portal', icon: <Camera className="h-4 w-4 text-indigo-500" />, badge: 'AI & Print', badgeColor: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20' },
        { label: 'Daily Affairs & Quiz', path: '/user/current-affairs', icon: <Globe2 className="h-4 w-4 text-cyan-500" />, badge: 'Daily', badgeColor: 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20' },
        { label: 'Mistake Notebook', path: '/user/mistakes', icon: <RotateCcw className="h-4 w-4 text-rose-500" />, badge: 'AI Vault', badgeColor: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20' },
        { label: 'Question Bookmarks', path: '/user/bookmarks', icon: <Bookmark className="h-4 w-4 text-amber-500" /> },
      ]
    },
    {
      group: 'PERFORMANCE & STUDY',
      items: [
        { label: 'Official Syllabus Checklist', path: '/user/syllabus', icon: <Layers className="h-4 w-4 text-indigo-500" /> },
        { label: 'All India Leaderboard', path: '/user/leaderboard', icon: <Trophy className="h-4 w-4 text-amber-500" /> },
        { label: 'My Scorecards', path: '/user/results', icon: <BarChart3 className="h-4 w-4 text-emerald-500" /> },
        { label: 'Smart Flashcards', path: '/user/flashcards', icon: <Brain className="h-4 w-4 text-fuchsia-500" />, badge: 'Active Recall', badgeColor: 'bg-fuchsia-500/10 text-fuchsia-600 dark:text-fuchsia-400 border-fuchsia-500/20' },
        { label: 'Revision Notes & PDFs', path: '/user/notes', icon: <BookOpen className="h-4 w-4 text-purple-500" />, badge: 'Free', badgeColor: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20' },
        { label: 'Exam Guides & Blog', path: '/blog', icon: <FileText className="h-4 w-4 text-indigo-500" />, badge: 'Guides', badgeColor: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20' },
        { label: 'Helpdesk & Doubts', path: '/user/support', icon: <LifeBuoy className="h-4 w-4 text-teal-500" /> },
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

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-[#0b0f19] flex font-sans antialiased text-slate-900 dark:text-slate-100">
      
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
                {group.items.map((item) => {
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
                  className="grow py-2 px-3 rounded-xl bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-700 hover:to-indigo-700 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 transition-all shadow-xs"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>Sign In / Register</span>
                </button>
                <ThemeToggle />
              </div>
            )}
          </div>
        )}
      </aside>

      {/* ─────────────────────────────────────────────────────────────
          MAIN CONTENT WRAPPER
      ───────────────────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        
        {/* ── MOBILE NATIVE APP FULL-SCREEN HEADER (LIGHT & DARK INDIGO GRADIENT) (< 1024px) ── */}
        <header className="lg:hidden sticky top-0 z-40 w-full bg-gradient-to-r from-indigo-500 via-indigo-600 to-indigo-700 dark:from-[#18133b] dark:via-[#21184f] dark:to-[#110e2d] text-white shadow-lg shadow-indigo-600/20 dark:shadow-indigo-950/40 border-b border-indigo-400/30 dark:border-indigo-500/25 relative overflow-hidden transition-colors duration-300">
          {/* Ambient Abstract Background (Flowing Contour Wave Lines, Indigo Glows & Shimmering Particles) */}
          <HomeHeaderAbstractBackground className="opacity-85" />

          <div className={`w-full px-4 pt-safe transition-all duration-300 relative z-10 flex flex-col gap-2 ${
            isScrolled ? 'pt-2 pb-2' : 'pt-3 pb-3'
          }`}>
            {/* Top Row: User Avatar + Name + Greeting + Streak + Language + Notifs + Theme Toggle */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => {
                    triggerHaptic('light');
                    if (isAuthenticated) navigate('/user/profile');
                    else openAuthModal();
                  }}
                  className="relative rounded-full ring-2 ring-white/60 ring-offset-2 ring-offset-indigo-600 dark:ring-offset-[#18133b] active:scale-95 transition-transform shrink-0 shadow-md"
                  title={isAuthenticated ? 'Open Profile & Settings' : 'Sign In'}
                >
                  <UserAvatar avatarId={isAuthenticated ? user.avatar : ''} name={isAuthenticated ? user.name : 'Guest'} size="sm" showStatusDot={isAuthenticated} />
                </button>
                <button
                  onClick={() => {
                    triggerHaptic('light');
                    if (isAuthenticated) navigate('/user/profile');
                    else openAuthModal();
                  }}
                  className="text-left flex flex-col justify-center"
                >
                  <div className="flex items-center gap-1.5 leading-none">
                    <span className="text-[11px] font-extrabold text-indigo-100">
                      {greeting} 👋
                    </span>
                    <span className="text-[9px] font-black px-1.5 py-0.5 rounded-md bg-white/20 text-white border border-white/30 leading-none">
                      {isAuthenticated ? t('enrolled', language) : t('guest_mode', language)}
                    </span>
                  </div>
                  <div className="text-xs sm:text-sm font-black text-white leading-tight flex items-center gap-1 mt-0.5">
                    <span className="truncate max-w-[130px]">{studentDisplayName}</span>
                    <ChevronRight className="h-3 w-3 text-indigo-200 shrink-0" />
                  </div>
                </button>
              </div>

              {/* Right Controls */}
              <div className="flex items-center gap-1.5">
                {/* When scrolled down: show compact search button */}
                {isScrolled && (
                  <button
                    onClick={() => {
                      triggerHaptic('light');
                      setSearchModalOpen(true);
                    }}
                    className="h-8 w-8 rounded-xl border border-white/30 bg-white/15 hover:bg-white/25 text-white flex items-center justify-center backdrop-blur-md shadow-2xs transition-all active:scale-95"
                    title="Search"
                  >
                    <Search className="h-3.5 w-3.5 text-white" />
                  </button>
                )}

                {isAuthenticated && user.streakDays > 0 && (
                  <div className="flex items-center gap-1 px-2 py-1 rounded-full bg-amber-400/25 border border-amber-300/50 text-amber-200 text-[10px] font-black shadow-xs">
                    <Flame className="h-3 w-3 text-amber-300 fill-amber-300 animate-bounce" />
                    <span>{user.streakDays}d</span>
                  </div>
                )}

                {!isAuthenticated && !isScrolled && (
                  <button
                    onClick={() => openAuthModal()}
                    className="px-2.5 py-1 rounded-xl bg-white hover:bg-indigo-50 text-indigo-900 font-black text-[11px] shadow-md shadow-indigo-950/30 active:scale-95 transition-all cursor-pointer"
                  >
                    {t('log_in', language)}
                  </button>
                )}

                {/* Language Switcher Tag */}
                <button
                  onClick={() => {
                    triggerHaptic('light');
                    setLangModalOpen(true);
                  }}
                  className="h-8 px-2.5 rounded-xl border border-white/40 bg-white/20 hover:bg-white/30 text-white flex items-center gap-1.5 backdrop-blur-md shadow-xs transition-all active:scale-95 cursor-pointer text-xs font-black"
                  title="Change Language"
                >
                  <Globe2 className="h-3.5 w-3.5 text-white" />
                  <span className="text-[11px] font-black">{currentLang.shortLabel}</span>
                </button>

                {/* Notification Bell */}
                <button
                  onClick={() => {
                    triggerHaptic('light');
                    navigate('/user/notifications');
                  }}
                  className="relative h-8 w-8 rounded-xl border border-white/30 bg-white/15 hover:bg-white/25 text-white flex items-center justify-center backdrop-blur-md shadow-2xs transition-colors"
                  aria-label="Notifications"
                >
                  <Bell className="h-4 w-4 text-white" />
                  {unreadNotifsCount > 0 && (
                    <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-indigo-900"></span>
                  )}
                </button>

                {/* Theme Toggle */}
                <ThemeToggle 
                  className="h-8 w-8 rounded-xl border border-white/35 bg-white/20 hover:bg-white/30 text-white shadow-sm flex items-center justify-center backdrop-blur-md transition-all active:scale-95" 
                  iconClassName="h-4.5 w-4.5 text-amber-300 drop-shadow-sm"
                />
              </div>
            </div>

            {/* Collapsible Middle (Goal) & Bottom (Search) Rows */}
            <div className={`flex flex-col gap-2 transition-all duration-300 ease-in-out overflow-hidden ${
              isScrolled 
                ? 'max-h-0 opacity-0 -translate-y-2 pointer-events-none' 
                : 'max-h-36 opacity-100 translate-y-0 mt-0.5'
            }`}>
              {/* Middle Row: 1-Click Target Goal Switcher */}
              <button
                onClick={() => {
                  triggerHaptic('medium');
                  openGoalModal();
                }}
                className="w-full flex items-center justify-between px-3.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/20 border border-white/25 text-white backdrop-blur-md shadow-xs active:scale-98 transition-all cursor-pointer"
              >
                <div className="flex items-center gap-2 truncate">
                  <div className="p-1 rounded-lg bg-white/20 text-white border border-white/30 shrink-0">
                    <Target className="h-3 w-3" />
                  </div>
                  <span className="text-[10px] uppercase font-black tracking-wider text-indigo-100 shrink-0">{t('goal', language)}:</span>
                  <span className="truncate text-xs font-black text-white">{targetGoal.examName}</span>
                </div>
                <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-white/25 hover:bg-white/35 text-white border border-white/30 shrink-0 transition-colors">
                  {t('change', language)} ▾
                </span>
              </button>

              {/* Bottom Row: Sleek Mobile Quick Search Pill */}
              <button
                onClick={() => {
                  triggerHaptic('light');
                  setSearchModalOpen(true);
                }}
                className="w-full flex items-center justify-between px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/20 border border-white/25 text-white backdrop-blur-md shadow-xs active:scale-98 transition-all cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Search className="h-3.5 w-3.5 text-indigo-200 shrink-0" />
                  <span className="text-xs font-medium text-indigo-100 truncate">{t('search_placeholder', language)}</span>
                </div>
                <kbd className="text-[10px] font-black text-indigo-100 bg-white/20 px-2 py-0.5 rounded-md border border-white/30 shrink-0">
                  ⌘K
                </kbd>
              </button>
            </div>
          </div>
        </header>

        {/* ── DESKTOP TOP COMMAND BAR (>= 1024px) ── */}
        <header className="hidden lg:flex items-center justify-between h-16 px-8 bg-[#f8fafc]/90 dark:bg-[#0b0f19]/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80 sticky top-0 z-20 relative overflow-hidden">
          {location.pathname === '/user/home' && (
            <HomeHeaderAbstractBackground className="opacity-70" />
          )}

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
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 text-xs font-black text-indigo-700 dark:text-indigo-300 transition-all cursor-pointer shadow-xs active:scale-95"
              title="Change Platform Language"
            >
              <Globe2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <span>{currentLang.nativeName} ({currentLang.shortLabel})</span>
            </button>

            <ThemeToggle />
          </div>
        </header>

        {/* ── ROUTE OUTLET CONTENT (FULL WIDTH FLUID EXPANSIVE) ── */}
        <main className="flex-1 p-3 sm:p-5 lg:p-8 pb-24 lg:pb-8 w-full max-w-[1800px] mx-auto">
          <Outlet />
        </main>

        {/* ─────────────────────────────────────────────────────────────
            MOBILE NATIVE APP BOTTOM NAVIGATION BAR (< 1024px)
            (Clean 5-Column Grid: Home, Tests, Notes, Live Arena, More)
        ───────────────────────────────────────────────────────────── */}
        <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border-t border-slate-200/90 dark:border-slate-800/90 shadow-mobile-bar pb-safe">
          <div className="grid grid-cols-5 h-16 max-w-lg mx-auto items-center px-1">
            {/* 1. Home, 2. Tests, 3. Notes, 4. Live Arena */}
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
                  className={cn(
                    "flex flex-col items-center justify-center touch-target py-1 px-1 rounded-2xl transition-all duration-150 relative h-full",
                    isActive
                      ? "text-brand-600 dark:text-brand-400 font-extrabold"
                      : "text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                  )}
                >
                  <div className={cn(
                    "p-1.5 rounded-xl transition-transform relative flex items-center justify-center",
                    isActive && "bg-brand-50 dark:bg-brand-950/80 text-brand-600 dark:text-brand-400 scale-110 shadow-xs"
                  )}>
                    {item.icon}
                    {item.isLive && (
                      <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-rose-500 animate-ping" />
                    )}
                  </div>
                  <span className={cn(
                    "text-[10px] font-bold mt-0.5 tracking-tight line-clamp-1 text-center truncate max-w-full px-0.5",
                    isActive ? "text-brand-600 dark:text-brand-400 font-extrabold" : ""
                  )}>
                    {item.label}
                  </span>
                  {isActive && (
                    <span className="absolute bottom-1 h-1 w-5 rounded-full bg-brand-600 dark:bg-brand-400"></span>
                  )}
                </NavLink>
              );
            })}

            {/* 5. More Action Trigger (Opens Mobile Action Drawer) */}
            <button
              id="mobile-nav-more"
              onClick={() => {
                triggerHaptic('medium');
                setMoreSheetOpen(true);
              }}
              className={cn(
                "flex flex-col items-center justify-center touch-target py-1 px-1 rounded-2xl transition-all duration-150 relative h-full cursor-pointer",
                moreSheetOpen
                  ? "text-brand-600 dark:text-brand-400 font-extrabold"
                  : "text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
              )}
            >
              <div className={cn(
                "p-1.5 rounded-xl transition-transform relative flex items-center justify-center",
                moreSheetOpen && "bg-brand-50 dark:bg-brand-950/80 text-brand-600 dark:text-brand-400 scale-110 shadow-xs"
              )}>
                <Menu className="h-5 w-5" />
              </div>
              <span className={cn(
                "text-[10px] font-bold mt-0.5 tracking-tight line-clamp-1 text-center truncate max-w-full px-0.5",
                moreSheetOpen ? "text-brand-600 dark:text-brand-400 font-extrabold" : ""
              )}>
                {language === 'hi' ? 'अधिक' : language === 'mr' ? 'अधिक' : language === 'gu' ? 'વધુ' : language === 'te' ? 'మరిన్ని' : language === 'bn' ? 'আরও' : 'More'}
              </span>
              {moreSheetOpen && (
                <span className="absolute bottom-1 h-1 w-5 rounded-full bg-brand-600 dark:bg-brand-400"></span>
              )}
            </button>
          </div>
        </nav>

        {/* ─────────────────────────────────────────────────────────────
            MORE BOTTOM SHEET DRAWER (Interactive Auxiliary Menu)
        ───────────────────────────────────────────────────────────── */}
        <BottomSheet
          isOpen={moreSheetOpen}
          onClose={() => setMoreSheetOpen(false)}
          title="Student Quick Menu"
        >
          <div className="space-y-4 pb-2">
            {/* Top Mobile Brand Banner */}
            <div className="flex items-center justify-between px-1 pb-1">
              <img 
                src="/mobileappexamlyn.webp" 
                alt="Examlyn Mobile" 
                className="h-9 w-auto object-contain" 
              />
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-brand-50 dark:bg-brand-950 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-800">
                PRO CBT App
              </span>
            </div>

            {/* Candidate Header Card */}
            {isAuthenticated ? (
              <div 
                onClick={() => handleOpenMoreItem('/user/profile')}
                className="p-4 rounded-2xl bg-gradient-to-r from-brand-600 to-indigo-600 text-white flex items-center justify-between cursor-pointer active:scale-98 transition-transform shadow-md"
              >
                <div className="flex items-center gap-3">
                  <UserAvatar avatarId={user.avatar} name={user.name} size="sm" />
                  <div>
                    <h4 className="text-sm font-black leading-tight">{user.name}</h4>
                    <p className="text-xs text-indigo-100/90 mt-0.5">Goal: {targetGoal.examId !== 'all' ? targetGoal.examName : 'All Competitive Exams'}</p>
                  </div>
                </div>

                <div className="flex items-center gap-1 text-xs font-bold text-white/90">
                  <span>Profile</span>
                  <ChevronRight className="h-4 w-4" />
                </div>
              </div>
            ) : (
              <div 
                onClick={() => {
                  setMoreSheetOpen(false);
                  openAuthModal();
                }}
                className="p-4 rounded-2xl bg-gradient-to-r from-brand-600 to-indigo-600 text-white flex items-center justify-between cursor-pointer active:scale-98 transition-transform shadow-md"
              >
                <div className="space-y-0.5">
                  <h4 className="text-sm font-black">Sign In to Examlyn</h4>
                  <p className="text-xs text-indigo-100">Unlock your ranks, streak tracking & mocks</p>
                </div>
                <div className="py-1.5 px-3 rounded-xl bg-white text-brand-600 font-extrabold text-xs">
                  Login
                </div>
              </div>
            )}

            {/* Feature Links List */}
            <div className="space-y-1.5">
              {moreSheetItems.map((item) => (
                <div
                  key={item.path}
                  onClick={() => handleOpenMoreItem(item.path)}
                  className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-850 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/60 dark:border-slate-800 flex items-center justify-between cursor-pointer active:scale-98 transition-all"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shrink-0">
                      {item.icon}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-xs font-black text-slate-900 dark:text-white leading-tight">
                          {item.label}
                        </p>
                        {item.badge && (
                          <span className={cn("text-[9px] font-extrabold px-1.5 py-0.5 rounded-full border", item.badgeColor)}>
                            {item.badge}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {item.subtitle}
                      </p>
                    </div>
                  </div>

                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </div>
              ))}
            </div>

            {/* Logout / Theme row */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <button
                onClick={() => {
                  triggerHaptic('light');
                  toggleDarkMode();
                }}
                className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                {isDarkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-indigo-500" />}
                <span>{isDarkMode ? 'Light Mode' : 'Dark Mode'}</span>
              </button>

              {isAuthenticated && (
                <button
                  onClick={() => {
                    setMoreSheetOpen(false);
                    handleLogout();
                  }}
                  className="flex items-center gap-1.5 text-xs font-bold text-rose-500 hover:text-rose-600"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Logout</span>
                </button>
              )}
            </div>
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

        {/* Global Floating AI Study Assistant & Doubt Copilot (Rasa Conversational AI) */}
        <ExamlynStudyAssistant />

      </div>
    </div>
  );
};
