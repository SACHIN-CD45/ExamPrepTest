import React, { useState } from 'react';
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
  CheckCircle2
} from 'lucide-react';
import { categoriesApi } from '../../lib/api';
import { Button, Input, Select, Textarea, Modal, Badge, EmptyState, Card } from '../../components/ui';

interface CategoryItem {
  _id: string;
  name: string;
  slug: string;
  parentId: string | null;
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
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryItem | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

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

  const { data, isLoading } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: () => categoriesApi.getAll(),
  });

  const categories: CategoryItem[] = data?.categories || [];

  const createMutation = useMutation({
    mutationFn: (catData: any) => categoriesApi.create(catData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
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
      setIsModalOpen(false);
      resetForm();
    },
    onError: (err: any) => {
      alert(err?.response?.data?.error || 'Failed to update category');
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => categoriesApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
      setDeleteError(null);
    },
    onError: (err: any) => {
      setDeleteError(err?.response?.data?.error || 'Cannot delete category due to active dependencies.');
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
  };

  const handleOpenCreate = (parentCatId?: string) => {
    resetForm();
    if (parentCatId) {
      setParentId(parentCatId);
      const parent = categories.find(c => c._id === parentCatId);
      if (parent) {
        setType(parent.type);
        if (parent.board) setBoard(parent.board);
        if (parent.classStandard) setClassStandard(parent.classStandard);
      }
    }
    setIsModalOpen(true);
  };

  const handleOpenEdit = (cat: CategoryItem) => {
    setEditingCategory(cat);
    setName(cat.name);
    setSlug(cat.slug);
    setParentId(cat.parentId || '');
    setType(cat.type);
    setSortOrder(cat.sortOrder || 1);
    setDescription(cat.description || '');
    setBoard(cat.board || '');
    setClassStandard(cat.classStandard || '');
    setStream(cat.stream || '');
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const parentCat = categories.find(c => c._id === parentId);
    const calculatedLevel = parentCat ? (parentCat.level || 1) + 1 : 1;

    const payload = {
      name,
      slug: slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      parentId: parentId || null,
      type,
      level: calculatedLevel,
      sortOrder: Number(sortOrder) || 1,
      description,
      board: board || undefined,
      classStandard: classStandard || undefined,
      stream: stream || undefined
    };

    if (editingCategory) {
      updateMutation.mutate({ id: editingCategory._id, catData: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const filteredCategories = categories.filter(c => {
    const matchesSearch = c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          c.slug.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (c.board && c.board.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesType = selectedType === 'all' || c.type === selectedType;
    return matchesSearch && matchesType;
  });

  // Hierarchy Tree Builder
  const rootCategories = filteredCategories.filter(c => !c.parentId);
  const getChildren = (pId: string) => filteredCategories.filter(c => c.parentId === pId);

  const getDomainIcon = (t: string) => {
    switch(t) {
      case 'schooling': return <School className="w-3.5 h-3.5 text-purple-400" />;
      case 'college': return <GraduationCap className="w-3.5 h-3.5 text-emerald-400" />;
      case 'central': return <Building2 className="w-3.5 h-3.5 text-blue-400" />;
      case 'banking': return <Landmark className="w-3.5 h-3.5 text-amber-400" />;
      case 'police': return <ShieldCheck className="w-3.5 h-3.5 text-rose-400" />;
      case 'teaching': return <Award className="w-3.5 h-3.5 text-teal-400" />;
      default: return <Folder className="w-3.5 h-3.5 text-indigo-400" />;
    }
  };

  const renderCategoryNode = (cat: CategoryItem, depth: number = 0) => {
    const children = getChildren(cat._id);

    return (
      <div key={cat._id} className="space-y-2">
        <div 
          className={`flex items-center justify-between p-3.5 rounded-2xl border transition-all ${
            depth === 0
              ? 'bg-slate-900/90 border-slate-800 hover:border-slate-700 shadow-xs'
              : depth === 1
                ? 'bg-slate-950/80 border-slate-850 ml-6 hover:border-slate-700'
                : 'bg-slate-950/50 border-slate-900 ml-12'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            {depth > 0 && <MoveRight className="w-3.5 h-3.5 text-slate-600 shrink-0" />}
            
            <div className="p-2 rounded-xl bg-slate-800/80 border border-slate-700/60 shrink-0">
              {getDomainIcon(cat.type)}
            </div>

            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-2">
                <span className="text-xs sm:text-sm font-bold text-white tracking-tight truncate">
                  {cat.name}
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700 shrink-0">
                  /{cat.slug}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-400">
                <span className="uppercase font-extrabold text-indigo-400">{cat.type}</span>
                {cat.board && <span className="text-purple-400">• Board: {cat.board}</span>}
                {cat.classStandard && <span className="text-emerald-400">• {cat.classStandard}</span>}
                {cat.stream && <span className="text-amber-400">• Stream: {cat.stream}</span>}
                <span>• Order: {cat.sortOrder}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 ml-3">
            <button
              onClick={() => handleOpenCreate(cat._id)}
              className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-300 hover:bg-indigo-500/20 border border-indigo-500/20 text-xs font-bold flex items-center gap-1"
              title="Add Child Subcategory"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Add Sub</span>
            </button>

            <button
              onClick={() => handleOpenEdit(cat)}
              className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
              title="Edit Category"
            >
              <Edit2 className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={() => {
                if (confirm(`Are you sure you want to delete "${cat.name}"?`)) {
                  deleteMutation.mutate(cat._id);
                }
              }}
              className="p-1.5 rounded-lg hover:bg-rose-500/10 text-slate-400 hover:text-rose-400 transition-colors"
              title="Delete Category"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Render nested children */}
        {children.length > 0 && (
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
        <div>
          <h1 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <FolderTree className="w-5 h-5 text-indigo-400" />
            Ecosystem Categories & School Boards Manager
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Senior EdTech Category Pipeline (PW / Testbook Style): Add, nest & organize categories, classes (9th-12th), boards (CBSE/State), and streams.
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
            leftIcon={<Sparkles className="w-4 h-4 text-amber-400" />}
          >
            ⚡ 1-Click Setup School (9th-12th & Boards)
          </Button>

          <Button onClick={() => handleOpenCreate()} leftIcon={<Plus className="w-4 h-4" />}>
            Add Category / Class Node
          </Button>
        </div>
      </div>

      {/* Visual Hierarchy Architecture Banner */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-indigo-950/60 via-purple-950/40 to-slate-900 border border-indigo-500/20 text-xs space-y-2">
        <div className="flex items-center gap-2 font-black text-indigo-300 uppercase tracking-wider">
          <GraduationCap className="w-4 h-4 text-amber-400" />
          <span>Category & Class Hierarchy (Jaise Testbook / PW me hota hai):</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[11px] text-slate-300">
          <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800">
            <strong className="text-white block mb-0.5">1. Level 1: Root Domain</strong>
            <span className="text-slate-400">e.g. <strong>School Education</strong>, <strong>State Police</strong>, <strong>Central Govt</strong>.</span>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800">
            <strong className="text-white block mb-0.5">2. Level 2: Class / Branch</strong>
            <span className="text-slate-400">Under School: <strong>Class 9th</strong>, <strong>Class 10th (Matric)</strong>, <strong>Class 11th</strong>, <strong>Class 12th</strong>.</span>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800">
            <strong className="text-white block mb-0.5">3. Level 3: Board / Stream</strong>
            <span className="text-slate-400">Under Class 10: <strong>Bihar Board (BSEB)</strong>, <strong>CBSE</strong>. Under Class 12: <strong>Science PCM</strong>, <strong>Commerce</strong>.</span>
          </div>
        </div>
      </div>

      {deleteError && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-2xl flex items-start gap-3 text-xs text-rose-300">
          <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
          <div className="space-y-1">
            <div className="font-bold text-rose-200">Dependency Check Error</div>
            <div>{deleteError}</div>
          </div>
        </div>
      )}

      {/* Filter & Search Bar */}
      <Card className="p-4 flex flex-col sm:flex-row items-center gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-500" />
          <input
            type="text"
            placeholder="Search categories, boards, classes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto">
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
              onClick={() => setSelectedType(t.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                selectedType === t.id
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </Card>

      {/* Tree Content */}
      <div className="space-y-3">
        {isLoading ? (
          <div className="p-12 text-center text-xs text-slate-500">Loading ecosystem categories...</div>
        ) : rootCategories.length === 0 ? (
          <EmptyState
            icon={<Folder className="w-10 h-10 text-slate-600" />}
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
