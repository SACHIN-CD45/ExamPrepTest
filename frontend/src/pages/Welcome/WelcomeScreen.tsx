import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  ChevronRight,
  ChevronLeft,
  Search,
  Layers,
  BookOpen,
  Shield,
  GraduationCap,
  Building2,
  Landmark,
  CheckCircle2,
  Loader2,
  FolderOpen,
  PlayCircle,
  FileCheck2,
  ScanLine,
  Printer,
  WifiOff,
  RefreshCw
} from 'lucide-react';
import { useStore } from '../../store/useStore';
import { studentApi } from '../../lib/api';
import { triggerHaptic, cn } from '../../lib/utils';
import { AuthModal } from '../../components/Auth/AuthModal';

const getCatIcon = (type?: string, name = '') => {
  const s = `${type || ''} ${name}`.toLowerCase();
  if (s.includes('school') || s.includes('board') || s.includes('class')) return <BookOpen className="w-5 h-5" />;
  if (s.includes('police') || s.includes('defence')) return <Shield className="w-5 h-5" />;
  if (s.includes('bank') || s.includes('ibps') || s.includes('sbi')) return <Landmark className="w-5 h-5" />;
  if (s.includes('college') || s.includes('tech') || s.includes('degree')) return <GraduationCap className="w-5 h-5" />;
  if (s.includes('ssc') || s.includes('railway') || s.includes('psc')) return <Building2 className="w-5 h-5" />;
  return <Layers className="w-5 h-5" />;
};

const INTRO_SLIDES = [
  {
    id: 'batches',
    icon: PlayCircle,
    image: '/images/hero-edtech-aspirants.jpg',
    accent: 'bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300',
    title: 'Structured Video Batches & Notes',
    description:
      'Watch chapter-wise free and Pro video classes, read revision PDFs, and track lecture completion synced live from the cloud.',
    highlights: ['Free & Pro batches synced live', 'Chapter-wise notes & progress tracking'],
  },
  {
    id: 'cbt-omr',
    icon: FileCheck2,
    image: '/images/hero-students-cbt.jpg',
    accent: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
    title: 'CBT Mock Tests & Teacher OMR Kits',
    description:
      'Practice in a real computer-based test hall with bilingual questions and instant scorecards. Teachers can print A4 booklets and OMR sheets.',
    highlights: ['Timed bilingual CBT test engine', '1-click printable paper & OMR kits for coaching'],
  },
  {
    id: 'ai-scan',
    icon: ScanLine,
    image: '/images/welcome-ai-doubt.jpg',
    accent: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
    title: 'AI Photo Doubt Scanner',
    description:
      'Stuck on a maths, science, or reasoning question? Click a photo or type your doubt for step-by-step bilingual explanations.',
    highlights: ['Camera read & scan powered by Vision AI', 'Step-by-step solutions with formulas & tricks'],
  },
];

