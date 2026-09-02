import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { GraduationCap, Plus, Edit2, Trash2, Search, BookOpen } from 'lucide-react';
import { qualificationsApi } from '../../lib/api';
import { Button, Input, Textarea, Modal, Badge, EmptyState, Card } from '../../components/ui';

interface QualificationItem {
  _id: string;
  name: string;
  slug: string;
  description: string;
  sortOrder: number;
  isActive: boolean;
}

export const QualificationsScreen: React.FC = () => {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<QualificationItem | null>(null);

  // Form state
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [sortOrder, setSortOrder] = useState<number>(1);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-qualifications'],
    queryFn: () => qualificationsApi.getAll(),
  });

  const qualifications: QualificationItem[] = data?.qualifications || [];

  const createMutation = useMutation({
    mutationFn: (qData: any) => qualificationsApi.create(qData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-qualifications'] });
      setIsModalOpen(false);
      resetForm();
    },
    onError: (err: any) => alert(err?.response?.data?.error || 'Failed to create qualification'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, qData }: { id: string; qData: any }) => qualificationsApi.update(id, qData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-qualifications'] });
      setIsModalOpen(false);
      resetForm();
    },
    onError: (err: any) => alert(err?.response?.data?.error || 'Failed to update qualification'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => qualificationsApi.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-qualifications'] }),
    onError: (err: any) => alert(err?.response?.data?.error || 'Failed to delete qualification'),
  });

  const resetForm = () => {
    setEditingItem(null);
    setName('');
    setSlug('');
    setDescription('');
    setSortOrder(1);
  };

  const handleOpenEdit = (q: QualificationItem) => {
    setEditingItem(q);
    setName(q.name);
    setSlug(q.slug);
    setDescription(q.description || '');
    setSortOrder(q.sortOrder || 1);
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const payload = {
      name,
      slug: slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      description,
      sortOrder: Number(sortOrder) || 1
    };

    if (editingItem) {
      updateMutation.mutate({ id: editingItem._id, qData: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const filtered = qualifications.filter(q =>
    q.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    q.slug.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
        <div>
          <h1 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-indigo-400" />
            Dynamic Qualifications & Schooling
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Configure educational criteria levels (10th, 12th, Graduate, Post Graduate) directly in MongoDB.
          </p>
        </div>

        <Button
          onClick={() => { resetForm(); setIsModalOpen(true); }}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          Add Qualification Level
        </Button>
      </div>

      <Card className="p-4">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-500" />
          <input
            type="text"
            placeholder="Search qualification (e.g. Graduate, 12th)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </Card>

      {isLoading ? (
        <div className="p-12 text-center text-xs text-slate-500">Loading qualifications from MongoDB...</div>
      ) : qualifications.length === 0 ? (
        <EmptyState
          icon={<GraduationCap className="w-8 h-8 text-indigo-400" />}
          title="No qualifications created yet"
          description="Create your first qualification tier (e.g., 10th Standard, 12th Pass, Graduate, Diploma) for student eligibility filtering."
          actionLabel="Create Qualification"
          onAction={() => { resetForm(); setIsModalOpen(true); }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((q) => (
            <Card key={q._id} hoverEffect className="p-5 flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                      <GraduationCap className="w-4 h-4" />
                    </div>
                    <span className="text-sm font-bold text-slate-100">{q.name}</span>
                  </div>
                  <Badge variant="outline" className="font-mono text-[10px]">
                    Sort #{q.sortOrder}
                  </Badge>
                </div>
                <p className="text-xs text-slate-400 font-mono">slug: /{q.slug}</p>
                {q.description && (
                  <p className="text-xs text-slate-300 mt-2 line-clamp-2">{q.description}</p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800/80">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleOpenEdit(q)}
                  leftIcon={<Edit2 className="w-3.5 h-3.5" />}
                >
                  Edit
                </Button>
                <button
                  onClick={() => deleteMutation.mutate(q._id)}
                  className="p-2 text-slate-400 hover:text-rose-400 rounded-xl hover:bg-slate-800 transition-colors"
                  title="Delete"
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
        title={editingItem ? 'Edit Qualification' : 'Add Qualification'}
        subtitle="Manage education levels for exam eligibility and student filtering."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Qualification Name *"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. 10th Matric, 12th Intermediate, Graduate, Diploma"
            required
          />

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Slug (Optional)"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="e.g. graduate, 12th-pass"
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
            placeholder="e.g. Bachelor's degree from recognized university..."
          />

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={createMutation.isPending || updateMutation.isPending}>
              {editingItem ? 'Update Qualification' : 'Create Qualification'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
