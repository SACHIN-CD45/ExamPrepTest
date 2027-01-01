import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { 
  BookOpen, 
  Search, 
  Bookmark, 
  BookmarkCheck, 
  Clock, 
  Download, 
  FileText,
  Sliders,
  ExternalLink,
  Target
} from 'lucide-react';
import { useStore } from '../../../store/useStore';
import { Card, Badge, Button, Modal, NotesSkeleton } from '../../../components/ui';
import { formatNumber, triggerHaptic, cn } from '../../../lib/utils';
import { studentApi } from '../../../lib/api';
import { isGoalMatch } from '../../../lib/goalEngine';
import { SeoHead } from '../../../components/seo/SeoHead';

export const NotesScreen: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { notes: storeNotes, toggleBookmarkNote } = useStore();

  const { targetGoal } = useStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const [selectedMaterialType, setSelectedMaterialType] = useState<string>('all');
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [activeReadingNote, setActiveReadingNote] = useState<any | null>(null);

  // Auto-activate URL search & subject parameters
  useEffect(() => {
    const q = searchParams.get('search') || searchParams.get('q');
    const sub = searchParams.get('subject');
    if (q) {
      setSearchQuery(decodeURIComponent(q));
      setFilterByGoal(false);
    }
    if (sub) {
      setSelectedSubject(decodeURIComponent(sub));
    }
  }, [searchParams]);

  // Fetch real notes from MongoDB
  const { data: serverNotes = [], isLoading } = useQuery({
    queryKey: ['student-notes'],
    queryFn: () => studentApi.getNotes(),
    staleTime: 1000 * 60 * 5,
  });

  const notes = serverNotes.length > 0
    ? serverNotes.map((n: any) => ({
        id: n._id || n.id,
        _id: n._id || n.id,
        title: n.title,
        subject: n.subject || 'General Knowledge',
        readTimeMinutes: n.readTimeMinutes || 5,
        contentMarkdown: n.contentMarkdown || n.content || '',
        pdfUrl: n.pdfUrl,
        examIds: n.examIds || [],
        examId: n.examIds?.[0]?._id || n.examIds?.[0] || null,
        examName: n.examName || n.examIds?.[0]?.name || '',
        materialType: n.materialType || 'revision_notes',
        isFree: n.isFree !== false,
        isBookmarked: false,
        likesCount: 0
      }))
    : [];

  const [filterByGoal, setFilterByGoal] = useState(targetGoal?.examId !== 'all');

  React.useEffect(() => {
    if (targetGoal && targetGoal.examId !== 'all') {
      setFilterByGoal(true);
    }
  }, [targetGoal?.examId, targetGoal?.examName]);

  // Notes scoped strictly to candidate's goal when active
  const goalScopedNotes = notes.filter((n: any) => {
    if (filterByGoal && targetGoal && targetGoal.examId !== 'all') {
      return isGoalMatch(targetGoal, n);
    }
    return true;
  });

  const subjects = Array.from(new Set(goalScopedNotes.map((n: any) => n.subject))).filter(Boolean);

  const filteredNotes = goalScopedNotes.filter((n: any) => {
    const matchesSearch = n.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (n.contentMarkdown && n.contentMarkdown.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesSubject = selectedSubject === 'all' || n.subject === selectedSubject;
    const matchesType = selectedMaterialType === 'all' || n.materialType === selectedMaterialType ||
      (selectedMaterialType === 'formula_sheet' && /formula|सूत्र|theorem/i.test(`${n.title} ${n.materialType || ''}`));
    const matchesBookmark = !onlyBookmarked || n.isBookmarked;

    return matchesSearch && matchesSubject && matchesType && matchesBookmark;
  });

  return (
    <div className="space-y-6 sm:space-y-8 animate-fade-in pb-16">
      <SeoHead
        title="Free Study Notes, Formula Sheets & Important Questions PDF | Examlyn"
        description="Download concise bilingual Hindi-English revision notes, formula sheets, and chapter-wise important questions for Class 10th & 12th Boards, SSC, Railways & Police exams."
        canonicalUrl="https://www.examlyn.in/user/notes"
        breadcrumbs={[
          { name: 'Home', url: '/' },
          { name: 'Study Notes', url: '/user/notes' }
        ]}
      />
      
      {/* ── HEADER ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <BookOpen className="h-6 w-6 text-brand-600 dark:text-brand-400" />
            Short Notes & Revision Capsules
            <Badge variant="brand" size="sm">CMS Synced</Badge>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            High-yield formulas, mnemonics, and grammar rules for fast revision
          </p>
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search notes or formulas..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 rounded-xl text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
          />
        </div>
      </div>

      {/* ── ACTIVE GOAL NOTES BANNER ── */}
      {targetGoal && targetGoal.examId !== 'all' && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 rounded-2xl bg-brand-50/80 dark:bg-brand-950/40 border border-brand-200 dark:border-brand-800 text-xs shadow-xs">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-brand-500 shrink-0" />
            <span className="text-slate-700 dark:text-slate-300">
              {filterByGoal ? 'Filtered for Target Goal:' : 'Target Goal:'} <strong className="text-brand-700 dark:text-brand-300">{targetGoal.examName}</strong>
            </span>
          </div>
          <button
            onClick={() => {
              triggerHaptic('light');
              setFilterByGoal(!filterByGoal);
            }}
            className="px-3 py-1 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold text-slate-700 dark:text-slate-200 hover:text-brand-600 dark:hover:text-brand-400 transition-all cursor-pointer text-[11px]"
          >
            {filterByGoal ? 'Show All Subjects 🌐' : `Filter for ${targetGoal.examName.split(' ')[0]} Only 🎯`}
          </button>
        </div>
      )}

      {/* ── MATERIAL TYPE FILTER PILLS (Short Notes, Formulas, PYQ PDFs) ── */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {[
          { id: 'all', label: 'All Material' },
          { id: 'formula_sheet', label: 'Formula Sheets' },
          { id: 'revision_notes', label: 'Short Notes' },
          { id: 'previous_year_pdf', label: 'PYQ PDFs' },
          { id: 'important_questions', label: 'Important Qs' },
        ].map((mt) => (
          <button
            key={mt.id}
            type="button"
            onClick={() => setSelectedMaterialType(mt.id)}
            className={cn(
              'px-3.5 py-1.5 rounded-full text-xs font-semibold shrink-0 transition-all border cursor-pointer',
              selectedMaterialType === mt.id
                ? 'bg-amber-600 text-white border-amber-600'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-amber-400'
            )}
          >
            {mt.label}
          </button>
        ))}
      </div>

      {/* ── SUBJECT FILTER PILLS ── */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        <button
          onClick={() => setSelectedSubject('all')}
          className={cn(
"px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-all border",
            selectedSubject === 'all'
              ? "bg-brand-600 text-white border-brand-600 shadow-xs"
              : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          )}
        >
          All Subjects ({notes.length})
        </button>

        {subjects.map((sub: any) => (
          <button
            key={sub}
            onClick={() => setSelectedSubject(sub)}
            className={cn(
"px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-all border",
              selectedSubject === sub
                ? "bg-brand-600 text-white border-brand-600 shadow-xs"
                : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            )}
          >
            {sub}
          </button>
        ))}
      </div>

      {/* ── NOTES GRID ── */}
      {isLoading && notes.length === 0 ? (
        <NotesSkeleton count={6} />
      ) : filteredNotes.length === 0 ? (
        <div className="text-center py-16 px-4 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800">
          <BookOpen className="h-12 w-12 text-slate-400 mx-auto mb-3" />
          <p className="text-base font-bold text-slate-700 dark:text-slate-300">No notes found</p>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            Try adjusting your search criteria or switch subject filters.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {filteredNotes.map((note: any) => (
            <Card
              key={note.id}
              className="flex flex-col justify-between p-5 border border-slate-200/80 dark:border-slate-800 hover:border-brand-500/40 transition-all"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="brand" size="sm">
                    {note.subject}
                  </Badge>
                  <div className="flex items-center gap-1 text-[11px] text-slate-500">
                    <Clock className="h-3.5 w-3.5" />
                    <span>{note.readTimeMinutes} min read</span>
                  </div>
                </div>

                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white leading-snug">
                    {note.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-3 leading-relaxed">
                    {note.contentMarkdown}
                  </p>
                </div>
              </div>

              <div className="pt-4 mt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
                <Button
                  variant="primary"
                  size="sm"
                  className="w-full text-xs font-bold"
                  onClick={() => {
                    triggerHaptic('light');
                    navigate(`/user/notes/${note.id || note._id}`);
                  }}
                >
                  Read Full Capsule ➔
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    triggerHaptic('light');
                    setActiveReadingNote(note);
                  }}
                  title="Quick Preview"
                >
                  <BookOpen className="h-4 w-4 text-slate-400" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* ── NOTE READER MODAL ── */}
      {activeReadingNote && (
        <Modal
          isOpen={!!activeReadingNote}
          onClose={() => setActiveReadingNote(null)}
          title={activeReadingNote.title}
          description={`Subject: ${activeReadingNote.subject}`}
          footer={
            <div className="flex items-center justify-between w-full">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  triggerHaptic('medium');
                  navigate(`/user/notes/${activeReadingNote.id || activeReadingNote._id}`);
                }}
                leftIcon={<FileText className="h-4 w-4" />}
              >
                Open Full Study Page ➔
              </Button>
              <Button variant="outline" size="sm" onClick={() => setActiveReadingNote(null)}>
                Close Reader
              </Button>
            </div>
          }
        >
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm text-slate-800 dark:text-slate-200 font-sans leading-relaxed whitespace-pre-wrap max-h-96 overflow-y-auto custom-scrollbar">
            {activeReadingNote.contentMarkdown}
          </div>
        </Modal>
      )}

    </div>
  );
};
