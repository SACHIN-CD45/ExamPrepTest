import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  FileCheck2,
  Plus,
  Edit2,
  Trash2,
  Search,
  Clock,
  Award,
  Layers,
  CheckCircle2,
  Calendar,
  Eye,
  Sparkles,
  ShieldCheck,
  FileCode,
  BookOpen,
  Tag,
  Flame,
  HelpCircle,
  FolderTree,
  Filter,
  CheckSquare,
  Square,
  Lock,
  Users,
  Radio
} from 'lucide-react';
import { testsApi, examsApi, questionsApi, subjectsApi } from '../../lib/api';
import { Button, Input, Select, Textarea, Modal, Badge, EmptyState, Card } from '../../components/ui';

interface MockTestItem {
  _id: string;
  title: string;
  description: string;
  examId: any;
  subjectId?: any;
  topic?: string;
  difficulty?: 'easy' | 'medium' | 'hard' | 'all_levels';
  type: 'practice' | 'full_mock' | 'sectional' | 'topic_wise' | 'pyq' | 'live' | 'daily_quiz';
  duration: number;
  totalMarks: number;
  positiveMarks: number;
  negativeMarks: number;
  questionIds: string[];
  questionSnapshots?: any[];
  status: 'draft' | 'scheduled' | 'live' | 'completed' | 'archived';
  startAt?: string;
  endAt?: string;
  createdAt: string;
}

const COMMON_TOPIC_SUGGESTIONS = [
  'Number System', 'Percentage & Profit Loss', 'Simple & Compound Interest',
  'Time, Speed & Distance', 'Time & Work', 'Ratio & Proportion', 'Algebra', 'Geometry & Mensuration', 'Trigonometry', 'Data Interpretation',
  'Coding-Decoding', 'Syllogism', 'Blood Relations', 'Seating Arrangement', 'Analogy & Classification', 'Non-Verbal Reasoning',
  'Indian Polity & Constitution', 'Modern Indian History', 'Physical & Indian Geography', 'General Science (Physics/Chem/Bio)', 'Static GK & Art Culture',
  'Reading Comprehension', 'Cloze Test', 'Spotting Errors & Grammar', 'Synonyms & Antonyms', 'Idioms & Phrases'
];

