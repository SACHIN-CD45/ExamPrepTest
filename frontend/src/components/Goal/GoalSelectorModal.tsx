import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useQuery } from '@tanstack/react-query';
import { 
  Target, 
  Search, 
  Sparkles, 
  CheckCircle2, 
  X, 
  ShieldCheck, 
  GraduationCap, 
  BookOpen, 
  Radio, 
  Building2, 
  ChevronRight,
  Flame,
  Award
} from 'lucide-react';
import { useStore } from '../../store/useStore';
import { studentApi } from '../../lib/api';
import { triggerHaptic } from '../../lib/utils';

interface GoalSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export interface GoalPreset {
  id: string;
  slug?: string;
  name: string;
  category: string;
  categoryTag: string;
  state: string;
  popular?: boolean;
  totalMocks: string;
  daysLeft?: number;
  targetCutoff: number;
}

export const GOAL_PRESETS: GoalPreset[] = [
  // ── 1. STATE POLICE ──
  {
    id: 'bihar_police_constable',
    name: 'Bihar Police Constable (CSBC)',
    category: 'State Police',
    categoryTag: 'Police',
    state: 'Bihar',
    popular: true,
    totalMocks: 'Official Series',
    daysLeft: 45,
    targetCutoff: 78,
  },
  {
    id: 'bihar_si_bpssc',
    name: 'Bihar Police SI Sub-Inspector (BPSSC)',
    category: 'State Police',
    categoryTag: 'Police',
    state: 'Bihar',
    popular: true,
    totalMocks: 'Official Series',
    daysLeft: 60,
    targetCutoff: 82,
  },
  {
    id: 'up_police_constable',
    name: 'UP Police Constable 2026',
    category: 'State Police',
    categoryTag: 'Police',
    state: 'Uttar Pradesh',
    popular: true,
    totalMocks: 'Official Series',
    daysLeft: 38,
    targetCutoff: 76,
  },
  {
    id: 'up_police_si',
    name: 'UP Police Sub Inspector (UPSI)',
    category: 'State Police',
    categoryTag: 'Police',
    state: 'Uttar Pradesh',
    totalMocks: 'Official Series',
    daysLeft: 55,
    targetCutoff: 80,
  },
  {
    id: 'mp_police_constable',
    name: 'MP Police Constable (ESB)',
    category: 'State Police',
    categoryTag: 'Police',
    state: 'Madhya Pradesh',
    totalMocks: 'Official Series',
    daysLeft: 50,
    targetCutoff: 74,
  },
  {
    id: 'rajasthan_police_constable',
    name: 'Rajasthan Police Constable',
    category: 'State Police',
    categoryTag: 'Police',
    state: 'Rajasthan',
    totalMocks: 'Official Series',
    daysLeft: 48,
    targetCutoff: 75,
  },

  // ── 2. CENTRAL SSC ──
  {
    id: 'ssc_cgl_tier1',
    name: 'SSC CGL (Tier-I & Tier-II)',
    category: 'Staff Selection (SSC)',
    categoryTag: 'SSC',
    state: 'All India',
    popular: true,
    totalMocks: 'Official Series',
    daysLeft: 70,
    targetCutoff: 142,
  },
  {
    id: 'ssc_chsl_tier1',
    name: 'SSC CHSL (10+2 Combined Level)',
    category: 'Staff Selection (SSC)',
    categoryTag: 'SSC',
    state: 'All India',
    popular: true,
    totalMocks: 'Official Series',
    daysLeft: 65,
    targetCutoff: 140,
  },
  {
    id: 'ssc_gd_constable',
    name: 'SSC GD Constable (CAPF, SSF, Assam Rifles)',
    category: 'Staff Selection (SSC)',
    categoryTag: 'SSC',
    state: 'All India',
    popular: true,
    totalMocks: 'Official Series',
    daysLeft: 42,
    targetCutoff: 125,
  },
  {
    id: 'ssc_mts_havaldar',
    name: 'SSC MTS & Havaldar',
    category: 'Staff Selection (SSC)',
    categoryTag: 'SSC',
    state: 'All India',
    totalMocks: 'Official Series',
    daysLeft: 80,
    targetCutoff: 118,
  },

  // ── 3. RAILWAYS (RRB) ──
  {
    id: 'rrb_ntpc_cbt1',
    name: 'Railway RRB NTPC (CBT-1 & CBT-2)',
    category: 'Railways RRB',
    categoryTag: 'Railway',
    state: 'All India',
    popular: true,
    totalMocks: 'Official Series',
    daysLeft: 52,
    targetCutoff: 77,
  },
  {
    id: 'rrb_group_d',
    name: 'Railway Group D (Level-1)',
    category: 'Railways RRB',
    categoryTag: 'Railway',
    state: 'All India',
    popular: true,
    totalMocks: 'Official Series',
    daysLeft: 60,
    targetCutoff: 72,
  },
  {
    id: 'rrb_alp_technician',
    name: 'RRB ALP & Technician',
    category: 'Railways RRB',
    categoryTag: 'Railway',
    state: 'All India',
    totalMocks: 'Official Series',
    daysLeft: 40,
    targetCutoff: 70,
  },

  // ── 4. BANKING & INSURANCE ──
  {
    id: 'sbi-clerk-ja',
    slug: 'sbi-clerk-ja',
    name: 'SBI Clerk (Junior Associate)',
    category: 'Banking & Insurance',
    categoryTag: 'Banking',
    state: 'All India',
    popular: true,
    totalMocks: '1 Mock Paper',
    daysLeft: 30,
    targetCutoff: 74,
  },
  {
    id: 'sbi_po_prelims',
    name: 'SBI Probationary Officer (PO)',
    category: 'Banking & Insurance',
    categoryTag: 'Banking',
    state: 'All India',
    popular: true,
    totalMocks: 'Official Series',
    daysLeft: 45,
    targetCutoff: 65,
  },
  {
    id: 'ibps_po_prelims',
    name: 'IBPS PO Prelims & Mains',
    category: 'Banking & Insurance',
    categoryTag: 'Banking',
    state: 'All India',
    totalMocks: 'Official Series',
    daysLeft: 50,
    targetCutoff: 62,
  },
  {
    id: 'ibps_clerk_prelims',
    name: 'IBPS Clerk Prelims',
    category: 'Banking & Insurance',
    categoryTag: 'Banking',
    state: 'All India',
    totalMocks: 'Official Series',
    daysLeft: 35,
    targetCutoff: 76,
  },

  // ── 5. STATE PSC & CIVIL SERVICES ──
  {
    id: 'bpsc_cce_prelims',
    name: 'BPSC Integrated CCE Prelims (71st/72nd)',
    category: 'State PSC',
    categoryTag: 'PSC',
    state: 'Bihar',
    popular: true,
    totalMocks: 'Official Series',
    daysLeft: 85,
    targetCutoff: 95,
  },
  {
    id: 'uppsc_pcs_prelims',
    name: 'UPPSC Combined State Services (PCS)',
    category: 'State PSC',
    categoryTag: 'PSC',
    state: 'Uttar Pradesh',
    popular: true,
    totalMocks: 'Official Series',
    daysLeft: 75,
    targetCutoff: 98,
  },
  {
    id: 'mppsc_state_services',
    name: 'MPPSC State Service Prelims',
    category: 'State PSC',
    categoryTag: 'PSC',
    state: 'Madhya Pradesh',
    totalMocks: 'Official Series',
    daysLeft: 90,
    targetCutoff: 84,
  },

  // ── 6. COLLEGE DEGREES & SEMESTER ──
  {
    id: 'btech_cse_semester',
    name: 'B.Tech Computer Science & Engineering',
    category: 'College Degrees',
    categoryTag: 'College',
    state: 'All India',
    totalMocks: 'Official Series',
    targetCutoff: 75,
  },
  {
    id: 'bca_semester_exam',
    name: 'BCA (Bachelor of Computer Applications)',
    category: 'College Degrees',
    categoryTag: 'College',
    state: 'All India',
    totalMocks: 'Official Series',
    targetCutoff: 70,
  },
  {
    id: 'bsc_semester_exam',
    name: 'B.Sc (Physics, Chemistry, Math / Bio)',
    category: 'College Degrees',
    categoryTag: 'College',
    state: 'All India',
    totalMocks: 'Official Series',
    targetCutoff: 72,
  },

  // ── 7. SCHOOL BOARDS ──
  {
    id: 'cbse-class-10-board',
    slug: 'cbse-class-10-board',
    name: 'CBSE Class 10th Board Exam',
    category: 'School Boards',
    categoryTag: 'CBSE Class 10',
    state: 'All India',
    popular: true,
    totalMocks: 'Official Series',
    targetCutoff: 85,
  },
  {
    id: 'bihar-board-class-10-matric',
    slug: 'bihar-board-class-10-matric',
    name: 'Bihar Board Class 10th (BSEB Matric)',
    category: 'School Boards',
    categoryTag: 'Bihar Board',
    state: 'Bihar',
    popular: true,
    totalMocks: 'Official Series',
    targetCutoff: 82,
  },
  {
    id: 'up-board-class-10-high-school',
    slug: 'up-board-class-10-high-school',
    name: 'UP Board Class 10th (UPMSP High School)',
    category: 'School Boards',
    categoryTag: 'UP Board',
    state: 'Uttar Pradesh',
    popular: true,
    totalMocks: 'Official Series',
    targetCutoff: 80,
  },
  {
    id: 'icse-board-class-10',
    slug: 'icse-board-class-10',
    name: 'ICSE Board Class 10th',
    category: 'School Boards',
    categoryTag: 'ICSE Board',
    state: 'All India',
    totalMocks: 'Official Series',
    targetCutoff: 80,
  },
  {
    id: 'cbse-class-12-board',
    slug: 'cbse-class-12-board',
    name: 'CBSE Class 12th Board Exam (Science/Commerce/Arts)',
    category: 'School Boards',
    categoryTag: 'CBSE Class 12',
    state: 'All India',
    popular: true,
    totalMocks: 'Official Series',
    targetCutoff: 85,
  },
  {
    id: 'bihar-board-class-12-inter',
    slug: 'bihar-board-class-12-inter',
    name: 'Bihar Board Class 12th (BSEB Inter)',
    category: 'School Boards',
    categoryTag: 'Bihar Board',
    state: 'Bihar',
    popular: true,
    totalMocks: 'Official Series',
    targetCutoff: 80,
  },
  {
    id: 'up-board-class-12-intermediate',
    slug: 'up-board-class-12-intermediate',
    name: 'UP Board Class 12th (UPMSP Intermediate)',
    category: 'School Boards',
    categoryTag: 'UP Board',
    state: 'Uttar Pradesh',
    totalMocks: 'Official Series',
    targetCutoff: 78,
  },
  {
    id: 'class-9th-cbse-state-board-foundations',
    slug: 'class-9th-cbse-state-board-foundations',
    name: 'CBSE & State Board Class 9th Foundations',
    category: 'School Boards',
    categoryTag: 'Class 9 Foundations',
    state: 'All India',
    totalMocks: 'Official Series',
    targetCutoff: 80,
  },

  // ── 8. TEACHER & COACHING INSTITUTES ──
  {
    id: 'teacher_coaching_hub',
    name: 'Coaching Institute & Teacher Arena',
    category: 'Teacher & Coaching',
    categoryTag: 'Coaching / Teacher',
    state: 'All India',
    popular: true,
    totalMocks: 'Unlimited Papers',
    targetCutoff: 100,
  }
];

