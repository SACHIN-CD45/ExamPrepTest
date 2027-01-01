import React, { useState, useEffect, useRef, useMemo } from 'react';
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
  Landmark as BankIcon,
  Download,
  Check,
  AlertCircle,
  Play,
  Printer
} from 'lucide-react';

import { useStore } from '../../../store/useStore';
import { isGoalMatch, getExamEligibility } from '../../../lib/goalEngine';
import { formatTime, formatNumber, triggerHaptic, cn } from '../../../lib/utils';
import { studentApi, courseApi } from '../../../lib/api';
import { getEntityTheme } from '../../../lib/themeEngine';
import { 
  Card,
  HeroBannerSkeleton, 
  DailyHabitSkeleton, 
  SubjectGridSkeleton, 
  ExamGridSkeleton 
} from '../../../components/ui';
import { CategoryBrowserModal, MainCategoryType } from '../../../components/Categories/CategoryBrowserModal';
import { SeoHead } from '../../../components/seo/SeoHead';
import { t } from '../../../lib/i18n/translations';
import { SUBJECT_CHAPTER_BANK } from '../Exams/ExamSyllabusScreen';
import { 
  downloadSyllabusPDF, 
  downloadQuestionPaperOnlyPDF, 
  downloadQuestionPaperPDF, 
  downloadOMRSheetOnlyPDF, 
  downloadOMRKitPDF 
} from '../../../lib/pdfExport';

