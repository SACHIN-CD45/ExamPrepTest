import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Compass,
  ChevronRight,
  School,
  GraduationCap,
  Building2,
  Landmark,
  ShieldCheck,
  Award,
  Sparkles,
  Layers,
  Search,
  Folder,
  BookOpen,
  ArrowRight,
  Target,
  Briefcase,
  Layers as LayersIcon
} from 'lucide-react';
import { studentApi } from '../../../lib/api';
import { triggerHaptic, cn } from '../../../lib/utils';

// Icon resolver
const getCategoryIcon = (iconName?: string, type?: string) => {
  switch (iconName || type) {
    case 'School':
    case 'schooling':
      return <School className="h-6 w-6 text-purple-500" />;
    case 'GraduationCap':
    case 'college':
      return <GraduationCap className="h-6 w-6 text-emerald-500" />;
    case 'Landmark':
    case 'banking':
      return <Landmark className="h-6 w-6 text-amber-500" />;
    case 'ShieldCheck':
    case 'police':
      return <ShieldCheck className="h-6 w-6 text-rose-500" />;
    case 'Building2':
    case 'central':
      return <Building2 className="h-6 w-6 text-blue-500" />;
    case 'Award':
    case 'teaching':
    case 'state':
      return <Award className="h-6 w-6 text-teal-500" />;
    default:
      return <Folder className="h-6 w-6 text-indigo-500" />;
  }
};

