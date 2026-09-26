import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  FolderTree,
  Plus,
  Edit2,
  Trash2,
  Folder,
  ChevronRight,
  ChevronDown,
  Layers,
  Search,
  AlertTriangle,
  MoveRight,
  School,
  GraduationCap,
  Building2,
  Landmark,
  ShieldCheck,
  Award,
  Sparkles,
  CheckCircle2,
  Maximize2,
  Minimize2,
  ExternalLink,
  UploadCloud
} from 'lucide-react';
import { categoriesApi } from '../../lib/api';
import { Button, Input, Select, Textarea, Modal, Badge, EmptyState, Card } from '../../components/ui';

interface CategoryItem {
  _id: string;
  name: string;
  slug: string;
  parentId: string | null | { _id: string; name?: string };
  type: 'central' | 'state' | 'schooling' | 'college' | 'banking' | 'police' | 'teaching' | 'custom';
  level: number;
  sortOrder: number;
  icon?: string;
  description?: string;
  board?: string;
  classStandard?: string;
  stream?: string;
  isActive: boolean;
}

export const CategoriesScreen: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryItem | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [expandedNodes, setExpandedNodes] = useState<Record<string, boolean>>({});

  // Form State
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [parentId, setParentId] = useState<string>('');
  const [type, setType] = useState<'central' | 'state' | 'schooling' | 'college' | 'banking' | 'police' | 'teaching' | 'custom'>('central');
  const [sortOrder, setSortOrder] = useState<number>(1);
  const [description, setDescription] = useState('');
  const [board, setBoard] = useState('');
  const [classStandard, setClassStandard] = useState('');
  const [stream, setStream] = useState('');
  const [isActive, setIsActive] = useState<boolean>(true);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: () => categoriesApi.getAll(),
  });

  const categories: CategoryItem[] = data?.categories || [];

  const createMutation = useMutation({
    mutationFn: (catData: any) => categoriesApi.create(catData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
      queryClient.invalidateQueries({ queryKey: ['hierarchy-tree'] });
      setIsModalOpen(false);
      resetForm();
    },
    onError: (err: any) => {
      alert(err?.response?.data?.error || 'Failed to create category');
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, catData }: { id: string; catData: any }) => categoriesApi.update(id, catData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
      queryClient.invalidateQueries({ queryKey: ['hierarchy-tree'] });
      setIsModalOpen(false);
      resetForm();
    },
    onError: (err: any) => {
      alert(err?.response?.data?.error || 'Failed to update category');
    }
  });

  const toggleActiveMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => categoriesApi.update(id, { isActive }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
      queryClient.invalidateQueries({ queryKey: ['hierarchy-tree'] });
    },
    onError: (err: any) => {
      alert(err?.response?.data?.error || 'Failed to toggle category active status');
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => categoriesApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
      queryClient.invalidateQueries({ queryKey: ['hierarchy-tree'] });
      queryClient.invalidateQueries({ queryKey: ['admin-exams'] });
      setDeleteError(null);
    },
    onError: (err: any) => {
      setDeleteError(err?.response?.data?.error || 'Failed to delete category.');
    }
  });

  const resetForm = () => {
    setEditingCategory(null);
    setName('');
    setSlug('');
    setParentId('');
    setType('central');
    setSortOrder(1);
    setDescription('');
    setBoard('');
    setClassStandard('');
    setStream('');
    setIsActive(true);
  };

  const handleOpenCreate = (parentCatId?: string) => {
    resetForm();
    if (parentCatId) {
      setParentId(parentCatId);
      const parent = categories.find(c => String(c._id) === String(parentCatId));
      if (parent) {
        setType(parent.type);
        if (parent.board) setBoard(parent.board);
        if (parent.classStandard) setClassStandard(parent.classStandard);
      }
    }
    setIsModalOpen(true);
  };

  const getCatParentId = (cat: CategoryItem): string | null => {
    if (!cat.parentId) return null;
    if (typeof cat.parentId === 'object' && (cat.parentId as any)._id) {
      return String((cat.parentId as any)._id);
    }
    return String(cat.parentId);
  };

  const handleOpenEdit = (cat: CategoryItem) => {
    setEditingCategory(cat);
    setName(cat.name);
    setSlug(cat.slug);
    setParentId(getCatParentId(cat) || '');
    setType(cat.type);
    setSortOrder(cat.sortOrder || 1);
    setDescription(cat.description || '');
    setBoard(cat.board || '');
    setClassStandard(cat.classStandard || '');
    setStream(cat.stream || '');
    setIsActive(cat.isActive !== false);
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const parentCat = categories.find(c => String(c._id) === String(parentId));
    const calculatedLevel = parentCat ? (parentCat.level || 1) + 1 : 1;

    const payload = {
      name: name.trim(),
      slug: slug.trim() || name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      parentId: (parentId && parentId !== 'null') ? parentId : null,
      type,
      level: calculatedLevel,
      sortOrder: Number(sortOrder) || 1,
      description: description.trim(),
      board: board || undefined,
      classStandard: classStandard || undefined,
      stream: stream || undefined,
      isActive
    };

    if (editingCategory) {
      updateMutation.mutate({ id: editingCategory._id, catData: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  // Safe category filtering
  const filteredCategories = useMemo(() => {
    return categories.filter(c => {
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch = !q ||
        c.name.toLowerCase().includes(q) ||
        c.slug.toLowerCase().includes(q) ||
        (c.board && c.board.toLowerCase().includes(q)) ||
        (c.classStandard && c.classStandard.toLowerCase().includes(q));
      const matchesType = selectedType === 'all' || c.type === selectedType;
      return matchesSearch && matchesType;
    });
  }, [categories, searchQuery, selectedType]);

  const filteredCategoryIds = useMemo(() => {
    return new Set(filteredCategories.map(c => String(c._id)));
  }, [filteredCategories]);

  // Robust root categories: show if no parent OR if parent is not in the filtered set
  const rootCategories = useMemo(() => {
    return filteredCategories.filter(c => {
      const pId = getCatParentId(c);
      return !pId || !filteredCategoryIds.has(pId);
    });
  }, [filteredCategories, filteredCategoryIds]);

  const getChildren = (pId: string) => {
    return filteredCategories.filter(c => getCatParentId(c) === String(pId));
  };

  const toggleExpand = (catId: string) => {
    setExpandedNodes(prev => ({
      ...prev,
      [catId]: prev[catId] === undefined ? false : !prev[catId]
    }));
  };

  const expandAll = () => {
    const all: Record<string, boolean> = {};
    categories.forEach(c => { all[c._id] = true; });
    setExpandedNodes(all);
  };

  const collapseAll = () => {
    const none: Record<string, boolean> = {};
    categories.forEach(c => { none[c._id] = false; });
    setExpandedNodes(none);
  };

  const getDomainIcon = (t: string) => {
    switch(t) {
      case 'schooling': return <School className="w-4 h-4 text-purple-600 dark:text-purple-400" />;
      case 'college': return <GraduationCap className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />;
      case 'central': return <Building2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />;
      case 'banking': return <Landmark className="w-4 h-4 text-amber-600 dark:text-amber-400" />;
      case 'police': return <ShieldCheck className="w-4 h-4 text-rose-600 dark:text-rose-400" />;
      case 'teaching': return <Award className="w-4 h-4 text-teal-600 dark:text-teal-400" />;
      default: return <Folder className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />;
    }
  };

  const renderCategoryNode = (cat: CategoryItem, depth: number = 0) => {
    const children = getChildren(cat._id);
    const hasChildren = children.length > 0;
    const isExpanded = expandedNodes[cat._id] !== false; // default expanded

    return (
      <div key={cat._id} className="space-y-2">
        <div 
          className={`flex items-center justify-between p-3 sm:p-3.5 rounded-2xl border transition-all ${
            depth === 0
              ? 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-2xs hover:border-indigo-400 dark:hover:border-slate-700'
              : depth === 1
                ? 'bg-slate-50/80 dark:bg-slate-950/80 border-slate-200/90 dark:border-slate-850 ml-3 sm:ml-6 hover:border-indigo-300 dark:hover:border-slate-750'
                : 'bg-slate-50/50 dark:bg-slate-950/50 border-slate-200/70 dark:border-slate-900 ml-6 sm:ml-12'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {depth > 0 && <MoveRight className="w-3.5 h-3.5 text-slate-400 dark:text-slate-600 shrink-0" />}
            
            {hasChildren ? (
              <button
                type="button"
                onClick={() => toggleExpand(cat._id)}
                className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 transition-colors cursor-pointer"
                title={isExpanded ? "Collapse subcategories" : "Expand subcategories"}
              >
                {isExpanded ? (
                  <ChevronDown className="w-4 h-4 text-indigo-500" />
                ) : (
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                )}
              </button>
            ) : (
              <span className="w-6 shrink-0" />
            )}

            <div className="p-2 rounded-xl bg-indigo-50 dark:bg-slate-800/80 border border-indigo-100 dark:border-slate-700/60 shrink-0">
              {getDomainIcon(cat.type)}
            </div>

            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white tracking-tight truncate">
                  {cat.name}
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 shrink-0">
                  /{cat.slug}
                </span>
                {hasChildren && (
                  <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                    {children.length} sub-branches
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-500 dark:text-slate-400">
                <span className="uppercase font-extrabold text-indigo-600 dark:text-indigo-400">{cat.type}</span>
                {cat.board && <span className="text-purple-600 dark:text-purple-400">• Board: {cat.board}</span>}
                {cat.classStandard && <span className="text-emerald-600 dark:text-emerald-400">• {cat.classStandard}</span>}
                {cat.stream && <span className="text-amber-600 dark:text-amber-400">• Stream: {cat.stream}</span>}
                <span>• Order: {cat.sortOrder}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 ml-3">
            {/* 1-Click Active / Inactive Web Status Toggle */}
            <button
              type="button"
              onClick={() => toggleActiveMutation.mutate({ id: cat._id, isActive: cat.isActive === false ? true : false })}
              className={`px-2.5 py-1 rounded-xl text-[10px] font-black border transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs ${
                cat.isActive !== false
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20'
                  : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30 hover:bg-rose-500/20'
              }`}
              title={cat.isActive !== false ? "Active on Website. Click to Hide." : "Hidden from Website. Click to Activate."}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${cat.isActive !== false ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
              <span>{cat.isActive !== false ? 'Active' : 'Hidden'}</span>
            </button>

            <button
              type="button"
              onClick={() => navigate(`/publishing-wizard?categoryId=${cat._id}&domain=${cat.type}`)}
              className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-500/20 border border-indigo-500/20 text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
              title="Upload & Publish Mock Tests, PYQ, Notes, or Syllabus for this Category"
            >
              <UploadCloud className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span className="hidden md:inline">Upload Content</span>
            </button>

            <button
              type="button"
              onClick={() => navigate(`/universal-studio?categoryId=${cat._id}`)}
              className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 border border-emerald-500/20 text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
              title="Open in Universal Studio to publish questions/tests"
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span className="hidden md:inline">Studio</span>
            </button>

            <button
              type="button"
              onClick={() => handleOpenCreate(cat._id)}
              className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-500/20 border border-indigo-500/20 text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
              title="Add Child Subcategory"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Add Sub</span>
            </button>

            <button
              type="button"
              onClick={() => handleOpenEdit(cat)}
              className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
              title="Edit Category"
            >
              <Edit2 className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                if (confirm(`Are you sure you want to delete "${cat.name}"?\n\nThis will also recursively delete any child sub-categories and cleanly unlink all assigned exams and tests.`)) {
                  deleteMutation.mutate(cat._id);
                }
              }}
              className="p-1.5 rounded-lg hover:bg-rose-500/10 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
              title="Delete Category"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Render nested children */}
        {hasChildren && isExpanded && (
          <div className="space-y-2">
            {children.map(child => renderCategoryNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  const seedSchoolMutation = useMutation({
    mutationFn: () => categoriesApi.seedSchoolEcosystem(),
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
      alert(res.message || '🎉 School ecosystem created successfully!');
    },
    onError: (err: any) => {
      alert(err?.response?.data?.error || 'Failed to seed school ecosystem');
    }
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800/80">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <FolderTree className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            Ecosystem Categories & School Boards Manager
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Senior EdTech Category Pipeline: Add, nest & organize categories, classes (9th-12th), boards (CBSE/State), and streams.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <Button 
            variant="outline" 
            onClick={() => {
              if (confirm('Create/Update complete School Education ecosystem (Class 9, 10, 11, 12 + CBSE + Bihar Board + UP Board + Streams)?')) {
                seedSchoolMutation.mutate();
              }
            }}
            isLoading={seedSchoolMutation.isPending}
            leftIcon={<Sparkles className="w-4 h-4 text-amber-500 dark:text-amber-400" />}
          >
            ⚡ 1-Click Setup School (9th-12th & Boards)
          </Button>

          <Button onClick={() => handleOpenCreate()} leftIcon={<Plus className="w-4 h-4" />}>
            Add Category / Class Node
          </Button>
        </div>
      </div>

      {/* Visual Hierarchy Architecture Banner */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-indigo-50/80 via-purple-50/50 to-slate-100 dark:from-indigo-950/60 dark:via-purple-950/40 dark:to-slate-900 border border-indigo-200 dark:border-indigo-500/20 text-xs space-y-2">
        <div className="flex items-center gap-2 font-black text-indigo-700 dark:text-indigo-300 uppercase tracking-wider">
          <GraduationCap className="w-4 h-4 text-amber-500 dark:text-amber-400" />
          <span>Category & Class Hierarchy (Testbook / PW Architecture):</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[11px] text-slate-700 dark:text-slate-300">
          <div className="p-2.5 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800">
            <strong className="text-slate-900 dark:text-white block mb-0.5">1. Level 1: Root Domain</strong>
            <span className="text-slate-500 dark:text-slate-400">e.g. <strong>School Education</strong>, <strong>State Police</strong>, <strong>Central Govt</strong>.</span>
          </div>
          <div className="p-2.5 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800">
            <strong className="text-slate-900 dark:text-white block mb-0.5">2. Level 2: Class / Branch</strong>
            <span className="text-slate-500 dark:text-slate-400">Under School: <strong>Class 9th</strong>, <strong>Class 10th (Matric)</strong>, <strong>Class 11th</strong>, <strong>Class 12th</strong>.</span>
          </div>
          <div className="p-2.5 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800">
            <strong className="text-slate-900 dark:text-white block mb-0.5">3. Level 3: Board / Stream</strong>
            <span className="text-slate-500 dark:text-slate-400">Under Class 10: <strong>Bihar Board (BSEB)</strong>, <strong>CBSE</strong>. Under Class 12: <strong>Science PCM</strong>, <strong>Commerce</strong>.</span>
          </div>
        </div>
      </div>

      {deleteError && (
        <div className="p-4 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 rounded-2xl flex items-start gap-3 text-xs text-rose-700 dark:text-rose-300">
          <AlertTriangle className="w-5 h-5 text-rose-500 dark:text-rose-400 shrink-0" />
          <div className="space-y-1">
            <div className="font-bold text-rose-800 dark:text-rose-200">Dependency Check Error</div>
            <div>{deleteError}</div>
          </div>
        </div>
      )}

      {/* Filter & Search Bar */}
      <Card className="p-4 flex flex-col md:flex-row items-center justify-between gap-3 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
        <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
            <input
              type="text"
              placeholder="Search categories, boards, classes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-2.5 text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                ✕
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
            {[
              { id: 'all', label: 'All Domains' },
              { id: 'schooling', label: '🏫 School (9-12)' },
              { id: 'college', label: '🎓 College & Ent' },
              { id: 'central', label: '🏛️ Central Govt' },
              { id: 'banking', label: '🏦 Banking' },
              { id: 'police', label: '🛡️ Police & Def' },
              { id: 'teaching', label: '📜 State PSC & TET' }
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedType(t.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                  selectedType === t.id
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Tree expand / collapse actions & stats */}
        <div className="flex items-center gap-2 shrink-0 self-end md:self-auto">
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
            {filteredCategories.length} Categories ({rootCategories.length} Root)
          </span>
          <button
            type="button"
            onClick={expandAll}
            className="px-2.5 py-1 text-xs font-bold rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors flex items-center gap-1 cursor-pointer"
            title="Expand all branches"
          >
            <Maximize2 className="w-3 h-3" />
            <span>Expand</span>
          </button>
          <button
            type="button"
            onClick={collapseAll}
            className="px-2.5 py-1 text-xs font-bold rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors flex items-center gap-1 cursor-pointer"
            title="Collapse all branches"
          >
            <Minimize2 className="w-3 h-3" />
            <span>Collapse</span>
          </button>
        </div>
      </Card>

      {/* Tree Content */}
      <div className="space-y-3">
        {isLoading ? (
          <div className="p-12 text-center text-xs text-slate-500">Loading ecosystem categories from MongoDB...</div>
        ) : rootCategories.length === 0 ? (
          <EmptyState
            icon={<Folder className="w-10 h-10 text-slate-400 dark:text-slate-600" />}
            title="No Categories Found"
            description="Create your first academic or exam domain category using the button above."
          />
        ) : (
          rootCategories.map(cat => renderCategoryNode(cat, 0))
        )}
      </div>

      {/* Create / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingCategory ? 'Edit Category / Board / Class' : 'Create New Category Node'}
      >
        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">Category / Domain Name *</label>
            <Input
              placeholder="e.g. CBSE Board Class 10, Science (PCM), SSC CGL"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!editingCategory) {
                  setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
                }
              }}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Slug (URL friendly)</label>
              <Input
                placeholder="e.g. cbse-class-10"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Domain Type *</label>
              <Select
                value={type}
                onChange={(e) => setType(e.target.value as any)}
                options={[
                  { value: 'schooling', label: '🏫 School Education (Class 9-12 & Boards)' },
                  { value: 'college', label: '🎓 College & Entrance (NEET, JEE, CUET)' },
                  { value: 'central', label: '🏛️ Central Govt (SSC, Railways)' },
                  { value: 'banking', label: '🏦 Banking & Insurance (SBI, IBPS, RBI)' },
                  { value: 'police', label: '🛡️ Police & Defence (Police, NDA, CDS)' },
                  { value: 'teaching', label: '📜 State PSC & Teaching (BPSC, PCS, TET)' },
                  { value: 'state', label: '🏛️ State General Exams' },
                  { value: 'custom', label: '⚙️ Custom Domain' }
                ]}
              />
            </div>
          </div>

          {/* School-specific controls */}
          {type === 'schooling' && (
            <div className="p-3 rounded-2xl bg-purple-500/10 border border-purple-500/20 space-y-3">
              <span className="text-[11px] font-black uppercase tracking-wider text-purple-300">
                School Sub-Level Properties:
              </span>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-purple-200 mb-1">Class / Standard</label>
                  <Select
                    value={classStandard}
                    onChange={(e) => setClassStandard(e.target.value)}
                    options={[
                      { value: '', label: '-- None / Root --' },
                      { value: 'Class 9', label: 'Class 9' },
                      { value: 'Class 10', label: 'Class 10' },
                      { value: 'Class 11', label: 'Class 11' },
                      { value: 'Class 12', label: 'Class 12' }
                    ]}
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-purple-200 mb-1">Board</label>
                  <Select
                    value={board}
                    onChange={(e) => setBoard(e.target.value)}
                    options={[
                      { value: '', label: '-- General --' },
                      { value: 'CBSE Board', label: 'CBSE Board' },
                      { value: 'ICSE Board', label: 'ICSE / ISC' },
                      { value: 'UP Board', label: 'UP Board (UPMSP)' },
                      { value: 'Bihar Board', label: 'Bihar Board (BSEB)' },
                      { value: 'MP Board', label: 'MP Board (MPBSE)' },
                      { value: 'Rajasthan Board', label: 'Rajasthan Board (RBSE)' },
                      { value: 'State Board', label: 'Other State Board' }
                    ]}
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-purple-200 mb-1">Stream (11/12)</label>
                  <Select
                    value={stream}
                    onChange={(e) => setStream(e.target.value)}
                    options={[
                      { value: '', label: '-- None --' },
                      { value: 'Science (PCM)', label: 'Science (PCM)' },
                      { value: 'Science (PCB)', label: 'Science (PCB)' },
                      { value: 'Commerce', label: 'Commerce' },
                      { value: 'Arts & Humanities', label: 'Arts & Humanities' }
                    ]}
                  />
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Parent Category</label>
              <Select
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
                options={[
                  { value: '', label: '-- Top Level (Root Domain) --' },
                  ...categories.map(c => ({ value: c._id, label: `${c.name} (${c.type})` }))
                ]}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">Sort Display Order</label>
              <Input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value))}
                min={1}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">Description</label>
            <Textarea
              placeholder="Provide context or syllabus details for this category..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
            />
          </div>

          <div className="flex items-center gap-2 p-3 rounded-xl bg-slate-800/40 border border-slate-700/60">
            <input
              type="checkbox"
              id="catIsActive"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 bg-slate-900 border-slate-700 cursor-pointer"
            />
            <label htmlFor="catIsActive" className="text-xs font-bold text-slate-200 cursor-pointer flex items-center gap-1.5">
              <span>Show on Public Website & Student App (Active)</span>
              <span className="text-[10px] text-slate-400 font-normal">Uncheck to temporarily hide this board/category from students</span>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={createMutation.isPending || updateMutation.isPending}>
              {editingCategory ? 'Update Category' : 'Save Category'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
