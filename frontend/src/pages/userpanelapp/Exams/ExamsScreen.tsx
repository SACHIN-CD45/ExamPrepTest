import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { 
  Layers, 
  Search, 
  BookOpen, 
  ChevronRight, 
  Building2, 
  GraduationCap, 
  Clock, 
  Sparkles,
  CheckCircle2, 
  FileText,
  ArrowRight,
  Trophy,
  Users,
  Flame,
  Award,
  Zap,
  ShieldCheck,
  Play,
  Target
} from 'lucide-react';
import { useStore } from '../../../store/useStore';
import { Card, Badge, Button, Modal, ExamGridSkeleton } from '../../../components/ui';
import { studentApi } from '../../../lib/api';
import { triggerHaptic } from '../../../lib/utils';
import { getEntityTheme } from '../../../lib/themeEngine';
import { isGoalMatch, getExamEligibility } from '../../../lib/goalEngine';
import { SeoHead } from '../../../components/seo/SeoHead';

export const ExamsScreen: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { requireAuth, targetGoal } = useStore();

  const goalOnlyFromUrl = searchParams.get('goalOnly') === 'true';
  const initialCategoryTab = searchParams.get('category') || searchParams.get('tab') || 'all';
  const [activeCategoryTab, setActiveCategoryTab] = useState<string>(initialCategoryTab);
  const [filterByGoal, setFilterByGoal] = useState<boolean>(goalOnlyFromUrl);
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
  const [selectedExam, setSelectedExam] = useState<any | null>(null);

  // Live queries from MongoDB
  const { data: serverExams = [], isLoading } = useQuery({
    queryKey: ['student-exams-directory'],
    queryFn: () => studentApi.getExams(),
    staleTime: 1000 * 60 * 5,
  });

  const { data: serverTests = [] } = useQuery({
    queryKey: ['student-all-tests-for-counts'],
    queryFn: () => studentApi.getTests(),
    staleTime: 1000 * 60 * 5,
  });

  // Helper to determine exact domain classification for each exam
  const getExamDomain = (e: any): 'banking' | 'ssc' | 'railways' | 'police' | 'school' | 'degrees' | 'other' => {
    const rawCats = Array.isArray(e.categoryIds) ? e.categoryIds : (e.categoryId ? [e.categoryId] : []);
    const cats = rawCats.map((c: any) => (c?.name || '') + ' ' + (c?.slug || '') + ' ' + (c?.type || '')).join(' ').toLowerCase();
    const directCategory = (typeof e.category === 'string' ? e.category : (e.category?.name || '')).toLowerCase();
    const name = (e.name || e.title || '').toLowerCase();
    const body = (e.conductingBody || '').toLowerCase();

    // 1. School Education & Boards
    if (
      cats.includes('school') || cats.includes('matric') || cats.includes('foundations') || directCategory.includes('school') ||
      name.includes('class 10') || name.includes('class 9') || name.includes('class 11') || name.includes('class 12') || name.includes('board') ||
      body.includes('ncert') || body.includes('bseb') || body.includes('upmsp') || body.includes('cbse') || body.includes('icse') || body.includes('rbse')
    ) {
      return 'school';
    }

    // 2. College & University Degrees
    if (
      cats.includes('college') || cats.includes('university') || cats.includes('degree') || directCategory.includes('college') ||
      name.includes('b.tech') || name.includes('bca') || name.includes('mca') ||
      name.includes('b.sc') || name.includes('m.sc') || name.includes('b.com') || name.includes('m.com') ||
      name.includes('b.a.') || name.includes('m.a.') || name.includes('mba') || name.includes('pgdm') ||
      name.includes('b.ed') || name.includes('polytechnic') || name.includes('ll.b') || name.includes('medical')
    ) {
      return 'degrees';
    }

    // 3. Staff Selection Commission (SSC)
    if (cats.includes('ssc') || directCategory.includes('ssc') || body.includes('staff selection') || name.startsWith('ssc') || /\bssc\b/.test(name)) {
      return 'ssc';
    }

    // 4. Banking & Insurance (check IBPS, SBI, RBI, Banking before general RRB)
    if (
      cats.includes('banking') || cats.includes('insurance') || cats.includes('ibps') || cats.includes('sbi') || directCategory.includes('bank') ||
      name.includes('sbi') || name.includes('ibps') || name.includes('rbi') ||
      body.includes('banking') || body.includes('sbi') || body.includes('ibps') || body.includes('reserve bank')
    ) {
      return 'banking';
    }

    // 5. State Police & PSC (check before generic strings)
    if (
      cats.includes('police') || cats.includes('defense') || cats.includes('psc') || cats.includes('state') || directCategory.includes('police') ||
      name.includes('police') || name.includes('daroga') || name.includes('constable') || body.includes('police') ||
      body.includes('csbc') || body.includes('bpssc') || body.includes('bpsc') ||
      body.includes('bcece') || body.includes('upprpb') || name.includes('bpsc') || name.includes('psc') || e.stateId
    ) {
      return 'police';
    }

    // 6. Railways (RRB)
    if (cats.includes('railway') || directCategory.includes('railway') || body.includes('railway') || /\brrb\b/.test(name) || /\brailway\b/.test(name)) {
      return 'railways';
    }

    return 'other';
  };

  const exams = serverExams.length > 0 ? serverExams.map((e: any) => {
    // Safely extract syllabus subjects as clean readable string array
    let syllabusArr: string[] = [];
    if (Array.isArray(e.subjectIds) && e.subjectIds.length > 0) {
      syllabusArr = e.subjectIds.map((s: any) => typeof s === 'object' && s?.name ? s.name : String(s)).filter(Boolean);
    }
    if (syllabusArr.length === 0 && Array.isArray(e.sections) && e.sections.length > 0) {
      syllabusArr = e.sections.map((s: any) => s?.name).filter(Boolean);
    }
    if (syllabusArr.length === 0 && Array.isArray(e.syllabus) && e.syllabus.length > 0) {
      syllabusArr = e.syllabus.map((s: any) => typeof s === 'object' && s?.name ? s.name : String(s)).filter(Boolean);
    }

    const examId = e._id || e.id;
    // Prefer backend pre-aggregated mocksCount, fallback to test array match
    const actualTestCount = typeof e.mocksCount === 'number'
      ? e.mocksCount
      : serverTests.filter((t: any) => t.examId?._id === examId || t.examId === examId).length;

    return {
      id: examId,
      title: e.name || e.title,
      organization: e.conductingBody || 'Examination Authority',
      category: e.categoryIds?.[0]?.name || 'Central / State Exam',
      domain: getExamDomain(e),
      totalTests: actualTestCount,
      durationMinutes: e.duration || 60,
      totalMarks: e.totalMarks || 200,
      positiveMarks: e.positiveMarks || 2,
      negativeMarks: e.negativeMarks || 0.50,
      eligibility: getExamEligibility(e),
      description: e.description || 'Comprehensive exam test series designed as per official examination standards.',
      syllabus: syllabusArr
    };
  }) : [];

  // Category Tab Definitions
  const CATEGORY_TABS = [
    { id: 'all', label: 'All Programs', count: exams.length, icon: Layers },
    { id: 'banking', label: 'Banking & Insurance', count: exams.filter((x: any) => x.domain === 'banking').length, icon: Building2 },
    { id: 'ssc', label: 'Staff Selection (SSC)', count: exams.filter((x: any) => x.domain === 'ssc').length, icon: Award },
    { id: 'railways', label: 'Railways (RRB)', count: exams.filter((x: any) => x.domain === 'railways').length, icon: Zap },
    { id: 'police', label: 'Police & State PSC', count: exams.filter((x: any) => x.domain === 'police').length, icon: ShieldCheck },
    { id: 'school', label: 'School Boards (9th & 10th)', count: exams.filter((x: any) => x.domain === 'school').length, icon: BookOpen },
    { id: 'degrees', label: 'University & Degrees', count: exams.filter((x: any) => x.domain === 'degrees').length, icon: GraduationCap },
  ];

  const DOMAIN_METADATA: Record<string, { title: string; subtitle: string; badge: string }> = {
    all: {
      title: 'Official Examination & Academic Directory',
      subtitle: 'Select any recruitment board, banking commission, state board, or university degree series to unlock full syllabus mocks.',
      badge: 'All Verified Programs • Real-time Directory',
    },
    banking: {
      title: 'Banking & Insurance Examinations',
      subtitle: 'SBI, IBPS, and RBI preliminary and mains full-length mocks with authentic negative marking and sectional timers.',
      badge: 'Banking & Financial Sector • Official Blueprint',
    },
    ssc: {
      title: 'Staff Selection Commission (SSC) Exams',
      subtitle: 'SSC CGL, CHSL, and GD Constable official pattern computer-based test (CBT) series with comprehensive answer keys.',
      badge: 'Central Recruitment • Speed & Accuracy Drills',
    },
    railways: {
      title: 'Railway Recruitment Board (RRB) Exams',
      subtitle: 'RRB NTPC, Group D, and ALP CBT simulations with dedicated General Science, Reasoning, and Mathematics tracks.',
      badge: 'Indian Railways CBT • Live Exam Simulations',
    },
    police: {
      title: 'State Police, Defense & PSC Examinations',
      subtitle: 'Bihar Police (BPSSC/CSBC), UP Police (UPPRPB), and State PSC examinations with official syllabus coverage.',
      badge: 'State Public Service & Police • Commission Standards',
    },
    school: {
      title: 'School Education & Board Examinations',
      subtitle: 'Class 9th & 10th Matriculation model papers, NCERT chapter drills, and board foundations (BSEB / CBSE / UPMSP).',
      badge: 'Secondary & High School Boards • Syllabus Aligned',
    },
    degrees: {
      title: 'Higher Education & University Degree Programs',
      subtitle: 'Academic semester foundations, case studies, and curriculum practice for B.Tech, BCA, B.Sc, B.Com, MBA, and LL.B.',
      badge: 'University & Academic Boards • Degree Foundations',
    },
  };

  const currentMetadata = DOMAIN_METADATA[activeCategoryTab] || DOMAIN_METADATA.all;

  const filteredExams = exams.filter((exam: any) => {
    // 1. Goal filter
    if (filterByGoal && targetGoal && targetGoal.examId !== 'all') {
      if (!isGoalMatch(targetGoal, exam)) return false;
    }
    // 2. Domain category tab filter
    if (activeCategoryTab !== 'all' && exam.domain !== activeCategoryTab) {
      return false;
    }
    // 3. Search query filter
    const q = searchQuery.toLowerCase();
    return (
      exam.title.toLowerCase().includes(q) ||
      exam.organization.toLowerCase().includes(q) ||
      (exam.category && exam.category.toLowerCase().includes(q))
    );
  });

  const handleStartExamTests = (examId: string) => {
    triggerHaptic('heavy');
    requireAuth(() => {
      setSelectedExam(null);
      navigate(`/user/tests?exam=${examId}`);
    });
  };

  return (
    <div className="space-y-6 sm:space-y-8 animate-fade-in w-full pb-16">
      <SeoHead
        title="All Govt & Board Exams Directory — Free Mock Tests & Syllabus (2026–27) | Examlyn"
        description="Find free mock tests, syllabus, and previous year question papers for RRB NTPC, Group D, SSC CGL, CHSL, GD, Bihar Police, UP Police, MP Police, CBSE, BSEB, UPMSP, MPBSE & RBSE."
        canonicalUrl="https://www.examlyn.in/user/exams"
        breadcrumbs={[
          { name: 'Home', url: '/' },
          { name: 'All Exams', url: '/user/exams' }
        ]}
      />
      
      {/* ── DYNAMIC SCREEN HEADER ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20">
              {searchQuery ? `Search: "${searchQuery}"` : currentMetadata.badge}
            </span>
            <span className="text-xs text-slate-500 font-bold">• {filteredExams.length} {filteredExams.length === 1 ? 'Exam' : 'Exams'} Available</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight mt-1">
            {searchQuery ? `Search Results for "${searchQuery}"` : currentMetadata.title}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5 max-w-3xl">
            {searchQuery ? `Showing all examination boards and academic series matching your search query.` : currentMetadata.subtitle}
          </p>
        </div>

        {/* Search Bar */}
        <div className="relative w-full sm:w-72 shrink-0">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search exam, board, or degree..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all shadow-xs"
          />
        </div>
      </div>

      {/* ── DOMAIN CATEGORY FILTER TABS ── */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none -mx-2 px-2 sm:mx-0 sm:px-0">
        {CATEGORY_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeCategoryTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                triggerHaptic('light');
                setActiveCategoryTab(tab.id);
              }}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-2xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer shrink-0 border ${
                isActive
                  ? 'bg-brand-600 text-white border-brand-600 shadow-sm shadow-brand-500/25'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-800 hover:border-brand-300 dark:hover:border-brand-700 hover:text-brand-600'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-slate-400'}`} />
              <span>{tab.label}</span>
              <span
                className={`text-[10px] font-bold px-1.5 py-0.2 rounded-full ${
                  isActive
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* ── ACTIVE GOAL PERSONALIZATION BANNER ── */}
      {targetGoal && targetGoal.examId !== 'all' && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-brand-50/80 dark:bg-brand-950/40 border border-brand-200 dark:border-brand-800 text-xs shadow-xs">
          <div className="flex flex-wrap items-center gap-2">
            <Target className="w-4 h-4 text-brand-500 shrink-0" />
            <div>
              <span className="text-slate-700 dark:text-slate-300">
                Aspirant Target Goal: <strong className="text-brand-700 dark:text-brand-300">{targetGoal.examName}</strong> ({targetGoal.state})
              </span>
            </div>
            {filterByGoal ? (
              <span className="px-2 py-0.5 rounded-full bg-brand-500/15 text-brand-600 dark:text-brand-400 font-bold text-[10px] border border-brand-500/20">
                Filtering for {targetGoal.examName}
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-bold text-[10px] border border-emerald-500/20">
                Showing All {filteredExams.length} Boards
              </span>
            )}
          </div>
          <button
            onClick={() => {
              triggerHaptic('light');
              setFilterByGoal(!filterByGoal);
            }}
            className="px-3.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold text-slate-700 dark:text-slate-200 hover:text-brand-600 dark:hover:text-brand-400 transition-all cursor-pointer shadow-2xs text-[11px] shrink-0"
          >
            {filterByGoal ? 'Show All Exams Directory 🌐' : `Filter for ${targetGoal.examName.split(' ')[0]} Only 🎯`}
          </button>
        </div>
      )}

      {/* ── EXAMS GRID ── */}
      {isLoading && exams.length === 0 ? (
        <ExamGridSkeleton count={6} />
      ) : filteredExams.length === 0 ? (
        <div className="py-16 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 max-w-md mx-auto space-y-3">
          <Award className="h-10 w-10 text-slate-400 mx-auto" />
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white">No Exams Match Your Search</h3>
          <p className="text-xs text-slate-500">Try searching for SSC, Railway, Banking, or State PSC.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {filteredExams.map((exam: any) => {
            return (
              <Card
                key={exam.id}
                hoverEffect
                className="p-5 flex flex-col justify-between space-y-4 border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900"
              >
                <div className="space-y-3">
                  {/* Top Badges */}
                  <div className="flex items-start justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20">
                      {exam.organization}
                    </span>
                    {exam.totalTests > 0 ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                        <Flame className="w-3 h-3 fill-emerald-500 text-emerald-500 shrink-0" />
                        {exam.totalTests} {exam.totalTests === 1 ? 'Mock Paper' : 'Mock Papers'}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                        <ShieldCheck className="w-3 h-3 text-slate-400 shrink-0" />
                        Official Blueprint
                      </span>
                    )}
                  </div>

                  {/* Title & Description */}
                  <div>
                    <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                      {exam.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                      {exam.description}
                    </p>
                  </div>

                  {/* Specs Pill Box */}
                  <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-850/80 border border-slate-200/60 dark:border-slate-800/80 text-center font-mono">
                    <div>
                      <div className="text-[10px] text-slate-400 font-sans font-bold">Duration</div>
                      <div className="text-xs font-bold text-slate-800 dark:text-slate-200 mt-0.5">{exam.durationMinutes} M</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400 font-sans font-bold">Max Marks</div>
                      <div className="text-xs font-bold text-slate-800 dark:text-slate-200 mt-0.5">{exam.totalMarks}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400 font-sans font-bold">Negative</div>
                      <div className="text-xs font-bold text-rose-500 mt-0.5">-{exam.negativeMarks}</div>
                    </div>
                  </div>

                  {/* Syllabus Subjects List - Only show when defined in DB */}
                  {exam.syllabus && exam.syllabus.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                        Syllabus Sections:
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {exam.syllabus.slice(0, 3).map((sub: string, i: number) => (
                          <span
                            key={i}
                            className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                          >
                            {sub}
                          </span>
                        ))}
                        {exam.syllabus.length > 3 && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-brand-500/10 text-brand-600 dark:text-brand-400">
                            +{exam.syllabus.length - 3} more
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-1/2 text-xs font-bold justify-center"
                    onClick={() => {
                      triggerHaptic('light');
                      navigate(`/user/exams/${exam.id}/syllabus`);
                    }}
                  >
                    Syllabus
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    className="w-1/2 text-xs font-bold justify-center shadow-xs"
                    onClick={() => {
                      triggerHaptic('heavy');
                      navigate(`/user/exams/${exam.id}`);
                    }}
                    leftIcon={<Zap className="h-3.5 w-3.5 fill-current" />}
                  >
                    Exam Hub ➔
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* ── SYLLABUS & PATTERN MODAL ── */}
      {selectedExam && (
        <Modal
          isOpen={!!selectedExam}
          onClose={() => setSelectedExam(null)}
          title={`${selectedExam.title} Exam Blueprint`}
          maxWidth="lg"
        >
          <div className="space-y-5 p-1">
            <div className="p-4 rounded-2xl bg-brand-50 dark:bg-brand-950/30 border border-brand-200/60 dark:border-brand-800/40">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-brand-900 dark:text-brand-200">{selectedExam.title}</h4>
                  <p className="text-xs text-brand-700 dark:text-brand-400 mt-0.5">{selectedExam.organization}</p>
                </div>
                <Badge variant="brand">{selectedExam.mocksCount > 0 ? `${selectedExam.mocksCount} Mock Papers` : 'Official Series'}</Badge>
              </div>
            </div>

            <div className="space-y-2">
              <h5 className="text-xs font-bold uppercase tracking-wider text-slate-500">Official Syllabus Coverage</h5>
              <div className="space-y-2">
                {(selectedExam.syllabus || []).map((subj: string, idx: number) => (
                  <div key={idx} className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200/60 dark:border-slate-800">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">{subj}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200/60 dark:border-slate-800">
                <span className="text-slate-400 font-bold block text-[10px] uppercase">Duration & Marks</span>
                <span className="font-extrabold text-slate-900 dark:text-white mt-1 block">{selectedExam.durationMinutes} Mins • {selectedExam.totalMarks} Total Marks</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200/60 dark:border-slate-800">
                <span className="text-slate-400 font-bold block text-[10px] uppercase">Marking Scheme</span>
                <span className="font-extrabold text-emerald-600 mt-1 block">+{selectedExam.positiveMarks} Correct / -{selectedExam.negativeMarks} Negative</span>
              </div>
            </div>

            <Button
              variant="primary"
              className="w-full justify-center text-xs font-bold py-3 rounded-xl shadow-md shadow-brand-500/20"
              onClick={() => handleStartExamTests(selectedExam.id)}
              leftIcon={<Play className="h-4 w-4 fill-current" />}
            >
              Start Mock Test Series
            </Button>
          </div>
        </Modal>
      )}

    </div>
  );
};
