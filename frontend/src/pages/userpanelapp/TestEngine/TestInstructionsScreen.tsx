import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  ArrowLeft, 
  ShieldCheck, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  HelpCircle, 
  Play, 
  Globe,
  Award,
  BookOpen,
  Zap,
  Info,
  Check,
  Radio,
  Users,
  Calendar,
  Bell,
  Lock,
  AlertCircle
} from 'lucide-react';
import { useStore } from '../../../store/useStore';
import { Card, Button, Badge } from '../../../components/ui';
import { triggerHaptic, formatNumber } from '../../../lib/utils';
import { studentApi } from '../../../lib/api';
import { downloadOMRKitPDF } from '../../../lib/pdfExport';
import { FileText, Download, MessageCircle } from 'lucide-react';
import { SeoHead } from '../../../components/seo/SeoHead';

export const TestInstructionsScreen: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { mockTests, startTest, addQuestion, user, requireAuth, setLanguage: setStoreLanguage } = useStore();

  const [hasAgreed, setHasAgreed] = useState(false);
  const storedLang = localStorage.getItem('examlyn_lang') || localStorage.getItem('examlyn_preferred_lang');
  const [selectedLanguage, setSelectedLanguage] = useState<'English' | 'Hindi'>(
    storedLang === 'hi' ? 'Hindi' : 'English'
  );
  const [isRegistered, setIsRegistered] = useState(false);
  const [timeRemainingStr, setTimeRemainingStr] = useState<string>('');

  const isHindi = selectedLanguage === 'Hindi';

  const handleLanguageChange = (lang: 'English' | 'Hindi') => {
    setSelectedLanguage(lang);
    const code = lang === 'Hindi' ? 'hi' : 'en';
    localStorage.setItem('examlyn_lang', code);
    localStorage.setItem('examlyn_preferred_lang', code);
    setStoreLanguage(code);
  };

  // Query test from MongoDB Atlas API
  const { data: serverTest, isLoading, isError } = useQuery({
    queryKey: ['student-test-detail', id],
    queryFn: () => (id ? studentApi.getTestById(id) : null),
    enabled: !!id,
    staleTime: 1000 * 30,
  });

  // Pre-registration mutation
  const registerMutation = useMutation({
    mutationFn: (testId: string) => studentApi.registerLiveTest(testId, user?.id),
    onSuccess: (data) => {
      triggerHaptic('heavy');
      setIsRegistered(true);
      queryClient.invalidateQueries({ queryKey: ['student-test-detail', id] });
    }
  });

  const [isStartingExam, setIsStartingExam] = useState(false);

  // Recovery helper for custom AI-generated weakness drills
  const customDrillData = useMemo(() => {
    if (!id) return null;
    try {
      const stored = localStorage.getItem('examlyn_custom_drills');
      if (stored) {
        const parsed = JSON.parse(stored);
        return parsed[id] || null;
      }
    } catch (e) {}
    return null;
  }, [id]);

  const rawTest = serverTest || mockTests.find((t) => t.id === id) || customDrillData?.test;

  // Normalize question items with useMemo before any early returns
  const questionItems: any[] = useMemo(() => {
    if (customDrillData?.questions && customDrillData.questions.length > 0) {
      return customDrillData.questions;
    }
    if (!rawTest) return [];
    return Array.isArray(rawTest.questions) && rawTest.questions.length > 0
      ? rawTest.questions
      : (Array.isArray(rawTest.questionSnapshots) && rawTest.questionSnapshots.length > 0
        ? rawTest.questionSnapshots
        : []);
  }, [rawTest, customDrillData]);

  const hasHindiAvailable = useMemo(() => {
    return questionItems.some((q: any) => {
      if (!q) return false;
      const opts = Array.isArray(q.options) ? q.options : [];
      return Boolean(q.textHi || q.questionTextHi || opts.some((o: any) => o && (typeof o === 'string' ? false : Boolean(o.textHi))));
    });
  }, [questionItems]);

  // Live Arena Schedule Calculation with safe date parsing
  const now = new Date();
  const parseSafeDate = (val: any): Date | null => {
    if (!val) return null;
    const d = new Date(val);
    return isNaN(d.getTime()) ? null : d;
  };

  const effectiveStart = parseSafeDate(rawTest?.liveStartDate || rawTest?.startAt);
  const effectiveEnd = parseSafeDate(rawTest?.liveEndDate || rawTest?.endAt);
  const isLiveType = rawTest?.type === 'live' || rawTest?.status === 'live' || rawTest?.isLive;
  
  const isUpcoming = Boolean(isLiveType && effectiveStart && now < effectiveStart);
  const isLiveNow = Boolean(isLiveType && effectiveStart && effectiveEnd && now >= effectiveStart && now <= effectiveEnd);
  const isCompleted = Boolean(isLiveType && effectiveEnd && now > effectiveEnd);

  const formatExamDate = (d: Date | null, fallback: string = 'To Be Announced') => {
    if (!d || isNaN(d.getTime())) return fallback;
    try {
      return d.toLocaleString(isHindi ? 'hi-IN' : 'en-IN', { dateStyle: 'medium', timeStyle: 'short' });
    } catch (e) {
      return fallback;
    }
  };

  // Live countdown timer for upcoming tests
  useEffect(() => {
    if (!effectiveStart || !isUpcoming) return;

    const updateTimer = () => {
      const diffMs = effectiveStart.getTime() - Date.now();
      if (diffMs <= 0) {
        setTimeRemainingStr('Starting Now...');
        queryClient.invalidateQueries({ queryKey: ['student-test-detail', id] });
        return;
      }

      const totalSec = Math.floor(diffMs / 1000);
      const hours = Math.floor(totalSec / 3600);
      const mins = Math.floor((totalSec % 3600) / 60);
      const secs = totalSec % 60;
      setTimeRemainingStr(`${hours}h ${mins}m ${secs}s`);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [effectiveStart, isUpcoming, id, queryClient]);

  // Eagerly pre-warm TestEngineScreen bundle in background so Start Exam transition is sub-second and immune to chunk load latency
  useEffect(() => {
    const timer = setTimeout(() => {
      import('./TestEngineScreen').catch(() => {});
    }, 600);
    return () => clearTimeout(timer);
  }, []);

  // Loading State Guard
  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto space-y-6 animate-fade-in py-12 text-center">
        <div className="h-10 w-10 rounded-full border-3 border-brand-500 border-t-transparent animate-spin mx-auto"></div>
        <p className="text-xs font-bold text-slate-500 dark:text-slate-400">
          Loading official test instructions and question blueprints...
        </p>
      </div>
    );
  }

  // Handle Missing Test
  if (!rawTest) {
    return (
      <div className="max-w-md mx-auto my-12 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-4">
        <AlertTriangle className="h-10 w-10 text-amber-500 mx-auto" />
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Mock Test Not Found</h2>
        <p className="text-xs text-slate-500">The requested test may have been unlisted or moved.</p>
        <Button variant="primary" size="sm" onClick={() => navigate('/user/tests')}>
          Back to Mock Tests
        </Button>
      </div>
    );
  }

  // Normalize server test schema vs mock schema with comprehensive fallbacks
  const rawSections: any[] = Array.isArray(rawTest.sections) && rawTest.sections.length > 0 ? rawTest.sections : [];

  const testPositiveMarks = rawTest.positiveMarks !== undefined && rawTest.positiveMarks !== null ? Number(rawTest.positiveMarks) : 1;
  const testNegativeMarks = rawTest.negativeMarks !== undefined && rawTest.negativeMarks !== null ? Number(rawTest.negativeMarks) : 0;
  const resolvedExamName = rawTest.examName || (typeof rawTest.examId === 'object' && rawTest.examId !== null ? rawTest.examId.name : '') || 'Competitive Exam';

  const generatedSections = rawSections.length > 0
    ? rawSections.map((sec: any, idx: number) => {
        const secQIds = (Array.isArray(sec?.questionIds) && sec.questionIds.length > 0)
          ? sec.questionIds
          : (questionItems.slice(idx * 10, (idx + 1) * 10).map((q: any) => q?.id || q?._id)).filter(Boolean);

        return {
          id: sec?.id || sec?._id || `sec_${idx + 1}`,
          name: sec?.name || `Section ${idx + 1}`,
          questionIds: Array.isArray(secQIds) ? secQIds : [],
          positiveMarks: sec?.positiveMarks !== undefined && sec?.positiveMarks !== null ? Number(sec.positiveMarks) : testPositiveMarks,
          negativeMarks: sec?.negativeMarks !== undefined && sec?.negativeMarks !== null ? Number(sec.negativeMarks) : testNegativeMarks,
          timeLimitMinutes: sec?.timeLimitMinutes || null
        };
      })
    : [
        {
          id: 'sec_1',
          name: `${resolvedExamName} Main Section`,
          questionIds: questionItems.map((q: any) => q?.id || q?._id).filter(Boolean),
          positiveMarks: testPositiveMarks,
          negativeMarks: testNegativeMarks,
          timeLimitMinutes: null
        }
      ];

  // Auto-generate official exam instructions if missing or raw import text
  const rawDesc = String(rawTest.description || '').trim();
  const isRawFileDesc = !rawDesc || rawDesc.includes('imported from') || rawDesc.toLowerCase().includes('.json') || rawDesc.length < 25;
  const officialInstructions = !isRawFileDesc 
    ? rawDesc 
    : `आधिकारिक परीक्षा दिशानिर्देश एवं पैटर्न निर्देश (${resolvedExamName}):\n` +
      `1. परीक्षा का प्रारूप: यह प्रश्न पत्र ${rawTest.title || 'मॉक टेस्ट'} के अंतर्गत आधिकारिक परीक्षा पाठ्यक्रम के अनुसार तैयार किया गया है।\n` +
      `2. प्रश्नों की संख्या एवं कुल अंक: इस प्रश्न पत्र में कुल ${questionItems.length || rawTest.totalQuestions || 50} बहुविकल्पीय प्रश्न हैं, जिनका कुल पूर्णांक ${rawTest.totalMarks || ((questionItems.length || 50) * testPositiveMarks)} अंक है।\n` +
      `3. समय सीमा: इस परीक्षा के लिए कुल समय अवधि ${rawTest.duration || 60} मिनट निर्धारित है।\n` +
      `4. अंकन योजना: प्रत्येक सही उत्तर के लिए +${testPositiveMarks} अंक निर्धारित हैं। ${testNegativeMarks > 0 ? `प्रत्येक गलत उत्तर के लिए -${testNegativeMarks} अंक काटा जाएगा।` : 'कोई नकारात्मक अंकन नहीं (NO Negative Marking)।'}\n` +
      `5. विस्तृत हल: परीक्षा सबमिट करते ही ऑल-इंडिया रैंक, परसेंटाइल एवं सभी प्रश्नों का विस्तृत स्टेप-बाय-स्टेप हल उपलब्ध होगा।`;

  const test: any = {
    id: rawTest._id || rawTest.id,
    title: rawTest.title || 'Competitive Mock Test',
    subtitle: rawTest.subtitle || `${resolvedExamName} Official Practice Series`,
    examName: resolvedExamName,
    durationMinutes: Number(rawTest.duration) > 0 ? Number(rawTest.duration) : (rawTest.type === 'daily_quiz' ? 10 : 60),
    totalQuestions: questionItems.length || (rawTest.type === 'daily_quiz' ? 10 : (rawTest.type === 'topic_wise' ? 15 : 50)),
    totalMarks: rawTest.totalMarks !== undefined && rawTest.totalMarks !== null ? Number(rawTest.totalMarks) : (questionItems.length ? questionItems.length * testPositiveMarks : 50),
    positiveMarks: testPositiveMarks,
    negativeMarks: testNegativeMarks,
    description: officialInstructions,
    attemptsCount: rawTest.attemptsCount || 0,
    registeredCandidatesCount: Number(rawTest.registeredCandidatesCount) || (Array.isArray(rawTest.registeredUserIds) ? rawTest.registeredUserIds.length : 0),
    status: (rawTest.status || 'live') as any,
    createdAt: rawTest.createdAt || new Date().toISOString(),
    isLive: isLiveType,
    sections: generatedSections
  };

  const handleStartExam = () => {
    if (!hasAgreed) return;
    if (isUpcoming) return;

    requireAuth(async () => {
      triggerHaptic('heavy');
      setIsStartingExam(true);
      
      try {
        let activeQuestions = questionItems;
        if (!activeQuestions || activeQuestions.length === 0) {
          const freshData = await studentApi.getTestById(test.id);
          if (freshData && Array.isArray(freshData.questions) && freshData.questions.length > 0) {
            activeQuestions = freshData.questions;
          }
        }

        // Inject server test questions into store for engine
        if (activeQuestions && activeQuestions.length > 0) {
          activeQuestions.forEach((q: any, idx: number) => {
            if (!q) return;
            const rawOpts = Array.isArray(q.options) ? q.options : [];
            const safeOpts = rawOpts.map((opt: any, optIdx: number) => {
              if (typeof opt === 'string') {
                return {
                  id: ['A','B','C','D','E','F'][optIdx] || String.fromCharCode(65 + optIdx),
                  text: opt,
                  textHi: opt
                };
              }
              return {
                id: opt?.id || ['A','B','C','D','E','F'][optIdx] || String.fromCharCode(65 + optIdx),
                text: opt?.text || '',
                textHi: opt?.textHi || opt?.text || ''
              };
            });

            addQuestion({
              id: q.id || q._id || `q_${idx}`,
              subjectId: q.subjectId || 'general',
              subjectName: q.subjectName || 'General Section',
              text: q.questionText || q.text || 'Question Prompt',
              textHi: q.questionTextHi || q.textHi || '',
              options: safeOpts,
              correctOptionId: q.correctAnswer || q.correctOptionId || null,
              explanation: q.explanation || 'Verified solution logic.',
              explanationHi: q.explanationHi || '',
              difficulty: q.difficulty || 'medium',
              examIds: Array.isArray(q.examIds) ? q.examIds : [],
              tags: Array.isArray(q.tags) ? q.tags : []
            });
          });
        }

        if (document.documentElement.requestFullscreen) {
          document.documentElement.requestFullscreen().catch(() => {});
        }

        const langCode = isHindi ? 'hi' : 'en';
        localStorage.setItem('examlyn_preferred_lang', langCode);
        startTest(test, activeQuestions);
        navigate(`/user/tests/${test.id}/engine?lang=${langCode}`);
      } catch (err) {
        console.error('Safe Start Exam intercepted error:', err);
        // Fallback navigation with initialized state
        startTest(test, questionItems);
        navigate(`/user/tests/${test.id}/engine`);
      } finally {
        setIsStartingExam(false);
      }
    });
  };

  const handlePreRegister = () => {
    requireAuth(() => {
      registerMutation.mutate(test.id);
    });
  };

  const testTitle = rawTest?.title || 'Mock Test Paper';
  const qCount = questionItems.length || rawTest?.totalQuestions || 50;
  const durationMins = rawTest?.durationMinutes || rawTest?.duration || 60;
  const subName = rawTest?.subjectName || (typeof rawTest?.subjectId === 'object' ? rawTest?.subjectId?.name : '');

  const seoTitle = `${testTitle} - Free Online CBT Mock Test & OMR Question Paper | Examlyn`;
  const seoDesc = `Attempt ${testTitle} (${resolvedExamName}). Practice ${qCount} MCQs in ${durationMins} minutes with bilingual Hindi & English step-by-step solutions, instant All-India Percentile Rank, and downloadable printable OMR sheet on Examlyn.`;
  const seoKeywords = `${testTitle}, ${resolvedExamName} mock test 2026, ${resolvedExamName} model paper, ${subName ? `${subName} online test, ` : ''}Bihar Board 10th matric model paper, UP Police Constable, SSC CGL, free cbt practice, printable omr sheet, examlyn, examlyn.in`;

  const quizSchema = {
"@context": "https://schema.org",
"@type": "Quiz",
"name": testTitle,
"description": seoDesc,
"educationalLevel": resolvedExamName,
"timeRequired": `PT${durationMins}M`,
"provider": {
"@type": "EducationalOrganization",
"name": "Examlyn",
"url": "https://www.examlyn.in"
    }
  };

  const breadcrumbs = [
    { name: "Home", url: "https://www.examlyn.in/user/home" },
    { name: "Mock Tests", url: "https://www.examlyn.in/user/tests" },
    { name: resolvedExamName, url: `https://www.examlyn.in/user/tests?exam=${rawTest?.examId?._id || rawTest?.examId || ''}` },
    { name: testTitle, url: `https://www.examlyn.in/user/tests/${id}/instructions` }
  ];

  return (
    <div className="w-full max-w-[1600px] mx-auto space-y-6 animate-fade-in pb-12">
      <SeoHead
        title={seoTitle}
        description={seoDesc}
        keywords={seoKeywords}
        canonicalUrl={`https://www.examlyn.in/user/tests/${id}/instructions`}
        breadcrumbs={breadcrumbs}
        customSchema={quizSchema}
      />
      
      {/* ── TOP HEADER BAR ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-200/80 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/user/tests')}
            className="touch-target h-10 w-10 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 flex items-center justify-center hover:bg-slate-50 transition-colors shadow-2xs"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20">
                {test.examName}
              </span>
              <span className="text-[10px] font-bold text-slate-400">
                CBT Hall Ticket Verification
              </span>
            </div>
            <h1 className="text-lg sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              {isHindi ? 'परीक्षा निर्देश एवं ब्लूप्रिंट' : 'Test Instructions & Blueprint'}
            </h1>
          </div>
        </div>

        {/* Top Quick Language Switcher */}
        <div className="flex items-center gap-2 self-start sm:self-auto bg-white dark:bg-slate-900 p-1.5 px-3 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs">
          <Globe className="h-4 w-4 text-brand-600 dark:text-brand-400" />
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
            {isHindi ? 'भाषा:' : 'Language:'}
          </span>
          <select
            value={selectedLanguage}
            onChange={(e) => handleLanguageChange(e.target.value as any)}
            className="bg-transparent text-xs font-bold text-brand-600 dark:text-brand-400 focus:outline-none cursor-pointer"
          >
            <option value="English" className="text-slate-900 dark:text-white">English</option>
            <option value="Hindi" className="text-slate-900 dark:text-white">Hindi (हिंदी)</option>
          </select>
        </div>
      </div>

      {/* ── UPCOMING LIVE ARENA SCHEDULE CARD ── */}
      {isUpcoming && effectiveStart && (
        <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-br from-brand-950 via-brand-950 to-slate-900 text-white border border-brand-500/40 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-rose-500/20 text-rose-300 border border-rose-500/30 flex items-center gap-1.5">
                <Radio className="h-3.5 w-3.5 animate-pulse text-rose-400" />
                Scheduled Live Arena
              </span>
              <span className="text-xs font-bold text-brand-300 flex items-center gap-1">
                <Users className="h-3.5 w-3.5" />
                {formatNumber(test.registeredCandidatesCount)} Candidates Registered
              </span>
            </div>

            <div className="p-2 px-3 rounded-xl bg-white/10 border border-white/15 text-xs font-mono font-bold text-amber-300 self-start sm:self-auto flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" />
              <span>Starts In: {timeRemainingStr}</span>
            </div>
          </div>

          <div className="space-y-1">
            <h2 className="text-lg sm:text-xl font-bold text-white">{test.title}</h2>
            <p className="text-xs text-brand-200/90 leading-relaxed">
              {isHindi
                ? 'अखिल भारतीय रैंकिंग लाइव मॉक टेस्ट। लाइव विंडो समाप्त होने पर ऑल इंडिया रैंक, पर्सेंटाइल स्कोरकार्ड और समाधान जारी किए जाएंगे।'
                : 'National Ranking Live Mock. All India Rank, Percentile scorecards, and solutions will be released at the conclusion of the live window.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 text-xs">
            <div className="p-3 rounded-xl bg-white/5 border border-white/10 flex items-center gap-2.5">
              <Calendar className="h-4 w-4 text-brand-400" />
              <div>
                <span className="text-[10px] text-slate-400 block uppercase font-bold">
                  {isHindi ? 'परीक्षा विंडो प्रारंभ' : 'Exam Window Starts'}
                </span>
                <span className="font-bold text-white">{formatExamDate(effectiveStart)}</span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-white/5 border border-white/10 flex items-center gap-2.5">
              <Lock className="h-4 w-4 text-amber-400" />
              <div>
                <span className="text-[10px] text-slate-400 block uppercase font-bold">
                  {isHindi ? 'परीक्षा विंडो समाप्त' : 'Exam Window Closes'}
                </span>
                <span className="font-bold text-white">{formatExamDate(effectiveEnd, 'Same Day')}</span>
              </div>
            </div>
          </div>

          {/* Pre-Registration CTA */}
          <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-white/10">
            <div className="text-xs text-slate-300">
              {isRegistered ? (
                <span className="text-emerald-400 font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4" />
                  {isHindi ? 'आप इस लाइव परीक्षा के लिए पंजीकृत हैं!' : 'You are Pre-Registered for this Live Test!'}
                </span>
              ) : (
                <span>{isHindi ? 'अपना स्लॉट सुरक्षित करने के लिए पंजीकरण करें।' : 'Pre-register now to guarantee your leaderboard slot and receive starting alerts.'}</span>
              )}
            </div>

            {!isRegistered && (
              <Button
                variant="secondary"
                size="sm"
                onClick={handlePreRegister}
                isLoading={registerMutation.isPending}
                className="bg-brand-500 hover:bg-brand-600 text-white font-extrabold border-none shadow-md shrink-0"
                leftIcon={<Bell className="h-4 w-4" />}
              >
                {isHindi ? 'मुफ़्त पंजीकरण करें' : 'Pre-Register Free'}
              </Button>
            )}
          </div>
        </div>
      )}

      {/* ── RESPONSIVE 2-COLUMN MAIN CONTENT GRID (EXPANSIVE FOR WIDE SCREENS) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* ── LEFT COLUMN: TEST BLUEPRINT & DETAILED GUIDELINES (8 COLS) ── */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* 1. TEST BLUEPRINT METRICS HERO CARD */}
          <Card className="p-6 bg-gradient-to-br from-brand-50/80 via-white to-brand-50/40 dark:from-slate-900 dark:via-slate-900 dark:to-brand-950/20 border-brand-200/90 dark:border-brand-900/50 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <Badge variant="brand" size="sm">{test.examName}</Badge>
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-1">
                  {test.title}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                  {test.subtitle}
                </p>
              </div>
            </div>

            {/* 4 Big Metrics Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 mt-5 pt-5 border-t border-brand-100 dark:border-slate-800">
              <div className="p-3 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 shadow-2xs">
                <span className="text-[11px] font-bold text-slate-400 block">{isHindi ? 'समय अवधि' : 'Duration'}</span>
                <p className="font-bold text-slate-900 dark:text-white text-base sm:text-lg mt-0.5">
                  {test.durationMinutes} <span className="text-xs font-semibold text-slate-500">{isHindi ? 'मिनट' : 'Mins'}</span>
                </p>
              </div>
              <div className="p-3 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 shadow-2xs">
                <span className="text-[11px] font-bold text-slate-400 block">{isHindi ? 'कुल अंक' : 'Total Marks'}</span>
                <p className="font-bold text-slate-900 dark:text-white text-base sm:text-lg mt-0.5">
                  {test.totalMarks} <span className="text-xs font-semibold text-slate-500">{isHindi ? 'अंक' : 'Marks'}</span>
                </p>
              </div>
              <div className="p-3 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 shadow-2xs">
                <span className="text-[11px] font-bold text-slate-400 block">{isHindi ? 'कुल प्रश्न' : 'Total Questions'}</span>
                <p className="font-bold text-slate-900 dark:text-white text-base sm:text-lg mt-0.5">
                  {test.totalQuestions} <span className="text-xs font-semibold text-slate-500">{isHindi ? 'प्रश्न' : 'MCQs'}</span>
                </p>
              </div>
              <div className="p-3 rounded-2xl bg-white dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 shadow-2xs">
                <span className="text-[11px] font-bold text-slate-400 block">{isHindi ? 'अंकन योजना' : 'Marking'}</span>
                <p className="font-bold text-emerald-600 dark:text-emerald-400 text-base sm:text-lg mt-0.5">
                  +{test.positiveMarks} / {test.negativeMarks > 0 ? `-${test.negativeMarks}` : '0 (No Negative)'}
                </p>
              </div>
            </div>
          </Card>

          {/* 2. OFFICIAL SECTIONAL DISTRIBUTION */}
          {test.sections.length > 0 && (
            <Card className="p-5 space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-brand-500" />
                  {isHindi ? 'आधिकारिक अनुभाग वितरण' : 'Official Sectional Distribution'}
                </h3>
                <span className="text-[11px] font-bold text-slate-400">
                  {test.sections.length} {test.sections.length > 1 ? 'Sections' : 'Section'}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {test.sections.map((sec: any) => (
                  <div key={sec.id} className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200/70 dark:border-slate-800 flex items-center justify-between">
                    <div className="space-y-0.5">
                      <span className="font-bold text-slate-900 dark:text-slate-100 block">{sec.name}</span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400">+{sec.positiveMarks ?? test.positiveMarks ?? 1} / {(Number(sec.negativeMarks ?? test.negativeMarks) > 0) ? `-${sec.negativeMarks ?? test.negativeMarks}` : (isHindi ? 'कोई नेगेटिव नहीं' : 'No Negative')} per question</span>
                    </div>
                    <Badge variant="brand" size="sm">{(Array.isArray(sec.questionIds) ? sec.questionIds.length : 0)} {isHindi ? 'प्रश्न' : 'Qs'}</Badge>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* 2B. OFFICIAL SYLLABUS GUIDELINES & BLUEPRINT (Dynamic from DB / Auto-Generated) */}
          {Boolean(test.description || rawTest.description) && (
            <Card className="p-5 sm:p-6 space-y-3.5 border-l-4 border-l-brand-500 bg-brand-50/20 dark:bg-brand-950/10">
              <div className="flex items-center justify-between">
                <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-2">
                  <FileText className="h-4 w-4 text-brand-600 dark:text-brand-400" />
                  {isHindi ? 'आधिकारिक पाठ्यक्रम एवं परीक्षा निर्देश' : 'Official Syllabus Guidelines & Paper Blueprint'}
                </h3>
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-md bg-brand-500/10 text-brand-600 dark:text-brand-400">
                  Verified Blueprint
                </span>
              </div>
              <div className="text-xs text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed font-sans bg-white/70 dark:bg-slate-900/70 p-4 rounded-xl border border-slate-200/60 dark:border-slate-800/60 max-h-72 overflow-y-auto">
                {test.description || rawTest.description}
              </div>
            </Card>
          )}

          {/* 3. GENERAL EXAMINATION GUIDELINES */}
          <Card className="p-6 space-y-5 relative overflow-hidden">
            {/* Brand Watermark */}
            <div className="pointer-events-none select-none absolute inset-0 flex items-center justify-center overflow-hidden z-0">
              <img 
                src="/weblogoexamlyn.webp" 
                alt="" 
                className="w-80 sm:w-[480px] opacity-[0.05] dark:opacity-[0.03] object-contain rotate-[-10deg] filter grayscale contrast-125" 
              />
            </div>

            <div className="relative z-10 space-y-5">
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
                <Info className="h-5 w-5 text-brand-600" />
                {isHindi ? 'सामान्य परीक्षा दिशानिर्देश एवं नियम' : 'General Examination Guidelines & Rules'}
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-850/60 border border-slate-200/70 dark:border-slate-800 flex items-start gap-3">
                  <span className="h-6 w-6 rounded-xl bg-brand-500/10 text-brand-600 font-bold flex items-center justify-center shrink-0 text-xs">1</span>
                  <p>
                    {isHindi
                      ? 'परीक्षण घड़ी सर्वर पर सेट की जाएगी। शीर्ष पर उल्टी गिनती का टाइमर शेष समय को दर्शाता है।'
                      : 'The test clock is server-synchronized. The top countdown timer displays remaining duration in real-time.'}
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-850/60 border border-slate-200/70 dark:border-slate-800 flex items-start gap-3">
                  <span className="h-6 w-6 rounded-xl bg-emerald-500/10 text-emerald-600 font-bold flex items-center justify-center shrink-0 text-xs">2</span>
                  <p>
                    {isHindi ? (
                      test.negativeMarks > 0 ? (
                        <>प्रत्येक सही उत्तर के लिए <strong>+{test.positiveMarks} अंक</strong> मिलेंगे। प्रत्येक गलत उत्तर के लिए <strong>-{test.negativeMarks} अंक</strong> काटे जाएंगे।</>
                      ) : (
                        <>प्रत्येक सही उत्तर के लिए <strong>+{test.positiveMarks} अंक</strong> मिलेंगे। <strong>कोई नकारात्मक अंकन नहीं (0 Penalty)</strong> है।</>
                      )
                    ) : (
                      test.negativeMarks > 0 ? (
                        <>Each correct response awards <strong>+{test.positiveMarks} marks</strong>. Each incorrect answer deducts <strong>-{test.negativeMarks} marks</strong>.</>
                      ) : (
                        <>Each correct response awards <strong>+{test.positiveMarks} marks</strong>. <strong>No negative marking penalty (0 Penalty)</strong>.</>
                      )
                    )}
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-850/60 border border-slate-200/70 dark:border-slate-800 flex items-start gap-3">
                  <span className="h-6 w-6 rounded-xl bg-brand-500/10 text-brand-700 font-bold flex items-center justify-center shrink-0 text-xs">3</span>
                  <p>
                    {isHindi
                      ? 'आप प्रश्न पैलेट या अगला / पिछला बटन का उपयोग करके प्रश्नों के बीच स्वतंत्र रूप से नेविगेट कर सकते हैं।'
                      : 'Navigate seamlessly between questions using the standard question palette or Next/Previous buttons.'}
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-850/60 border border-slate-200/70 dark:border-slate-800 flex items-start gap-3">
                  <span className="h-6 w-6 rounded-xl bg-brand-600/10 text-brand-700 font-bold flex items-center justify-center shrink-0 text-xs">4</span>
                  <p>
                    {isHindi
                      ? 'अंतिम जमा करने से पहले समीक्षा करने के लिए आप किसी भी प्रश्न को समीक्षा के लिए चिह्नित (बैंगनी स्थिति) कर सकते हैं।'
                      : 'Mark any doubtful question for review (Violet state) to re-evaluate before final submission.'}
                  </p>
                </div>
              </div>

              {/* Question Palette Legend Guide */}
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                  {isHindi ? 'प्रश्न पैलेट स्थिति गाइड' : 'Official Question Palette Status Guide'}
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                  <div className="flex items-center gap-2 p-2 rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-bold border border-emerald-500/20">
                    <span className="h-3.5 w-3.5 rounded-full bg-emerald-500" /> {isHindi ? 'उत्तर दिया (Answered)' : 'Answered'}
                  </div>
                  <div className="flex items-center gap-2 p-2 rounded-xl bg-rose-500/10 text-rose-700 dark:text-rose-300 font-bold border border-rose-500/20">
                    <span className="h-3.5 w-3.5 rounded-full bg-rose-500" /> {isHindi ? 'उत्तर नहीं दिया' : 'Not Answered'}
                  </div>
                  <div className="flex items-center gap-2 p-2 rounded-xl bg-brand-600/10 text-brand-700 dark:text-slate-300 font-bold border border-brand-600/20">
                    <span className="h-3.5 w-3.5 rounded-full bg-brand-600" /> {isHindi ? 'समीक्षा हेतु चिह्नित' : 'Marked Review'}
                  </div>
                  <div className="flex items-center gap-2 p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-bold border border-slate-200 dark:border-slate-700">
                    <span className="h-3.5 w-3.5 rounded-full bg-slate-400 dark:bg-slate-600" /> {isHindi ? 'देखा नहीं गया' : 'Not Visited'}
                  </div>
                </div>
              </div>
            </div>
          </Card>

        </div>

        {/* ── RIGHT COLUMN: CANDIDATE ADMIT PASS & STICKY ACTION CARD (4 COLS) ── */}
        <div className="lg:col-span-4 space-y-5 lg:sticky lg:top-20">
          
          {/* Candidate Profile Verification Card */}
          <Card className="p-5 space-y-4 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-sm">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Candidate Profile
              </span>
              <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[10px] font-extrabold border border-emerald-500/20">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                Live Cloud Sync
              </span>
            </div>

            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-2xl bg-brand-500/10 border-2 border-brand-500/30 flex items-center justify-center text-brand-600 dark:text-brand-400 font-bold text-lg">
                {user?.name ? user.name[0].toUpperCase() : 'A'}
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {user?.name || 'Candidate Aspirant'}
                </div>
                <div className="text-[11px] text-slate-400 truncate">
                  Roll: {user?.id?.slice(-8).toUpperCase() || 'CBT-2026-LIVE'}
                </div>
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200/70 dark:border-slate-800 space-y-2 text-xs">
              <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                <span className="text-slate-400">Target Stream:</span>
                <span className="font-bold">{test.examName}</span>
              </div>
              <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
                <span className="text-slate-400">Default Medium:</span>
                <span className="font-bold text-brand-600 dark:text-brand-400">{selectedLanguage}</span>
              </div>
            </div>
          </Card>

          {/* Declaration Checkbox & Ready to Begin Action Card */}
          <Card className="p-5 space-y-4 bg-gradient-to-b from-white to-slate-50 dark:from-slate-900 dark:to-slate-900/90 border-2 border-brand-500/30 shadow-md">
            
            {/* Pre-Exam CBT Language Choice Selector */}
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-850/90 border border-slate-200 dark:border-slate-800 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Globe className="h-3.5 w-3.5 text-brand-600 dark:text-brand-400" />
                  {isHindi ? 'परीक्षा का डिफ़ॉल्ट माध्यम चुनें:' : 'Choose Default Exam Language:'}
                </span>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">CBT Standard</span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleLanguageChange('English')}
                  className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    selectedLanguage === 'English'
                      ? 'bg-brand-600 text-white border-brand-600 shadow-xs'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                  }`}
                >
                  <span>🇬🇧</span> English
                </button>
                <button
                  type="button"
                  onClick={() => handleLanguageChange('Hindi')}
                  className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    selectedLanguage === 'Hindi'
                      ? 'bg-amber-500 text-white border-amber-500 shadow-xs'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                  }`}
                >
                  <span>🇮🇳</span> हिन्दी (Hindi)
                </button>
              </div>

              {!hasHindiAvailable && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400 italic bg-slate-100 dark:bg-slate-800/60 p-2 rounded-lg border border-slate-200/60 dark:border-slate-700/60">
                  ℹ️ {isHindi ? 'नोट: यह प्रश्न पत्र केवल अंग्रेज़ी में तैयार किया गया है। प्रश्न अंग्रेज़ी में प्रदर्शित होंगे।' : 'Note: This examination paper was prepared in English. Questions will appear in English.'}
                </p>
              )}
            </div>

            <label className="flex items-start gap-3 cursor-pointer select-none p-2 rounded-xl hover:bg-brand-50/50 dark:hover:bg-slate-800/50 transition-colors">
              <input
                type="checkbox"
                checked={hasAgreed}
                onChange={(e) => setHasAgreed(e.target.checked)}
                className="mt-0.5 h-4.5 w-4.5 rounded border-slate-300 text-brand-600 focus:ring-brand-500 cursor-pointer"
              />
              <span className="text-xs text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
                {isHindi
                  ? 'मैंने सभी परीक्षा निर्देशों को पढ़ और समझ लिया है। मैं परीक्षा शुरू करने के लिए सहमत हूँ।'
                  : 'I have read and understood all instructions. I confirm that I will not use any unfair means during this test.'}
              </span>
            </label>

            {questionItems.length === 0 && (
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-700 dark:text-amber-400 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-amber-500" />
                <span>
                  {isHindi
                    ? 'इस परीक्षा के प्रश्न सुपर एडमिन द्वारा संकलित किए जा रहे हैं। पब्लिश होते ही आप टेस्ट शुरू कर सकेंगे।'
                    : 'Questions for this mock test are currently being finalized in Super Admin. You can begin immediately once published.'}
                </span>
              </div>
            )}

            <Button
              variant="primary"
              size="lg"
              disabled={!hasAgreed || isUpcoming || isStartingExam}
              isLoading={isStartingExam}
              onClick={handleStartExam}
              className="w-full justify-center text-sm font-bold py-4 rounded-2xl shadow-xl shadow-brand-500/25 disabled:opacity-50 disabled:cursor-not-allowed transform active:scale-98 transition-all"
              leftIcon={<Play className="h-4 w-4 fill-current" />}
            >
              {isUpcoming 
                ? `⏳ ${isHindi ? 'परीक्षा प्रारंभ होगी' : 'Exam Starts In'} ${timeRemainingStr}` 
                : questionItems.length === 0
                ? (isHindi ? 'प्रश्न पत्र संकलन जारी है (0 प्रश्न)' : 'Paper In Preparation (0 Questions)')
                : test.isLive 
                ? (isHindi ? 'लाइव अरीना परीक्षा प्रारंभ करें' : 'Begin Live Arena Test') 
                : (isHindi ? 'मैं परीक्षा प्रारंभ करने के लिए तैयार हूँ' : 'I am Ready to Begin')}
            </Button>

            <Button
              variant="outline"
              size="md"
              onClick={() => {
                triggerHaptic('medium');
                const rawQs = (rawTest as any)?.questions || [];
                const exportQs = rawQs.map((q: any, idx: number) => ({
                  id: q.id || q._id || `q_${idx}`,
                  questionText: q.text || q.questionText || `Question ${idx + 1}`,
                  questionTextHi: q.textHi || q.questionTextHi,
                  options: q.options || [],
                  correctAnswer: q.correctOptionId || q.correctAnswer || null
                }));
                downloadOMRKitPDF(test.title, test.examName, test.totalQuestions, exportQs);
              }}
              className="w-full justify-center text-xs font-bold py-3 rounded-xl border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shadow-2xs"
              leftIcon={<FileText className="h-4 w-4 text-brand-600" />}
            >
              {isHindi ? '📄 ऑफलाइन OMR शीट व प्रश्न पुस्तिका डाउनलोड करें' : '📄 Download Offline OMR Kit & Booklet'}
            </Button>

            {/* 📲 1-Click WhatsApp Admit Card & Test Pass */}
            <button
              onClick={() => {
                triggerHaptic('medium');
                const rollNo = user?.rollNumber || (user?.id ? `EXM-2026-${user.id.slice(-6).toUpperCase()}` : 'EXM-2026-ONLINE');
                const admitCardText = `🎫 *EXAMLYN OFFICIAL EXAM PASS & ADMIT CARD*\n` +
                  `👤 *Candidate:* ${user?.name || 'Aspirant'}\n` +
                  `🆔 *Roll Number:* ${rollNo}\n` +
                  `📝 *Exam Paper:* ${test.title} (${test.examName || 'Competitive CBT'})\n` +
                  `⏱️ *Duration:* ${test.durationMinutes} Mins | Total Marks: ${test.totalMarks}\n` +
                  `──────────────────────────\n` +
                  `🔗 *Launch Test Link:* ${window.location.origin}/user/tests/${test.id}/instructions\n` +
                  `💡 *Tip:* Keep this message saved in WhatsApp to start your exam anytime!`;
                window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(admitCardText)}`, '_blank');
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-2xs"
            >
              <MessageCircle className="h-4 w-4 text-emerald-600" />
              <span>{isHindi ? '📲 एडमिट कार्ड व परीक्षा लिंक WhatsApp पर भेजें' : '📲 Send Admit Card & Exam Link to WhatsApp'}</span>
            </button>

            <p className="text-[10px] text-center text-slate-400 font-medium">
              ⚡ Test session is timed and auto-submits on completion.
            </p>
          </Card>

        </div>

      </div>

    </div>
  );
};
