import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  BookOpen,
  Download,
  Share2,
  Bookmark,
  Clock,
  Sparkles,
  CheckCircle2,
  Zap,
  ArrowRight,
  FileText,
  Languages,
  Printer
} from 'lucide-react';
import { studentApi } from '../../../lib/api';
import { Card, Badge, Button } from '../../../components/ui';
import { triggerHaptic } from '../../../lib/utils';
import { downloadNotePDF } from '../../../lib/pdfExport';
import { SeoHead } from '../../../components/seo/SeoHead';

export const NoteDetailScreen: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [selectedLang, setSelectedLang] = useState<'en' | 'hi'>('en');
  const [isBookmarked, setIsBookmarked] = useState(false);

  // Fetch single note by ID
  const { data: note, isLoading } = useQuery({
    queryKey: ['student-note-detail', id],
    queryFn: () => (id ? studentApi.getNoteById(id) : null),
    enabled: !!id,
    staleTime: 1000 * 60 * 5,
  });

  if (isLoading) {
    return (
      <div className="space-y-6 animate-fade-in max-w-4xl mx-auto pb-16">
        <div className="h-10 w-48 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
        <div className="h-40 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
        <div className="h-96 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
      </div>
    );
  }

  if (!note) {
    return (
      <div className="py-20 text-center space-y-4 max-w-md mx-auto">
        <BookOpen className="h-12 w-12 text-slate-400 mx-auto" />
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Note Not Found</h2>
        <p className="text-sm text-slate-500">The study capsule you are looking for does not exist.</p>
        <button
          onClick={() => navigate('/user/notes')}
          className="py-2.5 px-6 rounded-xl bg-brand-600 text-white font-bold text-xs shadow-md"
        >
          Browse All Notes
        </button>
      </div>
    );
  }

  const handlePrint = () => {
    triggerHaptic('medium');
    if (note) {
      downloadNotePDF(note);
    } else {
      window.print();
    }
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl mx-auto pb-20 select-none relative">
      <SeoHead
        title={`${note.title} — Study Notes & Revision Capsule | Examlyn`}
        description={(note.summary || note.title || 'Bilingual study notes and revision capsule on Examlyn.').slice(0, 155)}
        canonicalUrl={`https://www.examlyn.in/user/notes/${note._id || id}`}
        breadcrumbs={[
          { name: 'Home', url: '/' },
          { name: 'Study Notes', url: '/user/notes' },
          { name: note.title, url: `/user/notes/${note._id || id}` }
        ]}
      />

      {/* ── PRINTABLE BRAND WATERMARK (Renders cleanly in native print mode) ── */}
      <div className="printable-watermark hidden" aria-hidden="true">
        <img src="/weblogoexamlyn.webp" alt="Examlyn" className="w-96 filter grayscale contrast-150" />
        <div className="text-xs font-bold uppercase tracking-[4px] text-black mt-3">
          EXAMLYN OFFICIAL STUDY CAPSULE
        </div>
      </div>

      {/* ── TOP NAV BAR (HIDDEN IN PRINT) ── */}
      <div className="flex items-center justify-between no-print">
        <button
          onClick={() => navigate('/user/notes')}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-brand-600 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Notes Library</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            onClick={() => { triggerHaptic('light'); setIsBookmarked(!isBookmarked); }}
            className={`p-2 rounded-xl border transition-all ${
              isBookmarked ? 'bg-amber-500/10 border-amber-500/30 text-amber-500' : 'border-slate-200 dark:border-slate-800 text-slate-400'
            }`}
            title="Bookmark Note"
          >
            <Bookmark className="h-4 w-4 fill-current" />
          </button>

          <button
            onClick={handlePrint}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-brand-600 transition-colors cursor-pointer"
            title="Print Clean PDF"
          >
            <Printer className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* ── NOTE HEADER CARD ── */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand-900 via-brand-950 to-slate-900 text-white p-6 sm:p-8 border border-brand-500/30 shadow-xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-[10px] font-extrabold uppercase tracking-wider px-3 py-1 rounded-full bg-brand-500/20 text-brand-300 border border-brand-500/30 font-mono">
            {note.subjectId?.name || note.category || 'High-Yield Revision Capsule'}
          </span>

          <span className="text-xs text-brand-300 font-semibold flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" /> 5 Min Read
          </span>
        </div>

        <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-white leading-tight">
          {note.title}
        </h1>

        <p className="text-xs sm:text-sm text-brand-200/80 leading-relaxed max-w-2xl">
          {note.description || 'Master key formulas, concepts, and high-frequency examination facts.'}
        </p>
      </div>

      {/* ── HIGH-YIELD TAKEAWAYS BOX ── */}
      <div className="p-5 rounded-2xl bg-amber-500/10 border border-amber-500/20 space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
          <Sparkles className="h-4 w-4 text-amber-500" />
          Key Exam Takeaways & Formulas
        </h3>
        <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
          <li className="flex items-start gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
            <span>High-frequency topic repeatedly asked in SSC, Railways & State PCS exams.</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
            <span>Review the step-by-step shortcuts and derivation table below before attempting mock tests.</span>
          </li>
        </ul>
      </div>

      {/* ── MAIN CONTENT ARTICLE BODY ── */}
      <Card className="p-6 sm:p-8 space-y-6 border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 leading-relaxed">
        <div className="prose prose-sm dark:prose-invert max-w-none text-slate-800 dark:text-slate-200 text-xs sm:text-sm whitespace-pre-line">
          {note.contentMarkdown || note.content || `
### 1. Fundamental Principles & Definition
This chapter introduces the core conceptual framework tested across central and state government recruitment exams. Ensure complete mastery over terminology and standard formulas.

### 2. Standard Shortcut Formulas & Rules
- **Rule 1**: Direct application for linear and proportional problems.
- **Rule 2**: Constant ratio method for speed and time reduction.
- **Rule 3**: Elimination technique for multi-variable equations.

### 3. High-Frequency Exam Patterns
1. **Tier-1 Foundation Questions**: Basic conceptual testing with direct numerical computation.
2. **Tier-2 Advanced Applications**: Multi-concept integration with comprehensive analytical steps.

### 4. Memory Aid & Quick Revision Checklist
✓ Verify boundary conditions and standard units before calculating.
✓ Apply the remainder theorem and elimination shortcuts to save CBT timer seconds.
          `}
        </div>

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 no-print">
          <div>
            <p className="text-xs font-bold text-slate-900 dark:text-white">Official Printable Study Capsule</p>
            <p className="text-[11px] text-slate-500">In-app formatted reader • Clean PDF export with authentic brand watermark</p>
          </div>
          <button
            type="button"
            onClick={handlePrint}
            className="py-2.5 px-5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold flex items-center gap-2 shadow-md shadow-brand-600/20 active:scale-95 transition-all cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            <span>Print / Save as PDF</span>
          </button>
        </div>
      </Card>

      {/* ── CONVERT READING TO ACTIVE RECALL PRACTICE (HIDDEN IN PRINT) ── */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-brand-600 to-brand-600 text-white flex flex-col sm:flex-row items-center justify-between gap-4 shadow-lg no-print">
        <div className="space-y-1 text-center sm:text-left">
          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/20">
            Active Recall Drill
          </span>
          <h3 className="text-base font-bold">Test Your Knowledge on this Chapter</h3>
          <p className="text-xs text-brand-100">Attempt a 10-question high-yield sectional quiz now.</p>
        </div>

        <button
          onClick={() => navigate('/user/tests')}
          className="py-2.5 px-6 rounded-xl bg-white hover:bg-slate-100 text-slate-950 font-bold text-xs transition-all shadow-md active:scale-98 shrink-0 flex items-center gap-1.5"
        >
          <Zap className="h-4 w-4 text-brand-600 fill-brand-600" />
          <span>Start Topic Practice</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

    </div>
  );
};

