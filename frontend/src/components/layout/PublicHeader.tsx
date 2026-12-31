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
  ExternalLink,
  PlayCircle
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useStore } from '../../store/useStore';
import { studentApi } from '../../lib/api';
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

const getMegaCategoryIcon = (type?: string, name = '') => {
  const s = `${type || ''} ${name}`.toLowerCase();
  if (s.includes('police') || s.includes('defence')) return Shield;
  if (s.includes('rail') || s.includes('rrb')) return Train;
  if (s.includes('bank') || s.includes('ibps') || s.includes('sbi')) return Landmark;
  if (s.includes('school') || s.includes('board') || s.includes('class')) return GraduationCap;
  if (s.includes('college') || s.includes('jee') || s.includes('neet') || s.includes('tech')) return Brain;
  if (s.includes('psc')) return Layers;
  return Building2;
};

const getMegaCategoryColor = (type?: string, name = '') => {
  const s = `${type || ''} ${name}`.toLowerCase();
  if (s.includes('police') || s.includes('defence')) return 'text-rose-600 bg-rose-50 border-rose-200 dark:bg-rose-950/40 dark:text-rose-400';
  if (s.includes('bank') || s.includes('school')) return 'text-amber-700 bg-amber-50 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400';
  if (s.includes('college') || s.includes('jee') || s.includes('neet')) return 'text-emerald-700 bg-emerald-50 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400';
  return 'text-brand-700 bg-brand-50 border-brand-200 dark:bg-brand-950/40 dark:text-brand-400';
};

