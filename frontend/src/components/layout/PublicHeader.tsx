import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { 
  Menu, 
  X, 
  Layers, 
  BookOpen, 
  FileCheck, 
  FileText, 
  Radio, 
  Zap, 
  Globe2, 
  Sparkles, 
  Search,
  User as UserIcon,
  ChevronRight,
  ChevronDown,
  Brain,
  Shield,
  GraduationCap,
  Building2,
  Train,
  Landmark,
  ArrowRight,
  Printer,
  ExternalLink
} from 'lucide-react';
import { useStore } from '../../store/useStore';
import { Button } from '../ui';
import { triggerHaptic } from '../../lib/utils';
import { AuthModal } from '../Auth/AuthModal';
import { LanguageSelectorModal } from '../Language/LanguageSelectorModal';
import { SUPPORTED_LANGUAGES, t } from '../../lib/i18n/translations';

// Enterprise Category & Exam Data for Mega Dropdown
interface MegaCategory {
  id: string;
  name: string;
  shortLabel: string;
  icon: any;
  badge: string;
  color: string;
  viewAllRoute: string;
  exams: {
    id: string;
    title: string;
    conductingBody: string;
    mocksCount: number;
    freeCount: number;
    eligibility: string;
    testRoute: string;
    syllabusRoute: string;
  }[];
}

