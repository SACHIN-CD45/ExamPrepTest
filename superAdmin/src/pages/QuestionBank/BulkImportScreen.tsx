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
  RefreshCw,
  FileCheck,
  Sparkles,
  FileCode,
  FileJson,
  Layers,
  GraduationCap
} from 'lucide-react';
import { questionsApi, examsApi, subjectsApi } from '../../lib/api';
import { Button, Card, BentoCard, Badge } from '../../components/ui';

interface ParsedRow {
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
  isValid: boolean;
  error?: string;
}

export const BulkImportScreen: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [fileName, setFileName] = useState<string | null>(null);
  const [parsedRows, setParsedRows] = useState<ParsedRow[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [importSuccess, setImportSuccess] = useState<any | null>(null);

  // ── TARGET EXAM & TOPIC SCOPE (AUTOMATIC TAGGING) ──
  const [selectedExamId, setSelectedExamId] = useState<string>('');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');
  const [targetTopic, setTargetTopic] = useState<string>('');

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

  const importMutation = useMutation({
    mutationFn: (data: { questions: any[]; fileName?: string; examId?: string; subjectId?: string; topic?: string }) => 
      questionsApi.importBulk(data),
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
      } else if (Array.isArray(parsed.mcqs)) {
        rawList = parsed.mcqs;
      } else if (Array.isArray(parsed.questionBank)) {
        rawList = parsed.questionBank;
      } else if (Array.isArray(parsed.sections)) {
        rawList = parsed.sections.flatMap((s: any) => (s.questions || []).map((q: any) => ({ ...q, subjectName: q.subjectName || s.name })));
      } else if (parsed.paper && Array.isArray(parsed.paper.questions)) {
        rawList = parsed.paper.questions;
      } else if (parsed.test && Array.isArray(parsed.test.questions)) {
        rawList = parsed.test.questions;
      } else if (parsed.question || parsed.questionText || parsed.prompt) {
        rawList = [parsed];
      } else {
        alert('Invalid JSON structure. Expected an array of questions or an object with "questions" array.');
        setIsProcessing(false);
        return;
      }

      const rows: ParsedRow[] = [];
      const validKeys = ['A', 'B', 'C', 'D', 'E', 'F'];

      rawList.forEach((item, idx) => {
        let questionText = String(item.questionText || item.question || item.title || item.prompt || '').trim();
        if (item.passage && !questionText.includes(String(item.passage).substring(0, 30))) {
          questionText = `[Reading Comprehension / Passage]\n${String(item.passage).trim()}\n\n${questionText}`;
        } else if (item.puzzle_info && !questionText.includes(String(item.puzzle_info).substring(0, 30))) {
          questionText = `[Information / Puzzle]\n${String(item.puzzle_info).trim()}\n\n${questionText}`;
        }

        let options: Array<{ id: string; text: string }> = [];
        const rawOpts = item.options || item.choices || item.answers;

        if (rawOpts && typeof rawOpts === 'object' && !Array.isArray(rawOpts)) {
          options = Object.entries(rawOpts).map(([k, val]) => {
            const valObj = val as any;
            return {
              id: String(k).toUpperCase().trim(),
              text: String(typeof val === 'object' && val !== null ? (valObj.text || valObj.value || '') : (val || '')).trim()
            };
          }).sort((a, b) => a.id.localeCompare(b.id));
        } else if (Array.isArray(rawOpts) && rawOpts.length > 0) {
          options = rawOpts.map((opt: any, optIdx: number) => {
            const fallbackId = validKeys[optIdx] || String(optIdx + 1);
            if (typeof opt === 'string') {
              return { id: fallbackId, text: opt.trim() };
            }
            return { id: String(opt.id || opt.option || opt.key || fallbackId).toUpperCase().trim(), text: String(opt.text || opt.value || opt.optionText || '').trim() };
          });
        } else {
          // Check for flat options
          const flatKeys = [
            ['A', item.option_a || item.optionA || item.option1 || item.opt_a || item.optA || item.A || item.op1],
            ['B', item.option_b || item.optionB || item.option2 || item.opt_b || item.optB || item.B || item.op2],
            ['C', item.option_c || item.optionC || item.option3 || item.opt_c || item.optC || item.C || item.op3],
            ['D', item.option_d || item.optionD || item.option4 || item.opt_d || item.optD || item.D || item.op4],
            ['E', item.option_e || item.optionE || item.option5 || item.opt_e || item.optE || item.E || item.op5]
          ];
          const flatOpts = flatKeys.filter(([_, val]) => val !== undefined && val !== null && String(val).trim().length > 0);
          if (flatOpts.length >= 2) {
            options = flatOpts.map(([id, val]) => ({
              id,
              text: String(typeof val === 'object' && val !== null ? (val.text || val.value || '') : val).trim()
            }));
          }
        }

        const rawAns = String(
          item.correctAnswer || item.correct_option || item.correctOption || 
          item.correct_answer || item.answer || item.ans || item.correct || item.key || ''
        ).trim();

        let resolvedCorrect = rawAns;
        const cleanId = rawAns.replace(/[.)]+$/, '').trim().toUpperCase();
        const hindiMap: Record<string, string> = { 'क': 'A', 'ख': 'B', 'ग': 'C', 'घ': 'D', 'ङ': 'E' };

        if (hindiMap[cleanId]) {
          resolvedCorrect = hindiMap[cleanId];
        } else if (options.some(o => o.id.toUpperCase() === cleanId)) {
          resolvedCorrect = cleanId;
        } else if (/^[1-6]$/.test(cleanId)) {
          const idxVal = parseInt(cleanId, 10) - 1;
          if (idxVal >= 0 && idxVal < options.length) {
            resolvedCorrect = options[idxVal].id;
          }
        } else if (cleanId === '0' && options.length > 0) {
          resolvedCorrect = options[0].id;
        } else if (options.length > 0) {
          const exactMatch = options.find(o => o.text.trim().toLowerCase() === rawAns.toLowerCase());
          if (exactMatch) {
            resolvedCorrect = exactMatch.id;
          }
        }

        // Auto-detect question type & diagram
        let diagramUrl = String(item.imageUrl || item.diagramUrl || item.figureUrl || item.image || item.figure || '').trim();
        if (!diagramUrl) {
          const mdImg = questionText.match(/!\[.*?\]\((https?:\/\/[^\s\)]+|\/[^\s\)]+)\)/i);
          if (mdImg) diagramUrl = mdImg[1];
        }

        let questionType = String(item.questionType || item.type || '').toLowerCase().trim();
        if (['mcq', 'single', 'scq', 'single_choice_question', 'objective'].includes(questionType)) {
          questionType = 'single_choice';
        } else if (['msq', 'multi', 'multiple', 'multi_choice'].includes(questionType)) {
          questionType = 'multiple_choice';
        } else if (['paragraph', 'comprehension', 'case_study', 'reading_comprehension'].includes(questionType)) {
          questionType = 'passage';
        } else if (['integer', 'nat'].includes(questionType)) {
          questionType = 'numerical';
        } else if (['diagram', 'image', 'figure', 'image_based'].includes(questionType)) {
          questionType = 'diagram_based';
        } else if (['blank', 'fill_in_the_blank'].includes(questionType)) {
          questionType = 'fill_blank';
        } else if (['matrix', 'matching'].includes(questionType)) {
          questionType = 'match_the_following';
        } else if (['theory', 'written', 'essay'].includes(questionType)) {
          questionType = 'subjective';
        }

        if (!questionType) {
          if (item.passage || /reading\s+comprehension|passage/i.test(questionText)) {
            questionType = 'passage';
          } else if (item.columnA || item.columnB || item.matchPairs || /(?:match\s+the\s+following|list[\s\-]*i\b.*list[\s\-]*ii\b)/i.test(questionText)) {
            questionType = 'match_the_following';
          } else if (item.numericalRange || item.tolerance !== undefined || (options.length === 0 && /^[+-]?\d+(?:\.\d+)?$/.test(rawAns))) {
            questionType = 'numerical';
          } else if (options.length === 0 && (item.blankAnswer || rawAns)) {
            questionType = 'fill_blank';
          } else if (diagramUrl && options.length >= 2) {
            questionType = 'diagram_based';
          } else {
            questionType = 'single_choice';
          }
        }

        const explanation = item.explanation || item.solution || item.exp || 'Official detailed solution logic';
        const subjectName = item.subjectName || item.subject || 'General';
        const difficulty = (item.difficulty || 'medium').toLowerCase() as any;

        let isValid = true;
        let error = '';

        if (!questionText) {
          isValid = false;
          error = `Question #${idx + 1}: Empty question text`;
        } else if (questionType === 'numerical' || questionType === 'fill_blank') {
          if (!resolvedCorrect && !item.blankAnswer) {
            isValid = false;
            error = `Question #${idx + 1}: Numerical / Fill in the blank must have an answer`;
          }
        } else if (questionType === 'match_the_following') {
          if (!item.columnA && options.length < 2) {
            isValid = false;
            error = `Question #${idx + 1}: Match the following requires Column A/B or match options`;
          }
        } else if (questionType === 'subjective' || questionType === 'descriptive') {
          // Subjective question
        } else if (questionType === 'passage') {
          if (options.length >= 2 && !resolvedCorrect) {
            isValid = false;
            error = `Question #${idx + 1}: Missing correct answer key for passage question`;
          }
        } else if (options.length < 2) {
          isValid = false;
          error = `Question #${idx + 1}: Must provide at least 2 options for MCQs (found ${options.length})`;
        } else if (!options.some(o => o.id.toUpperCase() === resolvedCorrect.toUpperCase())) {
          isValid = false;
          error = `Question #${idx + 1}: Invalid correct option '${resolvedCorrect}'`;
        }

        rows.push({
          questionText,
          questionTextHi: item.questionTextHi || '',
          questionType,
          image: diagramUrl,
          imageUrl: diagramUrl,
          diagramUrl: diagramUrl,
          options,
          columnA: item.columnA || undefined,
          columnB: item.columnB || undefined,
          matchPairs: item.matchPairs || undefined,
          blankAnswer: item.blankAnswer || (questionType === 'numerical' || questionType === 'fill_blank' ? resolvedCorrect : undefined),
          numericalRange: item.numericalRange || undefined,
          correctAnswer: resolvedCorrect,
          explanation,
          explanationHi: item.explanationHi || '',
          subjectName,
          topic: item.topic || targetTopic || '',
          difficulty: ['easy', 'medium', 'hard'].includes(difficulty) ? difficulty : 'medium',
          isValid,
          error
        });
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
    const validKeys = ['A', 'B', 'C', 'D', 'E', 'F'];

    // Process rows starting from line 1 (skipping header)
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(',').map(c => c.trim().replace(/^["']|["']$/g, ''));

      const questionText = cols[0] || '';
      const optA = cols[1] || '';
      const optB = cols[2] || '';
      const optC = cols[3] || '';
      const optD = cols[4] || '';
      const optE = cols[5] && !['A','B','C','D','E'].includes(cols[5].toUpperCase()) && cols.length > 7 ? cols[5] : '';
      const rawCorrect = ((optE ? cols[6] : cols[5]) || '').toUpperCase().trim();
      const explanation = (optE ? cols[7] : cols[6]) || 'Solution logic';
      const subjectName = (optE ? cols[8] : cols[7]) || 'General';
      const difficulty = ((optE ? cols[9] : cols[8]) || 'medium').toLowerCase() as any;

      let isValid = true;
      let error = '';

      if (!questionText) {
        isValid = false;
        error = 'Empty question text';
      } else if (!optA || !optB) {
        isValid = false;
        error = 'Options A and B are mandatory';
      } else if (!validKeys.includes(rawCorrect)) {
        isValid = false;
        error = `Invalid correct option '${rawCorrect}'. Must be A, B, C, D, or E`;
      }

      const opts = [
        { id: 'A', text: optA },
        { id: 'B', text: optB },
        { id: 'C', text: optC },
        { id: 'D', text: optD }
      ];
      if (optE) opts.push({ id: 'E', text: optE });

      rows.push({
        questionText,
        options: opts.filter(o => o.text.length > 0),
        correctAnswer: rawCorrect,
        explanation,
        subjectName,
        topic: targetTopic || '',
        difficulty: ['easy', 'medium', 'hard'].includes(difficulty) ? difficulty : 'medium',
        isValid,
        error
      });
    }

    setParsedRows(rows);
    setIsProcessing(false);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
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

  const handleLoadSample = () => {
    const sampleCSV = `Question Text,Option A,Option B,Option C,Option D,Correct Option,Detailed Solution,Subject,Difficulty
"If a train running at 72 km/h crosses a 180m platform in 15s, what is the length of train?","120 m","150 m","160 m","140 m","A","Speed in m/s = 72 * 5/18 = 20 m/s. Total distance = 20 * 15 = 300m. Length of train = 300 - 180 = 120m.","Quantitative Aptitude","medium"
"Which article of the Indian Constitution empowers the President to declare Financial Emergency?","Article 352","Article 356","Article 360","Article 368","C","Article 360 deals with Financial Emergency in India.","General Awareness","easy"
"Select the correct synonym for 'CANDID':","Secretive","Frank and outspoken","Ambiguous","Deceitful","B","'Candid' means truthful, straightforward and frank.","English","easy"
"Find the missing number in series: 4, 9, 25, 49, 121, ?","144","169","196","225","B","These are squares of consecutive prime numbers: 2^2, 3^2, 5^2, 7^2, 11^2, 13^2 = 169.","General Intelligence & Reasoning","medium"
"Invalid Question Sample with wrong correct key","Opt 1","Opt 2","Opt 3","Opt 4","Z","Explanation","Reasoning","hard"`;

    parseCSVText(sampleCSV, 'sample_government_exam_questions.csv');
  };

  const handleDownloadCSVTemplate = () => {
    const templateContent = `Question Text,Option A,Option B,Option C,Option D,Correct Option,Detailed Solution,Subject,Difficulty
"Sample Question Text here?","Option A text","Option B text","Option C text","Option D text","A","Step by step explanation here","General Awareness","medium"`;

    const blob = new Blob([templateContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', 'question_bank_import_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadJSONTemplate = () => {
    const templateJSON = [
      {
        questionText: "Which fundamental right cannot be suspended even during a National Emergency in India?",
        options: [
          { id: "A", text: "Article 19 (Freedom of Speech)" },
          { id: "B", text: "Article 20 & 21 (Protection in respect of conviction & Right to Life)" },
          { id: "C", text: "Article 32 (Constitutional Remedies)" },
          { id: "D", text: "Article 14 (Equality before Law)" }
        ],
        correctAnswer: "B",
        explanation: "Articles 20 and 21 remain enforceable even during National Emergency as per the 44th Amendment Act 1978.",
        subjectName: "General Awareness",
        difficulty: "medium"
      },
      {
        questionText: "If A:B = 3:4 and B:C = 8:9, find A:C.",
        options: [
          { id: "A", text: "2:3" },
          { id: "B", text: "1:2" },
          { id: "C", text: "3:2" },
          { id: "D", text: "4:5" }
        ],
        correctAnswer: "A",
        explanation: "A/C = (A/B) * (B/C) = (3/4) * (8/9) = 24/36 = 2/3.",
        subjectName: "Quantitative Aptitude",
        difficulty: "easy"
      }
    ];

    const blob = new Blob([JSON.stringify(templateJSON, null, 2)], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', 'examlyn_question_bank_template.json');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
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
      examId: selectedExamId || undefined,
      subjectId: selectedSubjectId || undefined,
      topic: targetTopic || undefined
    });
  };

  const validCount = parsedRows.filter(r => r.isValid).length;
  const invalidCount = parsedRows.filter(r => !r.isValid).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
        <div>
          <h1 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-emerald-400" />
            Bulk Question JSON / CSV Importer
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Upload question banks in JSON or CSV format with automated schema validation, syntax checking, and database batch ingestion.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleDownloadJSONTemplate}
            leftIcon={<FileJson className="w-3.5 h-3.5 text-brand-400" />}
          >
            JSON Template
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleDownloadCSVTemplate}
            leftIcon={<Download className="w-3.5 h-3.5" />}
          >
            CSV Template
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={handleLoadSample}
            leftIcon={<Sparkles className="w-3.5 h-3.5 text-amber-400" />}
          >
            Load Sample
          </Button>
        </div>
      </div>

      {/* ── TARGET EXAM, SUBJECT & TOPIC AUTO-TAGGING BAR ── */}
      <Card className="p-5 border border-slate-800 bg-slate-900/60 rounded-3xl space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-brand-500/10 text-brand-400 border border-brand-500/20">
              <Database className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-white">Target Scope & Auto-Tagging (Automated Hierarchy Linking)</h3>
              <p className="text-[11px] text-slate-400">
                Select your Target Board/Exam, Subject, and Chapter/Topic (e.g. Bihar Board ➔ Math ➔ Algebra). All uploaded questions will be automatically tagged!
              </p>
            </div>
          </div>
          {(selectedExamId || selectedSubjectId || targetTopic) && (
            <Badge variant="success" className="text-[10px] shrink-0 font-mono">
              Scope: {targetTopic || 'General Topic'}
            </Badge>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div>
            <label className="block text-[11px] font-bold text-slate-300 mb-1">Target Exam / Board</label>
            <select
              value={selectedExamId}
              onChange={(e) => setSelectedExamId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:ring-1 focus:ring-brand-500"
            >
              <option value="">-- All Exams / Universal Scope --</option>
              {examsList.map((e: any) => (
                <option key={e._id} value={e._id}>{e.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-300 mb-1">Target Subject</label>
            <select
              value={selectedSubjectId}
              onChange={(e) => setSelectedSubjectId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:ring-1 focus:ring-brand-500"
            >
              <option value="">-- Auto-detect from JSON / General --</option>
              {subjectsList.map((s: any) => (
                <option key={s._id} value={s._id}>{s.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-300 mb-1">Target Chapter / Topic (e.g. Algebra)</label>
            <input
              type="text"
              value={targetTopic}
              onChange={(e) => setTargetTopic(e.target.value)}
              placeholder="e.g. Algebra, Trigonometry, Percentage"
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:ring-1 focus:ring-brand-500"
            />
          </div>
        </div>
      </Card>

      {/* ── DRAG & DROP UPLOAD ZONE ── */}
      <Card className="p-8 border-2 border-dashed border-slate-700/80 hover:border-emerald-500/60 bg-slate-950/40 rounded-3xl text-center space-y-4 transition-all">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center">
          <UploadCloud className="w-7 h-7 animate-pulse" />
        </div>

        <div className="space-y-1">
          <h3 className="text-sm font-bold text-white">
            Choose a Question File (.json or .csv)
          </h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Upload your question paper or question bank directly. We will validate all options, answer keys, and explanations automatically.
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
              onChange={handleFileUpload}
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

      {/* ── IMPORT SUCCESS BANNER ── */}
      {importSuccess && (
        <Card className="p-5 bg-emerald-950/30 border border-emerald-500/30 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/20 text-emerald-400 shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-emerald-300">
                🎉 Successfully Imported {importSuccess.summary?.validRows || validCount} Questions!
              </h4>
              <p className="text-xs text-emerald-400/80">
                All questions are now indexed in MongoDB Atlas and auto-tagged to {targetTopic || 'General Topic'}.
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
              Create Mock Test ➔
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

      {/* ── VALIDATION SUMMARY & ACTION BAR ── */}
      {parsedRows.length > 0 && !importSuccess && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-slate-900 border border-slate-800">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Badge variant="success" size="md">
                  {validCount} Valid Questions
                </Badge>
                {invalidCount > 0 && (
                  <Badge variant="danger" size="md">
                    {invalidCount} Errors Detected
                  </Badge>
                )}
              </div>
              <span className="text-xs text-slate-400">
                Total Parsed: {parsedRows.length}
              </span>
            </div>

            <Button
              onClick={handleCommitImport}
              isLoading={importMutation.isPending}
              disabled={validCount === 0}
              leftIcon={<Database className="w-4 h-4" />}
              className="bg-emerald-600 hover:bg-emerald-500 shadow-md shadow-emerald-600/30"
            >
              Commit & Save {validCount} Questions to Database
            </Button>
          </div>

          {/* Questions Preview Table */}
          <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-950/60">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-900/80 text-slate-400 uppercase font-mono text-[10px] border-b border-slate-800">
                <tr>
                  <th className="p-3">#</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Question</th>
                  <th className="p-3">Options</th>
                  <th className="p-3">Correct</th>
                  <th className="p-3">Subject</th>
                  <th className="p-3">Topic / Chapter</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {parsedRows.map((row, idx) => (
                  <tr key={idx} className={row.isValid ? 'hover:bg-slate-900/30' : 'bg-rose-950/20'}>
                    <td className="p-3 font-mono text-slate-500">{idx + 1}</td>
                    <td className="p-3">
                      {row.isValid ? (
                        <span className="text-emerald-400 flex items-center gap-1 font-bold">
                          <CheckCircle2 className="w-3.5 h-3.5" /> OK
                        </span>
                      ) : (
                        <span className="text-rose-400 flex items-center gap-1 font-bold" title={row.error}>
                          <AlertCircle className="w-3.5 h-3.5" /> {row.error}
                        </span>
                      )}
                    </td>
                    <td className="p-3 text-slate-200 font-medium max-w-xs truncate">
                      {row.questionText}
                    </td>
                    <td className="p-3 text-slate-400">
                      {row.options.length} choices ({row.options.map(o => o.id).join(', ')})
                    </td>
                    <td className="p-3 font-mono font-bold text-amber-400">
                      {row.correctAnswer}
                    </td>
                    <td className="p-3 text-indigo-300">
                      {row.subjectName || 'General'}
                    </td>
                    <td className="p-3 text-emerald-300 font-mono text-[11px]">
                      {row.topic || targetTopic || 'General Topic'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
