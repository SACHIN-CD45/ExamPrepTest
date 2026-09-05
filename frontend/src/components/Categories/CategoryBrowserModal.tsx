import React, { useState, useMemo } from 'react';
import { 
  Building2, 
  Landmark, 
  Train, 
  Award, 
  ShieldCheck, 
  GraduationCap, 
  BookOpen, 
  X, 
  ChevronRight, 
  ArrowLeft, 
  CheckCircle2, 
  Sparkles,
  School,
  FileText,
  Target,
  Zap,
  Search,
  Layers,
  MapPin,
  Briefcase
} from 'lucide-react';
import { triggerHaptic } from '../../lib/utils';
import { useStore } from '../../store/useStore';
import { studentApi } from '../../lib/api';
import { useQuery } from '@tanstack/react-query';

export type MainCategoryType = string;

interface CategoryBrowserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectGoal?: (goal: string) => void;
}

export const CategoryBrowserModal: React.FC<CategoryBrowserModalProps> = ({
  isOpen,
  onClose,
  onSelectGoal
}) => {
  const { user, setUser, targetGoal, setTargetGoal, isAuthenticated } = useStore();

  const [selectedCategory, setSelectedCategory] = useState<any | null>(null);
  const [selectedGroup, setSelectedGroup] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // 1. Fetch live 3-tier hierarchy tree
  const { data: treeData = [], isLoading: isTreeLoading } = useQuery({
    queryKey: ['student-hierarchy-tree-browser'],
    queryFn: () => studentApi.getHierarchyTree(),
    staleTime: 5 * 60 * 1000,
    enabled: isOpen
  });

  // 2. Fetch live Categories list
  const { data: serverCategories = [] } = useQuery({
    queryKey: ['student-categories-browser'],
    queryFn: () => studentApi.getCategories(),
    staleTime: 5 * 60 * 1000,
    enabled: isOpen
  });

  // 3. Fetch all live exams from MongoDB Atlas
  const { data: serverExams = [], isLoading: isExamsLoading } = useQuery({
    queryKey: ['student-all-exams-category-browser'],
    queryFn: () => studentApi.getExams(),
    staleTime: 5 * 60 * 1000,
    enabled: isOpen
  });

  // Helper for dynamic visual styling based on category
  const getCategoryVisuals = (cat: any) => {
    const slug = (cat.slug || cat.name || '').toLowerCase();
    if (slug.includes('school') || slug.includes('board') || slug.includes('cbse') || slug.includes('matric')) {
      return {
        icon: <School className="h-6 w-6 text-purple-600 dark:text-purple-400" />,
        bg: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20',
        badge: 'Schools & Boards',
        accentText: 'text-purple-600 dark:text-purple-400'
      };
    }
    if (slug.includes('college') || slug.includes('degree') || slug.includes('university') || slug.includes('neet') || slug.includes('jee')) {
      return {
        icon: <GraduationCap className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />,
        bg: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
        badge: 'Higher Education',
        accentText: 'text-emerald-600 dark:text-emerald-400'
      };
    }
    if (slug.includes('bank') || slug.includes('insurance') || slug.includes('sbi') || slug.includes('ibps') || slug.includes('rbi')) {
      return {
        icon: <Landmark className="h-6 w-6 text-amber-600 dark:text-amber-400" />,
        bg: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
        badge: 'Banking & Finance',
        accentText: 'text-amber-600 dark:text-amber-400'
      };
    }
    if (slug.includes('police') || slug.includes('defence') || slug.includes('army') || slug.includes('navy') || slug.includes('airforce') || slug.includes('nda')) {
      return {
        icon: <ShieldCheck className="h-6 w-6 text-rose-600 dark:text-rose-400" />,
        bg: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
        badge: 'Police & Armed Forces',
        accentText: 'text-rose-600 dark:text-rose-400'
      };
    }
    if (slug.includes('railway') || slug.includes('rrb') || slug.includes('ntpc')) {
      return {
        icon: <Train className="h-6 w-6 text-cyan-600 dark:text-cyan-400" />,
        bg: 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20',
        badge: 'Railways & Transport',
        accentText: 'text-cyan-600 dark:text-cyan-400'
      };
    }
    if (slug.includes('state') || slug.includes('psc') || slug.includes('tet') || slug.includes('teaching')) {
      return {
        icon: <Award className="h-6 w-6 text-teal-600 dark:text-teal-400" />,
        bg: 'bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-500/20',
        badge: 'State PSC & TET',
        accentText: 'text-teal-600 dark:text-teal-400'
      };
    }
    // Default fallback
    return {
      icon: <Building2 className="h-6 w-6 text-blue-600 dark:text-blue-400" />,
      bg: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
      badge: 'Competitive Exams',
      accentText: 'text-blue-600 dark:text-blue-400'
    };
  };

  // Merge categories from serverCategories & treeData
  const dynamicCategories = useMemo(() => {
    const map = new Map();
    serverCategories.forEach((cat: any) => {
      if (cat.isActive !== false) {
        map.set(String(cat._id), { ...cat, groups: [] });
      }
    });

    // Enrich with groups and exams from treeData
    treeData.forEach((tCat: any) => {
      const id = String(tCat._id || tCat.id);
      if (map.has(id)) {
        const existing = map.get(id);
        existing.groups = tCat.groups || [];
      } else {
        map.set(id, {
          _id: id,
          name: tCat.name,
          slug: tCat.slug,
          description: tCat.description,
          groups: tCat.groups || []
        });
      }
    });

    return Array.from(map.values());
  }, [serverCategories, treeData]);

  // Filter exams by selected category & group & search
  const filteredExams = useMemo(() => {
    if (!selectedCategory && !searchQuery.trim()) return [];

    let exams = [...serverExams];

    // Category filter
    if (selectedCategory) {
      const catId = String(selectedCategory._id);
      exams = exams.filter((e: any) => {
        const directCatId = e.categoryId?._id || e.categoryId;
        const arrayCatMatch = Array.isArray(e.categoryIds) && e.categoryIds.some((c: any) => String(c._id || c) === catId);
        const nameMatch = e.category?.toLowerCase() === selectedCategory.name?.toLowerCase();
        return String(directCatId) === catId || arrayCatMatch || nameMatch;
      });
    }

    // Group / Subcategory filter
    if (selectedGroup !== 'all') {
      exams = exams.filter((e: any) => {
        const grpId = String(e.groupId?._id || e.groupId || '');
        return grpId === selectedGroup;
      });
    }

    // Search query filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      exams = exams.filter((e: any) => {
        return (
          e.name?.toLowerCase().includes(q) ||
          e.slug?.toLowerCase().includes(q) ||
          e.conductingBody?.toLowerCase().includes(q) ||
          e.description?.toLowerCase().includes(q)
        );
      });
    }

    return exams;
  }, [serverExams, selectedCategory, selectedGroup, searchQuery]);

  // Exam Selection Handler
  const handleSelectExam = (exam: any) => {
    triggerHaptic('heavy');
    const examId = String(exam._id || exam.slug);
    const examTitle = exam.name;
    const examState = exam.stateId?.name || (typeof exam.state === 'string' ? exam.state : 'All India');

    // 1. Immediately activate hyper-personalized target goal across all screens
    setTargetGoal(examId, examTitle, examState, {
      categoryId: exam.categoryIds?.[0]?._id || exam.category?._id || (typeof exam.categoryIds?.[0] === 'string' ? exam.categoryIds[0] : undefined),
      categoryName: exam.categoryIds?.[0]?.name || exam.category?.name || selectedCategory?.name,
      groupId: exam.groupId?._id || exam.group?._id,
      groupName: exam.groupId?.name,
      conductingBody: exam.conductingBody
    });

    // 2. Update local store user
    setUser({ targetExams: [examTitle], selectedState: examState });

    // 3. Persist to MongoDB backend if user is authenticated
    if (isAuthenticated) {
      studentApi.updateProfile({
        targetExams: [examTitle],
        selectedState: examState
      }).catch(err => console.warn('Failed to sync target goal to server:', err));

      studentApi.saveUserActiveContext({
        examId: exam._id || examId,
        examSlug: exam.slug,
        examName: examTitle,
        categoryId: exam.categoryIds?.[0]?._id || exam.category?._id,
        groupId: exam.groupId?._id
      }).catch(err => console.warn('Goal sync skipped:', err));
    }

    if (onSelectGoal) {
      onSelectGoal(examTitle);
    }
    onClose();
  };

  const handleBack = () => {
    triggerHaptic('light');
    setSelectedCategory(null);
    setSelectedGroup('all');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/70 backdrop-blur-md animate-fade-in select-none">
      <div className="relative w-full max-w-2xl max-h-[90vh] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        
        {/* ── TOP HEADER BAR ── */}
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/80 dark:bg-slate-950/50">
          <div className="flex items-center gap-2.5">
            {selectedCategory && (
              <button
                type="button"
                onClick={handleBack}
                className="p-1.5 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors"
                aria-label="Back"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
            )}
            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-1.5">
                <Target className="h-4 w-4 text-brand-500" />
                <span>
                  {!selectedCategory 
                    ? 'Explore Academic & Exam Categories' 
                    : selectedCategory.name}
                </span>
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {!selectedCategory 
                  ? 'Select any category to view published tests, notes & syllabus' 
                  : `Choose your specific target exam under ${selectedCategory.name}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* ── SEARCH BAR ── */}
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder={selectedCategory ? `Search in ${selectedCategory.name}...` : "Search all exams (e.g. SSC, UP Police, NEET, Class 10)..."}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-hidden focus:border-brand-500 transition-colors"
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* ── BODY CONTENT ── */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">

          {/* ════ LEVEL 0: DYNAMIC ROOT CATEGORIES GRID ════ */}
          {!selectedCategory && !searchQuery && (
            <div className="space-y-4">
              {isTreeLoading ? (
                <div className="py-12 text-center text-xs text-slate-400 animate-pulse">
                  Loading categories from database...
                </div>
              ) : dynamicCategories.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-400">
                  No active categories published yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {dynamicCategories.map((cat: any) => {
                    const visuals = getCategoryVisuals(cat);
                    const catExamsCount = serverExams.filter((e: any) => {
                      const cid = String(e.categoryId?._id || e.categoryId);
                      const arrayMatch = Array.isArray(e.categoryIds) && e.categoryIds.some((c: any) => String(c._id || c) === String(cat._id));
                      return cid === String(cat._id) || arrayMatch || e.category?.toLowerCase() === cat.name?.toLowerCase();
                    }).length;

                    return (
                      <button
                        key={cat._id}
                        type="button"
                        onClick={() => {
                          triggerHaptic('medium');
                          setSelectedCategory(cat);
                          setSelectedGroup('all');
                        }}
                        className="p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900/60 hover:border-brand-500/60 hover:shadow-md transition-all text-left flex items-start gap-3.5 group cursor-pointer"
                      >
                        <div className={`p-3 rounded-2xl border ${visuals.bg} shrink-0 group-hover:scale-105 transition-transform`}>
                          {visuals.icon}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-1">
                            <h3 className={`text-sm font-black text-slate-900 dark:text-white group-hover:${visuals.accentText} transition-colors line-clamp-1`}>
                              {cat.name}
                            </h3>
                            <ChevronRight className="h-4 w-4 text-slate-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                            {cat.description || `${catExamsCount} Live Examinations Available`}
                          </p>
                          <div className="flex items-center gap-2 mt-2">
                            <span className="text-[9px] font-extrabold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                              {visuals.badge}
                            </span>
                            <span className="text-[10px] font-bold text-slate-400">
                              {catExamsCount} {catExamsCount === 1 ? 'Exam' : 'Exams'}
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ════ LEVEL 1: EXAM LIST (Category selected OR Search active) ════ */}
          {(selectedCategory || searchQuery) && (
            <div className="space-y-3">
              
              {/* Optional Subcategory / Groups Filter Chips */}
              {selectedCategory?.groups && selectedCategory.groups.length > 0 && !searchQuery && (
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                  <button
                    type="button"
                    onClick={() => setSelectedGroup('all')}
                    className={`px-3 py-1 rounded-full text-xs font-bold shrink-0 transition-colors ${
                      selectedGroup === 'all'
                        ? 'bg-brand-500 text-white shadow-xs'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    All Streams ({filteredExams.length})
                  </button>
                  {selectedCategory.groups.map((grp: any) => (
                    <button
                      key={grp._id || grp.id}
                      type="button"
                      onClick={() => setSelectedGroup(String(grp._id || grp.id))}
                      className={`px-3 py-1 rounded-full text-xs font-bold shrink-0 transition-colors ${
                        selectedGroup === String(grp._id || grp.id)
                          ? 'bg-brand-500 text-white shadow-xs'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {grp.name}
                    </button>
                  ))}
                </div>
              )}

              {/* Exams Count Header */}
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-bold px-1">
                <span>
                  {filteredExams.length} {filteredExams.length === 1 ? 'Examination' : 'Examinations'} Found
                </span>
                {searchQuery && (
                  <span>Filtering by: "{searchQuery}"</span>
                )}
              </div>

              {/* Exams Cards */}
              {isExamsLoading ? (
                <div className="py-12 text-center text-xs text-slate-400 animate-pulse">
                  Loading target examinations...
                </div>
              ) : filteredExams.length === 0 ? (
                <div className="py-12 text-center space-y-2">
                  <p className="text-xs text-slate-400">No matching exams found.</p>
                  <p className="text-[11px] text-slate-500">
                    Try searching with another keyword or explore other categories.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredExams.map((exam: any) => {
                    const isCurrent = targetGoal?.examId === String(exam._id) || targetGoal?.examName === exam.name;
                    return (
                      <button
                        key={exam._id || exam.slug}
                        type="button"
                        onClick={() => handleSelectExam(exam)}
                        className={`w-full p-3.5 sm:p-4 rounded-2xl border text-left transition-all flex items-center justify-between group cursor-pointer shadow-xs ${
                          isCurrent 
                            ? 'border-brand-500 bg-brand-500/5 dark:bg-brand-500/10 ring-1 ring-brand-500' 
                            : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-brand-500 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <div className="space-y-1 min-w-0 pr-3">
                          <div className="flex items-center gap-2">
                            <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400 truncate">
                              {exam.name}
                            </h4>
                            {isCurrent && (
                              <span className="shrink-0 inline-flex items-center gap-1 text-[9px] font-black uppercase px-2 py-0.5 rounded-md bg-brand-500 text-white">
                                <CheckCircle2 className="h-2.5 w-2.5" />
                                Active
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                            {exam.description || (exam.conductingBody ? `Conducted by ${exam.conductingBody}` : 'Official Pattern & Syllabus Mocks')}
                          </p>
                          <div className="flex items-center gap-3 pt-0.5 text-[10px] text-slate-400 font-medium">
                            {exam.stateId?.name && (
                              <span className="flex items-center gap-1">
                                <MapPin className="h-3 w-3 text-slate-400" />
                                {exam.stateId.name}
                              </span>
                            )}
                            {exam.conductingBody && (
                              <span className="flex items-center gap-1">
                                <Briefcase className="h-3 w-3 text-slate-400" />
                                {exam.conductingBody}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1 text-xs font-bold text-brand-600 dark:text-brand-400 shrink-0">
                          <span>{isCurrent ? 'Selected' : 'Select'}</span>
                          <ChevronRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

            </div>
          )}

        </div>

        {/* ── FOOTER BAR ── */}
        <div className="p-3.5 sm:p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/50 flex items-center justify-between text-xs text-slate-500">
          <span>Active Goal: <strong className="text-slate-800 dark:text-slate-200">{targetGoal?.examId !== 'all' ? targetGoal?.examName : 'All Govt & Academic Exams'}</strong></span>
          <button
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 font-bold text-slate-700 dark:text-slate-200 transition-colors"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
};
