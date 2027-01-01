import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  HelpCircle,
  Plus,
  Edit2,
  Trash2,
  Search,
  FileSpreadsheet,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  ShieldCheck,
  AlertTriangle,
  Copy,
  Languages,
  Sparkles,
  Wrench,
  RefreshCw,
} from 'lucide-react';
import { questionsApi, subjectsApi, examsApi, categoriesApi } from '../../lib/api';
import { Button, Input, Select, Textarea, Modal, Badge, EmptyState, Card } from '../../components/ui';
import { QuickTaxonomyPicker, TaxonomySelection } from '../../components/common/QuickTaxonomyPicker';

interface QuestionItem {
  _id: string;
  questionText: string;
  questionTextHi?: string;
  questionType?: string;
  imageUrl?: string;
  diagramUrl?: string;
  options: Array<{ id: string; text: string; textHi?: string; image?: string; imageUrl?: string }>;
  correctAnswer: string;
  explanation: string;
  explanationHi?: string;
  subjectId: any;
  chapterId?: any;
  topicId?: any;
  examIds?: any[];
  categoryIds?: any[];
  topic?: string;
  difficulty: 'easy' | 'medium' | 'hard';
  examLanguage?: 'en' | 'hi' | 'both';
  marks?: number;
  negativeMarks?: number;
  status: 'draft' | 'published' | 'archived';
  verification?: {
    status: 'unverified' | 'verified' | 'flagged_wrong' | 'needs_review';
    confidence?: number;
    suggestedAnswer?: string;
    reason?: string;
    provider?: string;
    checkedAt?: string;
  };
  createdAt: string;
}

const HAS_DEVANAGARI = /[\u0900-\u097F]/;

