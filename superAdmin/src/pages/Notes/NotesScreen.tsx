import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { FileText, Plus, Edit2, Trash2, Search, ExternalLink, BookOpen } from 'lucide-react';
import { notesApi, categoriesApi } from '../../lib/api';
import { Button, Input, Select, Textarea, Modal, Badge, EmptyState, Card } from '../../components/ui';

interface NoteItem {
  _id: string;
  title: string;
  slug: string;
  subject: string;
  content: string;
  pdfUrl?: string;
  categoryIds: any[];
  status: 'draft' | 'published' | 'archived';
  createdAt: string;
}

export const NotesScreen: React.FC = () => {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<NoteItem | null>(null);

  // Form State
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [subject, setSubject] = useState('General');
  const [content, setContent] = useState('');
  const [pdfUrl, setPdfUrl] = useState('');
  const [selectedCatId, setSelectedCatId] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-notes'],
    queryFn: () => notesApi.getAll(),
  });

  const { data: catData } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: () => categoriesApi.getAll(),
  });

  const notes: NoteItem[] = data?.notes || [];
  const categories = catData?.categories || [];

  const createMutation = useMutation({
    mutationFn: (nData: any) => notesApi.create(nData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-notes'] });
      setIsModalOpen(false);
      resetForm();
    },
    onError: (err: any) => alert(err?.response?.data?.error || 'Failed to create note'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, nData }: { id: string; nData: any }) => notesApi.update(id, nData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-notes'] });
      setIsModalOpen(false);
      resetForm();
    },
    onError: (err: any) => alert(err?.response?.data?.error || 'Failed to update note'),
  });

  const archiveMutation = useMutation({
    mutationFn: (id: string) => notesApi.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-notes'] }),
  });

  const resetForm = () => {
    setEditingNote(null);
    setTitle('');
    setSlug('');
    setSubject('General');
    setContent('');
    setPdfUrl('');
    setSelectedCatId('');
  };

  const handleOpenEdit = (n: NoteItem) => {
    setEditingNote(n);
    setTitle(n.title);
    setSlug(n.slug);
    setSubject(n.subject || 'General');
    setContent(n.content || '');
    setPdfUrl(n.pdfUrl || '');
    setSelectedCatId(n.categoryIds?.[0]?._id || '');
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;

    const payload = {
      title,
      slug: slug || title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      subject,
      content,
      pdfUrl,
      categoryIds: selectedCatId ? [selectedCatId] : []
    };

    if (editingNote) {
      updateMutation.mutate({ id: editingNote._id, nData: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const filteredNotes = notes.filter(n =>
    n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    n.subject.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
        <div>
          <h1 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-400" />
            Short Notes & High-Yield Capsules CMS
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Publish markdown notes, formulas, and attach downloadable PDF study materials.
          </p>
        </div>

        <Button
          onClick={() => { resetForm(); setIsModalOpen(true); }}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          Add Study Note
        </Button>
      </div>

      <Card className="p-4">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-500" />
          <input
            type="text"
            placeholder="Search notes title or subject..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </Card>

      {isLoading ? (
        <div className="p-12 text-center text-xs text-slate-500">Loading notes from MongoDB...</div>
      ) : notes.length === 0 ? (
        <EmptyState
          icon={<FileText className="w-8 h-8 text-indigo-400" />}
          title="No study notes created yet"
          description="Create high-yield revision capsules and link downloadable PDFs for aspirants."
          actionLabel="Create Note"
          onAction={() => { resetForm(); setIsModalOpen(true); }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredNotes.map((n) => (
            <Card key={n._id} hoverEffect className="p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <Badge variant="primary" size="sm">
                    {n.subject}
                  </Badge>
                  {n.pdfUrl && (
                    <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1">
                      <ExternalLink className="w-3 h-3" /> PDF Attached
                    </span>
                  )}
                </div>

                <h3 className="text-base font-bold text-slate-100 line-clamp-2">
                  {n.title}
                </h3>

                <p className="text-xs text-slate-400 line-clamp-3 leading-relaxed">
                  {n.content}
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800/80">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleOpenEdit(n)}
                  leftIcon={<Edit2 className="w-3.5 h-3.5" />}
                >
                  Edit
                </Button>
                <button
                  onClick={() => archiveMutation.mutate(n._id)}
                  className="p-2 text-slate-400 hover:text-rose-400 rounded-xl hover:bg-slate-800 transition-colors"
                  title="Archive Note"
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
        title={editingNote ? 'Edit Study Note' : 'Create Study Note'}
        subtitle="Provide study content and optional external PDF document URL."
        maxWidth="2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Note Title *"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Indian Polity: Major Constitutional Amendments"
            required
          />

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Subject Domain *"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g. General Awareness, History"
              required
            />

            <Select
              label="Category"
              value={selectedCatId}
              onChange={(e) => setSelectedCatId(e.target.value)}
            >
              <option value="">Select Category</option>
              {categories.map((c: any) => (
                <option key={c._id} value={c._id}>{c.name}</option>
              ))}
            </Select>
          </div>

          <Input
            label="External PDF Storage URL (Optional)"
            value={pdfUrl}
            onChange={(e) => setPdfUrl(e.target.value)}
            placeholder="e.g. https://storage.prepmaster.in/notes/polity_amendments.pdf"
          />

          <Textarea
            label="Note Markdown / Text Content *"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Complete summary notes text..."
            className="min-h-[140px]"
            required
          />

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={createMutation.isPending || updateMutation.isPending}>
              {editingNote ? 'Update Note' : 'Publish Note'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
