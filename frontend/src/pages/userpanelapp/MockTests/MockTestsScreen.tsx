import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { 
  FileText, 
  Clock, 
  HelpCircle, 
  Trophy, 
  Search, 
  Sparkles, 
  Play,
  Radio,
  BookOpen,
  Layers,
  ArrowRight,
  Users,
  Flame,
  CheckCircle2,
  BarChart3,
  Zap,
  Building2,
  FolderTree,
  Target,
  ShieldCheck,
  Lock,
  Unlock,
  Camera,
  Download,
  Printer,
  Loader2
} from 'lucide-react';
import { useStore } from '../../../store/useStore';
import { Card, Badge, Button, Tabs, TestGridSkeleton } from '../../../components/ui';
import { formatNumber, triggerHaptic, cn } from '../../../lib/utils';
import { studentApi } from '../../../lib/api';
import { getEntityTheme } from '../../../lib/themeEngine';
import { downloadOMRKitPDF, downloadQuestionPaperOnlyPDF, downloadOMRSheetOnlyPDF } from '../../../lib/pdfExport';
import { SeoHead } from '../../../components/seo/SeoHead';
import { isGoalMatch } from '../../../lib/goalEngine';
import { TeacherKitModal } from '../../../components/Teacher/TeacherKitModal';
import { CustomTopicTestModal } from '../../../components/Practice/CustomTopicTestModal';
import { PdfLanguagePickerModal } from '../../../components/common/PdfLanguagePickerModal';
import type { PDFLanguageMode } from '../../../lib/pdfExport';

