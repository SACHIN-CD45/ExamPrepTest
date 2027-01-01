import React, { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  BookOpen, Plus, Edit2, Trash2, Search, AlertTriangle, 
  Layers, FolderPlus, ChevronDown, ChevronRight,
  Folder, Hash, CheckCircle2, ArrowRight, Filter,
  GraduationCap, X, Check, Eye
} from 'lucide-react';
import { subjectsApi, hierarchyApi, categoriesApi, examsApi } from '../../lib/api';
import { Button, Input, Textarea, Modal, Badge, EmptyState, Card } from '../../components/ui';

interface SubjectItem {
  _id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  sortOrder: number;
  isActive: boolean;
  chaptersCount?: number;
  topicsCount?: number;
  mappedExams?: { _id: string; name: string; slug: string }[];
  mappedCategories?: { _id: string; name: string; type?: string }[];
}

interface ChapterItem {
  _id: string;
  subjectId: any;
  name: string;
  slug: string;
  sortOrder: number;
  description?: string;
  isActive?: boolean;
}

interface TopicItem {
  _id: string;
  chapterId: any;
  subjectId: any;
  name: string;
  slug: string;
  sortOrder: number;
  isActive?: boolean;
}

export const SubjectsScreen: React.FC = () => {
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') === 'taxonomy' ? 'taxonomy' : 'subjects';
  const [activeTab, setActiveTab] = useState<'subjects' | 'taxonomy'>(initialTab);

  useEffect(() => {
    setActiveTab(searchParams.get('tab') === 'taxonomy' ? 'taxonomy' : 'subjects');
  }, [searchParams]);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [examFilter, setExamFilter] = useState('all');
  
  // Subject Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<SubjectItem | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Taxonomy Selected Subject
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');

  // Subject Form State
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState('BookOpen');
  const [sortOrder, setSortOrder] = useState<number>(1);
  const [selectedExamIds, setSelectedExamIds] = useState<string[]>([]);
  const [examSearchText, setExamSearchText] = useState('');

  // Chapter Forms & Modals
  const [showAddChapter, setShowAddChapter] = useState(false);
  const [newChapterName, setNewChapterName] = useState('');
  const [newChapterOrder, setNewChapterOrder] = useState<number>(1);
  const [newChapterDesc, setNewChapterDesc] = useState('');

  const [editingChapter, setEditingChapter] = useState<ChapterItem | null>(null);
  const [editChapterName, setEditChapterName] = useState('');
  const [editChapterOrder, setEditChapterOrder] = useState<number>(1);
  const [editChapterDesc, setEditChapterDesc] = useState('');

  // Topic Forms & Modals
  const [activeAddingTopicChapterId, setActiveAddingTopicChapterId] = useState<string | null>(null);
  const [newTopicName, setNewTopicName] = useState('');
  const [newTopicOrder, setNewTopicOrder] = useState<number>(1);

  const [editingTopic, setEditingTopic] = useState<TopicItem | null>(null);
  const [editTopicName, setEditTopicName] = useState('');
  const [editTopicOrder, setEditTopicOrder] = useState<number>(1);

  // Expanded chapters map
  const [expandedChapters, setExpandedChapters] = useState<Record<string, boolean>>({});

  // ── 1. MASTER QUERIES ──
  const { data: subjectsData, isLoading } = useQuery({
    queryKey: ['admin-subjects'],
    queryFn: () => subjectsApi.getAll(),
  });

  const { data: categoriesData } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: () => categoriesApi.getAll(),
  });

  const { data: examsData } = useQuery({
    queryKey: ['admin-exams'],
    queryFn: () => examsApi.getAll(),
  });

  const subjects: SubjectItem[] = subjectsData?.subjects || [];
  const categories = categoriesData?.categories || [];
  const exams = examsData?.exams || [];

  // Automatically select first subject in Taxonomy tab if none chosen
  React.useEffect(() => {
    if (!selectedSubjectId && subjects.length > 0) {
      setSelectedSubjectId(subjects[0]._id);
    }
  }, [subjects, selectedSubjectId]);

  // Query Chapters for selected subject
  const { data: chaptersData, isLoading: isLoadingChapters } = useQuery({
    queryKey: ['admin-chapters', selectedSubjectId],
    queryFn: () => hierarchyApi.getChapters(selectedSubjectId),
    enabled: activeTab === 'taxonomy' && !!selectedSubjectId,
  });
  const chapters: ChapterItem[] = chaptersData?.chapters || [];

  // Query Topics for selected subject
  const { data: topicsData, isLoading: isLoadingTopics } = useQuery({
    queryKey: ['admin-topics', selectedSubjectId],
    queryFn: () => hierarchyApi.getTopics(undefined, selectedSubjectId),
    enabled: activeTab === 'taxonomy' && !!selectedSubjectId,
  });
  const topics: TopicItem[] = topicsData?.topics || [];

  // ── 2. MUTATIONS ──
  const createMutation = useMutation({
    mutationFn: (subData: any) => subjectsApi.create(subData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-subjects'] });
      queryClient.invalidateQueries({ queryKey: ['admin-exams'] });
      setIsModalOpen(false);
      resetForm();
    },
    onError: (err: any) => alert(err?.response?.data?.error || 'Failed to create subject'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, subData }: { id: string; subData: any }) => subjectsApi.update(id, subData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-subjects'] });
      queryClient.invalidateQueries({ queryKey: ['admin-exams'] });
      setIsModalOpen(false);
      resetForm();
    },
    onError: (err: any) => alert(err?.response?.data?.error || 'Failed to update subject'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => subjectsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-subjects'] });
      queryClient.invalidateQueries({ queryKey: ['admin-exams'] });
      setDeleteError(null);
    },
    onError: (err: any) => {
      setDeleteError(err?.response?.data?.error || 'Cannot delete subject. Questions or exams depend on this subject.');
    }
  });

  // Chapter Mutations
  const createChapterMutation = useMutation({
    mutationFn: (chapData: any) => hierarchyApi.createChapter(chapData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-chapters', selectedSubjectId] });
      queryClient.invalidateQueries({ queryKey: ['admin-subjects'] });
      setNewChapterName('');
      setNewChapterDesc('');
      setNewChapterOrder(chapters.length + 2);
      setShowAddChapter(false);
    },
    onError: (err: any) => alert(err?.response?.data?.message || 'Failed to create chapter'),
  });

  const updateChapterMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => hierarchyApi.updateChapter(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-chapters', selectedSubjectId] });
      queryClient.invalidateQueries({ queryKey: ['admin-subjects'] });
      setEditingChapter(null);
    },
    onError: (err: any) => alert(err?.response?.data?.message || 'Failed to update chapter'),
  });

  const deleteChapterMutation = useMutation({
    mutationFn: (id: string) => hierarchyApi.deleteChapter(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-chapters', selectedSubjectId] });
      queryClient.invalidateQueries({ queryKey: ['admin-topics', selectedSubjectId] });
      queryClient.invalidateQueries({ queryKey: ['admin-subjects'] });
    },
    onError: (err: any) => alert(err?.response?.data?.error || 'Failed to delete chapter'),
  });

  // Topic Mutations
  const createTopicMutation = useMutation({
    mutationFn: (topData: any) => hierarchyApi.createTopic(topData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-topics', selectedSubjectId] });
      queryClient.invalidateQueries({ queryKey: ['admin-subjects'] });
      setNewTopicName('');
      setActiveAddingTopicChapterId(null);
    },
    onError: (err: any) => alert(err?.response?.data?.message || 'Failed to create topic'),
  });

  const updateTopicMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => hierarchyApi.updateTopic(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-topics', selectedSubjectId] });
      queryClient.invalidateQueries({ queryKey: ['admin-subjects'] });
      setEditingTopic(null);
    },
    onError: (err: any) => alert(err?.response?.data?.message || 'Failed to update topic'),
  });

  const deleteTopicMutation = useMutation({
    mutationFn: (id: string) => hierarchyApi.deleteTopic(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-topics', selectedSubjectId] });
      queryClient.invalidateQueries({ queryKey: ['admin-subjects'] });
    },
    onError: (err: any) => alert(err?.response?.data?.error || 'Failed to delete topic'),
  });

  // ── 3. FORM HANDLERS ──
  const resetForm = () => {
    setEditingSubject(null);
    setName('');
    setSlug('');
    setDescription('');
    setIcon('BookOpen');
    setSortOrder(1);
    setSelectedExamIds([]);
    setExamSearchText('');
  };

  const handleOpenEdit = (s: SubjectItem) => {
    setEditingSubject(s);
    setName(s.name);
    setSlug(s.slug);
    setDescription(s.description || '');
    setIcon(s.icon || 'BookOpen');
    setSortOrder(s.sortOrder || 1);
    setSelectedExamIds(s.mappedExams?.map(e => e._id) || []);
    setExamSearchText('');
    setIsModalOpen(true);
  };

  const handleSubmitSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const payload = {
      name: name.trim(),
      slug: slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
      description,
      icon,
      sortOrder: Number(sortOrder) || 1,
      examIds: selectedExamIds
    };

    if (editingSubject) {
      updateMutation.mutate({ id: editingSubject._id, subData: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const handleAddChapterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChapterName.trim() || !selectedSubjectId) return;
    createChapterMutation.mutate({
      subjectId: selectedSubjectId,
      name: newChapterName.trim(),
      sortOrder: Number(newChapterOrder) || 1,
      description: newChapterDesc.trim()
    });
  };

  const handleOpenEditChapter = (ch: ChapterItem) => {
    setEditingChapter(ch);
    setEditChapterName(ch.name);
    setEditChapterOrder(ch.sortOrder || 1);
    setEditChapterDesc(ch.description || '');
  };

  const handleUpdateChapterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingChapter || !editChapterName.trim()) return;
    updateChapterMutation.mutate({
      id: editingChapter._id,
      data: {
        name: editChapterName.trim(),
        sortOrder: Number(editChapterOrder) || 1,
        description: editChapterDesc.trim()
      }
    });
  };

  const handleAddTopicSubmit = (e: React.FormEvent, chapterId: string) => {
    e.preventDefault();
    if (!newTopicName.trim() || !selectedSubjectId) return;
    createTopicMutation.mutate({
      subjectId: selectedSubjectId,
      chapterId,
      name: newTopicName.trim(),
      sortOrder: Number(newTopicOrder) || 1
    });
  };

  const handleOpenEditTopic = (tp: TopicItem) => {
    setEditingTopic(tp);
    setEditTopicName(tp.name);
    setEditTopicOrder(tp.sortOrder || 1);
  };

  const handleUpdateTopicSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTopic || !editTopicName.trim()) return;
    updateTopicMutation.mutate({
      id: editingTopic._id,
      data: {
        name: editTopicName.trim(),
        sortOrder: Number(editTopicOrder) || 1
      }
    });
  };

  const toggleChapterExpand = (chapterId: string) => {
    setExpandedChapters(prev => ({
      ...prev,
      [chapterId]: prev[chapterId] === undefined ? false : !prev[chapterId]
    }));
  };

  // ── 4. FILTERED LISTS ──
  const filteredSubjects = useMemo(() => {
    return subjects.filter(s => {
      // Search text match
      const matchesSearch = !searchQuery || 
        s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.slug.toLowerCase().includes(searchQuery.toLowerCase());
      if (!matchesSearch) return false;

      // Category filter match
      if (categoryFilter !== 'all') {
        const hasCategory = s.mappedCategories?.some(c => c._id === categoryFilter);
        if (!hasCategory) return false;
      }

      // Exam filter match
      if (examFilter !== 'all') {
        const hasExam = s.mappedExams?.some(e => e._id === examFilter);
        if (!hasExam) return false;
      }

      return true;
    });
  }, [subjects, searchQuery, categoryFilter, examFilter]);

  const activeSubjectObj = subjects.find(s => s._id === selectedSubjectId);

  // Filter exams in modal multi-select
  const filteredModalExams = useMemo(() => {
    if (!examSearchText.trim()) return exams;
    const q = examSearchText.toLowerCase();
    return exams.filter((e: any) => e.name.toLowerCase().includes(q) || e.slug?.toLowerCase().includes(q));
  }, [exams, examSearchText]);

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
        <div>
          <h1 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-brand-400" />
            Subject, Chapter & Topic Master (Curriculum Engine)
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Manage subjects across all exam categories, curriculum chapters, and practice topics with 100% dynamic portal sync.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {activeTab === 'subjects' ? (
            <Button
              onClick={() => { resetForm(); setIsModalOpen(true); }}
              leftIcon={<Plus className="w-4 h-4" />}
            >
              Add New Subject
            </Button>
          ) : (
            <Button
              onClick={() => setShowAddChapter(true)}
              leftIcon={<FolderPlus className="w-4 h-4" />}
            >
              Add Chapter to Subject
            </Button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 p-1 bg-slate-900 border border-slate-800 rounded-2xl w-fit">
        <button
          onClick={() => setActiveTab('subjects')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'subjects'
              ? 'bg-brand-700 text-white shadow-md shadow-brand-600/30'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          Subjects Directory ({subjects.length})
        </button>

        <button
          onClick={() => setActiveTab('taxonomy')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'taxonomy'
              ? 'bg-brand-700 text-white shadow-md shadow-brand-600/30'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          Chapters & Practice Topics Master
        </button>
      </div>

      {deleteError && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-2xl flex items-start gap-3 text-xs text-rose-300">
          <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
          <div className="space-y-1">
            <div className="font-bold text-rose-200">Dependency Violation</div>
            <div>{deleteError}</div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          TAB 1: SUBJECTS DIRECTORY (With Category & Exam Filters)
      ───────────────────────────────────────────────────────────── */}
      {activeTab === 'subjects' && (
        <div className="space-y-6">
          <Card className="p-4 space-y-3">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              {/* Search Bar */}
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-500" />
                <input
                  type="text"
                  placeholder="Search subjects (e.g. Mathematics, English, Reasoning)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              {/* Filters */}
              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 text-xs text-slate-400">
                  <Filter className="w-3.5 h-3.5 text-brand-400" />
                  <span className="font-medium">Filter:</span>
                </div>

                {/* Category Filter */}
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
                >
                  <option value="all">All Categories ({categories.length})</option>
                  {categories.map((c: any) => (
                    <option key={c._id} value={c._id}>{c.name}</option>
                  ))}
                </select>

                {/* Exam Filter */}
                <select
                  value={examFilter}
                  onChange={(e) => setExamFilter(e.target.value)}
                  className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
                >
                  <option value="all">All Target Exams ({exams.length})</option>
                  {exams.map((e: any) => (
                    <option key={e._id} value={e._id}>{e.name}</option>
                  ))}
                </select>

                {(categoryFilter !== 'all' || examFilter !== 'all' || searchQuery) && (
                  <button
                    onClick={() => { setCategoryFilter('all'); setExamFilter('all'); setSearchQuery(''); }}
                    className="px-2.5 py-1.5 text-xs text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>

            <div className="text-[11px] text-slate-400 flex items-center justify-between border-t border-slate-800/80 pt-2">
              <span>Showing <strong>{filteredSubjects.length}</strong> of <strong>{subjects.length}</strong> subjects in MongoDB</span>
              <span className="text-brand-400">Manage Chapters & Practice Topics directly inside each subject</span>
            </div>
          </Card>

          {isLoading ? (
            <div className="p-12 text-center text-xs text-slate-500">Loading subjects from MongoDB Atlas...</div>
          ) : filteredSubjects.length === 0 ? (
            <EmptyState
              icon={<BookOpen className="w-8 h-8 text-brand-400" />}
              title="No subjects match your filter"
              description="Try changing the category or exam filter, or create a new subject for your curriculum."
              actionLabel="Add New Subject"
              onAction={() => { resetForm(); setIsModalOpen(true); }}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredSubjects.map((sub) => {
                const mappedExams = sub.mappedExams || [];
                const mappedCats = sub.mappedCategories || [];

                return (
                  <Card key={sub._id} className="p-5 flex flex-col justify-between space-y-4 hover:border-slate-700 transition-all group">
                    <div className="space-y-3">
                      {/* Top row: Icon, Name, Action buttons */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="p-2.5 rounded-xl bg-brand-500/10 text-brand-400 border border-brand-500/20 shrink-0">
                            <BookOpen className="w-5 h-5" />
                          </div>
                          <div>
                            <h3 className="text-sm font-bold text-white group-hover:text-brand-300 transition-colors">
                              {sub.name}
                            </h3>
                            <div className="flex items-center gap-1.5 text-[11px] text-slate-400 font-mono mt-0.5">
                              <span>/{sub.slug}</span>
                              <span>•</span>
                              <span>Order: #{sub.sortOrder}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => handleOpenEdit(sub)}
                            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
                            title="Edit Subject & Mapped Exams"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              if (confirm(`Are you sure you want to delete "${sub.name}"?`)) {
                                deleteMutation.mutate(sub._id);
                              }
                            }}
                            className="p-1.5 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-slate-800 transition-colors"
                            title="Delete Subject"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Description */}
                      {sub.description && (
                        <p className="text-xs text-slate-400 line-clamp-2">
                          {sub.description}
                        </p>
                      )}

                      {/* Curriculum Stats Pill */}
                      <div className="flex items-center gap-2 pt-1">
                        <Badge variant="secondary" className="text-[11px] font-medium">
                          {sub.chaptersCount || 0} Chapters
                        </Badge>
                        <Badge variant="outline" className="text-[11px] font-medium">
                          {sub.topicsCount || 0} Practice Topics
                        </Badge>
                      </div>

                      {/* Associated Exams & Categories */}
                      <div className="pt-2 border-t border-slate-800/80 space-y-1.5">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                          Mapped Target Exams ({mappedExams.length})
                        </div>
                        {mappedExams.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {mappedExams.slice(0, 3).map((e) => (
                              <span key={e._id} className="text-[10px] px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-slate-300 font-medium">
                                {e.name}
                              </span>
                            ))}
                            {mappedExams.length > 3 && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-slate-500 font-medium">
                                +{mappedExams.length - 3} more
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-[11px] text-amber-400/80 italic">Not mapped to any exam yet</span>
                        )}
                      </div>
                    </div>

                    {/* Bottom Action: Manage Chapters & Topics */}
                    <div className="pt-3 border-t border-slate-800/80">
                      <Button
                        size="sm"
                        variant="outline"
                        className="w-full justify-between group-hover:border-brand-500/50 text-brand-300 hover:text-white"
                        onClick={() => {
                          setSelectedSubjectId(sub._id);
                          setActiveTab('taxonomy');
                        }}
                      >
                        <span className="flex items-center gap-1.5">
                          <Layers className="w-3.5 h-3.5" />
                          <span>Manage Chapters & Topics</span>
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 opacity-70 group-hover:translate-x-0.5 transition-transform" />
                      </Button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          TAB 2: CHAPTERS & PRACTICE TOPICS TAXONOMY MASTER
      ───────────────────────────────────────────────────────────── */}
      {activeTab === 'taxonomy' && (
        <div className="space-y-6">
          {/* Subject Switcher Toolbar */}
          <Card className="p-4 bg-slate-900/90 border-slate-800">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-brand-500/10 text-brand-400 border border-brand-500/20 shrink-0">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Active Curriculum Subject
                  </div>
                  <div className="text-base font-extrabold text-white flex items-center gap-2">
                    {activeSubjectObj?.name || 'Select Subject'}
                    {activeSubjectObj && (
                      <Badge variant="primary" size="sm" className="font-mono text-[10px]">
                        Order #{activeSubjectObj.sortOrder}
                      </Badge>
                    )}
                  </div>
                </div>
              </div>

              {/* Subject Selection Dropdown with Category preview */}
              <div className="flex items-center gap-2 flex-wrap">
                <select
                  value={selectedSubjectId}
                  onChange={(e) => setSelectedSubjectId(e.target.value)}
                  className="bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-slate-100 font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500 min-w-[260px]"
                >
                  {subjects.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.name} ({s.chaptersCount || 0} Ch • {s.topicsCount || 0} Tp)
                    </option>
                  ))}
                </select>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowAddChapter(!showAddChapter)}
                  leftIcon={<FolderPlus className="w-3.5 h-3.5" />}
                >
                  {showAddChapter ? 'Close Form' : 'New Chapter'}
                </Button>
              </div>
            </div>
          </Card>

          {/* Add Chapter Inline Box */}
          {showAddChapter && (
            <Card className="p-5 border-brand-500/40 bg-brand-950/20">
              <form onSubmit={handleAddChapterSubmit} className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <FolderPlus className="w-4 h-4 text-brand-400" />
                    Add New Chapter to {activeSubjectObj?.name}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowAddChapter(false)}
                    className="text-xs text-slate-400 hover:text-slate-200"
                  >
                    Cancel
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-2">
                    <Input
                      label="Chapter Title *"
                      placeholder="e.g. Percentages & Profit/Loss, Syllogisms & Logic"
                      value={newChapterName}
                      onChange={(e) => setNewChapterName(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <Input
                      label="Sort Order"
                      type="number"
                      value={newChapterOrder}
                      onChange={(e) => setNewChapterOrder(Number(e.target.value))}
                    />
                  </div>
                </div>

                <Input
                  label="Chapter Description / Syllabus Notes (Optional)"
                  placeholder="Outline key concepts, formulas or question patterns covered..."
                  value={newChapterDesc}
                  onChange={(e) => setNewChapterDesc(e.target.value)}
                />

                <div className="flex justify-end gap-2">
                  <Button
                    type="submit"
                    size="sm"
                    isLoading={createChapterMutation.isPending}
                    leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                  >
                    Save Chapter
                  </Button>
                </div>
              </form>
            </Card>
          )}

          {/* Chapters & Topics Tree */}
          {isLoadingChapters || isLoadingTopics ? (
            <div className="p-12 text-center text-xs text-slate-500">Loading syllabus taxonomy...</div>
          ) : chapters.length === 0 ? (
            <EmptyState
              icon={<Folder className="w-8 h-8 text-brand-400" />}
              title="No chapters added to this subject"
              description={`Add chapters to "${activeSubjectObj?.name || 'this subject'}" to organize practice topics and mock test blueprints.`}
              actionLabel="Add Chapter"
              onAction={() => setShowAddChapter(true)}
            />
          ) : (
            <div className="space-y-4">
              <div className="text-xs font-semibold text-slate-400 flex items-center justify-between">
                <span>{chapters.length} Chapters • {topics.length} Practice Topics</span>
                <span className="text-[11px] text-slate-500">Topics are dynamically served to Student Practice & Syllabus screens</span>
              </div>

              {chapters.map((chapter) => {
                const chapterTopics = topics.filter(
                  t => String(t.chapterId?._id || t.chapterId) === String(chapter._id)
                );
                const isExpanded = expandedChapters[chapter._id] !== false; // default expanded

                return (
                  <Card key={chapter._id} className="overflow-hidden border-slate-800/90 bg-slate-900/60">
                    {/* Chapter Header */}
                    <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900/90 border-b border-slate-800/80">
                      <div 
                        className="flex items-center gap-3 cursor-pointer flex-1"
                        onClick={() => toggleChapterExpand(chapter._id)}
                      >
                        <button className="p-1 rounded-lg text-slate-400 hover:text-white transition-colors">
                          {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                        </button>
                        <div className="p-2 rounded-xl bg-brand-500/10 text-brand-400 border border-brand-500/20">
                          <Folder className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-white flex items-center gap-2">
                            {chapter.name}
                            <Badge variant="outline" className="font-mono text-[10px]">
                              Sort #{chapter.sortOrder}
                            </Badge>
                          </h4>
                          {chapter.description && (
                            <p className="text-[11px] text-slate-400 mt-0.5">{chapter.description}</p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-end sm:self-auto">
                        <Badge variant="secondary" className="text-[11px]">
                          {chapterTopics.length} topics
                        </Badge>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setActiveAddingTopicChapterId(
                              activeAddingTopicChapterId === chapter._id ? null : chapter._id
                            );
                          }}
                          leftIcon={<Plus className="w-3.5 h-3.5" />}
                        >
                          Add Topic
                        </Button>
                        <button
                          onClick={() => handleOpenEditChapter(chapter)}
                          className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
                          title="Edit Chapter"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm(`Delete chapter "${chapter.name}" and all its topics from MongoDB?`)) {
                              deleteChapterMutation.mutate(chapter._id);
                            }
                          }}
                          className="p-1.5 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-slate-800 transition-colors"
                          title="Delete Chapter"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Collapsible Chapter Body: Topics */}
                    {isExpanded && (
                      <div className="p-4 space-y-3 bg-slate-950/40">
                        {/* Inline Add Topic Box if active for this chapter */}
                        {activeAddingTopicChapterId === chapter._id && (
                          <form
                            onSubmit={(e) => handleAddTopicSubmit(e, chapter._id)}
                            className="p-3.5 rounded-xl border border-brand-500/30 bg-brand-950/20 flex flex-col sm:flex-row sm:items-end gap-3"
                          >
                            <div className="flex-1">
                              <Input
                                label="New Practice Topic Name *"
                                placeholder="e.g. Square Roots & Surds, Direct Speech"
                                value={newTopicName}
                                onChange={(e) => setNewTopicName(e.target.value)}
                                required
                              />
                            </div>
                            <div className="w-24">
                              <Input
                                label="Order"
                                type="number"
                                value={newTopicOrder}
                                onChange={(e) => setNewTopicOrder(Number(e.target.value))}
                              />
                            </div>
                            <div className="flex items-center gap-2">
                              <Button
                                type="submit"
                                size="sm"
                                isLoading={createTopicMutation.isPending}
                                leftIcon={<Plus className="w-3.5 h-3.5" />}
                              >
                                Add
                              </Button>
                              <button
                                type="button"
                                onClick={() => setActiveAddingTopicChapterId(null)}
                                className="px-3 py-1.5 text-xs text-slate-400 hover:text-slate-200"
                              >
                                Cancel
                              </button>
                            </div>
                          </form>
                        )}

                        {/* Topics List */}
                        {chapterTopics.length === 0 ? (
                          <div className="py-4 px-6 rounded-xl border border-dashed border-slate-800 text-center text-xs text-slate-500">
                            No topics added yet under this chapter. Click &quot;Add Topic&quot; to define practice drills.
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                            {chapterTopics.map((topic) => (
                              <div
                                key={topic._id}
                                className="group flex items-center justify-between p-2.5 rounded-xl bg-slate-900/80 border border-slate-800/80 hover:border-slate-700 transition-all text-xs"
                              >
                                <div className="flex items-center gap-2 min-w-0 pr-2">
                                  <Hash className="w-3.5 h-3.5 text-brand-400 shrink-0" />
                                  <span className="font-semibold text-slate-200 truncate">{topic.name}</span>
                                </div>

                                <div className="flex items-center gap-1 shrink-0 opacity-80 group-hover:opacity-100">
                                  <span className="text-[10px] font-mono text-slate-500">#{topic.sortOrder}</span>
                                  <button
                                    onClick={() => handleOpenEditTopic(topic)}
                                    className="p-1 text-slate-500 hover:text-brand-300 rounded-md hover:bg-slate-800 transition-colors"
                                    title="Edit Topic"
                                  >
                                    <Edit2 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => {
                                      if (confirm(`Delete topic "${topic.name}" from MongoDB Atlas?`)) {
                                        deleteTopicMutation.mutate(topic._id);
                                      }
                                    }}
                                    className="p-1 text-slate-500 hover:text-rose-400 rounded-md hover:bg-slate-800 transition-colors"
                                    title="Delete Topic"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL 1: SUBJECT ADD / EDIT (With Mapped Exams Selector)
      ───────────────────────────────────────────────────────────── */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingSubject ? 'Edit Subject & Exam Mappings' : 'Add New Curriculum Subject'}
        subtitle="Manage subject taxonomy and domain areas across all exam categories."
      >
        <form onSubmit={handleSubmitSubject} className="space-y-4">
          <Input
            label="Subject Name *"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Quantitative Aptitude, General Intelligence & Reasoning"
            required
          />

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Slug (Optional)"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="e.g. quant-aptitude"
            />
            <Input
              label="Sort Order"
              type="number"
              value={sortOrder}
              onChange={(e) => setSortOrder(Number(e.target.value))}
            />
          </div>

          <Textarea
            label="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Subject syllabus outline and curriculum scope..."
          />

          {/* Exam Mapping Selector */}
          <div className="space-y-2 pt-2 border-t border-slate-800">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-300">
                Mapped Target Exams ({selectedExamIds.length} selected)
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedExamIds(exams.map((e: any) => e._id))}
                  className="text-[11px] text-brand-400 hover:underline"
                >
                  Select All
                </button>
                <span className="text-slate-600">•</span>
                <button
                  type="button"
                  onClick={() => setSelectedExamIds([])}
                  className="text-[11px] text-slate-400 hover:underline"
                >
                  Clear
                </button>
              </div>
            </div>

            <Input
              placeholder="Search exams to map..."
              value={examSearchText}
              onChange={(e) => setExamSearchText(e.target.value)}
              className="py-1.5 text-xs"
            />

            <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950/60 p-2 space-y-1">
              {filteredModalExams.map((examItem: any) => {
                const isSelected = selectedExamIds.includes(examItem._id);
                return (
                  <label
                    key={examItem._id}
                    className={`flex items-center justify-between p-2 rounded-lg cursor-pointer transition-colors text-xs ${
                      isSelected ? 'bg-brand-950/40 text-brand-200 border border-brand-500/30' : 'hover:bg-slate-900 text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => {
                          if (isSelected) {
                            setSelectedExamIds(selectedExamIds.filter(id => id !== examItem._id));
                          } else {
                            setSelectedExamIds([...selectedExamIds, examItem._id]);
                          }
                        }}
                        className="rounded border-slate-700 bg-slate-900 text-brand-700 focus:ring-brand-500"
                      />
                      <span className="font-semibold">{examItem.name}</span>
                    </div>
                    {examItem.categoryIds?.[0]?.name && (
                      <span className="text-[10px] text-slate-500">{examItem.categoryIds[0].name}</span>
                    )}
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={createMutation.isPending || updateMutation.isPending}>
              {editingSubject ? 'Save Changes' : 'Create Subject'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* ─────────────────────────────────────────────────────────────
          MODAL 2: EDIT CHAPTER MODAL
      ───────────────────────────────────────────────────────────── */}
      {editingChapter && (
        <Modal
          isOpen={!!editingChapter}
          onClose={() => setEditingChapter(null)}
          title="Edit Syllabus Chapter"
          subtitle={`Update chapter details for ${activeSubjectObj?.name}.`}
        >
          <form onSubmit={handleUpdateChapterSubmit} className="space-y-4">
            <Input
              label="Chapter Title *"
              value={editChapterName}
              onChange={(e) => setEditChapterName(e.target.value)}
              required
            />

            <Input
              label="Sort Order"
              type="number"
              value={editChapterOrder}
              onChange={(e) => setEditChapterOrder(Number(e.target.value))}
            />

            <Textarea
              label="Description / Syllabus Notes"
              value={editChapterDesc}
              onChange={(e) => setEditChapterDesc(e.target.value)}
              placeholder="Outline concepts and weightage..."
            />

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
              <Button type="button" variant="outline" onClick={() => setEditingChapter(null)}>
                Cancel
              </Button>
              <Button type="submit" isLoading={updateChapterMutation.isPending}>
                Save Chapter
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL 3: EDIT TOPIC MODAL
      ───────────────────────────────────────────────────────────── */}
      {editingTopic && (
        <Modal
          isOpen={!!editingTopic}
          onClose={() => setEditingTopic(null)}
          title="Edit Practice Topic"
          subtitle="Update topic name and practice order."
        >
          <form onSubmit={handleUpdateTopicSubmit} className="space-y-4">
            <Input
              label="Topic Name *"
              value={editTopicName}
              onChange={(e) => setEditTopicName(e.target.value)}
              required
            />

            <Input
              label="Sort Order"
              type="number"
              value={editTopicOrder}
              onChange={(e) => setEditTopicOrder(Number(e.target.value))}
            />

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
              <Button type="button" variant="outline" onClick={() => setEditingTopic(null)}>
                Cancel
              </Button>
              <Button type="submit" isLoading={updateTopicMutation.isPending}>
                Save Topic
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