export const MockTestsScreen: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState('all');
  const [examCategoryFilter, setExamCategoryFilter] = useState('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [editingTest, setEditingTest] = useState<MockTestItem | null>(null);

  // Wizard Form State
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [examId, setExamId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard' | 'all_levels'>('medium');
  const [testType, setTestType] = useState<'practice' | 'full_mock' | 'sectional' | 'topic_wise' | 'pyq' | 'live' | 'daily_quiz'>('full_mock');
  const [duration, setDuration] = useState<number>(60);
  const [totalMarks, setTotalMarks] = useState<number>(200);
  const [positiveMarks, setPositiveMarks] = useState<number>(2);
  const [negativeMarks, setNegativeMarks] = useState<number>(0.50);
  const [selectedQuestionIds, setSelectedQuestionIds] = useState<string[]>([]);
  const [status, setStatus] = useState<'draft' | 'scheduled' | 'live'>('scheduled');
  const [isFree, setIsFree] = useState(false);
  const [startAt, setStartAt] = useState('');
  const [endAt, setEndAt] = useState('');

  // Step 2 Question Bank filter in Wizard
  const [qSearch, setQSearch] = useState('');
  const [qSubjectFilter, setQSubjectFilter] = useState('all');

  const { data: testsData, isLoading } = useQuery({
    queryKey: ['admin-tests'],
    queryFn: () => testsApi.getAll(),
  });

  const { data: examsData } = useQuery({
    queryKey: ['admin-exams'],
    queryFn: () => examsApi.getAll(),
  });

  const { data: subjectsData } = useQuery({
    queryKey: ['admin-subjects'],
    queryFn: () => subjectsApi.getAll(),
  });

  const { data: questionsData } = useQuery({
    queryKey: ['admin-questions-select'],
    queryFn: () => questionsApi.getPaginated({ limit: 200 }),
  });

  const tests: (MockTestItem & { isFree?: boolean; attemptsCount?: number; accessType?: string })[] = testsData?.tests || [];
  const exams = examsData?.exams || [];
  const subjects = subjectsData?.subjects || [];
  const availableQuestions = questionsData?.questions || [];

  const createMutation = useMutation({
    mutationFn: (tData: any) => testsApi.create(tData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-tests'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard-stats'] });
      setIsModalOpen(false);
      resetForm();
    },
    onError: (err: any) => alert(err?.response?.data?.error || 'Failed to create test'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, tData }: { id: string; tData: any }) => testsApi.update(id, tData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-tests'] });
      setIsModalOpen(false);
      resetForm();
    },
    onError: (err: any) => alert(err?.response?.data?.error || 'Failed to update test'),
  });

  const toggleAccessMutation = useMutation({
    mutationFn: (id: string) => testsApi.toggleAccess(id),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['admin-tests'] });
      alert(data.message || 'Access updated!');
    },
    onError: (err: any) => alert(err?.response?.data?.error || 'Failed to toggle access'),
  });

  const [isAutoModalOpen, setIsAutoModalOpen] = useState(false);
  const [autoExamId, setAutoExamId] = useState('');
  const [autoTestType, setAutoTestType] = useState('full_mock');
  const [autoTopic, setAutoTopic] = useState('');
  const [autoCount, setAutoCount] = useState(25);

  const autoGenerateMutation = useMutation({
    mutationFn: (payload: any) => testsApi.autoGeneratePaper(payload),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['admin-tests'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard-stats'] });
      setIsAutoModalOpen(false);
      alert(data.message || '🎉 Mock Test Auto-Generated and Published Live to Student App!');
    },
    onError: (err: any) => alert(err?.response?.data?.error || 'Failed to auto-generate mock test'),
  });

  const archiveMutation = useMutation({
    mutationFn: (id: string) => testsApi.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-tests'] }),
    onError: (err: any) => alert(err?.response?.data?.error || 'Failed to archive test'),
  });

  const resetForm = () => {
    setEditingTest(null);
    setCurrentStep(1);
    setTitle('');
    setDescription('');
    setExamId(exams[0]?._id || '');
    setSubjectId('');
    setTopic('');
    setDifficulty('medium');
    setTestType('full_mock');
    setDuration(60);
    setTotalMarks(200);
    setPositiveMarks(2);
    setNegativeMarks(0.50);
    setSelectedQuestionIds([]);
    setStatus('scheduled');
    setIsFree(false);
    setStartAt('');
    setEndAt('');
    setQSearch('');
    setQSubjectFilter('all');
  };

  const handleOpenEdit = (t: MockTestItem & { isFree?: boolean; accessType?: string }) => {
    setEditingTest(t);
    setCurrentStep(1);
    setTitle(t.title);
    setDescription(t.description || '');
    setExamId(t.examId?._id || t.examId || '');
    setSubjectId(t.subjectId?._id || t.subjectId || '');
    setTopic(t.topic || '');
    setDifficulty(t.difficulty || 'medium');
    setTestType(t.type);
    setDuration(t.duration);
    setTotalMarks(t.totalMarks);
    setPositiveMarks(t.positiveMarks);
    setNegativeMarks(t.negativeMarks);
    setSelectedQuestionIds(t.questionIds || []);
    setStatus(t.status as any);
    setIsFree(t.isFree === true || t.accessType === 'free');
    setStartAt(t.startAt ? new Date(t.startAt).toISOString().slice(0, 16) : '');
    setEndAt(t.endAt ? new Date(t.endAt).toISOString().slice(0, 16) : '');
    setIsModalOpen(true);
  };

  const handleSave = () => {
    if (!title.trim() || !examId) return;

    const payload = {
      title,
      description,
      examId,
      subjectId: subjectId || null,
      topic: topic.trim(),
      difficulty,
      type: testType,
      duration: Number(duration) || 60,
      totalMarks: Number(totalMarks) || 200,
      positiveMarks: Number(positiveMarks) || 2,
      negativeMarks: Number(negativeMarks) || 0.50,
      questionIds: selectedQuestionIds,
      status,
      isFree,
      requiresPass: !isFree,
      accessType: isFree ? 'free' : 'pass_required',
      startAt: startAt ? new Date(startAt).toISOString() : null,
      endAt: endAt ? new Date(endAt).toISOString() : null,
      liveStartDate: startAt ? new Date(startAt).toISOString() : null,
      liveEndDate: endAt ? new Date(endAt).toISOString() : null,
    };

    if (editingTest) {
      updateMutation.mutate({ id: editingTest._id, tData: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const toggleQuestionSelect = (qId: string) => {
    setSelectedQuestionIds(prev => 
      prev.includes(qId) ? prev.filter(id => id !== qId) : [...prev, qId]
    );
  };

  const filteredWizardQuestions = availableQuestions.filter((q: any) => {
    const matchesSearch = q.questionText.toLowerCase().includes(qSearch.toLowerCase()) ||
                          (q.topic && q.topic.toLowerCase().includes(qSearch.toLowerCase()));
    const matchesSubject = qSubjectFilter === 'all' || q.subjectId?._id === qSubjectFilter || q.subjectId === qSubjectFilter;
    return matchesSearch && matchesSubject;
  });

  const handleSelectAllFilteredQuestions = () => {
    const ids = filteredWizardQuestions.map((q: any) => q._id);
    setSelectedQuestionIds(prev => Array.from(new Set([...prev, ...ids])));
  };

  const handleDeselectAllFilteredQuestions = () => {
    const ids = new Set(filteredWizardQuestions.map((q: any) => q._id));
    setSelectedQuestionIds(prev => prev.filter(id => !ids.has(id)));
  };

  const filteredTests = tests.filter(t => {
    const matchesSearch = t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (t.topic && t.topic.toLowerCase().includes(searchQuery.toLowerCase())) ||
                          (t.subjectId?.name && t.subjectId.name.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesType = typeFilter === 'all' || t.type === typeFilter;
    const matchesSubject = selectedSubjectFilter === 'all' || 
                           t.subjectId?._id === selectedSubjectFilter || 
                           t.subjectId === selectedSubjectFilter;
    const matchesCategory = examCategoryFilter === 'all' ||
                            (t.examId?.name && t.examId.name.toLowerCase().includes(examCategoryFilter.toLowerCase())) ||
                            (t.title && t.title.toLowerCase().includes(examCategoryFilter.toLowerCase()));
    return matchesSearch && matchesType && matchesSubject && matchesCategory;
  });

  return (
    <div className="space-y-6">
      {/* ── HEADER ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
        <div>
          <h1 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <FileCheck2 className="w-5 h-5 text-indigo-400" />
            Mock Tests & CBT Test Manager
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Build Full Mocks, Subject Sectionals, Topic-Wise Chapter Tests & Live Arenas for government exams.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="outline"
            onClick={() => {
              setAutoExamId(exams[0]?._id || '');
              setAutoTestType('full_mock');
              setAutoCount(25);
              setIsAutoModalOpen(true);
            }}
            leftIcon={<Sparkles className="w-4 h-4 text-amber-400" />}
            className="border-amber-500/30 text-amber-300 hover:bg-amber-500/10 font-bold"
          >
            ⚡ 1-Click Auto-Generate Mock
          </Button>

          <Button
            variant="secondary"
            onClick={() => navigate('/mock-tests/upload-studio')}
            leftIcon={<FileCode className="w-4 h-4 text-indigo-400" />}
          >
            Raw Paper Upload Studio
          </Button>

          <Button
            onClick={() => { resetForm(); setIsModalOpen(true); }}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Manual Test
          </Button>
        </div>
      </div>

      {/* ── EXAM CATEGORY TABS (SSC, RAILWAY, BANKING, DEFENCE) ── */}
      <div className="p-3 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-black uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
            <Award className="h-3.5 w-3.5" /> Exam Category Test Papers:
          </span>
          <span className="text-[11px] text-slate-400">
            Click to view / manage specific exam papers
          </span>
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          {[
            { id: 'all', label: 'All Exam Papers', icon: '⚡' },
            { id: 'ssc', label: '🏛️ SSC (CGL / CHSL / MTS / GD)', icon: '🏛️' },
            { id: 'railway', label: '🚆 Railway (NTPC / Group D)', icon: '🚆' },
            { id: 'bank', label: '🏦 Banking (IBPS / SBI / PO)', icon: '🏦' },
            { id: 'defence', label: '👮 Defence & Police (SI / NDA)', icon: '👮' },
            { id: 'state', label: '📜 State PSC & Teaching', icon: '📜' }
          ].map(cat => (
            <button
              key={cat.id}
              onClick={() => setExamCategoryFilter(cat.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                examCategoryFilter === cat.id
                  ? 'bg-brand-600 text-white shadow-md border border-brand-400/50'
                  : 'bg-slate-850 text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-750'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── SUMMARY STATS PILLS ── */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="p-3.5 bg-slate-900 border border-slate-800/80 rounded-2xl flex items-center justify-between">
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-400">Total Tests</p>
            <p className="text-xl font-black text-white">{filteredTests.length}</p>
          </div>
          <div className="p-2 bg-indigo-500/10 text-indigo-400 rounded-xl">
            <FileCheck2 className="w-5 h-5" />
          </div>
        </div>

        <div className="p-3.5 bg-slate-900 border border-slate-800/80 rounded-2xl flex items-center justify-between">
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-400">Full Mocks</p>
            <p className="text-xl font-black text-white">{filteredTests.filter(t => t.type === 'full_mock').length}</p>
          </div>
          <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-xl">
            <Layers className="w-5 h-5" />
          </div>
        </div>

        <div className="p-3.5 bg-slate-900 border border-slate-800/80 rounded-2xl flex items-center justify-between">
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-400">Subject Sectionals</p>
            <p className="text-xl font-black text-white">{filteredTests.filter(t => t.type === 'sectional').length}</p>
          </div>
          <div className="p-2 bg-purple-500/10 text-purple-400 rounded-xl">
            <BookOpen className="w-5 h-5" />
          </div>
        </div>

        <div className="p-3.5 bg-slate-900 border border-slate-800/80 rounded-2xl flex items-center justify-between">
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-400">Topic Tests</p>
            <p className="text-xl font-black text-amber-400">{filteredTests.filter(t => t.type === 'topic_wise').length}</p>
          </div>
          <div className="p-2 bg-amber-500/10 text-amber-400 rounded-xl">
            <FolderTree className="w-5 h-5" />
          </div>
        </div>

        <div className="p-3.5 bg-slate-900 border border-slate-800/80 rounded-2xl flex items-center justify-between">
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-400">Live Arenas</p>
            <p className="text-xl font-black text-rose-400">{filteredTests.filter(t => t.type === 'live' || t.status === 'live').length}</p>
          </div>
          <div className="p-2 bg-rose-500/10 text-rose-400 rounded-xl">
            <Flame className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* ── FILTER CONTROLS ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-slate-900/60 rounded-2xl border border-slate-800">
        <div className="flex flex-wrap items-center gap-1.5 overflow-x-auto">
          {[
            { id: 'all', label: 'All Tests' },
            { id: 'full_mock', label: 'Full Mocks' },
            { id: 'sectional', label: 'Subject-Wise' },
            { id: 'topic_wise', label: 'Topic-Wise' },
            { id: 'pyq', label: 'PYQ Papers' },
            { id: 'live', label: 'Live Arenas' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setTypeFilter(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                typeFilter === tab.id
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <select
            value={selectedSubjectFilter}
            onChange={(e) => setSelectedSubjectFilter(e.target.value)}
            aria-label="Filter tests by subject"
            className="h-9 px-3 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-300 focus:outline-none focus:border-indigo-500"
          >
            <option value="all">All Subjects</option>
            {subjects.map((s: any) => (
              <option key={s._id} value={s._id}>{s.name}</option>
            ))}
          </select>

          <div className="relative w-full sm:w-60">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search tests, topics..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-9 pl-9 pr-3 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>
      </div>

      {/* ── TESTS GRID ── */}
      {filteredTests.length === 0 ? (
        <EmptyState
          title="No mock tests found"
          description="Create your first test or upload full question papers using the upload studio."
          actionText="Create Mock Test"
          onAction={() => { resetForm(); setIsModalOpen(true); }}
          icon={<FileCheck2 className="w-12 h-12 text-slate-500" />}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTests.map((t) => (
            <Card
              key={t._id}
              className="p-5 border border-slate-800 hover:border-slate-700 bg-slate-900/90 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="brand" size="sm">
                        {t.examId?.name || 'Gov Exam'}
                      </Badge>
                      <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 text-[10px] font-bold capitalize">
                        {t.type === 'topic_wise' ? 'Topic Test' : t.type === 'sectional' ? 'Subject Test' : t.type === 'full_mock' ? 'Full Mock' : t.type === 'pyq' ? 'PYQ' : t.type}
                      </span>
                      {t.difficulty && (
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          t.difficulty === 'easy' ? 'bg-emerald-500/10 text-emerald-400' :
                          t.difficulty === 'hard' ? 'bg-rose-500/10 text-rose-400' :
                          'bg-amber-500/10 text-amber-400'
                        }`}>
                          {t.difficulty}
                        </span>
                      )}

                      {/* Paywall Access Badge */}
                      {t.isFree || t.accessType === 'free' ? (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-extrabold flex items-center gap-1">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                          FREE DEMO
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[10px] font-extrabold flex items-center gap-1">
                          <Lock className="w-2.5 h-2.5" />
                          TEST PASS (₹49)
                        </span>
                      )}
                    </div>

                    <h3 className="text-sm font-bold text-slate-100 mt-2 leading-snug">
                      {t.title}
                    </h3>

                    {(t.subjectId?.name || t.topic) && (
                      <div className="flex items-center gap-1.5 text-xs text-indigo-400 font-medium mt-1">
                        {t.subjectId?.name && <span>{t.subjectId.name}</span>}
                        {t.subjectId?.name && t.topic && <span>•</span>}
                        {t.topic && <span className="text-amber-300 font-semibold">{t.topic}</span>}
                      </div>
                    )}

                    {/* Live Window Schedule if present */}
                    {t.startAt && (
                      <div className="text-[11px] text-rose-400 font-semibold flex items-center gap-1.5 mt-1.5 bg-rose-950/30 px-2 py-1 rounded-lg border border-rose-900/40">
                        <Clock className="w-3.5 h-3.5" />
                        <span>Live Window: {new Date(t.startAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}</span>
                        {t.endAt && <span>- {new Date(t.endAt).toLocaleTimeString([], { timeStyle: 'short' })}</span>}
                      </div>
                    )}
                  </div>
                  
                  <Badge variant={t.status === 'live' ? 'danger' : t.status === 'scheduled' ? 'success' : 'default'} pulse={t.status === 'live'}>
                    {t.status}
                  </Badge>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] bg-slate-950/60 p-3 rounded-xl border border-slate-800/60 font-mono">
                  <div>Duration: <span className="text-white font-bold">{t.duration} Mins</span></div>
                  <div>Marks: <span className="text-white font-bold">{t.totalMarks} Total</span></div>
                  <div>Questions: <span className="text-indigo-400 font-bold">{t.questionIds?.length || 0} MCQs</span></div>
                  <div>Marking: <span className="text-emerald-400 font-bold">+{t.positiveMarks} / -{t.negativeMarks}</span></div>
                </div>

                {/* Real Submissions Telemetry */}
                <div className="flex items-center justify-between text-[11px] px-3 py-2 rounded-xl bg-slate-950/80 border border-slate-800 text-slate-300">
                  <span className="text-slate-400 font-medium">Real Submissions:</span>
                  <span className="font-extrabold text-white flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-indigo-400" />
                    {t.attemptsCount || 0} Candidates
                  </span>
                </div>

                {t.description && (
                  <p className="text-xs text-slate-400 line-clamp-2">{t.description}</p>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-800/80">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => toggleAccessMutation.mutate(t._id)}
                  isLoading={toggleAccessMutation.isPending}
                  className={`text-xs font-bold ${
                    t.isFree || t.accessType === 'free'
                      ? 'border-amber-500/40 text-amber-300 hover:bg-amber-500/10'
                      : 'border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/10'
                  }`}
                >
                  {t.isFree || t.accessType === 'free' ? 'Set Paid 🔒' : 'Set Free 🟢'}
                </Button>

                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleOpenEdit(t)}
                    leftIcon={<Edit2 className="w-3.5 h-3.5" />}
                  >
                    Edit
                  </Button>
                  <button
                    onClick={() => archiveMutation.mutate(t._id)}
                    className="p-2 text-slate-400 hover:text-rose-400 rounded-xl hover:bg-slate-800 transition-colors"
                    title="Archive Test"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* ── CREATE / EDIT MOCK TEST MULTI-STEP MODAL ── */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingTest ? 'Edit Mock Test' : 'Create Mock Test Wizard'}
        subtitle={`Step ${currentStep} of 2: ${currentStep === 1 ? 'Exam, Access, Schedule & Marking' : 'Question Bank Attachment'}`}
        maxWidth="3xl"
      >
        <div className="space-y-5">
          {/* Step tabs */}
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            {[1, 2].map((step) => (
              <button
                key={step}
                type="button"
                onClick={() => setCurrentStep(step)}
                className={`flex items-center gap-2 text-xs font-bold ${
                  currentStep === step ? 'text-indigo-400' : 'text-slate-500'
                }`}
              >
                <span className={`w-6 h-6 rounded-full flex items-center justify-center border text-[11px] ${
                  currentStep === step
                    ? 'bg-indigo-600 text-white border-indigo-500'
                    : 'bg-slate-800 border-slate-700'
                }`}>
                  {step}
                </span>
                <span>{step === 1 ? 'Step 1: Test Pattern & Access' : 'Step 2: Attach Questions'}</span>
              </button>
            ))}
          </div>

          {/* Step 1: Basic Info */}
          {currentStep === 1 && (
            <div className="space-y-4">
              <Input
                label="Mock Test Title *"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. SSC CGL 2026 - Percentage & Profit Loss Chapter Test"
                required
              />

              {/* PAYWALL ACCESS CONTROL */}
              <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-black text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Lock className="w-4 h-4" /> Paywall Access Control
                  </label>
                  <span className="text-[11px] text-slate-400">Control student paywall lock status</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div
                    onClick={() => setIsFree(true)}
                    className={`p-3.5 rounded-xl border flex items-start gap-3 cursor-pointer transition-all ${
                      isFree
                        ? 'bg-emerald-950/50 border-emerald-500/60 text-white shadow-xs'
                        : 'bg-slate-900/50 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <input
                      type="radio"
                      name="accessTypeRadio"
                      checked={isFree}
                      onChange={() => setIsFree(true)}
                      className="mt-0.5 text-emerald-500 focus:ring-emerald-500 cursor-pointer"
                    />
                    <div>
                      <span className="text-xs font-black text-emerald-400 block">🟢 Free Mock Test (Demo)</span>
                      <span className="text-[11px] text-slate-400 block mt-0.5">Open to all candidates without requiring any subscription or pass.</span>
                    </div>
                  </div>

                  <div
                    onClick={() => setIsFree(false)}
                    className={`p-3.5 rounded-xl border flex items-start gap-3 cursor-pointer transition-all ${
                      !isFree
                        ? 'bg-amber-950/50 border-amber-500/60 text-white shadow-xs'
                        : 'bg-slate-900/50 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <input
                      type="radio"
                      name="accessTypeRadio"
                      checked={!isFree}
                      onChange={() => setIsFree(false)}
                      className="mt-0.5 text-amber-500 focus:ring-amber-500 cursor-pointer"
                    />
                    <div>
                      <span className="text-xs font-black text-amber-400 block">🔒 Premium (Test Pass - ₹49)</span>
                      <span className="text-[11px] text-slate-400 block mt-0.5">Locks test behind Examlyn Test Pass paywall for paid candidates.</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Select
                  label="Target Exam *"
                  value={examId}
                  onChange={(e) => setExamId(e.target.value)}
                >
                  <option value="">Select Exam</option>
                  {exams.map((e: any) => (
                    <option key={e._id} value={e._id}>{e.name} ({e.conductingBody})</option>
                  ))}
                </Select>

                <Select
                  label="Test Classification / Type *"
                  value={testType}
                  onChange={(e) => setTestType(e.target.value as any)}
                >
                  <option value="full_mock">Full-Length Mock Test (All Subjects)</option>
                  <option value="sectional">Subject Sectional Test (e.g. Quant, Reasoning)</option>
                  <option value="topic_wise">Topic-Wise / Chapter Mock Test</option>
                  <option value="pyq">Official Previous Year Paper (PYQ)</option>
                  <option value="live">Live Mega Mock Arena (Timed Air)</option>
                  <option value="daily_quiz">Daily Speed Quiz (10-15 Qs)</option>
                </Select>
              </div>

              {/* LIVE ARENA TIMED WINDOW */}
              {testType === 'live' && (
                <div className="p-4 rounded-2xl bg-rose-950/30 border border-rose-900/50 space-y-3">
                  <label className="text-xs font-black text-rose-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Radio className="w-4 h-4" /> Live Arena Examination Window Schedule
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1.5">
                        Live Start Date & Time
                      </label>
                      <input
                        type="datetime-local"
                        value={startAt}
                        onChange={(e) => setStartAt(e.target.value)}
                        className="w-full h-10 px-3 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-rose-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-300 mb-1.5">
                        Live End Date & Time
                      </label>
                      <input
                        type="datetime-local"
                        value={endAt}
                        onChange={(e) => setEndAt(e.target.value)}
                        className="w-full h-10 px-3 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-rose-500"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Subject & Topic Mapping */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-slate-950/60 border border-slate-800">
                <Select
                  label="Subject (e.g. Maths, Reasoning, GS, English)"
                  value={subjectId}
                  onChange={(e) => setSubjectId(e.target.value)}
                >
                  <option value="">All Subjects (Combined)</option>
                  {subjects.map((s: any) => (
                    <option key={s._id} value={s._id}>{s.name}</option>
                  ))}
                </Select>

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1.5">
                    Topic / Chapter Name
                  </label>
                  <input
                    type="text"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="e.g. Percentage & Profit Loss"
                    className="w-full h-10 px-3 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                {/* Topic quick suggestions */}
                <div className="col-span-1 sm:col-span-2 space-y-1 pt-1">
                  <p className="text-[11px] text-slate-400 font-medium">Quick Topic Suggestions (Click to fill):</p>
                  <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto no-scrollbar">
                    {COMMON_TOPIC_SUGGESTIONS.map(tName => (
                      <button
                        key={tName}
                        type="button"
                        onClick={() => setTopic(tName)}
                        className={`text-[10px] px-2 py-0.5 rounded-lg border transition-colors ${
                          topic === tName
                            ? 'bg-indigo-600 text-white border-indigo-500'
                            : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white hover:border-slate-700'
                        }`}
                      >
                        {tName}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Pattern, Marks & Difficulty */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <Input
                  label="Duration (Mins) *"
                  type="number"
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                  required
                />
                <Input
                  label="Total Marks *"
                  type="number"
                  value={totalMarks}
                  onChange={(e) => setTotalMarks(Number(e.target.value))}
                  required
                />
                <Input
                  label="Positive Mark *"
                  type="number"
                  step="0.25"
                  value={positiveMarks}
                  onChange={(e) => setPositiveMarks(Number(e.target.value))}
                  required
                />
                <Input
                  label="Negative Penalty *"
                  type="number"
                  step="0.05"
                  value={negativeMarks}
                  onChange={(e) => setNegativeMarks(Number(e.target.value))}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Select
                  label="Difficulty Level"
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as any)}
                >
                  <option value="easy">Easy (Foundational)</option>
                  <option value="medium">Moderate (Exam Standard)</option>
                  <option value="hard">Hard (Advanced Level)</option>
                  <option value="all_levels">Mixed Levels</option>
                </Select>

                <Select
                  label="Test Visibility Status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as any)}
                >
                  <option value="scheduled">Scheduled (Active in Series)</option>
                  <option value="live">Live Arena (Pinned on Home)</option>
                  <option value="draft">Draft (Hidden)</option>
                </Select>
              </div>

              <div className="flex justify-end pt-2">
                <Button
                  type="button"
                  onClick={() => setCurrentStep(2)}
                  disabled={!title.trim() || !examId}
                >
                  Next: Attach Questions ({selectedQuestionIds.length} Selected) →
                </Button>
              </div>
            </div>
          )}

          {/* Step 2: Question Matrix Selection */}
          {currentStep === 2 && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-slate-950 rounded-2xl border border-slate-800">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-indigo-400">
                    {selectedQuestionIds.length} Questions Attached
                  </span>
                  <span className="text-slate-600">•</span>
                  <button
                    type="button"
                    onClick={handleSelectAllFilteredQuestions}
                    className="text-xs text-emerald-400 hover:underline font-bold"
                  >
                    Select Filtered ({filteredWizardQuestions.length})
                  </button>
                  <span className="text-slate-600">•</span>
                  <button
                    type="button"
                    onClick={handleDeselectAllFilteredQuestions}
                    className="text-xs text-rose-400 hover:underline font-bold"
                  >
                    Clear Filtered
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={qSubjectFilter}
                    onChange={(e) => setQSubjectFilter(e.target.value)}
                    aria-label="Filter questions by subject in wizard"
                    className="h-8 px-2 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-300"
                  >
                    <option value="all">All Subjects</option>
                    {subjects.map((s: any) => (
                      <option key={s._id} value={s._id}>{s.name}</option>
                    ))}
                  </select>

                  <input
                    type="text"
                    placeholder="Search question text..."
                    value={qSearch}
                    onChange={(e) => setQSearch(e.target.value)}
                    className="h-8 px-3 bg-slate-900 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 w-44"
                  />
                </div>
              </div>

              {/* Questions List */}
              <div className="max-h-80 overflow-y-auto space-y-2 pr-1">
                {filteredWizardQuestions.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-8">
                    No matching questions in Question Bank. You can also import questions via Paper Upload Studio.
                  </p>
                ) : (
                  filteredWizardQuestions.map((q: any) => {
                    const isSelected = selectedQuestionIds.includes(q._id);
                    return (
                      <div
                        key={q._id}
                        onClick={() => toggleQuestionSelect(q._id)}
                        className={`p-3 rounded-xl border flex items-start gap-3 cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-indigo-950/40 border-indigo-500/50 text-white'
                            : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <div className="pt-0.5">
                          {isSelected ? (
                            <CheckSquare className="w-4 h-4 text-indigo-400 shrink-0" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-600 shrink-0" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium leading-relaxed line-clamp-2">
                            {q.questionText}
                          </p>
                          <div className="flex items-center gap-2 mt-1.5 text-[10px] text-slate-400">
                            <span className="px-1.5 py-0.2 bg-slate-800 rounded text-slate-300 font-bold">
                              {q.subjectId?.name || 'General'}
                            </span>
                            {q.topic && (
                              <span className="text-amber-300 font-semibold">{q.topic}</span>
                            )}
                            <span>•</span>
                            <span className="capitalize">{q.difficulty}</span>
                            <span>•</span>
                            <span className="text-emerald-400 font-bold">Ans: {q.correctAnswer}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-800">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setCurrentStep(1)}
                >
                  ← Back to Config
                </Button>

                <Button
                  type="button"
                  onClick={handleSave}
                  isLoading={createMutation.isPending || updateMutation.isPending}
                >
                  {editingTest ? 'Update Mock Test' : 'Publish Mock Test'}
                </Button>
              </div>
            </div>
          )}
        </div>
      </Modal>

      {/* ── 1-CLICK EXAM PAPER AUTO-BUILDER MODAL ── */}
      {isAutoModalOpen && (
        <Modal
          isOpen={isAutoModalOpen}
          onClose={() => setIsAutoModalOpen(false)}
          title="⚡ 1-Click Exam Mock Paper Auto-Builder"
          subtitle="Select target exam and topics to automatically assemble questions with answer keys and publish immediately."
          maxWidth="lg"
        >
          <div className="space-y-4">
            <div className="p-3 rounded-2xl bg-brand-950/40 border border-brand-500/30 space-y-2">
              <span className="text-[11px] font-black uppercase text-amber-400 flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5" /> 1-Click High-Yield Paper Presets:
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const ssc = exams.find((e: any) => e.name.toLowerCase().includes('ssc'));
                    if (ssc) setAutoExamId(ssc._id);
                    setAutoTestType('full_mock');
                    setAutoTopic('All Syllabus Sections');
                    setAutoCount(25);
                  }}
                  className="p-2 rounded-xl bg-slate-900 border border-slate-700 hover:border-brand-400 text-left text-xs font-bold text-slate-200"
                >
                  🏛️ SSC CGL Tier-1 Mock (25 Qs)
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const rly = exams.find((e: any) => e.name.toLowerCase().includes('railway') || e.name.toLowerCase().includes('rrb'));
                    if (rly) setAutoExamId(rly._id);
                    setAutoTestType('full_mock');
                    setAutoTopic('General Science & Maths');
                    setAutoCount(25);
                  }}
                  className="p-2 rounded-xl bg-slate-900 border border-slate-700 hover:border-brand-400 text-left text-xs font-bold text-slate-200"
                >
                  🚆 Railway NTPC Booster (25 Qs)
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const bnk = exams.find((e: any) => e.name.toLowerCase().includes('bank') || e.name.toLowerCase().includes('ibps'));
                    if (bnk) setAutoExamId(bnk._id);
                    setAutoTestType('sectional');
                    setAutoTopic('Reasoning & Speed Maths');
                    setAutoCount(20);
                  }}
                  className="p-2 rounded-xl bg-slate-900 border border-slate-700 hover:border-brand-400 text-left text-xs font-bold text-slate-200"
                >
                  🏦 Banking Speed Drill (20 Qs)
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAutoTestType('topic_wise');
                    setAutoTopic('Percentage & Profit Loss');
                    setAutoCount(15);
                  }}
                  className="p-2 rounded-xl bg-slate-900 border border-slate-700 hover:border-brand-400 text-left text-xs font-bold text-slate-200"
                >
                  🎯 Topic-Wise Special Capsule
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <Select
                label="Target Exam *"
                value={autoExamId}
                onChange={(e) => setAutoExamId(e.target.value)}
              >
                {exams.map((e: any) => (
                  <option key={e._id} value={e._id}>{e.name} ({e.conductingBody})</option>
                ))}
              </Select>

              <div className="grid grid-cols-2 gap-3">
                <Select
                  label="Paper Type"
                  value={autoTestType}
                  onChange={(e) => setAutoTestType(e.target.value as any)}
                >
                  <option value="full_mock">Full Syllabus Mock</option>
                  <option value="sectional">Subject Sectional</option>
                  <option value="topic_wise">Topic Capsule</option>
                </Select>

                <Select
                  label="Questions Count"
                  value={autoCount}
                  onChange={(e) => setAutoCount(Number(e.target.value))}
                >
                  <option value={15}>15 Questions (Speed Drill)</option>
                  <option value={25}>25 Questions (Sectional)</option>
                  <option value={50}>50 Questions (Half Mock)</option>
                  <option value={100}>100 Questions (Full Mock)</option>
                </Select>
              </div>

              <Input
                label="Topic / Chapter Name (Optional)"
                placeholder="e.g. Number System, Indian Polity, or All Topics"
                value={autoTopic}
                onChange={(e) => setAutoTopic(e.target.value)}
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
              <Button
                variant="ghost"
                onClick={() => setIsAutoModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                onClick={() => {
                  autoGenerateMutation.mutate({
                    examId: autoExamId || exams[0]?._id,
                    testType: autoTestType,
                    topic: autoTopic,
                    count: autoCount
                  });
                }}
                isLoading={autoGenerateMutation.isPending}
                leftIcon={<Sparkles className="h-4 w-4" />}
              >
                Assemble & Publish Mock Now
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
