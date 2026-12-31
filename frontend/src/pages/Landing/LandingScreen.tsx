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
  Landmark,
  PlayCircle,
  Download,
  Smartphone
} from 'lucide-react';
import { AppDownloadModal } from '../../components/AppDownload/AppDownloadModal';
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
  const [appPopupOpen, setAppPopupOpen] = useState(false);

  const { data: publicIntegrations } = useQuery({
    queryKey: ['public-integrations'],
    queryFn: () => studentApi.getPublicIntegrations(),
    staleTime: 1000 * 60 * 5,
  });

  // Auto-open Play Store-style APK Download Popup once per session on Web visitors
  useEffect(() => {
    const isNative = Boolean((window as any).Capacitor?.isNativePlatform?.());
    const alreadyShown = sessionStorage.getItem('examlyn_apk_popup_shown');
    if (isNative || alreadyShown || publicIntegrations?.showDownloadPopup === false) return;
    const t = setTimeout(() => {
      sessionStorage.setItem('examlyn_apk_popup_shown', '1');
      setAppPopupOpen(true);
    }, 3500);
    return () => clearTimeout(t);
  }, [publicIntegrations?.showDownloadPopup]);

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

  // Dynamic Active Offer Codes from SuperAdmin
  const { data: activeOffers = [] } = useQuery({
    queryKey: ['public-active-offers'],
    queryFn: () => studentApi.getActiveCoupons(),
    staleTime: 1000 * 60 * 2,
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

  // Real database metrics only (no fabricated fallback numbers)
  const totalExamsDisplay = (dynamicStats?.totalExams !== undefined && dynamicStats?.totalExams !== null)
    ? `${dynamicStats.totalExams}+`
    : (dbExams.length > 0 ? `${dbExams.length}` : (landingSettings?.statStreamsCount || '—'));

  const totalMockTestsDisplay = (dynamicStats?.totalMockTests !== undefined && dynamicStats?.totalMockTests !== null)
    ? `${dynamicStats.totalMockTests}+`
    : (landingSettings?.statMocksCount || '—');

  const totalQuestionsDisplay = (dynamicStats?.totalQuestions !== undefined && dynamicStats?.totalQuestions !== null)
    ? `${dynamicStats.totalQuestions}+`
    : '—';

  const startingPriceDisplay = (dynamicStats?.startingPrice !== undefined && dynamicStats?.startingPrice !== null)
    ? `₹${dynamicStats.startingPrice}`
    : (landingSettings?.statPassStartingPrice || '—');

  const patternAccuracyDisplay = landingSettings?.statPatternAccuracy || 'Official pattern';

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
    const list = [{ id: 'all', label: 'All Streams', slug: 'all' }];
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

    return [];
  }, [dbExams, activeTab, dynamicCategories]);

  return (
    <div className="min-h-screen bg-[#F6F8FB] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 flex flex-col font-sans selection:bg-brand-700 selection:text-white w-full antialiased">
      <SeoHead 
        title="Examlyn — Free Mock Tests, Video Classes, Board Important Questions & OMR Sheets"
        description="Free online CBT mock tests, free video classes, free test series, and most important questions for Class 10th, 11th & 12th Boards (Bihar Board BSEB, CBSE, UP Board UPMSP, MP Board MPBSE, Rajasthan Board RBSE), RRB NTPC, SSC CGL, Bihar Police, UP Police & Banking in Hindi and English."
        keywords="free mock test, free video class, free test series, most important questions 10th Bihar Board, most important questions 12th Bihar Board, CBSE 10th 12th sample paper 2027, UP Board model paper 2027, MP Board important questions 2027, Rajasthan Board RBSE model paper 2027, RRB NTPC repeated questions, SSC CGL free mock test, UP Police Bihar Police mock test, Examlyn"
        ogImage="https://www.examlyn.in/images/hero-edtech-aspirants.jpg"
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

      {/* ── HERO SECTION: CLEAN EDITORIAL EDTECH LAYOUT ── */}
      <section 
        className="relative pt-10 pb-14 lg:pt-14 lg:pb-16 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950"
        style={{ fontFamily: landingSettings?.fontFamily || undefined }}
      >
        <div className="relative w-full max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 space-y-10">
          
          {/* Top Grid: Headline & Search (7 cols) + Visual / Simulator (5 cols) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            
            {/* Left Column */}
            <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
              
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold">
                  {landingSettings?.heroBadgeText || "India's Exam Prep & Test Series Platform"}
                </span>
              </div>

              <div className="space-y-4">
                <h1 className="text-3xl sm:text-4xl lg:text-[3rem] font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.12]">
                  {landingSettings?.heroTitle ? (
                    <span>{landingSettings.heroTitle}</span>
                  ) : (
                    <>
                      Mock tests, video batches &amp; printable OMR —{' '}
                      <span className="text-brand-700 dark:text-brand-400">
                        in one simple app
                      </span>
                    </>
                  )}
                </h1>

                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-[58ch]">
                  {landingSettings?.heroSubtitle || 'Built for Class 8th–12th Board students, Police, SSC, Railway, Banking & PSC aspirants, and coaching teachers. Practice real CBT papers in English or Hindi, clear doubts with AI, and print A4 OMR sheets.'}
                </p>

                {/* Primary & App Download CTAs visible immediately on first glance */}
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('medium');
                      navigate(landingSettings?.heroCtaPrimaryLink || '/user/home');
                    }}
                    className="h-11 px-6 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <span>Start Free Mock Test</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      setAppPopupOpen(true);
                    }}
                    className="h-11 px-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:border-slate-400 text-slate-900 dark:text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <Download className="w-4 h-4 text-brand-700 dark:text-brand-400" />
                    <span>Download Android App</span>
                  </button>
                </div>
              </div>

              {/* Search Bar */}
              <form onSubmit={handleSearchSubmit} className="space-y-3 max-w-2xl">
                <label htmlFor="landing-exam-search" className="visually-hidden">Search exams and mock tests</label>
                <div className="relative flex items-center rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-500/20 transition-colors p-1.5 shadow-sm">
                  <div className="pl-3 text-slate-400" aria-hidden="true">
                    <Search className="h-4 w-4" />
                  </div>
                  <input 
                    id="landing-exam-search"
                    type="text"
                    value={heroSearch}
                    onChange={(e) => setHeroSearch(e.target.value)}
                    placeholder="Search exams (e.g. Bihar Police, SSC CGL, Class 10th)"
                    className="w-full bg-transparent px-3 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
                  />
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    className="shrink-0 px-5 rounded-lg font-semibold text-xs bg-brand-600 hover:bg-brand-700 text-white cursor-pointer"
                  >
                    Search Tests
                  </Button>
                </div>

                {/* Popular Tags */}
                <div className="flex items-center flex-wrap gap-1.5 pt-0.5">
                  <span className="text-xs font-medium text-slate-500 mr-1">Popular:</span>
                  {(landingSettings?.heroTags && landingSettings.heroTags.length > 0 ? landingSettings.heroTags : [
                    'Bihar Police Constable',
                    'SSC GD Constable',
                    'RRB NTPC',
                    'Class 10th Matric',
                    'BPSC',
                    'SBI Clerk'
                  ]).map((tag: string, idx: number) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => navigate(`/user/tests?search=${encodeURIComponent(tag)}`)}
                      className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium transition-colors cursor-pointer"
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </form>

              {/* Value Checkpoints */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 pt-1 text-sm text-slate-700 dark:text-slate-300">
                <div className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-emerald-600 shrink-0" aria-hidden="true" />
                  <span>Exam-hall CBT interface with palette</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-emerald-600 shrink-0" aria-hidden="true" />
                  <span>Printable A4 booklets &amp; OMR sheets</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-emerald-600 shrink-0" aria-hidden="true" />
                  <span>Bilingual Hindi &amp; English toggle</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-emerald-600 shrink-0" aria-hidden="true" />
                  <span>Sectional timing &amp; mistake review</span>
                </div>
              </div>

            </div>

            {/* Right Column: Photo or Interactive CBT Preview */}
            <div className="lg:col-span-5 flex flex-col justify-between gap-3">
              
              {/* Perspective Switcher */}
              <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 self-start lg:self-end text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => { triggerHaptic('light'); setHeroActiveView('photo'); }}
                  className={`px-3 py-1.5 rounded-md transition-colors flex items-center gap-1.5 cursor-pointer ${
                    heroActiveView === 'photo'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Overview</span>
                </button>

                <button
                  type="button"
                  onClick={() => { triggerHaptic('light'); setHeroActiveView('simulator'); }}
                  className={`px-3 py-1.5 rounded-md transition-colors flex items-center gap-1.5 cursor-pointer ${
                    heroActiveView === 'simulator'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Laptop className="w-3.5 h-3.5" />
                  <span>CBT Preview</span>
                </button>
              </div>

              {heroActiveView === 'photo' ? (
                <div className="relative w-full rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900 shadow-sm flex-1 min-h-[340px] sm:min-h-[380px]">
                  <img 
                    src="/images/hero-edtech-aspirants.jpg" 
                    alt="Students preparing for competitive exams" 
                    className="w-full h-full object-cover absolute inset-0"
                    loading="eager"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-transparent pointer-events-none" />
                  <div className="absolute bottom-4 inset-x-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="text-white text-xs font-medium">
                      Switch to CBT Preview to try a sample question
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => navigate(landingSettings?.heroCtaPrimaryLink || '/user/tests')}
                        className="px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <Laptop className="h-3.5 w-3.5" />
                        <span>{landingSettings?.heroCtaPrimaryText || 'Open CBT Hall'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate(landingSettings?.heroCtaSecondaryLink || '/user/omr-portal')}
                        className="px-3.5 py-2 rounded-lg bg-white/95 hover:bg-white text-slate-900 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        <span>{landingSettings?.heroCtaSecondaryText || 'OMR Portal'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden flex-1 flex flex-col justify-between">
                  <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between text-xs">
                    <span className="font-semibold">Sample CBT Question</span>
                    <div className="flex items-center gap-1.5 font-mono text-slate-200 bg-slate-800 px-2.5 py-1 rounded">
                      <Clock className="h-3.5 w-3.5" />
                      <span>01:45:20</span>
                    </div>
                  </div>

                  <div className="bg-slate-50 dark:bg-slate-800/70 px-4 py-2 flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-800">
                    <span className="font-medium">General Studies · Q 4/100</span>
                    <div className="flex items-center gap-1 bg-white dark:bg-slate-900 p-0.5 rounded-md border border-slate-200 dark:border-slate-700 text-[11px]">
                      <button 
                        type="button"
                        onClick={() => { triggerHaptic('light'); setSelectedPreviewLanguage('hi'); }}
                        className={`px-2 py-0.5 rounded font-medium transition-colors cursor-pointer ${selectedPreviewLanguage === 'hi' ? 'bg-brand-600 text-white' : 'text-slate-600 dark:text-slate-300'}`}
                      >
                        हिन्दी
                      </button>
                      <button 
                        type="button"
                        onClick={() => { triggerHaptic('light'); setSelectedPreviewLanguage('en'); }}
                        className={`px-2 py-0.5 rounded font-medium transition-colors cursor-pointer ${selectedPreviewLanguage === 'en' ? 'bg-brand-600 text-white' : 'text-slate-600 dark:text-slate-300'}`}
                      >
                        English
                      </button>
                    </div>
                  </div>

                  <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                    <div className="space-y-2.5">
                      <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        Marks: <strong className="text-emerald-700 dark:text-emerald-400">+1.0</strong> / <strong className="text-rose-700 dark:text-rose-400">0</strong>
                      </div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white leading-relaxed">
                        {selectedPreviewLanguage === 'hi'
                          ? 'भारतीय संविधान के किस अनुच्छेद के तहत राज्य में विधान परिषद के गठन या समाप्ति का प्रावधान है?'
                          : 'Under which Article of the Constitution of India is the creation or abolition of Legislative Councils in states provided?'}
                      </p>

                      <div className="space-y-1.5">
                        {[
                          { id: 1, label: 'A', textHi: 'अनुच्छेद 168', textEn: 'Article 168' },
                          { id: 2, label: 'B', textHi: 'अनुच्छेद 169', textEn: 'Article 169' },
                          { id: 3, label: 'C', textHi: 'अनुच्छेद 170', textEn: 'Article 170' },
                          { id: 4, label: 'D', textHi: 'अनुच्छेद 171', textEn: 'Article 171' },
                        ].map((opt) => {
                          const isSelected = selectedPreviewOption === opt.id;
                          return (
                            <button
                              type="button"
                              key={opt.id}
                              onClick={() => { triggerHaptic('light'); setSelectedPreviewOption(opt.id); }}
                              aria-pressed={isSelected}
                              className={`w-full flex items-center gap-3 p-2.5 rounded-lg border text-left transition-colors cursor-pointer text-xs font-medium ${
                                isSelected
                                  ? 'border-brand-600 bg-brand-50 dark:bg-brand-950/40 text-brand-900 dark:text-brand-200'
                                  : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200'
                              }`}
                            >
                              <span className={`h-5 w-5 rounded-full border flex items-center justify-center text-[11px] font-semibold shrink-0 ${
                                isSelected
                                  ? 'border-brand-600 bg-brand-600 text-white'
                                  : 'border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300'
                              }`}>
                                {opt.label}
                              </span>
                              <span className="flex-1">{selectedPreviewLanguage === 'hi' ? opt.textHi : opt.textEn}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                      <span className="text-xs text-slate-500">Try a full timed paper</span>
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => { triggerHaptic('light'); navigate('/user/tests'); }}
                        className="text-xs font-semibold rounded-lg"
                        rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                      >
                        Browse Tests
                      </Button>
                    </div>
                  </div>
                </div>
              )}

            </div>

          </div>

          {/* Clear 4-Card "What Examlyn Does" Explainer Band */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-6 border-t border-slate-100 dark:border-slate-800">
            {[
              {
                title: 'Timed CBT Mock Tests',
                desc: 'Real exam-hall timer, palette states, negative marking & instant rank.',
                icon: Laptop,
                to: '/user/tests',
              },
              {
                title: 'Video Batches & Notes',
                desc: 'Structured classes by exam stream with downloadable PDF chapter notes.',
                icon: PlayCircle,
                to: '/user/courses',
              },
              {
                title: 'AI Doubt Solver',
                desc: 'Snap a photo or type any question for step-by-step bilingual answers.',
                icon: Sparkles,
                to: '/user/ai-teacher',
              },
              {
                title: 'Printable OMR Kits',
                desc: 'Generate A4 question booklets, barcoded OMR sheets & QR answer keys.',
                icon: Printer,
                to: '/user/omr-portal',
              },
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <button
                  key={feat.title}
                  type="button"
                  onClick={() => navigate(feat.to)}
                  className="text-left p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-colors cursor-pointer space-y-1.5"
                >
                  <div className="w-9 h-9 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-brand-700 dark:text-brand-400">
                    <Icon className="w-4 h-4" />
                  </div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">{feat.title}</h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{feat.desc}</p>
                </button>
              );
            })}
          </div>

          {/* Metrics Strip — real database counts */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
            <div className="py-2">
              <div className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                {totalExamsDisplay}
              </div>
              <div className="text-xs font-medium text-slate-600 dark:text-slate-400 mt-0.5">
                Exam Streams
              </div>
            </div>

            <div className="py-2">
              <div className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                {totalMockTestsDisplay}
              </div>
              <div className="text-xs font-medium text-slate-600 dark:text-slate-400 mt-0.5">
                Published Mock Tests
              </div>
            </div>

            <div className="py-2">
              <div className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                {totalQuestionsDisplay}
              </div>
              <div className="text-xs font-medium text-slate-600 dark:text-slate-400 mt-0.5">
                Practice Questions
              </div>
            </div>

            <div className="py-2">
              <div className="text-2xl sm:text-3xl font-bold text-brand-600 dark:text-brand-400 tabular-nums">
                {startingPriceDisplay}
              </div>
              <div className="text-xs font-medium text-slate-600 dark:text-slate-400 mt-0.5">
                Pass starting price · {patternAccuracyDisplay}
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* ── TABBED EXAM SERIES DIRECTORY ── */}
      <section className="py-14 w-full bg-slate-50 dark:bg-slate-950">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 space-y-6">
          
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
                Explore by exam stream
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Pick a target exam for timed CBT papers and syllabus weightage.
              </p>
            </div>

            <button
              onClick={() => navigate('/user/exams')}
              className="text-sm font-semibold text-brand-600 dark:text-brand-400 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>All Exam Syllabi</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Filter Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
            {dynamicCategories.map(tab => (
              <button
                key={tab.id}
                onClick={() => {
                  triggerHaptic('light');
                  setActiveTab(tab.id);
                }}
                aria-pressed={activeTab === tab.id}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold shrink-0 transition-colors cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300'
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
                      <span className="text-[10px] font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-950/60 px-2 py-0.5 rounded border border-brand-200 dark:border-brand-800 truncate max-w-[150px]">
                        {tag}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 truncate max-w-[130px]">
                        {eligibility}
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors line-clamp-1" title={examName}>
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
                      className="w-full text-xs font-semibold rounded-lg"
                      rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                    >
                      Attempt Tests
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

      {/* ── COMPLETE LEARNING STACK (VIDEO BATCHES + CBT MOCKS + PRINTABLE OMR) ── */}
      <section className="py-16 bg-white dark:bg-slate-900 border-y border-slate-200 dark:border-slate-800 w-full">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 space-y-10">
          
          <div className="text-center space-y-2 max-w-2xl mx-auto">
            <span className="text-xs font-bold uppercase tracking-wider text-brand-800 dark:text-brand-300 bg-brand-50 dark:bg-brand-950/60 px-3 py-1 rounded-full border border-brand-200 dark:border-brand-800">
              Complete Learning Platform
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Video Batches, CBT Mocks &amp; Offline OMR — Together.
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 font-medium">
              Study concepts chapter by chapter in video batches, test accuracy inside our real CBT engine, or print classroom-ready OMR booklets.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full">
            
            {/* Mode 1: Video Batches & Classes */}
            <div className="p-6 rounded-2xl bg-[#F6F8FB] dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 flex flex-col justify-between space-y-5">
              <div className="space-y-4">
                <div className="h-11 w-11 rounded-xl bg-brand-700 text-white flex items-center justify-center">
                  <PlayCircle className="h-5 w-5" />
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-brand-700 dark:text-brand-400">Mode 01 • Concept Classes</span>
                  <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                    Structured Video Batches
                  </h3>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Chapter-wise video lectures for Class 8th–12th Boards, Bihar/UP/MP Police, SSC, and Railways with progress tracking, notes, and linked tests.
                </p>
                <ul className="space-y-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-brand-700 dark:text-brand-400 shrink-0" />
                    <span>Free &amp; Pro batches with chapter previews</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-brand-700 dark:text-brand-400 shrink-0" />
                    <span>Lecture PDFs &amp; linked CBT practice sets</span>
                  </li>
                </ul>
              </div>
              <Button
                variant="primary"
                size="md"
                onClick={() => navigate('/user/courses')}
                className="w-full font-bold text-xs rounded-xl bg-brand-700 hover:bg-brand-800 text-white"
              >
                Explore Video Batches
              </Button>
            </div>

            {/* Mode 2: The Online CBT Hall */}
            <div className="p-6 rounded-2xl bg-[#F6F8FB] dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 flex flex-col justify-between space-y-5">
              <div className="space-y-4">
                <div className="h-11 w-11 rounded-xl bg-brand-50 dark:bg-brand-950 text-brand-700 dark:text-brand-400 border border-brand-200 dark:border-brand-800 flex items-center justify-center">
                  <Laptop className="h-5 w-5" />
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-brand-700 dark:text-brand-400">Mode 02 • Screen Practice</span>
                  <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                    Live Online CBT Simulation
                  </h3>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Full-screen proctored hall with authoritative timers, Hindi &amp; English toggle, negative marking, and live All-India Rank percentiles.
                </p>
                <ul className="space-y-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>Official question palette &amp; review flags</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>Mistake Vault for instant weak-topic drills</span>
                  </li>
                </ul>
              </div>
              <Button
                variant="secondary"
                size="md"
                onClick={() => navigate('/user/tests')}
                className="w-full font-bold text-xs rounded-xl"
              >
                Launch CBT Mock Hall
              </Button>
            </div>

            {/* Mode 3: The Coaching OMR Kit */}
            <div className="p-6 rounded-2xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/70 flex flex-col justify-between space-y-5">
              <div className="space-y-4">
                <div className="h-11 w-11 rounded-xl bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300 flex items-center justify-center">
                  <Printer className="h-5 w-5" />
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">Mode 03 • Paper Practice</span>
                  <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                    Printable OMR Kits
                  </h3>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Print-ready A4 question papers with custom institute watermarks, paired with barcoded OMR bubble sheets and solution keys.
                </p>
                <ul className="space-y-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-amber-700 dark:text-amber-400 shrink-0" />
                    <span>Custom branding &amp; roll-number OMR sheets</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-amber-700 dark:text-amber-400 shrink-0" />
                    <span>Answer keys &amp; bilingual explanations</span>
                  </li>
                </ul>
              </div>
              <Button
                variant="secondary"
                size="md"
                onClick={() => navigate('/user/omr-portal')}
                className="w-full font-bold text-xs rounded-xl bg-white dark:bg-slate-800 border-amber-300 text-amber-900 dark:text-amber-200 hover:bg-amber-50"
              >
                Open Coaching OMR Portal
              </Button>
            </div>

          </div>

        </div>
      </section>

      {/* ── EXAMLYN PASS PRO (TESTBOOK PASS PRO EQUIVALENT) ── */}
      <section className="py-16 bg-slate-50 dark:bg-slate-950 w-full">
        <div className="w-full max-w-[1700px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 xl:px-12 2xl:px-16 space-y-10">
          
          <div className="text-center space-y-2 max-w-2xl mx-auto">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-full border border-slate-200 dark:border-slate-700">
              Examlyn Pass
            </span>
            <h2 className="text-2xl sm:text-4xl font-bold text-slate-900 dark:text-white tracking-tight">
              Simple pass pricing for every exam
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium">
              Managed directly by Examlyn. Unlock mock tests, bilingual solutions, and printable OMR sheets with one pass.
            </p>
            {activeOffers.length > 0 && (
              <div className="pt-2 flex flex-wrap justify-center gap-2">
                {activeOffers.slice(0, 3).map((offer: any) => (
                  <button
                    key={offer.code}
                    type="button"
                    onClick={() => navigate(`/user/pass?coupon=${encodeURIComponent(offer.code)}`)}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-brand-700 cursor-pointer"
                  >
                    <span className="font-mono font-bold text-brand-700 dark:text-brand-400">{offer.code}</span>
                    <span>
                      {offer.discountType === 'percentage' ? `${offer.discountValue}% OFF` : `₹${offer.discountValue} OFF`}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            
            {/* Tier 1: Free Aspirant */}
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">Free Aspirant</h3>
                  <p className="text-xs text-slate-500 mt-0.5">Explore standard mocks and exam syllabi.</p>
                </div>
                <div className="text-3xl font-bold text-slate-900 dark:text-white">₹0 <span className="text-xs text-slate-400 font-semibold">/ Forever</span></div>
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
                    className={`p-6 rounded-2xl flex flex-col justify-between space-y-6 relative ${
                      isHighlight
                        ? 'bg-slate-900 text-white border border-slate-800 shadow-md'
                        : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white'
                    }`}
                  >
                    {plan.isPopular && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-amber-400 text-slate-950 text-[10px] font-bold uppercase tracking-wider px-3 py-0.5 rounded-full shadow-xs">
                        Most Popular for Aspirants
                      </div>
                    )}

                    <div className="space-y-4">
                      <div>
                        <h3 className={`text-base font-extrabold ${isHighlight ? 'text-white' : 'text-slate-900 dark:text-white'}`}>
                          {plan.name}
                        </h3>
                        <p className={`text-xs mt-0.5 ${isHighlight ? 'text-brand-100' : 'text-slate-500'}`}>
                          {plan.durationLabel || `${plan.durationDays} Days Access`}
                        </p>
                      </div>

                      <div className={`text-3xl font-extrabold ${isHighlight ? 'text-white' : 'text-slate-900 dark:text-white'}`}>
                        ₹{plan.price}{' '}
                        {plan.originalPrice && plan.originalPrice > plan.price && (
                          <span className={`text-sm line-through font-normal mr-1 ${isHighlight ? 'text-brand-200/80' : 'text-slate-400'}`}>
                            ₹{plan.originalPrice}
                          </span>
                        )}
                        <span className={`text-xs font-semibold ${isHighlight ? 'text-brand-100' : 'text-slate-400'}`}>
                          / {plan.durationDays >= 365 ? '1 Year' : `${plan.durationDays} Days`}
                        </span>
                      </div>

                      <ul className={`space-y-2.5 text-xs font-medium ${isHighlight ? 'text-brand-50' : 'text-slate-600 dark:text-slate-300'}`}>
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
                      onClick={() => navigate(`/user/checkout/${plan._id || plan.id}`)}
                      className={`w-full text-xs font-semibold rounded-lg cursor-pointer ${
                        isHighlight
                          ? 'bg-white text-brand-700 hover:bg-slate-50'
                          : 'bg-brand-600 text-white hover:bg-brand-700'
                      }`}
                    >
                      Activate Pass (₹{plan.price})
                    </Button>
                  </div>
                );
              })
            ) : (
              <div className="md:col-span-2 p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-3">
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Live Plans Load from Examlyn Server</h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  All subscription passes and video batch pricing are managed live from SuperAdmin. Open Plans to view active offers and coupons.
                </p>
                <Button size="md" onClick={() => navigate('/user/pass')} className="rounded-xl text-xs font-bold cursor-pointer">
                  View Active Plans
                </Button>
              </div>
            )}

          </div>

        </div>
      </section>

      {/* ── CANDIDATE FEEDBACK & TESTIMONIALS (VERIFIED FROM MONGODB ATLAS) ── */}
      {verifiedReviews.length > 0 && (
        <section className="py-16 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 w-full">
          <div className="w-full max-w-[1700px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 xl:px-12 2xl:px-16 space-y-8">
            <div className="text-center space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 px-3 py-1 rounded-full border border-emerald-200">
                Verified Candidate Feedback
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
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
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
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
                  <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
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
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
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
              className="w-full sm:w-auto px-8 text-sm font-semibold rounded-lg bg-brand-600 hover:bg-brand-500 text-white"
              rightIcon={<ArrowRight className="h-4 w-4" />}
            >
              Start Free Mock Test
            </Button>
            <Button
              variant="secondary"
              size="lg"
              onClick={() => navigate('/user/pass')}
              className="w-full sm:w-auto px-6 text-sm font-semibold rounded-lg bg-slate-800 hover:bg-slate-700 text-white border border-slate-700"
            >
              View Pass Plans
            </Button>
          </div>
        </div>
      </section>

      {/* ── CURATED BOARD & EXAM RESOURCE HUBS (SEO INTERNAL LINKING) ── */}
      <section className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 pt-10 pb-2">
        <div className="space-y-5">
          <div className="space-y-1">
            <h2 className="text-lg sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Board Exams &amp; Free Preparation Guides (2026–27)
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              Explore syllabus blueprints, model papers, most important questions, and free mock tests across India&apos;s top school boards and government exams.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2.5">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Class 10th, 11th &amp; 12th Boards</h3>
              <ul className="space-y-2 text-xs text-brand-700 dark:text-brand-400 font-medium">
                <li><Link to="/blog/bihar-board-class-10-most-important-questions-2027" className="hover:underline">Bihar Board (BSEB) Class 10 Important Questions 2027</Link></li>
                <li><Link to="/blog/bihar-board-class-12-most-important-questions-2027" className="hover:underline">Bihar Board (BSEB) Class 12 Important Questions 2027</Link></li>
                <li><Link to="/blog/cbse-class-10-12-important-questions-sample-papers-2027" className="hover:underline">CBSE Class 10 &amp; 12 Sample Papers &amp; Questions 2027</Link></li>
                <li><Link to="/blog/up-board-class-10-12-most-important-questions-model-paper-2027" className="hover:underline">UP Board (UPMSP) Class 10 &amp; 12 Model Papers 2027</Link></li>
                <li><Link to="/blog/mp-board-class-10-12-important-questions-blueprint-2027" className="hover:underline">MP Board (MPBSE) Class 10 &amp; 12 Important Questions 2027</Link></li>
                <li><Link to="/blog/rajasthan-board-rbse-class-10-12-model-paper-important-questions-2027" className="hover:underline">Rajasthan Board (RBSE) Class 10 &amp; 12 Model Papers 2027</Link></li>
              </ul>
            </div>
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2.5">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">SSC, Railways &amp; Police Guides</h3>
              <ul className="space-y-2 text-xs text-brand-700 dark:text-brand-400 font-medium">
                <li><Link to="/blog/railway-rrb-ntpc-shift-wise-question-trends-repeated-patterns" className="hover:underline">RRB NTPC Most Repeated Questions (2026–27)</Link></li>
                <li><Link to="/blog/up-police-constable-2026-expected-cut-off-analysis" className="hover:underline">UP Police Constable Safe Score &amp; Cut-Off Guide</Link></li>
                <li><Link to="/blog/bihar-police-constable-free-mock-test-repeated-questions-2027" className="hover:underline">Bihar Police Constable Repeated GK &amp; Science Guide</Link></li>
                <li><Link to="/blog/ssc-cgl-2026-tier-1-complete-syllabus-study-plan" className="hover:underline">SSC CGL Tier-1 Syllabus &amp; 60-Day Study Plan</Link></li>
                <li><Link to="/blog/free-online-mock-test-series-video-classes-guide-2027" className="hover:underline">Free Mock Tests, Video Classes &amp; Test Series Guide</Link></li>
              </ul>
            </div>
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2.5">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Free Study Hubs</h3>
              <ul className="space-y-2 text-xs text-brand-700 dark:text-brand-400 font-medium">
                <li><Link to="/user/tests" className="hover:underline">Free Online CBT Mock Tests</Link></li>
                <li><Link to="/user/courses" className="hover:underline">Free &amp; Pro Video Batches</Link></li>
                <li><Link to="/user/live-tests" className="hover:underline">Daily Live Test Series Arena</Link></li>
                <li><Link to="/user/sample-papers" className="hover:underline">Board Model &amp; Sample Question Papers</Link></li>
                <li><Link to="/user/notes" className="hover:underline">Bilingual PDF Study Notes &amp; Formula Sheets</Link></li>
                <li><Link to="/user/omr-portal" className="hover:underline">Printable A4 OMR Sheets &amp; QR Answer Keys</Link></li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ── PLAY STORE-STYLE ANDROID APP DOWNLOAD SECTION ── */}
      <section className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 py-10">
        <div className="rounded-2xl bg-slate-900 dark:bg-slate-900 border border-slate-800 p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6 text-white">
          <div className="flex items-center gap-4">
            <img
              src="/examlyn-icon-192.png"
              alt="Examlyn Android App"
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl border border-white/15 shadow-sm shrink-0"
            />
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                <Smartphone className="w-3.5 h-3.5" /> Official Android App · By SumioTech
              </div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight">Download Examlyn Mobile App</h2>
              <p className="text-xs sm:text-sm text-slate-300 max-w-xl">
                Timed CBT mocks, video batches, offline OMR sheets, and AI doubt solving in a clean native Android experience.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0 w-full md:w-auto">
            <button
              type="button"
              onClick={() => setAppPopupOpen(true)}
              className="w-full md:w-auto px-6 py-3 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Download APK ({publicIntegrations?.apkVersionLabel || 'Android'})
            </button>
          </div>
        </div>
      </section>

      {/* ── ENTERPRISE FOOTER ── */}
      <PublicFooter />

      {/* Play Store-style APK Download Popup */}
      <AppDownloadModal
        isOpen={appPopupOpen}
        onClose={() => setAppPopupOpen(false)}
        apkUrl={publicIntegrations?.apkDownloadUrl || '/Examlyn.apk'}
        versionLabel={publicIntegrations?.apkVersionLabel || 'v1.0 Android APK'}
      />

    </div>
  );
};
