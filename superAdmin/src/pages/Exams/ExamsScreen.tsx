import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Award,
  Plus,
  Edit2,
  Trash2,
  Search,
  Clock,
  CheckCircle,
  FileText,
  Copy,
  Eye,
  Layers,
  AlertCircle,
  Zap,
  Sparkles,
  Sliders,
  BookOpen,
  Check,
  X
} from 'lucide-react';
import { examsApi, categoriesApi, statesApi, qualificationsApi, subjectsApi, hierarchyApi } from '../../lib/api';
import { Button, Input, Select, Textarea, Modal, Badge, EmptyState, Card } from '../../components/ui';

interface ExamItem {
  _id: string;
  name: string;
  slug: string;
  conductingBody: string;
  categoryIds: any[];
  groupId?: any;
  stateId: any;
  qualificationIds: any[];
  subjectIds: any[];
  description: string;
  eligibility: string;
  syllabus?: string;
  examPattern?: string;
  duration: number;
  totalQuestions?: number;
  totalMarks: number;
  positiveMarks: number;
  negativeMarks: number;
  mode?: 'online_cbt' | 'offline_omr' | 'hybrid';
  enabledModules?: any;
  levelDistributions?: any;
  status: 'draft' | 'published' | 'archived';
  sections: Array<{
    name: string;
    questionsCount: number;
    marks: number;
    positiveMarks: number;
    negativeMarks: number;
  }>;
}

