import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Target,
  Search,
  CheckCircle2,
  X,
  ChevronRight,
  ChevronLeft,
  Layers,
  GraduationCap,
  Shield,
  Building2,
  Landmark,
  BookOpen,
  FolderOpen,
  Loader2
} from 'lucide-react';
import { useStore } from '../../store/useStore';
import { studentApi } from '../../lib/api';
import { triggerHaptic, cn } from '../../lib/utils';

interface GoalSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
}

export interface GoalPreset {
  id: string;
  slug?: string;
  name: string;
  category: string;
  categoryTag: string;
  state: string;
  popular?: boolean;
  totalMocks: string;
  daysLeft?: number;
  targetCutoff: number;
}

// Intentionally empty: all goals/categories come 100% live from SuperAdmin in MongoDB.
export const GOAL_PRESETS: GoalPreset[] = [];

const getCategoryIcon = (type?: string, name: string = '') => {
  const s = `${type || ''} ${name}`.toLowerCase();
  if (s.includes('school') || s.includes('board') || s.includes('class') || s.includes('matric') || s.includes('inter')) {
    return <BookOpen className="w-5 h-5" />;
  }
  if (s.includes('police') || s.includes('defence') || s.includes('army') || s.includes('nda')) {
    return <Shield className="w-5 h-5" />;
  }
  if (s.includes('bank') || s.includes('ibps') || s.includes('sbi') || s.includes('insurance')) {
    return <Landmark className="w-5 h-5" />;
  }
  if (s.includes('college') || s.includes('jee') || s.includes('neet') || s.includes('cuet') || s.includes('degree') || s.includes('tech')) {
    return <GraduationCap className="w-5 h-5" />;
  }
  if (s.includes('ssc') || s.includes('railway') || s.includes('central') || s.includes('psc')) {
    return <Building2 className="w-5 h-5" />;
  }
  return <Layers className="w-5 h-5" />;
};

interface FlatGoalEntry {
  key: string;
  id: string;
  slug?: string;
  name: string;
  subtitle: string;
  categoryId?: string;
  categoryName: string;
  groupId?: string;
  groupName?: string;
  conductingBody?: string;
  state: string;
  kind: 'category' | 'exam';
}

