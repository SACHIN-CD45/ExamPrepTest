import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  FileSpreadsheet,
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  Download,
  ArrowRight,
  Database,
  FileCheck,
  Sparkles,
  FileJson,
  FileText,
  Cpu,
  BookOpen,
  Calculator,
  Eye,
  Check,
  Zap,
  HelpCircle,
  FileUp,
  RefreshCw
} from 'lucide-react';
import { questionsApi, examsApi, subjectsApi, digitizerApi } from '../../lib/api';
import { Button, Card, Badge } from '../../components/ui';
import { MathRenderer } from '../../components/common/MathRenderer';
import { QuickTaxonomyPicker, TaxonomySelection } from '../../components/common/QuickTaxonomyPicker';

interface ParsedRow {
  questionNumber?: number;
  questionText: string;
  questionTextHi?: string;
  questionType?: string;
  image?: string;
  imageUrl?: string;
  diagramUrl?: string;
  options: Array<{ id: string; text: string; textHi?: string; image?: string; imageUrl?: string }>;
  columnA?: Array<{ id: string; text: string }>;
  columnB?: Array<{ id: string; text: string }>;
  matchPairs?: Array<{ left: string; right: string }>;
  blankAnswer?: string;
  numericalRange?: { min: number; max: number };
  correctAnswer: string;
  explanation: string;
  explanationHi?: string;
  subjectName?: string;
  topic?: string;
  difficulty: 'easy' | 'medium' | 'hard';
  positiveMarks?: number;
  negativeMarks?: number;
  isValid: boolean;
  error?: string;
}