export const QuestionBankScreen: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedExam, setSelectedExam] = useState('all');
  const [selectedSubject, setSelectedSubject] = useState('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState('all');
  const [selectedVerification, setSelectedVerification] = useState('all');
  const [onlyMissingHindi, setOnlyMissingHindi] = useState(false);

  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [previewQuestion, setPreviewQuestion] = useState<QuestionItem | null>(null);
  const [editingQuestion, setEditingQuestion] = useState<QuestionItem | null>(null);

  // Duplicate Scanner State
  const [dupModalOpen, setDupModalOpen] = useState(false);
  const [dupScanning, setDupScanning] = useState(false);
  const [dupDeleting, setDupDeleting] = useState(false);
  const [dupResult, setDupResult] = useState<any | null>(null);

  // Batch Verification / Translation State
  const [verifyingBatch, setVerifyingBatch] = useState(false);
  const [verifyingOneId, setVerifyingOneId] = useState<string | null>(null);
  const [translatingBatch, setTranslatingBatch] = useState(false);

  // Form State
  const [taxonomy, setTaxonomy] = useState<TaxonomySelection>({
    categoryId: '',
    examId: '',
    subjectId: '',
    chapterId: '',
    topicId: '',
    topicName: '',
  });
  const [questionText, setQuestionText] = useState('');
  const [questionTextHi, setQuestionTextHi] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [optD, setOptD] = useState('');
  const [optAHi, setOptAHi] = useState('');
  const [optBHi, setOptBHi] = useState('');
  const [optCHi, setOptCHi] = useState('');
  const [optDHi, setOptDHi] = useState('');
  const [correctAnswer, setCorrectAnswer] = useState('A');
  const [explanation, setExplanation] = useState('');
  const [explanationHi, setExplanationHi] = useState('');
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [examLanguage, setExamLanguage] = useState<'both' | 'en' | 'hi'>('both');
  const [marks, setMarks] = useState(2);
  const [negativeMarks, setNegativeMarks] = useState(0.5);

  const showToast = (type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 5000);
  };

  // Queries
  const { data, isLoading } = useQuery({
    queryKey: [
      'admin-questions',
      page,
      searchQuery,
      selectedCategory,
      selectedExam,
      selectedSubject,
      selectedDifficulty,
      selectedVerification,
      onlyMissingHindi,
    ],
    queryFn: () =>
      questionsApi.getPaginated({
        page,
        limit: 15,
        search: searchQuery || undefined,
        categoryId: selectedCategory !== 'all' ? selectedCategory : undefined,
        examId: selectedExam !== 'all' ? selectedExam : undefined,
        subjectId: selectedSubject !== 'all' ? selectedSubject : undefined,
        difficulty: selectedDifficulty !== 'all' ? selectedDifficulty : undefined,
        verificationStatus: selectedVerification !== 'all' ? selectedVerification : undefined,
        missingHindi: onlyMissingHindi ? 'true' : undefined,
      }),
  });

  const { data: subjectsData } = useQuery({ queryKey: ['admin-subjects'], queryFn: () => subjectsApi.getAll() });
  const { data: examsData } = useQuery({ queryKey: ['admin-exams'], queryFn: () => examsApi.getAll() });
  const { data: catData } = useQuery({ queryKey: ['admin-categories'], queryFn: () => categoriesApi.getAll() });

  const questions: QuestionItem[] = data?.questions || [];
  const pagination = data?.pagination || { page: 1, total: 0, totalPages: 1 };
  const subjects: any[] = subjectsData?.subjects || [];
  const exams: any[] = examsData?.exams || [];
  const categories: any[] = catData?.categories || [];

  const createMutation = useMutation({
    mutationFn: (qData: any) => questionsApi.create(qData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-questions'] });
      setIsModalOpen(false);
      resetForm();
      showToast('success', 'Question added & auto-checked for duplicates!');
    },
    onError: (err: any) => showToast('error', err?.response?.data?.error || 'Failed to create question'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, qData }: { id: string; qData: any }) => questionsApi.update(id, qData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-questions'] });
      setIsModalOpen(false);
      resetForm();
      showToast('success', 'Question updated! Remember to re-verify if answer changed.');
    },
    onError: (err: any) => showToast('error', err?.response?.data?.error || 'Failed to update question'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => questionsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-questions'] });
      showToast('success', 'Question deleted permanently.');
    },
    onError: (err: any) => showToast('error', err?.response?.data?.error || 'Failed to delete question'),
  });

  const resetForm = () => {
    setEditingQuestion(null);
    setTaxonomy({
      categoryId: selectedCategory !== 'all' ? selectedCategory : '',
      examId: selectedExam !== 'all' ? selectedExam : '',
      subjectId: selectedSubject !== 'all' ? selectedSubject : subjects[0]?._id || '',
      chapterId: '',
      topicId: '',
      topicName: '',
    });
    setQuestionText('');
    setQuestionTextHi('');
    setImageUrl('');
    setOptA('');
    setOptB('');
    setOptC('');
    setOptD('');
    setOptAHi('');
    setOptBHi('');
    setOptCHi('');
    setOptDHi('');
    setCorrectAnswer('A');
    setExplanation('');
    setExplanationHi('');
    setTopic('');
    setDifficulty('medium');
    setExamLanguage('both');
    setMarks(2);
    setNegativeMarks(0.5);
  };

  const handleOpenEdit = (q: QuestionItem) => {
    setEditingQuestion(q);
    const catId = q.categoryIds?.[0]?._id || q.categoryIds?.[0] || '';
    const exId = q.examIds?.[0]?._id || q.examIds?.[0] || '';
    const subId = q.subjectId?._id || q.subjectId || '';
    const chId = q.chapterId?._id || q.chapterId || '';
    const topId = q.topicId?._id || q.topicId || '';
    setTaxonomy({
      categoryId: catId ? String(catId) : '',
      examId: exId ? String(exId) : '',
      subjectId: subId ? String(subId) : '',
      chapterId: chId ? String(chId) : '',
      topicId: topId ? String(topId) : '',
      topicName: q.topic || '',
    });
    setQuestionText(q.questionText || '');
    setQuestionTextHi(q.questionTextHi || '');
    setImageUrl(q.imageUrl || q.diagramUrl || '');
    setOptA(q.options?.find((o) => o.id === 'A')?.text || '');
    setOptB(q.options?.find((o) => o.id === 'B')?.text || '');
    setOptC(q.options?.find((o) => o.id === 'C')?.text || '');
    setOptD(q.options?.find((o) => o.id === 'D')?.text || '');
    setOptAHi(q.options?.find((o) => o.id === 'A')?.textHi || '');
    setOptBHi(q.options?.find((o) => o.id === 'B')?.textHi || '');
    setOptCHi(q.options?.find((o) => o.id === 'C')?.textHi || '');
    setOptDHi(q.options?.find((o) => o.id === 'D')?.textHi || '');
    setCorrectAnswer((q.correctAnswer || 'A').toUpperCase());
    setExplanation(q.explanation || '');
    setExplanationHi(q.explanationHi || '');
    setTopic(q.topic || '');
    setDifficulty(q.difficulty || 'medium');
    setExamLanguage((q.examLanguage as any) || 'both');
    setMarks(q.marks ?? 2);
    setNegativeMarks(q.negativeMarks ?? 0.5);
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionText.trim() || !optA.trim() || !optB.trim()) return;

    const options = [
      { id: 'A', text: optA.trim(), textHi: optAHi.trim() },
      { id: 'B', text: optB.trim(), textHi: optBHi.trim() },
      { id: 'C', text: optC.trim(), textHi: optCHi.trim() },
      { id: 'D', text: optD.trim(), textHi: optDHi.trim() },
    ].filter((o) => o.text.length > 0);

    const payload: any = {
      questionText: questionText.trim(),
      questionTextHi: questionTextHi.trim(),
      imageUrl: imageUrl.trim() || undefined,
      diagramUrl: imageUrl.trim() || undefined,
      options,
      correctAnswer: correctAnswer.toUpperCase(),
      explanation: explanation.trim(),
      explanationHi: explanationHi.trim(),
      categoryIds: taxonomy.categoryId ? [taxonomy.categoryId] : [],
      examIds: taxonomy.examId ? [taxonomy.examId] : [],
      subjectId: taxonomy.subjectId || subjects[0]?._id || null,
      chapterId: taxonomy.chapterId || null,
      topicId: taxonomy.topicId || null,
      topic: topic.trim() || taxonomy.topicName || '',
      difficulty,
      examLanguage,
      marks: Number(marks) || 2,
      negativeMarks: Math.max(0, Number(negativeMarks) || 0),
      status: 'published',
    };

    if (editingQuestion) {
      updateMutation.mutate({ id: editingQuestion._id, qData: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const handleScanDuplicates = async () => {
    setDupModalOpen(true);
    setDupScanning(true);
    try {
      const res = await questionsApi.scanDuplicates({
        subjectId: selectedSubject !== 'all' ? selectedSubject : undefined,
        examId: selectedExam !== 'all' ? selectedExam : undefined,
      });
      setDupResult(res);
    } catch (err: any) {
      showToast('error', err?.response?.data?.error || 'Duplicate scan failed');
    } finally {
      setDupScanning(false);
    }
  };

  const handleRemoveAllDuplicates = async () => {
    if (!dupResult?.groups?.length) return;
    const allIds = dupResult.groups.flatMap((g: any) => g.duplicateIds || []);
    if (allIds.length === 0) return;
    if (!confirm(`Delete ${allIds.length} duplicate copy/copies? The best version of each question will be kept.`)) return;
    setDupDeleting(true);
    try {
      const res = await questionsApi.removeDuplicates(allIds);
      showToast('success', res?.message || `Removed ${allIds.length} duplicates.`);
      queryClient.invalidateQueries({ queryKey: ['admin-questions'] });
      await handleScanDuplicates();
    } catch (err: any) {
      showToast('error', err?.response?.data?.error || 'Failed to remove duplicates');
    } finally {
      setDupDeleting(false);
    }
  };

  const handleVerifyBatch = async () => {
    setVerifyingBatch(true);
    try {
      const res = await questionsApi.verifyAnswers({
        subjectId: selectedSubject !== 'all' ? selectedSubject : undefined,
        examId: selectedExam !== 'all' ? selectedExam : undefined,
        onlyUnverified: true,
        useAi: true,
        limit: 15,
      });
      queryClient.invalidateQueries({ queryKey: ['admin-questions'] });
      const s = res?.summary || {};
      showToast(
        'success',
        `Verified ${res?.checked || 0} Qs: ${s.verified || 0} OK, ${s.flagged_wrong || 0} Flagged Wrong, ${s.needs_review || 0} Needs Review.`
      );
    } catch (err: any) {
      showToast('error', err?.response?.data?.error || 'Answer verification failed');
    } finally {
      setVerifyingBatch(false);
    }
  };

  const handleVerifySingle = async (id: string) => {
    setVerifyingOneId(id);
    try {
      const res = await questionsApi.verifyAnswers({ questionIds: [id], useAi: true, limit: 1 });
      queryClient.invalidateQueries({ queryKey: ['admin-questions'] });
      const v = res?.results?.[0]?.verification;
      showToast(
        v?.status === 'flagged_wrong' ? 'error' : 'success',
        `Check complete: ${v?.status?.replace('_', ' ').toUpperCase()}${v?.suggestedAnswer ? ` (Suggested: ${v.suggestedAnswer})` : ''}`
      );
    } catch (err: any) {
      showToast('error', err?.response?.data?.error || 'Verification failed');
    } finally {
      setVerifyingOneId(null);
    }
  };

  const handleApplyFix = async (id: string, suggestedAnswer: string) => {
    try {
      const res = await questionsApi.applyVerificationFix(id, suggestedAnswer);
      queryClient.invalidateQueries({ queryKey: ['admin-questions'] });
      showToast('success', res?.message || `Updated answer to ${suggestedAnswer}`);
    } catch (err: any) {
      showToast('error', err?.response?.data?.error || 'Failed to apply fix');
    }
  };

  const handleTranslateMissing = async () => {
    setTranslatingBatch(true);
    try {
      const res = await questionsApi.translateMissing({
        subjectId: selectedSubject !== 'all' ? selectedSubject : undefined,
        limit: 20,
      });
      queryClient.invalidateQueries({ queryKey: ['admin-questions'] });
      showToast('success', res?.message || 'Hindi translation complete!');
    } catch (err: any) {
      showToast('error', err?.response?.data?.error || 'Translation failed');
    } finally {
      setTranslatingBatch(false);
    }
  };

  const renderVerificationBadge = (q: QuestionItem) => {
    const v = q.verification;
    if (!v || !v.status || v.status === 'unverified') {
      return <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-semibold">Unverified</span>;
    }
    if (v.status === 'verified') {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-300/60 dark:border-emerald-500/30 font-bold" title={v.reason}>
          <ShieldCheck className="w-3 h-3" /> Verified {v.confidence ? `(${v.confidence}%)` : ''}
        </span>
      );
    }
    if (v.status === 'flagged_wrong') {
      return (
        <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-500/15 text-rose-800 dark:text-rose-300 border border-rose-300 dark:border-rose-500/40 font-bold" title={v.reason}>
          <AlertTriangle className="w-3 h-3" /> Wrong Key? {v.suggestedAnswer ? `→ ${v.suggestedAnswer}` : ''}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-500/40 font-bold" title={v.reason}>
        <AlertTriangle className="w-3 h-3" /> Needs Review
      </span>
    );
  };

  return (
    <div className="space-y-5">
      {toast && (
        <div
          className={`px-4 py-3 rounded-xl text-xs font-bold border flex items-center justify-between ${
            toast.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/50 border-rose-300 dark:border-rose-700 text-rose-800 dark:text-rose-200'
          }`}
        >
          <span>{toast.text}</span>
          <button onClick={() => setToast(null)} className="underline text-[11px] ml-4 cursor-pointer">Dismiss</button>
        </div>
      )}

      {/* Header & Smart Tools */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-3 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-brand-600 dark:text-brand-400" />
            Question Bank & Auto-Verifier
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Edit bilingual EN/HI questions inline, remove duplicates, auto-translate missing Hindi, and verify answer keys with Rules + AI.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleScanDuplicates}
            leftIcon={<Copy className="w-3.5 h-3.5 text-amber-500" />}
          >
            Scan Duplicates
          </Button>
          <Button
            variant="outline"
            size="sm"
            isLoading={verifyingBatch}
            onClick={handleVerifyBatch}
            leftIcon={<Sparkles className="w-3.5 h-3.5 text-emerald-500" />}
          >
            Auto-Verify (15 Qs)
          </Button>
          <Button
            variant="outline"
            size="sm"
            isLoading={translatingBatch}
            onClick={handleTranslateMissing}
            leftIcon={<Languages className="w-3.5 h-3.5 text-sky-500" />}
          >
            Translate Missing HI
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate('/questions/import')}
            leftIcon={<FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />}
          >
            Bulk Upload
          </Button>
          <Button
            size="sm"
            onClick={() => { resetForm(); setIsModalOpen(true); }}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Add Question
          </Button>
        </div>
      </div>

      {/* Multi-Tier Filter Bar */}
      <Card className="p-4 space-y-3">
        <div className="relative w-full">
          <Search className="w-4 h-4 absolute left-3.5 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search EN or HI question text, solution, or topic..."
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
            className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          <select
            value={selectedCategory}
            onChange={(e) => { setSelectedCategory(e.target.value); setPage(1); }}
            className="bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-2.5 py-2 text-xs text-slate-800 dark:text-slate-200"
          >
            <option value="all">All Categories</option>
            {categories.map((c: any) => <option key={c._id} value={c._id}>{c.name}</option>)}
          </select>

          <select
            value={selectedExam}
            onChange={(e) => { setSelectedExam(e.target.value); setPage(1); }}
            className="bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-2.5 py-2 text-xs text-slate-800 dark:text-slate-200"
          >
            <option value="all">All Exams / Classes</option>
            {exams.map((ex: any) => <option key={ex._id} value={ex._id}>{ex.name}</option>)}
          </select>

          <select
            value={selectedSubject}
            onChange={(e) => { setSelectedSubject(e.target.value); setPage(1); }}
            className="bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-2.5 py-2 text-xs text-slate-800 dark:text-slate-200"
          >
            <option value="all">All Subjects</option>
            {subjects.map((s: any) => <option key={s._id} value={s._id}>{s.name}</option>)}
          </select>

          <select
            value={selectedDifficulty}
            onChange={(e) => { setSelectedDifficulty(e.target.value); setPage(1); }}
            className="bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-2.5 py-2 text-xs text-slate-800 dark:text-slate-200"
          >
            <option value="all">All Difficulties</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>

          <select
            value={selectedVerification}
            onChange={(e) => { setSelectedVerification(e.target.value); setPage(1); }}
            className="bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl px-2.5 py-2 text-xs text-slate-800 dark:text-slate-200"
          >
            <option value="all">All Verification</option>
            <option value="flagged_wrong">🚨 Flagged Wrong</option>
            <option value="needs_review">⚠ Needs Review</option>
            <option value="verified">✓ Verified</option>
            <option value="unverified">Unverified</option>
          </select>

          <label className="flex items-center gap-2 px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-950 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={onlyMissingHindi}
              onChange={(e) => { setOnlyMissingHindi(e.target.checked); setPage(1); }}
            />
            <span>Missing Hindi</span>
          </label>
        </div>
      </Card>

      {/* Questions List */}
      {isLoading ? (
        <div className="p-12 text-center text-xs text-slate-500">Loading Question Bank...</div>
      ) : questions.length === 0 ? (
        <EmptyState
          icon={<HelpCircle className="w-8 h-8 text-brand-500" />}
          title="No matching questions found"
          description="Try clearing filters, or use Bulk Upload (JSON / Excel / PDF) to add questions."
          actionLabel="Add Single Question"
          onAction={() => { resetForm(); setIsModalOpen(true); }}
        />
      ) : (
        <div className="space-y-3">
          {questions.map((q, idx) => {
            const hasHi = HAS_DEVANAGARI.test(q.questionTextHi || '');
            const isFlagged = q.verification?.status === 'flagged_wrong';
            return (
              <Card
                key={q._id}
                className={`p-4 space-y-3 transition-colors ${
                  isFlagged ? 'border-rose-400/70 dark:border-rose-500/50 bg-rose-50/30 dark:bg-rose-950/10' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1.5 grow min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-mono text-xs text-brand-700 dark:text-brand-400 font-bold">
                        #{(page - 1) * 15 + idx + 1}
                      </span>
                      <Badge variant="primary" size="sm">{q.subjectId?.name || 'General'}</Badge>
                      {q.chapterId?.name && (
                        <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold">
                          Ch: {q.chapterId.name}
                        </span>
                      )}
                      {(q.topicId?.name || q.topic) && (
                        <span className="text-[10px] px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-500/10 text-amber-800 dark:text-amber-300 font-semibold border border-amber-300/60 dark:border-amber-500/20">
                          {q.topicId?.name || q.topic}
                        </span>
                      )}
                      <Badge variant={q.difficulty === 'easy' ? 'success' : q.difficulty === 'hard' ? 'danger' : 'warning'} size="sm">
                        {q.difficulty}
                      </Badge>
                      <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${hasHi ? 'bg-sky-100 dark:bg-sky-500/15 text-sky-800 dark:text-sky-300' : 'bg-amber-100 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300'}`}>
                        {hasHi ? 'EN + HI ✓' : 'EN only'}
                      </span>
                      {renderVerificationBadge(q)}
                    </div>

                    <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-relaxed">
                      {q.questionText}
                    </h4>
                    {hasHi && (
                      <p className="text-xs text-slate-600 dark:text-slate-400 font-hindi leading-relaxed">
                        {q.questionTextHi}
                      </p>
                    )}

                    {q.verification?.reason && q.verification.status !== 'unverified' && (
                      <div className="flex flex-wrap items-center gap-2 text-[11px] pt-0.5">
                        <span className={q.verification.status === 'flagged_wrong' ? 'text-rose-700 dark:text-rose-300 font-medium' : 'text-slate-500 dark:text-slate-400'}>
                          Verifier ({q.verification.provider}): {q.verification.reason}
                        </span>
                        {q.verification.status === 'flagged_wrong' && q.verification.suggestedAnswer && (
                          <button
                            type="button"
                            onClick={() => handleApplyFix(q._id, q.verification!.suggestedAnswer!)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold cursor-pointer"
                          >
                            <Wrench className="w-3 h-3" /> Apply Fix: {q.correctAnswer} → {q.verification.suggestedAnswer}
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={verifyingOneId === q._id}
                      onClick={() => handleVerifySingle(q._id)}
                      className="p-2 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded-xl disabled:opacity-50 cursor-pointer"
                      title="Auto-Verify Answer"
                    >
                      {verifyingOneId === q._id ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewQuestion(q)}
                      className="p-2 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      title="Preview"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(q)}
                      className="p-2 text-brand-600 dark:text-brand-400 hover:bg-brand-50 dark:hover:bg-brand-950/40 rounded-xl cursor-pointer"
                      title="Edit EN/HI & Answer"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm('Permanently delete this question?')) deleteMutation.mutate(q._id);
                      }}
                      className="p-2 text-slate-400 hover:text-rose-500 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                      title="Delete Question"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Options with Highlighted Correct Answer */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-2 border-t border-slate-200 dark:border-slate-800/60 text-xs">
                  {q.options?.map((opt) => {
                    const isAns = opt.id === q.correctAnswer;
                    return (
                      <div
                        key={opt.id}
                        className={`px-2.5 py-1.5 rounded-lg border flex items-center gap-1.5 truncate ${
                          isAns
                            ? 'bg-emerald-100 dark:bg-emerald-500/15 border-emerald-400 dark:border-emerald-500/40 text-emerald-900 dark:text-emerald-200 font-bold'
                            : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-400'
                        }`}
                      >
                        <span className="shrink-0 font-mono">{opt.id}.</span>
                        <span className="truncate">{opt.text}</span>
                        {isAns && <CheckCircle2 className="w-3.5 h-3.5 shrink-0 ml-auto text-emerald-600 dark:text-emerald-400" />}
                      </div>
                    );
                  })}
                </div>
              </Card>
            );
          })}

          {/* Pagination */}
          <div className="flex items-center justify-between p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs">
            <div className="text-slate-600 dark:text-slate-400">
              Page <span className="font-bold text-slate-900 dark:text-white">{pagination.page}</span> of{' '}
              <span className="font-bold text-slate-900 dark:text-white">{pagination.totalPages || 1}</span> ({pagination.total} total)
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)} leftIcon={<ChevronLeft className="w-3.5 h-3.5" />}>
                Prev
              </Button>
              <Button variant="outline" size="sm" disabled={page >= pagination.totalPages} onClick={() => setPage(page + 1)} rightIcon={<ChevronRight className="w-3.5 h-3.5" />}>
                Next
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ── BILINGUAL CREATE / EDIT MODAL WITH INLINE +ADD TAXONOMY ── */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingQuestion ? 'Edit Question (EN + HI)' : 'Add Bilingual Question'}
        subtitle="Pick or instantly +Add Category/Exam/Subject/Chapter/Topic, edit EN+HI text, and highlight the exact Answer Key."
        maxWidth="3xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <QuickTaxonomyPicker value={taxonomy} onChange={setTaxonomy} subjectRequired />

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Select label="Language" value={examLanguage} onChange={(e) => setExamLanguage(e.target.value as any)}>
              <option value="both">Bilingual (EN+HI)</option>
              <option value="en">English Only</option>
              <option value="hi">Hindi Only</option>
            </Select>
            <Select label="Difficulty" value={difficulty} onChange={(e) => setDifficulty(e.target.value as any)}>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </Select>
            <Input label="Marks (+)" type="number" step="0.5" value={marks} onChange={(e) => setMarks(Number(e.target.value))} />
            <Input label="Negative (-)" type="number" step="0.25" value={negativeMarks} onChange={(e) => setNegativeMarks(Number(e.target.value))} />
          </div>

          <Input label="Topic Tag (Optional)" placeholder="e.g. Profit & Loss, Constitution Articles" value={topic} onChange={(e) => setTopic(e.target.value)} />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Textarea label="Question (English) *" value={questionText} onChange={(e) => setQuestionText(e.target.value)} placeholder="Type question in English..." required />
            <Textarea label="प्रश्न (Hindi — optional, auto-translated if blank)" value={questionTextHi} onChange={(e) => setQuestionTextHi(e.target.value)} placeholder="हिंदी में प्रश्न लिखें..." />
          </div>

          <Input label="Diagram / Figure URL (Optional)" placeholder="https://..." value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} />

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Options & Correct Answer Key * (Click radio to mark Correct)
              </label>
              <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                Correct Answer: Option {correctAnswer}
              </span>
            </div>
            {[
              { id: 'A', en: optA, setEn: setOptA, hi: optAHi, setHi: setOptAHi, req: true },
              { id: 'B', en: optB, setEn: setOptB, hi: optBHi, setHi: setOptBHi, req: true },
              { id: 'C', en: optC, setEn: setOptC, hi: optCHi, setHi: setOptCHi, req: false },
              { id: 'D', en: optD, setEn: setOptD, hi: optDHi, setHi: setOptDHi, req: false },
            ].map((row) => (
              <div
                key={row.id}
                className={`p-2 rounded-xl border grid grid-cols-1 md:grid-cols-12 gap-2 items-center ${
                  correctAnswer === row.id
                    ? 'border-emerald-400 bg-emerald-50/70 dark:bg-emerald-950/25'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <label className="md:col-span-1 flex items-center gap-1.5 font-bold text-xs cursor-pointer">
                  <input
                    type="radio"
                    name="correctAnswerRadio"
                    checked={correctAnswer === row.id}
                    onChange={() => setCorrectAnswer(row.id)}
                  />
                  {row.id}
                </label>
                <div className="md:col-span-6">
                  <input
                    type="text"
                    required={row.req}
                    value={row.en}
                    onChange={(e) => row.setEn(e.target.value)}
                    placeholder={`Option ${row.id} (English)`}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  />
                </div>
                <div className="md:col-span-5">
                  <input
                    type="text"
                    value={row.hi}
                    onChange={(e) => row.setHi(e.target.value)}
                    placeholder={`विकल्प ${row.id} (Hindi)`}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Textarea label="Explanation (English) *" value={explanation} onChange={(e) => setExplanation(e.target.value)} placeholder="Step-by-step solution..." required />
            <Textarea label="व्याख्या (Hindi — optional)" value={explanationHi} onChange={(e) => setExplanationHi(e.target.value)} placeholder="चरण-दर-चरण हल..." />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button type="submit" isLoading={createMutation.isPending || updateMutation.isPending}>
              {editingQuestion ? 'Save Changes' : 'Add to Question Bank'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* ── DUPLICATE MANAGER MODAL ── */}
      <Modal
        isOpen={dupModalOpen}
        onClose={() => setDupModalOpen(false)}
        title="Duplicate Question Scanner"
        subtitle="Automatically keeps the richest version (Verified + Hindi + Explanation) and removes extra copies."
        maxWidth="2xl"
      >
        {dupScanning ? (
          <div className="py-10 text-center text-xs text-slate-500">Scanning Question Bank with SHA-256 fingerprints...</div>
        ) : dupResult ? (
          <div className="space-y-4 text-xs">
            <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div>
                Scanned <strong>{dupResult.scanned}</strong> questions · Found{' '}
                <strong className="text-amber-600">{dupResult.groupCount}</strong> duplicate group(s) ({dupResult.totalExtraCopies} extra copies)
              </div>
              {dupResult.totalExtraCopies > 0 && (
                <Button size="sm" isLoading={dupDeleting} onClick={handleRemoveAllDuplicates} className="bg-rose-600 hover:bg-rose-700 text-white">
                  Remove All {dupResult.totalExtraCopies} Duplicates
                </Button>
              )}
            </div>

            {dupResult.groups?.length === 0 ? (
              <div className="py-8 text-center text-emerald-700 dark:text-emerald-400 font-bold">
                ✓ Zero duplicate questions found! Your bank is clean.
              </div>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {dupResult.groups.map((g: any) => (
                  <div key={g.fingerprint} className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 dark:text-white truncate">{g.questionText}</span>
                      <Badge variant="warning" size="sm">{g.count} copies</Badge>
                    </div>
                    <p className="text-[11px] text-slate-500">Subject: {g.subjectName} · Will keep best copy & remove {g.duplicateIds.length}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : null}
      </Modal>

      {/* ── PREVIEW MODAL ── */}
      {previewQuestion && (
        <Modal
          isOpen={true}
          onClose={() => setPreviewQuestion(null)}
          title="Question Preview (EN + HI)"
          subtitle={`${previewQuestion.subjectId?.name || 'General'} • ${previewQuestion.difficulty}`}
        >
          <div className="space-y-4 text-xs">
            <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{previewQuestion.questionText}</p>
              {previewQuestion.questionTextHi && (
                <p className="text-sm text-slate-700 dark:text-slate-300 font-hindi">{previewQuestion.questionTextHi}</p>
              )}
            </div>
            <div className="space-y-2">
              {previewQuestion.options?.map((opt) => (
                <div
                  key={opt.id}
                  className={`p-3 rounded-xl border flex items-center justify-between ${
                    opt.id === previewQuestion.correctAnswer
                      ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-400 text-emerald-900 dark:text-emerald-200 font-bold'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <span>{opt.id}. {opt.text} {opt.textHi && opt.textHi !== opt.text ? ` / ${opt.textHi}` : ''}</span>
                  {opt.id === previewQuestion.correctAnswer && <Badge variant="success">Correct</Badge>}
                </div>
              ))}
            </div>
            {previewQuestion.explanation && (
              <div className="p-3 rounded-xl bg-brand-50 dark:bg-brand-500/10 border border-brand-200 dark:border-brand-500/30">
                <p className="font-bold text-brand-800 dark:text-brand-300 mb-1">Explanation</p>
                <p className="text-slate-700 dark:text-slate-300">{previewQuestion.explanation}</p>
                {previewQuestion.explanationHi && <p className="text-slate-600 dark:text-slate-400 mt-1 font-hindi">{previewQuestion.explanationHi}</p>}
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
};