const MEGA_CATEGORIES: MegaCategory[] = [
  {
    id: 'police',
    name: 'State Police Examinations',
    shortLabel: 'State Police',
    icon: Shield,
    badge: 'Trending 🔥',
    color: 'text-rose-600 bg-rose-50 border-rose-200 dark:bg-rose-950/40 dark:text-rose-400',
    viewAllRoute: '/user/tests?category=police',
    exams: [
      {
        id: 'bihar-police-constable',
        title: 'Bihar Police Constable (CSBC)',
        conductingBody: 'Central Selection Board of Constable (Patna)',
        mocksCount: 0,
        freeCount: 0,
        eligibility: '12th (Intermediate) Pass',
        testRoute: '/user/tests?exam=bihar-police-constable',
        syllabusRoute: '/user/exams/exam_bihar_police_constable/syllabus'
      },
      {
        id: 'bihar-police-si',
        title: 'Bihar Police Sub-Inspector (BPSSC SI)',
        conductingBody: 'Bihar Police Subordinate Services Commission',
        mocksCount: 0,
        freeCount: 0,
        eligibility: 'Graduate (Any Discipline)',
        testRoute: '/user/tests?exam=bihar-police-si',
        syllabusRoute: '/user/exams/exam_bihar_police_si/syllabus'
      },
      {
        id: 'up-police-constable-si',
        title: 'UP Police Constable 2026',
        conductingBody: 'UPPRPB Lucknow',
        mocksCount: 0,
        freeCount: 0,
        eligibility: '12th Pass (Intermediate)',
        testRoute: '/user/tests?exam=up-police-constable-si',
        syllabusRoute: '/user/exams/exam_up_police_constable_si/syllabus'
      },
      {
        id: 'mp-police-constable',
        title: 'MP Police Constable (ESB)',
        conductingBody: 'Madhya Pradesh Employees Selection Board',
        mocksCount: 0,
        freeCount: 0,
        eligibility: '10th / 12th Pass',
        testRoute: '/user/tests?category=police',
        syllabusRoute: '/user/exams'
      }
    ]
  },
  {
    id: 'ssc',
    name: 'Staff Selection Commission (SSC)',
    shortLabel: 'SSC Central',
    icon: Building2,
    badge: 'High Vacancy',
    color: 'text-blue-600 bg-blue-50 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400',
    viewAllRoute: '/user/tests?category=central',
    exams: [
      {
        id: 'ssc-cgl',
        title: 'SSC CGL 2026 (Tier-I & Tier-II)',
        conductingBody: 'Staff Selection Commission (New Delhi)',
        mocksCount: 0,
        freeCount: 0,
        eligibility: 'Graduate (Any Stream)',
        testRoute: '/user/tests?exam=ssc-cgl',
        syllabusRoute: '/user/exams/exam_ssc_cgl/syllabus'
      },
      {
        id: 'ssc-gd-constable',
        title: 'SSC GD Constable (CAPFs, SSF, Assam Rifles)',
        conductingBody: 'Staff Selection Commission',
        mocksCount: 0,
        freeCount: 0,
        eligibility: '10th (Matriculation) Pass',
        testRoute: '/user/tests?exam=ssc-gd-constable',
        syllabusRoute: '/user/exams/exam_ssc_gd_constable/syllabus'
      },
      {
        id: 'ssc-chsl',
        title: 'SSC CHSL (10+2 Combined Higher Secondary)',
        conductingBody: 'Staff Selection Commission',
        mocksCount: 0,
        freeCount: 0,
        eligibility: '12th Pass (Any Stream)',
        testRoute: '/user/tests?category=central',
        syllabusRoute: '/user/exams'
      },
      {
        id: 'ssc-mts',
        title: 'SSC MTS & Havaldar Examination',
        conductingBody: 'Staff Selection Commission',
        mocksCount: 0,
        freeCount: 0,
        eligibility: '10th Pass',
        testRoute: '/user/tests?category=central',
        syllabusRoute: '/user/exams'
      }
    ]
  },
  {
    id: 'railways',
    name: 'Railways RRB Recruitment Board',
    shortLabel: 'Railways RRB',
    icon: Train,
    badge: 'National',
    color: 'text-amber-600 bg-amber-50 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400',
    viewAllRoute: '/user/tests?category=railway',
    exams: [
      {
        id: 'rrb-ntpc',
        title: 'Railway RRB NTPC (CBT-1 & CBT-2)',
        conductingBody: 'Railway Recruitment Control Board',
        mocksCount: 0,
        freeCount: 0,
        eligibility: '12th Pass / Graduate',
        testRoute: '/user/tests?exam=rrb-ntpc',
        syllabusRoute: '/user/exams/exam_rrb_ntpc/syllabus'
      },
      {
        id: 'rrb-group-d-alp',
        title: 'RRB Group D (Level-1) & ALP',
        conductingBody: 'Railway Recruitment Cells',
        mocksCount: 0,
        freeCount: 0,
        eligibility: '10th Pass / ITI / Diploma',
        testRoute: '/user/tests?exam=rrb-group-d-alp',
        syllabusRoute: '/user/exams/exam_rrb_group_d_alp/syllabus'
      }
    ]
  },
  {
    id: 'banking',
    name: 'Banking & Insurance Examinations',
    shortLabel: 'Banking & IBPS',
    icon: Landmark,
    badge: 'Pre + Mains',
    color: 'text-emerald-600 bg-emerald-50 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400',
    viewAllRoute: '/user/tests?category=banking',
    exams: [
      {
        id: 'sbi-clerk-ja',
        title: 'SBI Clerk (Junior Associates)',
        conductingBody: 'State Bank of India Central Office',
        mocksCount: 0,
        freeCount: 0,
        eligibility: 'Graduate (Any Discipline)',
        testRoute: '/user/tests?exam=sbi-clerk-ja',
        syllabusRoute: '/user/exams/exam_sbi_clerk_ja/syllabus'
      },
      {
        id: 'sbi-po',
        title: 'SBI Probationary Officer (PO Prelims & Mains)',
        conductingBody: 'State Bank of India',
        mocksCount: 0,
        freeCount: 0,
        eligibility: 'Graduate',
        testRoute: '/user/tests?exam=sbi-po',
        syllabusRoute: '/user/exams/exam_sbi_po/syllabus'
      },
      {
        id: 'ibps-clerk-cwe',
        title: 'IBPS Clerk CWE (Public Sector Banks)',
        conductingBody: 'Institute of Banking Personnel Selection',
        mocksCount: 0,
        freeCount: 0,
        eligibility: 'Graduate',
        testRoute: '/user/tests?exam=ibps-clerk-cwe',
        syllabusRoute: '/user/exams/exam_ibps_clerk_cwe/syllabus'
      }
    ]
  },
  {
    id: 'school',
    name: 'School Foundations & Board Exams',
    shortLabel: 'School Boards',
    icon: GraduationCap,
    badge: 'Class 9th-12th',
    color: 'text-purple-600 bg-purple-50 border-purple-200 dark:bg-purple-950/40 dark:text-purple-400',
    viewAllRoute: '/user/explore/schooling',
    exams: [
      {
        id: 'class-9th-cbse-state-board-foundations',
        title: 'CBSE & State Board Class 9th Foundations',
        conductingBody: 'NCERT Curriculum & State Secondary Boards',
        mocksCount: 0,
        freeCount: 0,
        eligibility: 'Class 9th Enrolled / 8th Pass',
        testRoute: '/user/tests?exam=class-9th-cbse-state-board-foundations',
        syllabusRoute: '/user/exams/exam_class_9th_foundations/syllabus'
      },
      {
        id: 'class-10th-matric-board-examination-2026',
        title: 'Class 10th Matric Board Examination (CBSE / BSEB)',
        conductingBody: 'Central Board & Bihar School Examination Board',
        mocksCount: 0,
        freeCount: 0,
        eligibility: 'Class 10th Appearing / 9th Pass',
        testRoute: '/user/tests?exam=class-10th-matric-board-examination-2026',
        syllabusRoute: '/user/exams/exam_class_10th_matric/syllabus'
      },
      {
        id: 'class-12th-board',
        title: 'Class 12th Intermediate Board (Science & Arts)',
        conductingBody: 'CBSE / State Intermediate Education Councils',
        mocksCount: 0,
        freeCount: 0,
        eligibility: '12th Appearing / 11th Pass',
        testRoute: '/user/explore/schooling',
        syllabusRoute: '/user/exams'
      }
    ]
  },
  {
    id: 'state_psc',
    name: 'State Public Service Commissions (PSC)',
    shortLabel: 'State PSC',
    icon: Layers,
    badge: 'Gazetted',
    color: 'text-teal-600 bg-teal-50 border-teal-200 dark:bg-teal-950/40 dark:text-teal-400',
    viewAllRoute: '/user/tests?category=state_psc',
    exams: [
      {
        id: 'bpsc-cce',
        title: 'BPSC Integrated CCE (71st / 72nd)',
        conductingBody: 'Bihar Public Service Commission (Patna)',
        mocksCount: 0,
        freeCount: 0,
        eligibility: 'Graduate (Any Stream)',
        testRoute: '/user/tests?exam=bpsc-cce',
        syllabusRoute: '/user/exams/exam_bpsc_cce/syllabus'
      },
      {
        id: 'uppsc-pcs',
        title: 'UPPSC Combined State Services (PCS)',
        conductingBody: 'Uttar Pradesh Public Service Commission (Prayagraj)',
        mocksCount: 0,
        freeCount: 0,
        eligibility: 'Graduate',
        testRoute: '/user/tests?category=state_psc',
        syllabusRoute: '/user/exams'
      }
    ]
  },
  {
    id: 'college',
    name: 'College Degrees & Semester Programs',
    shortLabel: 'College & Tech',
    icon: Brain,
    badge: 'Semester',
    color: 'text-indigo-600 bg-indigo-50 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-400',
    viewAllRoute: '/user/explore/college',
    exams: [
      {
        id: 'btech-engineering-exam-series',
        title: 'B.Tech Engineering (All Semester Modules)',
        conductingBody: 'University Engineering & Autonomous Curricula',
        mocksCount: 0,
        freeCount: 0,
        eligibility: '10+2 with PCM / Engineering Student',
        testRoute: '/user/tests?exam=btech-engineering-exam-series',
        syllabusRoute: '/user/exams'
      },
      {
        id: 'bca-mca-it-exam-series',
        title: 'BCA (Bachelor of Computer Applications)',
        conductingBody: 'State & Central University IT Faculties',
        mocksCount: 0,
        freeCount: 0,
        eligibility: '12th Pass with Mathematics/IT',
        testRoute: '/user/tests?exam=bca-mca-it-exam-series',
        syllabusRoute: '/user/exams'
      }
    ]
  }
];

