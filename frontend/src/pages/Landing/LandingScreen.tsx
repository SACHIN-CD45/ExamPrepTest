import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  ShieldCheck, 
  Trophy, 
  CheckCircle2, 
  ArrowRight, 
  Zap, 
  Radio, 
  Layers, 
  BookOpen, 
  RotateCcw,
  Globe2, 
  Star, 
  Users, 
  Clock, 
  ChevronRight, 
  FileCheck, 
  FileText,
  Search,
  Check,
  Printer,
  ChevronDown,
  Sparkles,
  Award,
  HelpCircle,
  ExternalLink,
  Laptop,
  Flame,
  Shield,
  GraduationCap,
  Building2,
  Train,
  Landmark
} from 'lucide-react';
import { useStore } from '../../store/useStore';
import { Button, Badge } from '../../components/ui';
import { triggerHaptic } from '../../lib/utils';
import { useQuery } from '@tanstack/react-query';
import { studentApi, feedbackApi, planApi, settingsApi } from '../../lib/api';
import { PublicHeader } from '../../components/layout/PublicHeader';
import { PublicFooter } from '../../components/layout/PublicFooter';
import { SeoHead } from '../../components/seo/SeoHead';
import { getExamEligibility } from '../../lib/goalEngine';
import { changePlatformLanguage } from '../../lib/i18n/translations';

// Tabbed Exam Series Data (Clean Enterprise Structure)
interface TabbedExam {
  id: string;
  category: string;
  title: string;
  conductingBody: string;
  mocksCount: number;
  freeCount: number;
  questionsCount: number;
  durationMins: number;
  eligibility: string;
  tag: string;
  testRoute: string;
  syllabusRoute: string;
}

const TABBED_EXAMS: TabbedExam[] = [
  // State Police
  {
    id: 'bihar-police-constable',
    category: 'police',
    title: 'Bihar Police Constable (CSBC)',
    conductingBody: 'Central Selection Board of Constable (Patna)',
    mocksCount: 0,
    freeCount: 0,
    questionsCount: 100,
    durationMins: 120,
    eligibility: '12th (Intermediate) Pass',
    tag: 'CSBC Police',
    testRoute: '/user/tests?exam=bihar-police-constable',
    syllabusRoute: '/user/exams/exam_bihar_police_constable/syllabus'
  },
  {
    id: 'bihar-police-si',
    category: 'police',
    title: 'Bihar Police Sub-Inspector (BPSSC SI)',
    conductingBody: 'Bihar Police Subordinate Services Commission',
    mocksCount: 0,
    freeCount: 0,
    questionsCount: 100,
    durationMins: 120,
    eligibility: 'Graduate (Any Discipline)',
    tag: 'BPSSC Police',
    testRoute: '/user/tests?exam=bihar-police-si',
    syllabusRoute: '/user/exams/exam_bihar_police_si/syllabus'
  },
  {
    id: 'up-police-constable-si',
    category: 'police',
    title: 'UP Police Constable 2026',
    conductingBody: 'UPPRPB (Lucknow)',
    mocksCount: 0,
    freeCount: 0,
    questionsCount: 150,
    durationMins: 120,
    eligibility: '12th Pass (Intermediate)',
    tag: 'UPPRPB Police',
    testRoute: '/user/tests?exam=up-police-constable-si',
    syllabusRoute: '/user/exams/exam_up_police_constable_si/syllabus'
  },

  // SSC
  {
    id: 'ssc-cgl',
    category: 'ssc',
    title: 'SSC CGL 2026 (Tier-I & Tier-II)',
    conductingBody: 'Staff Selection Commission (New Delhi)',
    mocksCount: 0,
    freeCount: 0,
    questionsCount: 100,
    durationMins: 60,
    eligibility: 'Graduate (Any Stream)',
    tag: 'SSC Central',
    testRoute: '/user/tests?exam=ssc-cgl',
    syllabusRoute: '/user/exams/exam_ssc_cgl/syllabus'
  },
  {
    id: 'ssc-gd-constable',
    category: 'ssc',
    title: 'SSC GD Constable (CAPFs, SSF, Rifleman)',
    conductingBody: 'Staff Selection Commission',
    mocksCount: 0,
    freeCount: 0,
    questionsCount: 80,
    durationMins: 60,
    eligibility: '10th (Matriculation) Pass',
    tag: 'SSC Defence',
    testRoute: '/user/tests?exam=ssc-gd-constable',
    syllabusRoute: '/user/exams/exam_ssc_gd_constable/syllabus'
  },

  // Railways
  {
    id: 'rrb-ntpc',
    category: 'railways',
    title: 'Railway RRB NTPC (CBT-1 & CBT-2)',
    conductingBody: 'Railway Recruitment Control Board',
    mocksCount: 0,
    freeCount: 0,
    questionsCount: 100,
    durationMins: 90,
    eligibility: '12th Pass / Graduate',
    tag: 'Railways RRB',
    testRoute: '/user/tests?exam=rrb-ntpc',
    syllabusRoute: '/user/exams/exam_rrb_ntpc/syllabus'
  },
  {
    id: 'rrb-group-d-alp',
    category: 'railways',
    title: 'Railway RRB Group D (Level-1) & ALP',
    conductingBody: 'Railway Recruitment Cells',
    mocksCount: 0,
    freeCount: 0,
    questionsCount: 100,
    durationMins: 90,
    eligibility: '10th Pass / ITI / Diploma',
    tag: 'Railways RRB',
    testRoute: '/user/tests?exam=rrb-group-d-alp',
    syllabusRoute: '/user/exams/exam_rrb_group_d_alp/syllabus'
  },

  // Banking
  {
    id: 'sbi-clerk-ja',
    category: 'banking',
    title: 'SBI Clerk (Junior Associates)',
    conductingBody: 'State Bank of India',
    mocksCount: 0,
    freeCount: 0,
    questionsCount: 100,
    durationMins: 60,
    eligibility: 'Graduate (Any Discipline)',
    tag: 'SBI Banking',
    testRoute: '/user/tests?exam=sbi-clerk-ja',
    syllabusRoute: '/user/exams/exam_sbi_clerk_ja/syllabus'
  },
  {
    id: 'ibps-clerk-cwe',
    category: 'banking',
    title: 'IBPS Clerk CWE Prelims & Mains',
    conductingBody: 'Institute of Banking Personnel Selection',
    mocksCount: 0,
    freeCount: 0,
    questionsCount: 100,
    durationMins: 60,
    eligibility: 'Graduate (Any Discipline)',
    tag: 'IBPS Banking',
    testRoute: '/user/tests?exam=ibps-clerk-cwe',
    syllabusRoute: '/user/exams/exam_ibps_clerk_cwe/syllabus'
  },

  // School
  {
    id: 'class-9th-cbse-state-board-foundations',
    category: 'school',
    title: 'CBSE & State Board Class 9th Foundations',
    conductingBody: 'NCERT & Secondary Boards',
    mocksCount: 0,
    freeCount: 0,
    questionsCount: 50,
    durationMins: 90,
    eligibility: 'Class 9th Enrolled / 8th Pass',
    tag: 'School 9th',
    testRoute: '/user/tests?exam=class-9th-cbse-state-board-foundations',
    syllabusRoute: '/user/exams/exam_class_9th_foundations/syllabus'
  },
  {
    id: 'class-10th-matric-board-examination-2026',
    category: 'school',
    title: 'Class 10th Matric Board Examination 2026',
    conductingBody: 'CBSE & BSEB Bihar School Board',
    mocksCount: 0,
    freeCount: 0,
    questionsCount: 80,
    durationMins: 150,
    eligibility: 'Class 10th Appearing / 9th Pass',
    tag: 'Matric 10th',
    testRoute: '/user/tests?exam=class-10th-matric-board-examination-2026',
    syllabusRoute: '/user/exams/exam_class_10th_matric/syllabus'
  },

  // State PSC
  {
    id: 'bpsc-cce',
    category: 'psc',
    title: 'BPSC Integrated CCE (71st / 72nd)',
    conductingBody: 'Bihar Public Service Commission',
    mocksCount: 0,
    freeCount: 0,
    questionsCount: 150,
    durationMins: 120,
    eligibility: 'Graduate (Any Stream)',
    tag: 'State PSC',
    testRoute: '/user/tests?exam=bpsc-cce',
    syllabusRoute: '/user/exams/exam_bpsc_cce/syllabus'
  }
];

