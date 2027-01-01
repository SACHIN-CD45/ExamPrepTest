import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { 
  FileText, 
  Search, 
  Download, 
  CheckCircle2, 
  Clock, 
  Award, 
  Layers, 
  BookOpen, 
  Play, 
  Filter, 
  Sparkles, 
  Building2, 
  ChevronRight,
  ExternalLink,
  Printer,
  FileCheck2,
  HelpCircle,
  RotateCcw,
  Cpu,
  Zap
} from 'lucide-react';
import { useStore } from '../../../store/useStore';
import { Card, Badge, Button } from '../../../components/ui';
import { triggerHaptic, cn } from '../../../lib/utils';
import { studentApi } from '../../../lib/api';
import { 
  downloadQuestionPaperOnlyPDF, 
  downloadBoardSamplePaperWithSolutionsPDF,
  downloadOMRSheetOnlyPDF,
  QuestionExportItem 
} from '../../../lib/pdfExport';
import { SeoHead } from '../../../components/seo/SeoHead';
import { PaperDigitizerModal } from '../../../components/Digitizer/PaperDigitizerModal';
import { PdfLanguagePickerModal } from '../../../components/common/PdfLanguagePickerModal';
import type { PDFLanguageMode } from '../../../lib/pdfExport';

export const SamplePapersScreen: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { targetGoal, requireAuth, language } = useStore();
  const pdfLanguage: 'hi' | 'en' | 'bilingual' = language === 'hi' ? 'hi' : (language === 'en' ? 'en' : 'bilingual');
  const [pdfPrompt, setPdfPrompt] = useState<{ kind: 'paper' | 'omr'; paper: any; withSolutions?: boolean } | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBoard, setSelectedBoard] = useState<string>('all');
  const [selectedClass, setSelectedClass] = useState<string>('all');
  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const [downloadingPaperId, setDownloadingPaperId] = useState<string | null>(null);
  const [isDigitizerModalOpen, setIsDigitizerModalOpen] = useState<boolean>(false);

  // Sync URL search parameters
  useEffect(() => {
    const urlBoard = searchParams.get('board');
    const urlClass = searchParams.get('class');
    const urlSubject = searchParams.get('subject');
    const urlSearch = searchParams.get('search') || searchParams.get('q');

    if (urlBoard) setSelectedBoard(urlBoard);
    if (urlClass) setSelectedClass(urlClass);
    if (urlSubject) setSelectedSubject(urlSubject);
    if (urlSearch) setSearchQuery(decodeURIComponent(urlSearch));
  }, [searchParams]);

  // Fetch Dynamic Sample Papers from MongoDB Atlas
  const { data: serverPapers = [], isLoading, refetch } = useQuery({
    queryKey: ['student-sample-papers', selectedBoard, selectedClass, selectedSubject],
    queryFn: () => studentApi.getSamplePapers({
      board: selectedBoard !== 'all' ? selectedBoard : undefined,
      classLevel: selectedClass !== 'all' ? selectedClass : undefined,
      subjectId: selectedSubject !== 'all' ? selectedSubject : undefined,
    }),
    staleTime: 1000 * 60 * 3,
  });

  // Extract unique boards, classes and subjects for filter chips
  const boardOptions = useMemo(() => [
    { id: 'all', label: 'All Boards (सभी बोर्ड)' },
    { id: 'BSEB', label: 'बिहार बोर्ड (BSEB Patna)' },
    { id: 'CBSE', label: 'CBSE (Central Board)' },
    { id: 'UPMSP', label: 'यूपी बोर्ड (UPMSP Prayagraj)' },
    { id: 'MPBSE', label: 'एमपी बोर्ड (MPBSE Bhopal)' },
    { id: 'RBSE', label: 'राजस्थान बोर्ड (RBSE Ajmer)' },
    { id: 'ICSE', label: 'ICSE / ISC Board' }
  ], []);

  const classOptions = useMemo(() => [
    { id: 'all', label: 'All Classes (सभी कक्षाएं)' },
    { id: 'Class 10', label: 'कक्षा 10वीं (Matric / Secondary)' },
    { id: 'Class 12', label: 'कक्षा 12वीं (Inter / Sr. Secondary)' },
    { id: 'Class 9', label: 'कक्षा 9वीं (Foundations)' },
    { id: 'Class 11', label: 'कक्षा 11वीं' }
  ], []);

  // Filtered papers list
  const filteredPapers = useMemo(() => {
    return serverPapers.filter((p: any) => {
      // 1. Search Query filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesTitle = p.title.toLowerCase().includes(q);
        const matchesSubject = (p.subjectName || '').toLowerCase().includes(q);
        const matchesBoard = (p.board || '').toLowerCase().includes(q);
        const matchesExam = (p.examName || '').toLowerCase().includes(q);
        if (!matchesTitle && !matchesSubject && !matchesBoard && !matchesExam) return false;
      }

      // 2. Board filter
      if (selectedBoard !== 'all') {
        if (p.board?.toUpperCase() !== selectedBoard.toUpperCase()) return false;
      }

      // 3. Class filter
      if (selectedClass !== 'all') {
        const cleanClass = selectedClass.toLowerCase().replace(/[^a-z0-9]/g, '');
        const pClass = (p.classLevel || '').toLowerCase().replace(/[^a-z0-9]/g, '');
        if (!pClass.includes(cleanClass)) return false;
      }

      // 4. Subject filter
      if (selectedSubject !== 'all') {
        if (p.subjectId !== selectedSubject && p.subjectName !== selectedSubject) return false;
      }

      return true;
    });
  }, [serverPapers, searchQuery, selectedBoard, selectedClass, selectedSubject]);

  // Download Printable A4 Question Paper Booklet (Student Offline Practice)
  const executeDownloadPaper = async (paper: any, withSolutions: boolean, chosenLang: PDFLanguageMode) => {
    triggerHaptic('medium');
    setDownloadingPaperId(`${paper.id}_${withSolutions ? 'sol' : 'paper'}`);

    try {
      // Fetch full questions & snapshots from backend
      const fullTest = await studentApi.getTestById(paper.id || paper._id, { includeAnswers: true });
      const questionsData = fullTest?.questionSnapshots || fullTest?.questions || [];

      const formattedQuestions: QuestionExportItem[] = questionsData.map((q: any, idx: number) => ({
        id: q.id || q._id || `q_${idx + 1}`,
        questionText: q.questionText || '',
        questionTextHi: q.questionTextHi || '',
        questionType: q.questionType || (q.options?.length > 0 ? 'single_choice' : 'subjective'),
        sectionName: q.sectionName || (idx < 50 ? "खण्ड 'अ' : वस्तुनिष्ठ प्रश्न (Objective Section)" : "खण्ड 'ब' : गैर-वस्तुनिष्ठ / वर्णनात्मक प्रश्न (Subjective Section)"),
        options: Array.isArray(q.options)
          ? q.options.map((opt: any, oIdx: number) => ({
              id: opt.id || String.fromCharCode(65 + oIdx),
              text: opt.text || String(opt),
              textHi: opt.textHi
            }))
          : [],
        correctAnswer: q.correctAnswer || '',
        explanation: q.explanation || '',
        explanationHi: q.explanationHi || '',
        positiveMarks: q.positiveMarks || (q.questionType === 'subjective' ? 5 : 1),
        subjectName: q.subjectName || paper.subjectName || 'Board Examination',
        columnA: q.columnA || [],
        columnB: q.columnB || [],
        blankAnswer: q.blankAnswer || ''
      }));

      const paperPosMarks = paper.positiveMarks !== undefined ? Number(paper.positiveMarks) : 1;
      const paperNegMarks = paper.negativeMarks !== undefined ? Number(paper.negativeMarks) : 0;
      const paperTotalMarks = paper.totalMarks !== undefined ? Number(paper.totalMarks) : (paper.maxMarks !== undefined ? Number(paper.maxMarks) : undefined);
      const paperDuration = paper.duration || 180;
      const paperTestId = paper.id || paper._id;

      if (withSolutions) {
        await downloadBoardSamplePaperWithSolutionsPDF(
          paper.title,
          paper.examName || `${paper.board} Board Examination`,
          paper.totalQuestions || formattedQuestions.length || 100,
          formattedQuestions,
          {
            coachingName: `${paper.board} Official Model Blueprint`,
            testId: paperTestId,
            language: chosenLang,
            positiveMarks: paperPosMarks,
            negativeMarks: paperNegMarks,
            totalMarks: paperTotalMarks,
            duration: paperDuration,
            board: paper.board,
            classLevel: paper.classLevel,
            isSamplePaper: true,
            bookletSet: 'A'
          }
        );
      } else {
        await downloadQuestionPaperOnlyPDF(
          paper.title,
          paper.examName || `${paper.board} Board Examination`,
          paper.totalQuestions || formattedQuestions.length || 100,
          formattedQuestions,
          {
            coachingName: `${paper.board} Official Model Paper`,
            testId: paperTestId,
            language: chosenLang,
            positiveMarks: paperPosMarks,
            negativeMarks: paperNegMarks,
            totalMarks: paperTotalMarks,
            duration: paperDuration,
            board: paper.board,
            classLevel: paper.classLevel,
            isSamplePaper: true,
            bookletSet: 'A'
          }
        );
      }
    } catch (err) {
      console.error('Failed to export sample paper PDF:', err);
      alert('Unable to generate PDF booklet. Please check your internet connection or try again.');
    } finally {
      setDownloadingPaperId(null);
    }
  };

  const handleDownloadPaper = (paper: any, withSolutions: boolean = false) => {
    triggerHaptic('light');
    setPdfPrompt({ kind: 'paper', paper, withSolutions });
  };

  // 1-Click Printable OMR Response Sheet
  const executeDownloadOMR = (paper: any, chosenLang: PDFLanguageMode) => {
    triggerHaptic('light');
    const paperTestId = paper.id || paper._id;
    const paperPosMarks = paper.positiveMarks !== undefined ? Number(paper.positiveMarks) : 1;
    const paperNegMarks = paper.negativeMarks !== undefined ? Number(paper.negativeMarks) : 0;
    const paperTotalMarks = paper.totalMarks !== undefined ? Number(paper.totalMarks) : (paper.maxMarks !== undefined ? Number(paper.maxMarks) : undefined);

    downloadOMRSheetOnlyPDF(
      paper.title,
      paper.examName || `${paper.board} Board Examination`,
      paper.objectiveQuestionsCount || paper.totalQuestions || 100,
      {
        testId: paperTestId,
        language: chosenLang,
        positiveMarks: paperPosMarks,
        negativeMarks: paperNegMarks,
        totalMarks: paperTotalMarks,
        coachingName: `${paper.board} Board Examination`,
        bookletSet: 'A'
      }
    );
  };

  const handleDownloadOMR = (paper: any) => {
    triggerHaptic('light');
    setPdfPrompt({ kind: 'omr', paper });
  };

  // Launch Online CBT / Practice Mode
  const handleStartOnlinePractice = (paper: any) => {
    triggerHaptic('heavy');
    requireAuth(() => {
      navigate(`/user/tests/${paper.id || paper._id}/instructions`);
    });
  };

  return (
    <div className="space-y-6 pb-20 max-w-7xl mx-auto">
      <SeoHead 
        title="Board Model Papers & Important Questions 2027 | Bihar, CBSE, UP, MP, Rajasthan | Examlyn"
        description="Download free Class 10th, 11th & 12th Board model papers, sample papers, and most important questions with Hindi-English solutions and printable OMR sheets for Bihar Board (BSEB), CBSE, UP Board (UPMSP), MP Board (MPBSE), Rajasthan Board (RBSE) & ICSE."
        keywords="10th board most important questions 2027, 12th board most important questions 2027, Bihar Board model paper 2027, CBSE sample paper 2027, UP Board model paper 2027, MP Board important questions 2027, Rajasthan Board RBSE model paper 2027"
        canonicalUrl="https://www.examlyn.in/user/sample-papers"
        breadcrumbs={[
          { name: 'Home', url: '/' },
          { name: 'Dashboard', url: '/user/home' },
          { name: 'Board Sample Papers', url: '/user/sample-papers' }
        ]}
      />

      {/* ─────────────────────────────────────────────────────────────
          1. HERO COMMAND BANNER
      ───────────────────────────────────────────────────────────── */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0a0f1d] via-[#101935] to-[#080d1a] border border-brand-500/20 text-white p-6 sm:p-8 shadow-xl">
        <div className="absolute -top-24 -right-24 w-80 h-80 bg-emerald-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-blue-500/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-extrabold uppercase tracking-wider px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Board Examination 2025–26 Blueprint
              </span>
              <span className="text-xs text-slate-300 font-bold">• 50% Objective + 50% Subjective</span>
            </div>
            
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight leading-snug">
              Official Board Model Papers & Sample Question Booklets
            </h1>
            
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              बिहार बोर्ड (BSEB), CBSE एवं यूपी बोर्ड के नवीनतम वार्षिक परीक्षा पैटर्न पर आधारित मॉडल प्रश्न पत्र।
              प्रिंट आउट निकालकर ऑफलाइन उत्तर पुस्तिका पर अभ्यास करें अथवा ऑनलाइन CBT मोड में लाइव समयबद्ध हल करें।
            </p>
          </div>

          {/* Quick Stats Pill */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 shrink-0">
            <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-md text-center">
              <div className="text-lg font-bold text-emerald-400">100% Free</div>
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">A4 PDF Downloads</div>
            </div>
            <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-md text-center">
              <div className="text-lg font-bold text-amber-400">3h 15m</div>
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Official Timing</div>
            </div>
            <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-md text-center col-span-2 sm:col-span-1">
              <div className="text-lg font-bold text-brand-400">Step-by-Step</div>
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Marking Scheme</div>
            </div>
          </div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          AI QUESTION PAPER DIGITIZER ACTION STRIP (Nougat & OCR)
      ───────────────────────────────────────────────────────────── */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-brand-950/80 via-slate-900 to-brand-950/80 border border-brand-500/30 p-4 sm:p-5 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-brand-500/20 text-brand-400 border border-brand-500/30 shrink-0">
            <Cpu className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-white">
                AI Exam Paper Digitizer (Nougat & OCR Engine)
              </h3>
              <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-mono text-[10px] font-extrabold border border-amber-500/30">
                AI Powered
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              Have a question paper PDF or scanned exam photo? Convert it into an interactive CBT mock test with timer, marking scheme, and formula derivations.
            </p>
          </div>
        </div>

        <Button
          onClick={() => {
            triggerHaptic('medium');
            setIsDigitizerModalOpen(true);
          }}
          className="bg-brand-700 hover:bg-brand-500 text-white text-xs font-bold shadow-lg shadow-brand-600/30 shrink-0 flex items-center gap-2"
        >
          <Zap className="w-3.5 h-3.5 text-amber-300" />
          Digitize Any Question Paper
        </Button>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          2. FILTER & SEARCH COMMAND STRIP
      ───────────────────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-4">
        {/* Search Bar + Board Selector */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search sample paper, subject (e.g. Science, Maths, Hindi), or year..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 text-slate-900 dark:text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            )}
          </div>

          {/* Board Selector */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
            {boardOptions.map((board) => (
              <button
                key={board.id}
                onClick={() => {
                  triggerHaptic('light');
                  setSelectedBoard(board.id);
                }}
                className={cn(
"px-3 py-2 rounded-xl text-xs font-bold shrink-0 transition-all cursor-pointer",
                  selectedBoard === board.id
                    ? "bg-brand-600 text-white shadow-xs"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700"
                )}
              >
                {board.label}
              </button>
            ))}
          </div>
        </div>

        {/* Class Filter Chips */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-100 dark:border-slate-800 pt-3 flex-wrap">
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mr-1 flex items-center gap-1">
              <Layers className="w-3.5 h-3.5" /> Class:
            </span>
            {classOptions.map((cls) => (
              <button
                key={cls.id}
                onClick={() => {
                  triggerHaptic('light');
                  setSelectedClass(cls.id);
                }}
                className={cn(
"px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer",
                  selectedClass === cls.id
                    ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs"
                    : "bg-slate-50 dark:bg-slate-850 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                )}
              >
                {cls.label}
              </button>
            ))}
          </div>

          {(selectedBoard !== 'all' || selectedClass !== 'all' || searchQuery) && (
            <button
              onClick={() => {
                triggerHaptic('light');
                setSelectedBoard('all');
                setSelectedClass('all');
                setSelectedSubject('all');
                setSearchQuery('');
              }}
              className="text-xs font-bold text-rose-500 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          3. SAMPLE PAPERS GRID
      ───────────────────────────────────────────────────────────── */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-64 rounded-2xl bg-slate-100 dark:bg-slate-850 animate-pulse border border-slate-200/50 dark:border-slate-800" />
          ))}
        </div>
      ) : filteredPapers.length === 0 ? (
        <div className="py-20 text-center bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-8 max-w-lg mx-auto space-y-4 shadow-xs">
          <div className="w-16 h-16 rounded-2xl bg-brand-50 dark:bg-brand-950/50 border border-brand-200 dark:border-brand-800 flex items-center justify-center mx-auto text-brand-700">
            <FileText className="w-8 h-8" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              No Board Sample Papers Found
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              We couldn't find sample papers matching "{searchQuery || selectedBoard || selectedClass}".
              Try selecting "All Boards" or reset your search filters.
            </p>
          </div>
          <button
            onClick={() => {
              setSelectedBoard('all');
              setSelectedClass('all');
              setSearchQuery('');
            }}
            className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-md shadow-brand-500/20 cursor-pointer"
          >
            Show All Board Model Papers
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredPapers.map((paper: any) => {
            const isDownloadingThis = downloadingPaperId?.startsWith(paper.id);
            const isSolDownloading = downloadingPaperId === `${paper.id}_sol`;
            const isPaperDownloading = downloadingPaperId === `${paper.id}_paper`;

            const boardColor = 
              paper.board === 'BSEB' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20' :
              paper.board === 'CBSE' ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20' :
              paper.board === 'UPMSP' ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20' :
              'bg-brand-600/10 text-brand-700 dark:text-brand-400 border-brand-600/20';

            return (
              <Card
                key={paper.id || paper._id}
                hoverEffect
                className="p-5 flex flex-col justify-between space-y-4 border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-2xl shadow-xs transition-all hover:shadow-lg hover:border-brand-500/40"
              >
                <div className="space-y-3">
                  {/* Top Badges */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className={cn("text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md border", boardColor)}>
                        {paper.board} • {paper.classLevel}
                      </span>
                      <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {paper.subjectName}
                      </span>
                    </div>

                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                      Free A4 PDF
                    </span>
                  </div>

                  {/* Title */}
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-snug line-clamp-2">
                    {paper.title}
                  </h3>

                  {/* Description / Instructions excerpt */}
                  {paper.description && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                      {paper.description}
                    </p>
                  )}

                  {/* Blueprint Specifications Pill */}
                  <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-100 dark:border-slate-800 space-y-2">
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total Marks</span>
                        <strong className="text-xs font-bold text-slate-900 dark:text-white">{paper.totalMarks} Marks</strong>
                      </div>
                      <div className="border-x border-slate-200 dark:border-slate-800">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Duration</span>
                        <strong className="text-xs font-bold text-slate-900 dark:text-white">{Math.floor(paper.duration / 60)}h {paper.duration % 60}m</strong>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Language</span>
                        <strong className="text-xs font-bold text-emerald-600 dark:text-emerald-400">Bilingual (हिन्दी/En)</strong>
                      </div>
                    </div>

                    {/* Section Breakdown Indicator */}
                    <div className="pt-2 border-t border-slate-200/60 dark:border-slate-800 flex items-center justify-between text-[10.5px] font-bold text-slate-600 dark:text-slate-400">
                      <span>🎯 खंड 'अ': {paper.objectiveQuestionsCount || 50} MCQs</span>
                      <span>✍️ खंड 'ब': {paper.subjectiveQuestionsCount || 15} वर्णनात्मक</span>
                    </div>
                  </div>
                </div>

                {/* 3 Real Working Actions */}
                <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  {/* Action 1: Download Printable Question Paper A4 Booklet */}
                  <button
                    onClick={() => handleDownloadPaper(paper, false)}
                    disabled={isDownloadingThis}
                    className="w-full py-2.5 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-extrabold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                  >
                    {isPaperDownloading ? (
                      <>
                        <div className="w-3.5 h-3.5 border-2 border-slate-600 border-t-transparent rounded-full animate-spin" />
                        <span>Generating Official A4 PDF Booklet...</span>
                      </>
                    ) : (
                      <>
                        <Printer className="w-4 h-4 text-brand-600 dark:text-brand-400" />
                        <span>Printable Question Paper Booklet (A4 PDF)</span>
                      </>
                    )}
                  </button>

                  <div className="grid grid-cols-2 gap-2">
                    {/* Action 2: Download Marking Scheme Blueprint */}
                    <button
                      onClick={() => handleDownloadPaper(paper, true)}
                      disabled={isDownloadingThis}
                      className="py-2 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-emerald-500/50 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/30 text-slate-700 dark:text-slate-300 font-bold text-[11px] flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                      title="Download Step-by-Step Marking Scheme & Official Answers"
                    >
                      {isSolDownloading ? (
                        <div className="w-3 h-3 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <FileCheck2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      )}
                      <span>अंक योजना (Solutions)</span>
                    </button>

                    {/* Action 3: Take Interactive Online Practice Test */}
                    <button
                      onClick={() => handleStartOnlinePractice(paper)}
                      className="py-2 px-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-[11px] flex items-center justify-center gap-1.5 shadow-md shadow-brand-500/20 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Online Test 💻</span>
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          4. EDUCATIONAL FAQ & BOARD STRATEGY CAPSULE
      ───────────────────────────────────────────────────────────── */}
      <div className="bg-slate-50 dark:bg-slate-850 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-4">
        <div className="flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-brand-600 dark:text-brand-400" />
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
            बोर्ड परीक्षा मॉडल पेपर से तैयारी कैसे करें? (Senior Strategy Guide)
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-slate-600 dark:text-slate-400">
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 space-y-1.5">
            <strong className="text-slate-900 dark:text-white font-extrabold flex items-center gap-1.5">
              1. 15 मिनट प्रश्न पत्र पढ़ने का समय
            </strong>
            <p className="leading-relaxed">
              बोर्ड परीक्षा में प्रारंभ के 15 मिनट केवल प्रश्न पत्र का अवलोकन करने हेतु मिलते हैं।
              सर्वप्रथम उन प्रश्नों को चिह्नित करें जिनमें विकल्प हैं और जो आपको 100% कंठस्थ हैं।
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 space-y-1.5">
            <strong className="text-slate-900 dark:text-white font-extrabold flex items-center gap-1.5">
              2. खण्ड 'अ' (OMR 50 अंक) में शून्य जोखिम
            </strong>
            <p className="leading-relaxed">
              बिहार बोर्ड जैसे बोर्डों में 100 वस्तुनिष्ठ प्रश्नों में से केवल 50 के गोले OMR पर भरने होते हैं।
              कठिन प्रश्नों को छोड़ते हुए केवल सबसे सरल 50 हल करें ताकि 50 में 50 अंक सुनिश्चित हो सकें।
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 space-y-1.5">
            <strong className="text-slate-900 dark:text-white font-extrabold flex items-center gap-1.5">
              3. चरणबद्ध अंक योजना (Step-wise Marking)
            </strong>
            <p className="leading-relaxed">
              लघु एवं दीर्घ उत्तरीय प्रश्नों में फॉर्मूला, स्वच्छ आरेख (diagrams) एवं मुख्य उत्तर को बॉक्स में बंद करें।
              परीक्षक चरणबद्ध अंक प्रदान करता है, अतः अधूरा उत्तर भी अंक दिलाता है।
            </p>
          </div>
        </div>
      </div>

      {/* Interactive AI Paper Digitizer Modal */}
      <PaperDigitizerModal
        isOpen={isDigitizerModalOpen}
        onClose={() => setIsDigitizerModalOpen(false)}
      />

      <PdfLanguagePickerModal
        isOpen={Boolean(pdfPrompt)}
        title={pdfPrompt?.kind === 'omr' ? 'Download OMR Sheet Language' : 'Download Paper PDF Language'}
        defaultLanguage={pdfLanguage}
        onClose={() => setPdfPrompt(null)}
        onSelect={(chosenLang) => {
          const current = pdfPrompt;
          setPdfPrompt(null);
          if (!current) return;
          if (current.kind === 'omr') executeDownloadOMR(current.paper, chosenLang);
          else executeDownloadPaper(current.paper, Boolean(current.withSolutions), chosenLang);
        }}
      />
    </div>
  );
};
export default SamplePapersScreen;