export const PublicHeader: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, user, openAuthModal, language } = useStore();
  const [langModalOpen, setLangModalOpen] = useState(false);
  const currentLang = SUPPORTED_LANGUAGES.find(l => l.code === language) || SUPPORTED_LANGUAGES[0];
  
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [megaMenuOpen, setMegaMenuOpen] = useState(false);
  const [activeCategoryId, setActiveCategoryId] = useState<string>('police');
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  const megaMenuRef = useRef<HTMLDivElement>(null);
  const megaTriggerRef = useRef<HTMLButtonElement>(null);

  // Close mega menu on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        megaMenuRef.current && 
        !megaMenuRef.current.contains(event.target as Node) &&
        megaTriggerRef.current &&
        !megaTriggerRef.current.contains(event.target as Node)
      ) {
        setMegaMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close menus on route change
  useEffect(() => {
    setMegaMenuOpen(false);
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const activeCategory = MEGA_CATEGORIES.find(c => c.id === activeCategoryId) || MEGA_CATEGORIES[0];

  const handleLaunchApp = () => {
    triggerHaptic('light');
    navigate('/user/home');
  };

  const handleOpenAuth = () => {
    triggerHaptic('light');
    openAuthModal();
  };

  const filteredSearchResults = searchQuery.trim() === '' 
    ? [] 
    : MEGA_CATEGORIES.flatMap(cat => cat.exams).filter(e => 
        e.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        e.conductingBody.toLowerCase().includes(searchQuery.toLowerCase())
      );

  return (
    <>
      <header className="sticky top-0 z-50 bg-white/98 dark:bg-slate-900/98 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 shadow-xs w-full transition-colors">
        <div className="w-full max-w-[1700px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 xl:px-12 2xl:px-16 h-16 flex items-center justify-between">
          
          {/* Brand Logo & Tagline */}
          <div className="flex items-center gap-3 shrink-0">
            <div 
              className="flex items-center gap-2 cursor-pointer select-none py-1" 
              onClick={() => {
                triggerHaptic('light');
                navigate('/');
              }}
            >
              <img 
                src="/weblogoexamlyn.webp" 
                alt="Examlyn CBT PRO" 
                className="h-10 sm:h-11 w-auto max-w-[190px] sm:max-w-[240px] object-contain hover:opacity-90 transition-opacity" 
              />
            </div>
          </div>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-1 xl:gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
            
            {/* ── EXAMS MEGA MENU TRIGGER BUTTON ── */}
            <div className="relative">
              <button
                ref={megaTriggerRef}
                onClick={() => {
                  triggerHaptic('light');
                  setMegaMenuOpen(!megaMenuOpen);
                }}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl transition-all font-extrabold cursor-pointer ${
                  megaMenuOpen 
                    ? 'bg-slate-100 text-brand-600 dark:bg-slate-800 dark:text-brand-400' 
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-brand-600'
                }`}
                aria-expanded={megaMenuOpen}
              >
                <BookOpen className="h-4 w-4 text-brand-600 dark:text-brand-400" />
                <span>Exams</span>
                <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${megaMenuOpen ? 'rotate-180 text-brand-600' : 'text-slate-400'}`} />
              </button>

              {/* ── THE TESTBOOK-GRADE MEGA DROPDOWN PANEL ── */}
              {megaMenuOpen && (
                <div 
                  ref={megaMenuRef}
                  className="absolute top-full left-0 mt-2 w-[860px] xl:w-[940px] bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xl overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-150"
                >
                  <div className="flex h-[440px]">
                    
                    {/* Left Panel: Category Sidebar */}
                    <div className="w-[280px] bg-slate-50/80 dark:bg-slate-950/60 p-2.5 border-r border-slate-100 dark:border-slate-800 overflow-y-auto space-y-1">
                      <div className="px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-slate-400">
                        Exam Streams & Boards
                      </div>
                      
                      {MEGA_CATEGORIES.map(category => {
                        const Icon = category.icon;
                        const isSelected = category.id === activeCategoryId;
                        return (
                          <button
                            key={category.id}
                            onMouseEnter={() => setActiveCategoryId(category.id)}
                            onClick={() => setActiveCategoryId(category.id)}
                            className={`w-full flex items-center justify-between p-2.5 rounded-xl text-left transition-all cursor-pointer ${
                              isSelected 
                                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-extrabold shadow-xs border border-slate-200/80 dark:border-slate-700' 
                                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/60 dark:hover:bg-slate-800/40 hover:text-slate-900 font-semibold'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 truncate">
                              <div className={`p-1.5 rounded-lg border text-xs shrink-0 ${category.color}`}>
                                <Icon className="h-4 w-4" />
                              </div>
                              <span className="text-xs truncate">{category.shortLabel}</span>
                            </div>
                            <ChevronRight className={`h-3.5 w-3.5 shrink-0 ${isSelected ? 'text-brand-600' : 'text-slate-300 dark:text-slate-600'}`} />
                          </button>
                        );
                      })}
                    </div>

                    {/* Right Panel: Detailed Exams List */}
                    <div className="flex-1 p-5 flex flex-col justify-between overflow-y-auto bg-white dark:bg-slate-900">
                      <div>
                        <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100 dark:border-slate-800">
                          <div>
                            <span className="text-[10px] font-black uppercase tracking-wider text-brand-600 dark:text-brand-400">
                              Selected Category
                            </span>
                            <h3 className="text-base font-black text-slate-900 dark:text-white">
                              {activeCategory.name}
                            </h3>
                          </div>
                          
                          <button
                            onClick={() => {
                              setMegaMenuOpen(false);
                              navigate(activeCategory.viewAllRoute);
                            }}
                            className="text-xs font-bold text-brand-600 hover:text-brand-700 dark:text-brand-400 flex items-center gap-1 cursor-pointer"
                          >
                            <span>View All Tests</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        {/* Exam Cards Grid */}
                        <div className="grid grid-cols-2 gap-3">
                          {activeCategory.exams.map(exam => (
                            <div 
                              key={exam.id}
                              className="p-3 rounded-xl border border-slate-200/80 dark:border-slate-800 hover:border-brand-500/80 hover:bg-brand-50/20 dark:hover:bg-brand-950/20 transition-all flex flex-col justify-between group cursor-pointer"
                              onClick={() => {
                                triggerHaptic('light');
                                setMegaMenuOpen(false);
                                navigate(exam.testRoute);
                              }}
                            >
                              <div>
                                <div className="flex items-center justify-between gap-1.5 mb-1.5">
                                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200/60">
                                    {exam.mocksCount > 0 ? `${exam.mocksCount} Mocks (${exam.freeCount} Free)` : 'Official Blueprint'}
                                  </span>
                                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 truncate max-w-[120px]">
                                    {exam.eligibility}
                                  </span>
                                </div>
                                <h4 className="text-xs font-black text-slate-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors line-clamp-1">
                                  {exam.title}
                                </h4>
                                <p className="text-[10px] text-slate-400 dark:text-slate-500 line-clamp-1 mt-0.5">
                                  {exam.conductingBody}
                                </p>
                              </div>

                              <div className="flex items-center justify-between pt-2.5 mt-2 border-t border-slate-100 dark:border-slate-800 text-[10px] font-bold">
                                <span className="text-brand-600 dark:text-brand-400 flex items-center gap-0.5 group-hover:underline">
                                  Take Free Mock <ChevronRight className="h-3 w-3" />
                                </span>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setMegaMenuOpen(false);
                                    navigate(exam.syllabusRoute);
                                  }}
                                  className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer"
                                >
                                  Syllabus PDF
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Mega Menu Footer Prompt */}
                      <div className="pt-3 mt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                        <span className="text-slate-500 dark:text-slate-400">
                          Need offline question paper sets with answer keys?
                        </span>
                        <button
                          onClick={() => {
                            setMegaMenuOpen(false);
                            navigate('/user/omr-portal');
                          }}
                          className="font-extrabold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          <span>Coaching OMR Portal ➔</span>
                        </button>
                      </div>

                    </div>

                  </div>
                </div>
              )}
            </div>

            {/* Test Series Direct Link */}
            <button 
              onClick={() => navigate('/user/tests')} 
              className="px-3 py-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-brand-600 transition-colors flex items-center gap-1.5 cursor-pointer font-bold"
            >
              <FileCheck className="h-4 w-4 text-emerald-500" />
              <span>Test Series</span>
            </button>

            {/* Live Arena */}
            <button 
              onClick={() => navigate('/user/live-tests')} 
              className="px-3 py-2 rounded-xl hover:bg-rose-50/60 dark:hover:bg-rose-950/40 text-rose-600 hover:text-rose-700 transition-colors flex items-center gap-1.5 cursor-pointer font-bold"
            >
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500" />
              </span>
              <span>Live Arena</span>
            </button>

            {/* Coaching OMR Portal (Examlyn USP) */}
            <button 
              onClick={() => navigate('/user/omr-portal')} 
              className="px-3 py-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/70 text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 transition-colors flex items-center gap-1.5 cursor-pointer font-bold"
            >
              <Printer className="h-4 w-4 text-indigo-500" />
              <span>Printable OMR</span>
            </button>

            {/* Exam Blog & Guides */}
            <Link 
              to="/blog" 
              className={`px-3 py-2 rounded-xl transition-colors flex items-center gap-1.5 font-bold ${
                location.pathname.startsWith('/blog')
                  ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400 font-extrabold'
                  : 'hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-indigo-600 text-slate-700 dark:text-slate-200'
              }`}
            >
              <FileText className="h-4 w-4 text-indigo-500" />
              <span>Exam Blog</span>
            </Link>

            {/* Examlyn Pass (Testbook Pass Pro Model) */}
            <button 
              onClick={() => navigate('/user/pass')} 
              className="px-3 py-1.5 rounded-xl bg-amber-500/10 text-amber-800 dark:text-amber-300 hover:bg-amber-500/20 border border-amber-500/20 font-black transition-colors flex items-center gap-1.5 cursor-pointer ml-1"
            >
              <Zap className="h-3.5 w-3.5 text-amber-600" />
              <span>Pass Pro (₹49)</span>
            </button>

          </nav>

          {/* Right Action Buttons */}
          <div className="flex items-center gap-2 sm:gap-3">
            
            {/* Quick Search Button */}
            <button
              onClick={() => setSearchModalOpen(true)}
              className="p-2 sm:px-3 sm:py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-brand-400 bg-slate-50/80 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-all flex items-center gap-2 cursor-pointer text-xs font-semibold"
              title="Quick Search Exams"
            >
              <Search className="h-4 w-4" />
              <span className="hidden sm:inline">Search exams...</span>
              <kbd className="hidden md:inline px-1.5 py-0.5 text-[10px] font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-400">⌘K</kbd>
            </button>

            {/* Desktop Language Switcher Tag */}
            <button
              onClick={() => {
                triggerHaptic('light');
                setLangModalOpen(true);
              }}
              className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 text-xs font-black text-indigo-700 dark:text-indigo-300 transition-all cursor-pointer shadow-xs active:scale-95"
              title="Change Platform Language"
            >
              <Globe2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <span>{currentLang.nativeName} ({currentLang.shortLabel})</span>
            </button>

            {!isAuthenticated ? (
              <button
                onClick={handleOpenAuth}
                className="text-xs font-bold text-slate-700 dark:text-slate-200 px-3.5 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors hidden sm:inline-flex cursor-pointer"
              >
                Sign In
              </button>
            ) : (
              <button
                onClick={() => navigate('/user/profile')}
                className="text-xs font-bold text-slate-700 dark:text-slate-200 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-200 transition-colors hidden sm:inline-flex items-center gap-1.5 cursor-pointer"
              >
                <UserIcon className="h-3.5 w-3.5 text-brand-500" />
                <span>{user?.name ? user.name.split(' ')[0] : 'Candidate'}</span>
              </button>
            )}

            <Button
              variant="primary"
              size="sm"
              onClick={handleLaunchApp}
              className="text-xs font-extrabold bg-brand-600 hover:bg-brand-700 text-white rounded-xl shadow-xs px-4 py-2"
            >
              Start Free Test
            </Button>

            {/* Mobile Language Switcher Button */}
            <button
              onClick={() => {
                triggerHaptic('light');
                setLangModalOpen(true);
              }}
              className="lg:hidden p-2 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/60 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 flex items-center gap-1 cursor-pointer text-xs font-black shadow-xs"
              title="Change Language"
            >
              <Globe2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <span className="text-[11px] font-black">{currentLang.shortLabel}</span>
            </button>

            {/* Mobile Hamburger Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 cursor-pointer"
              aria-label="Toggle Navigation Menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>

        </div>

        {/* ── MOBILE NAVIGATION DRAWER (ACCORDION STYLE) ── */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 py-4 space-y-3 animate-in fade-in shadow-xl max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <span className="text-xs font-black uppercase text-slate-400">Quick Portal Navigation</span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300 border border-brand-200">
                260+ Mocks
              </span>
            </div>

            {/* Mobile Language Switcher Row */}
            <div className="pb-1">
              <button
                onClick={() => {
                  triggerHaptic('light');
                  setLangModalOpen(true);
                }}
                className="w-full flex items-center justify-between p-2.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800/80 text-indigo-900 dark:text-indigo-200 font-bold text-xs shadow-xs"
              >
                <div className="flex items-center gap-2">
                  <Globe2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  <span>Language: {currentLang.name} ({currentLang.nativeName})</span>
                </div>
                <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-700">
                  Change ▾
                </span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs font-bold">
              <button 
                onClick={() => { setMobileMenuOpen(false); navigate('/user/tests'); }} 
                className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-left flex items-center gap-2"
              >
                <FileCheck className="h-4 w-4 text-emerald-500" /> Mock Tests
              </button>
              <button 
                onClick={() => { setMobileMenuOpen(false); navigate('/user/live-tests'); }} 
                className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 text-left flex items-center gap-2"
              >
                <Radio className="h-4 w-4 text-rose-500" /> Live Arena
              </button>
              <button 
                onClick={() => { setMobileMenuOpen(false); navigate('/user/omr-portal'); }} 
                className="p-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-700 text-left flex items-center gap-2"
              >
                <Printer className="h-4 w-4 text-indigo-500" /> Printable OMR
              </button>
              <button 
                onClick={() => { setMobileMenuOpen(false); navigate('/user/pass'); }} 
                className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-800 text-left flex items-center gap-2"
              >
                <Zap className="h-4 w-4 text-amber-600" /> Pass Pro (₹49)
              </button>
              <Link 
                to="/blog" 
                onClick={() => setMobileMenuOpen(false)} 
                className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-left flex items-center gap-2"
              >
                <FileText className="h-4 w-4 text-indigo-500" /> Exam Blog
              </Link>
              <button 
                onClick={() => { setMobileMenuOpen(false); navigate('/user/exams'); }} 
                className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-left flex items-center gap-2"
              >
                <BookOpen className="h-4 w-4 text-brand-500" /> All Syllabi
              </button>
            </div>

            {/* Mobile Categories Quick Jump */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-400 block mb-2">
                Popular Exam Categories:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {MEGA_CATEGORIES.map(c => (
                  <button
                    key={c.id}
                    onClick={() => {
                      setMobileMenuOpen(false);
                      navigate(c.viewAllRoute);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold"
                  >
                    {c.shortLabel}
                  </button>
                ))}
              </div>
            </div>

          </div>
        )}
      </header>

      {/* ── SEARCH MODAL OVERLAY (CMD+K) ── */}
      {searchModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-start justify-center pt-20 p-4 animate-in fade-in">
          <div className="w-full max-w-xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center gap-3">
              <Search className="h-5 w-5 text-slate-400" />
              <input
                type="text"
                autoFocus
                placeholder="Search exams, e.g. Bihar Police, SSC CGL, Class 10th..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-transparent border-none outline-hidden text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-400"
              />
              <button 
                onClick={() => { setSearchModalOpen(false); setSearchQuery(''); }}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[360px] overflow-y-auto p-2">
              {searchQuery.trim() === '' ? (
                <div className="p-4 text-center">
                  <span className="text-xs font-bold text-slate-400 block mb-2">Trending Searches:</span>
                  <div className="flex flex-wrap justify-center gap-1.5">
                    {['Bihar Police Constable', 'SSC CGL', 'Railway NTPC', 'Class 10th Matric', 'SBI Clerk'].map((tag, i) => (
                      <button
                        key={i}
                        onClick={() => setSearchQuery(tag)}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200"
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                </div>
              ) : filteredSearchResults.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500 font-semibold">
                  No direct exam found for "{searchQuery}". Try exploring our <button onClick={() => { setSearchModalOpen(false); navigate('/user/exams'); }} className="text-brand-600 font-bold underline">full exam catalog</button>.
                </div>
              ) : (
                <div className="space-y-1">
                  {filteredSearchResults.map((exam) => (
                    <div
                      key={exam.id}
                      onClick={() => {
                        setSearchModalOpen(false);
                        navigate(exam.testRoute);
                      }}
                      className="p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between cursor-pointer transition-colors"
                    >
                      <div>
                        <h4 className="text-xs font-extrabold text-slate-900 dark:text-white">
                          {exam.title}
                        </h4>
                        <p className="text-[10px] text-slate-400">
                          {exam.conductingBody} • {exam.mocksCount > 0 ? `${exam.mocksCount} Mocks` : 'Official Series'}
                        </p>
                      </div>
                      <span className="text-[11px] font-bold text-brand-600 flex items-center gap-0.5">
                        Open <ChevronRight className="h-3 w-3" />
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <AuthModal />
      <LanguageSelectorModal isOpen={langModalOpen} onClose={() => setLangModalOpen(false)} />
    </>
  );
};
