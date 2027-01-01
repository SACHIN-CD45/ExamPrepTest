import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  FileText, 
  Plus, 
  Edit2, 
  Trash2, 
  Search, 
  ExternalLink, 
  BookOpen, 
  Sparkles, 
  Download, 
  CheckCircle2, 
  Eye, 
  Clock, 
  ShieldCheck, 
  Lock, 
  Unlock,
  Layers,
  GraduationCap,
  Filter
} from 'lucide-react';
import { notesApi, categoriesApi, examsApi, subjectsApi } from '../../lib/api';
import { Button, Input, Select, Textarea, Modal, Badge, EmptyState, Card } from '../../components/ui';
import { QuickTaxonomyPicker, TaxonomySelection } from '../../components/common/QuickTaxonomyPicker';

interface NoteItem {
  _id: string;
  title: string;
  slug: string;
  subject: string;
  content: string;
  contentMarkdown?: string;
  pdfUrl?: string;
  categoryIds: any[];
  examIds?: any[];
  examName?: string;
  materialType?: 'revision_notes' | 'pdf_capsule' | 'formula_sheet' | 'handwritten' | 'summary' | 'previous_year_pdf';
  language?: 'en' | 'hi' | 'both';
  titleHi?: string;
  year?: number;
  readTimeMinutes?: number;
  isFree?: boolean;
  requiresPass?: boolean;
  status: 'draft' | 'published' | 'archived';
  createdAt: string;
}

