import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { BookOpen, Plus, Edit2, Trash2, Search, AlertTriangle } from 'lucide-react';
import { subjectsApi } from '../../lib/api';
import { Button, Input, Textarea, Modal, Badge, EmptyState, Card } from '../../components/ui';

interface SubjectItem {
  _id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  sortOrder: number;
  isActive: boolean;
}

export const SubjectsScreen: React.FC = () => {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<SubjectItem | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Form State
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState('BookOpen');
  const [sortOrder, setSortOrder] = useState<number>(1);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-subjects'],
    queryFn: () => subjectsApi.getAll(),
  });

  const subjects: SubjectItem[] = data?.subjects || [];

  const createMutation = useMutation({
    mutationFn: (subData: any) => subjectsApi.create(subData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-subjects'] });
      setIsModalOpen(false);
      resetForm();
    },
    onError: (err: any) => alert(err?.response?.data?.error || 'Failed to create subject'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, subData }: { id: string; subData: any }) => subjectsApi.update(id, subData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-subjects'] });
      setIsModalOpen(false);
      resetForm();
    },
    onError: (err: any) => alert(err?.response?.data?.error || 'Failed to update subject'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => subjectsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-subjects'] });
      setDeleteError(null);
    },
    onError: (err: any) => {
      setDeleteError(err?.response?.data?.error || 'Cannot delete subject. Questions depend on this subject.');
    }
  });

  const resetForm = () => {
    setEditingSubject(null);
    setName('');
    setSlug('');
    setDescription('');
    setIcon('BookOpen');
    setSortOrder(1);
  };

  const handleOpenEdit = (s: SubjectItem) => {
    setEditingSubject(s);
    setName(s.name);
    setSlug(s.slug);
    setDescription(s.description || '');
    setIcon(s.icon || 'BookOpen');
    setSortOrder(s.sortOrder || 1);
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const payload = {
      name,
      slug: slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      description,
      icon,
      sortOrder: Number(sortOrder) || 1
    };

    if (editingSubject) {
      updateMutation.mutate({ id: editingSubject._id, subData: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const filtered = subjects.filter(s =>
    s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.slug.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
        <div>
          <h1 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-indigo-400" />
            Subjects & Domains Master
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Manage subject taxonomy for question banking and exam sectional scoring.
          </p>
        </div>

        <Button
          onClick={() => { resetForm(); setIsModalOpen(true); }}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          Add New Subject
        </Button>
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

      <Card className="p-4">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-500" />
          <input
            type="text"
            placeholder="Search subjects (e.g. Quantitative Aptitude, English)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </Card>

      {isLoading ? (
        <div className="p-12 text-center text-xs text-slate-500">Loading subjects from MongoDB...</div>
      ) : subjects.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="w-8 h-8 text-indigo-400" />}
          title="No subjects created yet"
          description="Create your first subject (e.g. Quantitative Aptitude, Reasoning, General Awareness, English) to begin adding questions."
          actionLabel="Create Subject"
          onAction={() => { resetForm(); setIsModalOpen(true); }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {filtered.map((s) => (
            <Card key={s._id} hoverEffect className="p-5 flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <Badge variant="outline" className="font-mono text-[10px]">
                    Sort #{s.sortOrder}
                  </Badge>
                </div>
                <h4 className="text-sm font-bold text-slate-100">{s.name}</h4>
                <p className="text-[11px] text-slate-400 font-mono mt-0.5">slug: /{s.slug}</p>
                {s.description && (
                  <p className="text-xs text-slate-400 mt-2 line-clamp-2">{s.description}</p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800/80">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleOpenEdit(s)}
                  leftIcon={<Edit2 className="w-3.5 h-3.5" />}
                >
                  Edit
                </Button>
                <button
                  onClick={() => deleteMutation.mutate(s._id)}
                  className="p-2 text-slate-400 hover:text-rose-400 rounded-xl hover:bg-slate-800 transition-colors"
                  title="Delete Subject"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingSubject ? 'Edit Subject' : 'Add Subject'}
        subtitle="Manage subject taxonomy and domain areas."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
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
            placeholder="Subject syllabus outline..."
          />

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={createMutation.isPending || updateMutation.isPending}>
              {editingSubject ? 'Update Subject' : 'Create Subject'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