export const GoalSelectorModal: React.FC<GoalSelectorModalProps> = ({ isOpen, onClose }) => {
  const { targetGoal, setTargetGoal, user, setUser } = useStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('All');

  // Fetch Live Universal Hierarchy Tree from MongoDB
  const { data: treeData = [] } = useQuery({
    queryKey: ['hierarchy-tree'],
    queryFn: () => studentApi.getHierarchyTree(),
    staleTime: 5 * 60 * 1000,
  });

  // Fetch all live exams from MongoDB Atlas
  const { data: serverExams = [] } = useQuery({
    queryKey: ['student-all-exams-goal-selector'],
    queryFn: () => studentApi.getExams(),
    staleTime: 5 * 60 * 1000,
  });

  useEffect(() => {
    if (isOpen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [isOpen]);

  // Extract all exams across Category -> PreparationGroup -> Exam + Server Exams
  const dynamicGoals = useMemo(() => {
    const list: any[] = [];

    const getCanonicalKey = (name: string, slug?: string) => {
      const n = (name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      if ((n.includes('bseb') || n.includes('bihar')) && (n.includes('10th') || n.includes('matric'))) {
        return 'canonical-bseb-10th-matric';
      }
      if ((n.includes('bseb') || n.includes('bihar')) && (n.includes('12th') || n.includes('inter'))) {
        return 'canonical-bseb-12th-inter';
      }
      if (n.includes('cbse') && (n.includes('10th') || n.includes('class10'))) {
        return 'canonical-cbse-10th';
      }
      if (n.includes('cbse') && (n.includes('12th') || n.includes('class12'))) {
        return 'canonical-cbse-12th';
      }
      return slug ? slug.toLowerCase().trim() : n;
    };

    const addGoal = (item: any) => {
      const key = getCanonicalKey(item.name, item.slug);
      const existing = list.find(g => g.canonicalKey === key || g.id === item.id || (item.slug && g.slug === item.slug));
      if (!existing) {
        const displayName = key === 'canonical-bseb-10th-matric'
          ? 'Bihar Board Class 10th (BSEB Matric)'
          : key === 'canonical-bseb-12th-inter'
          ? 'Bihar Board Class 12th (BSEB Inter)'
          : item.name;

        list.push({
          ...item,
          canonicalKey: key,
          name: displayName
        });
      }
    };

    // 1. Process 3-tier hierarchy tree
    if (treeData && treeData.length > 0) {
      treeData.forEach((rootCat: any) => {
        if (rootCat.groups && rootCat.groups.length > 0) {
          rootCat.groups.forEach((group: any) => {
            if (group.exams && group.exams.length > 0) {
              group.exams.forEach((exam: any) => {
                const examId = String(exam._id || exam.id || exam.slug);
                addGoal({
                  id: examId,
                  slug: exam.slug,
                  name: exam.name,
                  category: rootCat.name,
                  categoryTag: group.name,
                  state: exam.stateId?.name || (exam.name.includes('Bihar') ? 'Bihar' : exam.name.includes('UP') ? 'Uttar Pradesh' : 'All India'),
                  popular: exam.status === 'published',
                  totalMocks: (exam.mocksCount && exam.mocksCount > 0) ? `${exam.mocksCount} Mocks` : 'Official Series',
                  targetCutoff: 75,
                  conductingBody: exam.conductingBody || 'National Body',
                  categoryId: rootCat._id,
                  groupId: group._id
                });
              });
            }
          });
        }
        if (rootCat.exams && rootCat.exams.length > 0) {
          rootCat.exams.forEach((exam: any) => {
            const examId = String(exam._id || exam.id || exam.slug);
            addGoal({
              id: examId,
              slug: exam.slug,
              name: exam.name,
              category: rootCat.name,
              categoryTag: rootCat.name.split(' ')[0],
              state: exam.stateId?.name || (exam.name.includes('Bihar') ? 'Bihar' : exam.name.includes('UP') ? 'Uttar Pradesh' : 'All India'),
              popular: true,
              totalMocks: (exam.mocksCount && exam.mocksCount > 0) ? `${exam.mocksCount} Mocks` : 'Official Series',
              targetCutoff: 75,
              conductingBody: exam.conductingBody || 'National Body',
              categoryId: rootCat._id
            });
          });
        }
      });
    }

    // 2. Process all direct MongoDB Atlas serverExams (Ensures 100% coverage of Super Admin exams)
    if (serverExams && serverExams.length > 0) {
      serverExams.forEach((exam: any) => {
        const examId = String(exam._id || exam.id || exam.slug);
        const catName = exam.categoryIds?.[0]?.name || exam.category?.name || 'School & Board Exams';
        const groupName = exam.groupId?.name || exam.group?.name || catName;
        addGoal({
          id: examId,
          slug: exam.slug,
          name: exam.name,
          category: catName,
          categoryTag: groupName,
          state: exam.stateId?.name || (exam.name.includes('Bihar') ? 'Bihar' : exam.name.includes('UP') ? 'Uttar Pradesh' : 'All India'),
          popular: exam.status === 'published',
          totalMocks: (exam.mocksCount && exam.mocksCount > 0) ? `${exam.mocksCount} Mocks` : 'Official Series',
          targetCutoff: 75,
          conductingBody: exam.conductingBody || 'Official Board',
          categoryId: exam.categoryIds?.[0]?._id || exam.category?._id,
          groupId: exam.groupId?._id || exam.group?._id
        });
      });
    }

    const teacherHubGoal = {
      id: 'teacher_coaching_hub',
      slug: 'teacher_coaching_hub',
      name: 'Coaching Institute & Teacher Arena',
      category: 'Teacher & Coaching',
      categoryTag: 'Coaching / Teacher',
      state: 'All India',
      popular: true,
      totalMocks: 'Unlimited Papers',
      targetCutoff: 100,
      conductingBody: 'Examlyn Educator & Coaching Network',
    };

    if (!list.some(g => g.id === 'teacher_coaching_hub')) {
      list.unshift(teacherHubGoal);
    }

    return list.length > 0 ? list : GOAL_PRESETS;
  }, [treeData, serverExams]);

  const categories = useMemo(() => {
    const cats = new Set<string>();
    cats.add('All');
    dynamicGoals.forEach((g: any) => {
      if (g.category) cats.add(g.category);
    });
    return Array.from(cats);
  }, [dynamicGoals]);

  if (!isOpen) return null;

  const filteredGoals = dynamicGoals.filter((goal: any) => {
    const matchesSearch = 
      goal.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      goal.state.toLowerCase().includes(searchQuery.toLowerCase()) ||
      goal.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (goal.categoryTag && goal.categoryTag.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const matchesCategory = activeCategory === 'All' || goal.category === activeCategory;
    return matchesSearch && matchesCategory;
  });

  const handleSelectGoal = (goal: any | null) => {
    triggerHaptic('medium');
    if (!goal) {
      // Universal mode
      setTargetGoal('all', 'All Govt & Academic Exams', 'All India');
      setUser({ targetExams: [] });
      studentApi.saveUserActiveContext({
        examId: 'all',
        examName: 'All Govt & Academic Exams',
      }).catch(err => console.warn('Goal sync skipped:', err));
    } else {
      setTargetGoal(goal.slug || goal.id, goal.name, goal.state, {
        categoryId: goal.categoryId,
        categoryName: goal.category,
        groupId: goal.groupId,
        groupName: goal.categoryTag,
        conductingBody: goal.conductingBody
      });
      setUser({ selectedState: goal.state, targetExams: [goal.name] });
      studentApi.saveUserActiveContext({
        examId: goal.id,
        examSlug: goal.slug,
        examName: goal.name,
        categoryId: goal.categoryId,
        categoryName: goal.category,
        groupId: goal.groupId,
        groupName: goal.categoryTag
      }).catch(err => console.warn('Goal sync skipped:', err));
    }
    onClose();
  };

  return createPortal(
    <div 
      onClick={onClose}
      className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in"
    >
      <div 
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[85vh] sm:max-h-[88vh] my-auto"
      >
        
        {/* Modal Header */}
        <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-gradient-to-r from-slate-50 to-brand-50/30 dark:from-slate-850 dark:to-brand-950/20">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20 text-xs font-bold">
              <Target className="w-3.5 h-3.5" /> 1-Click Goal Personalization Engine
            </div>
            <h2 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
              Select Your Target Examination Goal
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Examlyn will dynamically adapt your mock tests, live arena, syllabus checklist, and study notes.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search Bar & Universal Mode Button */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 space-y-3">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Bihar Police, SSC CGL, RRB NTPC, UP Police, CBSE..."
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-brand-500"
              />
            </div>
            <button
              onClick={() => handleSelectGoal(null)}
              className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition-all border shrink-0 cursor-pointer ${
                targetGoal.examId === 'all'
                  ? 'bg-brand-600 text-white border-brand-600 shadow-md'
                  : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50'
              }`}
            >
              All Exams
            </button>
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => {
                  triggerHaptic('light');
                  setActiveCategory(cat);
                }}
                className={`px-3 py-1 rounded-xl text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  activeCategory === cat
                    ? 'bg-brand-500/15 text-brand-600 dark:text-brand-400 border border-brand-500/30'
                    : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Goals Grid */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filteredGoals.map((goal) => {
              const isSelected = targetGoal.examId === goal.id;
              return (
                <div
                  key={goal.id}
                  onClick={() => handleSelectGoal(goal)}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between space-y-3 group ${
                    isSelected
                      ? 'bg-brand-50 dark:bg-brand-950/40 border-brand-500 ring-2 ring-brand-500/30 shadow-md'
                      : 'bg-white dark:bg-slate-850 border-slate-200 dark:border-slate-800 hover:border-brand-300 dark:hover:border-slate-700 hover:shadow-md'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                        {goal.categoryTag} • {goal.state}
                      </span>
                      {goal.popular && (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-600 dark:text-amber-400">
                          <Flame className="w-3 h-3 fill-amber-400" /> Hot
                        </span>
                      )}
                    </div>
                    <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
                      {goal.name}
                    </h3>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px]">
                    <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                      {goal.totalMocks}
                    </span>
                    <div className="flex items-center gap-1 font-bold text-brand-600 dark:text-brand-400">
                      {isSelected ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Active Goal</span>
                        </>
                      ) : (
                        <>
                          <span>Set as Goal</span>
                          <ChevronRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 flex items-center justify-between text-xs text-slate-500">
          <span>Current Goal: <strong className="text-slate-900 dark:text-white">{targetGoal.examName}</strong></span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
