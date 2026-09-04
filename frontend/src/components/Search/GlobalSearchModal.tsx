import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Search,
  X,
  FileText,
  Layers,
  BookOpen,
  ArrowRight,
  Sparkles,
  Radio
} from 'lucide-react';
import { studentApi } from '../../lib/api';
import { useStore } from '../../store/useStore';
import { triggerHaptic, formatNumber } from '../../lib/utils';

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const { user } = useStore();
  const hasActivePass = user?.subscription?.status === 'active' || (user as any)?.isPro === true;

  // Pre-fetch search indexes
  const { data: tests = [] } = useQuery({
    queryKey: ['student-tests-search'],
    queryFn: () => studentApi.getTests(),
    staleTime: 1000 * 60 * 5,
  });

  const { data: exams = [] } = useQuery({
    queryKey: ['student-exams-search'],
    queryFn: () => studentApi.getExams(),
    staleTime: 1000 * 60 * 10,
  });

  const { data: notes = [] } = useQuery({
    queryKey: ['student-notes-search'],
    queryFn: () => studentApi.getNotes(),
    staleTime: 1000 * 60 * 10,
  });

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const trimmed = query.trim().toLowerCase();

  const filteredTests = trimmed ? tests.filter((t: any) => 
    t.title?.toLowerCase().includes(trimmed) ||
    t.topic?.toLowerCase().includes(trimmed) ||
    t.examId?.name?.toLowerCase().includes(trimmed)
  ).slice(0, 6) : [];

  const filteredExams = trimmed ? exams.filter((e: any) => 
    e.name?.toLowerCase().includes(trimmed) ||
    e.shortName?.toLowerCase().includes(trimmed) ||
    e.conductingBody?.toLowerCase().includes(trimmed)
  ).slice(0, 4) : [];

  const filteredNotes = trimmed ? notes.filter((n: any) => 
    n.title?.toLowerCase().includes(trimmed) ||
    n.subjectId?.name?.toLowerCase().includes(trimmed) ||
    n.topic?.toLowerCase().includes(trimmed)
  ).slice(0, 4) : [];

  const hasResults = filteredTests.length > 0 || filteredExams.length > 0 || filteredNotes.length > 0;

  const handleSelectTest = (test: any) => {
    triggerHaptic('medium');
    onClose();
    if (!test.isFree && test.accessType !== 'free' && !hasActivePass) {
      navigate('/user/pass');
      return;
    }
    navigate(`/user/tests/${test._id || test.id}/instructions`);
  };

  const handleSelectExam = (exam: any) => {
    triggerHaptic('light');
    onClose();
    navigate(`/user/tests?exam=${encodeURIComponent(exam.name || exam._id)}`);
  };

  const handleSelectNote = (note?: any) => {
    triggerHaptic('light');
    onClose();
    if (note && (note._id || note.id)) {
      navigate(`/user/notes/${note._id || note.id}`);
    } else {
      navigate('/user/notes');
    }
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-start justify-center p-3 sm:p-6 pt-16 sm:pt-20 bg-slate-950/80 backdrop-blur-md animate-fade-in"
      onClick={onClose}
    >
      <div 
        className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] animate-scale-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ── SEARCH INPUT HEADER ── */}
        <div className="p-4 border-b border-slate-200/80 dark:border-slate-800/80 flex items-center gap-3 bg-slate-50/50 dark:bg-slate-900/50">
          <Search className="w-5 h-5 text-brand-500 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && query.trim()) {
                triggerHaptic('medium');
                onClose();
                navigate(`/user/tests?search=${encodeURIComponent(query.trim())}`);
              }
            }}
            placeholder="Search mock tests, exams, syllabus, notes, topics (Press Enter to view all)..."
            className="w-full bg-transparent text-sm sm:text-base font-semibold text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none"
          />
          {query && (
            <button 
              onClick={() => setQuery('')}
              className="p-1.5 rounded-xl bg-slate-200/80 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
              title="Clear input"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <span className="hidden sm:inline-block text-[10px] font-mono px-2 py-1 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-500 font-bold">
            ESC
          </span>
          <button
            onClick={() => { triggerHaptic('light'); onClose(); }}
            className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400 text-slate-600 dark:text-slate-300 font-bold text-xs flex items-center gap-1 transition-all cursor-pointer border border-slate-200/80 dark:border-slate-700/80 shrink-0"
            title="Close search (Esc)"
          >
            <X className="w-3.5 h-3.5" />
            <span>Cancel</span>
          </button>
        </div>

        {/* ── SEARCH RESULTS / SUGGESTIONS ── */}
        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {!trimmed ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                  ⚡ Popular Search Recommendations
                </span>
                <span className="text-[11px] text-brand-500 font-bold">Press / anytime to search</span>
              </div>

              <div className="flex flex-wrap gap-2">
                {[
                  'SSC CGL 2026', 'Railway NTPC', 'Percentage & Profit', 
                  'General Science', 'Indian Constitution', 'Reasoning Speed Drill',
                  'UP Police Constable', 'All India Live Arena'
                ].map((term) => (
                  <button
                    key={term}
                    onClick={() => {
                      triggerHaptic('light');
                      setQuery(term);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-brand-50 hover:text-brand-600 dark:hover:bg-brand-950/40 dark:hover:text-brand-400 border border-slate-200/60 dark:border-slate-700/60 transition-all flex items-center gap-1.5"
                  >
                    <Sparkles className="w-3 h-3 text-amber-500" />
                    {term}
                  </button>
                ))}
              </div>

              {/* Quick Jump Shortcuts */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2">
                <button
                  onClick={() => { onClose(); navigate('/user/tests'); }}
                  className="p-3 rounded-2xl bg-brand-50/50 dark:bg-brand-950/30 border border-brand-200/50 dark:border-brand-900/30 text-left hover:border-brand-400 transition-all"
                >
                  <div className="p-1.5 w-fit rounded-lg bg-brand-500 text-white mb-2">
                    <FileText className="w-4 h-4" />
                  </div>
                  <p className="text-xs font-black text-slate-900 dark:text-white">Mock Test Series</p>
                  <p className="text-[10px] text-slate-500">Official Exam Simulation</p>
                </button>

                <button
                  onClick={() => { onClose(); navigate('/user/live-tests'); }}
                  className="p-3 rounded-2xl bg-rose-50/50 dark:bg-rose-950/30 border border-rose-200/50 dark:border-rose-900/30 text-left hover:border-rose-400 transition-all"
                >
                  <div className="p-1.5 w-fit rounded-lg bg-rose-500 text-white mb-2">
                    <Radio className="w-4 h-4" />
                  </div>
                  <p className="text-xs font-black text-slate-900 dark:text-white">Live Exam Arena</p>
                  <p className="text-[10px] text-slate-500">Real-time AIR Ranking</p>
                </button>

                <button
                  onClick={() => { onClose(); navigate('/user/notes'); }}
                  className="p-3 rounded-2xl bg-purple-50/50 dark:bg-purple-950/30 border border-purple-200/50 dark:border-purple-900/30 text-left hover:border-purple-400 transition-all"
                >
                  <div className="p-1.5 w-fit rounded-lg bg-purple-500 text-white mb-2">
                    <BookOpen className="w-4 h-4" />
                  </div>
                  <p className="text-xs font-black text-slate-900 dark:text-white">Revision Capsules</p>
                  <p className="text-[10px] text-slate-500">Formulas & GK Notes</p>
                </button>
              </div>
            </div>
          ) : !hasResults ? (
            <div className="py-12 text-center space-y-2">
              <Search className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
              <p className="text-sm font-bold text-slate-700 dark:text-slate-300">No matching items found for "{query}"</p>
              <p className="text-xs text-slate-500">Try searching for SSC, Railway, Banking, or specific topics.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* 1. MOCK TESTS RESULTS */}
              {filteredTests.length > 0 && (
                <div className="space-y-2">
                  <span className="text-[10px] font-black uppercase tracking-wider text-indigo-500 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5" /> Mock Tests ({filteredTests.length})
                  </span>
                  <div className="space-y-1.5">
                    {filteredTests.map((test: any) => (
                      <div
                        key={test._id || test.id}
                        onClick={() => handleSelectTest(test)}
                        className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 hover:bg-brand-50 dark:hover:bg-brand-950/40 border border-slate-200/60 dark:border-slate-800 flex items-center justify-between cursor-pointer transition-all group"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="p-2 rounded-xl bg-brand-500/10 text-brand-600 dark:text-brand-400 group-hover:bg-brand-500 group-hover:text-white transition-colors shrink-0">
                            <FileText className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] font-extrabold uppercase text-brand-600 dark:text-brand-400">
                                {test.examId?.name || test.examName || 'Exam'}
                              </span>
                              {(test.type === 'pyq' || test.isPyq || test.title?.toLowerCase().includes('pyq') || test.title?.toLowerCase().includes('previous')) && (
                                <span className="px-1.5 py-0.2 rounded bg-purple-500/10 text-purple-600 dark:text-purple-400 text-[9px] font-black">
                                  📜 PYQ
                                </span>
                              )}
                              {(test.isLive || test.type === 'live') && (
                                <span className="px-1.5 py-0.2 rounded bg-rose-500/10 text-rose-600 dark:text-rose-400 text-[9px] font-black animate-pulse">
                                  🔴 LIVE
                                </span>
                              )}
                              {test.isFree || test.accessType === 'free' ? (
                                <span className="px-1.5 py-0.2 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[9px] font-black">
                                  🟢 FREE
                                </span>
                              ) : (
                                <span className="px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 text-[9px] font-black">
                                  🔒 PASS
                                </span>
                              )}
                            </div>
                            <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              {test.title}
                            </h4>
                            <p className="text-[10px] text-slate-500">
                              {test.duration ? `${test.duration}m` : '60m'} • {test.totalMarks || 200} Marks • {formatNumber(test.attemptsCount || 0)} Attempts
                            </p>
                          </div>
                        </div>

                        <span className="shrink-0 text-xs font-bold text-brand-600 dark:text-brand-400 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          Start <ArrowRight className="w-3 h-3" />
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 2. EXAM TARGETS */}
              {filteredExams.length > 0 && (
                <div className="space-y-2">
                  <span className="text-[10px] font-black uppercase tracking-wider text-emerald-500 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5" /> Exam Series ({filteredExams.length})
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {filteredExams.map((exam: any) => (
                      <div
                        key={exam._id || exam.id}
                        onClick={() => handleSelectExam(exam)}
                        className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 border border-slate-200/60 dark:border-slate-800 flex items-center justify-between cursor-pointer transition-all group"
                      >
                        <div>
                          <h4 className="text-xs font-black text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                            {exam.name}
                          </h4>
                          <p className="text-[10px] text-slate-500">
                            {exam.conductingBody || 'Government Exam'} • {exam.mocksCount || 0} Mocks
                          </p>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-600 transition-colors" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 3. REVISION NOTES */}
              {filteredNotes.length > 0 && (
                <div className="space-y-2">
                  <span className="text-[10px] font-black uppercase tracking-wider text-purple-500 flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5" /> Revision Notes & Capsules ({filteredNotes.length})
                  </span>
                  <div className="space-y-1.5">
                    {filteredNotes.map((note: any) => (
                      <div
                        key={note._id || note.id}
                        onClick={() => handleSelectNote(note)}
                        className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 hover:bg-purple-50 dark:hover:bg-purple-950/40 border border-slate-200/60 dark:border-slate-800 flex items-center justify-between cursor-pointer transition-all group"
                      >
                        <div>
                          <span className="text-[10px] font-bold text-purple-500">
                            {note.subjectId?.name || 'Subject Note'}
                          </span>
                          <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                            {note.title}
                          </h4>
                        </div>
                        <span className="text-xs font-bold text-purple-600 dark:text-purple-400 flex items-center gap-1">
                          Read <ArrowRight className="w-3 h-3" />
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer info */}
        <div className="p-3 px-4 bg-slate-50 dark:bg-slate-950 border-t border-slate-200/80 dark:border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
          <span>Search automatically indexes all live MongoDB exams and mocks</span>
          <span className="hidden sm:inline">Press ESC to close</span>
        </div>
      </div>
    </div>
  );
};