const MEGA_CATEGORIES: MegaCategory[] = [];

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

  const { data: catTree = [] } = useQuery({
    queryKey: ['public-header-category-tree'],
    queryFn: () => studentApi.getCategoryTree(),
    staleTime: 1000 * 60 * 2,
  });

  const { data: hierarchyTree = [] } = useQuery({
    queryKey: ['public-header-hierarchy-tree'],
    queryFn: () => studentApi.getHierarchyTree(),
    staleTime: 1000 * 60 * 2,
  });

  const dynamicMegaCategories: MegaCategory[] = React.useMemo(() => {
    const examMap = new Map<string, any[]>();
    (hierarchyTree || []).forEach((n: any) => {
      const cId = String(n._id || n.id);
      const list = [...(n.exams || [])];
      (n.groups || []).forEach((g: any) => list.push(...(g.exams || [])));
      examMap.set(
        cId,
        list.filter((e, i, a) => a.findIndex((x) => String(x._id || x.id) === String(e._id || e.id)) === i)
      );
    });

    return (catTree || []).map((cat: any) => {
      const directExams = examMap.get(String(cat._id)) || [];
      const childItems = (cat.children || []).map((ch: any) => ({
        id: ch.slug || String(ch._id),
        title: ch.name,
        conductingBody: ch.board || ch.classStandard || `${cat.name} Track`,
        mocksCount: 0,
        freeCount: 0,
        eligibility: ch.stream || 'Active',
        testRoute: `/user/explore/${ch.slug || ch._id}`,
        syllabusRoute: `/user/courses`,
      }));
      const examItems = directExams.map((ex: any) => ({
        id: ex.slug || String(ex._id || ex.id),
        title: ex.name,
        conductingBody: ex.conductingBody || cat.name,
        mocksCount: 0,
        freeCount: 0,
        eligibility: 'Active Exam',
        testRoute: `/user/tests?exam=${encodeURIComponent(ex.slug || ex._id)}`,
        syllabusRoute: `/user/exams/${ex.slug || ex._id}/syllabus`,
      }));
      return {
        id: cat.slug || String(cat._id),
        name: cat.name,
        shortLabel: cat.name,
        icon: getMegaCategoryIcon(cat.type, cat.name),
        badge: `${childItems.length + examItems.length}`,
        color: getMegaCategoryColor(cat.type, cat.name),
        viewAllRoute: `/user/explore/${cat.slug || cat._id}`,
        exams: [...childItems, ...examItems].slice(0, 8),
      };
    });
  }, [catTree, hierarchyTree]);

  const megaCategoriesList = dynamicMegaCategories.length > 0 ? dynamicMegaCategories : MEGA_CATEGORIES;

  const activeCategory = megaCategoriesList.find(c => c.id === activeCategoryId) || megaCategoriesList[0];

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
    : megaCategoriesList.flatMap(cat => cat.exams).filter(e => 
        e.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        e.conductingBody.toLowerCase().includes(searchQuery.toLowerCase())
      );

  return (
    <>
      <header className="sticky top-0 z-50 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 w-full transition-colors">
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
                      
                      {megaCategoriesList.length === 0 ? (
                        <p className="px-3 py-6 text-xs text-slate-500">No active categories yet.</p>
                      ) : megaCategoriesList.map(category => {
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
                      {activeCategory ? (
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
                      ) : (
                        <div className="py-16 text-center text-xs text-slate-500">
                          Activate categories in Super Admin to display them here.
                        </div>
                      )}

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
                          className="font-bold text-brand-700 dark:text-brand-400 hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          <span>Coaching OMR Portal</span>
                        </button>
                      </div>

                    </div>

                  </div>
                </div>
              )}
            </div>

            {/* Video Batches Direct Link */}
            <button 
              onClick={() => navigate('/user/courses')} 
              className="px-3 py-2 rounded-xl hover:bg-brand-50 dark:hover:bg-brand-950/40 text-brand-700 dark:text-brand-300 hover:text-brand-800 transition-colors flex items-center gap-1.5 cursor-pointer font-bold"
            >
              <PlayCircle className="h-4 w-4 text-brand-700 dark:text-brand-400" />
              <span>Video Batches</span>
            </button>

            {/* Test Series Direct Link */}
            <button 
              onClick={() => navigate('/user/tests')} 
              className="px-3 py-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-brand-700 transition-colors flex items-center gap-1.5 cursor-pointer font-bold"
            >
              <FileCheck className="h-4 w-4 text-emerald-600" />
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

            {/* Coaching OMR Portal */}
            <button 
              onClick={() => navigate('/user/omr-portal')} 
              className="px-3 py-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/70 text-brand-700 dark:text-brand-400 hover:text-brand-800 transition-colors flex items-center gap-1.5 cursor-pointer font-bold"
            >
              <Printer className="h-4 w-4 text-brand-700 dark:text-brand-400" />
              <span>Printable OMR</span>
            </button>

            {/* Exam Blog & Guides */}
            <Link 
              to="/blog" 
              className={`px-3 py-2 rounded-xl transition-colors flex items-center gap-1.5 font-bold ${
                location.pathname.startsWith('/blog')
                  ? 'bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-400 font-bold'
                  : 'hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-brand-700 text-slate-700 dark:text-slate-200'
              }`}
            >
              <FileText className="h-4 w-4 text-brand-700 dark:text-brand-400" />
              <span>Exam Blog</span>
            </Link>

            {/* Examlyn Pass */}
            <button 
              onClick={() => navigate('/user/pass')} 
              className="px-3 py-1.5 rounded-lg bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/50 border border-amber-200 dark:border-amber-800 font-semibold transition-colors flex items-center gap-1.5 cursor-pointer ml-1"
            >
              <Zap className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
              <span>Pass</span>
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
              className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-brand-200 dark:border-brand-800 bg-brand-50/70 dark:bg-brand-950/40 hover:bg-brand-100 dark:hover:bg-brand-900/50 text-xs font-bold text-brand-800 dark:text-brand-300 transition-all cursor-pointer shadow-xs active:scale-95"
              title="Change Platform Language"
            >
              <Globe2 className="h-4 w-4 text-brand-700 dark:text-brand-400" />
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
              className="lg:hidden p-2 rounded-xl border border-brand-200 dark:border-brand-800 bg-brand-50/60 dark:bg-brand-950/40 text-brand-800 dark:text-brand-300 hover:bg-brand-100 flex items-center gap-1 cursor-pointer text-xs font-bold shadow-xs"
              title="Change Language"
            >
              <Globe2 className="h-4 w-4 text-brand-700 dark:text-brand-400" />
              <span className="text-[11px] font-bold">{currentLang.shortLabel}</span>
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
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Navigation</span>
            </div>

            {/* Mobile Language Switcher Row */}
            <div className="pb-1">
              <button
                onClick={() => {
                  triggerHaptic('light');
                  setLangModalOpen(true);
                }}
                className="w-full flex items-center justify-between p-2.5 rounded-xl bg-brand-50/70 dark:bg-brand-950/50 border border-brand-200 dark:border-brand-800/80 text-brand-900 dark:text-brand-200 font-bold text-xs shadow-xs"
              >
                <div className="flex items-center gap-2">
                  <Globe2 className="h-4 w-4 text-brand-700 dark:text-brand-400" />
                  <span>Language: {currentLang.name} ({currentLang.nativeName})</span>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 text-brand-700 dark:text-brand-400 border border-brand-200 dark:border-brand-700">
                  Change ▾
                </span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs font-bold">
              <button 
                onClick={() => { setMobileMenuOpen(false); navigate('/user/courses'); }} 
                className="p-3 rounded-xl bg-brand-50 dark:bg-brand-950/60 border border-brand-200 dark:border-brand-800 text-brand-800 dark:text-brand-300 text-left flex items-center gap-2"
              >
                <PlayCircle className="h-4 w-4 text-brand-700 dark:text-brand-400" /> Video Batches
              </button>
              <button 
                onClick={() => { setMobileMenuOpen(false); navigate('/user/tests'); }} 
                className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-left flex items-center gap-2"
              >
                <FileCheck className="h-4 w-4 text-emerald-600" /> Mock Tests
              </button>
              <button 
                onClick={() => { setMobileMenuOpen(false); navigate('/user/live-tests'); }} 
                className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-left flex items-center gap-2"
              >
                <Radio className="h-4 w-4 text-rose-500" /> Live Arena
              </button>
              <button 
                onClick={() => { setMobileMenuOpen(false); navigate('/user/omr-portal'); }} 
                className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-left flex items-center gap-2"
              >
                <Printer className="h-4 w-4 text-brand-700 dark:text-brand-400" /> Printable OMR
              </button>
              <button 
                onClick={() => { setMobileMenuOpen(false); navigate('/user/pass'); }} 
                className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-left flex items-center gap-2"
              >
                <Zap className="h-4 w-4 text-amber-600" /> Pass Plans
              </button>
              <Link 
                to="/blog" 
                onClick={() => setMobileMenuOpen(false)} 
                className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-left flex items-center gap-2"
              >
                <FileText className="h-4 w-4 text-brand-700 dark:text-brand-400" /> Exam Blog
              </Link>
              <button 
                onClick={() => { setMobileMenuOpen(false); navigate('/user/exams'); }} 
                className="col-span-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-left flex items-center gap-2"
              >
                <BookOpen className="h-4 w-4 text-brand-700 dark:text-brand-400" /> All Syllabi & Boards
              </button>
            </div>

            {/* Mobile Categories Quick Jump */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-400 block mb-2">
                Popular Exam Categories:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {megaCategoriesList.map(c => (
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
