import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { MapPin, Plus, Edit2, Trash2, Search, CheckCircle2, XCircle } from 'lucide-react';
import { statesApi } from '../../lib/api';
import { Button, Input, Select, Modal, Badge, EmptyState, Card } from '../../components/ui';

interface StateItem {
  _id: string;
  name: string;
  code: string;
  slug: string;
  type: 'State' | 'Union Territory';
  isActive: boolean;
}

export const StatesScreen: React.FC = () => {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingState, setEditingState] = useState<StateItem | null>(null);

  // Form State
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [slug, setSlug] = useState('');
  const [type, setType] = useState<'State' | 'Union Territory'>('State');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-states'],
    queryFn: () => statesApi.getAll(),
  });

  const states: StateItem[] = data?.states || [];

  const createMutation = useMutation({
    mutationFn: (stateData: any) => statesApi.create(stateData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-states'] });
      setIsModalOpen(false);
      resetForm();
    },
    onError: (err: any) => alert(err?.response?.data?.error || 'Failed to create state'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, stateData }: { id: string; stateData: any }) => statesApi.update(id, stateData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-states'] });
      setIsModalOpen(false);
      resetForm();
    },
    onError: (err: any) => alert(err?.response?.data?.error || 'Failed to update state'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => statesApi.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-states'] }),
    onError: (err: any) => alert(err?.response?.data?.error || 'Cannot delete state due to linked exams'),
  });

  const resetForm = () => {
    setEditingState(null);
    setName('');
    setCode('');
    setSlug('');
    setType('State');
  };

  const handleOpenEdit = (st: StateItem) => {
    setEditingState(st);
    setName(st.name);
    setCode(st.code);
    setSlug(st.slug);
    setType(st.type);
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !code.trim()) return;

    const payload = {
      name,
      code: code.toUpperCase(),
      slug: slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      type
    };

    if (editingState) {
      updateMutation.mutate({ id: editingState._id, stateData: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const filteredStates = states.filter(s =>
    s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.code.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
        <div>
          <h1 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <MapPin className="w-5 h-5 text-indigo-400" />
            Dynamic States Master
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Database-driven State and UT registry for regional state government exams.
          </p>
        </div>

        <Button
          onClick={() => { resetForm(); setIsModalOpen(true); }}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          Add New State / UT
        </Button>
      </div>

      {/* Search Bar */}
      <Card className="p-4">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-500" />
          <input
            type="text"
            placeholder="Search state name or code (e.g. BR, UP, MH)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </Card>

      {/* States Table */}
      {isLoading ? (
        <div className="p-12 text-center text-xs text-slate-500">Loading states from MongoDB...</div>
      ) : states.length === 0 ? (
        <EmptyState
          icon={<MapPin className="w-8 h-8 text-indigo-400" />}
          title="No states created yet"
          description="Create your first state or union territory (e.g., Bihar, Uttar Pradesh, Rajasthan) to categorize state exams."
          actionLabel="Create State"
          onAction={() => { resetForm(); setIsModalOpen(true); }}
        />
      ) : (
        <Card className="p-0 overflow-hidden border-slate-800">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950 text-slate-400 font-bold uppercase tracking-wider border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">State Name</th>
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Slug</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredStates.map((st) => (
                  <tr key={st._id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-4 font-bold text-slate-100">{st.name}</td>
                    <td className="py-3 px-4 font-mono text-indigo-400">{st.code}</td>
                    <td className="py-3 px-4 font-mono text-slate-400">/{st.slug}</td>
                    <td className="py-3 px-4">
                      <Badge variant="outline">{st.type}</Badge>
                    </td>
                    <td className="py-3 px-4">
                      <Badge variant={st.isActive ? 'success' : 'danger'}>
                        {st.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-right space-x-2">
                      <button
                        onClick={() => handleOpenEdit(st)}
                        className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
                        title="Edit State"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => deleteMutation.mutate(st._id)}
                        className="p-1.5 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-slate-800"
                        title="Delete State"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingState ? 'Edit State / UT' : 'Add State / UT'}
        subtitle="Manage dynamic regions for state-level competitive exams."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="State Name *"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Bihar, Uttar Pradesh, Maharashtra"
            required
          />

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="State Code *"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="e.g. BR, UP, MH"
              required
            />

            <Select
              label="Type"
              value={type}
              onChange={(e) => setType(e.target.value as any)}
            >
              <option value="State">State</option>
              <option value="Union Territory">Union Territory</option>
            </Select>
          </div>

          <Input
            label="Slug (Optional)"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="e.g. bihar, uttar-pradesh"
          />

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={createMutation.isPending || updateMutation.isPending}>
              {editingState ? 'Update State' : 'Create State'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