export const MockTestsScreen: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const urlExamFilter = searchParams.get('exam');

  const { user, isAuthenticated, requireAuth, targetGoal, startTest, attempts: storeAttempts, language } = useStore();
  const pdfLanguage: 'hi' | 'en' | 'bilingual' = language === 'hi' ? 'hi' : (language === 'en' ? 'en' : 'bilingual');
  const hasActivePass = user?.subscription?.status === 'pro' || user?.subscription?.status === 'active' || (user as any)?.isPro === true;

  const [selectedExamId, setSelectedExamId] = useState<string>(urlExamFilter || 'all');
  const [filterByGoal, setFilterByGoal] = useState<boolean>(targetGoal?.examId !== 'all');
  const [activeTypeTab, setActiveTypeTab] = useState<string>('all');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('all');
  const [selectedTopic, setSelectedTopic] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [paywallModalTest, setPaywallModalTest] = useState<any>(null);
  const [showTeacherKitModal, setShowTeacherKitModal] = useState(false);
  const [showCustomTopicModal, setShowCustomTopicModal] = useState(false);
  const [teacherKitTestId, setTeacherKitTestId] = useState<string | undefined>(undefined);
  const [isGeneratingDrill, setIsGeneratingDrill] = useState(false);
  const [downloadingTestId, setDownloadingTestId] = useState<string | null>(null);
  const [pdfPrompt, setPdfPrompt] = useState<{ kind: 'paper' | 'omr'; testItem: any } | null>(null);

  const executeDownloadQuestionPaper = async (testItem: any, chosenLang: PDFLanguageMode) => {
    triggerHaptic('medium');
    const testId = testItem._id || testItem.id;
    setDownloadingTestId(testId);
    try {
      const fullTest = await studentApi.getTestById(testId, { includeAnswers: true });
      const rawQuestions = fullTest?.questions || [];
      const testPosMarks = fullTest?.positiveMarks !== undefined ? Number(fullTest.positiveMarks) : (testItem.positiveMarks !== undefined ? Number(testItem.positiveMarks) : 1);
      const testNegMarks = fullTest?.negativeMarks !== undefined ? Number(fullTest.negativeMarks) : (testItem.negativeMarks !== undefined ? Number(testItem.negativeMarks) : 0);
      const testTotalMarks = fullTest?.totalMarks !== undefined ? Number(fullTest.totalMarks) : (testItem.totalMarks !== undefined ? Number(testItem.totalMarks) : undefined);
      const testDuration = fullTest?.duration || testItem.duration || 60;

      const qList = rawQuestions.map((q: any) => ({
        id: q._id || q.id,
        questionText: q.questionText || q.question || '',
        questionTextHi: q.questionTextHi,
        questionType: q.questionType || (q.options?.length ? 'single_choice' : 'subjective'),
        positiveMarks: q.positiveMarks !== undefined ? Number(q.positiveMarks) : (q.marks !== undefined ? Number(q.marks) : testPosMarks),
        negativeMarks: q.negativeMarks !== undefined ? Number(q.negativeMarks) : testNegMarks,
        subjectName: q.subjectName || q.subject || '',
        sectionName: q.sectionName || q.section || '',
        columnA: q.columnA,
        columnB: q.columnB,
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
        testItem.examName || fullTest?.examId?.name || 'Official Exam',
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
        testItem.examName || 'Official Exam',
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

  const handleDownloadQuestionPaper = (testItem: any) => {
    triggerHaptic('light');
    setPdfPrompt({ kind: 'paper', testItem });
  };

  const executeDownloadOMR = (testItem: any, chosenLang: PDFLanguageMode) => {
    triggerHaptic('medium');
    const testId = testItem._id || testItem.id;
    downloadOMRSheetOnlyPDF(
      testItem.title,
      testItem.examName || 'Official Exam',
      testItem.totalQuestions || 100,
      {
        testId,
        language: chosenLang,
        positiveMarks: testItem.positiveMarks !== undefined ? Number(testItem.positiveMarks) : 1,
        negativeMarks: testItem.negativeMarks !== undefined ? Number(testItem.negativeMarks) : 0,
        totalMarks: testItem.totalMarks !== undefined ? Number(testItem.totalMarks) : undefined,
        bookletSet: 'A'
      }
    );
  };

  const handleDownloadOMR = (testItem: any) => {
    triggerHaptic('light');
    setPdfPrompt({ kind: 'omr', testItem });
  };

  // Auto-activate URL search parameters on mount or change
  useEffect(() => {
    const urlSubject = searchParams.get('subject');
    const urlTopic = searchParams.get('topic');
    const urlChapter = searchParams.get('chapter');
    const urlType = searchParams.get('type');
    const urlExam = searchParams.get('exam');
    const urlSearch = searchParams.get('search') || searchParams.get('q');

    if (urlSearch) {
      setSearchQuery(decodeURIComponent(urlSearch));
      setFilterByGoal(false);
    }
    if (urlExam) {
      setSelectedExamId(urlExam);
      setFilterByGoal(false);
    }
    if (urlSubject) setSelectedSubjectId(urlSubject);
    if (urlTopic) setSelectedTopic(decodeURIComponent(urlTopic));
    else if (urlChapter) setSelectedTopic(decodeURIComponent(urlChapter));
    if (urlType) setActiveTypeTab(urlType);
  }, [searchParams]);

  // Auto-activate goal filtering when active target goal changes
  useEffect(() => {
    if (targetGoal && targetGoal.examId !== 'all' && !searchParams.get('exam')) {
      setFilterByGoal(true);
      setSelectedExamId('all');
    }
  }, [targetGoal?.examId, targetGoal?.examName, searchParams]);

  // ── LIVE MONGODB QUERIES ──
  const { data: serverTests = [], isLoading: isTestsLoading } = useQuery({
    queryKey: ['student-tests'],
    queryFn: () => studentApi.getTests(),
    staleTime: 1000 * 30,
  });

  const { data: serverSubjects = [] } = useQuery({
    queryKey: ['student-subjects'],
    queryFn: () => studentApi.getSubjects(),
    staleTime: 1000 * 60 * 5,
  });

  const { data: serverAttempts = [] } = useQuery({
    queryKey: ['student-my-attempts-list', user?.id, isAuthenticated],
    queryFn: () => studentApi.getMyAttempts(user?.id),
    enabled: Boolean(isAuthenticated && user?.id),
    staleTime: 1000 * 30,
  });

  // Map testId -> latest completed attempt (merges server MongoDB attempts + local store attempts)
  const latestAttemptByTestId = useMemo(() => {
    const map = new Map<string, any>();
    const all = [...(Array.isArray(storeAttempts) ? storeAttempts : []), ...(Array.isArray(serverAttempts) ? serverAttempts : [])];
    for (const a of all) {
      const tid = String(a?.testId?._id || a?.testId || '');
      if (!tid) continue;
      const existing = map.get(tid);
      const aTime = new Date(a?.submittedAt || a?.createdAt || 0).getTime();
      const eTime = existing ? new Date(existing?.submittedAt || existing?.createdAt || 0).getTime() : -1;
      if (!existing || aTime >= eTime) {
        map.set(tid, a);
      }
    }
    return map;
  }, [serverAttempts, storeAttempts]);

  const { data: serverExams = [] } = useQuery({
    queryKey: ['student-exams'],
    queryFn: () => studentApi.getExams(),
    staleTime: 1000 * 60 * 5,
  });

  // Query live 3-tier hierarchy to get real chapters and topics for active subject
  const { data: dynamicSubjectsWithTopics = [] } = useQuery({
    queryKey: ['dynamic-subjects-topics-mocks', selectedExamId, targetGoal?.examId, targetGoal?.examName],
    queryFn: () => studentApi.getSubjectsWithTopics(
      selectedExamId !== 'all' ? selectedExamId : (targetGoal?.examId !== 'all' ? targetGoal.examId : 'all'),
      selectedExamId !== 'all' ? undefined : (targetGoal?.examName || undefined)
    ),
    staleTime: 1000 * 60 * 5,
  });

  const isExamSelected = selectedExamId !== 'all';
  const isGoalActive = Boolean(filterByGoal && targetGoal && targetGoal.examId !== 'all');
  const effectiveSubjects = useMemo(() => {
    // If an exam or target goal is active, respect dynamic subjects for this exam, or fallback to serverSubjects
    if (isExamSelected || isGoalActive) {
      if (dynamicSubjectsWithTopics && dynamicSubjectsWithTopics.length > 0) {
        return dynamicSubjectsWithTopics;
      }
    }
    // If no specific exam is selected, only show subjects that actually belong to available tests
    if (serverSubjects && serverSubjects.length > 0 && serverTests && serverTests.length > 0) {
      const activeSubjectIds = new Set(
        serverTests.map((t: any) => String(t.subjectId?._id || t.subjectId || t.subjectName || ''))
      );
      const filtered = serverSubjects.filter((s: any) => 
        activeSubjectIds.has(String(s._id)) || activeSubjectIds.has(String(s.name))
      );
      if (filtered.length > 0) return filtered;
    }
    return serverSubjects || [];
  }, [isExamSelected, isGoalActive, dynamicSubjectsWithTopics, serverSubjects, serverTests]);

  const activeSubjectObj = dynamicSubjectsWithTopics.find(
    (s: any) => s._id === selectedSubjectId || s.id === selectedSubjectId || s.name === selectedSubjectId
  );
  
  const subjectTopics: string[] = [];
  if (activeSubjectObj) {
    (activeSubjectObj.chapters || []).forEach((ch: any) => {
      (ch.topics || []).forEach((tp: any) => {
        const name = typeof tp === 'string' ? tp : tp.name;
        if (name && !subjectTopics.includes(name)) subjectTopics.push(name);
      });
    });
    (activeSubjectObj.directTopics || []).forEach((tp: any) => {
      const name = typeof tp === 'string' ? tp : tp.name;
      if (name && !subjectTopics.includes(name)) subjectTopics.push(name);
    });
  }

  // Instant 10-Question Topic Practice Drill Launcher
  const handleStartTopicDrill = async (topicName: string, subjectIdToUse?: string) => {
    triggerHaptic('heavy');
    requireAuth(async () => {
      try {
        setIsGeneratingDrill(true);
        const examIdToUse = selectedExamId !== 'all' ? selectedExamId : (targetGoal?.examId !== 'all' ? targetGoal.examId : undefined);
        const subIdToUse = subjectIdToUse && subjectIdToUse !== 'all' ? subjectIdToUse : (selectedSubjectId !== 'all' ? selectedSubjectId : undefined);
        
        const res = await studentApi.generatePracticeSession({
          examId: examIdToUse,
          subjectId: subIdToUse,
          topicId: topicName !== 'all' ? topicName : undefined,
          level: 2,
          questionCount: 10
        });

        const questionsList = res?.questions || [];
        if (questionsList.length === 0) {
          alert(`Preparing high-yield questions for "${topicName}"... You can also practice chapter drills from the Home tab.`);
          return;
        }

        const drillTest: any = {
          id: `drill_${Date.now()}`,
          title: `${topicName} - Targeted Practice Drill`,
          subtitle: `Instant 10-question practice test with step solutions for ${topicName}.`,
          examName: targetGoal?.examName || 'Competitive Examination',
          durationMinutes: 15,
          totalQuestions: questionsList.length,
          totalMarks: questionsList.length * 2,
          positiveMarks: 2,
          negativeMarks: 0.5,
          sections: [
            {
              id: 'sec_topic_drill',
              name: topicName,
              questionIds: questionsList.map((q: any, i: number) => q.id || q._id || `q_${i}`),
              positiveMarks: 2,
              negativeMarks: 0.5
            }
          ]
        };

        startTest(drillTest, questionsList);
        navigate(`/user/tests/${drillTest.id}/engine`);
      } catch (err: any) {
        console.error('Error starting topic drill:', err);
        alert('Could not start practice session. Please try again.');
      } finally {
        setIsGeneratingDrill(false);
      }
    });
  };

  // Map server tests to UI format & DEDUPLICATE BY UNIQUE ID (Preserves all mocks across exams)
  const rawMappedTests = serverTests.length > 0 ? serverTests.map((t: any) => {
    const rawDesc = String(t.description || '').trim();
    const isRawFileDesc = !rawDesc || rawDesc.includes('imported from') || rawDesc.toLowerCase().includes('.json') || rawDesc.length < 25;
    const examLabel = t.examId?.name || t.examName || 'Official Examination';
    const cleanSubtitle = !isRawFileDesc
      ? rawDesc
      : `${examLabel} full syllabus mock test with step-by-step analytical solutions and all-India percentile ranking.`;

    const isFullTest = t.type === 'full_mock' || t.type === 'mock' || t.type === 'full';
    const displayTopic = isFullTest ? '' : (t.topic || '');

    return {
      id: t._id || t.id,
      title: t.title,
      subtitle: cleanSubtitle,
      examId: t.examId?._id || t.examId || null,
      examName: examLabel,
      subjectId: t.subjectId?._id || t.subjectId || null,
      subjectName: t.subjectId?.name || t.subjectName || null,
      sections: Array.isArray(t.sections) ? t.sections : [],
      topic: displayTopic,
      difficulty: t.difficulty || 'medium',
    type: t.type || 'full_mock',
    mode: t.mode || 'hybrid',
    isLive: Boolean(t.isLive || t.status === 'live' || t.type === 'live' || t.type === 'live_test'),
    status: t.status || 'published',
    isPyq: Boolean(t.isPyq || t.isPYQ || t.type === 'pyq' || t.type === 'pyq_pattern'),
    isPYQ: Boolean(t.isPyq || t.isPYQ || t.type === 'pyq' || t.type === 'pyq_pattern'),
    year: t.year || null,
    shift: t.shift || '',
    liveStartDate: t.liveStartDate || t.startAt || null,
    liveEndDate: t.liveEndDate || t.endAt || null,
    durationMinutes: t.duration ? Number(t.duration) : 60,
    totalQuestions: t.questionIds?.length || (t.questionSnapshots?.length || t.totalQuestions || 100),
    totalMarks: t.totalMarks !== undefined && t.totalMarks !== null ? Number(t.totalMarks) : 200,
    positiveMarks: t.positiveMarks !== undefined && t.positiveMarks !== null ? Number(t.positiveMarks) : 1,
    negativeMarks: t.negativeMarks !== undefined && t.negativeMarks !== null ? Number(t.negativeMarks) : 0,
    attemptsCount: t.attemptsCount || 0,
    isFree: t.isFree === true || t.accessType === 'free',
    requiresPass: t.isFree === true || t.accessType === 'free' ? false : true,
    rawTest: t,
  };
}) : [];

  // Deduplicate tests strictly by Unique ID
  const seenIds = new Set<string>();
  const tests = rawMappedTests.filter((t: any) => {
    const testId = String(t.id || '');
    if (!testId || seenIds.has(testId)) return false;
    seenIds.add(testId);
    return true;
  });

  // Check if current active goal has any matching tests
  const hasGoalMatches = useMemo(() => {
    if (!targetGoal || targetGoal.examId === 'all') return true;
    return tests.some((t: any) => isGoalMatch(targetGoal, t));
  }, [tests, targetGoal]);

  // Extract available distinct topics for quick pills
  const availableTopics = Array.from(
    new Set(
      tests
        .filter((t: any) => selectedSubjectId === 'all' || t.subjectId === selectedSubjectId || t.subjectName === selectedSubjectId)
        .map((t: any) => t.topic)
        .filter(Boolean)
    )
  );

  // ── INTELLIGENT SUBJECT SYNONYM MAP (Handles Math, Mathematics, Quant, Ganit, etc.) ──
  const SUBJECT_SYNONYMS: Record<string, string[]> = {
    mathematics: ['math', 'maths', 'mathematics', 'quantitative', 'quant', 'numerical', 'arithmetic', 'algebra', 'geometry', 'calculus', 'trigonometry', 'ganit', 'अंकगणित', 'गणित', 'बीजगणित', 'त्रिकोणमिति'],
    reasoning: ['reasoning', 'logical reasoning', 'general intelligence', 'mental ability', 'tarkshakti', 'analytical', 'non-verbal', 'verbal reasoning', 'रीजनिंग', 'तर्कशक्ति', 'मानसिक योग्यता'],
    science: ['science', 'general science', 'vigyan', 'विज्ञान', 'physics', 'chemistry', 'biology', 'botany', 'zoology', 'भौतिकी', 'रसायन', 'जीव विज्ञान', 'प्राकृतिक विज्ञान'],
    english: ['english', 'english language', 'general english', 'comprehension', 'verbal ability', 'grammar', 'अंग्रेजी', 'अंग्रेज़ी'],
    hindi: ['hindi', 'hindi language', 'general hindi', 'हिंदी', 'हिन्दी', 'व्याकरण', 'साहित्य'],
    general_awareness: ['gk', 'general knowledge', 'general awareness', 'general studies', 'current affairs', 'samanya gyan', 'samanya adhyayan', 'सामान्य ज्ञान', 'सामान्य अध्ययन', 'समसामयिकी'],
    social_science: ['social science', 'social studies', 'samajik vigyan', 'सामाजिक विज्ञान', 'history', 'geography', 'polity', 'economics', 'civics', 'इतिहास', 'भूगोल', 'नागरिक शास्त्र', 'अर्थशास्त्र']
  };

  const isSubjectEquivalent = (testValue: string, targetValue: string): boolean => {
    if (!testValue || !targetValue) return false;
    const a = testValue.toLowerCase().trim();
    const b = targetValue.toLowerCase().trim();
    if (a === b || a.includes(b) || b.includes(a)) return true;

    // Check synonym groups
    for (const group of Object.values(SUBJECT_SYNONYMS)) {
      const targetMatches = group.some(term => b.includes(term) || term.includes(b));
      if (targetMatches) {
        const testMatches = group.some(term => a.includes(term) || term.includes(a));
        if (testMatches) return true;
      }
    }
    return false;
  };

  // ── FILTERING PIPELINE ──
  const filteredTests = tests.filter((test: any) => {
    // 1. Daily Quiz strictly isolated to Current Affairs & Daily Habit section
    if (test.type === 'daily_quiz' || test.type === 'quiz' || test.isDailyQuiz) {
      return false;
    }

    const isSubjectFiltered = selectedSubjectId !== 'all';
    const targetSub = selectedSubjectId.toLowerCase().trim();
    const testSubId = String(test.subjectId || '').toLowerCase().trim();
    const testSubName = String(test.subjectName || '').toLowerCase().trim();
    const testTitle = String(test.title || '').toLowerCase().trim();

    const activeSubObj = effectiveSubjects.find(
      (s: any) => String(s._id || s.id) === selectedSubjectId || String(s.name || '').toLowerCase() === targetSub || String(s.slug || '').toLowerCase() === targetSub
    );
    const targetSubName = (activeSubObj?.name || activeSubObj?.slug || selectedSubjectId).toLowerCase().trim();

    // Check if test has a section matching the active subject
    const hasSectionMatch = Array.isArray(test.sections) && test.sections.some((sec: any) => {
      const secSubId = String(sec.subjectId?._id || sec.subjectId || '').toLowerCase().trim();
      const secName = String(sec.name || sec.title || '').toLowerCase().trim();
      return (
        secSubId === targetSub ||
        isSubjectEquivalent(secName, targetSub) ||
        (targetSubName && isSubjectEquivalent(secName, targetSubName))
      );
    });

    const matchesThisSubject = !isSubjectFiltered || (
      testSubId === targetSub ||
      isSubjectEquivalent(testSubName, targetSub) ||
      isSubjectEquivalent(testSubName, targetSubName) ||
      isSubjectEquivalent(testTitle, targetSub) ||
      isSubjectEquivalent(testTitle, targetSubName) ||
      hasSectionMatch
    );

    // Subject Filter Guard
    if (isSubjectFiltered && !matchesThisSubject) {
      return false;
    }

    // Strict Goal Filter: NEVER leak SSC/Police tests when Class 10th (or any specific goal) is selected!
    if (filterByGoal && targetGoal && targetGoal.examId !== 'all') {
      if (!isGoalMatch(targetGoal, test)) return false;
    }

    // Exam Filter
    if (selectedExamId !== 'all') {
      const tExamId = test.examId?._id || test.examId;
      const isIdMatch = String(tExamId) === String(selectedExamId);
      const isNameMatch = test.examName && (
        test.examName.toLowerCase().includes(selectedExamId.toLowerCase()) ||
        selectedExamId.toLowerCase().includes(test.examName.toLowerCase())
      );
      if (!isIdMatch && !isNameMatch) {
        return false;
      }
    }

    // Search query filter
    const matchesSearch = 
      test.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      test.examName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (test.topic && test.topic.toLowerCase().includes(searchQuery.toLowerCase()));

    if (!matchesSearch) return false;

    // Mode filter if selected
    if (activeTypeTab === 'online_cbt') {
      if (test.mode && test.mode !== 'online_cbt' && test.mode !== 'hybrid') return false;
    }
    if (activeTypeTab === 'offline_omr') {
      if (test.mode && test.mode !== 'offline_omr' && test.mode !== 'hybrid') return false;
    }

    // Type Tab filter - When a subject is selected, be permissive so mock tests for that subject are visible
    if (activeTypeTab === 'live' && !test.isLive && test.type !== 'live' && test.type !== 'live_test') return false;
    if (activeTypeTab === 'sample_paper') {
      const isSample = test.type === 'sample_paper' || test.type === 'model_paper' || test.type === 'board_paper' || test.isSamplePaper || /sample paper|model paper|मॉडल पेपर|बोर्ड मॉडल/i.test(test.title || '');
      if (!isSample) return false;
    }
    if (activeTypeTab === 'full_mock') {
      if (test.type !== 'full_mock' && test.type !== 'mock' && test.type !== 'full') return false;
    }
    if (activeTypeTab === 'sectional') {
      const isSecMatch = test.type === 'sectional' || test.type === 'subject_test' || test.type === 'subject' || hasSectionMatch;
      if (!isSecMatch) return false;
    }
    if (activeTypeTab === 'topic_wise' && !['topic_wise', 'topic_test', 'topic_drill', 'chapter_test', 'chapter_practice', 'practice', 'practice_set', 'practice_test', 'drill', 'topic'].includes(test.type)) {
      if (!isSubjectFiltered) return false;
    }
    if (activeTypeTab === 'pyq') {
      const isPyqMatch = test.type === 'pyq' || test.type === 'previous_year' || test.isPyq || test.isPYQ ||
        test.title?.toLowerCase().includes('pyq') ||
        test.title?.toLowerCase().includes('previous') ||
        test.title?.toLowerCase().includes('shift') ||
        test.title?.toLowerCase().includes('solved paper') ||
        test.title?.toLowerCase().includes('official paper');
      if (!isPyqMatch) return false;
    }

    // Topic Filter
    if (selectedTopic !== 'all') {
      const sTopic = selectedTopic.toLowerCase();
      const tTopic = (test.topic || '').toLowerCase();
      const tTitle = (test.title || '').toLowerCase();
      if (!tTopic.includes(sTopic) && !tTitle.includes(sTopic)) {
        return false;
      }
    }

    return true;
  });

  const handleStartTest = (test: any) => {
    triggerHaptic('heavy');
    requireAuth(() => {
      if (!test.isFree && !hasActivePass) {
        setPaywallModalTest(test);
        return;
      }
      navigate(`/user/tests/${test.id}/instructions`);
    });
  };

  // Pre-filter tests matching active goal / selected exam scope for accurate tab counts
  const scopedTests = useMemo(() => {
    return tests.filter((test: any) => {
      if (test.type === 'daily_quiz' || test.type === 'quiz' || test.isDailyQuiz) {
        return false;
      }
      if (filterByGoal && targetGoal && targetGoal.examId !== 'all') {
        if (!isGoalMatch(targetGoal, test)) return false;
      }
      if (selectedExamId !== 'all') {
        const tExamId = test.examId?._id || test.examId;
        const isIdMatch = String(tExamId) === String(selectedExamId);
        const isNameMatch = test.examName && (
          test.examName.toLowerCase().includes(selectedExamId.toLowerCase()) ||
          selectedExamId.toLowerCase().includes(test.examName.toLowerCase())
        );
        if (!isIdMatch && !isNameMatch) return false;
      }
      return true;
    });
  }, [tests, filterByGoal, targetGoal, selectedExamId]);

  const currentExam = useMemo(() => {
    if (selectedExamId !== 'all') {
      return serverExams.find((e: any) => String(e._id || e.id) === String(selectedExamId));
    }
    if (targetGoal && targetGoal.examId !== 'all') {
      return serverExams.find((e: any) => String(e._id || e.id) === String(targetGoal.examId) || e.name?.toLowerCase() === targetGoal.examName?.toLowerCase());
    }
    return null;
  }, [serverExams, selectedExamId, targetGoal]);

  const isModEnabled = (mod: any, fallback = true): boolean => {
    if (mod === undefined || mod === null) return fallback;
    if (typeof mod === 'boolean') return mod;
    if (typeof mod === 'object' && typeof mod.enabled === 'boolean') return mod.enabled;
    return fallback;
  };

  const rawMods = currentExam?.enabledModules;
  const examModules = useMemo(() => ({
    mockTests: isModEnabled(rawMods?.mockTests, true),
    testSeries: isModEnabled(rawMods?.testSeries, true),
    pyq: isModEnabled(rawMods?.pyq, true),
    topicPractice: isModEnabled(rawMods?.topicPractice, true) || isModEnabled(rawMods?.practice, true),
    liveTests: isModEnabled(rawMods?.liveTests, false),
  }), [rawMods]);

  const typeTabs = useMemo(() => {
    const tabs = [
      { id: 'all', label: `All Tests (${scopedTests.length})`, show: true },
      { id: 'sample_paper', label: `📄 Board Model Papers`, show: true },
      { id: 'online_cbt', label: `💻 Online CBT`, show: true },
      { id: 'offline_omr', label: `📝 Offline OMR Paper`, show: true },
      { id: 'full_mock', label: `🏆 Full Length Mocks`, show: examModules.mockTests || examModules.testSeries },
      { id: 'pyq', label: `📚 Past 10 Yrs PYQ Shifts`, show: examModules.pyq },
      { id: 'topic_wise', label: `🎯 Topic Drills`, show: examModules.topicPractice },
      { id: 'live', label: `🔴 Live Arena`, show: examModules.liveTests },
    ];
    return tabs.filter(t => t.show);
  }, [scopedTests.length, examModules]);

  return (
    <div className="space-y-6 pb-20">
      <SeoHead 
        title="Free Online Mock Tests & Test Series (2026–27) | SSC, RRB NTPC, Police & Boards | Examlyn"
        description="Attempt free online CBT mock tests, free test series, sectional drills, and printable OMR papers in Hindi & English for SSC CGL, RRB NTPC, Bihar Police, UP Police, MP Police, Banking & Class 10th–12th Boards."
        keywords="free mock test, free test series, RRB NTPC free mock test, SSC CGL free mock test, Bihar Police free mock test, UP Police mock test, Examlyn"
        canonicalUrl="https://www.examlyn.in/user/tests"
        breadcrumbs={[
          { name: 'Home', url: '/' },
          { name: 'Dashboard', url: '/user/home' },
          { name: 'Mock Test Series', url: '/user/tests' }
        ]}
      />
      
      {/* ─────────────────────────────────────────────────────────────
          1. HEADER & SEARCH BAR
      ───────────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20">
              Official CBT Engine
            </span>
            <span className="text-xs text-slate-500 font-bold">• Server-Authoritative Marking</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight mt-1">
            Exam Test Series & Chapter Mastery
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Verified CBT mock papers, topic-wise chapter drills, and All-India Live Arena with instant AIR ranking.
          </p>
        </div>

        {/* Actions Bar: Custom AI Topic Test + Search + Teacher Kit */}
        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          <button
            type="button"
            onClick={() => {
              triggerHaptic('medium');
              setShowCustomTopicModal(true);
            }}
            className="px-3.5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm cursor-pointer shrink-0"
          >
            <Sparkles className="w-4 h-4 text-amber-200" />
            <span>Custom Topic (50 Qs)</span>
          </button>

          {/* Coaching / Teacher Kit Button */}
          <button
            onClick={() => {
              triggerHaptic('medium');
              navigate('/user/omr-portal?tab=teacher');
            }}
            className="px-3.5 py-2.5 rounded-2xl bg-gradient-to-r from-brand-600 via-brand-600 to-brand-700 hover:from-brand-500 hover:to-brand-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-brand-500/20 cursor-pointer shrink-0"
          >
            <Building2 className="w-4 h-4 text-amber-300" />
            <span>Coaching OMR Arena 🖨️</span>
          </button>

          {/* Search */}
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search test name, exam..."
              className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 transition-all shadow-xs"
            />
          </div>
        </div>
      </div>

      {/* ── ACTIVE GOAL PERSONALIZATION BANNER ── */}
      {targetGoal && targetGoal.examId !== 'all' && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-brand-50/80 dark:bg-brand-950/40 border border-brand-200 dark:border-brand-800 text-xs shadow-xs">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-brand-500 shrink-0" />
            <div>
              <span className="text-slate-700 dark:text-slate-300">
                Aspirant Goal: <strong className="text-brand-700 dark:text-brand-300">{targetGoal.examName}</strong> ({targetGoal.state})
              </span>
            </div>
            {filterByGoal && hasGoalMatches && (
              <span className="px-2 py-0.5 rounded-full bg-brand-500/15 text-brand-600 dark:text-brand-400 font-bold text-[10px] border border-brand-500/20">
                Goal Filter Active
              </span>
            )}
            {filterByGoal && !hasGoalMatches && (
              <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 font-bold text-[10px] border border-amber-500/20">
                Strict Goal Filter · No papers published yet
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
            {filterByGoal ? 'Show All Exams 🌐' : `Filter for ${targetGoal.examName.split(' ')[0]} Only 🎯`}
          </button>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          2. EXAM TARGET SELECTION BAR
      ───────────────────────────────────────────────────────────── */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Building2 className="h-3.5 w-3.5 text-brand-500" />
            {filterByGoal && targetGoal && targetGoal.examId !== 'all' ? `${targetGoal.examName} Test Series` : 'Target Exam Series'}
          </span>
          {selectedExamId !== 'all' && (
            <button
              onClick={() => setSelectedExamId('all')}
              className="text-xs font-bold text-brand-600 dark:text-brand-400 hover:underline cursor-pointer"
            >
              Reset Selection
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          <button
            onClick={() => {
              triggerHaptic('light');
              setSelectedExamId('all');
            }}
            className={cn(
"px-4 py-2 rounded-xl text-xs font-bold shrink-0 transition-all border cursor-pointer",
              selectedExamId === 'all'
                ? "bg-brand-600 text-white border-brand-600 shadow-md shadow-brand-500/20"
                : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700"
            )}
          >
            {filterByGoal && targetGoal && targetGoal.examId !== 'all'
              ? `🎯 My Goal Tests (${filteredTests.length})`
              : `All Recruitment Exams (${tests.length})`}
          </button>

          {(filterByGoal && targetGoal && targetGoal.examId !== 'all'
            ? serverExams.filter((e: any) => {
                const isCurrentGoal = String(e._id) === String(targetGoal.examId) || e.name?.toLowerCase() === targetGoal.examName?.toLowerCase();
                if (isCurrentGoal) return false;
                const sameGroup = targetGoal.groupId && e.groupId && String(e.groupId) === String(targetGoal.groupId);
                const sameCategory = targetGoal.categoryId && Array.isArray(e.categoryIds) && e.categoryIds.some((cid: any) => String(cid?._id || cid) === String(targetGoal.categoryId));
                if (sameGroup || sameCategory) {
                  return isGoalMatch(targetGoal, e);
                }
                return false;
              })
            : serverExams
          ).map((exam: any) => {
            const count = tests.filter((t: any) => {
              const tExamId = t.examId?._id || t.examId;
              return String(tExamId) === String(exam._id) || (t.examName && t.examName.toLowerCase() === exam.name?.toLowerCase());
            }).length;
            const isSelected = selectedExamId === exam._id || selectedExamId === exam.name;
            return (
              <button
                key={exam._id}
                onClick={() => {
                  triggerHaptic('light');
                  setSelectedExamId(exam._id);
                }}
                className={cn(
"px-4 py-2 rounded-xl text-xs font-bold shrink-0 transition-all border flex items-center gap-2 cursor-pointer",
                  isSelected
                    ? "bg-brand-600 text-white border-brand-600 shadow-md shadow-brand-500/20 font-bold"
                    : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700"
                )}
              >
                <span>{exam.name}</span>
                <span className={cn(
"px-1.5 py-0.5 rounded text-[10px] font-extrabold",
                  isSelected ? "bg-white/20 text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-500"
                )}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          3. CATEGORY TABS & TOPIC DRILLS
      ───────────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {typeTabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                triggerHaptic('light');
                setActiveTypeTab(tab.id);
              }}
              className={cn(
"px-3.5 py-1.5 rounded-xl text-xs font-extrabold shrink-0 transition-all",
                activeTypeTab === tab.id
                  ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs"
                  : "bg-slate-100 dark:bg-slate-850 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Clear Filters */}
        {(selectedSubjectId !== 'all' || selectedTopic !== 'all' || searchQuery) && (
          <button
            onClick={() => {
              setSelectedSubjectId('all');
              setSelectedTopic('all');
              setSearchQuery('');
            }}
            className="text-xs font-bold text-rose-500 hover:underline shrink-0"
          >
            Reset All Filters
          </button>
        )}
      </div>

      {/* ─────────────────────────────────────────────────────────────
          4. SUBJECT FILTER PILLS
      ───────────────────────────────────────────────────────────── */}
      {effectiveSubjects.length > 0 && activeTypeTab !== 'live' && (
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          <span className="text-[11px] font-bold uppercase text-slate-400 shrink-0">Subject:</span>
          <button
            onClick={() => {
              setSelectedSubjectId('all');
              setSelectedTopic('all');
            }}
            className={cn(
"px-3 py-1 rounded-lg text-xs font-bold shrink-0 transition-all",
              selectedSubjectId === 'all'
                ? "bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20 font-bold"
                : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
            )}
          >
            All Subjects
          </button>
          {effectiveSubjects.map((sub: any) => {
            const subId = sub._id || sub.id;
            const isSelected = selectedSubjectId === subId || selectedSubjectId === sub.name;
            return (
              <button
                key={subId}
                onClick={() => {
                  triggerHaptic('light');
                  setSelectedSubjectId(subId);
                  setSelectedTopic('all');
                }}
                className={cn(
"px-3 py-1 rounded-lg text-xs font-bold shrink-0 transition-all",
                  isSelected
                    ? "bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20 font-bold"
                    : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
                )}
              >
                {sub.name}
              </button>
            );
          })}
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          4B. DYNAMIC TOPIC PILLS FOR ACTIVE SUBJECT (Atlas Live Sync)
      ───────────────────────────────────────────────────────────── */}
      {selectedSubjectId !== 'all' && subjectTopics.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 pt-1 bg-slate-50/70 dark:bg-slate-900/70 p-2 rounded-2xl border border-slate-200/60 dark:border-slate-800/60">
          <span className="text-[10px] font-bold uppercase text-brand-500 shrink-0 flex items-center gap-1 pl-1">
            <Target className="w-3 h-3" /> Topics:
          </span>
          <button
            onClick={() => {
              triggerHaptic('light');
              setSelectedTopic('all');
            }}
            className={cn(
"px-3 py-1 rounded-xl text-xs font-bold shrink-0 transition-all cursor-pointer",
              selectedTopic === 'all'
                ? "bg-brand-700 text-white font-bold shadow-xs"
                : "text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800"
            )}
          >
            All Topics ({subjectTopics.length})
          </button>
          {subjectTopics.map((tpName: string) => (
            <button
              key={tpName}
              onClick={() => {
                triggerHaptic('light');
                setSelectedTopic(tpName);
              }}
              className={cn(
"px-3 py-1 rounded-xl text-xs font-semibold shrink-0 transition-all border cursor-pointer",
                selectedTopic === tpName
                  ? "bg-brand-700 text-white border-brand-600 font-bold shadow-xs"
                  : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200/80 dark:border-slate-700 hover:border-brand-400"
              )}
            >
              {tpName}
            </button>
          ))}
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          4C. ACTIVE TOPIC PRACTICE DRILL CARD (ZERO DEAD ENDS)
      ───────────────────────────────────────────────────────────── */}
      {selectedTopic !== 'all' && (
        <Card className="p-5 sm:p-6 rounded-2xl bg-gradient-to-r from-brand-900 via-brand-950 to-slate-900 text-white border border-brand-500/30 shadow-xl space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-brand-500/20 text-brand-300 border border-brand-500/30 font-mono">
                  ⚡ INSTANT TOPIC MASTERY DRILL
                </span>
                {activeSubjectObj && (
                  <span className="text-xs text-brand-300 font-semibold">
                    Subject: {activeSubjectObj.name}
                  </span>
                )}
              </div>
              <h3 className="text-base sm:text-lg font-bold text-white">
                {selectedTopic} • Rapid 10-Question Drill
              </h3>
              <p className="text-xs text-brand-200/80 max-w-xl">
                Practice 10 targeted multiple-choice questions mapped to official examination patterns with step-by-step verified explanations.
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => handleStartTopicDrill(selectedTopic, selectedSubjectId)}
                disabled={isGeneratingDrill}
                className="px-5 py-3 rounded-2xl bg-gradient-to-r from-brand-500 to-brand-600 hover:from-brand-400 hover:to-brand-500 text-white font-bold text-xs shadow-lg shadow-brand-500/30 flex items-center gap-2 cursor-pointer transition-all active:scale-95 disabled:opacity-50"
              >
                <Zap className="w-4 h-4 fill-current" />
                <span>{isGeneratingDrill ? 'Generating Drill...' : 'Start 10Q Topic Drill ➔'}</span>
              </button>
              <button
                onClick={() => setSelectedTopic('all')}
                className="p-3 rounded-2xl border border-white/20 hover:bg-white/10 text-white/70 hover:text-white transition-all cursor-pointer text-xs"
                title="Clear Topic Filter"
              >
                ✕ Clear
              </button>
            </div>
          </div>
        </Card>
      )}

      {/* ─────────────────────────────────────────────────────────────
          5. MOCK TESTS GRID (PURE DATABASE DRIVEN)
      ───────────────────────────────────────────────────────────── */}
      {isTestsLoading && tests.length === 0 ? (
        <TestGridSkeleton count={6} />
      ) : filteredTests.length === 0 ? (
        selectedTopic !== 'all' ? (
          <div className="py-12 text-center bg-white dark:bg-slate-900 border border-brand-500/30 rounded-2xl p-8 max-w-lg mx-auto space-y-4 shadow-sm">
            <div className="h-12 w-12 rounded-2xl bg-brand-500/10 text-brand-600 flex items-center justify-center mx-auto">
              <Zap className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                Interactive Drill Available for "{selectedTopic}"
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Full-length test papers for this individual sub-topic are being aggregated. You can immediately launch an active 10-Question MCQ Drill right now!
              </p>
            </div>
            <div className="flex items-center justify-center gap-3 pt-2">
              <Button
                variant="primary"
                size="md"
                isLoading={isGeneratingDrill}
                onClick={() => handleStartTopicDrill(selectedTopic, selectedSubjectId)}
                leftIcon={<Zap className="w-4 h-4" />}
              >
                Start 10Q Topic Drill Now ➔
              </Button>
              <Button
                variant="outline"
                size="md"
                onClick={() => setSelectedTopic('all')}
              >
                View All Tests
              </Button>
            </div>
          </div>
        ) : (
          <div className="py-16 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 max-w-md mx-auto space-y-4 shadow-xs">
            <div className="h-12 w-12 rounded-2xl bg-brand-500/10 text-brand-600 flex items-center justify-center mx-auto">
              <Sparkles className="h-6 w-6 text-brand-500" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                🚀 Coming Soon: {activeTypeTab === 'topic_wise' ? 'Topic Practice Drills' : activeTypeTab === 'sectional' ? 'Sectional Mock Tests' : 'Mock Tests'} for {filterByGoal && targetGoal?.examId !== 'all' ? targetGoal.examName : 'Selected Exam'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                Content is actively being curated and will be published shortly via Super Admin. You can also generate an instant dynamic practice drill or explore full CBT mock papers.
              </p>
            </div>
            <div className="flex items-center justify-center gap-2 pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setFilterByGoal(false);
                  setSelectedExamId('all');
                  setSelectedSubjectId('all');
                  setSelectedTopic('all');
                  setSearchQuery('');
                  setActiveTypeTab('all');
                }}
              >
                Explore All Tests
              </Button>
            </div>
          </div>
        )
      ) : (
        <div className="space-y-4">
          {/* Compact Top Sliding Strip (Mock 1, Mock 2, ...) */}
          {filteredTests.length > 1 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between px-0.5">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Quick Launch · Top Mocks ({filteredTests.length})
                </h2>
                <span className="text-[11px] text-slate-400">Swipe →</span>
              </div>
              <div className="flex gap-2.5 overflow-x-auto pb-1.5 no-scrollbar snap-x snap-mandatory touch-pan-x">
                {filteredTests.slice(0, 10).map((t: any, i: number) => {
                  const att = latestAttemptByTestId.get(String(t.id));
                  return (
                    <button
                      key={`strip_${t.id}`}
                      type="button"
                      onClick={() => handleStartTest(t)}
                      className="snap-start shrink-0 w-[210px] p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-brand-500 text-left space-y-1.5 transition-all cursor-pointer shadow-2xs"
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300">
                          Mock #{i + 1}
                        </span>
                        {att ? (
                          <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400">✓ Completed</span>
                        ) : t.isFree ? (
                          <span className="text-[10px] font-bold text-emerald-600">Free</span>
                        ) : (
                          <span className="text-[10px] font-bold text-amber-600">Pass</span>
                        )}
                      </div>
                      <p className="text-xs font-bold text-slate-900 dark:text-white line-clamp-1">{t.title}</p>
                      <p className="text-[10px] text-slate-500 font-medium">
                        {t.totalQuestions} Qs · {t.durationMinutes}m · {t.negativeMarks > 0 ? `-${t.negativeMarks}` : 'No Neg'}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
          {filteredTests.map((test: any) => {
            const completedAttempt = latestAttemptByTestId.get(String(test.id));
            const isCompleted = Boolean(completedAttempt);
            const attemptId = completedAttempt?._id || completedAttempt?.id;
            const attemptPct = completedAttempt
              ? Math.round(
                  completedAttempt.totalMarks > 0
                    ? (Number(completedAttempt.score || 0) / Number(completedAttempt.totalMarks)) * 100
                    : Number(completedAttempt.accuracy || 0)
                )
              : 0;
            return (
              <Card
                key={test.id}
                className="p-4 flex flex-col justify-between space-y-3 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs hover:shadow-sm hover:border-brand-300 dark:hover:border-slate-700 transition-all duration-200"
              >
                <div className="space-y-3">
                  {/* Top Badges */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300 border border-brand-200/60 dark:border-brand-900/40">
                        {test.examName}
                      </span>
                      {test.mode === 'offline_omr' ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-900/50 text-brand-700 dark:text-slate-300 border border-slate-200/60 dark:border-slate-800/40">
                          📝 Pen & Paper (OMR)
                        </span>
                      ) : test.mode === 'hybrid' ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border border-sky-200/60 dark:border-sky-900/40">
                          🔄 CBT + OMR
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200/60 dark:border-blue-900/40">
                          💻 Online CBT
                        </span>
                      )}
                      {test.topic && (
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                          {test.topic}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {targetGoal && targetGoal.examId !== 'all' && !isGoalMatch(targetGoal, test) && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700 text-[10px] font-medium">
                          <Lock className="h-2.5 w-2.5 text-slate-400" />
                          Other Goal
                        </span>
                      )}

                      {isCompleted && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[10px] font-bold">
                          <CheckCircle2 className="h-3 w-3" />
                          Completed
                        </span>
                      )}

                      {test.isFree ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/40 text-[10px] font-bold">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                          Free Mock
                        </span>
                      ) : hasActivePass ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/40 text-[10px] font-bold">
                          <Unlock className="h-3 w-3" />
                          Pass Unlocked
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200/60 dark:border-amber-800/40 text-[10px] font-bold">
                          <Lock className="h-3 w-3 text-amber-500" />
                          Test Pass (₹49)
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Title & Description */}
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white line-clamp-2 leading-snug">
                      {test.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                      {test.subtitle}
                    </p>
                  </div>

                  {/* Authentic PYQ Tag (only when genuine) */}
                  {(test.type === 'pyq' || test.isPYQ === true || test.title?.toLowerCase().includes('shift') || test.title?.toLowerCase().includes('pyq')) && (
                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-orange-50 dark:bg-orange-950/30 text-orange-800 dark:text-orange-300 border border-orange-200/60 dark:border-orange-900/40 text-[10px] font-bold">
                      <Flame className="h-3.5 w-3.5 text-orange-500 shrink-0" />
                      <span>Official Previous Year Paper (PYQ)</span>
                    </div>
                  )}

                  {/* Test Specs Grid: Minimal 3-Segment Strip */}
                  <div className="grid grid-cols-3 divide-x divide-slate-200/70 dark:divide-slate-800 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800/70 py-2 px-1 text-center">
                    <div className="px-1">
                      <div className="text-[10px] text-slate-400 font-medium flex items-center justify-center gap-1">
                        <Clock className="h-3 w-3 text-slate-400" />
                        Duration
                      </div>
                      <div className="text-xs font-bold text-slate-800 dark:text-slate-200 mt-0.5">
                        {test.durationMinutes || test.duration || 60}m
                      </div>
                    </div>

                    <div className="px-1">
                      <div className="text-[10px] text-slate-400 font-medium flex items-center justify-center gap-1">
                        <HelpCircle className="h-3 w-3 text-slate-400" />
                        Questions
                      </div>
                      <div className="text-xs font-bold text-slate-800 dark:text-slate-200 mt-0.5">
                        {test.totalQuestions || (test.sections && test.sections.reduce((s: number, sec: any) => s + (sec.questionIds?.length || 0), 0)) || 100} Qs
                      </div>
                    </div>

                    <div className="px-1">
                      <div className="text-[10px] text-slate-400 font-medium flex items-center justify-center gap-1">
                        <Trophy className="h-3 w-3 text-amber-500" />
                        Marks
                      </div>
                      <div className="text-xs font-bold text-slate-800 dark:text-slate-200 mt-0.5">
                        {test.totalMarks || 100} Total
                      </div>
                    </div>
                  </div>

                  {/* Completed Score Strip */}
                  {isCompleted && (
                    <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-800/60 text-[11px]">
                      <span className="font-semibold text-emerald-800 dark:text-emerald-300">
                        Last Score: <strong>{Number(completedAttempt.score ?? 0).toFixed(completedAttempt.score % 1 === 0 ? 0 : 2)}/{completedAttempt.totalMarks || test.totalMarks}</strong> ({attemptPct}%)
                      </span>
                      {attemptId && (
                        <button
                          type="button"
                          onClick={() => navigate(`/user/results/${attemptId}`)}
                          className="font-bold text-emerald-700 dark:text-emerald-300 underline cursor-pointer shrink-0"
                        >
                          View Result
                        </button>
                      )}
                    </div>
                  )}

                  {/* Marking Scheme & Real Participants */}
                  <div className="flex items-center justify-between text-[11px] px-0.5 text-slate-500 dark:text-slate-400">
                    <span>
                      Marking: <strong className="text-emerald-600 font-semibold">+{test.positiveMarks}</strong> /{' '}
                      <strong className={test.negativeMarks > 0 ? 'text-rose-500 font-semibold' : 'text-slate-500 font-semibold'}>
                        {test.negativeMarks > 0 ? `-${test.negativeMarks}` : '0 (No Neg)'}
                      </strong>
                    </span>
                    <span className="flex items-center gap-1 font-medium text-slate-600 dark:text-slate-300">
                      <Users className="h-3.5 w-3.5 text-slate-400" />
                      {formatNumber(test.attemptsCount || 0)} Aspirants
                    </span>
                  </div>
                </div>

                {/* Action Buttons (Start CBT Mock + OMR Scan + Offline Downloads + WhatsApp Challenge) */}
                <div className="pt-2 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      variant={test.isFree || hasActivePass ? "primary" : "secondary"}
                      className={cn(
"w-full justify-center text-xs font-bold py-2.5 rounded-xl shadow-xs transition-all",
                        test.isFree || hasActivePass
                          ? "bg-brand-600 hover:bg-brand-700 text-white"
                          : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 hover:bg-amber-500/20"
                      )}
                      onClick={() => handleStartTest(test)}
                      leftIcon={
                        test.isFree || hasActivePass ? (
                          <Play className="h-3.5 w-3.5 fill-current" />
                        ) : (
                          <Lock className="h-3.5 w-3.5" />
                        )
                      }
                    >
                      {isCompleted
                        ? (test.isFree || hasActivePass ? "Retake Test" : "Pass (₹49)")
                        : (test.isFree || hasActivePass ? "Start CBT" : "Pass (₹49)")}
                    </Button>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        triggerHaptic('medium');
                        navigate(`/user/omr-portal?testId=${test.id}&tab=student`);
                      }}
                      className="w-full justify-center text-xs font-bold py-2.5 rounded-xl border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all shadow-2xs"
                      leftIcon={<Camera className="h-3.5 w-3.5 text-brand-600" />}
                    >
                      OMR Scan 📷
                    </Button>
                  </div>

                  {/* Download Section (Paper PDF + Printable OMR Sheet + WhatsApp Challenge) */}
                  <div className="grid grid-cols-3 gap-1.5 pt-1.5 border-t border-slate-100 dark:border-slate-800/80">
                    <button
                      type="button"
                      disabled={downloadingTestId === (test._id || test.id)}
                      onClick={() => handleDownloadQuestionPaper(test)}
                      className="py-1.5 px-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/80 dark:hover:bg-slate-700/80 text-slate-700 dark:text-slate-200 font-semibold text-[11px] flex items-center justify-center gap-1 transition-all disabled:opacity-50 border border-slate-200/60 dark:border-slate-700/60"
                      title="Download Offline Question Paper PDF"
                    >
                      {downloadingTestId === (test._id || test.id) ? (
                        <Loader2 className="h-3 w-3 animate-spin text-brand-500" />
                      ) : (
                        <Download className="h-3 w-3 text-brand-500" />
                      )}
                      <span>Paper PDF</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDownloadOMR(test)}
                      className="py-1.5 px-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800/80 dark:hover:bg-slate-700/80 text-slate-700 dark:text-slate-200 font-semibold text-[11px] flex items-center justify-center gap-1 transition-all border border-slate-200/60 dark:border-slate-700/60"
                      title="Download Printable Bubble OMR Sheet PDF"
                    >
                      <Printer className="h-3 w-3 text-emerald-500" />
                      <span>OMR Sheet</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('light');
                        const shareTxt = `🔥 Solve this with me! "${test.title}" (${test.examName || 'Govt Exam'}) is 100% Free on Examlyn.\n\nLet's compete for All-India Rank #1!\n👉 https://www.examlyn.in/user/tests/${test.id}/instructions`;
                        window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(shareTxt)}`, '_blank');
                      }}
                      className="py-1.5 px-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 font-bold text-[11px] flex items-center justify-center gap-1 transition-all cursor-pointer"
                    >
                      <span>⚔️ Share</span>
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          6. PAYWALL UNLOCK MODAL (When Free Student clicks Paid Test)
      ───────────────────────────────────────────────────────────── */}
      {paywallModalTest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-5 shadow-lg relative overflow-hidden">
            {/* Top decorative gradient glow */}
            <div className="absolute -top-24 -right-24 w-48 h-48 bg-amber-500/20 rounded-full blur-3xl pointer-events-none" />

            <div className="flex items-start justify-between">
              <div className="h-12 w-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-500 flex items-center justify-center">
                <Lock className="h-6 w-6" />
              </div>
              <button
                onClick={() => setPaywallModalTest(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white text-xs font-bold px-2 py-1 rounded-lg"
              >
                ✕ Close
              </button>
            </div>

            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-500">
                Examlyn Test Pass Required
              </span>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Unlock {paywallModalTest.title}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                This premium mock test is part of our verified examination series. Get full access to 500+ mocks with All India Rank percentiles.
              </p>
            </div>

            {/* Value Highlights */}
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-800 space-y-2 text-xs font-medium text-slate-700 dark:text-slate-300">
              <div className="flex items-center gap-2">
                <span className="text-emerald-500 font-bold">✓</span>
                <span>500+ Official CBT-Pattern Full Mock Tests</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-emerald-500 font-bold">✓</span>
                <span>Real-Time All India Rank & Speed Percentiles</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-emerald-500 font-bold">✓</span>
                <span>Bilingual Detailed Solutions with Trick Explanations</span>
              </div>
            </div>

            {/* Action buttons */}
            <div className="space-y-2 pt-2">
              <Button
                variant="primary"
                className="w-full justify-center py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-bold text-sm shadow-lg shadow-amber-500/20"
                onClick={() => {
                  setPaywallModalTest(null);
                  navigate('/user/pass');
                }}
              >
                ⚡ Get Test Pass (Starting at ₹49)
              </Button>
              <button
                onClick={() => setPaywallModalTest(null)}
                className="w-full py-2 text-xs font-bold text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
              >
                Continue Exploring Free Mocks
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── COACHING & TEACHER OFFLINE OMR KIT MODAL ── */}
      <TeacherKitModal
        isOpen={showTeacherKitModal}
        onClose={() => setShowTeacherKitModal(false)}
        selectedTestId={teacherKitTestId}
      />

      <CustomTopicTestModal
        isOpen={showCustomTopicModal}
        onClose={() => setShowCustomTopicModal(false)}
        onStartTest={(testObj, questionsList) => {
          startTest(testObj, questionsList);
          navigate(`/user/tests/${testObj.id}/engine`);
        }}
      />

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
          else executeDownloadQuestionPaper(current.testItem, chosenLang);
        }}
      />

    </div>
  );
};
