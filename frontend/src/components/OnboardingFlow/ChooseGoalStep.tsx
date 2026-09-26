import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { 
  Building2, 
  Landmark, 
  Train, 
  Award, 
  ShieldCheck, 
  GraduationCap, 
  Check, 
  ArrowRight,
  School,
  Sparkles
} from 'lucide-react';
import { triggerHaptic } from '../../lib/utils';
import { studentApi } from '../../lib/api';

interface ChooseGoalStepProps {
  selectedCategories: string[];
  onSelectCategories: (cats: string[]) => void;
  onNext: () => void;
}

const getGoalIcon = (name: string, type?: string) => {
  const n = (name || '').toLowerCase();
  if (n.includes('bank') || n.includes('insur')) return <Landmark className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />;
  if (n.includes('rail') || n.includes('rrb')) return <Train className="h-6 w-6 text-rose-500" />;
  if (n.includes('school') || n.includes('board') || n.includes('cbse') || n.includes('bseb') || n.includes('matric')) return <School className="h-6 w-6 text-indigo-500" />;
  if (n.includes('police') || n.includes('defen') || n.includes('constable') || n.includes('army')) return <ShieldCheck className="h-6 w-6 text-teal-500" />;
  if (n.includes('college') || n.includes('degree') || n.includes('b.tech') || n.includes('gate')) return <GraduationCap className="h-6 w-6 text-emerald-500" />;
  if (n.includes('state') || n.includes('psc') || n.includes('bpsc') || n.includes('uppsc') || n.includes('tet')) return <Award className="h-6 w-6 text-blue-500" />;
  return <Building2 className="h-6 w-6 text-purple-600 dark:text-purple-400" />;
};

export const ChooseGoalStep: React.FC<ChooseGoalStepProps> = ({
  selectedCategories,
  onSelectCategories,
  onNext
}) => {
  const { data: dbRoots = [] } = useQuery({
    queryKey: ['onboarding-roots'],
    queryFn: () => studentApi.getCategoryRoots(),
    staleTime: 1000 * 60 * 5,
  });

  const fallbackCategories = [
    {
      id: 'SSC',
      name: 'SSC & Central Govt',
      sub: 'CGL, CHSL, MTS, CPO, GD',
      icon: <Building2 className="h-6 w-6 text-purple-600 dark:text-purple-400" />
    },
    {
      id: 'Banking',
      name: 'Banking & Insurance',
      sub: 'SBI, IBPS, RBI, LIC',
      icon: <Landmark className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
    },
    {
      id: 'Railway',
      name: 'Railways RRB',
      sub: 'NTPC, Group D, ALP, JE',
      icon: <Train className="h-6 w-6 text-rose-500" />
    },
    {
      id: 'State Exams',
      name: 'State PSC & TET',
      sub: 'BPSC, UPPSC, MPPSC, TET',
      icon: <Award className="h-6 w-6 text-blue-500" />
    },
    {
      id: 'Defence',
      name: 'Police & Defence',
      sub: 'Police, NDA, CDS, AFCAT',
      icon: <ShieldCheck className="h-6 w-6 text-teal-500" />
    },
    {
      id: 'School & College',
      name: 'School (9-12) & Entrance',
      sub: 'CBSE, ICSE, NEET, JEE, CUET',
      icon: <School className="h-6 w-6 text-indigo-500" />
    }
  ];

  const categories = dbRoots.length > 0
    ? dbRoots.map((r: any) => ({
        id: r.slug || r.name,
        name: r.name,
        sub: r.description || (r.childrenCount ? `${r.childrenCount} Sub-categories` : 'Comprehensive Exam Prep'),
        icon: getGoalIcon(r.name, r.type)
      }))
    : fallbackCategories;

  const [selected, setSelected] = useState<string[]>(
    selectedCategories.length > 0 ? selectedCategories : [categories[0]?.id || 'SSC']
  );

  const handleToggle = (id: string) => {
    triggerHaptic('light');
    setSelected(prev => {
      if (prev.includes(id)) {
        if (prev.length === 1) return prev; // Keep at least one
        return prev.filter(c => c !== id);
      } else {
        return [...prev, id];
      }
    });
  };

  const handleContinue = () => {
    triggerHaptic('medium');
    onSelectCategories(selected);
    onNext();
  };

  return (
    <div className="flex-1 flex flex-col justify-between animate-fade-in w-full max-w-2xl mx-auto py-2">
      {/* Header */}
      <div className="text-center space-y-1.5">
        <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
          What are you preparing for?
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium">
          Select one or more academic & recruitment domains to customize your feed.
        </p>
      </div>

      {/* 3-Column Category Grid on Desktop, 2-Col on Mobile */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4 my-6">
        {categories.map((cat) => {
          const isSelected = selected.includes(cat.id);
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleToggle(cat.id)}
              className={`relative p-4 rounded-2xl border text-left flex flex-col items-center justify-center gap-2.5 transition-all cursor-pointer group ${
                isSelected
                  ? 'bg-brand-50/50 dark:bg-brand-950/40 border-brand-500 shadow-md shadow-brand-500/10 ring-2 ring-brand-500/20'
                  : 'bg-slate-50 dark:bg-slate-850/60 border-slate-200/80 dark:border-slate-800/80 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              {/* Checkmark Indicator */}
              <div className="absolute top-2.5 right-2.5">
                {isSelected ? (
                  <div className="h-5 w-5 rounded-full bg-brand-600 text-white flex items-center justify-center shadow-xs">
                    <Check className="h-3.5 w-3.5" />
                  </div>
                ) : (
                  <div className="h-4 w-4 rounded-full border border-slate-300 dark:border-slate-700" />
                )}
              </div>

              {/* Icon */}
              <div className="p-3 rounded-2xl bg-white dark:bg-slate-800 flex items-center justify-center shadow-2xs group-hover:scale-105 transition-transform">
                {cat.icon}
              </div>

              {/* Title & Subtitle */}
              <div className="text-center">
                <span className={`text-xs sm:text-sm font-black block leading-snug ${
                  isSelected 
                    ? 'text-brand-600 dark:text-brand-400' 
                    : 'text-slate-800 dark:text-slate-200'
                }`}>
                  {cat.name}
                </span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 block truncate max-w-[150px]">
                  {cat.sub}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Bottom Controls */}
      <div className="space-y-3 pt-2">
        <button
          type="button"
          onClick={handleContinue}
          className="w-full h-12 rounded-2xl bg-gradient-to-r from-brand-600 via-indigo-600 to-purple-600 hover:from-brand-700 hover:to-purple-700 text-white font-black text-sm shadow-lg shadow-brand-500/25 active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer"
        >
          <span>Continue ({selected.length} Selected)</span>
          <ArrowRight className="h-4 w-4" />
        </button>

        <p className="text-center text-xs text-slate-400 font-medium">
          You can switch streams and classes anytime from your profile.
        </p>
      </div>
    </div>
  );
};