export const ExamsScreen: React.FC = () => {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [previewExam, setPreviewExam] = useState<ExamItem | null>(null);
  const [editingExam, setEditingExam] = useState<ExamItem | null>(null);

  // Form State
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [conductingBody, setConductingBody] = useState('');
  const [selectedGroupId, setSelectedGroupId] = useState<string>('');
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [selectedStateId, setSelectedStateId] = useState<string>('');
  const [selectedQualificationIds, setSelectedQualificationIds] = useState<string[]>([]);
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<string[]>([]);
  const [subjectSearchFilter, setSubjectSearchFilter] = useState('');
  const [mode, setMode] = useState<'online_cbt' | 'offline_omr' | 'hybrid'>('online_cbt');
  const [duration, setDuration] = useState<number>(60);
  const [totalQuestions, setTotalQuestions] = useState<number>(100);
  const [totalMarks, setTotalMarks] = useState<number>(200);
  const [positiveMarks, setPositiveMarks] = useState<number>(2);
  const [negativeMarks, setNegativeMarks] = useState<number>(0.50);
  const [eligibility, setEligibility] = useState('');
  const [description, setDescription] = useState('');
  const [syllabus, setSyllabus] = useState('');
  const [examPattern, setExamPattern] = useState('');

  // Universal Configuration-Driven Modules
  const [modulesConfig, setModulesConfig] = useState({
    practice: true,
    topicPractice: true,
    chapterTests: false,
    subjectTests: true,
    mockTests: true,
    testSeries: true,
    notes: true,
    syllabus: true,
    pyq: true,
    liveTests: false,
    analytics: true
  });

  // Configurable Level Difficulty Distribution
  const [levelDistributions, setLevelDistributions] = useState({
    level1: { easy: 70, medium: 30, hard: 0 },
    level2: { easy: 30, medium: 50, hard: 20 },
    level3: { easy: 0, medium: 50, hard: 50 }
  });

  // Fetch Master Data for dropdowns
  const { data: examsData, isLoading } = useQuery({
    queryKey: ['admin-exams'],
    queryFn: () => examsApi.getAll(),
  });

  const { data: groupsData } = useQuery({
    queryKey: ['admin-groups'],
    queryFn: () => hierarchyApi.getGroups(),
  });

  const { data: categoriesData } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: () => categoriesApi.getAll(),
  });

  const { data: statesData } = useQuery({
    queryKey: ['admin-states'],
    queryFn: () => statesApi.getAll(),
  });

  const { data: qualificationsData } = useQuery({
    queryKey: ['admin-qualifications'],
    queryFn: () => qualificationsApi.getAll(),
  });

  const { data: subjectsData } = useQuery({
    queryKey: ['admin-subjects'],
    queryFn: () => subjectsApi.getAll(),
  });

  const exams: ExamItem[] = examsData?.exams || [];
  const groups = groupsData?.groups || [];
  const categories = categoriesData?.categories || [];
  const states = statesData?.states || [];
  const qualifications = qualificationsData?.qualifications || [];
  const subjects = subjectsData?.subjects || [];

  const createMutation = useMutation({
    mutationFn: (examData: any) => examsApi.create(examData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-exams'] });
      setIsModalOpen(false);
      resetForm();
    },
    onError: (err: any) => alert(err?.response?.data?.error || 'Failed to create exam'),
  });

  const provision15Mutation = useMutation({
    mutationFn: (examId: string) => examsApi.provision15Mocks(examId),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['admin-tests'] });
      queryClient.invalidateQueries({ queryKey: ['admin-exams'] });
      alert(data.message || '🎉 Successfully verified and provisioned 15 Official Full Mocks for this exam!');
    },
    onError: (err: any) => {
      const msg = err?.response?.data?.error || err?.response?.data?.message || (err?.response?.status === 503 ? 'Server is waking up from sleep. Please wait 10 seconds and try again.' : err.message) || 'Failed to provision 15 mocks';
      alert(msg);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, examData }: { id: string; examData: any }) => examsApi.update(id, examData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-exams'] });
      setIsModalOpen(false);
      resetForm();
    },
    onError: (err: any) => alert(err?.response?.data?.error || 'Failed to update exam'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => examsApi.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-exams'] }),
    onError: (err: any) => alert(err?.response?.data?.error || 'Cannot delete exam. Mock tests are linked to it.'),
  });

  const resetForm = () => {
    setEditingExam(null);
    setName('');
    setSlug('');
    setConductingBody('');
    setSelectedGroupId('');
    setSelectedCategoryIds([]);
    setSelectedStateId('');
    setSelectedQualificationIds([]);
    setSelectedSubjectIds([]);
    setSubjectSearchFilter('');
    setDuration(60);
    setTotalQuestions(100);
    setTotalMarks(200);
    setPositiveMarks(2);
    setNegativeMarks(0.50);
    setMode('online_cbt');
    setEligibility('');
    setDescription('');
    setSyllabus('');
    setExamPattern('');
    setModulesConfig({
      practice: true,
      topicPractice: true,
      chapterTests: false,
      subjectTests: true,
      mockTests: true,
      testSeries: true,
      notes: true,
      syllabus: true,
      pyq: true,
      liveTests: false,
      analytics: true
    });
    setLevelDistributions({
      level1: { easy: 70, medium: 30, hard: 0 },
      level2: { easy: 30, medium: 50, hard: 20 },
      level3: { easy: 0, medium: 50, hard: 50 }
    });
  };

  const handleOpenEdit = (eItem: ExamItem) => {
    setEditingExam(eItem);
    setName(eItem.name);
    setSlug(eItem.slug);
    setConductingBody(eItem.conductingBody);
    setSelectedGroupId(eItem.groupId?._id || eItem.groupId || '');
    setSelectedCategoryIds(eItem.categoryIds?.map(c => typeof c === 'object' ? c._id : c) || []);
    setSelectedStateId(eItem.stateId?._id || eItem.stateId || '');
    setSelectedQualificationIds(eItem.qualificationIds?.map(q => typeof q === 'object' ? q._id : q) || []);
    setSelectedSubjectIds(eItem.subjectIds?.map(s => typeof s === 'object' ? (s._id || s.id) : s).filter(Boolean) || []);
    setSubjectSearchFilter('');
    setMode(eItem.mode || 'online_cbt');
    setDuration(eItem.duration || 60);
    setTotalQuestions(eItem.totalQuestions || 100);
    setTotalMarks(eItem.totalMarks || 200);
    setPositiveMarks(eItem.positiveMarks || 2);
    setNegativeMarks(eItem.negativeMarks || 0.50);
    setEligibility(eItem.eligibility || '');
    setDescription(eItem.description || '');
    setSyllabus(eItem.syllabus || '');
    setExamPattern(eItem.examPattern || '');

    if (eItem.enabledModules) {
      setModulesConfig({
        practice: eItem.enabledModules.practice?.enabled ?? true,
        topicPractice: eItem.enabledModules.topicPractice?.enabled ?? true,
        chapterTests: eItem.enabledModules.chapterTests?.enabled ?? false,
        subjectTests: eItem.enabledModules.subjectTests?.enabled ?? true,
        mockTests: eItem.enabledModules.mockTests?.enabled ?? true,
        testSeries: eItem.enabledModules.testSeries?.enabled ?? true,
        notes: eItem.enabledModules.notes?.enabled ?? true,
        syllabus: eItem.enabledModules.syllabus?.enabled ?? true,
        pyq: eItem.enabledModules.pyq?.enabled ?? true,
        liveTests: eItem.enabledModules.liveTests?.enabled ?? false,
        analytics: eItem.enabledModules.analytics?.enabled ?? true
      });
    }

    if (eItem.levelDistributions) {
      setLevelDistributions({
        level1: eItem.levelDistributions.level1 || { easy: 70, medium: 30, hard: 0 },
        level2: eItem.levelDistributions.level2 || { easy: 30, medium: 50, hard: 20 },
        level3: eItem.levelDistributions.level3 || { easy: 0, medium: 50, hard: 50 }
      });
    }

    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !conductingBody.trim()) return;

    const payload = {
      name,
      slug: slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      conductingBody,
      groupId: selectedGroupId || null,
      categoryIds: selectedCategoryIds,
      stateId: selectedStateId || null,
      qualificationIds: selectedQualificationIds,
      subjectIds: selectedSubjectIds,
      mode,
      duration: Number(duration) || 60,
      totalQuestions: Number(totalQuestions) || 100,
      totalMarks: Number(totalMarks) || 200,
      positiveMarks: Number(positiveMarks) || 2,
      negativeMarks: Number(negativeMarks) || 0.50,
      eligibility,
      description,
      syllabus,
      examPattern,
      enabledModules: {
        practice: { enabled: modulesConfig.practice },
        topicPractice: { enabled: modulesConfig.topicPractice },
        chapterTests: { enabled: modulesConfig.chapterTests },
        subjectTests: { enabled: modulesConfig.subjectTests },
        mockTests: { enabled: modulesConfig.mockTests },
        testSeries: { enabled: modulesConfig.testSeries },
        notes: { enabled: modulesConfig.notes },
        syllabus: { enabled: modulesConfig.syllabus },
        pyq: { enabled: modulesConfig.pyq },
        liveTests: { enabled: modulesConfig.liveTests },
        analytics: { enabled: modulesConfig.analytics }
      },
      levelDistributions,
      status: 'published'
    };

    if (editingExam) {
      updateMutation.mutate({ id: editingExam._id, examData: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const filteredExams = exams.filter(e => {
    const matchesSearch = e.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          e.conductingBody.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || e.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
        <div>
          <h1 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <Award className="w-5 h-5 text-indigo-400" />
            Exams Master Registry
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Configure examination conducting bodies, pattern rules, negative marking (-0.50), and categories.
          </p>
        </div>

        <Button
          onClick={() => { resetForm(); setIsModalOpen(true); }}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          Create New Exam
        </Button>
      </div>

      {/* Filter Bar */}
      <Card className="p-4 flex flex-col sm:flex-row items-center gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-500" />
          <input
            type="text"
            placeholder="Search exam name or conducting body..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="flex items-center gap-2">
          {['all', 'published', 'draft'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold uppercase tracking-wider transition-colors ${
                statusFilter === st
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-800/60 text-slate-400 hover:text-white'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </Card>

      {/* Exams Grid */}
      {isLoading ? (
        <div className="p-12 text-center text-xs text-slate-500">Loading exams from MongoDB...</div>
      ) : exams.length === 0 ? (
        <EmptyState
          icon={<Award className="w-8 h-8 text-indigo-400" />}
          title="No exams created yet"
          description="Create your first competitive examination (e.g. SSC CGL, SBI PO, RRB NTPC, BPSC) to attach mock tests and question banks."
          actionLabel="Create Exam"
          onAction={() => { resetForm(); setIsModalOpen(true); }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredExams.map((eItem) => (
            <Card key={eItem._id} hoverEffect className="p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[10px] font-bold tracking-wider uppercase text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded-md border border-indigo-500/20">
                      {eItem.conductingBody}
                    </span>
                    <h3 className="text-base font-extrabold text-slate-100 mt-1">
                      {eItem.name}
                    </h3>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Badge variant={eItem.mode === 'offline_omr' ? 'success' : (eItem.mode === 'hybrid' ? 'warning' : 'primary')} size="sm">
                      {eItem.mode === 'offline_omr' ? '📝 Offline OMR' : (eItem.mode === 'hybrid' ? '🔄 Hybrid' : '💻 CBT Mode')}
                    </Badge>
                    <Badge variant={eItem.status === 'published' ? 'success' : 'default'} size="sm">
                      {eItem.status}
                    </Badge>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] bg-slate-950/60 p-3 rounded-xl border border-slate-800/60 font-mono">
                  <div>
                    <span className="text-slate-500">Duration: </span>
                    <span className="text-slate-200 font-bold">{eItem.duration} Mins</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Questions: </span>
                    <span className="text-cyan-400 font-bold">{eItem.totalQuestions || 100} Qs</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Marks: </span>
                    <span className="text-slate-200 font-bold">{eItem.totalMarks} Total</span>
                  </div>
                  <div>
                    <span className="text-slate-500">Marking: </span>
                    <span className="text-emerald-400 font-bold">+{eItem.positiveMarks}</span>
                    <span className="text-slate-600"> / </span>
                    <span className="text-rose-400 font-bold">-{eItem.negativeMarks}</span>
                  </div>
                </div>

                {/* Mapped Subjects Preview Chips */}
                {eItem.subjectIds && eItem.subjectIds.length > 0 && (
                  <div className="space-y-1">
                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1">
                      <BookOpen className="w-3 h-3 text-indigo-400" />
                      Mapped Curriculum ({eItem.subjectIds.length}):
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {eItem.subjectIds.slice(0, 3).map((sub: any, idx: number) => (
                        <span key={sub._id || idx} className="text-[10px] font-bold bg-indigo-500/10 text-indigo-300 px-2 py-0.5 rounded-md border border-indigo-500/20">
                          {typeof sub === 'object' ? sub.name : 'Subject'}
                        </span>
                      ))}
                      {eItem.subjectIds.length > 3 && (
                        <span className="text-[10px] font-bold text-slate-400 px-1 py-0.5">
                          +{eItem.subjectIds.length - 3} more
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {eItem.description && (
                  <p className="text-xs text-slate-400 line-clamp-2">{eItem.description}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-slate-800/80">
                <Link
                  to={`/universal-studio?examId=${eItem._id}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-indigo-500/30 text-indigo-300 hover:bg-indigo-500/10 font-bold text-xs transition-colors"
                  title="Open in Universal Studio"
                >
                  <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                  Studio
                </Link>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => provision15Mutation.mutate(eItem._id)}
                  isLoading={provision15Mutation.isPending && (provision15Mutation.variables as any) === eItem._id}
                  className="border-amber-500/30 text-amber-300 hover:bg-amber-500/10 font-bold text-xs"
                  leftIcon={<Zap className="w-3.5 h-3.5 text-amber-400" />}
                >
                  ⚡ 15 Mocks Bundle
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPreviewExam(eItem)}
                  leftIcon={<Eye className="w-3.5 h-3.5" />}
                >
                  Details
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleOpenEdit(eItem)}
                  leftIcon={<Edit2 className="w-3.5 h-3.5" />}
                >
                  Edit
                </Button>
                <button
                  onClick={() => deleteMutation.mutate(eItem._id)}
                  className="p-2 text-slate-400 hover:text-rose-400 rounded-xl hover:bg-slate-800 transition-colors"
                  title="Delete Exam"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* ── CREATE / EDIT EXAM MODAL ── */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingExam ? 'Edit Exam' : 'Create Competitive Exam'}
        subtitle="Specify conducting organization, scheme of examination and eligibility."
        maxWidth="2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Exam Title *"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. SSC CGL (Tier-1), SBI PO Prelims"
              required
            />

            <Input
              label="Conducting Organization *"
              value={conductingBody}
              onChange={(e) => setConductingBody(e.target.value)}
              placeholder="e.g. Staff Selection Commission (SSC)"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Slug (Optional)"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="e.g. ssc-cgl-tier-1"
            />

            <Select
              label="Target State (If State Exam)"
              value={selectedStateId}
              onChange={(e) => setSelectedStateId(e.target.value)}
            >
              <option value="">National / All India (Central)</option>
              {states.map((st: any) => (
                <option key={st._id} value={st._id}>
                  {st.name} ({st.code})
                </option>
              ))}
            </Select>
          </div>

          {/* Preparation Group & Hierarchy */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Preparation Group (Target Hierarchy - Optional)"
              value={selectedGroupId}
              onChange={(e) => setSelectedGroupId(e.target.value)}
            >
              <option value="">Direct Category / No Specific Group</option>
              {groups.map((grp: any) => (
                <option key={grp._id} value={grp._id}>
                  {grp.name} ({grp.categoryId?.name || 'Group'})
                </option>
              ))}
            </Select>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Assign Categories
              </label>
              <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-2 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800">
                {categories.map((c: any) => {
                  const isSelected = selectedCategoryIds.includes(c._id);
                  return (
                    <button
                      key={c._id}
                      type="button"
                      onClick={() => {
                        if (isSelected) {
                          setSelectedCategoryIds(selectedCategoryIds.filter(id => id !== c._id));
                        } else {
                          setSelectedCategoryIds([...selectedCategoryIds, c._id]);
                        }
                      }}
                      className={`px-2 py-0.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-indigo-600 text-white border-indigo-500'
                          : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:text-slate-900'
                      }`}
                    >
                      {c.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* ── MAPPED SUBJECTS (OFFICIAL CURRICULUM & SIDENAVBAR) ── */}
          <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-indigo-500" />
                  Mapped Subjects (Goal Curriculum & Sidenavbar)
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  These subjects dynamically appear in the student's side navigation bar and syllabus under this goal.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={selectedSubjectIds.length > 0 ? 'primary' : 'default'} size="sm">
                  {selectedSubjectIds.length} Selected
                </Badge>
                {selectedSubjectIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedSubjectIds([])}
                    className="text-[11px] font-bold text-rose-500 hover:underline cursor-pointer"
                  >
                    Clear All
                  </button>
                )}
                {selectedSubjectIds.length < subjects.length && (
                  <button
                    type="button"
                    onClick={() => setSelectedSubjectIds(subjects.map((s: any) => s._id))}
                    className="text-[11px] font-bold text-indigo-500 hover:underline cursor-pointer"
                  >
                    Select All
                  </button>
                )}
              </div>
            </div>

            {/* Subject Search Bar */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={subjectSearchFilter}
                onChange={(e) => setSubjectSearchFilter(e.target.value)}
                placeholder="Filter subjects (e.g. Reasoning, Quantitative, English, General Knowledge)..."
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
              {subjectSearchFilter && (
                <button
                  type="button"
                  onClick={() => setSubjectSearchFilter('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Grid of Subjects with toggle chips */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto p-1 custom-scrollbar">
              {subjects
                .filter((sub: any) => 
                  !subjectSearchFilter || 
                  sub.name.toLowerCase().includes(subjectSearchFilter.toLowerCase())
                )
                .map((sub: any) => {
                  const isSelected = selectedSubjectIds.includes(sub._id);
                  return (
                    <button
                      key={sub._id}
                      type="button"
                      onClick={() => {
                        if (isSelected) {
                          setSelectedSubjectIds(selectedSubjectIds.filter(id => id !== sub._id));
                        } else {
                          setSelectedSubjectIds([...selectedSubjectIds, sub._id]);
                        }
                      }}
                      className={`flex items-center justify-between p-2 rounded-xl text-xs font-bold border transition-all text-left cursor-pointer ${
                        isSelected
                          ? 'bg-indigo-600 text-white border-indigo-500 shadow-xs'
                          : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-600'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0 pr-1">
                        <BookOpen className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-white' : 'text-indigo-500'}`} />
                        <span className="truncate">{sub.name}</span>
                      </div>
                      <div className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 border ${
                        isSelected 
                          ? 'bg-white text-indigo-600 border-white' 
                          : 'border-slate-300 dark:border-slate-700'
                      }`}>
                        {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                      </div>
                    </button>
                  );
                })}
            </div>
          </div>

          {/* ── UNIVERSAL CONFIGURATION-DRIVEN MODULES ── */}
          <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-indigo-500" />
                  Enabled Modules for this Exam / Course
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  The student frontend dynamically renders only the modules enabled here.
                </p>
              </div>
              <Badge variant="primary" size="sm">Config-Driven</Badge>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
              {[
                { key: 'practice', label: 'Practice Engine', desc: 'Subject/Chapter practice' },
                { key: 'topicPractice', label: 'Topic Practice', desc: 'Granular topic drill' },
                { key: 'chapterTests', label: 'Chapter Tests', desc: 'School & Board testing' },
                { key: 'subjectTests', label: 'Subject Tests', desc: 'Sectional tests' },
                { key: 'mockTests', label: 'Mock Tests', desc: 'Full length exam mocks' },
                { key: 'testSeries', label: 'Test Series', desc: 'Curated test packages' },
                { key: 'notes', label: 'Notes & Capsules', desc: 'PDFs & formula sheets' },
                { key: 'syllabus', label: 'Syllabus Desk', desc: 'Official curriculum' },
                { key: 'pyq', label: 'PYQ Papers', desc: 'Previous year papers' },
                { key: 'liveTests', label: 'Live Speed Tests', desc: 'Scheduled contests' },
                { key: 'analytics', label: 'AI Analytics', desc: 'Rank & speed insights' },
              ].map((mod) => {
                const isChecked = (modulesConfig as any)[mod.key];
                return (
                  <label
                    key={mod.key}
                    className={`flex items-start gap-2 p-2 rounded-xl border cursor-pointer transition-all ${
                      isChecked
                        ? 'bg-indigo-50 border-indigo-200 dark:bg-indigo-500/10 dark:border-indigo-500/30 text-indigo-950 dark:text-indigo-200'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={(e) => setModulesConfig({ ...modulesConfig, [mod.key]: e.target.checked })}
                      className="mt-0.5 rounded text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />
                    <div className="leading-tight">
                      <div className="font-bold text-[11px]">{mod.label}</div>
                      <div className="text-[9px] text-slate-400 dark:text-slate-500">{mod.desc}</div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          {/* ── LEVEL SYSTEM DIFFICULTY DISTRIBUTION ENGINE (%) ── */}
          <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
            <div>
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                Level Difficulty Distribution Engine (%)
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                User-facing levels are dynamically generated using these difficulty ratios (No duplicate questions!).
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {/* Level 1 */}
              <div className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5 shadow-2xs">
                <div className="text-[11px] font-black text-emerald-600 dark:text-emerald-400">
                  Level 1 (Foundations)
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <Input
                    label="% Easy"
                    type="number"
                    value={levelDistributions.level1.easy}
                    onChange={(e) => setLevelDistributions({
                      ...levelDistributions,
                      level1: { ...levelDistributions.level1, easy: Number(e.target.value) }
                    })}
                  />
                  <Input
                    label="% Med"
                    type="number"
                    value={levelDistributions.level1.medium}
                    onChange={(e) => setLevelDistributions({
                      ...levelDistributions,
                      level1: { ...levelDistributions.level1, medium: Number(e.target.value) }
                    })}
                  />
                </div>
              </div>

              {/* Level 2 */}
              <div className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5 shadow-2xs">
                <div className="text-[11px] font-black text-amber-600 dark:text-amber-400">
                  Level 2 (Standard Exam)
                </div>
                <div className="grid grid-cols-3 gap-1">
                  <Input
                    label="% Easy"
                    type="number"
                    value={levelDistributions.level2.easy}
                    onChange={(e) => setLevelDistributions({
                      ...levelDistributions,
                      level2: { ...levelDistributions.level2, easy: Number(e.target.value) }
                    })}
                  />
                  <Input
                    label="% Med"
                    type="number"
                    value={levelDistributions.level2.medium}
                    onChange={(e) => setLevelDistributions({
                      ...levelDistributions,
                      level2: { ...levelDistributions.level2, medium: Number(e.target.value) }
                    })}
                  />
                  <Input
                    label="% Hard"
                    type="number"
                    value={levelDistributions.level2.hard}
                    onChange={(e) => setLevelDistributions({
                      ...levelDistributions,
                      level2: { ...levelDistributions.level2, hard: Number(e.target.value) }
                    })}
                  />
                </div>
              </div>

              {/* Level 3 */}
              <div className="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5 shadow-2xs">
                <div className="text-[11px] font-black text-rose-600 dark:text-rose-400">
                  Level 3 (Pro Master)
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <Input
                    label="% Med"
                    type="number"
                    value={levelDistributions.level3.medium}
                    onChange={(e) => setLevelDistributions({
                      ...levelDistributions,
                      level3: { ...levelDistributions.level3, medium: Number(e.target.value) }
                    })}
                  />
                  <Input
                    label="% Hard"
                    type="number"
                    value={levelDistributions.level3.hard}
                    onChange={(e) => setLevelDistributions({
                      ...levelDistributions,
                      level3: { ...levelDistributions.level3, hard: Number(e.target.value) }
                    })}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Scheme of Examination */}
          <div className="space-y-3 bg-slate-50 dark:bg-slate-950 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Select
                label="Exam Delivery Mode"
                value={mode}
                onChange={(e) => setMode(e.target.value as any)}
              >
                <option value="online_cbt">💻 Online CBT (Computer Based Test)</option>
                <option value="offline_omr">📝 Offline (Pen & Paper OMR Sheet)</option>
                <option value="hybrid">🔄 Hybrid (Both CBT & OMR)</option>
              </Select>
              <Input
                label="Duration (Mins)"
                type="number"
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
              />
              <Input
                label="Total Questions"
                type="number"
                value={totalQuestions}
                onChange={(e) => setTotalQuestions(Number(e.target.value))}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Input
                label="Total Marks"
                type="number"
                value={totalMarks}
                onChange={(e) => setTotalMarks(Number(e.target.value))}
              />
              <Input
                label="Marks / Correct (+)"
                type="number"
                step="0.25"
                value={positiveMarks}
                onChange={(e) => setPositiveMarks(Number(e.target.value))}
              />
              <Input
                label="Negative Mark (-)"
                type="number"
                step="0.05"
                value={negativeMarks}
                onChange={(e) => setNegativeMarks(Number(e.target.value))}
              />
            </div>
          </div>

          <Textarea
            label="Eligibility Criteria"
            value={eligibility}
            onChange={(e) => setEligibility(e.target.value)}
            placeholder="e.g. Bachelor's Degree in Engineering or equivalent discipline with age 18-30 years..."
          />

          <Textarea
            label="Exam Pattern & CBT Scheme"
            value={examPattern}
            onChange={(e) => setExamPattern(e.target.value)}
            placeholder="e.g. CBT Stage 1: 100 Questions, 60 Mins, Sectional Timing & Composite Score..."
          />

          <Textarea
            label="Official Syllabus Outline & Blueprint"
            value={syllabus}
            onChange={(e) => setSyllabus(e.target.value)}
            placeholder="e.g. Detailed breakdown of official syllabus units, high-yield chapters, and conducting body notification topics..."
          />

          <Textarea
            label="Description & Notification Brief"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Official notification summary & overview..."
          />

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={createMutation.isPending || updateMutation.isPending}>
              {editingExam ? 'Update Exam' : 'Create Exam'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Preview Modal */}
      {previewExam && (
        <Modal
          isOpen={true}
          onClose={() => setPreviewExam(null)}
          title={previewExam.name}
          subtitle={`Conducting Authority: ${previewExam.conductingBody}`}
        >
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 bg-slate-950 p-3 rounded-xl border border-slate-800 font-mono">
              <div>Duration: <span className="text-white font-bold">{previewExam.duration} Mins</span></div>
              <div>Questions: <span className="text-cyan-400 font-bold">{previewExam.totalQuestions || 100} Qs</span></div>
              <div>Total Marks: <span className="text-white font-bold">{previewExam.totalMarks}</span></div>
              <div>Marking: <span className="text-emerald-400 font-bold">+{previewExam.positiveMarks}</span> / <span className="text-rose-400 font-bold">-{previewExam.negativeMarks}</span></div>
            </div>

            {previewExam.subjectIds && previewExam.subjectIds.length > 0 && (
              <div>
                <div className="font-bold text-slate-200 mb-1.5 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-indigo-400" />
                  Mapped Curriculum Subjects ({previewExam.subjectIds.length})
                </div>
                <div className="flex flex-wrap gap-1.5 p-3 rounded-xl bg-slate-950/60 border border-slate-800/60">
                  {previewExam.subjectIds.map((sub: any, idx: number) => (
                    <span key={sub._id || idx} className="text-xs font-bold px-2.5 py-1 rounded-lg bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                      {typeof sub === 'object' ? sub.name : 'Subject'}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {previewExam.eligibility && (
              <div>
                <div className="font-bold text-slate-200 mb-1">Eligibility Criteria</div>
                <p className="text-slate-400 bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/60">
                  {previewExam.eligibility}
                </p>
              </div>
            )}

            {previewExam.examPattern && (
              <div>
                <div className="font-bold text-slate-200 mb-1">Exam Pattern & CBT Scheme</div>
                <p className="text-slate-400 bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/60 whitespace-pre-line">
                  {previewExam.examPattern}
                </p>
              </div>
            )}

            {previewExam.syllabus && (
              <div>
                <div className="font-bold text-slate-200 mb-1">Official Syllabus Blueprint</div>
                <p className="text-slate-400 bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/60 whitespace-pre-line">
                  {previewExam.syllabus}
                </p>
              </div>
            )}

            {previewExam.description && (
              <div>
                <div className="font-bold text-slate-200 mb-1">Description & Overview</div>
                <p className="text-slate-400 bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/60">
                  {previewExam.description}
                </p>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
};
