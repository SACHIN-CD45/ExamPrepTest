import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  PlayCircle,
  Search,
  BookOpen,
  Users,
  Video,
  CheckCircle2,
  Globe2,
  ArrowRight,
  Lock,
  GraduationCap
} from 'lucide-react';
import { courseApi, studentApi } from '../../../lib/api';
import { useStore } from '../../../store/useStore';
import { SeoHead } from '../../../components/seo/SeoHead';
import { triggerHaptic, cn } from '../../../lib/utils';
import { isGoalMatch } from '../../../lib/goalEngine';

export const CoursesScreen: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated, openAuthModal, targetGoal } = useStore();
  const [activeTab, setActiveTab] = useState<'all' | 'free' | 'paid' | 'enrolled'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>(targetGoal?.categoryId || 'all');
  const [quickTrack, setQuickTrack] = useState<'all' | 'cbse10' | 'cbse11_12' | 'bihar_police' | 'ssc_rrb'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [filterByGoal, setFilterByGoal] = useState<boolean>(Boolean(targetGoal && targetGoal.examId !== 'all'));

  React.useEffect(() => {
    setSelectedCategory(targetGoal?.categoryId || 'all');
    setFilterByGoal(Boolean(targetGoal && targetGoal.examId !== 'all'));
  }, [targetGoal?.categoryId, targetGoal?.examId]);

  const { data: courses = [], isLoading } = useQuery({
    queryKey: ['student-courses', selectedCategory],
    queryFn: () =>
      courseApi.getCourses(selectedCategory !== 'all' ? { categoryId: selectedCategory } : undefined),
    staleTime: 1000 * 60 * 2,
  });

  const { data: categories = [] } = useQuery({
    queryKey: ['student-categories'],
    queryFn: () => studentApi.getCategories(),
    staleTime: 1000 * 60 * 5,
  });

  const { data: myEnrollments = [] } = useQuery({
    queryKey: ['student-my-enrollments', isAuthenticated],
    queryFn: () => courseApi.getMyEnrollments(),
    enabled: isAuthenticated,
    staleTime: 1000 * 30,
  });

  const filteredCourses = useMemo(() => {
    let list: any[] = activeTab === 'enrolled'
      ? myEnrollments.map((e: any) => ({ ...e.courseId, isEnrolled: true, progressPercent: e.progressPercent || 0 }))
      : courses;

    // Strict Goal Filter when browsing (never show SSC/Police courses when Class 10th is selected!)
    if (activeTab !== 'enrolled' && filterByGoal && selectedCategory === 'all' && targetGoal && targetGoal.examId !== 'all') {
      list = list.filter((c: any) => isGoalMatch(targetGoal, {
        title: c.title,
        name: c.targetLabel,
        category: c.categoryName || '',
        description: c.subtitle || c.description || '',
        examId: c.examId,
      }));
    }

    if (activeTab === 'free') list = list.filter((c: any) => c.isFree);
    if (activeTab === 'paid') list = list.filter((c: any) => !c.isFree);

    if (activeTab !== 'enrolled' && quickTrack !== 'all') {
      list = list.filter((c: any) => {
        const hay = `${c.title || ''} ${c.targetLabel || ''} ${c.subtitle || ''} ${c.categoryId?.name || ''} ${c.examId?.name || ''}`;
        if (quickTrack === 'cbse10') return /10th|class 10|matric|bseb 10|cbse 10/i.test(hay);
        if (quickTrack === 'cbse11_12') return /11th|12th|class 11|class 12|inter|cbse 11|cbse 12|bseb 12/i.test(hay);
        if (quickTrack === 'bihar_police') return /police|daroga|constable|bihar police|up police|mp police/i.test(hay);
        if (quickTrack === 'ssc_rrb') return /ssc|cgl|chsl|mts|gd|railway|rrb|ntpc|group d/i.test(hay);
        return true;
      });
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter((c: any) =>
        `${c.title || ''} ${c.targetLabel || ''} ${c.instructorName || ''} ${c.subtitle || ''}`.toLowerCase().includes(q)
      );
    }
    return list;
  }, [activeTab, courses, myEnrollments, searchQuery, filterByGoal, selectedCategory, targetGoal, quickTrack]);

  const handleTabChange = (tab: typeof activeTab) => {
    triggerHaptic('light');
    if (tab === 'enrolled' && !isAuthenticated) {
      openAuthModal(() => setActiveTab('enrolled'));
      return;
    }
    setActiveTab(tab);
  };

  return (
    <div className="space-y-6 animate-fade-in pb-20 w-full max-w-[1440px] mx-auto">
      <SeoHead
        title="Free Video Classes & Online Batches (2026–27) | Boards, SSC, Railways & Police | Examlyn"
        description="Watch free and pro chapter-wise video classes, download PDF class notes, and attempt practice quizzes for Bihar Board, CBSE, UP Board, MP Board, Rajasthan Board, SSC, RRB NTPC & Police exams."
        keywords="free video class, free online batch, Bihar Board Class 10 12 video class, CBSE video lecture, RRB NTPC SSC free class, Examlyn"
        canonicalUrl="https://www.examlyn.in/user/courses"
        breadcrumbs={[
          { name: 'Home', url: '/' },
          { name: 'Video Batches', url: '/user/courses' }
        ]}
      />

      {/* ── Header Banner ── */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-7 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-brand-50 dark:bg-brand-950/60 border border-brand-200 dark:border-brand-800 text-brand-700 dark:text-brand-300 text-xs font-semibold">
              <Video className="w-3.5 h-3.5" />
              Video Batches &amp; Classes
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Structured Courses &amp; Video Lectures
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Chapter-wise recorded classes paired with revision notes and practice mock tests for boards and competitive exams.
            </p>
          </div>

          <div className="relative w-full lg:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <label htmlFor="course-search" className="visually-hidden">Search courses and batches</label>
            <input
              id="course-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search batch, class or teacher..."
              className="w-full h-11 pl-10 pr-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-brand-600 focus:bg-white dark:focus:bg-slate-900 focus:outline-none"
            />
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-5 mt-5 border-t border-slate-100 dark:border-slate-800">
          {[
            { id: 'all', label: 'All Batches' },
            { id: 'free', label: 'Free Courses' },
            { id: 'paid', label: 'Group / Pro Batches' },
            { id: 'enrolled', label: `My Batches${isAuthenticated && myEnrollments.length > 0 ? ` (${myEnrollments.length})` : ''}` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleTabChange(tab.id as typeof activeTab)}
              aria-pressed={activeTab === tab.id}
              className={cn(
                'px-4 py-2 rounded-lg text-xs font-semibold shrink-0 transition-colors cursor-pointer min-h-[38px]',
                activeTab === tab.id
                  ? 'bg-brand-700 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Quick Popular Track Chips */}
        {activeTab !== 'enrolled' && (
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-3">
            {[
              { id: 'all', label: 'All Tracks' },
              { id: 'cbse10', label: 'Class 10th (CBSE/BSEB)' },
              { id: 'cbse11_12', label: 'Class 11th & 12th' },
              { id: 'bihar_police', label: 'Bihar / UP Police' },
              { id: 'ssc_rrb', label: 'SSC & Railway' },
            ].map((track) => (
              <button
                key={track.id}
                type="button"
                onClick={() => {
                  setQuickTrack(track.id as typeof quickTrack);
                  if (track.id !== 'all') { setSelectedCategory('all'); setFilterByGoal(false); }
                }}
                className={cn(
                  'px-3 py-1.5 rounded-full text-xs font-semibold shrink-0 border transition-colors cursor-pointer',
                  quickTrack === track.id
                    ? 'border-amber-500 bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                )}
              >
                {track.label}
              </button>
            ))}
          </div>
        )}

        {/* Category Filter Pills */}
        {categories.length > 0 && activeTab !== 'enrolled' && (
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-3">
            <button
              type="button"
              onClick={() => { setSelectedCategory('all'); setFilterByGoal(false); }}
              className={cn(
                'px-3 py-1.5 rounded-full text-xs font-medium shrink-0 border transition-colors cursor-pointer',
                selectedCategory === 'all' && !filterByGoal
                  ? 'border-brand-600 bg-brand-50 text-brand-800 dark:bg-brand-950/60 dark:text-brand-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-300'
              )}
            >
              All Categories
            </button>
            {targetGoal && targetGoal.examId !== 'all' && (
              <button
                type="button"
                onClick={() => { setSelectedCategory('all'); setFilterByGoal(true); }}
                className={cn(
                  'px-3 py-1.5 rounded-full text-xs font-semibold shrink-0 border transition-colors cursor-pointer',
                  filterByGoal && selectedCategory === 'all'
                    ? 'border-brand-600 bg-brand-700 text-white'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                )}
              >
                For {targetGoal.examName}
              </button>
            )}
            {categories.slice(0, 12).map((cat: any) => (
              <button
                key={cat._id}
                type="button"
                onClick={() => setSelectedCategory(cat._id)}
                className={cn(
                  'px-3 py-1.5 rounded-full text-xs font-medium shrink-0 border transition-colors cursor-pointer',
                  selectedCategory === cat._id
                    ? 'border-brand-600 bg-brand-50 text-brand-800 dark:bg-brand-950/60 dark:text-brand-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                )}
              >
                {cat.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ── Course Grid ── */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-72 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 animate-shimmer" />
          ))}
        </div>
      ) : filteredCourses.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-10 text-center space-y-3">
          <div className="h-12 w-12 rounded-xl bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300 mx-auto flex items-center justify-center">
            <GraduationCap className="h-6 w-6" />
          </div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            {activeTab === 'enrolled' ? 'No enrolled batches yet' : 'No batches published here yet'}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {activeTab === 'enrolled'
              ? 'Join any free course or unlock a Pro batch to start watching lectures and tracking progress.'
              : 'Video courses and batches added from SuperAdmin will appear here instantly.'}
          </p>
          {activeTab !== 'all' && (
            <button
              type="button"
              onClick={() => { setActiveTab('all'); setSelectedCategory('all'); }}
              className="px-4 py-2 rounded-lg bg-brand-700 hover:bg-brand-800 text-white text-xs font-semibold cursor-pointer"
            >
              Browse All Batches
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
          {filteredCourses.map((course: any) => {
            const id = course._id || course.id;
            const discountPct = !course.isFree && course.originalPrice > course.price
              ? Math.round(((course.originalPrice - course.price) / course.originalPrice) * 100)
              : 0;

            return (
              <article
                key={id}
                onClick={() => {
                  triggerHaptic('light');
                  navigate(`/user/courses/${id}`);
                }}
                className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col justify-between hover:border-brand-400 dark:hover:border-brand-700 hover:shadow-md transition-all cursor-pointer"
              >
                {/* Thumbnail */}
                <div>
                  <div className="relative aspect-video bg-slate-900 overflow-hidden">
                    {course.thumbnailUrl ? (
                      <img
                        src={course.thumbnailUrl}
                        alt={course.title}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-brand-800 to-brand-950 flex flex-col items-center justify-center p-4 text-center text-white">
                        <PlayCircle className="w-10 h-10 text-amber-400 mb-2" />
                        <span className="text-xs font-semibold text-brand-100 line-clamp-2">{course.targetLabel || course.title}</span>
                      </div>
                    )}

                    {/* Top badges */}
                    <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                      {course.isFree ? (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-700 text-white text-[10px] font-bold uppercase tracking-wide shadow-sm">
                          Free
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-md bg-amber-600 text-white text-[10px] font-bold uppercase tracking-wide shadow-sm inline-flex items-center gap-1">
                          <Lock className="w-2.5 h-2.5" /> Pro
                        </span>
                      )}
                      {course.language && (
                        <span className="px-2 py-0.5 rounded-md bg-slate-950/80 text-white text-[10px] font-medium">
                          {course.language}
                        </span>
                      )}
                    </div>

                    {course.totalLectures > 0 && (
                      <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-slate-950/80 text-white text-[10px] font-semibold inline-flex items-center gap-1">
                        <Video className="w-3 h-3" />
                        {course.totalLectures} Lectures
                      </div>
                    )}
                  </div>

                  {/* Body */}
                  <div className="p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-brand-700 dark:text-brand-400">
                      <span className="truncate">{course.targetLabel || course.examId?.name || course.categoryId?.name || 'Exam Batch'}</span>
                      <span className="inline-flex items-center gap-1 text-slate-500 shrink-0">
                        <Users className="w-3 h-3" />
                        {course.enrolledCount || 0}
                      </span>
                    </div>

                    <h2 className="text-sm font-bold text-slate-900 dark:text-white leading-snug line-clamp-2 group-hover:text-brand-700 dark:group-hover:text-brand-400 transition-colors">
                      {course.title}
                    </h2>

                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      By {course.instructorName || 'Examlyn Faculty'}
                    </p>

                    {course.isEnrolled && (
                      <div className="pt-1.5 space-y-1">
                        <div className="flex items-center justify-between text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                          <span className="inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> Enrolled
                          </span>
                          <span>{course.progressPercent || 0}%</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-brand-600 transition-all"
                            style={{ width: `${course.progressPercent || 0}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer Price & CTA */}
                <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 bg-slate-50/60 dark:bg-slate-900/60">
                  <div>
                    {course.isFree ? (
                      <span className="text-sm font-bold text-emerald-700 dark:text-emerald-400">Free</span>
                    ) : (
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-sm font-bold text-slate-900 dark:text-white">₹{course.price}</span>
                        {course.originalPrice > course.price && (
                          <span className="text-xs text-slate-400 line-through">₹{course.originalPrice}</span>
                        )}
                        {discountPct > 0 && (
                          <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">{discountPct}% off</span>
                        )}
                      </div>
                    )}
                  </div>

                  <span className="text-xs font-semibold text-brand-700 dark:text-brand-400 inline-flex items-center gap-1">
                    {course.isEnrolled ? 'Continue' : 'View Batch'}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