// Calm, consistent subject card accent system (single neutral card surface, subtle icon tint)
export const getSubjectCardTheme = (name: string = '') => {
  const lower = name.toLowerCase();
  const baseCard = 'bg-white dark:bg-slate-900';
  const baseBorder = 'border-slate-200 dark:border-slate-800 hover:border-brand-300 dark:hover:border-brand-700';
  const baseBadge = 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700';

  if (lower.includes('math') || lower.includes('quant') || lower.includes('aptitude') || lower.includes('arithmetic') || lower.includes('ganit') || lower.includes('गणित') || lower.includes('ankganit') || lower.includes('अंकगणित')) {
    return { cardBg: baseCard, border: baseBorder, iconBox: 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300', badge: baseBadge, actionText: 'text-brand-600 dark:text-brand-400', tag: 'Quantitative Aptitude' };
  }
  if (lower.includes('reason') || lower.includes('logic') || lower.includes('tark') || lower.includes('तर्क') || lower.includes('intelligence') || lower.includes('mental')) {
    return { cardBg: baseCard, border: baseBorder, iconBox: 'bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300', badge: baseBadge, actionText: 'text-brand-600 dark:text-brand-400', tag: 'Logical Reasoning' };
  }
  if (lower.includes('gk') || lower.includes('general knowledge') || lower.includes('samanya') || lower.includes('सामान्य') || lower.includes('current') || lower.includes('history') || lower.includes('polity') || lower.includes('geography') || lower.includes('gs') || lower.includes('studies')) {
    return { cardBg: baseCard, border: baseBorder, iconBox: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300', badge: baseBadge, actionText: 'text-brand-600 dark:text-brand-400', tag: 'General Awareness' };
  }
  if (lower.includes('hindi') || lower.includes('english') || lower.includes('language') || lower.includes('bhasha') || lower.includes('भाषा') || lower.includes('grammar') || lower.includes('vyakaran') || lower.includes('व्याकरण')) {
    return { cardBg: baseCard, border: baseBorder, iconBox: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300', badge: baseBadge, actionText: 'text-brand-600 dark:text-brand-400', tag: 'Language & Grammar' };
  }
  if (lower.includes('science') || lower.includes('vigyan') || lower.includes('विज्ञान') || lower.includes('physics') || lower.includes('chemistry') || lower.includes('biology')) {
    return { cardBg: baseCard, border: baseBorder, iconBox: 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300', badge: baseBadge, actionText: 'text-brand-600 dark:text-brand-400', tag: 'General Science' };
  }
  return { cardBg: baseCard, border: baseBorder, iconBox: 'bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300', badge: baseBadge, actionText: 'text-brand-600 dark:text-brand-400', tag: 'Core Subject' };
};

export const HomeScreen: React.FC = () => {
  const navigate = useNavigate();
  const { requireAuth, user, isAuthenticated, openAuthModal, targetGoal, openGoalModal, language, startTest } = useStore();
  const hasActivePass = user?.subscription?.status === 'active' || (user as any)?.isPro === true;
  const isCustomGoalActive = Boolean(targetGoal?.examId && targetGoal.examId !== 'all');
  const activeExamId = isCustomGoalActive ? targetGoal.examId : null;
  const [categoryBrowserOpen, setCategoryBrowserOpen] = useState(false);

  // ── ACTIVE GOAL WORKSPACE TABS & DRILL STATES ──
  const [activeGoalTab, setActiveGoalTab] = useState<'overview' | 'courses' | 'practice' | 'mocks' | 'notes' | 'syllabus' | 'pyq' | 'live' | 'performance'>('overview');
  const [homeCourseFilter, setHomeCourseFilter] = useState<'all' | 'free' | 'boards' | 'police' | 'ssc'>('all');
  const [selectedPracticeLevel, setSelectedPracticeLevel] = useState<'level1' | 'level2' | 'level3'>('level2');
  const [selectedMockFilter, setSelectedMockFilter] = useState<'all' | 'full' | 'sectional' | 'free'>('all');
  const [isGeneratingPractice, setIsGeneratingPractice] = useState(false);

  // Reset tab to overview whenever targetGoal changes
  useEffect(() => {
    setActiveGoalTab('overview');
  }, [targetGoal.examId]);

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

  // Live SuperAdmin-controlled active categories (zero hardcoded streams)
  const { data: activeCategoryTree = [], isError: isCategoryError, refetch: refetchCategories } = useQuery({
    queryKey: ['student-home-category-tree'],
    queryFn: () => studentApi.getCategoryTree(),
    staleTime: 1000 * 60 * 2,
    retry: 1,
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

  const { data: serverCourses = [] } = useQuery({
    queryKey: ['student-home-courses'],
    queryFn: () => courseApi.getCourses(),
    staleTime: 1000 * 60 * 3,
  });

  const { data: dailyQuiz } = useQuery({
    queryKey: ['student-home-daily-quiz'],
    queryFn: () => studentApi.getDailyQuiz(),
    staleTime: 1000 * 60 * 5,
  });

  const { data: mistakesData } = useQuery({
    queryKey: ['student-home-mistakes', user?.id],
    queryFn: () => studentApi.getMistakes({ userId: user?.id || '' }),
    enabled: Boolean(isAuthenticated && user?.id),
    staleTime: 1000 * 60 * 2,
  });

  // Fetch live subjects with topics & chapters from MongoDB (Zero hardcoded data)
  const { data: dynamicSubjectsWithTopics = [] } = useQuery({
    queryKey: ['student-subjects-with-topics', targetGoal.examId, targetGoal.examName],
    queryFn: () => studentApi.getSubjectsWithTopics(targetGoal.examId !== 'all' ? targetGoal.examId : undefined, targetGoal.examName),
    enabled: isCustomGoalActive,
    staleTime: 1000 * 60 * 5,
  });

  // Fetch teacher classroom papers for Teacher & Coaching mode
  const { data: teacherClassroomPapers = [] } = useQuery({
    queryKey: ['teacher-classroom-papers'],
    queryFn: () => studentApi.getTeacherClassroomPapers(),
    staleTime: 1000 * 60 * 5,
  });

  // Teacher custom branding state
  const [coachingInstituteName, setCoachingInstituteName] = useState<string>(() => {
    return localStorage.getItem('coaching_institute_name') || '';
  });

  const handleUpdateCoachingName = (name: string) => {
    setCoachingInstituteName(name);
    localStorage.setItem('coaching_institute_name', name);
  };

  // State to manage expanded subject accordion dropdowns
  const [expandedSubjects, setExpandedSubjects] = useState<Record<string, boolean>>({});
  const toggleSubject = (subId: string) => {
    triggerHaptic('light');
    setExpandedSubjects(prev => ({ ...prev, [subId]: !prev[subId] }));
  };

  const isTeacherCoachingMode = targetGoal.examId === 'teacher_coaching_hub' || targetGoal.categoryName === 'Teacher & Coaching' || (targetGoal as any).category === 'Teacher & Coaching';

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
          bgGradient: 'from-[#092B29] via-[#0F4C46] to-[#081F1E]'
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

  // ── UNIVERSAL PREPARATION CONTEXT HANDSHAKE ──
  const { data: activeExamContext } = useQuery({
    queryKey: ['student-active-context', activeExamId, targetGoal.examName],
    queryFn: () => studentApi.getExamContext(activeExamId!, targetGoal.examName),
    enabled: Boolean(activeExamId),
    staleTime: 1000 * 60 * 5,
  });

  // Resilient Module Toggle Resolver (handles both boolean and { enabled: boolean } from Mongo)
  const isModEnabled = (mod: any, fallback = true): boolean => {
    if (mod === undefined || mod === null) return fallback;
    if (typeof mod === 'boolean') return mod;
    if (typeof mod === 'object' && typeof mod.enabled === 'boolean') return mod.enabled;
    return fallback;
  };

  const rawMods = activeExamContext?.enabledModules;
  const enabledModules = {
    practice: isModEnabled(rawMods?.practice, true),
    topicPractice: isModEnabled(rawMods?.topicPractice, true),
    chapterTests: isModEnabled(rawMods?.chapterTests, false),
    subjectTests: isModEnabled(rawMods?.subjectTests, true),
    mockTests: isModEnabled(rawMods?.mockTests, true),
    testSeries: isModEnabled(rawMods?.testSeries, true),
    notes: isModEnabled(rawMods?.notes, true),
    syllabus: isModEnabled(rawMods?.syllabus, true),
    pyq: isModEnabled(rawMods?.pyq, true),
    liveTests: isModEnabled(rawMods?.liveTests, false),
    analytics: isModEnabled(rawMods?.analytics, true)
  };

  const activeTargetGoal = isCustomGoalActive 
    ? (activeExamContext?.name || targetGoal.examName) 
    : 'All Exams & Courses';

  // Smart AI Recommended Mock Tests for the active goal
  const matchedRecommendedTests = serverTests.filter((t: any) => {
    if (!t) return false;
    return isGoalMatch(targetGoal, t);
  });

  // Goal Mocks (Excluding purely live tests)
  const goalMockTests = isCustomGoalActive
    ? matchedRecommendedTests.filter((t: any) => t.type !== 'live' && !t.isLive)
    : serverTests.filter((t: any) => t.type !== 'live' && !t.isLive);

  // Goal PYQs (Previous Year Question papers)
  const goalPyqTests = matchedRecommendedTests.filter((t: any) => 
    t.isPyq || t.type === 'pyq' || 
    t.title?.toLowerCase().includes('pyq') || 
    t.title?.toLowerCase().includes('previous year') || 
    t.title?.toLowerCase().includes('2024') || 
    t.title?.toLowerCase().includes('2023') ||
    t.title?.toLowerCase().includes('2022')
  );

  // Goal Live Tests
  const goalLiveTests = serverTests.filter((t: any) => 
    (t.type === 'live' || t.status === 'live' || t.isLive) && 
    (!isCustomGoalActive || isGoalMatch(targetGoal, t))
  );

  // Goal Video Batches (filtered strictly when a goal is active)
  const goalCourses = useMemo(() => {
    if (!Array.isArray(serverCourses)) return [];
    if (!isCustomGoalActive) return serverCourses;
    return serverCourses.filter((c: any) =>
      isGoalMatch(targetGoal, {
        title: c.title,
        name: c.targetLabel,
        category: c.categoryId?.name || c.categoryName || '',
        description: c.subtitle || c.description || '',
        examId: c.examId?._id || c.examId,
      })
    );
  }, [serverCourses, isCustomGoalActive, targetGoal]);

  // Discovery Featured Batches filter (Boards 10th/11th/12th, Bihar Police, Free, SSC/Railway)
  const filteredDiscoveryCourses = useMemo(() => {
    const list = Array.isArray(serverCourses) ? serverCourses : [];
    if (homeCourseFilter === 'free') return list.filter((c: any) => c.isFree);
    if (homeCourseFilter === 'boards') {
      return list.filter((c: any) => /cbse|bseb|bihar board|up board|mp board|10th|11th|12th|class|board|matric|inter/i.test(`${c.title} ${c.targetLabel} ${c.categoryId?.name || ''}`));
    }
    if (homeCourseFilter === 'police') {
      return list.filter((c: any) => /police|daroga|constable|si|defence|army|bihar police|up police|mp police/i.test(`${c.title} ${c.targetLabel} ${c.categoryId?.name || ''}`));
    }
    if (homeCourseFilter === 'ssc') {
      return list.filter((c: any) => /ssc|cgl|chsl|mts|gd|railway|rrb|ntpc|group d/i.test(`${c.title} ${c.targetLabel} ${c.categoryId?.name || ''}`));
    }
    return list;
  }, [serverCourses, homeCourseFilter]);

  // Goal Notes
  const goalNotes = isCustomGoalActive
    ? serverNotes.filter((n: any) => n && isGoalMatch(targetGoal, n))
    : serverNotes;

  const recommendedMockTest = isCustomGoalActive
    ? (goalMockTests[0] || matchedRecommendedTests[0] || null)
    : (matchedRecommendedTests[0] || serverTests[0] || null);

  // Smart AI Recommended Study Note
  const matchedRecommendedNote = isCustomGoalActive
    ? (goalNotes[0] || null)
    : (serverNotes[0] || null);

  // Filter exams by category and active target goal (Discovery mode)
  const filteredExams = serverExams.filter((exam: any) => {
    if (isCustomGoalActive && !isGoalMatch(targetGoal, exam)) {
      return false;
    }
    if (selectedExamCategory === 'all') return true;
    return exam.type === selectedExamCategory;
  });

  const displayedExams = showAllExams ? filteredExams : filteredExams.slice(0, 6);
  
  // Prioritize MongoDB dynamic subjects with nested chapters & topics
  const effectiveSubjects = useMemo(() => {
    if (isCustomGoalActive) {
      if (dynamicSubjectsWithTopics && dynamicSubjectsWithTopics.length > 0) {
        return dynamicSubjectsWithTopics;
      }
      if (activeExamContext?.subjects && activeExamContext.subjects.length > 0) {
        return activeExamContext.subjects;
      }
      return []; // Strict domain isolation: never leak unrelated database subjects into other goals
    }
    // For 'all' goals, only display subjects that have active mock tests published
    if (serverSubjects && serverSubjects.length > 0 && serverTests && serverTests.length > 0) {
      const activeSubjectIds = new Set(
        serverTests.map((t: any) => String(t.subjectId?._id || t.subjectId || t.subjectName || ''))
      );
      const filtered = serverSubjects.filter((s: any) => 
        activeSubjectIds.has(String(s._id)) || activeSubjectIds.has(String(s.name))
      );
      if (filtered.length > 0) return filtered;
    }
    return [];
  }, [dynamicSubjectsWithTopics, isCustomGoalActive, activeExamContext, serverSubjects, serverTests]);
  const displayedSubjects = showAllSubjects ? effectiveSubjects : effectiveSubjects.slice(0, 4);

  // Filtered mock tests for the Mock Tests Tab
  const filteredGoalMocks = goalMockTests.filter((t: any) => {
    if (selectedMockFilter === 'all') return true;
    if (selectedMockFilter === 'free') return t.isFree === true || t.accessType === 'free';
    if (selectedMockFilter === 'sectional') return t.type === 'sectional' || t.type === 'subject';
    if (selectedMockFilter === 'full') return t.type === 'mock' || t.type === 'full';
    return true;
  });

  // Handler for Dynamic Practice Session Generator (Directly Launches CBT Drill Engine)
  const handleLaunchPracticeSession = async (subjectId?: string) => {
    triggerHaptic('heavy');
    requireAuth(async () => {
      try {
        setIsGeneratingPractice(true);
        const levelNum = selectedPracticeLevel === 'level1' ? 1 : (selectedPracticeLevel === 'level2' ? 2 : 3);
        const levelLabel = selectedPracticeLevel === 'level1' ? 'Foundation (Level 1)' : (selectedPracticeLevel === 'level2' ? 'Standard (Level 2)' : 'Exam Ready (Level 3)');
        const levelDesc = selectedPracticeLevel === 'level1' ? '70% Easy • 30% Medium' : (selectedPracticeLevel === 'level2' ? '30% Easy • 50% Medium • 20% Hard' : '50% Medium • 50% Hard');

        const res = await studentApi.generatePracticeSession({
          examId: activeExamContext?.id || (targetGoal.examId !== 'all' ? targetGoal.examId : undefined),
          subjectId: subjectId && subjectId !== 'all' ? subjectId : undefined,
          level: levelNum,
          questionCount: 15
        });

        if (res?.success && Array.isArray(res?.questions) && res.questions.length > 0) {
          const rawQuestions = res.questions;
          const normalizedQuestions = rawQuestions.map((q: any, idx: number) => {
            const rawOpts = Array.isArray(q.options) ? q.options : [];
            return {
              id: String(q._id || q.id || `drill_q_${idx}`),
              questionText: q.questionText || '',
              questionTextHi: q.questionTextHi || '',
              questionType: q.questionType || 'single_choice',
              options: rawOpts.map((opt: any, oIdx: number) => {
                if (typeof opt === 'string') {
                  return {
                    id: ['A','B','C','D','E','F'][oIdx] || String.fromCharCode(65 + oIdx),
                    text: opt,
                    textHi: opt
                  };
                }
                return {
                  id: opt?.id || ['A','B','C','D','E','F'][oIdx] || String.fromCharCode(65 + oIdx),
                  text: opt?.text || '',
                  textHi: opt?.textHi || opt?.text || ''
                };
              }),
              correctAnswer: q.correctAnswer,
              explanation: q.explanation || '',
              explanationHi: q.explanationHi || '',
              subjectName: q.subjectName || (subjectId ? effectiveSubjects.find((s: any) => (s.id || s._id) === subjectId)?.name : 'General Section'),
              difficulty: q.difficulty || (levelNum === 1 ? 'easy' : (levelNum === 2 ? 'medium' : 'hard')),
              positiveMarks: 1,
              negativeMarks: 0
            };
          });

          const drillTest = {
            id: `adaptive_drill_${Date.now()}`,
            title: `${activeExamContext?.name || targetGoal.examName} - ${levelLabel}`,
            description: `Adaptive Practice Drill: ${normalizedQuestions.length} Questions strictly aligned with ${levelDesc} distribution.`,
            durationMinutes: Math.max(10, Math.round(normalizedQuestions.length * 1.5)),
            totalQuestions: normalizedQuestions.length,
            totalMarks: normalizedQuestions.length * 1,
            positiveMarks: 1,
            negativeMarks: 0,
            type: 'topic_drill',
            mode: 'online_cbt',
            sections: [{
              id: 'sec_adaptive',
              name: `${levelLabel} Practice Set`,
              questionIds: normalizedQuestions.map((q: any) => q.id),
              positiveMarks: 1,
              negativeMarks: 0
            }]
          };

          startTest(drillTest as any, normalizedQuestions);
          navigate(`/user/tests/${drillTest.id}/engine`);
        } else {
          navigate(`/user/tests?exam=${activeExamContext?.id || targetGoal.examId}`);
        }
      } catch (e) {
        console.error('Error generating practice drill:', e);
        navigate(`/user/tests?exam=${activeExamContext?.id || targetGoal.examId}`);
      } finally {
        setIsGeneratingPractice(false);
      }
    });
  };

  // Handler for Official Syllabus Download PDF
  const handleDownloadSyllabus = () => {
    triggerHaptic('medium');
    const examName = activeExamContext?.name || targetGoal.examName;
    const org = activeExamContext?.conductingBody || targetGoal.conductingBody || 'Official Examination Authority';
    const chaptersData = effectiveSubjects.map((sub: any) => {
      const mongoChapters = sub.chapters || [];
      const cleanSubName = (sub.name || '').toLowerCase();
      const bankData = SUBJECT_CHAPTER_BANK[cleanSubName];
      
      const topicsList = mongoChapters.length > 0 
        ? mongoChapters.map((c: any) => ({
            name: c.name,
            weightage: '2-4 Qs',
            description: (c.topics || []).map((t: any) => t.name).join(', ') || 'Core examination concepts'
          }))
        : (bankData?.chapters || [
            { name: `${sub.name} Core Syllabus`, weightage: 'Comprehensive', description: 'Official subject curriculum topics' }
          ]);

      return {
        subjectName: sub.name,
        topics: topicsList
      };
    });

    downloadSyllabusPDF({
      examName,
      conductingBody: org,
      durationMinutes: activeExamContext?.duration || 60,
      totalMarks: activeExamContext?.totalMarks || 200,
      positiveMarks: activeExamContext?.positiveMarks !== undefined ? activeExamContext.positiveMarks : 1,
      negativeMarks: activeExamContext?.negativeMarks !== undefined ? activeExamContext.negativeMarks : 0,
      sections: effectiveSubjects.map((s: any) => ({
        name: s.name,
        questionsCount: 25,
        marks: 50
      })),
      chapters: chaptersData
    });
  };

  // ── DYNAMIC NAVIGATION TABS (Configuration Driven) ──
  const goalTabs = [
    { id: 'overview', label: 'Overview', hindiLabel: 'डैशबोर्ड', icon: <Sparkles className="w-3.5 h-3.5" />, count: null, enabled: true },
    { id: 'courses', label: 'Video Batches', hindiLabel: 'वीडियो बैच', icon: <PlayCircle className="w-3.5 h-3.5" />, count: goalCourses.length > 0 ? `${goalCourses.length}` : null, enabled: true },
    { id: 'practice', label: 'Practice', hindiLabel: 'प्रैक्टिस', icon: <Target className="w-3.5 h-3.5" />, count: effectiveSubjects.length > 0 ? `${effectiveSubjects.length}` : null, enabled: enabledModules.practice || enabledModules.subjectTests },
    { id: 'mocks', label: 'Mock Tests', hindiLabel: 'मॉक टेस्ट', icon: <FileText className="w-3.5 h-3.5" />, count: goalMockTests.length > 0 ? `${goalMockTests.length}` : null, enabled: enabledModules.mockTests },
    { id: 'notes', label: 'Notes & Formulas', hindiLabel: 'नोट्स & फॉर्मूला', icon: <BookOpen className="w-3.5 h-3.5" />, count: goalNotes.length > 0 ? `${goalNotes.length}` : null, enabled: enabledModules.notes },
    { id: 'syllabus', label: 'Syllabus', hindiLabel: 'सिलेबस', icon: <Layers className="w-3.5 h-3.5" />, count: 'Official', enabled: enabledModules.syllabus },
    { id: 'pyq', label: 'PYQ Papers', hindiLabel: 'प्रीवियस ईयर', icon: <RotateCcw className="w-3.5 h-3.5" />, count: goalPyqTests.length > 0 ? `${goalPyqTests.length}` : null, enabled: enabledModules.pyq },
    { id: 'live', label: 'Live Arena', hindiLabel: 'लाइव टेस्ट', icon: <Radio className="w-3.5 h-3.5 text-rose-500" />, count: goalLiveTests.length > 0 ? `${goalLiveTests.length}` : null, enabled: enabledModules.liveTests },
    { id: 'performance', label: 'Performance', hindiLabel: 'परफॉर्मेंस', icon: <BarChart3 className="w-3.5 h-3.5" />, count: 'Report', enabled: enabledModules.analytics },
  ].filter(tab => tab.enabled);

  // Dynamic SEO metadata based on targetGoal and activeExamContext
  const currentGoalName = activeExamContext?.name || (targetGoal.examId !== 'all' ? targetGoal.examName : 'National Competitive & Board Exams');
  const homeSeoTitle = isCustomGoalActive 
    ? `${currentGoalName} 2026 Mock Tests, Model Papers & OMR Portal | Examlyn` 
    : `Examlyn: Online CBT Mock Tests, Test Series & Printable OMR Platform`;
  const homeSeoDesc = isCustomGoalActive
    ? `Prepare for ${currentGoalName} with authentic online CBT mock tests, printable OMR practice papers, bilingual Hindi-English step-by-step solutions, and All-India Rank percentile on Examlyn.`
    : `Practice authentic Online CBT Mock Tests, Previous Year Papers (PYQ), Real-Time AIR Leaderboards, and 1-Click Printable OMR Question Papers with bilingual Hindi-English solutions for Government & Board Exams.`;
  const homeSeoKeywords = isCustomGoalActive
    ? `${currentGoalName}, ${currentGoalName} mock test 2026, ${currentGoalName} model paper, ${currentGoalName} online test, ${currentGoalName} syllabus, Bihar Board 10th matric, UP Police Constable, SSC CGL, Railway RRB, Examlyn`
    : `Examlyn, examlyn.in, online mock test, CBT test series 2026, Bihar Board 10th, BSEB Matric Model Paper, UP Police Constable, SSC CGL, Railway RRB NTPC, printable OMR sheet, bilingual mock test`;

  return (
    <div className="space-y-5 sm:space-y-6 animate-fade-in w-full max-w-[1700px] mx-auto pb-12">
      <SeoHead
        title={homeSeoTitle}
        description={homeSeoDesc}
        keywords={homeSeoKeywords}
        canonicalUrl="https://www.examlyn.in/user/home"
      />
      
      {/* ─────────────────────────────────────────────────────────────
          1. ENTERPRISE DUAL-COLUMN DESKTOP DASHBOARD (Main Feed + Right Widgets)
      ───────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        
        {/* ── LEFT & CENTER MAIN FEED (xl:col-span-8) ── */}
        <div className="xl:col-span-8 space-y-5 sm:space-y-6 min-w-0">
          
          {/* ─────────────────────────────────────────────────────────
              A. DISCOVERY MODE (ONLY WHEN NO SPECIFIC GOAL IS ACTIVE)
          ───────────────────────────────────────────────────────── */}
          {!isCustomGoalActive && (
            <div className="space-y-4 sm:space-y-5">
              {/* Cloud Offline Warning (never substitutes hardcoded fake categories) */}
              {isCategoryError && (
                <div className="flex items-center justify-between gap-3 py-2.5 border-y border-amber-300/70 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs">
                  <span className="font-medium">Unable to reach Examlyn server. Live categories will load once connected.</span>
                  <button
                    type="button"
                    onClick={() => refetchCategories()}
                    className="px-3 py-1 rounded-full bg-amber-600 text-white font-semibold shrink-0 cursor-pointer"
                  >
                    Retry
                  </button>
                </div>
              )}

              {/* Calm Android Material Greeting Row (Mobile) */}
              <div className="lg:hidden flex items-center justify-between pt-0.5">
                <h1 className="text-[20px] font-bold tracking-tight text-slate-900 dark:text-white leading-tight truncate pr-3">
                  {isAuthenticated
                    ? `Hi, ${user?.name?.split(' ')[0] || 'Student'}`
                    : (language === 'hi' ? 'आज क्या पढ़ें?' : 'Explore & Learn')}
                </h1>
              </div>

              {/* Dynamic SuperAdmin-Controlled Categories & Video Batches */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="text-[15px] font-bold tracking-tight text-slate-900 dark:text-white">
                    {language === 'hi' ? 'श्रेणियां और बैच' : 'Explore Categories'}
                  </h2>

                  <div className="flex items-center gap-2">
                    <div className="hidden md:flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => scrollStreams('left')}
                        aria-label="Scroll left"
                        className="p-1.5 rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:text-brand-700 transition-colors cursor-pointer"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => scrollStreams('right')}
                        aria-label="Scroll right"
                        className="p-1.5 rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:text-brand-700 transition-colors cursor-pointer"
                      >
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => openGoalModal()}
                      className="text-[12.5px] font-semibold text-brand-700 dark:text-brand-400 hover:underline flex items-center gap-0.5 cursor-pointer"
                    >
                      <span>{language === 'hi' ? 'सभी देखें' : 'See All'}</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Live Horizontally Slideable Track — 100% Controlled by SuperAdmin */}
                <div 
                  ref={streamsScrollRef}
                  className="flex items-stretch gap-2.5 overflow-x-auto pb-1 scrollbar-none snap-x snap-mandatory scroll-smooth -mx-0.5 px-0.5 touch-pan-x"
                >
                  <button
                    type="button"
                    onClick={() => { triggerHaptic('light'); navigate('/user/courses'); }}
                    className="snap-start shrink-0 w-[132px] sm:w-[150px] min-h-[118px] p-3.5 rounded-2xl bg-brand-700 hover:bg-brand-800 text-white transition-all flex flex-col items-start justify-between gap-2.5 cursor-pointer active:scale-[0.98]"
                  >
                    <div className="w-9 h-9 rounded-xl bg-white/15 text-white flex items-center justify-center">
                      <PlayCircle className="h-5 w-5" />
                    </div>
                    <div className="text-left">
                      <span className="text-[13px] font-semibold text-white block leading-snug">Video Batches</span>
                      <span className="text-[11px] text-brand-100 block mt-0.5">Free &amp; Pro</span>
                    </div>
                  </button>

                  {activeCategoryTree.map((cat: any) => {
                    const subCount = Array.isArray(cat.children) ? cat.children.length : 0;
                    const catLower = `${cat.type || ''} ${cat.name || ''}`.toLowerCase();
                    const icon = catLower.includes('school') || catLower.includes('board') || catLower.includes('class')
                      ? <School className="h-4.5 w-4.5 text-amber-700 dark:text-amber-400" />
                      : catLower.includes('police') || catLower.includes('defence')
                      ? <ShieldCheck className="h-4.5 w-4.5 text-rose-700 dark:text-rose-400" />
                      : catLower.includes('bank') || catLower.includes('ibps') || catLower.includes('sbi')
                      ? <BankIcon className="h-4.5 w-4.5 text-amber-700 dark:text-amber-400" />
                      : catLower.includes('college') || catLower.includes('jee') || catLower.includes('neet')
                      ? <GraduationCap className="h-4.5 w-4.5 text-emerald-700 dark:text-emerald-400" />
                      : <Building2 className="h-4.5 w-4.5 text-brand-700 dark:text-brand-400" />;
                    const tint = catLower.includes('police') || catLower.includes('defence')
                      ? 'bg-rose-50 dark:bg-rose-950/50'
                      : catLower.includes('school') || catLower.includes('board') || catLower.includes('bank')
                      ? 'bg-amber-50 dark:bg-amber-950/50'
                      : catLower.includes('college') || catLower.includes('jee') || catLower.includes('neet')
                      ? 'bg-emerald-50 dark:bg-emerald-950/50'
                      : 'bg-brand-50 dark:bg-brand-950/60';
                    return (
                      <button
                        key={cat._id}
                        type="button"
                        onClick={() => {
                          triggerHaptic('light');
                          navigate(`/user/explore/${cat.slug}`);
                        }}
                        className="snap-start shrink-0 w-[132px] sm:w-[150px] min-h-[118px] p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-brand-500 transition-all flex flex-col items-start justify-between gap-2.5 cursor-pointer active:scale-[0.98]"
                      >
                        <div className={cn('w-9 h-9 rounded-xl flex items-center justify-center', tint)}>
                          {icon}
                        </div>
                        <div className="text-left min-w-0 w-full">
                          <span className="text-[12.5px] font-semibold text-slate-900 dark:text-white block leading-snug line-clamp-2">
                            {cat.name}
                          </span>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5 truncate">
                            {subCount > 0 ? `${subCount} tracks` : 'Explore'}
                          </span>
                        </div>
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => { triggerHaptic('light'); openGoalModal(); }}
                    className="snap-start shrink-0 w-[124px] sm:w-[140px] p-3.5 rounded-2xl bg-slate-100/80 dark:bg-slate-800/70 border border-dashed border-slate-300 dark:border-slate-700 hover:border-brand-500 transition-all flex flex-col items-start justify-between gap-3 cursor-pointer active:scale-[0.98]"
                  >
                    <div className="w-9 h-9 rounded-xl bg-white dark:bg-slate-900 text-brand-700 dark:text-brand-400 flex items-center justify-center">
                      <Layers className="h-4.5 w-4.5" />
                    </div>
                    <div className="text-left">
                      <span className="text-[13px] font-semibold text-slate-800 dark:text-slate-200 block leading-snug">All Goals</span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">Choose yours</span>
                    </div>
                  </button>
                </div>
              </div>

              {/* Discovery Hero Carousel — Clean Light Academic Banner (No Heavy Navy Slab) */}
              {isBannersLoading && carouselItems.length === 0 ? (
                <HeroBannerSkeleton />
              ) : carouselItems.length > 0 ? (
                <div 
                  className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#F4F8FD] via-white to-[#EEF5FC] dark:from-slate-900 dark:via-slate-900 dark:to-brand-950/30 text-slate-900 dark:text-white p-5 sm:p-6 shadow-xs border border-brand-200/80 dark:border-slate-800 border-l-4 border-l-brand-700 select-none"
                  onMouseEnter={() => setIsPaused(true)}
                  onMouseLeave={() => setIsPaused(false)}
                >
                  {carouselItems[currentSlide] && (
                  <div className="relative z-10 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800 flex items-center gap-1.5">
                        <Radio className="h-3 w-3 text-amber-600 dark:text-amber-400" />
                        {carouselItems[currentSlide].badgeText || 'Live Arena'}
                      </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono font-semibold">
                          {currentSlide + 1} / {carouselItems.length}
                        </span>
                      </div>

                      <div className="space-y-1">
                        <h2 className="text-[16px] sm:text-xl font-bold text-slate-900 dark:text-white leading-snug line-clamp-2">
                          {carouselItems[currentSlide].title}
                        </h2>
                        <p className="text-[12.5px] sm:text-sm text-slate-600 dark:text-slate-300 line-clamp-1 max-w-[60ch]">
                          {carouselItems[currentSlide].subtitle}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <button
                          onClick={() => handleBannerAction(carouselItems[currentSlide])}
                          className="px-4 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white font-semibold text-xs shadow-xs flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer"
                        >
                          <span>{carouselItems[currentSlide].ctaText || 'Join Now'}</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>

                        <div className="flex sm:hidden items-center gap-1.5">
                          {carouselItems.map((_: any, idx: number) => (
                            <button
                              key={idx}
                              type="button"
                              aria-label={`Slide ${idx + 1}`}
                              onClick={() => setCurrentSlide(idx)}
                              className={cn(
                                'h-1.5 rounded-full transition-all cursor-pointer',
                                idx === currentSlide ? 'w-5 bg-brand-700' : 'w-1.5 bg-slate-300 dark:bg-slate-600'
                              )}
                            />
                          ))}
                        </div>

                        <div className="hidden sm:flex items-center gap-1.5">
                          <button
                            onClick={handlePrevSlide}
                            className="h-8 w-8 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-brand-400 text-slate-700 dark:text-slate-200 transition-colors flex items-center justify-center cursor-pointer"
                            aria-label="Previous Slide"
                          >
                            <ChevronLeft className="h-4 w-4" />
                          </button>
                          <button
                            onClick={handleNextSlide}
                            className="h-8 w-8 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-brand-400 text-slate-700 dark:text-slate-200 transition-colors flex items-center justify-center cursor-pointer"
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

              {/* Live Video Batches & Free Courses Strip (CBSE 10/11/12, Bihar Police, Free & Group Batches) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-[15px] font-bold tracking-tight text-slate-900 dark:text-white">
                      {language === 'hi' ? 'वीडियो बैच और फ्री कोर्सेस' : 'Video Batches & Free Courses'}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      CBSE / Board Classes, Police, SSC &amp; Railway structured batches
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/user/courses')}
                    className="text-[12.5px] font-semibold text-brand-700 dark:text-brand-400 hover:underline flex items-center gap-0.5 shrink-0 cursor-pointer"
                  >
                    <span>All Batches ({serverCourses.length})</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Quick Batch Filters */}
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  {[
                    { id: 'all', label: 'All Batches' },
                    { id: 'free', label: 'Free Courses' },
                    { id: 'boards', label: 'Class 10–12 / CBSE' },
                    { id: 'police', label: 'Bihar / UP Police' },
                    { id: 'ssc', label: 'SSC & Railway' },
                  ].map((chip) => (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={() => setHomeCourseFilter(chip.id as typeof homeCourseFilter)}
                      className={cn(
                        'px-3 py-1.5 rounded-full text-xs font-semibold shrink-0 border transition-colors cursor-pointer',
                        homeCourseFilter === chip.id
                          ? 'bg-brand-700 text-white border-brand-700'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-brand-400'
                      )}
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>

                {filteredDiscoveryCourses.length === 0 ? (
                  <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
                    <div>
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                        {homeCourseFilter === 'all' ? 'New video batches are being added' : 'No batches published in this filter yet'}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Courses published from SuperAdmin appear instantly across web and Android app.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => { setHomeCourseFilter('all'); navigate('/user/courses'); }}
                      className="px-3.5 py-2 rounded-xl bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-800 text-xs font-semibold shrink-0 cursor-pointer"
                    >
                      Open Batches Hub
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {filteredDiscoveryCourses.slice(0, 3).map((course: any) => {
                      const cId = course._id || course.id;
                      return (
                        <article
                          key={cId}
                          onClick={() => { triggerHaptic('light'); navigate(`/user/courses/${cId}`); }}
                          className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden hover:border-brand-400 hover:shadow-sm transition-all cursor-pointer flex flex-col justify-between"
                        >
                          <div>
                            <div className="relative aspect-video bg-slate-100 dark:bg-slate-800 overflow-hidden">
                              {course.thumbnailUrl ? (
                                <img src={course.thumbnailUrl} alt={course.title} className="w-full h-full object-cover" loading="lazy" />
                              ) : (
                                <div className="w-full h-full bg-gradient-to-br from-[#EAF3FC] to-[#DCEBFA] dark:from-slate-800 dark:to-slate-900 flex flex-col items-center justify-center p-3 text-center">
                                  <PlayCircle className="w-9 h-9 text-brand-700 dark:text-brand-400 mb-1" />
                                  <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200 line-clamp-1">{course.targetLabel || 'Video Batch'}</span>
                                </div>
                              )}
                              <div className="absolute top-2 left-2 flex items-center gap-1">
                                <span className={cn(
                                  'px-2 py-0.5 rounded-md text-[10px] font-bold uppercase shadow-xs',
                                  course.isFree ? 'bg-emerald-700 text-white' : 'bg-amber-600 text-white'
                                )}>
                                  {course.isFree ? 'Free' : `₹${course.price}`}
                                </span>
                              </div>
                              {course.totalLectures > 0 && (
                                <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-slate-900/80 text-white text-[10px] font-semibold">
                                  {course.totalLectures} Videos
                                </span>
                              )}
                            </div>
                            <div className="p-3.5 space-y-1">
                              <span className="text-[10.5px] font-semibold text-brand-700 dark:text-brand-400 block truncate">
                                {course.targetLabel || course.examId?.name || course.categoryId?.name || 'Structured Batch'}
                              </span>
                              <h3 className="text-sm font-bold text-slate-900 dark:text-white line-clamp-1 group-hover:text-brand-700">
                                {course.title}
                              </h3>
                              <p className="text-[11px] text-slate-500 truncate">
                                {course.instructorName || 'Examlyn Faculty'} · {course.language || 'Bilingual'}
                              </p>
                            </div>
                          </div>
                          <div className="px-3.5 py-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-semibold">
                            <span className="text-slate-500 text-[11px]">{course.enrolledCount || 0} Joined</span>
                            <span className="text-brand-700 dark:text-brand-400 flex items-center gap-0.5">
                              {course.isEnrolled ? 'Continue' : 'Open Batch'} <ChevronRight className="w-3.5 h-3.5" />
                            </span>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Discovery Exam Series Grid */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="text-[15px] font-bold tracking-tight text-slate-900 dark:text-white">
                    Exam Series
                  </h2>
                  <button
                    onClick={() => navigate('/user/exams')}
                    className="text-[12.5px] font-semibold text-brand-700 dark:text-brand-400 hover:underline flex items-center gap-0.5 cursor-pointer"
                  >
                    <span>See All ({serverExams.length})</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {displayedExams.map((exam: any) => {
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
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10.5px] font-semibold text-brand-700 dark:text-brand-400 truncate">
                              {exam.conductingBody || 'Official'}
                            </span>
                            <span className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0">
                              {getExamEligibility(exam)}
                            </span>
                          </div>

                          <h3 className="text-[14.5px] font-semibold text-slate-900 dark:text-white leading-snug line-clamp-1">
                            {exam.name}
                          </h3>
                        </div>

                        <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                          <span className="text-[12px] font-medium text-slate-500 dark:text-slate-400">
                            {actualExamTests === 0 ? 'Upcoming' : actualExamTests === 1 ? '1 Mock' : `${actualExamTests} Mocks`}
                          </span>
                          <span className="text-brand-700 dark:text-brand-400 flex items-center gap-0.5 text-[12.5px] font-semibold">
                            Open <ChevronRight className="h-3.5 w-3.5" />
                          </span>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              </div>

              {/* Discovery Subjects Grid */}
              {serverSubjects.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                        Subject Wise Chapter Mastery
                      </h2>
                      <p className="text-xs text-slate-500">Strengthen core subjects with targeted topic tests</p>
                    </div>
                    <button
                      onClick={() => navigate('/user/tests')}
                      className="text-xs font-bold text-brand-600 dark:text-brand-400 hover:underline flex items-center gap-0.5 cursor-pointer"
                    >
                      <span>All Tests</span>
                      <ChevronRight className="h-3 w-3" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {displayedSubjects.length === 0 ? (
                      <div className="col-span-full py-6 text-center bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-1">
                        <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                          Practice Drills for {activeTargetGoal}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          Curriculum subjects and chapter modules are dynamically published via Super Admin.
                        </p>
                      </div>
                    ) : (
                      displayedSubjects.map((sub: any) => {
                        const targetSubId = sub._id || sub.id;
                        const testCount = serverTests.filter((t: any) => t.subjectId === targetSubId || t.subjectId?._id === targetSubId).length;
                        return (
                          <div
                            key={targetSubId}
                            onClick={() => {
                              triggerHaptic('light');
                              setExpandedSubjects(prev => ({ ...prev, [targetSubId]: true }));
                              setActiveGoalTab('practice');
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
                              <span>{sub.chapters?.length ? `${sub.chapters.length} Chapters` : (testCount > 0 ? `${testCount} Tests` : 'Practice Sets')}</span>
                              <span className="text-brand-600 dark:text-brand-400 font-bold">Practice ➔</span>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

            </div>
          )}

          {/* ─────────────────────────────────────────────────────────
              B. UNIVERSAL DEDICATED GOAL DASHBOARD (WHEN GOAL IS ACTIVE)
          ───────────────────────────────────────────────────────── */}
          {isCustomGoalActive && (
            <div className="space-y-5">
              
              {/* 1. GOAL MISSION COMMAND HERO CARD — Vibrant Royal Blue-Indigo Borderless Card */}
              <div className="p-4 sm:p-6 rounded-3xl bg-gradient-to-br from-[#1565C0] via-[#1E4FBC] to-[#3730A3] text-white shadow-[0_14px_34px_-10px_rgba(30,79,188,0.48)] relative overflow-hidden space-y-4">
                <div className="pointer-events-none absolute -top-12 -right-12 w-44 h-44 rounded-full bg-white/10 blur-2xl" />
                <div className="pointer-events-none absolute -bottom-16 -left-10 w-40 h-40 rounded-full bg-sky-300/15 blur-2xl" />
                
                {/* Header Title + Action Controls */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative z-10">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/18 backdrop-blur-xs text-white text-[10px] font-bold uppercase tracking-wider whitespace-nowrap">
                        <Target className="w-3 h-3 text-amber-300" /> Active Goal
                      </span>
                      <span className="text-[10.5px] font-semibold text-blue-100 bg-white/12 px-2.5 py-0.5 rounded-full whitespace-nowrap">
                        {activeExamContext?.group?.name || activeExamContext?.category?.name || 'Exam Track'}
                      </span>
                    </div>

                    <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight leading-snug">
                      {activeExamContext?.name || targetGoal.examName}
                    </h1>

                    <p className="text-xs text-blue-100/95 font-medium flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span>{activeExamContext?.conductingBody || 'Official Board / Commission'}</span>
                      <span className="opacity-60">•</span>
                      <span>{targetGoal.state || 'All India'}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 pt-1 sm:pt-0">
                    <button
                      onClick={() => {
                        triggerHaptic('heavy');
                        if (recommendedMockTest) {
                          navigate(`/user/tests/${recommendedMockTest._id || recommendedMockTest.id}/instructions`);
                        } else {
                          navigate('/user/tests');
                        }
                      }}
                      className="px-4 py-2.5 rounded-2xl bg-white hover:bg-blue-50 text-[#1552B0] text-xs font-extrabold shadow-sm flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 whitespace-nowrap"
                    >
                      <PlayCircle className="w-4 h-4" /> Start Next Mock
                    </button>
                    <button
                      onClick={() => {
                        triggerHaptic('light');
                        openGoalModal();
                      }}
                      className="px-3.5 py-2.5 rounded-2xl bg-white/16 hover:bg-white/24 text-white text-xs font-bold backdrop-blur-xs transition-all cursor-pointer active:scale-95 flex items-center gap-1.5 whitespace-nowrap"
                      title="Switch active target exam"
                    >
                      <Target className="w-3.5 h-3.5 text-amber-300" />
                      <span>Switch Goal</span>
                    </button>
                  </div>
                </div>

                {/* Blueprint Specs & Pattern Pill Strip */}
                {(() => {
                  const latestTest = goalMockTests[0] || recommendedMockTest;
                  const realDuration = latestTest?.durationMinutes || latestTest?.duration || activeExamContext?.duration || 60;
                  const realQuestions = latestTest?.totalQuestions || latestTest?.questionSnapshots?.length || activeExamContext?.totalQuestions || 50;
                  const realPosMarks = latestTest?.positiveMarks !== undefined ? latestTest.positiveMarks : (activeExamContext?.positiveMarks !== undefined ? activeExamContext.positiveMarks : 1);
                  const realNegMarks = latestTest?.negativeMarks !== undefined ? latestTest.negativeMarks : (activeExamContext?.negativeMarks !== undefined ? activeExamContext.negativeMarks : 0);
                  const realTotalMarks = latestTest?.totalMarks || (realQuestions * realPosMarks) || activeExamContext?.totalMarks || 50;

                  return (
                    <div className="flex flex-wrap items-center gap-1.5 relative z-10 text-[11px] font-semibold text-white">
                      <span className="px-2.5 py-1 rounded-xl bg-white/14 backdrop-blur-xs flex items-center gap-1.5 whitespace-nowrap">
                        <Clock className="w-3.5 h-3.5 text-amber-300" />
                        <span>{realDuration} Mins</span>
                      </span>
                      <span className="px-2.5 py-1 rounded-xl bg-white/14 backdrop-blur-xs flex items-center gap-1.5 whitespace-nowrap">
                        <Target className="w-3.5 h-3.5 text-emerald-300" />
                        <span>{realTotalMarks} Marks</span>
                      </span>
                      <span className="px-2.5 py-1 rounded-xl bg-white/14 backdrop-blur-xs flex items-center gap-1.5 whitespace-nowrap">
                        <CheckCircle2 className="w-3.5 h-3.5 text-sky-200" />
                        <span>
                          +{realPosMarks}
                          {Number(realNegMarks) === 0
                            ? ' / No Negative'
                            : ` / -${realNegMarks}`}
                        </span>
                      </span>
                      <span className="px-2.5 py-1 rounded-xl bg-white/14 backdrop-blur-xs flex items-center gap-1.5 whitespace-nowrap">
                        <Brain className="w-3.5 h-3.5 text-indigo-200" />
                        <span>{realQuestions} Qs</span>
                      </span>
                    </div>
                  );
                })()}

                {/* Goal Metric Benchmark Cards (Soft Glass — Zero Borders) */}
                <div className="grid grid-cols-3 gap-2 sm:gap-3 text-center relative z-10">
                  <div className="p-2.5 rounded-2xl bg-white/14 backdrop-blur-xs">
                    <span className="text-[9.5px] text-blue-100 font-bold uppercase tracking-wider block">Progress</span>
                    <span className="text-sm sm:text-base font-extrabold text-white mt-0.5 block">
                      {user?.testsAttempted > 0 ? `${user.testsAttempted} Done` : '0 Taken'}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-2xl bg-emerald-400/20 backdrop-blur-xs">
                    <span className="text-[9.5px] text-emerald-100 font-bold uppercase tracking-wider block">Accuracy</span>
                    <span className="text-sm sm:text-base font-extrabold text-white mt-0.5 block">
                      {user?.testsAttempted > 0 ? `${Math.round(user?.accuracy || 0)}%` : 'Start'}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-2xl bg-amber-400/22 backdrop-blur-xs">
                    <span className="text-[9.5px] text-amber-100 font-bold uppercase tracking-wider block">Mock Series</span>
                    <span className="text-sm sm:text-base font-extrabold text-white mt-0.5 block">{goalMockTests.length} Tests</span>
                  </div>
                </div>
              </div>

              {/* 2. 7-PILLAR DYNAMIC SEGMENTED WORKSPACE BAR (UNIVERSAL CONFIGURATION-DRIVEN) */}
              <div className="sticky top-16 z-20 bg-slate-50/95 dark:bg-slate-950/95 backdrop-blur-md py-1 -mx-2 px-2 border-b border-slate-200/80 dark:border-slate-800/80">
                <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-1">
                  {goalTabs.map(tab => {
                    const isActive = activeGoalTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          triggerHaptic('light');
                          setActiveGoalTab(tab.id as any);
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer shrink-0 ${
                          isActive
                            ? 'bg-brand-600 text-white shadow-md shadow-brand-600/30 scale-102 font-bold'
                            : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-800 hover:border-brand-500/50 hover:bg-brand-50/50 dark:hover:bg-slate-800'
                        }`}
                      >
                        {tab.icon}
                        <span>{tab.label}</span>
                        {tab.count && (
                          <span className={`text-[10px] px-1.5 py-0.2 rounded-md font-mono ${
                            isActive 
                              ? 'bg-white/25 text-white' 
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                          }`}>
                            {tab.count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* ─────────────────────────────────────────────────────
                  TAB PANEL 1: OVERVIEW (ALL-IN-ONE GLANCE)
              ───────────────────────────────────────────────────── */}
              {activeGoalTab === 'overview' && (
                isTeacherCoachingMode ? (
                  <div className="space-y-6 animate-fade-in">
                    {/* ── 1. EDUCATOR COMMAND CENTER HEADER (Clean Light Theme) ── */}
                    <div className="relative overflow-hidden rounded-2xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white p-6 sm:p-7 border border-slate-200 dark:border-slate-800 border-t-4 border-t-brand-700 shadow-xs space-y-5">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-brand-50 text-brand-700 border border-brand-200 dark:bg-brand-950/60 dark:text-brand-300 dark:border-brand-800 flex items-center gap-1.5">
                            <Building2 className="w-3.5 h-3.5" /> Coaching &amp; Educator Arena
                          </span>
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800">
                            ✓ Official Pattern
                          </span>
                        </div>
                        <span className="text-xs text-slate-500 dark:text-slate-400 font-mono font-semibold">
                          {teacherClassroomPapers.length} Classroom Papers
                        </span>
                      </div>

                      <div className="space-y-2 max-w-3xl">
                        <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
                          Coaching Institute &amp; Teacher Command Center
                        </h1>
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                          Download print-ready classroom question booklets for your students (clean layout without answers), master answer keys with step-by-step solutions, and 1-page fiducial OMR answer response sheets.
                        </p>
                      </div>

                      {/* Coaching Customizer Strip */}
                      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1">
                          <label className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                            Your Institute / Coaching Name (Printed on Question Papers &amp; OMR Sheets):
                          </label>
                          <input
                            type="text"
                            value={coachingInstituteName}
                            onChange={(e) => handleUpdateCoachingName(e.target.value)}
                            placeholder="e.g. Apex Coaching Institute, Target Academy..."
                            className="w-full sm:w-96 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-brand-500"
                          />
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 max-w-xs sm:text-right">
                          Auto-saved • Appears automatically on test booklets, solution keys, and OMR sheets.
                        </div>
                      </div>
                    </div>

                    {/* ── 2. INSTANT OMR RESPONSE SHEET STATION ── */}
                    <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            <FileText className="w-4 h-4 text-brand-600" />
                            Printable Official OMR Sheets (Standard Sizes)
                          </h3>
                          <p className="text-xs text-slate-500">
                            1-Page standard A4 OMR sheets with fiducial corner markers for physical offline exams
                          </p>
                        </div>
                        <button
                          onClick={() => navigate('/user/omr-portal')}
                          className="px-3 py-1.5 rounded-xl bg-brand-50 dark:bg-brand-950/50 hover:bg-brand-100 text-brand-700 dark:text-brand-400 text-xs font-bold transition-all border border-brand-200 dark:border-brand-800 cursor-pointer"
                        >
                          AI Camera Scanner ➔
                        </button>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {[
                          { count: 50, label: '50 Questions', sub: 'Single Sectional Test' },
                          { count: 100, label: '100 Questions', sub: 'Standard Full Mock' },
                          { count: 150, label: '150 Questions', sub: 'UP Police / PCS Scale' },
                          { count: 200, label: '200 Questions', sub: 'SSC CGL / Mega Mock' },
                        ].map((item) => (
                          <button
                            key={item.count}
                            onClick={() => {
                              triggerHaptic('medium');
                              downloadOMRSheetOnlyPDF(
                                `Standard ${item.count} Questions OMR Sheet`,
                                coachingInstituteName || 'Examlyn Classroom Assessment',
                                item.count,
                                { coachingName: coachingInstituteName, bookletSet: 'A', language: language === 'hi' ? 'hi' : (language === 'en' ? 'en' : 'bilingual') }
                              );
                            }}
                            className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 hover:border-brand-500 hover:shadow-md transition-all text-left group cursor-pointer"
                          >
                            <div className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-brand-600 transition-colors">
                              🖨️ {item.label} OMR
                            </div>
                            <div className="text-[10px] text-slate-500 mt-0.5">{item.sub}</div>
                            <div className="mt-2 text-[10px] font-bold text-brand-600 dark:text-brand-400">
                              Download PDF (1-Page) ➔
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* ── 3. CLASSROOM QUESTION PAPERS (WITH & WITHOUT ANSWERS) ── */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            <FileText className="w-4 h-4 text-emerald-500" />
                            Printable Classroom Question Papers & Solution Master Keys
                          </h3>
                          <p className="text-xs text-slate-500">
                            High-yield question sets populated from SuperAdmin question banks & commission patterns
                          </p>
                        </div>
                        <span className="text-xs font-bold text-slate-400">
                          {teacherClassroomPapers.length} Papers Available
                        </span>
                      </div>

                      {teacherClassroomPapers.length === 0 ? (
                        <div className="py-12 text-center space-y-3 bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800">
                          <BookOpen className="w-10 h-10 text-slate-300 dark:text-slate-700 mx-auto" />
                          <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300">
                            No Classroom Question Papers Published Yet
                          </h4>
                          <p className="text-xs text-slate-500 max-w-sm mx-auto">
                            SuperAdmin can upload test papers tagged as "Classroom / Teacher Question Paper" from the Universal Content Studio.
                          </p>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {teacherClassroomPapers.map((test: any) => {
                            const qCount = test.questionIds?.length || test.totalQuestions || 100;
                            const formattedQuestions = (test.questionIds || []).map((q: any, qIdx: number) => ({
                              id: q._id || String(qIdx + 1),
                              questionText: q.questionText,
                              questionTextHi: q.questionTextHi,
                              options: q.options || [],
                              correctAnswer: q.correctAnswer || null,
                              explanation: q.explanation,
                              explanationHi: q.explanationHi,
                              positiveMarks: q.marks !== undefined ? q.marks : (test.positiveMarks !== undefined ? test.positiveMarks : 1),
                              negativeMarks: test.negativeMarks !== undefined ? Number(test.negativeMarks) : 0
                            }));

                            return (
                              <div
                                key={test._id}
                                className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-4 hover:border-brand-300 dark:hover:border-slate-700 transition-all"
                              >
                                <div className="space-y-1">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300 border border-brand-200/60 dark:border-brand-800/40">
                                      {test.examId?.name || test.category || 'Classroom Test Paper'}
                                    </span>
                                    <span className="text-xs font-bold text-slate-500">
                                      ⏱ {test.duration || 60} Mins • {qCount} Questions
                                    </span>
                                  </div>

                                  <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white pt-1">
                                    {test.title}
                                  </h4>
                                  <p className="text-xs text-slate-500 line-clamp-2">
                                    {test.description || 'Complete bilingual question booklet with step-by-step explanation key.'}
                                  </p>
                                </div>

                                {/* 3 Print Action Buttons */}
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                                  <button
                                    onClick={() => {
                                      triggerHaptic('medium');
                                      downloadQuestionPaperOnlyPDF(
                                        test.title,
                                        test.examId?.name || 'Classroom Assessment',
                                        qCount,
                                        formattedQuestions,
                                        {
                                          coachingName: coachingInstituteName,
                                          bookletSet: 'A',
                                          language: language === 'hi' ? 'hi' : (language === 'en' ? 'en' : 'bilingual'),
                                          testId: test._id,
                                          positiveMarks: test.positiveMarks !== undefined ? Number(test.positiveMarks) : 1,
                                          negativeMarks: test.negativeMarks !== undefined ? Number(test.negativeMarks) : 0,
                                          totalMarks: test.totalMarks !== undefined ? Number(test.totalMarks) : undefined,
                                          duration: test.duration || 60
                                        }
                                      );
                                    }}
                                    className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                                    title="Print without answers for conducting exam"
                                  >
                                    <Download className="w-3.5 h-3.5 text-blue-600" />
                                    <span>Student Paper</span>
                                  </button>

                                  <button
                                    onClick={() => {
                                      triggerHaptic('medium');
                                      downloadQuestionPaperPDF(
                                        test.title,
                                        test.examId?.name || 'Classroom Assessment',
                                        formattedQuestions,
                                        coachingInstituteName,
                                        {
                                          coachingName: coachingInstituteName,
                                          bookletSet: 'A',
                                          language: language === 'hi' ? 'hi' : (language === 'en' ? 'en' : 'bilingual'),
                                          testId: test._id,
                                          positiveMarks: test.positiveMarks !== undefined ? Number(test.positiveMarks) : 1,
                                          negativeMarks: test.negativeMarks !== undefined ? Number(test.negativeMarks) : 0,
                                          totalMarks: test.totalMarks !== undefined ? Number(test.totalMarks) : undefined,
                                          duration: test.duration || 60
                                        }
                                      );
                                    }}
                                    className="p-2 rounded-xl bg-brand-50 hover:bg-brand-100 dark:bg-brand-950/50 dark:hover:bg-brand-900/50 text-brand-700 dark:text-brand-300 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                                    title="Print with answers and step solutions"
                                  >
                                    <Sparkles className="w-3.5 h-3.5 text-brand-700" />
                                    <span>Master Key</span>
                                  </button>

                                  <button
                                    onClick={() => {
                                      triggerHaptic('medium');
                                      downloadOMRSheetOnlyPDF(
                                        test.title,
                                        test.examId?.name || 'Classroom Assessment',
                                        qCount,
                                        {
                                          coachingName: coachingInstituteName,
                                          bookletSet: 'A',
                                          language: language === 'hi' ? 'hi' : (language === 'en' ? 'en' : 'bilingual'),
                                          testId: test._id,
                                          positiveMarks: test.positiveMarks !== undefined ? Number(test.positiveMarks) : 1,
                                          negativeMarks: test.negativeMarks !== undefined ? Number(test.negativeMarks) : 0,
                                          totalMarks: test.totalMarks !== undefined ? Number(test.totalMarks) : undefined
                                        }
                                      );
                                    }}
                                    className="p-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                                    title="Print matching OMR response sheet"
                                  >
                                    <Printer className="w-3.5 h-3.5 text-emerald-600" />
                                    <span>OMR Sheet</span>
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* ── 4. AI OMR SCANNER PROMO ── */}
                    <div className="p-6 rounded-2xl bg-gradient-to-r from-brand-600 to-brand-700 text-white flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl">
                      <div className="space-y-1 text-center sm:text-left">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/20">
                          📷 Offline Sheet Evaluation
                        </span>
                        <h3 className="text-base sm:text-lg font-bold">
                          Scan & Grade Physical OMR Sheets with Smartphone Camera
                        </h3>
                        <p className="text-xs text-brand-100 max-w-xl">
                          Our fiducial 4-corner AI vision engine grades physical 50Q/100Q/150Q/200Q bubble sheets in under 0.8 seconds and automatically ranks candidates on the national leaderboard.
                        </p>
                      </div>

                      <button
                        onClick={() => navigate('/user/omr-portal')}
                        className="py-3 px-6 rounded-2xl bg-white hover:bg-slate-100 text-slate-950 font-bold text-xs transition-all shadow-lg active:scale-95 shrink-0 flex items-center gap-2 cursor-pointer"
                      >
                        <span>Launch AI OMR Scanner</span>
                        <ArrowRight className="w-4 h-4 text-brand-600" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-5">

                  
                  {/* DAILY MISSION / STUDY HABIT CHECKLIST — Soft Warm Borderless Card */}
                  <div className="xl:hidden p-4 rounded-3xl bg-gradient-to-br from-[#FFF4E5] via-[#FFF9F2] to-[#FFEDD5] dark:from-amber-950/40 dark:via-slate-900 dark:to-slate-900 shadow-[0_6px_20px_-8px_rgba(217,119,6,0.22)] space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                          <Flame className="w-4 h-4 fill-white" />
                        </div>
                        <div className="min-w-0">
                          <span className="text-[13px] font-extrabold text-slate-900 dark:text-white block leading-tight">Daily Study Mission</span>
                          <span className="text-[10.5px] text-amber-900/70 dark:text-amber-200/70 block truncate">3 daily habits for {activeTargetGoal}</span>
                        </div>
                      </div>
                      <span className="text-[10.5px] font-extrabold px-2.5 py-1 rounded-full bg-white/90 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300 shadow-xs inline-flex items-center gap-1 whitespace-nowrap shrink-0">
                        <span>Streak: {user?.streakDays || 0}d</span>
                        <span>🔥</span>
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-center">
                      <button
                        onClick={handleStartDailyQuiz}
                        className="p-2.5 rounded-2xl bg-white/90 dark:bg-slate-800/90 hover:bg-white shadow-[0_2px_8px_rgba(15,23,42,0.06)] transition-all text-left flex flex-col justify-between cursor-pointer active:scale-95"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[9.5px] font-bold text-slate-700 dark:text-slate-300 truncate">1. Quiz</span>
                          <Zap className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        </div>
                        <span className="text-[10.5px] font-extrabold text-amber-700 dark:text-amber-400 mt-1 block whitespace-nowrap">10 Qs →</span>
                      </button>

                      <button
                        onClick={() => setActiveGoalTab('practice')}
                        className="p-2.5 rounded-2xl bg-white/90 dark:bg-slate-800/90 hover:bg-white shadow-[0_2px_8px_rgba(15,23,42,0.06)] transition-all text-left flex flex-col justify-between cursor-pointer active:scale-95"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[9.5px] font-bold text-slate-700 dark:text-slate-300 truncate">2. Practice</span>
                          <BookOpen className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                        </div>
                        <span className="text-[10.5px] font-extrabold text-blue-700 dark:text-blue-400 mt-1 block whitespace-nowrap">Chapters →</span>
                      </button>

                      <button
                        onClick={() => {
                          if (recommendedMockTest) {
                            navigate(`/user/tests/${recommendedMockTest._id || recommendedMockTest.id}/instructions`);
                          } else {
                            setActiveGoalTab('mocks');
                          }
                        }}
                        className="p-2.5 rounded-2xl bg-white/90 dark:bg-slate-800/90 hover:bg-white shadow-[0_2px_8px_rgba(15,23,42,0.06)] transition-all text-left flex flex-col justify-between cursor-pointer active:scale-95"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[9.5px] font-bold text-slate-700 dark:text-slate-300 truncate">3. Mock</span>
                          <Target className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        </div>
                        <span className="text-[10.5px] font-extrabold text-emerald-700 dark:text-emerald-400 mt-1 block whitespace-nowrap">Start →</span>
                      </button>
                    </div>
                  </div>

                  {/* MOBILE COLOR-CODED TINTED STAT CARDS (Borderless Educational Palette) */}
                  <div className="xl:hidden grid grid-cols-2 sm:grid-cols-4 gap-3">
                    
                    {/* Card 1: AI Readiness (Sky Blue) */}
                    <div 
                      onClick={() => navigate(user?.testsAttempted > 0 ? '/user/profile' : '/user/tests')}
                      className="p-3.5 rounded-3xl bg-gradient-to-br from-[#E6F1FF] to-[#CFE4FF] dark:from-blue-950/60 dark:to-slate-900 shadow-[0_6px_18px_-8px_rgba(37,99,235,0.28)] flex flex-col justify-between space-y-2 cursor-pointer transition-all active:scale-95"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[9.5px] font-extrabold uppercase tracking-wider text-blue-800 dark:text-blue-300">
                          AI Readiness
                        </span>
                        <div className="w-6 h-6 rounded-lg bg-white/80 dark:bg-blue-900/60 flex items-center justify-center">
                          <Target className="w-3.5 h-3.5 text-blue-700 dark:text-blue-300" />
                        </div>
                      </div>
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-xl font-extrabold text-blue-950 dark:text-white font-mono">
                          {user?.testsAttempted > 0 ? `${Math.round(user?.accuracy || 0)}%` : '--'}
                        </span>
                        <span className="text-[10px] font-bold text-blue-700/75 dark:text-blue-300/80">
                          {user?.testsAttempted > 0 ? 'Accuracy' : 'Ready'}
                        </span>
                      </div>
                      <span className="text-[10.5px] text-blue-800 dark:text-blue-300 font-bold flex items-center gap-0.5 whitespace-nowrap">
                        {user?.testsAttempted > 0 ? `${user.testsAttempted} Done →` : 'Take Test →'}
                      </span>
                    </div>

                    {/* Card 2: Mistake Vault (Soft Indigo) */}
                    <div 
                      onClick={() => {
                        if (isAuthenticated) navigate('/user/mistakes');
                        else openAuthModal();
                      }}
                      className="p-3.5 rounded-3xl bg-gradient-to-br from-[#ECEFFF] to-[#D9DFFF] dark:from-indigo-950/60 dark:to-slate-900 shadow-[0_6px_18px_-8px_rgba(79,70,229,0.28)] flex flex-col justify-between space-y-2 cursor-pointer transition-all active:scale-95"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[9.5px] font-extrabold uppercase tracking-wider text-indigo-800 dark:text-indigo-300">
                          Mistake Vault
                        </span>
                        <div className="w-6 h-6 rounded-lg bg-white/80 dark:bg-indigo-900/60 flex items-center justify-center">
                          <RotateCcw className="w-3.5 h-3.5 text-indigo-700 dark:text-indigo-300" />
                        </div>
                      </div>
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-xl font-extrabold text-indigo-950 dark:text-white font-mono">
                          {isAuthenticated ? (mistakesData?.mistakes?.length || 0) : '--'}
                        </span>
                        <span className="text-[10px] font-bold text-indigo-700/75 dark:text-indigo-300/80">Errors</span>
                      </div>
                      <span className="text-[10.5px] text-indigo-800 dark:text-indigo-300 font-bold flex items-center gap-0.5 whitespace-nowrap">
                        {!isAuthenticated ? 'Sign In →' : (mistakesData?.mistakes?.length || 0) > 0 ? 'Fix Mistakes →' : 'All Clear ✨'}
                      </span>
                    </div>

                    {/* Card 3: Daily Speed Drill (Soft Amber) */}
                    <div 
                      onClick={handleStartDailyQuiz}
                      className="p-3.5 rounded-3xl bg-gradient-to-br from-[#FFF5DB] to-[#FDE8B0] dark:from-amber-950/55 dark:to-slate-900 shadow-[0_6px_18px_-8px_rgba(217,119,6,0.26)] flex flex-col justify-between space-y-2 cursor-pointer transition-all active:scale-95"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[9.5px] font-extrabold uppercase tracking-wider text-amber-900 dark:text-amber-300 flex items-center gap-1 whitespace-nowrap">
                          <Flame className="w-3 h-3 text-amber-600 fill-amber-500" /> Speed Drill
                        </span>
                        <div className="w-6 h-6 rounded-lg bg-white/80 dark:bg-amber-900/60 flex items-center justify-center">
                          <Zap className="w-3.5 h-3.5 text-amber-600 dark:text-amber-300" />
                        </div>
                      </div>
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-xl font-extrabold text-amber-950 dark:text-white font-mono">10</span>
                        <span className="text-[10px] font-bold text-amber-800/75 dark:text-amber-300/80">MCQs</span>
                      </div>
                      <span className="text-[10.5px] text-amber-900 dark:text-amber-300 font-bold flex items-center gap-0.5 whitespace-nowrap">
                        Start Quiz →
                      </span>
                    </div>

                    {/* Card 4: Live AIR Leaderboard (Soft Mint Emerald) */}
                    <div 
                      onClick={() => navigate('/user/leaderboard')}
                      className="p-3.5 rounded-3xl bg-gradient-to-br from-[#E3FCEF] to-[#C6F6DE] dark:from-emerald-950/55 dark:to-slate-900 shadow-[0_6px_18px_-8px_rgba(5,150,105,0.26)] flex flex-col justify-between space-y-2 cursor-pointer transition-all active:scale-95"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[9.5px] font-extrabold uppercase tracking-wider text-emerald-900 dark:text-emerald-300 flex items-center gap-1 whitespace-nowrap">
                          <Trophy className="w-3 h-3 text-amber-600" /> Live AIR
                        </span>
                        <div className="w-6 h-6 rounded-lg bg-white/80 dark:bg-emerald-900/60 flex items-center justify-center">
                          <TrendingUp className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-300" />
                        </div>
                      </div>
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-xl font-extrabold text-emerald-950 dark:text-white font-mono">
                          {user?.bestRank && user.bestRank > 0 
                            ? `#${user.bestRank}` 
                            : (serverLeaderboard[0] ? `#1 AIR` : 'Podium')}
                        </span>
                        <span className="text-[10px] font-bold text-emerald-800/75 dark:text-emerald-300/80 truncate">
                          {user?.bestRank && user.bestRank > 0 
                            ? 'My Rank' 
                            : (serverLeaderboard[0]?.score != null ? `${serverLeaderboard[0].score} pts` : 'Top')}
                        </span>
                      </div>
                      <span className="text-[10.5px] text-emerald-900 dark:text-emerald-300 font-bold flex items-center gap-0.5 whitespace-nowrap">
                        {user?.bestRank && user.bestRank > 0 ? 'My Standing →' : 'Rank Board →'}
                      </span>
                    </div>

                  </div>

                  {/* Goal Subject Mastery Grid */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                          <BookOpen className="w-4 h-4 text-brand-500" />
                          Subject Wise Chapter Mastery
                        </h3>
                        <p className="text-xs text-slate-500">Official syllabus subjects tailored for {activeTargetGoal}</p>
                      </div>
                      <button
                        onClick={() => setActiveGoalTab('practice')}
                        className="text-xs font-bold text-brand-600 dark:text-brand-400 hover:underline flex items-center gap-0.5 cursor-pointer"
                      >
                        <span>All Subjects ({effectiveSubjects.length})</span>
                        <ChevronRight className="h-3 w-3" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                      {effectiveSubjects.length === 0 ? (
                        <div className="col-span-full py-8 text-center bg-slate-50/70 dark:bg-slate-900/70 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-1">
                          <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                            🚀 Coming Soon: Practice Drills for {activeTargetGoal}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            Subject-wise practice modules are being curated and will be published shortly via Super Admin.
                          </p>
                        </div>
                      ) : (
                        effectiveSubjects.slice(0, 4).map((sub: any) => {
                        const chaptersCount = sub.chaptersCount || 8;
                        const theme = getSubjectCardTheme(sub.name);
                        return (
                          <div
                            key={sub.id || sub._id}
                            onClick={() => {
                              triggerHaptic('light');
                              handleLaunchPracticeSession(sub.id || sub._id);
                            }}
                            className={cn(
"p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between space-y-2 group shadow-xs hover:shadow-md",
                              theme.cardBg,
                              theme.border
                            )}
                          >
                            <div className="space-y-1">
                              <div className="flex items-center justify-between">
                                <div className={cn("p-2 rounded-xl group-hover:scale-110 transition-transform", theme.iconBox)}>
                                  <BookOpen className="w-4 h-4" />
                                </div>
                                <span className={cn("text-[10px] font-bold px-2 py-0.5 rounded-full font-mono", theme.badge)}>
                                  {chaptersCount} Chapters
                                </span>
                              </div>
                              <h4 className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-brand-600 transition-colors line-clamp-1 pt-1">
                                {sub.name}
                              </h4>
                              <p className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-1">
                                High-yield questions & step solutions
                              </p>
                            </div>

                            <div className={cn("pt-2 border-t border-slate-200/60 dark:border-slate-800/80 flex items-center justify-between text-xs font-bold", theme.actionText)}>
                              <span>Practice Subject</span>
                              <ArrowRight className="h-3 w-3 group-hover:translate-x-1 transition-transform" />
                            </div>
                          </div>
                        );
                      }))}
                    </div>
                  </div>

                  {/* Top Recommended Full Mocks Section */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                          <FileText className="w-4 h-4 text-emerald-500" />
                          Recommended CBT Mock Tests
                        </h3>
                        <p className="text-xs text-slate-500">100% Official pattern full tests with national rank percentile</p>
                      </div>
                      <button
                        onClick={() => setActiveGoalTab('mocks')}
                        className="text-xs font-bold text-brand-600 dark:text-brand-400 hover:underline flex items-center gap-0.5 cursor-pointer"
                      >
                        <span>View All ({goalMockTests.length})</span>
                        <ChevronRight className="h-3 w-3" />
                      </button>
                    </div>

                    {goalMockTests.length === 0 ? (
                      <div className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-center space-y-2">
                        <div className="w-10 h-10 rounded-xl bg-brand-500/10 text-brand-600 dark:text-brand-400 flex items-center justify-center mx-auto">
                          <FileText className="w-5 h-5" />
                        </div>
                        <h4 className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">
                          Official Mock Tests for {activeTargetGoal} are being updated
                        </h4>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                          Newly published tests and topic drills will appear here instantly.
                        </p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {goalMockTests.slice(0, 3).map((test: any) => {
                          const isFree = test.isFree === true || test.accessType === 'free';
                          return (
                            <Card
                              key={test._id || test.id}
                              hoverEffect
                              className="p-3.5 sm:p-4 rounded-2xl flex flex-col justify-between space-y-3 border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 cursor-pointer"
                              onClick={() => {
                                triggerHaptic('light');
                                requireAuth(() => {
                                  navigate(`/user/tests/${test._id || test.id}/instructions`);
                                });
                              }}
                            >
                              <div className="space-y-1.5">
                                <div className="flex items-center justify-between">
                                  <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                                    isFree ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-brand-500/15 text-brand-600 dark:text-brand-400'
                                  }`}>
                                    {isFree ? 'FREE MOCK' : 'PRO CBT'}
                                  </span>
                                  <span className="text-[10px] text-slate-400 font-mono">
                                    {test.duration || 60} Mins
                                  </span>
                                </div>

                                <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white line-clamp-1">
                                  {test.title}
                                </h4>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                                  {test.description || 'Full syllabus simulation with bilingual step-by-step solutions.'}
                                </p>
                              </div>

                              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-bold">
                                <span className="text-slate-400 text-[11px]">
                                  {test.totalQuestions || 100} Qs • {test.totalMarks || 200} Marks
                                </span>
                                <span className="text-brand-600 dark:text-brand-400 flex items-center gap-0.5">
                                  Attempt Mock ➔
                                </span>
                              </div>
                            </Card>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* High Yield Revision Capsules (Notes) */}
                  {goalNotes.length > 0 && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                            <BookOpen className="w-4 h-4 text-brand-600" />
                            Goal Revision Formula Capsules
                          </h3>
                          <p className="text-xs text-slate-500">Fast memory aids, tricky theorems & GS capsules</p>
                        </div>
                        <button
                          onClick={() => setActiveGoalTab('notes')}
                          className="text-xs font-bold text-brand-600 dark:text-brand-400 hover:underline flex items-center gap-0.5 cursor-pointer"
                        >
                          <span>All Notes ({goalNotes.length})</span>
                          <ChevronRight className="h-3 w-3" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {goalNotes.slice(0, 2).map((note: any) => (
                          <div
                            key={note._id || note.id}
                            onClick={() => {
                              triggerHaptic('light');
                              navigate(`/user/notes/${note._id || note.id}`);
                            }}
                            className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-brand-600/50 hover:shadow-xs transition-all cursor-pointer flex items-center justify-between gap-3 group"
                          >
                            <div className="space-y-1 min-w-0">
                              <span className="text-[9px] font-bold uppercase text-brand-700 dark:text-brand-400 bg-brand-600/10 px-2 py-0.5 rounded">
                                {note.subject || 'Revision Note'}
                              </span>
                              <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate group-hover:text-brand-700 transition-colors">
                                {note.title}
                              </h4>
                              <p className="text-[10px] text-slate-400 line-clamp-1">
                                {note.readTimeMinutes || 5} min read • High-yield formulas
                              </p>
                            </div>
                            <button className="px-3 py-1.5 rounded-xl bg-brand-600/10 text-brand-700 dark:text-brand-400 text-xs font-bold shrink-0 group-hover:bg-brand-700 group-hover:text-white transition-colors">
                              Read ➔
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Official Syllabus Snapshot */}
                  <div className="p-4 rounded-2xl bg-slate-100/70 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
                        <Layers className="w-4 h-4 text-brand-500" />
                        <span>Official Syllabus Checklist Available</span>
                      </div>
                      <p className="text-[11px] text-slate-500">
                        Complete topic-by-topic blueprint with expected chapter question weightage.
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => setActiveGoalTab('syllabus')}
                        className="px-3.5 py-1.5 rounded-xl bg-brand-600 text-white text-xs font-bold hover:bg-brand-500 transition-colors cursor-pointer"
                      >
                        View Checklist
                      </button>
                      <button
                        onClick={handleDownloadSyllabus}
                        className="p-1.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                        title="Download Syllabus PDF"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              )
            )}




              {/* ─────────────────────────────────────────────────────
                  TAB PANEL: VIDEO BATCHES (Goal-Scoped)
              ───────────────────────────────────────────────────── */}
              {activeGoalTab === 'courses' && (
                <div className="space-y-4 animate-fade-in">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <PlayCircle className="w-4 h-4 text-brand-700 dark:text-brand-400" />
                        Video Lectures &amp; Batches for {activeTargetGoal}
                      </h3>
                      <p className="text-xs text-slate-500">Chapter-wise classes, PDF notes &amp; linked practice tests</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate('/user/courses')}
                      className="text-xs font-bold text-brand-700 dark:text-brand-400 hover:underline flex items-center gap-0.5 cursor-pointer"
                    >
                      <span>All Batches</span>
                      <ChevronRight className="w-3 h-3" />
                    </button>
                  </div>

                  {goalCourses.length === 0 ? (
                    <div className="py-12 text-center bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl p-8 max-w-md mx-auto space-y-3">
                      <PlayCircle className="h-10 w-10 text-brand-700/70 mx-auto" />
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">No video batches tagged for {activeTargetGoal} yet</h4>
                      <p className="text-xs text-slate-500">Browse all published Free &amp; Pro batches across classes and exams.</p>
                      <button
                        type="button"
                        onClick={() => navigate('/user/courses')}
                        className="px-4 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-semibold cursor-pointer"
                      >
                        Browse All Video Batches
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {goalCourses.map((course: any) => {
                        const cId = course._id || course.id;
                        return (
                          <Card
                            key={cId}
                            hoverEffect
                            className="overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between cursor-pointer"
                            onClick={() => { triggerHaptic('light'); navigate(`/user/courses/${cId}`); }}
                          >
                            <div>
                              <div className="relative aspect-video bg-slate-100 dark:bg-slate-800 overflow-hidden">
                                {course.thumbnailUrl ? (
                                  <img src={course.thumbnailUrl} alt={course.title} className="w-full h-full object-cover" loading="lazy" />
                                ) : (
                                  <div className="w-full h-full bg-[#EAF3FC] dark:bg-slate-800 flex flex-col items-center justify-center p-3 text-center">
                                    <PlayCircle className="w-9 h-9 text-brand-700 dark:text-brand-400" />
                                  </div>
                                )}
                                <span className={cn(
                                  'absolute top-2 left-2 px-2 py-0.5 rounded text-[10px] font-bold uppercase',
                                  course.isFree ? 'bg-emerald-700 text-white' : 'bg-amber-600 text-white'
                                )}>
                                  {course.isFree ? 'Free' : `₹${course.price}`}
                                </span>
                              </div>
                              <div className="p-3.5 space-y-1">
                                <h4 className="text-sm font-bold text-slate-900 dark:text-white line-clamp-1">{course.title}</h4>
                                <p className="text-[11px] text-slate-500 truncate">{course.instructorName || 'Examlyn Faculty'} · {course.totalLectures || 0} Lectures</p>
                              </div>
                            </div>
                            <div className="px-3.5 py-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-semibold text-brand-700 dark:text-brand-400">
                              <span>{course.isEnrolled ? 'Continue Watching' : 'View Batch'}</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </div>
                          </Card>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* ─────────────────────────────────────────────────────
                  TAB PANEL 2: PRACTICE (प्रैक्टिस)
              ───────────────────────────────────────────────────── */}
              {activeGoalTab === 'practice' && (
                <div className="space-y-5 animate-fade-in">
                  
                  {/* Dynamic Difficulty Level Controller — Clean High-Contrast White Card */}
                  <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 border-l-4 border-l-brand-700 shadow-xs space-y-4">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <div className="p-1.5 rounded-xl bg-brand-50 text-brand-700 border border-brand-200 dark:bg-brand-950/60 dark:text-brand-300 dark:border-brand-800 shrink-0">
                            <Target className="w-4 h-4" />
                          </div>
                          <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight">
                            Adaptive Practice Generator
                          </h3>
                          <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-brand-50 text-brand-700 border border-brand-200 dark:bg-brand-950/60 dark:text-brand-300 dark:border-brand-800 uppercase tracking-wider whitespace-nowrap">
                            Instant Drill
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
                          Select difficulty level to launch an instant 15-question CBT drill with step-by-step solutions.
                        </p>
                      </div>

                      {/* Level Selector Pills */}
                      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 w-full lg:w-auto shrink-0">
                        <button
                          type="button"
                          onClick={() => setSelectedPracticeLevel('level1')}
                          className={`px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer text-center whitespace-nowrap ${
                            selectedPracticeLevel === 'level1'
                              ? 'bg-emerald-700 text-white shadow-xs'
                              : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
                          }`}
                        >
                          <span className="block">Level 1</span>
                          <span className="block text-[10px] font-medium opacity-85">Foundation</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedPracticeLevel('level2')}
                          className={`px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer text-center whitespace-nowrap ${
                            selectedPracticeLevel === 'level2'
                              ? 'bg-brand-700 text-white shadow-xs'
                              : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
                          }`}
                        >
                          <span className="block">Level 2</span>
                          <span className="block text-[10px] font-medium opacity-85">Standard</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedPracticeLevel('level3')}
                          className={`px-3 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer text-center whitespace-nowrap ${
                            selectedPracticeLevel === 'level3'
                              ? 'bg-amber-600 text-white shadow-xs'
                              : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700'
                          }`}
                        >
                          <span className="block">Level 3</span>
                          <span className="block text-[10px] font-medium opacity-85">Exam Ready</span>
                        </button>
                      </div>
                    </div>

                    {/* Ratio Breakdown & Launch Bar */}
                    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-col md:flex-row md:items-center justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2 text-xs font-bold">
                          {selectedPracticeLevel === 'level1' && (
                            <span className="text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full bg-emerald-600" />
                              Level 1: Foundation (बुनियादी तैयारी) • 70% Easy + 30% Medium
                            </span>
                          )}
                          {selectedPracticeLevel === 'level2' && (
                            <span className="text-brand-700 dark:text-brand-300 flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full bg-brand-700" />
                              Level 2: Standard (मुख्य परीक्षा स्तर) • 30% Easy + 50% Medium + 20% Hard
                            </span>
                          )}
                          {selectedPracticeLevel === 'level3' && (
                            <span className="text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                              <span className="w-2 h-2 rounded-full bg-amber-600" />
                              Level 3: Exam Ready (टॉपर रैंक बूस्टर) • 50% Medium + 50% Hard
                            </span>
                          )}
                        </div>

                        {/* Visual Ratio Progress Bar */}
                        <div className="w-full sm:w-80 h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden flex">
                          {selectedPracticeLevel === 'level1' && (
                            <>
                              <div style={{ width: '70%' }} className="bg-emerald-600 h-full" title="Easy 70%" />
                              <div style={{ width: '30%' }} className="bg-amber-500 h-full" title="Medium 30%" />
                            </>
                          )}
                          {selectedPracticeLevel === 'level2' && (
                            <>
                              <div style={{ width: '30%' }} className="bg-emerald-600 h-full" title="Easy 30%" />
                              <div style={{ width: '50%' }} className="bg-amber-500 h-full" title="Medium 50%" />
                              <div style={{ width: '20%' }} className="bg-rose-500 h-full" title="Hard 20%" />
                            </>
                          )}
                          {selectedPracticeLevel === 'level3' && (
                            <>
                              <div style={{ width: '50%' }} className="bg-amber-500 h-full" title="Medium 50%" />
                              <div style={{ width: '50%' }} className="bg-rose-500 h-full" title="Hard 50%" />
                            </>
                          )}
                        </div>

                        <span className="text-[11px] text-slate-600 dark:text-slate-400 flex items-center gap-2 font-medium">
                          <span>15 Mins</span>
                          <span>•</span>
                          <span>15 Objective Qs</span>
                          <span>•</span>
                          <span>Instant Score &amp; Solutions</span>
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleLaunchPracticeSession()}
                        disabled={isGeneratingPractice}
                        className="px-5 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white font-bold text-xs shadow-xs flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50 active:scale-95 shrink-0"
                      >
                        {isGeneratingPractice ? (
                          <>
                            <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            <span>Calibrating {selectedPracticeLevel.toUpperCase()} Drill...</span>
                          </>
                        ) : (
                          <>
                            <Zap className="w-4 h-4 text-amber-300" />
                            <span>Start Full Practice Drill ➔</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Subject & Topics Interactive Dynamic Accordion */}
                  <div className="space-y-3">
                    {effectiveSubjects.length === 0 ? (
                      <div className="py-12 px-6 text-center bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-800 rounded-2xl max-w-lg mx-auto space-y-3 shadow-xs">
                        <div className="h-12 w-12 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
                          <Clock className="h-6 w-6" />
                        </div>
                        <div>
                          <h4 className="text-base font-extrabold text-slate-900 dark:text-white">
                            🚀 Coming Soon: Syllabus & Practice Modules for {activeTargetGoal}
                          </h4>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                            Official syllabus chapters and topic-wise breakdown are being curated and will be published shortly via Super Admin.
                          </p>
                        </div>
                      </div>
                    ) : (
                      effectiveSubjects.map((sub: any) => {
                      const subId = sub.id || sub._id;
                      const isExpanded = !!expandedSubjects[subId];
                      const theme = getSubjectCardTheme(sub.name);
                      
                      // Real MongoDB chapters & dynamic topics
                      const mongoChapters = sub.chapters || [];
                      const directTopics = sub.directTopics || [];
                      const totalTopicsCount = mongoChapters.reduce((acc: number, c: any) => acc + (c.topics?.length || 0), 0) + directTopics.length;

                      return (
                        <div
                          key={subId}
                          className={cn(
"rounded-2xl border transition-all overflow-hidden shadow-xs",
                            theme.cardBg,
                            theme.border
                          )}
                        >
                          {/* Subject Accordion Header */}
                          <div
                            onClick={() => toggleSubject(subId)}
                            className="p-4 flex items-center justify-between cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 transition-colors select-none"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className={cn("p-2 rounded-xl shrink-0", theme.iconBox)}>
                                <BookOpen className="w-5 h-5" />
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                                    {sub.name}
                                  </h4>
                                  <span className={cn("text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded font-mono", theme.badge)}>
                                    {mongoChapters.length > 0 ? `${mongoChapters.length} Chapters • ` : ''}{totalTopicsCount > 0 ? `${totalTopicsCount} Topics` : 'Ready to Practice'}
                                  </span>
                                </div>
                                <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                  {sub.description || 'Topic-wise MCQ drills, formula cards & previous exam questions.'}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleLaunchPracticeSession(subId);
                                }}
                                className={cn("hidden sm:inline-flex items-center gap-1 text-xs font-bold px-3 py-1.5 rounded-xl border bg-white/80 dark:bg-slate-900/80 hover:bg-white dark:hover:bg-slate-900 transition-all", theme.actionText)}
                              >
                                <Zap className="w-3.5 h-3.5" />
                                <span>Quick Drill</span>
                              </button>

                              <div className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500">
                                {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                              </div>
                            </div>
                          </div>

                          {/* Expanded Chapters & Topics Dropdown */}
                          {isExpanded && (
                            <div className="p-4 pt-2 border-t border-slate-200/60 dark:border-slate-800/80 space-y-3 bg-white/40 dark:bg-slate-900/40 animate-fade-in">
                              <div className="flex items-center justify-between text-xs font-bold text-slate-500 pb-1 border-b border-slate-200/40 dark:border-slate-800/40">
                                <span>CURRICULUM TOPICS & CHAPTERS</span>
                                <span>Click topic to launch practice</span>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {/* 1. Render Real MongoDB Chapters */}
                                {mongoChapters.map((ch: any, chIdx: number) => {
                                  const topicsList = ch.topics || [];
                                  return (
                                    <div
                                      key={ch._id || chIdx}
                                      className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xs space-y-2"
                                    >
                                      <div className="flex items-center justify-between">
                                        <h5 className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 truncate">
                                          <span className="text-brand-700 dark:text-brand-400 font-mono">
                                            {chIdx + 1}.
                                          </span>
                                          {ch.name}
                                        </h5>
                                        <button
                                          onClick={() => navigate(`/user/tests?subject=${subId}&chapter=${ch._id || encodeURIComponent(ch.name)}`)}
                                          className="text-[10px] font-bold text-brand-600 dark:text-brand-400 hover:underline shrink-0 cursor-pointer"
                                        >
                                          Chapter Test ➔
                                        </button>
                                      </div>

                                      {/* Sub-Topics Pills */}
                                      <div className="flex flex-wrap gap-1.5 pt-1">
                                        {topicsList.length > 0 ? (
                                          topicsList.map((tp: any, tpIdx: number) => {
                                            const topicTitle = typeof tp === 'string' ? tp : (tp.name || 'Topic');
                                            return (
                                              <button
                                                key={tp._id || tpIdx}
                                                onClick={() => navigate(`/user/tests?subject=${subId}&topic=${encodeURIComponent(topicTitle)}`)}
                                                className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-50 dark:bg-slate-800 hover:bg-brand-50 hover:text-brand-600 dark:hover:bg-brand-950/60 dark:hover:text-brand-300 text-slate-700 dark:text-slate-300 border border-slate-200/70 dark:border-slate-700 transition-all flex items-center gap-1 cursor-pointer"
                                              >
                                                <span>{topicTitle}</span>
                                                <Play className="w-2.5 h-2.5 opacity-60 fill-current" />
                                              </button>
                                            );
                                          })
                                        ) : (
                                          <span className="text-[11px] text-slate-400 italic">
                                            Topic drills & practice available
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })}

                                {/* 2. Render Real Direct Topics (from custom admin tags/questions) */}
                                {directTopics.length > 0 && (
                                  <div className="col-span-full p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-2xs space-y-2">
                                    <div className="flex items-center justify-between">
                                      <h5 className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 truncate">
                                        <Sparkles className="w-3.5 h-3.5 text-brand-500" />
                                        <span>Topic Drills & Concepts</span>
                                      </h5>
                                      <span className="text-[10px] font-mono text-slate-400 font-bold">
                                        {directTopics.length} Topics
                                      </span>
                                    </div>
                                    <div className="flex flex-wrap gap-1.5 pt-1">
                                      {directTopics.map((tp: any, tpIdx: number) => {
                                        const topicTitle = typeof tp === 'string' ? tp : (tp.name || 'Topic');
                                        return (
                                          <button
                                            key={tp._id || tpIdx}
                                            onClick={() => navigate(`/user/tests?subject=${subId}&topic=${encodeURIComponent(topicTitle)}`)}
                                            className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-50 dark:bg-slate-800 hover:bg-brand-50 hover:text-brand-600 dark:hover:bg-brand-950/60 dark:hover:text-brand-300 text-slate-700 dark:text-slate-300 border border-slate-200/70 dark:border-slate-700 transition-all flex items-center gap-1.5 cursor-pointer"
                                          >
                                            <span>{topicTitle}</span>
                                            <Play className="w-2.5 h-2.5 opacity-60 fill-current" />
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>
                                )}

                                {/* 3. Clean Empty State with Direct Practice Actions */}
                                {mongoChapters.length === 0 && directTopics.length === 0 && (
                                  <div className="col-span-full p-4 rounded-xl bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
                                    <div className="space-y-0.5">
                                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                        Active Subject Curriculum: {sub.name}
                                      </p>
                                      <p className="text-[11px] text-slate-400">
                                        Subject-wise mock tests and instant CBT practice drills are active.
                                      </p>
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0">
                                      <button
                                        onClick={() => handleLaunchPracticeSession(subId)}
                                        className="px-3 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1 cursor-pointer"
                                      >
                                        <Zap className="w-3.5 h-3.5" />
                                        <span>Start Practice Drill</span>
                                      </button>
                                      <button
                                        onClick={() => navigate(`/user/tests?subject=${subId}`)}
                                        className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold transition-all border border-slate-200/60 dark:border-slate-700 flex items-center gap-1 cursor-pointer"
                                      >
                                        <span>All Tests</span>
                                      </button>
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    }))}
                  </div>


                </div>
              )}

              {/* ─────────────────────────────────────────────────────
                  TAB PANEL 3: MOCK TESTS (मॉक टेस्ट)
              ───────────────────────────────────────────────────── */}
              {activeGoalTab === 'mocks' && (
                <div className="space-y-4 animate-fade-in">
                  
                  {/* Filter Pills */}
                  <div className="flex items-center justify-between gap-2 overflow-x-auto pb-1 scrollbar-none">
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => setSelectedMockFilter('all')}
                        className={`px-3 py-1 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                          selectedMockFilter === 'all'
                            ? 'bg-brand-600 text-white'
                            : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800'
                        }`}
                      >
                        All Mocks ({goalMockTests.length})
                      </button>
                      <button
                        onClick={() => setSelectedMockFilter('full')}
                        className={`px-3 py-1 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                          selectedMockFilter === 'full'
                            ? 'bg-brand-600 text-white'
                            : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800'
                        }`}
                      >
                        Full Length
                      </button>
                      <button
                        onClick={() => setSelectedMockFilter('free')}
                        className={`px-3 py-1 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                          selectedMockFilter === 'free'
                            ? 'bg-emerald-600 text-white'
                            : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800'
                        }`}
                      >
                        Free Diagnostic
                      </button>
                    </div>

                    <button
                      onClick={() => navigate('/user/tests')}
                      className="text-xs font-bold text-brand-600 dark:text-brand-400 hover:underline flex items-center gap-0.5 shrink-0"
                    >
                      <span>Full Test Series Hub</span>
                      <ChevronRight className="w-3 h-3" />
                    </button>
                  </div>

                  {/* Mock Tests Grid */}
                  {filteredGoalMocks.length === 0 ? (
                    <div className="py-12 text-center bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl p-8 max-w-md mx-auto space-y-3 shadow-xs">
                      <div className="h-10 w-10 rounded-2xl bg-brand-500/10 text-brand-600 flex items-center justify-center mx-auto">
                        <Sparkles className="h-5 w-5 text-brand-500" />
                      </div>
                      <h4 className="text-base font-extrabold text-slate-900 dark:text-white">🚀 Coming Soon: CBT Mock Tests</h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto leading-relaxed">
                        {selectedMockFilter === 'all'
                          ? `Fresh CBT pattern mock papers for ${activeTargetGoal} are being curated and will be published shortly via Super Admin.`
                          : `No ${selectedMockFilter} mock tests found. Try selecting "All Mocks" to explore available papers.`}
                      </p>
                    </div>
                  ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {filteredGoalMocks.map((test: any) => {
                      const isFree = test.isFree === true || test.accessType === 'free';
                      return (
                        <Card
                          key={test._id || test.id}
                          hoverEffect
                          className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 flex flex-col justify-between space-y-3 cursor-pointer"
                          onClick={() => {
                            triggerHaptic('light');
                            requireAuth(() => {
                              navigate(`/user/tests/${test._id || test.id}/instructions`);
                            });
                          }}
                        >
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                              <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                                isFree ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-brand-500/15 text-brand-600 dark:text-brand-400'
                              }`}>
                                {isFree ? 'FREE MOCK' : 'PRO CBT'}
                              </span>
                              <span className="text-[10px] text-slate-400 font-mono">
                                {test.duration || 60}m • {test.totalQuestions || 100} Qs
                              </span>
                            </div>

                            <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white line-clamp-1">
                              {test.title}
                            </h4>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                              {test.description || 'Full CBT pattern simulation with national rank & accuracy report.'}
                            </p>
                          </div>

                          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-bold">
                            <span className="text-slate-400 text-[11px]">
                              {test.totalMarks || 200} Marks
                            </span>
                            <span className="text-brand-600 dark:text-brand-400 flex items-center gap-0.5">
                              Attempt Mock ➔
                            </span>
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                  )}

                </div>
              )}

              {/* ─────────────────────────────────────────────────────
                  TAB PANEL 4: NOTES (नोट्स)
              ───────────────────────────────────────────────────── */}
              {activeGoalTab === 'notes' && (
                <div className="space-y-4 animate-fade-in">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                        Study Notes & Formula Capsules
                      </h3>
                      <p className="text-xs text-slate-500">Concise study summaries for rapid exam revision</p>
                    </div>
                    <button
                      onClick={() => navigate('/user/notes')}
                      className="text-xs font-bold text-brand-600 dark:text-brand-400 hover:underline flex items-center gap-0.5 cursor-pointer"
                    >
                      <span>Notes Library</span>
                      <ChevronRight className="w-3 h-3" />
                    </button>
                  </div>

                  {goalNotes.length === 0 ? (
                    <div className="py-12 text-center bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl p-8 max-w-md mx-auto space-y-3">
                      <BookOpen className="h-10 w-10 text-slate-400 mx-auto" />
                      <h4 className="text-base font-extrabold text-slate-900 dark:text-white">No Notes Published Yet</h4>
                      <p className="text-xs text-slate-500">Revision notes and study capsules for this goal will be updated by faculty.</p>
                    </div>
                  ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {goalNotes.map((note: any) => (
                      <Card
                        key={note._id || note.id}
                        hoverEffect
                        className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 flex flex-col justify-between space-y-3 cursor-pointer"
                        onClick={() => {
                          triggerHaptic('light');
                          navigate(`/user/notes/${note._id || note.id}`);
                        }}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[9px] font-bold uppercase text-brand-700 dark:text-brand-400 bg-brand-600/10 px-2 py-0.5 rounded">
                              {note.subject || 'Formula Sheet'}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono">
                              {note.readTimeMinutes || 5} Min Read
                            </span>
                          </div>

                          <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                            {note.title}
                          </h4>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                            {note.description || 'Crucial formulas, memory tricks and high-yield exam points.'}
                          </p>
                        </div>

                        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-bold text-brand-700 dark:text-brand-400">
                          <span>Read Full Capsule</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </div>
                      </Card>
                    ))}
                  </div>
                  )}
                </div>
              )}

              {/* ─────────────────────────────────────────────────────
                  TAB PANEL 5: SYLLABUS CHECKLIST (सिलेबस)
              ───────────────────────────────────────────────────── */}
              {activeGoalTab === 'syllabus' && (
                <div className="space-y-4 animate-fade-in">
                  
                  {/* Header Strip with PDF download */}
                  <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <Layers className="w-4 h-4 text-brand-500" />
                        Official Syllabus Breakdown & Weightage
                      </h3>
                      <p className="text-xs text-slate-500">
                        {activeTargetGoal} • Standard examination topics & expected questions
                      </p>
                    </div>
                    <button
                      onClick={handleDownloadSyllabus}
                      className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer self-start sm:self-auto"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download PDF</span>
                    </button>
                  </div>

                  {/* Subject Syllabus Chapters Accordion / List */}
                  <div className="space-y-3">
                    {effectiveSubjects.map((sub: any) => {
                      const cleanSubName = (sub.name || '').toLowerCase();
                      const bankData = SUBJECT_CHAPTER_BANK[cleanSubName];
                      const mongoChapters = sub.chapters || [];
                      const directTopics = sub.directTopics || [];
                      const displayChapters = mongoChapters.length > 0 
                        ? mongoChapters 
                        : (directTopics.length > 0
                            ? [{ _id: 'direct_topics', name: `${sub.name} Topic Units`, topics: directTopics, weightage: `${directTopics.length} Topics` }]
                            : (bankData?.chapters || []));
                      const theme = getSubjectCardTheme(sub.name);

                      return (
                        <div 
                          key={sub.id || sub._id}
                          className={cn(
"p-4 rounded-2xl border space-y-3 shadow-xs",
                            theme.cardBg,
                            theme.border
                          )}
                        >
                          <div className="flex items-center justify-between border-b border-slate-200/60 dark:border-slate-800/80 pb-2">
                            <div className="flex items-center gap-2">
                              <div className={cn("p-1.5 rounded-lg", theme.iconBox)}>
                                <BookOpen className="w-4 h-4" />
                              </div>
                              <div>
                                <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                                  {sub.name}
                                </h4>
                                <span className="text-[10px] text-slate-500 dark:text-slate-400">
                                  {displayChapters.length} Chapters • {theme.tag}
                                </span>
                              </div>
                            </div>
                            <button
                              onClick={() => handleLaunchPracticeSession(sub.id || sub._id)}
                              className={cn("text-xs font-bold hover:underline cursor-pointer", theme.actionText)}
                            >
                              Practice Subject ➔
                            </button>
                          </div>

                          {/* Chapter & Topics List */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {displayChapters.length === 0 ? (
                              <div className="col-span-full p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-dashed border-slate-200 dark:border-slate-800 text-center text-xs text-slate-400">
                                Curriculum syllabus blueprint for {sub.name} will be updated soon.
                              </div>
                            ) : (
                              displayChapters.map((ch: any, idx: number) => {
                                const topics = ch.topics || [];
                                const topicsStr = topics.length > 0
                                  ? topics.map((t: any) => typeof t === 'string' ? t : t.name).join(' • ')
                                  : ch.description || 'Core examination concepts and derivation shortcuts';
                                
                                return (
                                  <div
                                    key={ch._id || idx}
                                    className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-800 flex items-start justify-between gap-2"
                                  >
                                    <div className="space-y-0.5 min-w-0">
                                      <div className="flex items-center gap-1.5">
                                        <Check className="w-3 h-3 text-emerald-500 shrink-0" />
                                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate block">
                                          {ch.name}
                                        </span>
                                      </div>
                                      <p className="text-[10px] text-slate-400 line-clamp-2 pl-4.5">
                                        {topicsStr}
                                      </p>
                                    </div>
                                    <span className="text-[9px] font-mono font-bold text-brand-600 dark:text-brand-400 bg-brand-500/10 px-1.5 py-0.5 rounded shrink-0">
                                      {ch.weightage || `${topics.length || 2} Qs`}
                                    </span>
                                  </div>
                                );
                              })
                            )}
                          </div>
                        </div>
                      );
                    })}

                  </div>

                </div>
              )}

              {/* ─────────────────────────────────────────────────────
                  TAB PANEL 6: PREVIOUS YEAR PAPERS (PYQ)
              ───────────────────────────────────────────────────── */}
              {activeGoalTab === 'pyq' && (
                <div className="space-y-4 animate-fade-in">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <RotateCcw className="w-4 h-4 text-rose-500" />
                        Previous Year Question Papers (PYQ)
                      </h3>
                      <p className="text-xs text-slate-500">Real past shift exams with authentic time limits & marking</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {goalPyqTests.map((test: any) => {
                      const year = test.year || 'Official';
                      return (
                        <Card
                          key={test._id || test.id}
                          hoverEffect
                          className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 flex flex-col justify-between space-y-3 cursor-pointer"
                          onClick={() => {
                            triggerHaptic('light');
                            requireAuth(() => {
                              navigate(`/user/tests/${test._id || test.id}/instructions`);
                            });
                          }}
                        >
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                              <span className="text-[9px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded">
                                {year} OFFICIAL PYQ
                              </span>
                              <span className="text-[10px] text-slate-400 font-mono">
                                {test.shift || 'Official'}
                              </span>
                            </div>

                            <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white line-clamp-1">
                              {test.title}
                            </h4>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                              Authentic previous year question paper with official answer key & detailed step solutions.
                            </p>
                          </div>

                          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-bold">
                            <span className="text-slate-400 text-[11px]">
                              {test.duration || 60}m • {test.totalQuestions || 100} Qs
                            </span>
                            <span className="text-rose-600 dark:text-rose-400 flex items-center gap-0.5">
                              Attempt Paper ➔
                            </span>
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ─────────────────────────────────────────────────────
                  TAB PANEL 7: LIVE TESTS (लाइव टेस्ट)
              ───────────────────────────────────────────────────── */}
              {activeGoalTab === 'live' && (
                <div className="space-y-4 animate-fade-in">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <Radio className="w-4 h-4 text-rose-500 animate-pulse" />
                        National Live Mock Arena
                      </h3>
                      <p className="text-xs text-slate-500">Live timed contests with All India Ranks & real-time percentile</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(goalLiveTests.length > 0 ? goalLiveTests : liveTests).map((test: any) => (
                      <Card
                        key={test._id || test.id}
                        hoverEffect
                        className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 flex flex-col justify-between space-y-3 cursor-pointer"
                        onClick={() => {
                          triggerHaptic('heavy');
                          requireAuth(() => {
                            navigate(`/user/tests/${test._id || test.id}/instructions`);
                          });
                        }}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[9px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping" />
                              LIVE CONTEST
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono">
                              {test.attemptsCount || 0} Attempts
                            </span>
                          </div>

                          <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                            {test.title}
                          </h4>
                          <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                            {test.description || 'All-India simulation live test with real-time accuracy and score benchmark.'}
                          </p>
                        </div>

                        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-bold text-rose-600 dark:text-rose-400">
                          <span>Enter Live Arena</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {/* ─────────────────────────────────────────────────────
                  TAB PANEL 8: PERFORMANCE & MISTAKES (परफॉर्मेंस)
              ───────────────────────────────────────────────────── */}
              {activeGoalTab === 'performance' && (
                <div className="space-y-4 animate-fade-in">
                  
                  {/* AI Readiness Deep Dive */}
                  <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                          <BarChart3 className="w-4 h-4 text-brand-500" />
                          AI Exam Readiness Benchmark
                        </h3>
                        <p className="text-xs text-slate-500">Accuracy, speed & cutoff target tracking for {activeTargetGoal}</p>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-center gap-5 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50">
                      <div className="relative h-20 w-20 flex items-center justify-center shrink-0">
                        <svg className="w-20 h-20 transform -rotate-90" viewBox="0 0 36 36">
                          <path
                            className="text-slate-200 dark:text-slate-700"
                            strokeWidth="3.5"
                            stroke="currentColor"
                            fill="none"
                            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                          />
                          <path
                            className={user?.testsAttempted > 0 ? "text-emerald-500" : "text-slate-400 dark:text-slate-600"}
                            strokeDasharray={`${user?.testsAttempted > 0 ? Math.min(100, Math.max(0, Math.round(user?.accuracy || 0))) : 0}, 100`}
                            strokeWidth="3.5"
                            strokeLinecap="round"
                            stroke="currentColor"
                            fill="none"
                            d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                          />
                        </svg>
                        <span className="absolute font-mono font-bold text-sm text-slate-900 dark:text-white">
                          {user?.testsAttempted > 0 ? `${Math.round(user?.accuracy || 0)}%` : '0%'}
                        </span>
                      </div>

                      <div className="space-y-1 text-center sm:text-left">
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                          {user?.testsAttempted > 0 ? `${user.testsAttempted} Tests Completed` : 'Baseline Mock Pending'}
                        </h4>
                        <p className="text-xs text-slate-500 leading-snug">
                          {user?.testsAttempted > 0 
                            ? `Average score: ${user.avgScore?.toFixed(0) || 0} pts. Attempt full mocks to rank higher on the All-India leaderboard.`
                            : 'Take a diagnostic mock test to benchmark accuracy, speed and All-India percentile.'}
                        </p>
                        <div className="pt-2">
                          <button
                            onClick={() => navigate(user?.testsAttempted > 0 ? '/user/profile' : '/user/tests')}
                            className="px-4 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold transition-colors cursor-pointer"
                          >
                            {user?.testsAttempted > 0 ? 'View Deep Analytics' : 'Start Diagnostic Mock ➔'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* AI Mistake Notebook Vault Card */}
                  <div className="p-5 rounded-2xl bg-gradient-to-br from-slate-50 to-white border border-brand-600/25 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                          <RotateCcw className="w-4 h-4 text-brand-600" />
                          AI Error Eliminator & Mistake Vault
                        </h3>
                        <p className="text-xs text-slate-500">Auto-saved incorrect questions from your mock attempts</p>
                      </div>
                      <span className="text-xs font-mono font-bold text-brand-700 dark:text-brand-400 bg-brand-600/10 px-2.5 py-1 rounded-xl">
                        {isAuthenticated ? `${mistakesData?.mistakes?.length || 0} Bookmarked` : 'Sign In Required'}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {isAuthenticated 
                        ? 'Re-attempt tricky questions and convert negative marks into guaranteed scoring chapters.' 
                        : 'Sign in to auto-capture every incorrect answer from your tests and run 1-click mastery drills.'}
                    </p>

                    <button
                      onClick={() => requireAuth(() => navigate('/user/mistakes'))}
                      className="px-4 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white font-bold text-xs shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{isAuthenticated ? 'Launch Mistakes Re-Test Drill' : 'Sign In to Access Vault ➔'}</span>
                    </button>
                  </div>

                  {/* Live Leaderboard Podium for Active Goal */}
                  <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <Trophy className="w-4 h-4 text-amber-500" />
                        National AIR Leaderboard Podium
                      </h3>
                      <button
                        onClick={() => navigate('/user/leaderboard')}
                        className="text-xs font-bold text-brand-600 dark:text-brand-400 hover:underline cursor-pointer"
                      >
                        Full Leaderboard ➔
                      </button>
                    </div>

                    {serverLeaderboard.length > 0 ? (
                      <div className="space-y-2">
                        {serverLeaderboard.slice(0, 5).map((entry: any, idx: number) => {
                          const medals = ['🥇', '🥈', '🥉', '4.', '5.'];
                          return (
                            <div key={idx} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-xs">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className="text-sm font-bold">{medals[idx]}</span>
                                <div className="min-w-0">
                                  <span className="font-bold text-slate-800 dark:text-slate-200 truncate block">
                                    {entry.userName}
                                  </span>
                                  <span className="text-[10px] text-slate-400 truncate block">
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
                      <p className="text-xs text-slate-500 py-2">No student attempts recorded yet today. Be the first to rank!</p>
                    )}
                  </div>

                </div>
              )}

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
                    <span className="absolute font-mono font-bold text-xs text-slate-900 dark:text-white">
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
          <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-50 to-white border border-brand-600/20 shadow-xs space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-brand-700 dark:text-brand-400 flex items-center gap-1">
                <RotateCcw className="h-3 w-3" /> Error Eliminator
              </span>
              <span className="text-[10px] text-slate-400">Auto Saved</span>
            </div>

            {isAuthenticated ? (
              <>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-snug">
                  You have <strong className="text-brand-700 dark:text-brand-400 font-mono">{mistakesData?.mistakes?.length || 0}</strong> bookmarked questions for revision.
                </p>

                <button
                  onClick={() => navigate('/user/mistakes')}
                  className="w-full py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white font-bold text-xs shadow-xs transition-all flex items-center justify-center gap-1 cursor-pointer"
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
                  className="w-full py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white font-bold text-xs shadow-xs transition-all flex items-center justify-center gap-1 cursor-pointer"
                >
                  <span>Sign In to Track Mistakes ➔</span>
                </button>
              </>
            )}
          </div>

          {/* Widget 4: Pass Pro Monetization Card */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-500/10 via-orange-500/10 to-amber-500/5 border border-amber-500/30 shadow-xs space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="px-2 py-0.5 rounded-md bg-amber-500 text-white text-[9px] font-bold uppercase tracking-wider">
                TEST PASS PRO
              </span>
              <span className="text-xs font-mono font-bold text-amber-600 dark:text-amber-400">From ₹49</span>
            </div>

            <p className="text-xs text-slate-700 dark:text-slate-300 font-medium">
              Unlock all 260+ full mocks, live national arena tests & bilingual formula capsules.
            </p>

            <button
              onClick={() => navigate('/user/pass')}
              className="w-full py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white font-bold text-xs shadow-sm transition-all cursor-pointer"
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

    </div>
  );
};
