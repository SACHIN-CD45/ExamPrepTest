import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  GraduationCap,
  Building2,
  Clock,
  Trophy,
  ShieldCheck,
  FileText,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  PlayCircle,
  BarChart3,
  Award,
  Zap,
  Users,
  Target,
  Sparkles,
  HelpCircle,
  AlertCircle,
  Download,
  Printer
} from 'lucide-react';
import { studentApi } from '../../../lib/api';
import { getExamEligibility } from '../../../lib/goalEngine';
import { useStore } from '../../../store/useStore';
import { Card, Badge, Button, ExamGridSkeleton } from '../../../components/ui';
import { triggerHaptic } from '../../../lib/utils';
import { getEntityTheme } from '../../../lib/themeEngine';
import { downloadQuestionPaperOnlyPDF, downloadOMRSheetOnlyPDF, type PDFLanguageMode } from '../../../lib/pdfExport';
import { PdfLanguagePickerModal } from '../../../components/common/PdfLanguagePickerModal';
import { SeoHead } from '../../../components/seo/SeoHead';

export const ExamDetailScreen: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { requireAuth, user, language } = useStore();
  const pdfLanguage: 'hi' | 'en' | 'bilingual' = language === 'hi' ? 'hi' : (language === 'en' ? 'en' : 'bilingual');
  const hasActivePass = user?.subscription?.status === 'active' || (user as any)?.isPro === true;

  const [activeTab, setActiveTab] = useState<'tests' | 'pattern' | 'syllabus' | 'cutoffs'>('tests');
  const [testTypeFilter, setTestTypeFilter] = useState<'all' | 'full_mock' | 'sectional' | 'pyq' | 'sample_paper'>('all');
  const [downloadingTestId, setDownloadingTestId] = useState<string | null>(null);
  const [pdfPrompt, setPdfPrompt] = useState<{ kind: 'paper' | 'omr'; testItem: any } | null>(null);

  const executeDownloadPaper = async (testItem: any, chosenLang: PDFLanguageMode) => {
    triggerHaptic('medium');
    const testId = testItem._id || testItem.id;
    setDownloadingTestId(testId);
    try {
      const fullTest = await studentApi.getTestById(testId, { includeAnswers: true });
      const testPosMarks = fullTest?.positiveMarks !== undefined ? Number(fullTest.positiveMarks) : (testItem.positiveMarks !== undefined ? Number(testItem.positiveMarks) : (exam?.positiveMarks !== undefined ? Number(exam.positiveMarks) : 1));
      const testNegMarks = fullTest?.negativeMarks !== undefined ? Number(fullTest.negativeMarks) : (testItem.negativeMarks !== undefined ? Number(testItem.negativeMarks) : (exam?.negativeMarks !== undefined ? Number(exam.negativeMarks) : 0));
      const testTotalMarks = fullTest?.totalMarks !== undefined ? Number(fullTest.totalMarks) : (testItem.totalMarks !== undefined ? Number(testItem.totalMarks) : undefined);
      const testDuration = fullTest?.duration || testItem.duration || 60;

      const qList = (fullTest?.questions || fullTest?.questionSnapshots || []).map((q: any, i: number) => ({
        id: q._id || String(i + 1),
        questionText: q.questionText || q.question || `Question ${i + 1}`,
        questionTextHi: q.questionTextHi,
        questionType: q.questionType || (q.options?.length ? 'single_choice' : 'subjective'),
        positiveMarks: q.positiveMarks !== undefined ? Number(q.positiveMarks) : (q.marks !== undefined ? Number(q.marks) : testPosMarks),
        negativeMarks: q.negativeMarks !== undefined ? Number(q.negativeMarks) : testNegMarks,
        subjectName: q.subjectName || q.subject || '',
        sectionName: q.sectionName || q.section || '',
        options: Array.isArray(q.options)
          ? q.options.map((opt: any, oIdx: number) => ({
              id: opt.id || String.fromCharCode(65 + oIdx),
              text: opt.text || String(opt),
              textHi: opt.textHi
            }))
          : Object.entries(q.options || {}).map(([k, v]) => ({ id: k, text: String(v) })),
        correctAnswer: q.correctAnswer || q.correct_option || null,
        explanation: q.explanation || '',
        explanationHi: q.explanationHi || ''
      }));

      downloadQuestionPaperOnlyPDF(
        testItem.title,
        exam?.name || exam?.title || 'Official Exam',
        testItem.totalQuestions || qList.length || 100,
        qList,
        {
          testId,
          language: chosenLang,
          positiveMarks: testPosMarks,
          negativeMarks: testNegMarks,
          totalMarks: testTotalMarks,
          duration: testDuration,
          bookletSet: 'A'
        }
      );
    } catch (err) {
      console.error('Failed to download paper:', err);
      downloadQuestionPaperOnlyPDF(
        testItem.title,
        exam?.name || exam?.title || 'Official Exam',
        testItem.totalQuestions || 100,
        [],
        {
          testId,
          language: chosenLang,
          positiveMarks: testItem.positiveMarks !== undefined ? Number(testItem.positiveMarks) : 1,
          negativeMarks: testItem.negativeMarks !== undefined ? Number(testItem.negativeMarks) : 0,
          totalMarks: testItem.totalMarks !== undefined ? Number(testItem.totalMarks) : undefined,
          duration: testItem.duration || 60,
          bookletSet: 'A'
        }
      );
    } finally {
      setDownloadingTestId(null);
    }
  };

  const handleDownloadPaper = (testItem: any) => {
    triggerHaptic('light');
    setPdfPrompt({ kind: 'paper', testItem });
  };

  const executeDownloadOMR = (testItem: any, chosenLang: PDFLanguageMode) => {
    triggerHaptic('medium');
    const testId = testItem._id || testItem.id;
    downloadOMRSheetOnlyPDF(
      testItem.title,
      exam?.name || exam?.title || 'Official Exam',
      testItem.totalQuestions || 100,
      {
        testId,
        language: chosenLang,
        positiveMarks: testItem.positiveMarks !== undefined ? Number(testItem.positiveMarks) : (exam?.positiveMarks !== undefined ? Number(exam.positiveMarks) : 1),
        negativeMarks: testItem.negativeMarks !== undefined ? Number(testItem.negativeMarks) : (exam?.negativeMarks !== undefined ? Number(exam.negativeMarks) : 0),
        totalMarks: testItem.totalMarks !== undefined ? Number(testItem.totalMarks) : undefined,
        bookletSet: 'A'
      }
    );
  };

  const handleDownloadOMR = (testItem: any) => {
    triggerHaptic('light');
    setPdfPrompt({ kind: 'omr', testItem });
  };

  // Fetch single exam details
  const { data: exam, isLoading: isExamLoading } = useQuery({
    queryKey: ['student-exam-detail', id],
    queryFn: () => (id ? studentApi.getExamById(id) : null),
    enabled: !!id,
    staleTime: 1000 * 60 * 5,
  });

  // Fetch tests for this exam
  const { data: tests = [], isLoading: isTestsLoading } = useQuery({
    queryKey: ['student-exam-tests', id],
    queryFn: () => (id ? studentApi.getTests({ examId: id }) : []),
    enabled: !!id,
    staleTime: 1000 * 60 * 2,
  });

  if (isExamLoading) {
    return (
      <div className="space-y-6 animate-fade-in max-w-6xl mx-auto pb-16">
        <div className="h-48 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
        <div className="h-12 w-96 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-36 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (!exam) {
    return (
      <div className="py-20 text-center space-y-4 max-w-md mx-auto">
        <GraduationCap className="h-12 w-12 text-slate-400 mx-auto" />
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Exam Not Found</h2>
        <p className="text-sm text-slate-500">The exam you are looking for does not exist.</p>
        <button
          onClick={() => navigate('/user/exams')}
          className="py-2.5 px-6 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-md"
        >
          Browse All Exams
        </button>
      </div>
    );
  }

  const theme = getEntityTheme(exam.name, exam.conductingBody);

  // Filter tests by type
  const filteredTests = tests.filter((t: any) => {
    if (testTypeFilter === 'all') return true;
    if (testTypeFilter === 'sample_paper') {
      return t.type === 'sample_paper' || t.type === 'model_paper' || t.type === 'board_paper' || t.isSamplePaper || /sample paper|model paper|मॉडल पेपर/i.test(t.title || '');
    }
    return t.type === testTypeFilter;
  });

  const handleStartTest = (testId: string, isFree: boolean) => {
    triggerHaptic('heavy');
    requireAuth(() => {
      if (!isFree && !hasActivePass) {
        navigate('/user/pass');
        return;
      }
      navigate(`/user/tests/${testId}/instructions`);
    });
  };

  return (
    <div className="space-y-6 sm:space-y-8 animate-fade-in max-w-6xl mx-auto pb-16">
      <SeoHead
        title={`${exam.name} Free Mock Tests, PYQs & Syllabus (2026–27) | Examlyn`}
        description={exam.description || `Practice timed ${exam.name} online CBT mock tests, previous year question papers, printable OMR booklets, and bilingual Hindi-English solutions on Examlyn.`}
        keywords={`${exam.name}, ${exam.name} free mock test, ${exam.name} test series, ${exam.name} previous year paper, ${exam.name} important questions 2027, Examlyn`}
        canonicalUrl={`https://www.examlyn.in/user/exams/${exam._id || id}`}
        breadcrumbs={[
          { name: 'Home', url: '/' },
          { name: 'Exams & Boards', url: '/user/exams' },
          { name: exam.name, url: `/user/exams/${exam._id || id}` }
        ]}
      />

      {/* ── BREADCRUMB & BACK BUTTON ── */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate('/user/exams')}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-brand-600 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Exam Directory</span>
        </button>

        <div className="flex items-center gap-2">
          <Link
            to={`/user/exams/${exam._id}/syllabus`}
            className="text-xs font-bold text-brand-600 dark:text-brand-400 hover:underline flex items-center gap-1"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Full Syllabus Breakdown</span>
            <ChevronRight className="h-3 w-3" />
          </Link>
        </div>
      </div>

      {/* ── EXAM HERO COMMAND BANNER ── */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0f1026] via-[#161743] to-[#0a0a1a] text-white p-6 sm:p-8 border border-brand-500/20 shadow-xl">
        <div className="absolute -top-20 -right-20 w-72 h-72 bg-brand-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 -left-20 w-72 h-72 bg-brand-600/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className={`p-2.5 rounded-2xl bg-white/10 border border-white/10 text-white shadow-md`}>
                <Building2 className="h-6 w-6 text-brand-400" />
              </div>
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-brand-500/20 text-brand-300 border border-brand-500/30">
                  {exam.conductingBody || 'National Recruitment Board'}
                </span>
                <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-white leading-tight mt-1">
                  {exam.name}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-extrabold">
                🎓 {getExamEligibility(exam)}
              </span>
              {exam.mode === 'offline_omr' ? (
                <span className="px-3 py-1 rounded-full bg-brand-600/20 text-slate-300 border border-brand-600/30 text-xs font-extrabold">
                  📝 Pen & Paper (OMR)
                </span>
              ) : exam.mode === 'hybrid' ? (
                <span className="px-3 py-1 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/30 text-xs font-extrabold">
                  🔄 Online CBT + Offline OMR
                </span>
              ) : (
                <span className="px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30 text-xs font-extrabold">
                  💻 Online CBT Mode
                </span>
              )}
            </div>
          </div>

          <p className="text-xs sm:text-sm text-brand-200/80 max-w-2xl leading-relaxed">
            {exam.description || 'Comprehensive exam test series designed as per official examination standards.'}
          </p>

          {/* Quick Specs Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 font-mono">
            <div className="p-3 rounded-2xl bg-white/5 backdrop-blur-sm border border-white/10 flex items-center gap-2.5">
              <Clock className="h-4 w-4 text-amber-400 shrink-0" />
              <div>
                <p className="text-[10px] text-brand-300 font-sans">Duration</p>
                <p className="text-xs font-bold text-white">{exam.duration || 60} Minutes</p>
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-white/5 backdrop-blur-sm border border-white/10 flex items-center gap-2.5">
              <Trophy className="h-4 w-4 text-amber-400 shrink-0" />
              <div>
                <p className="text-[10px] text-brand-300 font-sans">Total Marks</p>
                <p className="text-xs font-bold text-white">{exam.totalMarks || 200} Marks</p>
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-white/5 backdrop-blur-sm border border-white/10 flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
              <div>
                <p className="text-[10px] text-brand-300 font-sans">Marking</p>
                <p className="text-xs font-bold text-emerald-400">+{exam.positiveMarks || 2} / -{exam.negativeMarks || 0.5}</p>
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-white/5 backdrop-blur-sm border border-white/10 flex items-center gap-2.5">
              <FileText className="h-4 w-4 text-brand-400 shrink-0" />
              <div>
                <p className="text-[10px] text-brand-300 font-sans">Mock Tests</p>
                <p className="text-xs font-bold text-brand-300">{tests.length} Papers</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── INTERACTIVE NAVIGATION TABS (Strictly Obeying Super Admin enabledModules) ── */}
      <div className="flex items-center gap-1.5 border-b border-slate-200 dark:border-slate-800 pb-1 overflow-x-auto no-scrollbar">
        {(() => {
          const isModEnabled = (mod: any, fallback = true): boolean => {
            if (mod === undefined || mod === null) return fallback;
            if (typeof mod === 'boolean') return mod;
            if (typeof mod === 'object' && typeof mod.enabled === 'boolean') return mod.enabled;
            return fallback;
          };
          const rawMods = exam?.enabledModules;
          const showTests = isModEnabled(rawMods?.mockTests, true) || isModEnabled(rawMods?.testSeries, true);
          const showSyllabus = isModEnabled(rawMods?.syllabus, true);
          const showCutoffs = isModEnabled(rawMods?.analytics, true);

          const navList = [
            ...(showTests ? [{ id: 'tests' as const, label: `Test Series (${tests.length})`, icon: <FileText className="h-4 w-4" /> }] : []),
            { id: 'pattern' as const, label: 'Exam Pattern & Blueprint', icon: <ShieldCheck className="h-4 w-4" /> },
            ...(showSyllabus ? [{ id: 'syllabus' as const, label: 'Syllabus Breakdown', icon: <BookOpen className="h-4 w-4" /> }] : []),
            ...(showCutoffs ? [{ id: 'cutoffs' as const, label: 'Cutoff Trends', icon: <BarChart3 className="h-4 w-4" /> }] : []),
          ];

          return navList.map(tabItem => (
            <button
              key={tabItem.id}
              onClick={() => { triggerHaptic('light'); setActiveTab(tabItem.id); }}
              className={`px-4 py-2.5 rounded-2xl text-xs font-bold flex items-center gap-2 transition-all shrink-0 ${
                activeTab === tabItem.id
                  ? 'bg-brand-600 text-white shadow-md shadow-brand-500/20'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {tabItem.icon}
              <span>{tabItem.label}</span>
            </button>
          ));
        })()}
      </div>

      {/* ─────────────────────────────────────────────────────────────
          TAB 1: TEST SERIES PACKAGE & MOCKS
      ───────────────────────────────────────────────────────────── */}
      {activeTab === 'tests' && (
        <div className="space-y-4">
          {/* Filter Pills */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center bg-slate-100 dark:bg-slate-800/80 p-1 rounded-2xl text-xs font-bold">
              <button
                onClick={() => setTestTypeFilter('all')}
                className={`px-3 py-1.5 rounded-xl transition-all ${
                  testTypeFilter === 'all'
                    ? 'bg-white dark:bg-slate-700 text-brand-600 dark:text-brand-400 font-bold shadow-xs'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                All Tests ({tests.length})
              </button>
              <button
                onClick={() => setTestTypeFilter('full_mock')}
                className={`px-3 py-1.5 rounded-xl transition-all ${
                  testTypeFilter === 'full_mock'
                    ? 'bg-white dark:bg-slate-700 text-brand-600 dark:text-brand-400 font-bold shadow-xs'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                Full Mocks
              </button>
              <button
                onClick={() => setTestTypeFilter('sectional')}
                className={`px-3 py-1.5 rounded-xl transition-all ${
                  testTypeFilter === 'sectional'
                    ? 'bg-white dark:bg-slate-700 text-brand-600 dark:text-brand-400 font-bold shadow-xs'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                Sectionals
              </button>
              <button
                onClick={() => setTestTypeFilter('sample_paper')}
                className={`px-3 py-1.5 rounded-xl transition-all ${
                  testTypeFilter === 'sample_paper'
                    ? 'bg-white dark:bg-slate-700 text-brand-600 dark:text-brand-400 font-bold shadow-xs'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                📄 Sample Papers
              </button>
            </div>
          </div>

          {filteredTests.length === 0 ? (
            <div className="py-16 text-center bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl p-8 max-w-md mx-auto space-y-3">
              <FileText className="h-10 w-10 text-slate-400 mx-auto" />
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">No Tests Found</h3>
              <p className="text-xs text-slate-500">Mocks are being published for this exam series by SuperAdmin.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredTests.map((test: any, idx: number) => {
                const isFree = test.isFree || test.accessType === 'free';

                return (
                  <Card
                    key={test._id || test.id || idx}
                    hoverEffect
                    className="p-5 flex flex-col justify-between space-y-4 border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                            test.type === 'live' ? 'bg-rose-500/10 text-rose-500 border border-rose-500/20' :
                            test.type === 'full_mock' ? 'bg-blue-500/10 text-blue-600 border border-blue-500/20' :
                            'bg-slate-100 dark:bg-slate-800 text-slate-500'
                          }`}>
                            {test.type === 'live' ? '🔴 LIVE ARENA' : test.type?.replace('_', ' ') || 'MOCK'}
                          </span>
                          {test.mode === 'offline_omr' ? (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-brand-600/10 text-brand-700 dark:text-brand-400 border border-brand-600/20">
                              📝 OMR
                            </span>
                          ) : test.mode === 'hybrid' ? (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20">
                              🔄 Hybrid
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                              💻 CBT
                            </span>
                          )}
                        </div>

                        {isFree ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                            FREE MOCK
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 border border-amber-500/20">
                            PRO PASS
                          </span>
                        )}
                      </div>

                      <div>
                        <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug">
                          {test.title}
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                          {test.description || 'Full standard simulation with detailed bilingual solutions.'}
                        </p>
                      </div>

                      {/* Specs Row */}
                      <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-850 text-center font-mono">
                        <div>
                          <p className="text-[9px] text-slate-400 font-sans font-bold">Duration</p>
                          <p className="text-xs font-bold text-slate-800 dark:text-slate-200 mt-0.5">{test.duration || 60}m</p>
                        </div>
                        <div>
                          <p className="text-[9px] text-slate-400 font-sans font-bold">Questions</p>
                          <p className="text-xs font-bold text-slate-800 dark:text-slate-200 mt-0.5">
                            {test.totalQuestions || test.questionSnapshots?.length || test.questionIds?.length || 100} Qs
                          </p>
                        </div>
                        <div>
                          <p className="text-[9px] text-slate-400 font-sans font-bold">Marks</p>
                          <p className="text-xs font-bold text-slate-800 dark:text-slate-200 mt-0.5">{test.totalMarks || 200}</p>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <button
                        onClick={() => handleStartTest(test._id || test.id, isFree)}
                        className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-xs active:scale-98 cursor-pointer ${
                          isFree
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-500/20'
                            : 'bg-brand-600 hover:bg-brand-700 text-white shadow-brand-500/20'
                        }`}
                      >
                        <PlayCircle className="h-4 w-4" />
                        <span>{isFree ? 'Attempt Free Mock' : 'Start Mock Test'}</span>
                      </button>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => handleDownloadPaper(test)}
                          disabled={downloadingTestId === (test._id || test.id)}
                          className="py-1.5 px-2 rounded-xl text-[11px] font-bold border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                        >
                          <Download className="h-3.5 w-3.5 text-brand-600" />
                          <span>{downloadingTestId === (test._id || test.id) ? 'Generating...' : 'Paper (PDF)'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDownloadOMR(test)}
                          className="py-1.5 px-2 rounded-xl text-[11px] font-bold border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                        >
                          <Printer className="h-3.5 w-3.5 text-emerald-600" />
                          <span>OMR Sheet</span>
                        </button>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          TAB 2: EXAM PATTERN & BLUEPRINT
      ───────────────────────────────────────────────────────────── */}
      {activeTab === 'pattern' && (
        <div className="space-y-5">
          <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-4">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-5 w-5 text-brand-600" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Computer Based Test (CBT) Scheme</h3>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-4">Section / Subject</th>
                    <th className="py-3 px-4">Questions</th>
                    <th className="py-3 px-4">Max Marks</th>
                    <th className="py-3 px-4">Time Allocated</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {exam.sections && exam.sections.length > 0 ? (
                    exam.sections.map((sec: any, idx: number) => (
                      <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-850/50">
                        <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">{sec.name}</td>
                        <td className="py-3 px-4 font-mono font-bold text-slate-700 dark:text-slate-300">{sec.questionsCount || 25} Qs</td>
                        <td className="py-3 px-4 font-mono font-bold text-brand-600 dark:text-brand-400">{sec.marks || 50} Marks</td>
                        <td className="py-3 px-4 text-slate-500">Composite {exam.duration || 60}m</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-xs text-slate-400">
                        Official sectional pattern and marking breakdown will be published as per notification.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Marking Scheme Callout */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3">
              <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-xs">
                <p className="font-extrabold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4" /> Correct Answer
                </p>
                <p className="text-emerald-600/90 dark:text-emerald-400 mt-1 font-mono font-bold">
                  +{exam.positiveMarks || 2} Marks awarded per correct answer
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-xs">
                <p className="font-extrabold text-rose-700 dark:text-rose-300 flex items-center gap-1.5">
                  <AlertCircle className="h-4 w-4" /> Negative Marking
                </p>
                <p className="text-rose-600/90 dark:text-rose-400 mt-1 font-mono font-bold">
                  -{exam.negativeMarks || 0.5} Marks deducted for every wrong answer
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          TAB 3: SYLLABUS BREAKDOWN
      ───────────────────────────────────────────────────────────── */}
      {activeTab === 'syllabus' && (
        <div className="space-y-4">
          <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Official Syllabus Overview</h3>
                <p className="text-xs text-slate-500">Core subjects tested in {exam.name}</p>
              </div>
              <Link
                to={`/user/exams/${exam._id}/syllabus`}
                className="py-2 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold flex items-center gap-1 shadow-xs"
              >
                <span>Full Chapter Breakdown</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {exam.subjectIds && exam.subjectIds.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {exam.subjectIds.map((sub: any, idx: number) => (
                  <div key={idx} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-850/80 border border-slate-200/60 dark:border-slate-800 space-y-1">
                    <h4 className="text-xs font-bold text-slate-900 dark:text-white">{sub.name || sub}</h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Core syllabus subject verified from examination standards.</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-12 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                No subjects mapped to this exam yet in Admin Panel.
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          TAB 4: CUTOFF TRENDS & SAFE SCORES
      ───────────────────────────────────────────────────────────── */}
      {activeTab === 'cutoffs' && (
        <div className="space-y-4">
          <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-4">
            <div className="flex items-center gap-2.5">
              <Trophy className="h-5 w-5 text-amber-500" />
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Previous Year Cutoff Marks & Safe Score</h3>
                <p className="text-xs text-slate-500">Benchmark your mock performance against national qualifiers</p>
              </div>
            </div>

            <div className="py-12 text-center space-y-2 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
              <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                Official Cutoff Benchmarks will be updated dynamically based on live candidate attempts.
              </p>
              <p className="text-[11px] text-slate-400">
                Historical cutoff percentiles are calibrated against actual test score distributions.
              </p>
            </div>
          </div>
        </div>
      )}

      <PdfLanguagePickerModal
        isOpen={Boolean(pdfPrompt)}
        title={pdfPrompt?.kind === 'omr' ? 'Download OMR Sheet Language' : 'Download Question Paper Language'}
        defaultLanguage={pdfLanguage}
        onClose={() => setPdfPrompt(null)}
        onSelect={(chosenLang) => {
          const current = pdfPrompt;
          setPdfPrompt(null);
          if (!current) return;
          if (current.kind === 'omr') executeDownloadOMR(current.testItem, chosenLang);
          else executeDownloadPaper(current.testItem, chosenLang);
        }}
      />

    </div>
  );
};