export const ExploreScreen: React.FC = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeDomainFilter, setActiveDomainFilter] = useState<string>('all');

  // Fetch 100% dynamic nested category tree from MongoDB
  const { data: categoryTree = [], isLoading } = useQuery({
    queryKey: ['explore-category-tree'],
    queryFn: () => studentApi.getCategoryTree(),
    staleTime: 1000 * 60 * 3,
  });

  const handleCategoryClick = (slug: string) => {
    triggerHaptic('medium');
    navigate(`/user/explore/${slug}`);
  };

  // Group dynamic categories by domain sector
  const categorizedSections = useMemo(() => {
    if (!categoryTree || categoryTree.length === 0) return [];

    const sections: {
      id: string;
      title: string;
      subtitle: string;
      badge: string;
      type: string;
      roots: any[];
    }[] = [];

    // 1. Schooling
    const schoolRoots = categoryTree.filter((c: any) => c.type === 'schooling' || c.slug === 'school');
    if (schoolRoots.length > 0) {
      sections.push({
        id: 'schooling',
        title: 'SCHOOL EDUCATION & BOARDS',
        subtitle: 'Class 9 to 12 across CBSE, ICSE, Bihar Board, UP Board, MP Board & State Boards.',
        badge: 'Class 9th - 12th',
        type: 'schooling',
        roots: schoolRoots,
      });
    }

    // 2. College & University Degrees
    const collegeDegreeRoots = categoryTree.filter((c: any) => 
      c.slug === 'college-degrees' || (c.type === 'college' && !c.slug.includes('entrance') && c.slug !== 'college')
    );
    if (collegeDegreeRoots.length > 0) {
      sections.push({
        id: 'college-degrees',
        title: 'COLLEGE & UNIVERSITY DEGREES',
        subtitle: 'B.Tech, BCA, B.Sc, B.Com, BA, Polytechnic, B.Ed, MBA, MCA, MBBS & Law degree curricula.',
        badge: 'Higher Education',
        type: 'college',
        roots: collegeDegreeRoots,
      });
    }

    // 3. College & National Entrance Exams
    const entranceRoots = categoryTree.filter((c: any) => 
      c.slug === 'college' || c.slug === 'college-entrance' || (c.type === 'college' && (c.slug.includes('entrance') || c.slug === 'college'))
    );
    if (entranceRoots.length > 0 && !sections.some(s => s.id === 'college-entrance')) {
      sections.push({
        id: 'college-entrance',
        title: 'COLLEGE & NATIONAL ENTRANCE EXAMS',
        subtitle: 'NEET UG, JEE Main & Advanced, CUET UG, CLAT Law & CAT MBA national entrances.',
        badge: 'National Entrances',
        type: 'college',
        roots: entranceRoots,
      });
    }

    // 4. Banking & Insurance
    const bankingRoots = categoryTree.filter((c: any) => c.type === 'banking' || c.slug.includes('banking'));
    if (bankingRoots.length > 0) {
      sections.push({
        id: 'banking',
        title: 'BANKING & FINANCIAL INSTITUTIONS',
        subtitle: 'SBI PO/Clerk, IBPS PO/Clerk, Regional Rural Banks (RRB) & RBI Grade B exams.',
        badge: 'High Frequency',
        type: 'banking',
        roots: bankingRoots,
      });
    }

    // 5. Central Government & SSC / Railways
    const centralRoots = categoryTree.filter((c: any) => 
      c.type === 'central' && !c.slug.includes('banking') && !c.slug.includes('defense')
    );
    if (centralRoots.length > 0) {
      sections.push({
        id: 'central',
        title: 'CENTRAL GOVT & SSC / RAILWAYS',
        subtitle: 'SSC CGL, CHSL, MTS, GD Constable, Railway RRB NTPC, Group D & ALP.',
        badge: 'National Level',
        type: 'central',
        roots: centralRoots,
      });
    }

    // 6. Police & Armed Forces
    const policeRoots = categoryTree.filter((c: any) => c.type === 'police' || c.slug.includes('police') || c.slug.includes('defense'));
    if (policeRoots.length > 0) {
      sections.push({
        id: 'police',
        title: 'POLICE & DEFENCE FORCES',
        subtitle: 'Bihar Police, UP Police, Delhi Police, MP Police, NDA, CDS & Indian Agniveer Scheme.',
        badge: 'Uniform Services',
        type: 'police',
        roots: policeRoots,
      });
    }

    // 7. State Government PSC & Teaching
    const stateRoots = categoryTree.filter((c: any) => 
      c.type === 'state' || c.type === 'teaching' || c.slug.includes('state')
    );
    if (stateRoots.length > 0) {
      sections.push({
        id: 'state',
        title: 'STATE GOVT PSC & TEACHING EXAMS',
        subtitle: 'BPSC (Bihar), UPPSC, MPPSC, JPSC, UKPSC, CTET Paper 1 & 2, Super TET & State TETs.',
        badge: 'State Public Services',
        type: 'state',
        roots: stateRoots,
      });
    }

    // 8. Any other custom domains
    const assignedIds = new Set(sections.flatMap(s => s.roots.map(r => r._id)));
    const otherRoots = categoryTree.filter((c: any) => !assignedIds.has(c._id));
    if (otherRoots.length > 0) {
      sections.push({
        id: 'other',
        title: 'ADDITIONAL SPECIALIZED DOMAINS',
        subtitle: 'Custom institutional categories managed dynamically via SuperAdmin.',
        badge: 'SuperAdmin Managed',
        type: 'custom',
        roots: otherRoots,
      });
    }

    return sections;
  }, [categoryTree]);

  // Apply search query across all sections and child nodes
  const filteredSections = useMemo(() => {
    if (!searchQuery && activeDomainFilter === 'all') return categorizedSections;

    return categorizedSections
      .filter(sec => activeDomainFilter === 'all' || sec.id === activeDomainFilter)
      .map(sec => {
        if (!searchQuery) return sec;
        const q = searchQuery.toLowerCase();

        const matchingRoots = sec.roots.filter((root: any) => {
          const rootMatch = root.name.toLowerCase().includes(q) || (root.description || '').toLowerCase().includes(q);
          const childMatch = root.children?.some((ch: any) => 
            ch.name.toLowerCase().includes(q) || (ch.description || '').toLowerCase().includes(q) || (ch.board || '').toLowerCase().includes(q)
          );
          return rootMatch || childMatch;
        });

        return { ...sec, roots: matchingRoots };
      })
      .filter(sec => sec.roots.length > 0);
  }, [categorizedSections, searchQuery, activeDomainFilter]);

  return (
    <div className="space-y-8 animate-fade-in w-full max-w-[1700px] mx-auto pb-16">

      {/* ── HEADER HERO BANNER ── */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0f0f2e] via-[#15153f] to-[#0a0a1e] text-white p-6 sm:p-8 border border-indigo-500/20 shadow-xl">
        <div className="absolute -top-20 -right-20 w-72 h-72 bg-brand-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 -left-20 w-72 h-72 bg-purple-500/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-4">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-500/20 text-brand-300 font-black text-[10px] border border-brand-500/30 uppercase tracking-wider">
              <Compass className="h-3.5 w-3.5" />
              Dynamic Multi-Sector Academic Taxonomy
            </span>
            <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/20 px-2 py-0.5 rounded-full border border-emerald-500/30">
              100% SuperAdmin Controlled
            </span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-black text-white leading-tight tracking-tight">
            Explore All <span className="bg-gradient-to-r from-brand-400 via-indigo-300 to-purple-400 bg-clip-text text-transparent">Categories & Streams</span>
          </h1>
          <p className="text-xs sm:text-sm text-indigo-200/80 leading-relaxed max-w-3xl">
            Complete centralized repository for School Boards (Class 9-12), College Degrees (B.Tech, BCA, B.Sc, B.Com, BA, MBA), National Entrances (JEE/NEET/CLAT/CAT), and All-India Recruitment (Banking, SSC, Railways, Police).
          </p>

          {/* Search Input */}
          <div className="relative max-w-xl pt-2">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 mt-1 h-4 w-4 text-indigo-300/70" />
            <input
              type="text"
              placeholder="Search Class 10, B.Tech, BCA, SBI Clerk, NEET, JEE, Bihar Police, CTET..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl text-xs sm:text-sm text-white placeholder:text-indigo-200/50 focus:outline-none focus:ring-2 focus:ring-brand-400/40 transition-all shadow-inner"
            />
          </div>

          {/* Quick Domain Filter Chips */}
          <div className="flex items-center gap-2 pt-2 overflow-x-auto pb-1 text-xs font-bold no-scrollbar">
            <button
              onClick={() => { triggerHaptic('light'); setActiveDomainFilter('all'); }}
              className={cn(
                "px-3.5 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap",
                activeDomainFilter === 'all'
                  ? "bg-white text-slate-900 shadow-md font-extrabold"
                  : "bg-white/10 text-indigo-200 hover:bg-white/20 hover:text-white"
              )}
            >
              🔥 All Streams
            </button>
            <button
              onClick={() => { triggerHaptic('light'); setActiveDomainFilter('schooling'); }}
              className={cn(
                "px-3.5 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap",
                activeDomainFilter === 'schooling'
                  ? "bg-white text-slate-900 shadow-md font-extrabold"
                  : "bg-white/10 text-indigo-200 hover:bg-white/20 hover:text-white"
              )}
            >
              🏫 School (Class 9-12)
            </button>
            <button
              onClick={() => { triggerHaptic('light'); setActiveDomainFilter('college-degrees'); }}
              className={cn(
                "px-3.5 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap",
                activeDomainFilter === 'college-degrees'
                  ? "bg-white text-slate-900 shadow-md font-extrabold"
                  : "bg-white/10 text-indigo-200 hover:bg-white/20 hover:text-white"
              )}
            >
              🎓 College Degrees (B.Tech / BCA / B.Sc)
            </button>
            <button
              onClick={() => { triggerHaptic('light'); setActiveDomainFilter('college-entrance'); }}
              className={cn(
                "px-3.5 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap",
                activeDomainFilter === 'college-entrance'
                  ? "bg-white text-slate-900 shadow-md font-extrabold"
                  : "bg-white/10 text-indigo-200 hover:bg-white/20 hover:text-white"
              )}
            >
              🚀 Entrances (JEE / NEET / CLAT)
            </button>
            <button
              onClick={() => { triggerHaptic('light'); setActiveDomainFilter('banking'); }}
              className={cn(
                "px-3.5 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap",
                activeDomainFilter === 'banking'
                  ? "bg-white text-slate-900 shadow-md font-extrabold"
                  : "bg-white/10 text-indigo-200 hover:bg-white/20 hover:text-white"
              )}
            >
              💰 Banking & Insurance
            </button>
            <button
              onClick={() => { triggerHaptic('light'); setActiveDomainFilter('central'); }}
              className={cn(
                "px-3.5 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap",
                activeDomainFilter === 'central'
                  ? "bg-white text-slate-900 shadow-md font-extrabold"
                  : "bg-white/10 text-indigo-200 hover:bg-white/20 hover:text-white"
              )}
            >
              🏢 Central SSC / Railways
            </button>
            <button
              onClick={() => { triggerHaptic('light'); setActiveDomainFilter('police'); }}
              className={cn(
                "px-3.5 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap",
                activeDomainFilter === 'police'
                  ? "bg-white text-slate-900 shadow-md font-extrabold"
                  : "bg-white/10 text-indigo-200 hover:bg-white/20 hover:text-white"
              )}
            >
              🛡️ Police & Defence
            </button>
            <button
              onClick={() => { triggerHaptic('light'); setActiveDomainFilter('state'); }}
              className={cn(
                "px-3.5 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap",
                activeDomainFilter === 'state'
                  ? "bg-white text-slate-900 shadow-md font-extrabold"
                  : "bg-white/10 text-indigo-200 hover:bg-white/20 hover:text-white"
              )}
            >
              🗺️ State PSC & Teaching
            </button>
          </div>
        </div>
      </div>

      {/* ── DYNAMIC CONTENT SECTIONS ── */}
      {isLoading ? (
        <div className="space-y-6">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-64 rounded-3xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
      ) : filteredSections.length === 0 ? (
        <div className="py-16 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 max-w-md mx-auto space-y-3">
          <Layers className="h-10 w-10 text-slate-400 mx-auto" />
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white">No Categories Found</h3>
          <p className="text-xs text-slate-500">
            {searchQuery ? 'No categories matched your search term.' : 'Categories will appear here dynamically once configured in SuperAdmin.'}
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {filteredSections.map((section) => (
            <div
              key={section.id}
              className="space-y-4 bg-white dark:bg-slate-900/60 p-5 sm:p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-xs"
            >
              {/* Section Title Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 border-b border-slate-100 dark:border-slate-800/80 pb-3.5">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-1.5">
                      <span>{section.title}</span>
                      <ArrowRight className="h-4 w-4 text-brand-600 dark:text-brand-400" />
                    </h2>
                    <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20">
                      {section.badge}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {section.subtitle}
                  </p>
                </div>

                {section.roots[0] && (
                  <button
                    onClick={() => handleCategoryClick(section.roots[0].slug)}
                    className="text-xs font-bold text-brand-600 dark:text-brand-400 hover:underline flex items-center gap-0.5 shrink-0 self-start sm:self-auto cursor-pointer"
                  >
                    <span>View all ({section.roots.reduce((acc, r) => acc + (r.children?.length || 1), 0)})</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {/* Grid of Dynamic Child Subcategories */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 pt-1">
                {section.roots.flatMap((root: any) => {
                  // If root has children, render its children; otherwise render root itself
                  const itemsToRender = (root.children && root.children.length > 0) ? root.children : [root];
                  
                  return itemsToRender.map((cat: any) => {
                    const icon = getCategoryIcon(cat.icon, cat.type || root.type);
                    const subCount = cat.children?.length || 0;

                    return (
                      <button
                        key={cat._id}
                        onClick={() => handleCategoryClick(cat.slug)}
                        className="group p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 hover:bg-white dark:hover:bg-slate-800 border border-slate-200/70 dark:border-slate-700/60 hover:border-brand-500/60 hover:shadow-md transition-all text-left flex flex-col justify-between space-y-3 cursor-pointer active:scale-98 min-h-[140px]"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/60 dark:border-slate-700/60 group-hover:scale-110 transition-transform shadow-2xs">
                              {icon}
                            </div>
                            {cat.board && (
                              <span className="text-[9px] font-extrabold px-2 py-0.5 rounded-md bg-purple-500/10 text-purple-600 dark:text-purple-400">
                                {cat.board}
                              </span>
                            )}
                            {cat.classStandard && (
                              <span className="text-[9px] font-extrabold px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-400">
                                Class {cat.classStandard}
                              </span>
                            )}
                            {cat.stream && (
                              <span className="text-[9px] font-extrabold px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                                {cat.stream}
                              </span>
                            )}
                          </div>

                          <div>
                            <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors line-clamp-1">
                              {cat.name}
                            </h3>
                            <p className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5">
                              {cat.description || 'Practice tests, mock papers, chapter tests & syllabus.'}
                            </p>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-slate-200/40 dark:border-slate-700/40 flex items-center justify-between text-[11px] font-bold text-brand-600 dark:text-brand-400">
                          <span>{subCount > 0 ? `${subCount} Sub-options` : 'Explore Series'}</span>
                          <ChevronRight className="h-3 w-3 group-hover:translate-x-1 transition-transform" />
                        </div>
                      </button>
                    );
                  });
                })}
              </div>
            </div>
          ))}
        </div>
      )}

    </div>
  );
};

export default ExploreScreen;