export const NotesScreen: React.FC = () => {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedExamFilter, setSelectedExamFilter] = useState('all');
  const [selectedTypeFilter, setSelectedTypeFilter] = useState('all');
  const [selectedAccessFilter, setSelectedAccessFilter] = useState('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<NoteItem | null>(null);

  // Form State
  const [title, setTitle] = useState('');
  const [titleHi, setTitleHi] = useState('');
  const [language, setLanguage] = useState<'both' | 'en' | 'hi'>('both');
  const [year, setYear] = useState<string>('');
  const [noteTaxonomy, setNoteTaxonomy] = useState<TaxonomySelection>({ categoryId: '', examId: '', subjectId: '', chapterId: '', topicId: '' });
  const [slug, setSlug] = useState('');
  const [subject, setSubject] = useState('General Studies');
  const [selectedExamId, setSelectedExamId] = useState('');
  const [selectedCatId, setSelectedCatId] = useState('');
  const [materialType, setMaterialType] = useState<string>('revision_notes');
  const [isFree, setIsFree] = useState<boolean>(true);
  const [readTimeMinutes, setReadTimeMinutes] = useState<number>(5);
  const [pdfUrl, setPdfUrl] = useState('');
  const [content, setContent] = useState('');

  // Queries
  const { data, isLoading } = useQuery({
    queryKey: ['admin-notes'],
    queryFn: () => notesApi.getAll(),
  });

  const { data: catData } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: () => categoriesApi.getAll(),
  });

  const { data: examsData } = useQuery({
    queryKey: ['admin-exams'],
    queryFn: () => examsApi.getAll(),
  });

  const { data: subjectsData } = useQuery({
    queryKey: ['admin-subjects'],
    queryFn: () => subjectsApi.getAll(),
  });

  const notes: NoteItem[] = data?.notes || [];
  const categories = catData?.categories || [];
  const exams = examsData?.exams || [];
  const subjectsList = subjectsData?.subjects || [];

  // Mutations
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
    setTitleHi('');
    setLanguage('both');
    setYear('');
    setNoteTaxonomy({ categoryId: '', examId: '', subjectId: '', chapterId: '', topicId: '' });
    setSlug('');
    setSubject('General Studies');
    setSelectedExamId('');
    setSelectedCatId('');
    setMaterialType('revision_notes');
    setIsFree(true);
    setReadTimeMinutes(5);
    setPdfUrl('');
    setContent('');
  };

  const handleOpenEdit = (n: NoteItem) => {
    setEditingNote(n);
    setTitle(n.title);
    setTitleHi(n.titleHi || '');
    setLanguage((n.language as any) || 'both');
    setYear(n.year ? String(n.year) : '');
    const catId = n.categoryIds?.[0]?._id || n.categoryIds?.[0] || '';
    const exId = n.examIds?.[0]?._id || n.examIds?.[0] || '';
    setNoteTaxonomy({
      categoryId: catId ? String(catId) : '',
      examId: exId ? String(exId) : '',
      subjectId: (n as any).subjectId?._id || (n as any).subjectId || '',
      chapterId: (n as any).chapterId?._id || (n as any).chapterId || '',
      topicId: (n as any).topicId?._id || (n as any).topicId || '',
    });
    setSlug(n.slug);
    setSubject(n.subject || 'General Studies');
    setSelectedExamId(n.examIds?.[0]?._id || n.examIds?.[0] || '');
    setSelectedCatId(n.categoryIds?.[0]?._id || n.categoryIds?.[0] || '');
    setMaterialType(n.materialType || 'revision_notes');
    setIsFree(n.isFree !== false);
    setReadTimeMinutes(n.readTimeMinutes || 5);
    setPdfUrl(n.pdfUrl || '');
    setContent(n.contentMarkdown || n.content || '');
    setIsModalOpen(true);
  };

  const toggleAccess = (note: NoteItem) => {
    const newIsFree = !(note.isFree !== false);
    updateMutation.mutate({
      id: note._id,
      nData: { isFree: newIsFree, requiresPass: !newIsFree }
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const effectiveExamId = noteTaxonomy.examId || selectedExamId;
    const effectiveCatId = noteTaxonomy.categoryId || selectedCatId;
    const chosenExam = exams.find((e: any) => e._id === effectiveExamId);
    const chosenSub = subjectsList.find((s: any) => s._id === noteTaxonomy.subjectId);

    const payload = {
      title,
      titleHi: titleHi.trim(),
      language,
      year: year ? Number(year) : null,
      slug: slug || title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      subject: chosenSub?.name || subject,
      subjectId: noteTaxonomy.subjectId || undefined,
      chapterId: noteTaxonomy.chapterId || null,
      topicId: noteTaxonomy.topicId || null,
      content,
      contentMarkdown: content,
      materialType,
      isFree,
      requiresPass: !isFree,
      readTimeMinutes: Number(readTimeMinutes) || 5,
      pdfUrl,
      examIds: effectiveExamId ? [effectiveExamId] : [],
      examName: chosenExam?.name || '',
      categoryIds: effectiveCatId ? [effectiveCatId] : []
    };

    if (editingNote) {
      updateMutation.mutate({ id: editingNote._id, nData: payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  // Filter logic
  const filteredNotes = notes.filter((n) => {
    const matchesSearch = 
      n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      n.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (n.examName && n.examName.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesExam = selectedExamFilter === 'all' || 
      n.examIds?.some((e: any) => (e._id || e) === selectedExamFilter) ||
      (n.examName && n.examName.toLowerCase().includes(selectedExamFilter.toLowerCase()));

    const matchesType = selectedTypeFilter === 'all' || (n.materialType || 'revision_notes') === selectedTypeFilter;

    const matchesAccess = selectedAccessFilter === 'all' ||
      (selectedAccessFilter === 'free' && n.isFree !== false) ||
      (selectedAccessFilter === 'premium' && n.isFree === false);

    return matchesSearch && matchesExam && matchesType && matchesAccess;
  });

  const materialTypeLabels: Record<string, { label: string; icon: string }> = {
    revision_notes: { label: 'Revision Notes', icon: '📖' },
    pdf_capsule: { label: 'PDF Study Capsule', icon: '📄' },
    formula_sheet: { label: 'Formula Sheet', icon: '📐' },
    handwritten: { label: 'Handwritten Summary', icon: '✍️' },
    summary: { label: 'Chapter Summary', icon: '📝' },
    previous_year_pdf: { label: 'Previous Year Paper PDF', icon: '🗂️' }
  };

  return (
    <div className="space-y-6">
      
      {/* ── HEADER BANNER ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-brand-500/10 text-brand-400 border border-brand-500/20">
              <BookOpen className="w-5 h-5" />
            </span>
            <h1 className="text-xl font-black text-white tracking-tight">
              Study Material, Formula Sheets & Notes CMS
            </h1>
            <Badge variant="primary" size="sm">Senior Studio</Badge>
          </div>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl">
            Upload exam-specific high-yield study capsules, downloadable PDF handouts, handwritten notes, and formula sheets. Automatically synchronized with Student App based on their Target Goal.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <a
            href="https://www.examlyn.in/user/notes"
            target="_blank"
            rel="noreferrer"
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 border border-slate-700 text-xs font-bold text-slate-200 hover:text-white transition-all flex items-center gap-1.5 shadow-2xs"
          >
            <ExternalLink className="w-3.5 h-3.5 text-brand-400" />
            <span>Open Student Notes (/user/notes)</span>
          </a>

          <Button
            onClick={() => { resetForm(); setIsModalOpen(true); }}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Create Study Material
          </Button>
        </div>
      </div>

      {/* ── METRICS & STATS BAR ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="p-3.5 border-slate-800 bg-slate-900/60">
          <p className="text-[11px] font-bold text-slate-400">Total Materials</p>
          <p className="text-2xl font-black text-white mt-0.5">{notes.length}</p>
        </Card>
        <Card className="p-3.5 border-slate-800 bg-slate-900/60">
          <p className="text-[11px] font-bold text-slate-400">PDF Attached</p>
          <p className="text-2xl font-black text-brand-400 mt-0.5">
            {notes.filter(n => !!n.pdfUrl).length}
          </p>
        </Card>
        <Card className="p-3.5 border-slate-800 bg-slate-900/60">
          <p className="text-[11px] font-bold text-slate-400">Free Demos</p>
          <p className="text-2xl font-black text-emerald-400 mt-0.5">
            {notes.filter(n => n.isFree !== false).length}
          </p>
        </Card>
        <Card className="p-3.5 border-slate-800 bg-slate-900/60">
          <p className="text-[11px] font-bold text-slate-400">Pro Pass Required</p>
          <p className="text-2xl font-black text-amber-400 mt-0.5">
            {notes.filter(n => n.isFree === false).length}
          </p>
        </Card>
      </div>

      {/* ── FILTER & SEARCH TOOLBAR ── */}
      <Card className="p-4 space-y-3">
        <div className="flex flex-col lg:flex-row items-center gap-3">
          
          {/* Search */}
          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-500" />
            <input
              type="text"
              placeholder="Search title, subject, or exam..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          {/* Target Exam Filter Dropdown */}
          <div className="w-full lg:w-72">
            <select
              value={selectedExamFilter}
              onChange={(e) => setSelectedExamFilter(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer"
            >
              <option value="all">🎯 All Target Exams ({notes.length} Materials)</option>
              {exams.map((ex: any) => {
                const count = notes.filter(n => 
                  n.examIds?.some((e: any) => (e._id || e) === ex._id) ||
                  (n.examName && n.examName.toLowerCase() === ex.name.toLowerCase())
                ).length;
                return (
                  <option key={ex._id} value={ex._id}>
                    {ex.name} ({count} notes)
                  </option>
                );
              })}
            </select>
          </div>

          {/* Material Type Filter */}
          <div className="w-full sm:w-48">
            <select
              value={selectedTypeFilter}
              onChange={(e) => setSelectedTypeFilter(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer"
            >
              <option value="all">📁 All Material Types</option>
              <option value="revision_notes">📖 Revision Notes</option>
              <option value="pdf_capsule">📄 PDF Study Capsule</option>
              <option value="formula_sheet">📐 Formula Sheet</option>
              <option value="handwritten">✍️ Handwritten Summary</option>
              <option value="summary">📝 Chapter Summary</option>
            </select>
          </div>

          {/* Access Filter */}
          <div className="w-full sm:w-44">
            <select
              value={selectedAccessFilter}
              onChange={(e) => setSelectedAccessFilter(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500 cursor-pointer"
            >
              <option value="all">💎 All Access Levels</option>
              <option value="free">🟢 Free Demo Only</option>
              <option value="premium">🔒 Premium Pass Only</option>
            </select>
          </div>

        </div>
      </Card>

      {/* ── NOTES CONTENT LIST ── */}
      {isLoading ? (
        <div className="p-16 text-center text-xs text-slate-500">Loading study materials from MongoDB Atlas...</div>
      ) : filteredNotes.length === 0 ? (
        <EmptyState
          icon={<FileText className="w-8 h-8 text-brand-400" />}
          title="No study materials match your filter"
          description="Create comprehensive revision notes or select a different target exam filter above."
          actionLabel="Add Study Note"
          onAction={() => { resetForm(); setIsModalOpen(true); }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredNotes.map((n) => {
            const isFreeNote = n.isFree !== false;
            const typeInfo = materialTypeLabels[n.materialType || 'revision_notes'] || { label: 'Revision Notes', icon: '📖' };
            const parentExam = exams.find((e: any) => n.examIds?.some((ex: any) => (ex._id || ex) === e._id))?.name || n.examName;

            return (
              <Card key={n._id} hoverEffect className="p-5 flex flex-col justify-between space-y-4 border-slate-800 bg-slate-900/70">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-brand-500/10 text-brand-400 border border-brand-500/20">
                      {n.subject}
                    </span>

                    <button
                      type="button"
                      onClick={() => toggleAccess(n)}
                      className={`text-[10px] font-black px-2 py-0.5 rounded-full border transition-all cursor-pointer flex items-center gap-1 ${
                        isFreeNote
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20'
                          : 'bg-amber-500/10 text-amber-400 border-amber-500/30 hover:bg-amber-500/20'
                      }`}
                      title="Click to toggle Free vs Premium Pass"
                    >
                      {isFreeNote ? (
                        <>
                          <Unlock className="w-3 h-3" />
                          <span>FREE DEMO</span>
                        </>
                      ) : (
                        <>
                          <Lock className="w-3 h-3" />
                          <span>PRO PASS</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-white line-clamp-2 leading-snug">
                      {n.title}
                    </h3>

                    {parentExam && (
                      <p className="text-[11px] font-semibold text-brand-300/80 mt-1 flex items-center gap-1">
                        <span>🎯</span>
                        <span className="truncate">{parentExam}</span>
                      </p>
                    )}

                    <p className="text-xs text-slate-400 line-clamp-3 leading-relaxed mt-2">
                      {n.contentMarkdown || n.content}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 text-[11px] text-slate-500 pt-1">
                    <span className="flex items-center gap-1">
                      <span>{typeInfo.icon}</span>
                      <span>{typeInfo.label}</span>
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-500" />
                      <span>{n.readTimeMinutes || 5} min read</span>
                    </span>
                    {n.pdfUrl && (
                      <span className="text-emerald-400 font-bold flex items-center gap-0.5">
                        <Download className="w-3 h-3" /> PDF
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-800/80">
                  <a
                    href={`https://www.examlyn.in/user/notes/${n._id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-semibold text-slate-400 hover:text-brand-400 transition-colors flex items-center gap-1"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Preview</span>
                  </a>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenEdit(n)}
                      leftIcon={<Edit2 className="w-3.5 h-3.5" />}
                    >
                      Edit
                    </Button>
                    <button
                      onClick={() => {
                        if (confirm(`Archive note "${n.title}"?`)) {
                          archiveMutation.mutate(n._id);
                        }
                      }}
                      className="p-1.5 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-slate-800 transition-colors"
                      title="Archive Note"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* ── CREATE / EDIT MODAL ── */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingNote ? 'Edit Study Material' : 'Create Study Material'}
        subtitle="Associate note with a target exam, provide markdown text, and link optional PDF."
        maxWidth="2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          
          <Input
            label="Study Material Title *"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Bihar Police Constable: Bihar Special GK Top 500 Facts Capsule"
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            
            {/* Target Exam */}
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                Target Exam Goal *
              </label>
              <select
                value={selectedExamId}
                onChange={(e) => setSelectedExamId(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="">Select Target Exam</option>
                {exams.map((ex: any) => (
                  <option key={ex._id} value={ex._id}>{ex.name}</option>
                ))}
              </select>
              <p className="text-[10px] text-slate-500 mt-1">
                Automatically links this note to students targeting this exam.
              </p>
            </div>

            {/* Subject Domain */}
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                Subject Domain *
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g. Bihar GK, General Science, Hindi"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                required
              />
            </div>
          </div>

          <QuickTaxonomyPicker
            value={noteTaxonomy}
            onChange={(next) => {
              setNoteTaxonomy(next);
              setSelectedCatId(next.categoryId);
              setSelectedExamId(next.examId);
              const foundSub = subjectsList.find((s: any) => s._id === next.subjectId);
              if (foundSub?.name) setSubject(foundSub.name);
            }}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Hindi Title (Optional)"
              value={titleHi}
              onChange={(e) => setTitleHi(e.target.value)}
              placeholder="हिंदी शीर्षक (वैकल्पिक)"
            />
            <div className="grid grid-cols-2 gap-2">
              <Select label="Language" value={language} onChange={(e) => setLanguage(e.target.value as any)}>
                <option value="both">Bilingual (EN+HI)</option>
                <option value="en">English</option>
                <option value="hi">Hindi</option>
              </Select>
              <Input
                label="Exam Year (PYQ)"
                type="number"
                placeholder="2025"
                value={year}
                onChange={(e) => setYear(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            
            {/* Material Type */}
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                Material Type
              </label>
              <select
                value={materialType}
                onChange={(e) => setMaterialType(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="revision_notes">📖 Revision Notes</option>
                <option value="pdf_capsule">📄 PDF Study Capsule</option>
                <option value="formula_sheet">📐 Formula Sheet</option>
                <option value="handwritten">✍️ Handwritten Summary</option>
                <option value="summary">📝 Chapter Summary</option>
                <option value="previous_year_pdf">🗂️ Previous Year Paper PDF (PYQ)</option>
              </select>
            </div>

            {/* Access Level */}
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                Access Paywall
              </label>
              <select
                value={isFree ? 'free' : 'premium'}
                onChange={(e) => setIsFree(e.target.value === 'free')}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="free">🟢 Free Demo for All</option>
                <option value="premium">🔒 Premium Pass Required</option>
              </select>
            </div>

            {/* Read Time */}
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                Read Time (Mins)
              </label>
              <input
                type="number"
                min={1}
                max={60}
                value={readTimeMinutes}
                onChange={(e) => setReadTimeMinutes(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
          </div>

          <Input
            label="Downloadable PDF Cloud / Drive Link (Optional)"
            value={pdfUrl}
            onChange={(e) => setPdfUrl(e.target.value)}
            placeholder="e.g. https://examlyn.in/notes/bihar_police_gk.pdf"
          />

          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">
              Markdown / Text Content *
            </label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write high-yield revision facts, formulas, bullet points in markdown..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500 min-h-[160px] font-mono leading-relaxed"
              required
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={createMutation.isPending || updateMutation.isPending}>
              {editingNote ? 'Update Study Material' : 'Publish Study Material'}
            </Button>
          </div>
        </form>
      </Modal>

    </div>
  );
};