export const GoalSelectorModal: React.FC<GoalSelectorModalProps> = ({
  isOpen,
  onClose,
  title = 'Choose your goal',
  subtitle = 'Pick your class, board, or exam. Everything on Examlyn adapts to your selection.',
}) => {
  const { targetGoal, setTargetGoal, setUser, isAuthenticated } = useStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedParentNode, setSelectedParentNode] = useState<any | null>(null);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  // Reset drill-down when reopened
  useEffect(() => {
    if (isOpen) {
      setSearchQuery('');
      setSelectedParentNode(null);
    }
  }, [isOpen]);

  // Live SuperAdmin-controlled active category tree
  const { data: catTree = [], isLoading: catLoading } = useQuery({
    queryKey: ['student-category-tree-active'],
    queryFn: () => studentApi.getCategoryTree(),
    enabled: isOpen,
    staleTime: 1000 * 30,
  });

  // Live active hierarchy (categories -> groups -> exams)
  const { data: hierarchyTree = [], isLoading: hierLoading } = useQuery({
    queryKey: ['student-hierarchy-tree-active'],
    queryFn: () => studentApi.getHierarchyTree(),
    enabled: isOpen,
    staleTime: 1000 * 30,
  });

  // Direct exams indexed by categoryId
  const examsByCategoryId = useMemo(() => {
    const map = new Map<string, any[]>();
    (hierarchyTree || []).forEach((node: any) => {
      const cId = String(node._id || node.id);
      const list: any[] = [];
      if (Array.isArray(node.exams)) list.push(...node.exams);
      if (Array.isArray(node.groups)) {
        node.groups.forEach((g: any) => {
          if (Array.isArray(g.exams)) list.push(...g.exams);
        });
      }
      const dedup = list.filter(
        (ex, idx, arr) => arr.findIndex((x) => String(x._id || x.id) === String(ex._id || ex.id)) === idx
      );
      map.set(cId, dedup);
    });
    return map;
  }, [hierarchyTree]);

  // Flat searchable list of all active categories, subcategories, and exams
  const searchableGoals = useMemo<FlatGoalEntry[]>(() => {
    const entries: FlatGoalEntry[] = [];
    const seen = new Set<string>();

    const walk = (nodes: any[], parentName = '') => {
      (nodes || []).forEach((node) => {
        const nodeId = String(node._id);
        const label = parentName ? `${parentName} • ${node.name}` : 'Category';
        if (!seen.has(`cat:${nodeId}`)) {
          seen.add(`cat:${nodeId}`);
          entries.push({
            key: `cat:${nodeId}`,
            id: node.slug || nodeId,
            slug: node.slug,
            name: node.name,
            subtitle: label,
            categoryId: nodeId,
            categoryName: node.name,
            state: 'All India',
            kind: 'category',
          });
        }
        const attachedExams = examsByCategoryId.get(nodeId) || [];
        attachedExams.forEach((ex: any) => {
          const exId = String(ex._id || ex.id);
          if (!seen.has(`ex:${exId}`)) {
            seen.add(`ex:${exId}`);
            entries.push({
              key: `ex:${exId}`,
              id: ex.slug || exId,
              slug: ex.slug,
              name: ex.name,
              subtitle: node.name,
              categoryId: nodeId,
              categoryName: node.name,
              conductingBody: ex.conductingBody,
              state: 'All India',
              kind: 'exam',
            });
          }
        });
        if (Array.isArray(node.children) && node.children.length > 0) {
          walk(node.children, node.name);
        }
      });
    };

    walk(catTree);
    return entries;
  }, [catTree, examsByCategoryId]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return searchableGoals.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        g.subtitle.toLowerCase().includes(q) ||
        g.categoryName.toLowerCase().includes(q)
    );
  }, [searchQuery, searchableGoals]);

  if (!isOpen) return null;

  const isLoading = catLoading || hierLoading;

  const commitGoal = (payload: {
    examId: string;
    examName: string;
    state?: string;
    categoryId?: string;
    categoryName?: string;
    groupId?: string;
    groupName?: string;
    conductingBody?: string;
  }) => {
    triggerHaptic('medium');
    setTargetGoal(payload.examId, payload.examName, payload.state || 'All India', {
      categoryId: payload.categoryId,
      categoryName: payload.categoryName,
      groupId: payload.groupId,
      groupName: payload.groupName,
      conductingBody: payload.conductingBody,
    });
    if (isAuthenticated) {
      setUser({
        targetExams: payload.examId === 'all' ? [] : [payload.examName],
        selectedState: payload.state || 'All India',
      });
      studentApi
        .saveUserActiveContext({
          examId: payload.examId,
          examSlug: payload.examId,
          examName: payload.examName,
          categoryId: payload.categoryId,
          categoryName: payload.categoryName,
        })
        .catch(() => {});
    }
    onClose();
  };

  const handleSelectRootOrChild = (node: any) => {
    const children = Array.isArray(node.children) ? node.children : [];
    const directExams = examsByCategoryId.get(String(node._id)) || [];
    if (children.length > 0 || directExams.length > 0) {
      triggerHaptic('light');
      setSelectedParentNode(node);
    } else {
      commitGoal({
        examId: node.slug || String(node._id),
        examName: node.name,
        categoryId: String(node._id),
        categoryName: node.name,
      });
    }
  };

  const activeChildren = selectedParentNode ? selectedParentNode.children || [] : [];
  const activeExams = selectedParentNode ? examsByCategoryId.get(String(selectedParentNode._id)) || [] : [];

  return createPortal(
    <div
      onClick={onClose}
      className="fixed inset-0 z-[99999] flex items-end sm:items-center justify-center sm:p-4 bg-slate-950/60 backdrop-blur-sm animate-fade-in"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-xl bg-[#FAF9F6] dark:bg-[#0C1516] rounded-t-[28px] sm:rounded-[28px] border border-slate-200/80 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
      >
        {/* Mobile grabber */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0">
          <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>

        {/* Clean iOS Header */}
        <div className="px-5 pt-3 pb-3.5 flex items-center justify-between gap-3 border-b border-slate-200/70 dark:border-slate-800/80 bg-white/80 dark:bg-[#0F1B1C]/80 backdrop-blur-md">
          <div className="flex items-center gap-2.5 min-w-0">
            {selectedParentNode && !searchQuery.trim() && (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setSelectedParentNode(null);
                }}
                aria-label="Back to categories"
                className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 shrink-0 cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}
            <div className="min-w-0">
              <h2 className="text-[17px] font-bold tracking-tight text-slate-900 dark:text-white truncate">
                {selectedParentNode && !searchQuery.trim() ? selectedParentNode.name : title}
              </h2>
              <p className="text-[12px] text-slate-500 dark:text-slate-400 truncate">
                {selectedParentNode && !searchQuery.trim()
                  ? 'Select a board, class, or exam'
                  : subtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close goal selector"
            className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* iOS Search Input */}
        <div className="px-5 py-3 bg-white/60 dark:bg-[#0F1B1C]/60 border-b border-slate-200/60 dark:border-slate-800/70">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search class, board, or exam..."
              className="w-full h-10 pl-10 pr-4 rounded-xl bg-slate-100 dark:bg-slate-800/90 text-[13.5px] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-600/35"
            />
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-3">
          {isLoading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-400">
              <Loader2 className="w-6 h-6 animate-spin text-brand-700" />
              <span className="text-xs font-medium">Loading active categories...</span>
            </div>
          ) : searchQuery.trim() ? (
            searchResults.length === 0 ? (
              <div className="py-12 text-center space-y-1.5">
                <FolderOpen className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">No matching goal found</p>
                <p className="text-xs text-slate-500">Try another keyword or browse categories.</p>
              </div>
            ) : (
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
                {searchResults.map((entry) => {
                  const isActive = targetGoal.examId === entry.id || targetGoal.categoryId === entry.categoryId && entry.kind === 'category';
                  return (
                    <button
                      key={entry.key}
                      type="button"
                      onClick={() =>
                        commitGoal({
                          examId: entry.id,
                          examName: entry.name,
                          categoryId: entry.categoryId,
                          categoryName: entry.categoryName,
                          conductingBody: entry.conductingBody,
                        })
                      }
                      className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-semibold text-slate-900 dark:text-white truncate">{entry.name}</p>
                        <p className="text-[11.5px] text-slate-500 dark:text-slate-400 truncate">
                          {entry.kind === 'exam' ? `Exam • ${entry.subtitle}` : entry.subtitle}
                        </p>
                      </div>
                      {isActive ? (
                        <CheckCircle2 className="w-5 h-5 text-brand-700 dark:text-brand-400 shrink-0" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            )
          ) : selectedParentNode ? (
            <div className="space-y-4">
              {/* Select whole category shortcut */}
              <button
                type="button"
                onClick={() =>
                  commitGoal({
                    examId: selectedParentNode.slug || String(selectedParentNode._id),
                    examName: selectedParentNode.name,
                    categoryId: String(selectedParentNode._id),
                    categoryName: selectedParentNode.name,
                  })
                }
                className="w-full p-3.5 rounded-2xl bg-brand-700 text-white flex items-center justify-between gap-3 cursor-pointer active:scale-[0.99] transition-transform"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                    <Target className="w-4.5 h-4.5" />
                  </div>
                  <div className="text-left min-w-0">
                    <p className="text-[13.5px] font-semibold truncate">All {selectedParentNode.name}</p>
                    <p className="text-[11px] text-brand-100">Show batches, tests &amp; notes in this category</p>
                  </div>
                </div>
                <ChevronRight className="w-4.5 h-4.5 shrink-0" />
              </button>

              {activeChildren.length > 0 && (
                <div className="space-y-1.5">
                  <p className="px-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Boards, Classes &amp; Subcategories
                  </p>
                  <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
                    {activeChildren.map((child: any) => {
                      const subCount = (child.children?.length || 0) + (examsByCategoryId.get(String(child._id))?.length || 0);
                      const isActive = targetGoal.categoryId === String(child._id) || targetGoal.examId === child.slug;
                      return (
                        <button
                          key={child._id}
                          type="button"
                          onClick={() => handleSelectRootOrChild(child)}
                          className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="text-[14px] font-semibold text-slate-900 dark:text-white truncate">{child.name}</p>
                            {subCount > 0 && (
                              <p className="text-[11.5px] text-slate-500 dark:text-slate-400">{subCount} options</p>
                            )}
                          </div>
                          {isActive ? (
                            <CheckCircle2 className="w-5 h-5 text-brand-700 dark:text-brand-400 shrink-0" />
                          ) : (
                            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {activeExams.length > 0 && (
                <div className="space-y-1.5">
                  <p className="px-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Specific Exams
                  </p>
                  <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
                    {activeExams.map((ex: any) => {
                      const exSlug = ex.slug || String(ex._id || ex.id);
                      const isActive = targetGoal.examId === exSlug || targetGoal.examId === String(ex._id);
                      return (
                        <button
                          key={ex._id || ex.id}
                          type="button"
                          onClick={() =>
                            commitGoal({
                              examId: exSlug,
                              examName: ex.name,
                              categoryId: String(selectedParentNode._id),
                              categoryName: selectedParentNode.name,
                              conductingBody: ex.conductingBody,
                            })
                          }
                          className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="text-[13.5px] font-semibold text-slate-900 dark:text-white truncate">{ex.name}</p>
                            {ex.conductingBody && (
                              <p className="text-[11.5px] text-slate-500 dark:text-slate-400 truncate">{ex.conductingBody}</p>
                            )}
                          </div>
                          {isActive ? (
                            <CheckCircle2 className="w-5 h-5 text-brand-700 dark:text-brand-400 shrink-0" />
                          ) : (
                            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : catTree.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <FolderOpen className="w-9 h-9 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">No active categories yet</p>
              <p className="text-xs text-slate-500 max-w-xs mx-auto">
                Categories enabled from Super Admin will automatically appear here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              {catTree.map((cat: any) => {
                const subCount = (cat.children?.length || 0) + (examsByCategoryId.get(String(cat._id))?.length || 0);
                const isSelected = targetGoal.categoryId === String(cat._id) || targetGoal.examId === cat.slug;
                return (
                  <button
                    key={cat._id}
                    type="button"
                    onClick={() => handleSelectRootOrChild(cat)}
                    className={cn(
                      'p-3.5 rounded-2xl border text-left flex flex-col justify-between gap-3 transition-all cursor-pointer active:scale-[0.98]',
                      isSelected
                        ? 'bg-brand-50 dark:bg-brand-950/40 border-brand-600/70'
                        : 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:border-brand-400/70'
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div
                        className={cn(
                          'w-10 h-10 rounded-xl flex items-center justify-center shrink-0',
                          isSelected
                            ? 'bg-brand-700 text-white'
                            : 'bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-400'
                        )}
                      >
                        {getCategoryIcon(cat.type, cat.name)}
                      </div>
                      {isSelected ? (
                        <CheckCircle2 className="w-4.5 h-4.5 text-brand-700 dark:text-brand-400 shrink-0" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 mt-1" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[13.5px] font-semibold text-slate-900 dark:text-white leading-snug line-clamp-2">
                        {cat.name}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {subCount > 0 ? `${subCount} options` : 'Open category'}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer: Show All / Browse */}
        <div className="px-5 py-3.5 pb-safe border-t border-slate-200/70 dark:border-slate-800/80 bg-white/80 dark:bg-[#0F1B1C]/80 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() =>
              commitGoal({
                examId: 'all',
                examName: 'All Exams & Courses',
                state: 'All India',
              })
            }
            className="text-[12.5px] font-semibold text-brand-700 dark:text-brand-400 hover:underline cursor-pointer"
          >
            Browse All Active Exams
          </button>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[180px]">
            {targetGoal.examId !== 'all' ? targetGoal.examName : 'All Categories'}
          </span>
        </div>
      </div>
    </div>,
    document.body
  );
};