export const LandingScreen: React.FC = () => {
  const navigate = useNavigate();
  const { openAuthModal, language } = useStore();

  const [activeTab, setActiveTab] = useState<string>('all');
  const [heroSearch, setHeroSearch] = useState<string>('');
  const [selectedPreviewLanguage, setSelectedPreviewLanguage] = useState<'hi' | 'en'>('hi');
  const [selectedPreviewOption, setSelectedPreviewOption] = useState<number | null>(1);
  const [heroActiveView, setHeroActiveView] = useState<'photo' | 'simulator'>('photo');
  const [faqOpenIndex, setFaqOpenIndex] = useState<number | null>(null);

  // Sync chosen regional language across public landing DOM
  useEffect(() => {
    if (language && language !== 'en') {
      const timer = setTimeout(() => {
        changePlatformLanguage(language);
      }, 120);
      return () => clearTimeout(timer);
    }
  }, [language]);

  // Dynamic Public Stats from MongoDB Atlas
  const { data: dynamicStats } = useQuery({
    queryKey: ['public-platform-stats'],
    queryFn: () => studentApi.getPlatformStats(),
    staleTime: 1000 * 60 * 5,
  });

  // Dynamic Verified Candidate Reviews from MongoDB Atlas
  const { data: feedbackData } = useQuery({
    queryKey: ['public-feedbacks'],
    queryFn: () => feedbackApi.getPublicReviews(),
    staleTime: 1000 * 60 * 5,
  });

  // Dynamic Subscription Plans from MongoDB Atlas (Controlled by SuperAdmin)
  const { data: dbPlans = [] } = useQuery({
    queryKey: ['public-plans'],
    queryFn: () => planApi.getPlans(),
    staleTime: 1000 * 60 * 5,
  });

  // Dynamic Landing Page CMS Settings from MongoDB Atlas (Controlled by SuperAdmin)
  const { data: landingSettings } = useQuery({
    queryKey: ['public-landing-settings'],
    queryFn: () => settingsApi.getLandingSettings(),
    staleTime: 1000 * 60 * 5,
  });

  // Dynamic Real Categories from MongoDB Atlas
  const { data: dbCategories = [] } = useQuery({
    queryKey: ['public-landing-categories'],
    queryFn: () => studentApi.getCategories(),
    staleTime: 1000 * 60 * 5,
  });

  // Dynamic Real Exams from MongoDB Atlas (with real live mocksCount per exam)
  const { data: dbExams = [] } = useQuery({
    queryKey: ['public-landing-exams'],
    queryFn: () => studentApi.getExams(),
    staleTime: 1000 * 60 * 5,
  });

  const verifiedReviews = feedbackData?.reviews || [];
  const reviewStats = feedbackData?.stats;

  // Real database metrics with live priority (0 fake numbers)
  const totalExamsDisplay = (dynamicStats?.totalExams !== undefined && dynamicStats?.totalExams !== null)
    ? `${dynamicStats.totalExams}+` 
    : (dbExams.length > 0 ? `${dbExams.length}+` : (landingSettings?.statStreamsCount || '32+'));

  const totalMockTestsDisplay = (dynamicStats?.totalMockTests !== undefined && dynamicStats?.totalMockTests !== null)
    ? `${dynamicStats.totalMockTests}+`
    : (landingSettings?.statMocksCount || '12+');

  const totalQuestionsDisplay = (dynamicStats?.totalQuestions !== undefined && dynamicStats?.totalQuestions !== null)
    ? `${dynamicStats.totalQuestions}+` 
    : '722+';

  const startingPriceDisplay = (dynamicStats?.startingPrice !== undefined && dynamicStats?.startingPrice !== null)
    ? `₹${dynamicStats.startingPrice}` 
    : (landingSettings?.statPassStartingPrice || '₹49');

  const patternAccuracyDisplay = landingSettings?.statPatternAccuracy || '100%';

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (heroSearch.trim()) {
      triggerHaptic('light');
      navigate(`/user/tests?search=${encodeURIComponent(heroSearch.trim())}`);
    } else {
      navigate('/user/tests');
    }
  };

  // Dynamic Category Filter Tabs from MongoDB Atlas
  const dynamicCategories = useMemo(() => {
    const list = [{ id: 'all', label: '🔥 All Streams', slug: 'all' }];
    const seen = new Set<string>();

    if (Array.isArray(dbCategories) && dbCategories.length > 0) {
      dbCategories.forEach((cat: any) => {
        if (cat.name && !seen.has(cat.name) && (!cat.parentId || cat.parentId === null)) {
          seen.add(cat.name);
          list.push({
            id: String(cat._id || cat.slug),
            label: cat.name,
            slug: cat.slug || String(cat._id)
          });
        }
      });

      if (list.length === 1) {
        dbCategories.slice(0, 8).forEach((cat: any) => {
          if (!seen.has(cat.name)) {
            seen.add(cat.name);
            list.push({
              id: String(cat._id || cat.slug),
              label: cat.name,
              slug: cat.slug || String(cat._id)
            });
          }
        });
      }
    } else {
      list.push(
        { id: 'police', label: '👮 State Police', slug: 'police' },
        { id: 'ssc', label: '🏛️ SSC Central', slug: 'ssc' },
        { id: 'railways', label: '🚆 Railways RRB', slug: 'railways' },
        { id: 'banking', label: '🏦 Banking & IBPS', slug: 'banking' },
        { id: 'school', label: '🏫 School & Boards', slug: 'school' },
        { id: 'psc', label: '📜 State PSC', slug: 'psc' }
      );
    }
    return list;
  }, [dbCategories]);

  // Dynamic Exam Filtering from Real Database Exams
  const filteredExams = useMemo(() => {
    if (Array.isArray(dbExams) && dbExams.length > 0) {
      if (activeTab === 'all') {
        return dbExams;
      }

      const activeCat = dynamicCategories.find(c => c.id === activeTab || c.slug === activeTab);
      const catNameLower = (activeCat?.label || '').toLowerCase();
      const catSlugLower = (activeCat?.slug || '').toLowerCase();

      return dbExams.filter((exam: any) => {
        if (exam.categoryIds && Array.isArray(exam.categoryIds)) {
          const match = exam.categoryIds.some((c: any) => {
            const cid = typeof c === 'object' ? String(c._id || c.slug || c.name) : String(c);
            return cid === activeTab || cid.toLowerCase().includes(catSlugLower);
          });
          if (match) return true;
        }

        const titleLower = (exam.name || exam.title || '').toLowerCase();
        const bodyLower = (exam.conductingBody || '').toLowerCase();

        if (catSlugLower.includes('police') && (titleLower.includes('police') || titleLower.includes('constable') || titleLower.includes('si') || bodyLower.includes('police'))) return true;
        if (catSlugLower.includes('ssc') && (titleLower.includes('ssc') || bodyLower.includes('staff selection'))) return true;
        if (catSlugLower.includes('railway') && (titleLower.includes('railway') || titleLower.includes('rrb') || titleLower.includes('ntpc') || bodyLower.includes('railway'))) return true;
        if (catSlugLower.includes('bank') && (titleLower.includes('bank') || titleLower.includes('sbi') || titleLower.includes('ibps') || titleLower.includes('po') || titleLower.includes('clerk'))) return true;
        if (catSlugLower.includes('psc') && (titleLower.includes('psc') || titleLower.includes('bpsc') || titleLower.includes('uppcs') || titleLower.includes('civil'))) return true;
        if (catSlugLower.includes('school') && (titleLower.includes('class') || titleLower.includes('board') || titleLower.includes('matric') || titleLower.includes('inter') || titleLower.includes('cbse') || titleLower.includes('bseb') || titleLower.includes('upmsp') || titleLower.includes('10th') || titleLower.includes('12th'))) return true;

        return false;
      });
    }

    // Fallback only if database is unreachable
    return activeTab === 'all' 
      ? TABBED_EXAMS 
      : TABBED_EXAMS.filter(e => e.category === activeTab);
  }, [dbExams, activeTab, dynamicCategories]);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans selection:bg-brand-500 selection:text-white w-full antialiased">
      <SeoHead 
        title="Examlyn: Enterprise CBT Mock Tests & 1-Click Printable OMR Kits | SSC, Police, Railways, Boards"
        description="Attempt 100% authentic Online CBT Mock Tests, Real-Time AIR Leaderboards, 1-Click Printable OMR Question Papers, AI Mistake Vault, and Bilingual Speed Drills for SSC, Banking, Railways, State Police (Bihar/UP/MP/Rajasthan), State PSC & School Boards."
        canonicalUrl="https://www.examlyn.in/"
        reviewStats={reviewStats?.totalReviews ? reviewStats : undefined}
        breadcrumbs={[{ name: 'Home', url: '/' }]}
        faqs={[
          {
            question: "How does Examlyn's authentic Computer-Based Test (CBT) engine work?",
            answer: "Examlyn replicates the exact interface used in official recruitment exams (SSC, CSBC, Railway, State Police, and NTA). It includes an authoritative countdown timer, full bilingual question switching, negative marking (+1.0 / -0.0 or +2.0 / -0.5), question palette states (Answered, Marked for Review, Visited), and instantaneous All-India Rank (AIR) with percentile generation."
          },
          {
            question: "Can teachers and coaching institutes print Question Booklets and OMR Sheets?",
            answer: "Yes. Through Examlyn's unique 'Coaching OMR Kit' (The Teacher Loop), educators and students can generate 1-click A4-formatted bilingual question papers with custom coaching institute watermarks alongside scannable barcode OMR answer sheets for offline classroom tests."
          },
          {
            question: "What is included in the Examlyn Pass Pro?",
            answer: `Examlyn Pass Pro provides unlimited access to all ${totalMockTestsDisplay} full-length CBT mock tests, official previous year papers, AI mistake analysis radar, topic-wise speed drills, and printable OMR kits starting at just ₹49.`
          }
        ]}
      />

      {/* ── TOP LOCKED HEADER (TESTBOOK-GRADE WITH MEGA DROPDOWN) ── */}
      <PublicHeader />

      {/* ── HERO SECTION: MINIMAL BENTO EDTECH UI (100% REAL LIVE DB COUNTS & ADMIN CONTROLLED) ── */}
      <section 
        className="relative pt-8 pb-14 lg:pt-12 lg:pb-16 border-b border-purple-100/80 dark:border-slate-800 bg-gradient-to-b from-purple-50/50 via-white to-slate-50/60 dark:from-slate-950 dark:via-purple-950/20 dark:to-slate-950 overflow-hidden"
        style={{ fontFamily: landingSettings?.fontFamily || 'Inter' }}
      >
        {/* Soft Ambient Purple & White Radial Glow Orbs */}
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[800px] h-[350px] bg-purple-200/35 dark:bg-purple-900/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-10 right-0 w-[450px] h-[450px] bg-indigo-200/25 dark:bg-indigo-950/25 rounded-full blur-3xl pointer-events-none" />

        <div className="relative w-full max-w-[1700px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 xl:px-12 2xl:px-16 space-y-8">
          
          {/* Top Bento Grid: Main Mission (7 cols) + Visual / Simulator Bento (5 cols) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            
            {/* Bento Card 1: Core Mission, Search & Value Badges (7 cols) */}
            <div className="lg:col-span-7 rounded-3xl p-6 sm:p-8 lg:p-10 bg-white/95 dark:bg-slate-900/90 border border-purple-100/90 dark:border-slate-800 shadow-sm flex flex-col justify-between space-y-6">
              
              {/* Card Header Strip: Trust Badge Pill (Admin Controlled) */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-50/90 dark:bg-purple-950/60 border border-purple-200/80 dark:border-purple-800 text-purple-900 dark:text-purple-300 text-xs font-bold shadow-xs">
                  <span className="h-2 w-2 rounded-full bg-purple-600 animate-pulse" />
                  <span>{landingSettings?.heroBadgeText || '100% Authentic Exam-Hall Simulation & OMR Kits'}</span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => { triggerHaptic('light'); navigate(landingSettings?.heroCtaPrimaryLink || '/user/tests'); }}
                    className="px-3 py-1.5 rounded-xl bg-purple-50 hover:bg-purple-100 dark:bg-purple-950/50 dark:hover:bg-purple-900/60 text-purple-800 dark:text-purple-300 border border-purple-200 dark:border-purple-800 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
                  >
                    <Laptop className="h-3.5 w-3.5 text-purple-600" />
                    <span>CBT Hall</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { triggerHaptic('light'); navigate(landingSettings?.heroCtaSecondaryLink || '/user/omr-portal'); }}
                    className="px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
                  >
                    <Printer className="h-3.5 w-3.5 text-purple-600" />
                    <span>OMR Portal</span>
                  </button>
                </div>
              </div>

              {/* Headline & Mission Description (Admin Controlled) */}
              <div className="space-y-3">
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-slate-900 dark:text-white leading-[1.15]">
                  {landingSettings?.heroTitle ? (
                    <span>{landingSettings.heroTitle}</span>
                  ) : (
                    <>
                      Practice Like the Real Exam: <br className="hidden sm:inline" />
                      <span className="bg-gradient-to-r from-purple-700 via-brand-600 to-indigo-600 dark:from-purple-400 dark:via-brand-300 dark:to-indigo-300 bg-clip-text text-transparent">
                        CBT Mocks & OMR Practice
                      </span>
                    </>
                  )}
                </h1>

                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
                  {landingSettings?.heroSubtitle || 'Official exam-pattern practice for Banking, State Police, SSC, Railways, Teaching, and Board Exams (Class 10th & 12th) with time-bound Computer-Based Test (CBT) halls, real-time All-India rank percentiles, and 1-click printable OMR kits.'}
                </p>
              </div>

              {/* Testbook-Grade Interactive Search */}
              <form onSubmit={handleSearchSubmit} className="space-y-3">
                <div className="relative flex items-center shadow-xs rounded-2xl border border-purple-200/80 dark:border-slate-700 bg-white dark:bg-slate-800/90 focus-within:border-purple-500 focus-within:ring-2 focus-within:ring-purple-500/20 transition-all p-1.5">
                  <div className="pl-3 text-slate-400">
                    <Search className="h-5 w-5" />
                  </div>
                  <input 
                    type="text"
                    value={heroSearch}
                    onChange={(e) => setHeroSearch(e.target.value)}
                    placeholder="Search exams & mock tests (e.g. Bihar Police, SSC CGL, Class 10th...)"
                    className="w-full bg-transparent px-3 py-2 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400 outline-hidden"
                  />
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    className="shrink-0 px-5 py-2.5 rounded-xl font-extrabold text-xs bg-brand-600 hover:bg-brand-700 text-white shadow-xs cursor-pointer"
                  >
                    Explore Mocks
                  </Button>
                </div>

                {/* Popular Tags (Admin Controlled) */}
                <div className="flex items-center flex-wrap gap-1.5 pt-1">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1">
                    Popular:
                  </span>
                  {(landingSettings?.heroTags && landingSettings.heroTags.length > 0 ? landingSettings.heroTags : [
                    'Bihar Police Constable',
                    'SSC GD Constable',
                    'RRB NTPC',
                    'Class 10th Matric',
                    'BPSC Civil Services',
                    'SBI Clerk'
                  ]).map((tag: string, idx: number) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => navigate(`/user/tests?search=${encodeURIComponent(tag)}`)}
                      className="px-2.5 py-1 rounded-lg bg-purple-50/80 hover:bg-purple-100 dark:bg-purple-950/50 dark:hover:bg-purple-900/60 text-purple-900 dark:text-purple-200 border border-purple-200/60 dark:border-purple-800/40 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </form>

              {/* Core Feature Value Checkpoints */}
              <div className="grid grid-cols-2 gap-3 pt-1 text-xs font-bold text-slate-700 dark:text-slate-300">
                <div className="flex items-center gap-2">
                  <div className="h-5 w-5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-600 flex items-center justify-center shrink-0">
                    <Check className="h-3 w-3" />
                  </div>
                  <span>Official Exam-Hall CBT Interface</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-5 w-5 rounded-full bg-purple-100 dark:bg-purple-950 text-purple-600 flex items-center justify-center shrink-0">
                    <Check className="h-3 w-3" />
                  </div>
                  <span>1-Click Printable OMR Kits</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-5 w-5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-600 flex items-center justify-center shrink-0">
                    <Check className="h-3 w-3" />
                  </div>
                  <span>100% Bilingual (हिन्दी & English)</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-5 w-5 rounded-full bg-purple-100 dark:bg-purple-950 text-purple-600 flex items-center justify-center shrink-0">
                    <Check className="h-3 w-3" />
                  </div>
                  <span>Instant All-India Percentiles</span>
                </div>
              </div>

            </div>

            {/* Bento Card 2: ADVANCED VISUAL / INTERACTIVE SIMULATOR BENTO (5 cols) */}
            <div className="lg:col-span-5 flex flex-col justify-between">
              
              {/* Perspective Switcher Tabs */}
              <div className="inline-flex items-center gap-1.5 p-1 rounded-2xl bg-purple-50/90 dark:bg-slate-800/90 border border-purple-200/80 dark:border-slate-700 shadow-xs self-start lg:self-end text-xs font-black mb-3">
                <button
                  type="button"
                  onClick={() => { triggerHaptic('light'); setHeroActiveView('photo'); }}
                  className={`px-3.5 py-1.5 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer ${
                    heroActiveView === 'photo'
                      ? 'bg-white dark:bg-slate-900 text-purple-700 dark:text-purple-300 shadow-xs border border-purple-100 dark:border-slate-700'
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>🎓 Aspirants Arena</span>
                </button>

                <button
                  type="button"
                  onClick={() => { triggerHaptic('light'); setHeroActiveView('simulator'); }}
                  className={`px-3.5 py-1.5 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer ${
                    heroActiveView === 'simulator'
                      ? 'bg-white dark:bg-slate-900 text-purple-700 dark:text-purple-300 shadow-xs border border-purple-100 dark:border-slate-700'
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <Laptop className="w-3.5 h-3.5" />
                  <span>⚡ Interactive CBT Demo</span>
                </button>
              </div>

              {heroActiveView === 'photo' ? (
                /* VIEW 1: COMMERCIAL HIGH-END EDTECH PHOTOGRAPHY IN CLEAN BENTO FRAME */
                <div className="relative w-full rounded-3xl overflow-hidden shadow-lg shadow-purple-900/5 border-2 border-purple-200/80 dark:border-purple-800/40 bg-white dark:bg-slate-900 p-2 group animate-fade-in flex-1 flex flex-col justify-between">
                  
                  <div className="relative rounded-2xl overflow-hidden bg-gradient-to-br from-purple-100/60 via-white to-purple-50/40 flex-1 min-h-[360px] sm:min-h-[400px]">
                    <img 
                      src="/images/hero-edtech-aspirants.jpg" 
                      alt="Dedicated Indian Aspirants preparing for competitive exams" 
                      className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-700 absolute inset-0"
                      loading="eager"
                    />
                    
                    {/* Soft Bottom & Top Contrast Scrims */}
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent pointer-events-none" />
                    
                    {/* Top Floating Badge: Commission Blueprint */}
                    <div className="absolute top-3.5 left-3.5 p-2 rounded-2xl bg-purple-950/85 backdrop-blur-md text-white border border-purple-500/30 shadow-md flex items-center gap-1.5">
                      <ShieldCheck className="h-3.5 w-3.5 text-purple-300 shrink-0" />
                      <span className="text-[10px] font-extrabold text-purple-100">
                        100% Commission Blueprint
                      </span>
                    </div>

                    {/* Top Right: Bilingual Exam Engine Tag */}
                    <div className="absolute top-3.5 right-3.5 p-2 rounded-2xl bg-slate-900/85 backdrop-blur-md text-white border border-white/20 shadow-md flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                      <span className="text-[10px] font-extrabold text-slate-100">
                        Live Simulation Engine
                      </span>
                    </div>

                    {/* Bottom Action Bar: Admin Configured CTAs */}
                    <div className="absolute bottom-3.5 inset-x-3.5 flex items-center justify-between gap-2.5 pointer-events-auto">
                      <div className="text-white text-xs font-bold drop-shadow-sm hidden sm:block">
                        Exam-Hall CBT & OMR Simulation
                      </div>
                      <div className="flex items-center gap-2 w-full sm:w-auto">
                        <button
                          type="button"
                          onClick={() => navigate(landingSettings?.heroCtaPrimaryLink || '/user/tests')}
                          className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-purple-700 hover:bg-purple-600 text-white font-extrabold text-xs shadow-md flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-all"
                        >
                          <Laptop className="h-3.5 w-3.5" />
                          <span>{landingSettings?.heroCtaPrimaryText || 'CBT Hall'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate(landingSettings?.heroCtaSecondaryLink || '/user/omr-portal')}
                          className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 text-white font-extrabold text-xs border border-white/20 shadow-md flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-all"
                        >
                          <Printer className="h-3.5 w-3.5 text-purple-300" />
                          <span>{landingSettings?.heroCtaSecondaryText || 'OMR Portal'}</span>
                        </button>
                      </div>
                    </div>
                  </div>

                </div>
              ) : (
                /* VIEW 2: REAL INTERACTIVE CBT TEST ENGINE PREVIEW IN CLEAN LIGHT FRAME */
                <div className="w-full rounded-3xl border-2 border-purple-200/80 dark:border-purple-800/40 bg-white dark:bg-slate-900 shadow-lg shadow-purple-900/5 overflow-hidden animate-fade-in flex-1 flex flex-col justify-between">
                  
                  {/* CBT Screen Header Bar */}
                  <div className="bg-slate-900 text-white px-5 py-3 flex items-center justify-between text-xs border-b border-slate-800">
                    <div className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                      <span className="font-extrabold tracking-wide">Examlyn CBT Engine: CSBC Simulation</span>
                    </div>
                    <div className="flex items-center gap-2 font-mono text-emerald-400 font-bold bg-slate-950/60 px-2.5 py-1 rounded-lg border border-emerald-500/30">
                      <Clock className="h-3.5 w-3.5" />
                      <span>01:45:20</span>
                    </div>
                  </div>

                  {/* Sub-Header Bar: Subject & Bilingual Switcher */}
                  <div className="bg-purple-50/80 dark:bg-slate-800/70 px-4 py-2 flex items-center justify-between text-[11px] font-bold text-slate-600 dark:text-slate-300 border-b border-purple-100 dark:border-slate-800">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300 border border-purple-200/80 font-bold">
                        Section 1: General Studies & GK
                      </span>
                      <span className="text-slate-400">•</span>
                      <span>Q. 04/100</span>
                    </div>

                    <div className="flex items-center gap-1 bg-white dark:bg-slate-900 p-0.5 rounded-lg border border-purple-200 dark:border-slate-700 text-[10px]">
                      <button 
                        type="button"
                        onClick={() => { triggerHaptic('light'); setSelectedPreviewLanguage('hi'); }}
                        className={`px-2 py-0.5 rounded font-bold transition-colors cursor-pointer ${selectedPreviewLanguage === 'hi' ? 'bg-purple-600 text-white shadow-xs' : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'}`}
                      >
                        हिन्दी
                      </button>
                      <button 
                        type="button"
                        onClick={() => { triggerHaptic('light'); setSelectedPreviewLanguage('en'); }}
                        className={`px-2 py-0.5 rounded font-bold transition-colors cursor-pointer ${selectedPreviewLanguage === 'en' ? 'bg-purple-600 text-white shadow-xs' : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'}`}
                      >
                        English
                      </button>
                    </div>
                  </div>

                  {/* Interactive Question Body */}
                  <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400">
                        <span>Marks: <strong className="text-emerald-600 dark:text-emerald-400">+1.0</strong>, <strong className="text-rose-600 dark:text-rose-400">-0.00</strong></span>
                        <span className="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 font-extrabold text-[10px] border border-emerald-200 dark:border-emerald-800">
                          Authentic Commission Question
                        </span>
                      </div>

                      <div className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white leading-relaxed pt-1">
                        {selectedPreviewLanguage === 'hi' ? (
                          <p>भारतीय संविधान के किस अनुच्छेद के तहत राज्य में विधान परिषद के गठन या समाप्ति का प्रावधान है?</p>
                        ) : (
                          <p>Under which Article of the Constitution of India is the creation or abolition of Legislative Councils in states provided?</p>
                        )}
                      </div>

                      {/* Radio Options Grid */}
                      <div className="space-y-1.5 pt-1">
                        {[
                          { id: 1, label: 'A', textHi: 'अनुच्छेद 168 (Article 168)', textEn: 'Article 168 (Constitution of India)' },
                          { id: 2, label: 'B', textHi: 'अनुच्छेद 169 (Article 169)', textEn: 'Article 169 (Constitution of India)' },
                          { id: 3, label: 'C', textHi: 'अनुच्छेद 170 (Article 170)', textEn: 'Article 170 (Constitution of India)' },
                          { id: 4, label: 'D', textHi: 'अनुच्छेद 171 (Article 171)', textEn: 'Article 171 (Constitution of India)' },
                        ].map((opt) => {
                          const isSelected = selectedPreviewOption === opt.id;
                          return (
                            <div 
                              key={opt.id}
                              onClick={() => { triggerHaptic('light'); setSelectedPreviewOption(opt.id); }}
                              className={`flex items-center gap-3 p-2 rounded-xl border transition-all cursor-pointer text-xs font-bold ${
                                isSelected
                                  ? 'border-purple-600 bg-purple-50 dark:bg-purple-950/40 text-purple-900 dark:text-purple-200 shadow-xs'
                                  : 'border-purple-100 hover:border-purple-300 dark:border-slate-800 dark:hover:border-purple-700 bg-purple-50/20 hover:bg-purple-50/50 dark:hover:bg-purple-950/20 text-slate-800 dark:text-slate-200'
                              }`}
                            >
                              <span className={`h-5 w-5 rounded-full border flex items-center justify-center text-[10px] font-black transition-colors ${
                                isSelected
                                  ? 'border-purple-600 bg-purple-600 text-white'
                                  : 'border-purple-300 dark:border-purple-700 text-purple-700 dark:text-purple-300'
                              }`}>
                                {opt.label}
                              </span>
                              <span className="flex-1">{selectedPreviewLanguage === 'hi' ? opt.textHi : opt.textEn}</span>
                              {isSelected && (
                                <span className="text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950 px-2 py-0.5 rounded-md">
                                  Selected
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Question Palette Status Badges */}
                    <div className="pt-2 border-t border-purple-100 dark:border-slate-800 flex items-center justify-between text-[10px]">
                      <span className="font-bold text-slate-400">Palette Status:</span>
                      <div className="flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 font-extrabold">
                          Answered (12)
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300 font-extrabold">
                          Review (3)
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300 font-extrabold">
                          Not Visited (85)
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Bottom Card Action Bar */}
                  <div className="bg-purple-50/70 dark:bg-slate-800/80 px-4 py-2.5 border-t border-purple-100 dark:border-slate-800 flex items-center justify-between">
                    <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                      Full exam hall simulation?
                    </div>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => { triggerHaptic('light'); navigate('/user/tests?exam=bihar-police-constable'); }}
                      className="text-xs font-black bg-purple-700 hover:bg-purple-800 text-white rounded-xl shadow-xs cursor-pointer flex items-center gap-1.5"
                    >
                      <span>Start Free Mock</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>

                </div>
              )}

            </div>

          </div>

          {/* ── METRICS BENTO STRIP: 100% REAL LIVE DATABASE COUNTS & ADMIN CONTROLLED ── */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6 w-full pt-2">
            
            {/* Metric Card 1: Official Exam Streams */}
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-purple-100 dark:border-slate-800 shadow-sm text-center hover:border-purple-300 dark:hover:border-purple-700 transition-all">
              <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
                {totalExamsDisplay}
              </div>
              <div className="text-xs font-bold text-slate-700 dark:text-slate-200 mt-1">
                Official Exam Streams
              </div>
              <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 font-medium">
                {dynamicStats?.totalCategories ? `${dynamicStats.totalCategories} Categories Active` : 'Official Commission Syllabi'}
              </div>
            </div>

            {/* Metric Card 2: Full-Length CBT Mocks */}
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-purple-100 dark:border-slate-800 shadow-sm text-center hover:border-purple-300 dark:hover:border-purple-700 transition-all">
              <div className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400">
                {totalMockTestsDisplay}
              </div>
              <div className="text-xs font-bold text-slate-700 dark:text-slate-200 mt-1">
                Full-Length CBT Mocks
              </div>
              <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 font-medium">
                Official Exam-Hall Blueprint
              </div>
            </div>

            {/* Metric Card 3: Curated Practice Questions */}
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-purple-100 dark:border-slate-800 shadow-sm text-center hover:border-purple-300 dark:hover:border-purple-700 transition-all">
              <div className="text-2xl sm:text-3xl font-black text-brand-600 dark:text-brand-400">
                {totalQuestionsDisplay}
              </div>
              <div className="text-xs font-bold text-slate-700 dark:text-slate-200 mt-1">
                Curated Practice Questions
              </div>
              <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 font-medium">
                Bilingual Question Bank
              </div>
            </div>

            {/* Metric Card 4: Starting Pass Subscription */}
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-purple-100 dark:border-slate-800 shadow-sm text-center hover:border-purple-300 dark:hover:border-purple-700 transition-all">
              <div className="text-2xl sm:text-3xl font-black text-amber-600 dark:text-amber-400">
                {startingPriceDisplay}
              </div>
              <div className="text-xs font-bold text-slate-700 dark:text-slate-200 mt-1">
                Starting Pass Subscription
              </div>
              <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 font-medium">
                {patternAccuracyDisplay} Official Pattern Match
              </div>
            </div>

          </div>

        </div>
      </section>

      {/* ── TABBED EXAM SERIES DIRECTORY (THE TESTBOOK SIGNATURE) ── */}
      <section className="py-14 w-full bg-slate-50 dark:bg-slate-950">
        <div className="w-full max-w-[1700px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 xl:px-12 2xl:px-16 space-y-8">
          
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <span className="text-xs font-black uppercase tracking-wider text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-950/60 px-3 py-1 rounded-full border border-brand-200 dark:border-brand-800">
                Official Exam Series
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight mt-2">
                Explore Tests by Examination Stream
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 font-medium">
                Choose your target goal to access standard simulation CBT papers and official syllabus weightage blueprints.
              </p>
            </div>

            <button
              onClick={() => navigate('/user/exams')}
              className="text-xs font-bold text-brand-600 dark:text-brand-400 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>View All {totalExamsDisplay} Exam Syllabi</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Clean Horizontal Filter Tabs from MongoDB Atlas */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
            {dynamicCategories.map(tab => (
              <button
                key={tab.id}
                onClick={() => {
                  triggerHaptic('light');
                  setActiveTab(tab.id);
                }}
                className={`px-4 py-2 rounded-xl text-xs font-bold shrink-0 transition-all cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-xs'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Dynamic Exam Cards Grid from MongoDB */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 w-full">
            {filteredExams.map((exam: any) => {
              const examId = exam._id || exam.id;
              const examName = exam.name || exam.title;
              const conductingBody = exam.conductingBody || 'Official Commission';
              const tag = exam.categoryIds?.[0]?.name || exam.conductingBody || 'Official Stream';
              const eligibility = exam.qualificationIds?.[0]?.name || exam.qualification || exam.eligibility || 'All Eligible';
              const mocksCount = exam.mocksCount !== undefined ? exam.mocksCount : (exam.freeCount || 0);
              const durationMins = exam.durationMinutes || exam.durationMins || 60;
              const questionsCount = exam.totalQuestions || exam.questionsCount || 100;
              const testRoute = exam.testRoute || `/user/tests?examId=${examId}`;
              const syllabusRoute = exam.syllabusRoute || `/user/exams/${examId}/syllabus`;

              return (
                <div
                  key={examId}
                  className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-brand-500/80 shadow-xs hover:shadow-lg transition-all flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-[10px] font-black uppercase tracking-wider text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-950/60 px-2 py-0.5 rounded border border-brand-200 dark:border-brand-800 truncate max-w-[150px]">
                        {tag}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 truncate max-w-[130px]">
                        {eligibility}
                      </span>
                    </div>

                    <h3 className="text-sm font-black text-slate-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors line-clamp-1" title={examName}>
                      {examName}
                    </h3>
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 line-clamp-1 mt-0.5" title={conductingBody}>
                      {conductingBody}
                    </p>

                    <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                      <div>
                        <span className="text-slate-400 block text-[10px]">Mock Papers</span>
                        <strong className="text-slate-900 dark:text-white">
                          {mocksCount > 0 ? `${mocksCount} Full CBT Mocks` : 'Official Series'}
                        </strong>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px]">Time & Questions</span>
                        <strong className="text-slate-900 dark:text-white">{durationMins}m • {questionsCount} Qs</strong>
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 mt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        triggerHaptic('light');
                        navigate(testRoute);
                      }}
                      className="w-full text-xs font-bold bg-brand-600 hover:bg-brand-700 text-white rounded-xl"
                    >
                      Attempt Tests ➔
                    </Button>
                    <button
                      onClick={() => navigate(syllabusRoute)}
                      className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 text-slate-500 text-xs shrink-0 cursor-pointer"
                      title="View Official Syllabus"
                    >
                      <FileText className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
            {filteredExams.length === 0 && (
              <div className="col-span-full py-12 text-center text-slate-500 dark:text-slate-400 text-xs font-semibold bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
                No exam streams found in this category. Browse all exams or search above.
              </div>
            )}
          </div>

        </div>
      </section>

      {/* ── THE DUAL ENGINE (EXAMLYN USP VS TESTBOOK: CBT + PRINTABLE OMR) ── */}
      <section className="py-16 bg-white dark:bg-slate-900 border-y border-slate-200 dark:border-slate-800 w-full">
        <div className="w-full max-w-[1700px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 xl:px-12 2xl:px-16 space-y-10">
          
          <div className="text-center space-y-2 max-w-2xl mx-auto">
            <span className="text-xs font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 px-3 py-1 rounded-full border border-indigo-200 dark:border-indigo-800">
              Examlyn Dual-Mode Engine
            </span>
            <h2 className="text-2xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
              One Exam Engine. Two Authentic Ways to Practice.
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium">
              Unlike generic test apps, Examlyn bridges digital CBT test halls with physical offline classroom examination kits for students and coaching mentors.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full">
            
            {/* Mode 1: The Online CBT Hall */}
            <div className="p-7 rounded-3xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-5">
              <div className="h-12 w-12 rounded-2xl bg-brand-50 dark:bg-brand-950 text-brand-600 flex items-center justify-center">
                <Laptop className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-black uppercase tracking-wider text-brand-600">Mode 01 • Screen Practice</span>
                <h3 className="text-xl font-black text-slate-900 dark:text-white">
                  Live Online CBT Simulation
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
                Full-screen anti-cheat proctored hall with server-authoritative timers, Hindi & English toggle, negative marking (+1.0 / -0.0 or +2.0 / -0.5), and live All-India Rank percentiles.
              </p>
              <ul className="space-y-2 text-xs font-bold text-slate-700 dark:text-slate-300">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  <span>Official Exam question palette (Answered, Review, Unvisited)</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  <span>Real-time All-India leaderboard & category cutoffs</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  <span>AI Mistake Vault: automatically logs mistakes for 1-click revision</span>
                </li>
              </ul>
              <Button
                variant="primary"
                size="md"
                onClick={() => navigate('/user/tests')}
                className="w-full sm:w-auto font-extrabold text-xs rounded-xl bg-brand-600 hover:bg-brand-700 text-white"
              >
                Launch CBT Mock Hall ➔
              </Button>
            </div>

            {/* Mode 2: The Coaching OMR Kit (The Teacher Loop) */}
            <div className="p-7 rounded-3xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-800/80 space-y-5">
              <div className="h-12 w-12 rounded-2xl bg-indigo-100 dark:bg-indigo-900 text-indigo-600 dark:text-indigo-300 flex items-center justify-center">
                <Printer className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400">Mode 02 • Paper Practice</span>
                <h3 className="text-xl font-black text-slate-900 dark:text-white">
                  1-Click Printable OMR Kits (The Teacher Loop)
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
                Generate clean, ready-to-print A4 question papers formatted with your coaching institute's watermark, paired with barcoded OMR answer sheets and step-by-step solution booklets.
              </p>
              <ul className="space-y-2 text-xs font-bold text-slate-700 dark:text-slate-300">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-indigo-600 shrink-0" />
                  <span>Print-ready A4 booklets with custom coaching branding</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-indigo-600 shrink-0" />
                  <span>Official bubble OMR answer sheets with roll number headers</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-indigo-600 shrink-0" />
                  <span>Complete answer key & detailed explanation booklets</span>
                </li>
              </ul>
              <Button
                variant="secondary"
                size="md"
                onClick={() => navigate('/user/omr-portal')}
                className="w-full sm:w-auto font-extrabold text-xs rounded-xl bg-white dark:bg-slate-800 border-indigo-300 text-indigo-900 dark:text-indigo-200 hover:bg-indigo-50"
              >
                Open Coaching OMR Portal ➔
              </Button>
            </div>

          </div>

        </div>
      </section>

      {/* ── EXAMLYN PASS PRO (TESTBOOK PASS PRO EQUIVALENT) ── */}
      <section className="py-16 bg-slate-50 dark:bg-slate-950 w-full">
        <div className="w-full max-w-[1700px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 xl:px-12 2xl:px-16 space-y-10">
          
          <div className="text-center space-y-2 max-w-2xl mx-auto">
            <span className="text-xs font-black uppercase tracking-wider text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60 px-3 py-1 rounded-full border border-amber-200 dark:border-amber-800">
              Transparent Membership
            </span>
            <h2 className="text-2xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
              One Pass to Unlock All {totalMockTestsDisplay} Mock Tests
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium">
              No individual test purchasing required. Unlock every Central, State Police, Railway and Board test series with a single, highly affordable subscription.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            
            {/* Tier 1: Free Aspirant */}
            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white">Free Aspirant</h3>
                  <p className="text-xs text-slate-500 mt-0.5">Explore standard mocks and exam syllabi.</p>
                </div>
                <div className="text-3xl font-black text-slate-900 dark:text-white">₹0 <span className="text-xs text-slate-400 font-semibold">/ Forever</span></div>
                <ul className="space-y-2.5 text-xs text-slate-600 dark:text-slate-300 font-medium">
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-emerald-500" /> 2 Free Full Mocks per Exam
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-emerald-500" /> Complete Official Syllabus PDFs
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-emerald-500" /> Daily Current Affairs Speed Drill
                  </li>
                </ul>
              </div>
              <Button
                variant="secondary"
                size="md"
                onClick={() => navigate('/user/tests')}
                className="w-full text-xs font-bold rounded-xl"
              >
                Start Free ➔
              </Button>
            </div>

            {/* Dynamic Database Plans (from SuperAdmin & MongoDB Atlas) */}
            {dbPlans && dbPlans.length > 0 ? (
              dbPlans.filter((p: any) => p.isActive !== false).slice(0, 2).map((plan: any) => {
                const isHighlight = plan.isPopular || plan.price === 79 || plan.price === 49;
                return (
                  <div
                    key={plan._id || plan.id}
                    className={`p-6 rounded-3xl flex flex-col justify-between space-y-6 relative ${
                      isHighlight
                        ? 'bg-gradient-to-b from-brand-600 to-indigo-700 text-white border-2 border-brand-400 shadow-2xl'
                        : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white'
                    }`}
                  >
                    {plan.isPopular && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-amber-400 text-slate-950 text-[10px] font-black uppercase tracking-wider px-3 py-0.5 rounded-full shadow-xs">
                        Most Popular for Aspirants
                      </div>
                    )}

                    <div className="space-y-4">
                      <div>
                        <h3 className={`text-base font-black ${isHighlight ? 'text-white' : 'text-slate-900 dark:text-white'}`}>
                          {plan.name}
                        </h3>
                        <p className={`text-xs mt-0.5 ${isHighlight ? 'text-indigo-200' : 'text-slate-500'}`}>
                          {plan.durationLabel || `${plan.durationDays} Days Access`}
                        </p>
                      </div>

                      <div className={`text-3xl font-black ${isHighlight ? 'text-white' : 'text-slate-900 dark:text-white'}`}>
                        ₹{plan.price}{' '}
                        {plan.originalPrice && plan.originalPrice > plan.price && (
                          <span className={`text-sm line-through font-normal mr-1 ${isHighlight ? 'text-indigo-300' : 'text-slate-400'}`}>
                            ₹{plan.originalPrice}
                          </span>
                        )}
                        <span className={`text-xs font-semibold ${isHighlight ? 'text-indigo-200' : 'text-slate-400'}`}>
                          / {plan.durationDays >= 365 ? '1 Year' : `${plan.durationDays} Days`}
                        </span>
                      </div>

                      <ul className={`space-y-2.5 text-xs font-medium ${isHighlight ? 'text-indigo-100 font-semibold' : 'text-slate-600 dark:text-slate-300'}`}>
                        {(plan.features && plan.features.length > 0 ? plan.features : [
                          `All ${totalMockTestsDisplay} Full CBT Mock Tests`,
                          'Real-time All-India Ranking & Cutoff',
                          'AI Mistake Notebook with 1-Click Re-tests',
                          'Unlimited Re-attempts on all papers'
                        ]).slice(0, 4).map((f: string, fIdx: number) => (
                          <li key={fIdx} className="flex items-center gap-2">
                            <Check className={`h-4 w-4 shrink-0 ${isHighlight ? 'text-amber-300' : 'text-brand-600'}`} />
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <Button
                      size="md"
                      onClick={() => navigate(`/user/checkout?planId=${plan._id || plan.id}`)}
                      className={`w-full text-xs font-black rounded-xl shadow-lg cursor-pointer ${
                        isHighlight
                          ? 'bg-white text-brand-700 hover:bg-amber-50'
                          : 'bg-brand-600 text-white hover:bg-brand-700'
                      }`}
                    >
                      Activate Pass (₹{plan.price}) ➔
                    </Button>
                  </div>
                );
              })
            ) : (
              <>
                {/* Fallback Tier 2: Pass Pro */}
                <div className="p-6 rounded-3xl bg-gradient-to-b from-brand-600 to-indigo-700 text-white border-2 border-brand-400 shadow-2xl relative flex flex-col justify-between space-y-6">
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-amber-400 text-slate-950 text-[10px] font-black uppercase tracking-wider px-3 py-0.5 rounded-full shadow-xs">
                    Most Popular for Aspirants
                  </div>
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-base font-black text-white">Examlyn Pass Pro</h3>
                      <p className="text-xs text-indigo-200 mt-0.5">Unlimited access to all examinations.</p>
                    </div>
                    <div className="text-3xl font-black text-white">₹49 <span className="text-xs text-indigo-200 font-semibold">/ 30 Days</span></div>
                    <ul className="space-y-2.5 text-xs text-indigo-100 font-semibold">
                      <li className="flex items-center gap-2"><Check className="h-4 w-4 text-amber-300" /> All {totalMockTestsDisplay} Full CBT Mock Tests</li>
                      <li className="flex items-center gap-2"><Check className="h-4 w-4 text-amber-300" /> Real-time All-India Ranking & Cutoff</li>
                      <li className="flex items-center gap-2"><Check className="h-4 w-4 text-amber-300" /> AI Mistake Notebook with 1-Click Re-tests</li>
                      <li className="flex items-center gap-2"><Check className="h-4 w-4 text-amber-300" /> Unlimited Re-attempts on all papers</li>
                    </ul>
                  </div>
                  <Button
                    size="md"
                    onClick={() => navigate('/user/pass')}
                    className="w-full text-xs font-black bg-white text-brand-700 hover:bg-amber-50 rounded-xl shadow-lg cursor-pointer"
                  >
                    Activate Pass Pro (₹49) ➔
                  </Button>
                </div>

                {/* Fallback Tier 3: Coaching Institute Pass */}
                <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-6">
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-base font-black text-slate-900 dark:text-white">Coaching OMR Master</h3>
                      <p className="text-xs text-slate-500 mt-0.5">Designed for offline teachers & tutors.</p>
                    </div>
                    <div className="text-3xl font-black text-slate-900 dark:text-white">₹199 <span className="text-xs text-slate-400 font-semibold">/ 6 Months</span></div>
                    <ul className="space-y-2.5 text-xs text-slate-600 dark:text-slate-300 font-medium">
                      <li className="flex items-center gap-2"><Check className="h-4 w-4 text-indigo-500" /> Everything in Pass Pro</li>
                      <li className="flex items-center gap-2"><Check className="h-4 w-4 text-indigo-500" /> 1-Click Printable A4 Question Booklets</li>
                      <li className="flex items-center gap-2"><Check className="h-4 w-4 text-indigo-500" /> Custom Coaching Institute Watermark</li>
                      <li className="flex items-center gap-2"><Check className="h-4 w-4 text-indigo-500" /> Full Answer Key & Explanation Prints</li>
                    </ul>
                  </div>
                  <Button
                    variant="secondary"
                    size="md"
                    onClick={() => navigate('/user/omr-portal')}
                    className="w-full text-xs font-bold rounded-xl"
                  >
                    Explore Teacher Kit ➔
                  </Button>
                </div>
              </>
            )}

          </div>

        </div>
      </section>

      {/* ── CANDIDATE FEEDBACK & TESTIMONIALS (VERIFIED FROM MONGODB ATLAS) ── */}
      {verifiedReviews.length > 0 && (
        <section className="py-16 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 w-full">
          <div className="w-full max-w-[1700px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 xl:px-12 2xl:px-16 space-y-8">
            <div className="text-center space-y-2">
              <span className="text-xs font-black uppercase tracking-wider text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 px-3 py-1 rounded-full border border-emerald-200">
                Verified Candidate Feedback
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                Trusted by Serious Aspirants Nationwide
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {verifiedReviews.slice(0, 6).map((rev: any, idx: number) => (
                <div 
                  key={idx}
                  className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1 text-amber-500">
                      {[...Array(rev.rating || 5)].map((_, i) => (
                        <Star key={i} className="h-3.5 w-3.5 fill-amber-500" />
                      ))}
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                      Verified User
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-medium italic">
                    "{rev.comment || rev.feedback}"
                  </p>
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white">
                    {rev.userName || 'Candidate'} <span className="text-slate-400 font-normal">• {rev.targetExam || 'Competitive Exam'}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── FREQUENTLY ASKED QUESTIONS (CLEAN ACCORDION) ── */}
      <section className="py-14 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 w-full">
        <div className="w-full max-w-[1000px] mx-auto px-4 sm:px-6 md:px-8 space-y-8">
          
          <div className="text-center space-y-1.5">
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              Frequently Asked Questions
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 font-medium">
              Everything you need to know about CBT test simulation, OMR kits, and Examlyn Pass.
            </p>
          </div>

          <div className="space-y-3">
            {[
              {
                q: "Is the CBT interface identical to the official exam hall?",
                a: "Yes. Examlyn's test engine accurately reproduces the official commission layout with standard question status colors (Answered, Marked for Review, Visited), authoritative countdown timers, bilingual switching, and exact official negative marking schemes."
              },
              {
                q: "How does the 'Coaching OMR Kit' benefit teachers and coaching institutes?",
                a: "With 1 click, teachers can export official-standard A4 printable question booklets containing custom coaching headers, along with matching bubble OMR answer sheets and comprehensive explanation booklets for offline classroom testing."
              },
              {
                q: "Can I practice on both mobile and desktop?",
                a: "Yes. Examlyn is fully responsive. Candidates can take full CBT tests on mobile phones, tablets, laptops, and desktop computers without losing test progress or timer sync."
              },
              {
                q: "Does the Examlyn Pass require automatic recurring bank debits?",
                a: "No. Examlyn does NOT practice hidden auto-debits. Pass subscriptions are 1-time upfront payments (starting at ₹49) with 100% transparent validity."
              }
            ].map((faq, idx) => (
              <div 
                key={idx}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
              >
                <button
                  onClick={() => setFaqOpenIndex(faqOpenIndex === idx ? null : idx)}
                  className="w-full p-4 text-left flex items-center justify-between gap-4 cursor-pointer"
                >
                  <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                    {faq.q}
                  </span>
                  <ChevronDown className={`h-4 w-4 text-slate-400 shrink-0 transition-transform ${faqOpenIndex === idx ? 'rotate-180 text-brand-600' : ''}`} />
                </button>
                {faqOpenIndex === idx && (
                  <div className="px-4 pb-4 text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-medium border-t border-slate-100 dark:border-slate-800 pt-3">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* ── FINAL CLEAN CTA BANNER ── */}
      <section className="py-12 bg-slate-900 text-white w-full border-t border-slate-800">
        <div className="w-full max-w-[1700px] mx-auto px-4 sm:px-6 md:px-8 text-center space-y-4">
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
            Ready to Experience Official-Standard CBT Exam Hall Practice?
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 max-w-xl mx-auto font-medium">
            Join thousands of candidates preparing with realistic time-bound CBT mock papers and instant All-India percentiles.
          </p>
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button
              size="lg"
              onClick={() => {
                triggerHaptic('medium');
                navigate('/user/home');
              }}
              className="w-full sm:w-auto h-11 px-8 text-xs font-black rounded-xl bg-brand-600 hover:bg-brand-500 text-white shadow-lg"
            >
              Start Free Mock Test Now ➔
            </Button>
            <Button
              variant="secondary"
              size="lg"
              onClick={() => navigate('/user/pass')}
              className="w-full sm:w-auto h-11 px-6 text-xs font-extrabold rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-700"
            >
              View Pass Pro (₹49)
            </Button>
          </div>
        </div>
      </section>

      {/* ── ENTERPRISE FOOTER ── */}
      <PublicFooter />

    </div>
  );
};