export const BulkImportScreen: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Mode: 'digitizer' (Nougat / OCR AI) vs 'standard' (JSON / CSV)
  const [activeMode, setActiveMode] = useState<'digitizer' | 'standard'>('digitizer');
  // Digitizer Input: 'file' vs 'text'
  const [digitizerInputType, setDigitizerInputType] = useState<'file' | 'text'>('file');
  const [paperText, setPaperText] = useState<string>('');

  const [fileName, setFileName] = useState<string | null>(null);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [parsedRows, setParsedRows] = useState<ParsedRow[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [importSuccess, setImportSuccess] = useState<any | null>(null);
  const [digitizerMeta, setDigitizerMeta] = useState<any | null>(null);

  // Target Exam & Scope
  const [taxonomy, setTaxonomy] = useState<TaxonomySelection>({
    categoryId: '',
    examId: '',
    subjectId: '',
    chapterId: '',
    topicId: '',
    topicName: '',
  });
  const [selectedExamId, setSelectedExamId] = useState<string>('');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');
  const [targetTopic, setTargetTopic] = useState<string>('');
  const [skipDuplicates, setSkipDuplicates] = useState<boolean>(true);
  const [examLanguage, setExamLanguage] = useState<'both' | 'en' | 'hi'>('both');
  const [defaultMarks, setDefaultMarks] = useState<number>(2);
  const [defaultNegMarks, setDefaultNegMarks] = useState<number>(0.50);

  const { data: examsData } = useQuery({
    queryKey: ['admin-exams-list'],
    queryFn: () => examsApi.getAll(),
  });
  const examsList = Array.isArray(examsData) ? examsData : (examsData?.exams || []);

  const { data: subjectsData } = useQuery({
    queryKey: ['admin-subjects-list'],
    queryFn: () => subjectsApi.getAll(),
  });
  const subjectsList = Array.isArray(subjectsData) ? subjectsData : (subjectsData?.subjects || []);

  // Standard Question Bank Import Mutation
  const importMutation = useMutation({
    mutationFn: (data: {
      questions: any[];
      fileName?: string;
      categoryId?: string;
      examId?: string;
      subjectId?: string;
      chapterId?: string;
      topicId?: string;
      topic?: string;
      examLanguage?: 'en' | 'hi' | 'both';
      skipDuplicates?: boolean;
    }) => questionsApi.importBulk(data),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['admin-questions'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard-stats'] });
      setImportSuccess(res);
      setIsProcessing(false);
    },
    onError: (err: any) => {
      alert(err?.response?.data?.error || err?.response?.data?.message || 'Failed to import questions');
      setIsProcessing(false);
    }
  });

  // Create Test Directly from Digitized Paper Mutation
  const createTestMutation = useMutation({
    mutationFn: (data: { testMeta: any; questions: any[]; saveToQuestionBank?: boolean }) =>
      digitizerApi.createTest(data),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['admin-tests'] });
      queryClient.invalidateQueries({ queryKey: ['admin-questions'] });
      alert(`🎉 ${res.message || 'Mock test created successfully!'}`);
      navigate('/mock-tests');
    },
    onError: (err: any) => {
      alert(err?.response?.data?.error || err?.response?.data?.message || 'Failed to create mock test from digitized paper');
    }
  });

  // ── DIGITIZER ACTION: PARSE PDF, IMAGE OR TEXT ──
  const handleDigitizePaper = async () => {
    setIsProcessing(true);
    setImportSuccess(null);

    try {
      let res: any;

      if (digitizerInputType === 'file') {
        if (!uploadedFile) {
          alert('Please select a PDF document or scanned sheet image first.');
          setIsProcessing(false);
          return;
        }
        const formData = new FormData();
        formData.append('file', uploadedFile);
        formData.append('defaultMarks', String(defaultMarks));
        formData.append('defaultNegativeMarks', String(defaultNegMarks));
        formData.append('targetSubject', selectedSubjectId ? (subjectsList.find((s: any) => s._id === selectedSubjectId)?.name || 'General') : 'General');
        
        res = await digitizerApi.parsePaper(formData);
      } else {
        if (!paperText.trim()) {
          alert('Please paste academic question paper text or click "Load Sample Paper".');
          setIsProcessing(false);
          return;
        }
        res = await digitizerApi.parsePaperText({
          rawText: paperText,
          defaultMarks,
          defaultNegativeMarks: defaultNegMarks,
          targetSubject: selectedSubjectId ? (subjectsList.find((s: any) => s._id === selectedSubjectId)?.name || 'General') : 'General'
        });
      }

      if (res?.success && res.data) {
        setDigitizerMeta(res.data.meta);
        setFileName(res.data.ingestion?.fileName || 'digitized_exam_paper');
        
        const mappedRows: ParsedRow[] = (res.data.questions || []).map((q: any, idx: number) => ({
          questionNumber: q.questionNumber || (idx + 1),
          questionText: q.questionText,
          questionTextHi: q.questionTextHi,
          questionType: q.questionType,
          diagramUrl: q.diagramUrl,
          imageUrl: q.diagramUrl,
          options: q.options || [],
          correctAnswer: q.correctAnswer,
          explanation: q.explanation,
          explanationHi: q.explanationHi,
          subjectName: q.subjectName,
          topic: targetTopic || q.subjectName || 'General',
          difficulty: q.difficulty || 'medium',
          positiveMarks: q.positiveMarks || defaultMarks,
          negativeMarks: q.negativeMarks || defaultNegMarks,
          isValid: Boolean(q.isValid !== false && q.questionText && (q.options?.length >= 2 || q.questionType === 'numerical' || q.questionType === 'fill_blank'))
        }));

        setParsedRows(mappedRows);
      } else {
        alert(res?.error || 'Failed to digitize paper');
      }
    } catch (err: any) {
      console.error('Digitizer error:', err);
      alert(err?.response?.data?.error || err?.message || 'Error occurred while digitizing paper');
    } finally {
      setIsProcessing(false);
    }
  };

  // ── LOAD SAMPLE BILINGUAL ACADEMIC PAPER ──
  const handleLoadBilingualSample = () => {
    const samplePaper = `=====================================================
EXAMLYN ALL INDIA MOCK TEST 2026 - PAPER 1
Time: 60 Minutes                     Max Marks: 100
Negative Marking: 0.50
=====================================================

SECTION A: GENERAL SCIENCE & QUANTITATIVE APTITUDE

Q.1 If $x + \\frac{1}{x} = 5$, then find the value of $x^2 + \\frac{1}{x^2}$.
यदि $x + \\frac{1}{x} = 5$ है, तो $x^2 + \\frac{1}{x^2}$ का मान ज्ञात कीजिए।
(A) 23
(B) 25
(C) 27
(D) 21
Answer: (A)
Explanation: Using algebraic identity $(x + \\frac{1}{x})^2 = x^2 + \\frac{1}{x^2} + 2$, we get $x^2 + \\frac{1}{x^2} = 5^2 - 2 = 23$.

Q.2 What is the chemical formula of Sulphuric Acid?
सल्फ्यूरिक अम्ल का रासायनिक सूत्र क्या है?
(A) $HCl$
(B) $HNO_3$
(C) $H_2SO_4$
(D) $NaCl$
Ans: C
Exp: सल्फ्यूरिक अम्ल का रासायनिक सूत्र $H_2SO_4$ होता है।

Q.3 Find the value of $\\sqrt{144} \\times 5$:
(a) 50    (b) 60    (c) 70    (d) 80

Q.4 भारत के संविधान की प्रारूप समिति के अध्यक्ष कौन थे?
(Who was the chairman of the Drafting Committee of the Indian Constitution?)
(क) डॉ. राजेन्द्र प्रसाद
(ख) डॉ. बी. आर. अम्बेडकर
(ग) जवाहरलाल नेहरू
(घ) सरदार वल्लभभाई पटेल

-----------------------------------------------------
ANSWER KEY:
3. (B)
4. (B)

SOLUTIONS & EXPLANATIONS:
3. $\\sqrt{144} = 12$, hence $12 \\times 5 = 60$. Correct option is B.
4. डॉ. भीमराव अम्बेडकर संविधान सभा की प्रारूप समिति के अध्यक्ष थे।`;

    setPaperText(samplePaper);
    setDigitizerInputType('text');
  };

  // ── JSON / CSV PARSERS FOR STANDARD MODE ──
  const parseJSONText = (text: string, fName: string) => {
    setIsProcessing(true);
    setFileName(fName);
    setImportSuccess(null);

    try {
      const parsed = JSON.parse(text);
      let rawList: any[] = [];
      if (Array.isArray(parsed)) {
        rawList = parsed;
      } else if (Array.isArray(parsed.questions)) {
        rawList = parsed.questions;
      } else if (Array.isArray(parsed.items)) {
        rawList = parsed.items;
      } else if (Array.isArray(parsed.data)) {
        rawList = parsed.data;
      } else {
        alert('Invalid JSON structure. Expected an array of questions.');
        setIsProcessing(false);
        return;
      }

      const rows: ParsedRow[] = rawList.map((item, idx) => {
        const questionText = String(item.questionText || item.question || item.prompt || '').trim();
        const options = Array.isArray(item.options) ? item.options : [];
        const rawAns = String(item.correctAnswer || item.answer || item.ans || 'A').toUpperCase().trim();
        return {
          questionNumber: idx + 1,
          questionText,
          questionTextHi: item.questionTextHi || '',
          questionType: item.questionType || 'single_choice',
          options,
          correctAnswer: rawAns,
          explanation: item.explanation || item.solution || '',
          explanationHi: item.explanationHi || '',
          subjectName: item.subjectName || 'General',
          topic: item.topic || targetTopic || '',
          difficulty: item.difficulty || 'medium',
          isValid: Boolean(questionText && options.length >= 2)
        };
      });

      setParsedRows(rows);
    } catch (e: any) {
      alert(`Failed to parse JSON file: ${e.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const parseCSVText = (text: string, fName: string = 'imported_questions.csv') => {
    setIsProcessing(true);
    setFileName(fName);
    setImportSuccess(null);

    const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    if (lines.length < 2) {
      alert('CSV file must have a header row and at least 1 data row.');
      setIsProcessing(false);
      return;
    }

    const rows: ParsedRow[] = [];
    for (let i = 1; i < lines.length; i++) {
      const parts = lines[i].split(',').map(s => s.replace(/^"|"$/g, '').trim());
      if (parts.length < 6) continue;

      const [questionText, optA, optB, optC, optD, rawCorrect, explanation = '', subjectName = 'General', difficulty = 'medium'] = parts;
      const opts = [
        { id: 'A', text: optA || '' },
        { id: 'B', text: optB || '' },
        { id: 'C', text: optC || '' },
        { id: 'D', text: optD || '' }
      ].filter(o => o.text.length > 0);

      rows.push({
        questionNumber: i,
        questionText: questionText || '',
        options: opts,
        correctAnswer: (rawCorrect || 'A').toUpperCase(),
        explanation,
        subjectName,
        topic: targetTopic || 'General',
        difficulty: ['easy', 'medium', 'hard'].includes(difficulty) ? difficulty as any : 'medium',
        isValid: Boolean(questionText && opts.length >= 2)
      });
    }

    setParsedRows(rows);
    setIsProcessing(false);
  };

  const handleStandardFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (file.name.endsWith('.json')) {
        parseJSONText(content, file.name);
      } else {
        parseCSVText(content, file.name);
      }
    };
    reader.readAsText(file);
  };

  const handleCommitImport = () => {
    const validQuestions = parsedRows.filter(r => r.isValid);
    if (validQuestions.length === 0) {
      alert('No valid questions found to import.');
      return;
    }

    importMutation.mutate({
      questions: validQuestions,
      fileName: fileName || 'bulk_import.json',
      categoryId: taxonomy.categoryId || undefined,
      examId: taxonomy.examId || selectedExamId || undefined,
      subjectId: taxonomy.subjectId || selectedSubjectId || undefined,
      chapterId: taxonomy.chapterId || undefined,
      topicId: taxonomy.topicId || undefined,
      topic: targetTopic || taxonomy.topicName || undefined,
      examLanguage,
      skipDuplicates
    });
  };

  const handlePublishAsTest = () => {
    const validQuestions = parsedRows.filter(r => r.isValid);
    if (validQuestions.length === 0) {
      alert('Cannot publish test without valid questions.');
      return;
    }

    createTestMutation.mutate({
      testMeta: {
        title: digitizerMeta?.title || (selectedExamId ? `${examsList.find((e: any) => e._id === selectedExamId)?.name} Official Mock Test` : 'Digitized Assessment Mock Test'),
        durationMinutes: digitizerMeta?.durationMinutes || 60,
        totalMarks: digitizerMeta?.totalMarks || (validQuestions.length * defaultMarks),
        positiveMarks: defaultMarks,
        negativeMarks: defaultNegMarks,
        examId: selectedExamId || undefined,
        type: 'full_mock',
        mode: 'online_cbt'
      },
      questions: validQuestions,
      saveToQuestionBank: true
    });
  };

  const validCount = parsedRows.filter(r => r.isValid).length;
  const invalidCount = parsedRows.filter(r => !r.isValid).length;

  return (
    <div className="space-y-6">
      {/* ── HEADER & MODE TABS ── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-3 border-b border-slate-800">
        <div>
          <h1 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <Cpu className="w-5 h-5 text-brand-400" />
            Academic Exam Paper Digitizer & Question Importer
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Powered by Nougat (Meta AI) & Tesseract OCR: Transcribe PDF question papers, scanned sheets, and LaTeX into digitized interactive CBT tests.
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="inline-flex p-1 bg-slate-900 border border-slate-800 rounded-2xl shadow-inner shrink-0">
          <button
            onClick={() => { setActiveMode('digitizer'); setParsedRows([]); setImportSuccess(null); }}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeMode === 'digitizer'
                ? 'bg-gradient-to-r from-brand-600 to-brand-500 text-white shadow-md shadow-brand-600/30'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            Nougat / OCR Paper Digitizer
          </button>

          <button
            onClick={() => { setActiveMode('standard'); setParsedRows([]); setImportSuccess(null); }}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeMode === 'standard'
                ? 'bg-gradient-to-r from-emerald-600 to-emerald-500 text-white shadow-md shadow-emerald-600/30'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            JSON / CSV Importer
          </button>
        </div>
      </div>

      {/* ── TARGET EXAM & SUBJECT SCOPE ── */}
      <Card className="p-4 sm:p-5 border border-slate-800 bg-slate-900/60 rounded-3xl space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-brand-500/10 text-brand-400 border border-brand-500/20">
              <Database className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-white">Target Scope & Test Configuration</h3>
              <p className="text-[11px] text-slate-400">
                Link to target exam category and configure default marking scheme for the CBT engine.
              </p>
            </div>
          </div>
        </div>

        <QuickTaxonomyPicker
          value={taxonomy}
          onChange={(next) => {
            setTaxonomy(next);
            setSelectedExamId(next.examId);
            setSelectedSubjectId(next.subjectId);
            if (next.topicName) setTargetTopic(next.topicName);
          }}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1 items-end">
          <div>
            <label className="block text-[11px] font-bold text-slate-300 mb-1">Language Mode</label>
            <select
              value={examLanguage}
              onChange={(e) => setExamLanguage(e.target.value as any)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:ring-1 focus:ring-brand-500"
            >
              <option value="both">Bilingual (Auto-Translate HI)</option>
              <option value="en">English Only</option>
              <option value="hi">Hindi Only</option>
            </select>
          </div>

          <label className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs font-semibold text-emerald-300 cursor-pointer h-[38px]">
            <input
              type="checkbox"
              checked={skipDuplicates}
              onChange={(e) => setSkipDuplicates(e.target.checked)}
            />
            <span>Auto-Skip Duplicates</span>
          </label>

          <div>
            <label className="block text-[11px] font-bold text-slate-300 mb-1">Marks per Question (+)</label>
            <input
              type="number"
              step="0.5"
              value={defaultMarks}
              onChange={(e) => setDefaultMarks(parseFloat(e.target.value) || 2)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:ring-1 focus:ring-brand-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-300 mb-1">Negative Marking (-)</label>
            <input
              type="number"
              step="0.25"
              value={defaultNegMarks}
              onChange={(e) => setDefaultNegMarks(parseFloat(e.target.value) || 0.50)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:ring-1 focus:ring-brand-500"
            />
          </div>
        </div>

        {/* Download Exact Sample Templates */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800">
          <span className="text-[11px] font-bold text-slate-400">Sample Templates:</span>
          <button
            type="button"
            onClick={() => {
              const sample = [
                {
                  questionText: 'What is the SI unit of Force?',
                  questionTextHi: 'बल का SI मात्रक क्या है?',
                  options: [
                    { id: 'A', text: 'Joule', textHi: 'जूल' },
                    { id: 'B', text: 'Newton', textHi: 'न्यूटन' },
                    { id: 'C', text: 'Watt', textHi: 'वाट' },
                    { id: 'D', text: 'Pascal', textHi: 'पास्कल' }
                  ],
                  correctAnswer: 'B',
                  explanation: 'SI unit of Force is Newton (kg·m/s²).',
                  explanationHi: 'बल का SI मात्रक न्यूटन है।',
                  difficulty: 'easy',
                  topic: 'Laws of Motion'
                }
              ];
              const blob = new Blob([JSON.stringify(sample, null, 2)], { type: 'application/json' });
              const a = document.createElement('a');
              a.href = URL.createObjectURL(blob);
              a.download = 'examlyn_sample_questions.json';
              a.click();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-sky-300 border border-slate-700 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Download Sample JSON
          </button>
          <button
            type="button"
            onClick={() => {
              const csv = 'questionText,optA,optB,optC,optD,correctAnswer,explanation,subjectName,difficulty\n"What is the SI unit of Force?","Joule","Newton","Watt","Pascal","B","SI unit of force is Newton","Physics","easy"\n';
              const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
              const a = document.createElement('a');
              a.href = URL.createObjectURL(blob);
              a.download = 'examlyn_sample_questions.csv';
              a.click();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-emerald-300 border border-slate-700 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Download Sample CSV / Excel
          </button>
        </div>
      </Card>

      {/* ── MODE 1: NOUGAT / OCR PAPER DIGITIZER ── */}
      {activeMode === 'digitizer' && (
        <div className="space-y-4">
          {/* Sub-tabs: Document Upload vs Paste Text */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setDigitizerInputType('file')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  digitizerInputType === 'file'
                    ? 'bg-slate-800 text-brand-400 border border-brand-500/30'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <FileUp className="w-3.5 h-3.5" />
                Upload PDF / Scanned Sheet
              </button>
              <button
                onClick={() => setDigitizerInputType('text')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                  digitizerInputType === 'text'
                    ? 'bg-slate-800 text-brand-400 border border-brand-500/30'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                Paste Exam Paper Text / LaTeX
              </button>
            </div>

            <Button
              variant="secondary"
              size="sm"
              onClick={handleLoadBilingualSample}
              leftIcon={<Sparkles className="w-3.5 h-3.5 text-amber-400" />}
            >
              Load Sample Bilingual Paper
            </Button>
          </div>

          {digitizerInputType === 'file' ? (
            <Card className="p-8 border-2 border-dashed border-brand-500/30 hover:border-brand-500/60 bg-slate-950/40 rounded-3xl text-center space-y-4 transition-all">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-brand-500/10 border border-brand-500/20 text-brand-400 flex items-center justify-center">
                <Cpu className="w-7 h-7 animate-pulse" />
              </div>

              <div className="space-y-1">
                <h3 className="text-sm font-bold text-white">
                  Drop Academic Question Paper PDF or Scanned Sheet Image
                </h3>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  Supports multi-column test papers, LaTeX equations ($...$), bilingual Hindi/English questions, and end-of-paper answer keys.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                <label className="cursor-pointer">
                  <span className="px-5 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-500 text-white text-xs font-bold shadow-lg shadow-brand-600/30 transition-all flex items-center gap-2">
                    <FileCheck className="w-4 h-4" /> Browse PDF / Image File
                  </span>
                  <input
                    type="file"
                    accept=".pdf,image/png,image/jpeg,image/jpg,image/webp,.txt,.md"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        setUploadedFile(f);
                        setFileName(f.name);
                      }
                    }}
                    className="hidden"
                  />
                </label>

                {uploadedFile && (
                  <Button
                    onClick={handleDigitizePaper}
                    isLoading={isProcessing}
                    leftIcon={<Zap className="w-4 h-4 text-amber-300" />}
                    className="bg-emerald-600 hover:bg-emerald-500 shadow-lg shadow-emerald-600/30"
                  >
                    ⚡ Digitize & Extract Questions
                  </Button>
                )}
              </div>

              {uploadedFile && (
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-mono text-brand-300">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Selected: {uploadedFile.name} ({(uploadedFile.size / 1024).toFixed(1)} KB)
                </div>
              )}
            </Card>
          ) : (
            <Card className="p-5 border border-slate-800 bg-slate-950/60 rounded-3xl space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-brand-400" />
                  Academic Exam Paper Content (Markdown / LaTeX / Hindi / English)
                </label>
                <span className="text-[11px] font-mono text-slate-500">
                  {paperText.length} characters
                </span>
              </div>

              <textarea
                rows={10}
                value={paperText}
                onChange={(e) => setPaperText(e.target.value)}
                placeholder="Paste exam paper text here...
e.g.
Q.1 If $x + \frac{1}{x} = 5$, find $x^2 + \frac{1}{x^2}$
(A) 23  (B) 25  (C) 27  (D) 21
Ans: A
Explanation: ..."
                className="w-full px-4 py-3 rounded-2xl bg-slate-900 border border-slate-800 font-mono text-xs text-slate-200 focus:ring-1 focus:ring-brand-500 leading-relaxed"
              />

              <div className="flex justify-end gap-2 pt-1">
                <Button
                  onClick={handleDigitizePaper}
                  isLoading={isProcessing}
                  disabled={!paperText.trim()}
                  leftIcon={<Zap className="w-4 h-4 text-amber-300" />}
                  className="bg-brand-700 hover:bg-brand-500 shadow-md shadow-brand-600/30"
                >
                  ⚡ Digitize & Parse Paper
                </Button>
              </div>
            </Card>
          )}

          {/* ── DIGITIZER METADATA STATS ── */}
          {digitizerMeta && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Card className="p-3.5 bg-slate-900/60 border border-slate-800 rounded-2xl">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Detected Title</span>
                <p className="text-xs font-bold text-white truncate mt-1">{digitizerMeta.title || 'Official Paper'}</p>
              </Card>

              <Card className="p-3.5 bg-slate-900/60 border border-slate-800 rounded-2xl">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Questions</span>
                <p className="text-sm font-extrabold text-brand-400 mt-1">{digitizerMeta.totalQuestions} Questions</p>
              </Card>

              <Card className="p-3.5 bg-slate-900/60 border border-slate-800 rounded-2xl">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Math Formulas (KaTeX)</span>
                <p className="text-sm font-extrabold text-amber-400 mt-1 flex items-center gap-1.5">
                  <Calculator className="w-3.5 h-3.5" />
                  {digitizerMeta.detectedMathFormulas} Formulas
                </p>
              </Card>

              <Card className="p-3.5 bg-slate-900/60 border border-slate-800 rounded-2xl">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Answer Key Match</span>
                <p className="text-xs font-bold text-emerald-400 mt-1 flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" />
                  {digitizerMeta.hasAnswerKeyAppended ? 'Reconciled from End Table' : 'Inline Answers Mapped'}
                </p>
              </Card>
            </div>
          )}
        </div>
      )}

      {/* ── MODE 2: STANDARD JSON / CSV IMPORTER ── */}
      {activeMode === 'standard' && (
        <Card className="p-8 border-2 border-dashed border-slate-700/80 hover:border-emerald-500/60 bg-slate-950/40 rounded-3xl text-center space-y-4 transition-all">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center">
            <UploadCloud className="w-7 h-7 animate-pulse" />
          </div>

          <div className="space-y-1">
            <h3 className="text-sm font-bold text-white">
              Choose a Question File (.json or .csv)
            </h3>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              Upload your structured JSON or CSV question bank directly.
            </p>
          </div>

          <div className="flex items-center justify-center gap-3 pt-2">
            <label className="cursor-pointer">
              <span className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/30 transition-all flex items-center gap-2">
                <FileCheck className="w-4 h-4" /> Browse JSON / CSV File
              </span>
              <input
                type="file"
                accept=".json,.csv"
                onChange={handleStandardFileUpload}
                className="hidden"
              />
            </label>
          </div>

          {fileName && (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-mono text-emerald-400">
              <CheckCircle2 className="w-3.5 h-3.5" /> Loaded: {fileName}
            </div>
          )}
        </Card>
      )}

      {/* ── IMPORT SUCCESS BANNER ── */}
      {importSuccess && (
        <Card className="p-5 bg-emerald-950/30 border border-emerald-500/30 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/20 text-emerald-400 shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-emerald-300">
                Imported {importSuccess.summary?.validRows ?? importSuccess.questions?.length ?? validCount} Unique Question(s) into Question Bank!
              </h4>
              <p className="text-xs text-emerald-400/90 mt-0.5">
                Duplicates Auto-Skipped: <strong>{importSuccess.summary?.duplicatesSkipped ?? 0}</strong> · Invalid Rows: <strong>{importSuccess.summary?.invalidRows ?? 0}</strong> · Open Question Bank to edit EN/HI answers or run Auto-Verifier.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => navigate('/mock-tests')}
              leftIcon={<Sparkles className="w-3.5 h-3.5 text-amber-400" />}
            >
              Go to Mock Tests ➔
            </Button>
            <Button
              size="sm"
              onClick={() => navigate('/questions')}
              rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
            >
              View Question Bank
            </Button>
          </div>
        </Card>
      )}

      {/* ── PARSED QUESTIONS INTERACTIVE PREVIEW & ACTION BAR ── */}
      {parsedRows.length > 0 && !importSuccess && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-slate-900 border border-slate-800">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Badge variant="success" size="md">
                  {validCount} Ready Questions
                </Badge>
                {invalidCount > 0 && (
                  <Badge variant="danger" size="md">
                    {invalidCount} Questions Need Attention
                  </Badge>
                )}
              </div>
              <span className="text-xs text-slate-400 font-mono">
                Total: {parsedRows.length} Questions
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                onClick={handleCommitImport}
                isLoading={importMutation.isPending}
                disabled={validCount === 0}
                variant="outline"
                size="sm"
                leftIcon={<Database className="w-3.5 h-3.5 text-brand-400" />}
              >
                Save to Question Bank
              </Button>

              <Button
                onClick={handlePublishAsTest}
                isLoading={createTestMutation.isPending}
                disabled={validCount === 0}
                size="sm"
                leftIcon={<Zap className="w-3.5 h-3.5 text-amber-300" />}
                className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 shadow-md shadow-emerald-600/30 text-white font-bold"
              >
                🚀 Create & Publish Full CBT Mock Test ({validCount} Qs)
              </Button>
            </div>
          </div>

          {/* Detailed Question Review Cards with KaTeX Math Rendering */}
          <div className="space-y-3">
            {parsedRows.map((row, idx) => (
              <Card key={idx} className={`p-4 border transition-all ${row.isValid ? 'border-slate-800 bg-slate-950/60' : 'border-rose-500/40 bg-rose-950/10'}`}>
                <div className="flex items-start justify-between gap-3 pb-2 border-b border-slate-800/60">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-lg bg-brand-500/20 text-brand-400 font-mono font-bold text-xs">
                      Q.{row.questionNumber || (idx + 1)}
                    </span>
                    <Badge variant="outline" className="text-[10px] uppercase font-mono">
                      {row.subjectName || 'General'}
                    </Badge>
                    <Badge variant="outline" className="text-[10px] uppercase font-mono">
                      +{row.positiveMarks || defaultMarks} / -{row.negativeMarks || defaultNegMarks}
                    </Badge>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold text-slate-400">Correct Key:</span>
                    <span className="px-2 py-0.5 rounded-lg bg-emerald-500/20 text-emerald-400 font-mono font-black text-xs border border-emerald-500/30">
                      Option ({row.correctAnswer})
                    </span>
                  </div>
                </div>

                {/* Question Prompt (English & Hindi) with Live MathRenderer */}
                <div className="py-3 space-y-2">
                  <div className="text-sm font-semibold text-slate-100 leading-relaxed">
                    <MathRenderer text={row.questionText} />
                  </div>
                  {row.questionTextHi && (
                    <div className="text-xs text-slate-300 font-normal leading-relaxed border-l-2 border-amber-500/40 pl-2.5">
                      <MathRenderer text={row.questionTextHi} />
                    </div>
                  )}
                </div>

                {/* Options Grid with Live MathRenderer */}
                {row.options.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 pb-2">
                    {row.options.map((opt) => {
                      const isCorrect = opt.id === row.correctAnswer;
                      return (
                        <div
                          key={opt.id}
                          className={`flex items-start gap-2.5 p-2 rounded-xl border text-xs transition-all ${
                            isCorrect
                              ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200'
                              : 'bg-slate-900/40 border-slate-800 text-slate-300'
                          }`}
                        >
                          <span className={`w-5 h-5 rounded-lg flex items-center justify-center font-mono font-bold text-[11px] shrink-0 ${
                            isCorrect ? 'bg-emerald-500 text-slate-950 font-black' : 'bg-slate-800 text-slate-400'
                          }`}>
                            {opt.id}
                          </span>
                          <div className="flex-1 space-y-0.5">
                            <div><MathRenderer text={opt.text} /></div>
                            {opt.textHi && <div className="text-[11px] text-slate-400"><MathRenderer text={opt.textHi} /></div>}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Explanation with MathRenderer */}
                {row.explanation && (
                  <div className="mt-2 pt-2 border-t border-slate-800/40 text-xs text-slate-400 bg-slate-900/30 p-2.5 rounded-xl">
                    <span className="font-bold text-slate-300">Explanation: </span>
                    <MathRenderer text={row.explanation} />
                    {row.explanationHi && (
                      <div className="mt-1 text-slate-400 border-l border-slate-700 pl-2">
                        <MathRenderer text={row.explanationHi} />
                      </div>
                    )}
                  </div>
                )}
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default BulkImportScreen;
