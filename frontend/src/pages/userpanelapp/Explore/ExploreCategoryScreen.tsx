import React, { useState, useMemo } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ChevronRight,
  ArrowLeft,
  School,
  GraduationCap,
  Building2,
  Landmark,
  ShieldCheck,
  Award,
  Folder,
  Home,
  FileText,
  Clock,
  Trophy,
  Zap,
  BookOpen,
  Search,
  Layers,
  Sparkles,
  ArrowRight,
  PlayCircle,
  Users,
  Target,
  HelpCircle,
  Compass,
  Filter,
  CheckCircle2,
  Cpu,
  Layers as LayersIcon
} from 'lucide-react';
import { studentApi } from '../../../lib/api';
import { triggerHaptic, cn } from '../../../lib/utils';
import { useStore } from '../../../store/useStore';
import { getEntityTheme } from '../../../lib/themeEngine';
import { getExamEligibility } from '../../../lib/goalEngine';
import { SeoHead } from '../../../components/seo/SeoHead';

// Type → color mapping
const typeThemes: Record<string, { bg: string; border: string; text: string; gradient: string; hoverBorder: string; darkBg: string }> = {
  schooling: { bg: 'bg-brand-600/10', border: 'border-brand-600/20', text: 'text-brand-700 dark:text-brand-400', gradient: 'from-brand-700 to-brand-800', hoverBorder: 'hover:border-brand-600', darkBg: 'from-slate-900 via-slate-900 to-slate-950' },
  college: { bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', text: 'text-emerald-600 dark:text-emerald-400', gradient: 'from-emerald-500 to-teal-600', hoverBorder: 'hover:border-emerald-500', darkBg: 'from-emerald-950 via-slate-900 to-slate-950' },
  central: { bg: 'bg-blue-500/10', border: 'border-blue-500/20', text: 'text-blue-600 dark:text-blue-400', gradient: 'from-blue-500 to-brand-600', hoverBorder: 'hover:border-blue-500', darkBg: 'from-blue-950 via-slate-900 to-slate-950' },
  banking: { bg: 'bg-amber-500/10', border: 'border-amber-500/20', text: 'text-amber-600 dark:text-amber-400', gradient: 'from-amber-500 to-orange-600', hoverBorder: 'hover:border-amber-500', darkBg: 'from-amber-950 via-slate-900 to-slate-950' },
  police: { bg: 'bg-rose-500/10', border: 'border-rose-500/20', text: 'text-rose-600 dark:text-rose-400', gradient: 'from-brand-700 to-brand-800', hoverBorder: 'hover:border-rose-500', darkBg: 'from-rose-950 via-slate-900 to-slate-950' },
  state: { bg: 'bg-brand-500/10', border: 'border-teal-500/20', text: 'text-teal-600 dark:text-brand-400', gradient: 'from-teal-500 to-cyan-600', hoverBorder: 'hover:border-teal-500', darkBg: 'from-teal-950 via-slate-900 to-slate-950' },
  teaching: { bg: 'bg-brand-500/10', border: 'border-brand-500/20', text: 'text-brand-700 dark:text-brand-400', gradient: 'from-brand-500 to-blue-600', hoverBorder: 'hover:border-brand-500', darkBg: 'from-brand-950 via-slate-900 to-slate-950' },
  custom: { bg: 'bg-slate-500/10', border: 'border-slate-500/20', text: 'text-slate-600 dark:text-slate-400', gradient: 'from-slate-500 to-gray-600', hoverBorder: 'hover:border-slate-500', darkBg: 'from-slate-950 via-slate-900 to-slate-950' },
};

const iconMap: Record<string, React.ReactNode> = {
  School: <School className="h-5 w-5" />,
  GraduationCap: <GraduationCap className="h-5 w-5" />,
  Building2: <Building2 className="h-5 w-5" />,
  Landmark: <Landmark className="h-5 w-5" />,
  ShieldCheck: <ShieldCheck className="h-5 w-5" />,
  Award: <Award className="h-5 w-5" />,
  BookOpen: <BookOpen className="h-5 w-5" />,
  Folder: <Folder className="h-5 w-5" />,
};

const POPULAR_BOARDS = ['All Boards', 'CBSE', 'Bihar Board', 'UP Board', 'Rajasthan Board', 'ICSE'];
const POPULAR_STATES = ['All States', 'Bihar', 'Uttar Pradesh', 'Rajasthan', 'Madhya Pradesh', 'Delhi'];

export const ExploreCategoryScreen: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { requireAuth } = useStore();

  const [selectedBoardFilter, setSelectedBoardFilter] = useState('All Boards');
  const [selectedStateFilter, setSelectedStateFilter] = useState('All States');
  const [subSearchQuery, setSubSearchQuery] = useState('');

  // Fetch category data by slug
  const { data, isLoading, error } = useQuery({
    queryKey: ['explore-category', slug],
    queryFn: () => studentApi.getCategoryBySlug(slug || ''),
    enabled: !!slug,
    staleTime: 1000 * 60 * 2,
  });

  const category = data?.category;
  const children = data?.children || [];
  const breadcrumbs = data?.breadcrumbs || [];
  const stats = data?.stats || { examCount: 0, testCount: 0 };

  // Fetch tests & exams for this category (whether leaf or parent)
  const { data: categoryExams = [], isLoading: examsLoading } = useQuery({
    queryKey: ['explore-category-exams', slug],
    queryFn: () => studentApi.getExams({ categorySlug: slug }),
    enabled: !!slug,
    staleTime: 1000 * 60 * 5,
  });

  const { data: categoryTests = [], isLoading: testsLoading } = useQuery({
    queryKey: ['explore-category-tests', slug],
    queryFn: () => studentApi.getTests({ categorySlug: slug }),
    enabled: !!slug,
    staleTime: 1000 * 60 * 2,
  });

  const theme = typeThemes[category?.type] || typeThemes.custom;
  const isSchoolDomain = category?.type === 'schooling' || category?.slug === 'school' || (category?.slug || '').startsWith('class-');
  const isStateDomain = category?.type === 'state' || category?.type === 'police' || (category?.slug || '').includes('police');

  // Filter children based on Board/State and Search Query
  const filteredChildren = useMemo(() => {
    return children.filter((child: any) => {
      // Board filter for schooling
      if (selectedBoardFilter !== 'All Boards') {
        const boardMatch = (child.board || '').toLowerCase().includes(selectedBoardFilter.toLowerCase()) ||
                           child.name.toLowerCase().includes(selectedBoardFilter.toLowerCase());
        if (!boardMatch) return false;
      }

      // State filter for state/police
      if (selectedStateFilter !== 'All States') {
        const stateMatch = child.name.toLowerCase().includes(selectedStateFilter.toLowerCase()) ||
                           (child.description || '').toLowerCase().includes(selectedStateFilter.toLowerCase());
        if (!stateMatch) return false;
      }

      // Search filter
      if (subSearchQuery.trim()) {
        const q = subSearchQuery.toLowerCase();
        const textMatch = child.name.toLowerCase().includes(q) ||
                          (child.description || '').toLowerCase().includes(q) ||
                          (child.board || '').toLowerCase().includes(q);
        if (!textMatch) return false;
      }

      return true;
    });
  }, [children, selectedBoardFilter, selectedStateFilter, subSearchQuery]);

  if (isLoading) {
    return (
      <div className="space-y-6 animate-fade-in max-w-6xl mx-auto pb-16">
        <div className="h-48 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-32 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !category) {
    return (
      <div className="py-20 text-center space-y-4 max-w-md mx-auto">
        <Layers className="h-12 w-12 text-slate-400 mx-auto" />
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Category Not Found</h2>
        <p className="text-xs text-slate-500">
          The requested category does not exist or has been modified.
        </p>
        <Link
          to="/user/explore"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-bold hover:bg-brand-700 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Explore
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-6xl mx-auto pb-16">
      <SeoHead
        title={`${category.name} — Free Mock Tests, Important Questions & Syllabus | Examlyn`}
        description={category.description || `Attempt free mock tests, previous year papers, syllabus blueprints, and most important questions for ${category.name} in Hindi and English on Examlyn.`}
        keywords={`${category.name}, ${category.name} free mock test, ${category.name} important questions 2027, ${category.name} syllabus, ${category.name} previous year paper, Examlyn`}
        canonicalUrl={`https://www.examlyn.in/user/explore/${category.slug || slug}`}
        breadcrumbs={[
          { name: 'Home', url: '/' },
          { name: 'Explore Exams & Boards', url: '/user/explore' },
          { name: category.name, url: `/user/explore/${category.slug || slug}` }
        ]}
      />

      {/* ── BREADCRUMB TRAIL ── */}
      <nav className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 overflow-x-auto pb-1 no-scrollbar">
        <Link
          to="/user/explore"
          className="flex items-center gap-1 hover:text-brand-600 dark:hover:text-brand-400 transition-colors shrink-0 font-bold"
        >
          <Home className="h-3.5 w-3.5" />
          <span>Explore</span>
        </Link>

        {breadcrumbs.map((crumb: any, idx: number) => (
          <React.Fragment key={crumb.slug}>
            <ChevronRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            {idx === breadcrumbs.length - 1 ? (
              <span className="font-extrabold text-slate-900 dark:text-white truncate max-w-[200px]">
                {crumb.name}
              </span>
            ) : (
              <Link
                to={`/user/explore/${crumb.slug}`}
                className="hover:text-brand-600 dark:hover:text-brand-400 transition-colors truncate max-w-[150px] font-bold"
              >
                {crumb.name}
              </Link>
            )}
          </React.Fragment>
        ))}
      </nav>

      {/* ── CATEGORY HERO HEADER ── */}
      <div className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${theme.darkBg} text-white p-6 sm:p-8 border border-white/10 shadow-xl`}>
        <div className={`absolute -top-16 -right-16 w-56 h-56 bg-gradient-to-br ${theme.gradient} opacity-15 rounded-full blur-3xl pointer-events-none`} />
        <div className={`absolute -bottom-16 -left-16 w-56 h-56 bg-gradient-to-br ${theme.gradient} opacity-10 rounded-full blur-3xl pointer-events-none`} />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <button
                onClick={() => navigate(-1)}
                className="p-1.5 rounded-xl hover:bg-white/10 text-white/70 hover:text-white transition-colors cursor-pointer"
                title="Go Back"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <div className="p-2 rounded-xl bg-white/10 border border-white/10">
                {iconMap[category.icon] || iconMap.Folder}
              </div>
              <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/10 border border-white/10 text-white/90">
                {category.type?.replace('_', ' ')}
              </span>
            </div>

            <h1 className="text-xl sm:text-3xl font-bold text-white leading-tight tracking-tight">
              {category.name}
            </h1>
            <p className="text-xs sm:text-sm text-white/70 leading-relaxed max-w-2xl">
              {category.description || `Official study material, chapter-wise MCQs, syllabus & mock tests for ${category.name}. Managed dynamically via SuperAdmin.`}
            </p>

            {/* Additional metadata tags */}
            {(category.board || category.classStandard || category.stream) && (
              <div className="flex flex-wrap gap-2 pt-1">
                {category.classStandard && (
                  <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-brand-600/20 text-slate-300 border border-brand-600/30">
                    📚 {category.classStandard}th Standard
                  </span>
                )}
                {category.board && (
                  <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30">
                    🏫 {category.board}
                  </span>
                )}
                {category.stream && (
                  <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    🔬 {category.stream}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Stats Badges */}
          <div className="flex items-center gap-2.5 shrink-0">
            {children.length > 0 && (
              <div className="p-3 rounded-2xl bg-white/10 border border-white/10 text-center min-w-[75px]">
                <p className="text-base sm:text-lg font-bold text-white">{children.length}</p>
                <p className="text-[9px] text-white/70 font-bold uppercase">Sub-Domains</p>
              </div>
            )}
            <div className="p-3 rounded-2xl bg-white/10 border border-white/10 text-center min-w-[75px]">
              <p className="text-base sm:text-lg font-bold text-white">{categoryExams.length || stats.examCount || 0}</p>
              <p className="text-[9px] text-white/70 font-bold uppercase">Exam Series</p>
            </div>
            <div className="p-3 rounded-2xl bg-white/10 border border-white/10 text-center min-w-[75px]">
              <p className="text-base sm:text-lg font-bold text-white">{categoryTests.length || stats.testCount || 0}</p>
              <p className="text-[9px] text-white/70 font-bold uppercase">Mock Papers</p>
            </div>
          </div>
        </div>

        {/* Dynamic Board or State Filter Bar */}
        {(isSchoolDomain || isStateDomain) && (
          <div className="mt-5 pt-4 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs font-bold">
              <span className="text-[11px] text-white/60 flex items-center gap-1 shrink-0 mr-1">
                <Filter className="h-3 w-3" /> Filter:
              </span>
              {isSchoolDomain ? (
                POPULAR_BOARDS.map((boardName) => (
                  <button
                    key={boardName}
                    onClick={() => { triggerHaptic('light'); setSelectedBoardFilter(boardName); }}
                    className={cn(
"px-3 py-1 rounded-xl transition-all cursor-pointer whitespace-nowrap text-[11px]",
                      selectedBoardFilter === boardName
                        ? "bg-white text-slate-900 font-extrabold shadow-sm"
                        : "bg-white/10 text-white/80 hover:bg-white/20"
                    )}
                  >
                    {boardName}
                  </button>
                ))
              ) : (
                POPULAR_STATES.map((stateName) => (
                  <button
                    key={stateName}
                    onClick={() => { triggerHaptic('light'); setSelectedStateFilter(stateName); }}
                    className={cn(
"px-3 py-1 rounded-xl transition-all cursor-pointer whitespace-nowrap text-[11px]",
                      selectedStateFilter === stateName
                        ? "bg-white text-slate-900 font-extrabold shadow-sm"
                        : "bg-white/10 text-white/80 hover:bg-white/20"
                    )}
                  >
                    {stateName}
                  </button>
                ))
              )}
            </div>

            {/* Quick Search in category */}
            <div className="relative min-w-[200px] sm:max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-white/50" />
              <input
                type="text"
                placeholder="Search in this domain..."
                value={subSearchQuery}
                onChange={(e) => setSubSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-white/10 border border-white/15 rounded-xl text-xs text-white placeholder:text-white/40 focus:outline-none focus:ring-1 focus:ring-white/40"
              />
            </div>
          </div>
        )}
      </div>

      {/* ── CHILDREN GRID (Sub-categories / Boards / Streams) ── */}
      {children.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Target className="h-3.5 w-3.5 text-brand-500" />
              {isSchoolDomain ? 'Select Board / Standard' : 'Select Target Stream & Exam'}
            </h2>
            <span className="text-[11px] font-bold text-slate-400">
              Showing {filteredChildren.length} of {children.length} options
            </span>
          </div>

          {filteredChildren.length === 0 ? (
            <div className="p-8 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
              <p className="text-xs text-slate-500">No sub-categories matched your filter criteria.</p>
              <button
                onClick={() => { setSelectedBoardFilter('All Boards'); setSelectedStateFilter('All States'); setSubSearchQuery(''); }}
                className="mt-2 text-xs font-bold text-brand-600 dark:text-brand-400 hover:underline"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filteredChildren.map((child: any) => {
                const childIcon = iconMap[child.icon] || iconMap.Folder;

                return (
                  <button
                    key={child._id}
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      navigate(`/user/explore/${child.slug}`);
                    }}
                    className={`group relative overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 ${theme.hoverBorder} hover:shadow-lg hover:-translate-y-0.5 transition-all text-left p-4 sm:p-5 flex items-start gap-3.5 cursor-pointer`}
                  >
                    <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${theme.gradient} opacity-0 group-hover:opacity-100 transition-opacity`} />

                    <div className={`p-3 rounded-2xl ${theme.bg} border ${theme.border} ${theme.text} shrink-0 group-hover:scale-105 transition-transform shadow-2xs`}>
                      {childIcon}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors truncate">
                          {child.name}
                        </h3>
                        <ChevronRight className="h-4 w-4 text-slate-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                        {child.description || 'Full pattern mock tests, chapter revision & PYQs'}
                      </p>
                      
                      <div className="flex flex-wrap items-center gap-1.5 mt-2">
                        {child.board && (
                          <span className="text-[9px] font-extrabold px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-400">
                            {child.board}
                          </span>
                        )}
                        {child.classStandard && (
                          <span className="text-[9px] font-extrabold px-2 py-0.5 rounded-md bg-brand-600/10 text-brand-700 dark:text-brand-400">
                            Class {child.classStandard}
                          </span>
                        )}
                        {child.childrenCount > 0 && (
                          <span className="text-[9px] font-extrabold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500">
                            {child.childrenCount} sub-options ➔
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── EXAMS & TESTS LISTING ── */}
      <div className="space-y-6">

        {/* Exams Section */}
        {categoryExams.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <GraduationCap className="h-3.5 w-3.5 text-brand-500" />
              Official Examination Series ({categoryExams.length})
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {categoryExams.map((exam: any) => {
                const examTheme = getEntityTheme(exam.name || exam.title, exam.conductingBody);
                return (
                  <div
                    key={exam._id || exam.id}
                    onClick={() => {
                      triggerHaptic('light');
                      requireAuth(() => navigate(`/user/tests?exam=${exam._id || exam.id}`));
                    }}
                    className="group relative overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-brand-500/50 hover:shadow-xl hover:-translate-y-1 transition-all cursor-pointer p-5 flex flex-col justify-between space-y-3"
                  >
                    <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${examTheme.gradientBg}`} />

                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-brand-600 dark:text-brand-400">
                          {exam.conductingBody || 'National Examination Authority'}
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500">
                          {getExamEligibility(exam)}
                        </span>
                      </div>

                      <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white group-hover:text-brand-600 transition-colors">
                        {exam.name || exam.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                        {exam.description || 'Full pattern mock test series with official CBT exam standards & AIR ranking.'}
                      </p>
                    </div>

                    {/* Specs Row */}
                    <div className="grid grid-cols-3 gap-2 p-2 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-center">
                      <div>
                        <p className="text-[9px] text-slate-400 font-bold">Duration</p>
                        <p className="text-xs font-bold text-slate-700 dark:text-slate-300">{exam.duration || 60}m</p>
                      </div>
                      <div>
                        <p className="text-[9px] text-slate-400 font-bold">Total Marks</p>
                        <p className="text-xs font-bold text-slate-700 dark:text-slate-300">{exam.totalMarks || 200}</p>
                      </div>
                      <div>
                        <p className="text-[9px] text-slate-400 font-bold">Mock Series</p>
                        <p className="text-xs font-bold text-brand-600 dark:text-brand-400">{exam.mocksCount ?? exam.totalTests ?? 0} Tests</p>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-bold">
                      <span className="text-slate-500 flex items-center gap-1 text-[11px]">
                        <FileText className="h-3.5 w-3.5 text-brand-500" />
                        Full Test Series
                      </span>
                      <span className="text-brand-600 dark:text-brand-400 flex items-center gap-0.5 group-hover:gap-1.5 transition-all text-[11px]">
                        Start Series <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Tests Section */}
        {categoryTests.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <FileText className="h-3.5 w-3.5 text-brand-500" />
              Available Mock Test Papers ({categoryTests.length})
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {categoryTests.map((test: any) => (
                <div
                  key={test._id || test.id}
                  onClick={() => {
                    triggerHaptic('light');
                    requireAuth(() => navigate(`/user/tests/${test._id || test.id}/instructions`));
                  }}
                  className="group relative overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-brand-500/50 hover:shadow-lg hover:-translate-y-0.5 transition-all cursor-pointer p-4 flex flex-col justify-between space-y-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-[9px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                        test.type === 'live' ? 'bg-rose-500/10 text-rose-500 border border-rose-500/30' :
                        test.type === 'full_mock' ? 'bg-blue-500/10 text-blue-600 border border-blue-500/20' :
                        'bg-slate-100 dark:bg-slate-800 text-slate-500'
                      }`}>
                        {test.type === 'live' ? '🔴 LIVE' : test.type?.replace('_', ' ') || 'MOCK'}
                      </span>
                      {(test.isFree || test.accessType === 'free') ? (
                        <span className="text-[9px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">FREE</span>
                      ) : (
                        <span className="text-[9px] font-extrabold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 border border-amber-500/20">PRO</span>
                      )}
                    </div>

                    <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white group-hover:text-brand-600 transition-colors line-clamp-2">
                      {test.title}
                    </h4>

                    <div className="flex items-center gap-3 text-[10px] text-slate-500 dark:text-slate-400 font-bold">
                      <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{test.duration || 60}m</span>
                      <span className="flex items-center gap-1"><HelpCircle className="h-3 w-3" />{test.totalQuestions || test.questionSnapshots?.length || test.questionIds?.length || 100} Qs</span>
                      <span className="flex items-center gap-1"><Trophy className="h-3 w-3" />{test.totalMarks || 200}</span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-400 text-[11px] truncate max-w-[150px]">{test.examId?.name || category.name}</span>
                    <span className="text-brand-600 dark:text-brand-400 flex items-center gap-0.5 group-hover:gap-1 transition-all text-[11px]">
                      <PlayCircle className="h-3.5 w-3.5 fill-brand-600" />
                      Attempt
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── COMING SOON / IN PREPARATION STATE (Never Blank, Never Broken) ── */}
        {(category.isComingSoon || (categoryExams.length === 0 && categoryTests.length === 0 && children.length === 0)) && (
          <div className="space-y-6">
            <div className="p-6 sm:p-8 rounded-2xl bg-gradient-to-br from-white via-brand-500/5 to-slate-50 dark:from-slate-900 dark:via-brand-950/20 dark:to-slate-900 border border-brand-500/20 dark:border-brand-500/30 shadow-md space-y-5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400">
                <span className="px-3 py-1 rounded-full bg-brand-500/10 dark:bg-brand-500/20 border border-brand-500/30 flex items-center gap-1.5">
                  <Zap className="h-3.5 w-3.5 text-brand-500 animate-pulse" />
                  <span>🚀 2026 Test Series In Active Preparation</span>
                </span>
              </div>

              <div>
                <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                  {category.name} — Full Mock Papers & Syllabus Curriculum
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed mt-2 max-w-2xl">
                  Our Senior Examination Board is actively curating official bilingual mock test papers, chapter-wise practice sets, and detailed step-by-step solutions aligned with the latest 2026 commission syllabus guidelines.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                <div className="p-4 rounded-2xl bg-white/80 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-750 space-y-1.5 shadow-2xs">
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                    <BookOpen className="h-4 w-4 text-emerald-500" /> Bilingual Question Bank
                  </span>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Authentic Hindi & English questions with complete pedagogical reasoning.</p>
                </div>

                <div className="p-4 rounded-2xl bg-white/80 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-750 space-y-1.5 shadow-2xs">
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-amber-500" /> Official Sectional CBT
                  </span>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Exact negative marking, sectional timing, and real commission interface simulation.</p>
                </div>

                <div className="p-4 rounded-2xl bg-white/80 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-750 space-y-1.5 shadow-2xs">
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                    <Trophy className="h-4 w-4 text-brand-500" /> All-India Percentile
                  </span>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Live competitor ranking, accuracy analytics, and cutoff predictions.</p>
                </div>
              </div>

              <div className="pt-4 flex flex-wrap items-center gap-3 border-t border-slate-200/80 dark:border-slate-800">
                <button
                  onClick={() => navigate('/user/tests')}
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-brand-600 to-brand-600 hover:from-brand-700 hover:to-brand-700 text-white font-bold text-xs flex items-center gap-2 shadow-sm transition-all cursor-pointer"
                >
                  <PlayCircle className="h-4 w-4" />
                  <span>Browse Active Mock Tests</span>
                </button>
                <button
                  onClick={() => navigate('/user/explore')}
                  className="px-5 py-3 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-50 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs transition-colors cursor-pointer"
                >
                  Explore Other Exam Categories
                </button>
              </div>
            </div>
          </div>
        )}

      </div>

    </div>
  );
};

export default ExploreCategoryScreen;