export const WelcomeScreen: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated, openAuthModal, setTargetGoal } = useStore();
  // 0, 1, 2 = App Intro Slides; 3 = Live Cloud Goal Picker
  const [step, setStep] = useState<number>(0);
  const [selectedParent, setSelectedParent] = useState<any | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Live SuperAdmin-controlled active category tree (zero hardcoded exams/classes)
  const {
    data: catTree = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['welcome-live-category-tree'],
    queryFn: () => studentApi.getCategoryTree(),
    staleTime: 1000 * 30,
    retry: 1,
  });

  const { data: hierarchyTree = [] } = useQuery({
    queryKey: ['welcome-live-hierarchy'],
    queryFn: () => studentApi.getHierarchyTree(),
    staleTime: 1000 * 30,
    retry: 1,
  });

  const examsByCat = useMemo(() => {
    const map = new Map<string, any[]>();
    (hierarchyTree || []).forEach((n: any) => {
      const cId = String(n._id || n.id);
      const list = [...(n.exams || [])];
      (n.groups || []).forEach((g: any) => list.push(...(g.exams || [])));
      map.set(
        cId,
        list.filter((e, i, a) => a.findIndex((x) => String(x._id || x.id) === String(e._id || e.id)) === i)
      );
    });
    return map;
  }, [hierarchyTree]);

  const flatSearchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const out: any[] = [];
    const walk = (nodes: any[], parent = '') => {
      nodes.forEach((n) => {
        if (n.name.toLowerCase().includes(q) || parent.toLowerCase().includes(q)) {
          out.push({ id: n.slug || String(n._id), name: n.name, sub: parent || 'Category', categoryId: String(n._id), categoryName: n.name });
        }
        (examsByCat.get(String(n._id)) || []).forEach((ex) => {
          if (ex.name.toLowerCase().includes(q)) {
            out.push({ id: ex.slug || String(ex._id), name: ex.name, sub: n.name, categoryId: String(n._id), categoryName: n.name });
          }
        });
        if (n.children?.length) walk(n.children, n.name);
      });
    };
    walk(catTree);
    return out;
  }, [searchQuery, catTree, examsByCat]);

  const completeAndEnter = (goal?: { id: string; name: string; categoryId?: string; categoryName?: string }) => {
    triggerHaptic('medium');
    localStorage.setItem('examlyn_seen_welcome', 'true');
    localStorage.setItem('examlyn_onboarding_completed', 'true');
    if (goal) {
      setTargetGoal(goal.id, goal.name, 'All India', {
        categoryId: goal.categoryId,
        categoryName: goal.categoryName,
      });
    } else {
      setTargetGoal('all', 'All Exams & Courses', 'All India');
    }
    navigate('/user/home');
  };

  const handleTapCategory = (node: any) => {
    const children = node.children || [];
    const exams = examsByCat.get(String(node._id)) || [];
    if (children.length > 0 || exams.length > 0) {
      triggerHaptic('light');
      setSelectedParent(node);
    } else {
      completeAndEnter({
        id: node.slug || String(node._id),
        name: node.name,
        categoryId: String(node._id),
        categoryName: node.name,
      });
    }
  };

  const isGoalStep = step >= INTRO_SLIDES.length;
  const activeSlide = INTRO_SLIDES[Math.min(step, INTRO_SLIDES.length - 1)];
  const SlideIcon = activeSlide.icon;

  return (
    <div className="min-h-dvh bg-white dark:bg-[#0F172A] text-slate-900 dark:text-white flex flex-col justify-between overflow-x-clip">
      {/* Flat Material 3 Top Bar */}
      <header className="pt-safe border-b border-slate-200/70 dark:border-slate-800/80">
        <div className="px-4 h-14 flex items-center justify-between max-w-2xl w-full mx-auto">
        <div className="flex items-center gap-2">
          <img src="/mobileappexamlyn.webp" alt="Examlyn" className="h-7 w-7 rounded-md object-contain" />
          <span className="text-[16px] font-bold tracking-tight">Examlyn</span>
        </div>

        <div className="flex items-center gap-1">
          {!isAuthenticated && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                openAuthModal();
              }}
              className="px-3 h-10 text-[13px] font-semibold text-brand-700 dark:text-brand-300 cursor-pointer"
            >
              Sign In
            </button>
          )}
          {!isGoalStep ? (
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                setStep(INTRO_SLIDES.length);
              }}
              className="px-3 h-10 text-[13px] font-medium text-slate-500 dark:text-slate-400 cursor-pointer"
            >
              Skip
            </button>
          ) : (
            <button
              type="button"
              onClick={() => completeAndEnter()}
              className="px-3 h-10 text-[13px] font-medium text-slate-500 dark:text-slate-400 cursor-pointer"
            >
              Explore All
            </button>
          )}
        </div>
        </div>
      </header>

      {/* Main Content */}
      {!isGoalStep ? (
        <main className="flex-1 w-full max-w-xl mx-auto px-4 sm:px-5 py-5 sm:py-7 flex flex-col justify-center gap-5">
          {/* Editorial Onboarding Hero Photograph */}
          <div className="relative w-full aspect-[16/10] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 shadow-subtle">
            <img
              src={activeSlide.image}
              alt={activeSlide.title}
              className="w-full h-full object-cover transition-opacity duration-300"
              loading="eager"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = '/images/hero-edtech-aspirants.jpg';
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#041D3D]/60 via-transparent to-transparent" />
            <div className="absolute bottom-3 left-3 flex items-center gap-2">
              <span className={cn('w-8 h-8 rounded-lg flex items-center justify-center bg-white/95 shadow-sm', 'text-brand-700')}>
                <SlideIcon className="w-4 h-4" strokeWidth={2.2} />
              </span>
              <span className="px-2.5 py-1 rounded-md bg-white/95 text-[11px] font-semibold text-slate-900 shadow-sm">
                Step {step + 1} of {INTRO_SLIDES.length}
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <h1 className="text-[22px] sm:text-[26px] font-bold tracking-tight leading-snug text-slate-900 dark:text-white">
              {activeSlide.title}
            </h1>
            <p className="text-[14px] leading-relaxed text-slate-600 dark:text-slate-400">
              {activeSlide.description}
            </p>
          </div>

          <ul className="space-y-2 pt-3 border-t border-slate-200/70 dark:border-slate-800">
            {activeSlide.highlights.map((h) => (
              <li key={h} className="flex items-center gap-2.5 text-[13.5px] font-medium text-slate-700 dark:text-slate-300">
                <CheckCircle2 className="w-4 h-4 text-brand-700 dark:text-brand-400 shrink-0" />
                <span>{h}</span>
              </li>
            ))}
          </ul>

          {/* Compact Educator Note on CBT Slide */}
          {activeSlide.id === 'cbt-omr' && (
            <div className="flex items-center gap-2 text-[12px] text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl px-3 py-2.5">
              <Printer className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Coaching teachers can download printable test papers &amp; OMR sheets anytime.</span>
            </div>
          )}
        </main>
      ) : (
        <main className="flex-1 w-full max-w-2xl mx-auto px-4 py-5 flex flex-col gap-4">
          <div className="space-y-1.5">
            {selectedParent && !searchQuery.trim() ? (
              <button
                type="button"
                onClick={() => setSelectedParent(null)}
                className="inline-flex items-center gap-1 text-[13px] font-semibold text-brand-700 dark:text-brand-400 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                All categories
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStep(INTRO_SLIDES.length - 1)}
                className="inline-flex items-center gap-1 text-[13px] font-medium text-slate-500 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                Back
              </button>
            )}
            <h1 className="text-[22px] font-bold tracking-tight">
              {selectedParent && !searchQuery.trim() ? selectedParent.name : 'Choose your goal'}
            </h1>
            <p className="text-[13.5px] text-slate-600 dark:text-slate-400">
              Loaded live from Examlyn Cloud. Switch anytime from the top bar.
            </p>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search active category or exam..."
              className="w-full h-11 pl-10 pr-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-[15px] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-600/40"
            />
          </div>

          <div className="flex-1 overflow-y-auto">
            {isLoading ? (
              <div className="py-14 flex flex-col items-center gap-2 text-slate-500">
                <Loader2 className="w-6 h-6 animate-spin text-brand-700" />
                <span className="text-xs">Connecting to Examlyn cloud...</span>
              </div>
            ) : isError ? (
              <div className="py-12 text-center space-y-3 border-y border-slate-200 dark:border-slate-800">
                <WifiOff className="w-8 h-8 text-amber-600 mx-auto" />
                <div className="space-y-1">
                  <p className="text-sm font-semibold">Cannot reach Examlyn server</p>
                  <p className="text-xs text-slate-500 max-w-xs mx-auto">
                    Categories are loaded from the cloud (no hardcoded data). Check your internet and try again.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => refetch()}
                  className="inline-flex items-center gap-1.5 px-4 h-10 rounded-full bg-brand-700 text-white text-xs font-semibold cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Retry
                </button>
              </div>
            ) : searchQuery.trim() ? (
              flatSearchResults.length === 0 ? (
                <div className="py-12 text-center text-sm text-slate-500">No matching category found.</div>
              ) : (
                <div className="divide-y divide-slate-200/80 dark:divide-slate-800">
                  {flatSearchResults.map((item) => (
                    <button
                      key={`${item.id}-${item.name}`}
                      type="button"
                      onClick={() => completeAndEnter(item)}
                      className="w-full py-3.5 flex items-center justify-between text-left active:bg-slate-50 dark:active:bg-slate-800/60 cursor-pointer"
                    >
                      <div>
                        <p className="text-[14.5px] font-semibold">{item.name}</p>
                        <p className="text-[12px] text-slate-500">{item.sub}</p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    </button>
                  ))}
                </div>
              )
            ) : selectedParent ? (
              <div className="divide-y divide-slate-200/80 dark:divide-slate-800">
                <button
                  type="button"
                  onClick={() =>
                    completeAndEnter({
                      id: selectedParent.slug || String(selectedParent._id),
                      name: selectedParent.name,
                      categoryId: String(selectedParent._id),
                      categoryName: selectedParent.name,
                    })
                  }
                  className="w-full py-3.5 flex items-center justify-between text-left text-brand-700 dark:text-brand-300 font-semibold cursor-pointer"
                >
                  <span>All inside {selectedParent.name}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                {(selectedParent.children || []).map((child: any) => (
                  <button
                    key={child._id}
                    type="button"
                    onClick={() => handleTapCategory(child)}
                    className="w-full py-3.5 flex items-center justify-between text-left cursor-pointer"
                  >
                    <span className="text-[14.5px] font-medium">{child.name}</span>
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  </button>
                ))}
                {(examsByCat.get(String(selectedParent._id)) || []).map((ex: any) => (
                  <button
                    key={ex._id || ex.id}
                    type="button"
                    onClick={() =>
                      completeAndEnter({
                        id: ex.slug || String(ex._id || ex.id),
                        name: ex.name,
                        categoryId: String(selectedParent._id),
                        categoryName: selectedParent.name,
                      })
                    }
                    className="w-full py-3.5 flex items-center justify-between text-left cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-[14.5px] font-medium truncate">{ex.name}</p>
                      {ex.conductingBody && <p className="text-[12px] text-slate-500 truncate">{ex.conductingBody}</p>}
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </button>
                ))}
              </div>
            ) : catTree.length === 0 ? (
              <div className="py-12 text-center space-y-1.5 border-y border-slate-200 dark:border-slate-800">
                <FolderOpen className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-sm font-semibold">No active categories configured</p>
                <p className="text-xs text-slate-500">Enable categories in Super Admin and they will appear here automatically.</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-200/80 dark:divide-slate-800">
                {catTree.map((cat: any) => {
                  const subCount = (cat.children?.length || 0) + (examsByCat.get(String(cat._id))?.length || 0);
                  return (
                    <button
                      key={cat._id}
                      type="button"
                      onClick={() => handleTapCategory(cat)}
                      className="w-full py-3.5 flex items-center justify-between gap-3 text-left active:bg-slate-50 dark:active:bg-slate-800/50 cursor-pointer"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <span className="text-brand-700 dark:text-brand-400 shrink-0">
                          {getCatIcon(cat.type, cat.name)}
                        </span>
                        <div className="min-w-0">
                          <p className="text-[15px] font-semibold truncate">{cat.name}</p>
                          <p className="text-[12px] text-slate-500">{subCount > 0 ? `${subCount} options` : 'Open category'}</p>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </main>
      )}

      {/* Material 3 Footer Actions */}
      <footer className="px-5 py-4 pb-safe max-w-2xl w-full mx-auto border-t border-slate-200/70 dark:border-slate-800/80">
        {!isGoalStep ? (
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-1.5">
              {INTRO_SLIDES.map((s, idx) => (
                <span
                  key={s.id}
                  className={cn(
                    'h-2 rounded-full transition-all',
                    idx === step ? 'w-6 bg-brand-700' : 'w-2 bg-slate-300 dark:bg-slate-700'
                  )}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                setStep((prev) => prev + 1);
              }}
              className="h-11 px-6 rounded-full bg-brand-700 hover:bg-brand-800 text-white text-[14px] font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <span>{step === INTRO_SLIDES.length - 1 ? 'Choose Goal' : 'Next'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => completeAndEnter()}
            className="w-full h-11 rounded-full bg-brand-700 hover:bg-brand-800 text-white text-[14px] font-semibold flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Open Examlyn</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
        <p className="text-[11px] text-center text-slate-400 mt-3">
          Examlyn • Developed by SumioTech
        </p>
      </footer>

      <AuthModal />
    </div>
  );
};
