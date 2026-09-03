import React, { useState } from 'react';
import { 
  Building2, 
  Landmark, 
  Train, 
  Award, 
  ShieldCheck, 
  GraduationCap, 
  BookOpen, 
  X, 
  ChevronRight, 
  ArrowLeft, 
  CheckCircle2, 
  Sparkles,
  School,
  FileText,
  Target,
  Zap
} from 'lucide-react';
import { triggerHaptic } from '../../lib/utils';
import { useStore } from '../../store/useStore';
import { studentApi } from '../../lib/api';
import { useNavigate } from 'react-router-dom';

interface CategoryBrowserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectGoal?: (goal: string) => void;
}

export type MainCategoryType = 'school' | 'college' | 'central' | 'banking' | 'police' | 'state_psc';

export const CategoryBrowserModal: React.FC<CategoryBrowserModalProps> = ({
  isOpen,
  onClose,
  onSelectGoal
}) => {
  const navigate = useNavigate();
  const { user, setUser, setTargetGoal, isAuthenticated } = useStore();

  const [selectedMainCat, setSelectedMainCat] = useState<MainCategoryType | null>(null);

  // School Hierarchy State
  const [schoolClass, setSchoolClass] = useState<string | null>(null);
  const [schoolBoard, setSchoolBoard] = useState<string | null>(null);
  const [schoolStream, setSchoolStream] = useState<string | null>(null);

  if (!isOpen) return null;

  const mainCategories = [
    {
      id: 'school' as MainCategoryType,
      title: 'School Education',
      subtitle: 'Class 9th to 12th & All State/National Boards',
      icon: <School className="h-6 w-6 text-purple-600 dark:text-purple-400" />,
      bg: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20',
      badge: 'Classes 9-12 & Boards'
    },
    {
      id: 'college' as MainCategoryType,
      title: 'College & Entrance',
      subtitle: 'NEET UG, JEE Main/Adv, CUET, CLAT & MBA',
      icon: <GraduationCap className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />,
      bg: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
      badge: 'NEET • JEE • CUET'
    },
    {
      id: 'central' as MainCategoryType,
      title: 'Central Govt Exams',
      subtitle: 'SSC CGL, CHSL, MTS, GD, Railway NTPC & Group D',
      icon: <Building2 className="h-6 w-6 text-blue-600 dark:text-blue-400" />,
      bg: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
      badge: 'SSC & Railways'
    },
    {
      id: 'banking' as MainCategoryType,
      title: 'Banking & Insurance',
      subtitle: 'SBI PO/Clerk, IBPS PO/Clerk, RRB & RBI Grade B',
      icon: <Landmark className="h-6 w-6 text-amber-600 dark:text-amber-400" />,
      bg: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
      badge: 'SBI • IBPS • RBI'
    },
    {
      id: 'police' as MainCategoryType,
      title: 'Police & Defence',
      subtitle: 'UP Police, Delhi Police, NDA, CDS, AFCAT & Agniveer',
      icon: <ShieldCheck className="h-6 w-6 text-rose-600 dark:text-rose-400" />,
      bg: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
      badge: 'Police & Armed Forces'
    },
    {
      id: 'state_psc' as MainCategoryType,
      title: 'State PSC & Teaching',
      subtitle: 'BPSC, UPPSC, MPPSC, RAS, CTET & State TETs',
      icon: <Award className="h-6 w-6 text-teal-600 dark:text-teal-400" />,
      bg: 'bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-500/20',
      badge: 'State PSC & TET'
    }
  ];

  const schoolClasses = [
    { id: 'class9', name: 'Class 9', desc: 'Foundations, NCERT Tests & Science/Maths' },
    { id: 'class10', name: 'Class 10', desc: 'Board Exam Preparation & Chapter PYQs' },
    { id: 'class11', name: 'Class 11', desc: 'Stream Selection & Competitive Base' },
    { id: 'class12', name: 'Class 12', desc: 'Senior Board Mocks & Sample Papers' }
  ];

  const boards = [
    { id: 'cbse', name: 'CBSE Board', desc: 'Central Board of Secondary Education' },
    { id: 'icse', name: 'ICSE / ISC Board', desc: 'Council for the Indian School Certificate' },
    { id: 'up_board', name: 'UP Board (UPMSP)', desc: 'Uttar Pradesh Madhyamik Shiksha Parishad' },
    { id: 'bihar_board', name: 'Bihar Board (BSEB)', desc: 'Bihar School Examination Board' },
    { id: 'mp_board', name: 'MP Board (MPBSE)', desc: 'Madhya Pradesh Board of Secondary Education' },
    { id: 'rajasthan_board', name: 'Rajasthan Board (RBSE)', desc: 'Board of Secondary Education Rajasthan' },
    { id: 'other_board', name: 'Other State Boards', desc: 'State Specific Syllabus & Tests' }
  ];

  const streams = [
    { id: 'science_pcm', name: 'Science (PCM)', subjects: 'Physics, Chemistry, Mathematics, English' },
    { id: 'science_pcb', name: 'Science (PCB)', subjects: 'Physics, Chemistry, Biology, English' },
    { id: 'commerce', name: 'Commerce', subjects: 'Accountancy, Business Studies, Economics' },
    { id: 'arts', name: 'Arts & Humanities', subjects: 'History, Political Science, Geography, Economics' }
  ];

  const examsByCat: Record<string, { name: string; desc: string }[]> = {
    college: [
      { name: 'NEET UG 2026', desc: 'National Eligibility Entrance Test (Medical)' },
      { name: 'JEE Main 2026', desc: 'Joint Entrance Examination (Engineering)' },
      { name: 'JEE Advanced', desc: 'IIT Entrance Exam' },
      { name: 'CUET UG 2026', desc: 'Common University Entrance Test' },
      { name: 'CLAT 2026', desc: 'Common Law Admission Test' },
      { name: 'CAT / MBA Entrance', desc: 'Common Admission Test for IIMs' }
    ],
    central: [
      { name: 'SSC CGL 2026', desc: 'Combined Graduate Level (Tier-I & Tier-II)' },
      { name: 'SSC CHSL 10+2', desc: 'Combined Higher Secondary Level' },
      { name: 'SSC MTS & Havaldar', desc: 'Multi-Tasking Staff' },
      { name: 'SSC GD Constable', desc: 'General Duty Constable' },
      { name: 'Railway RRB NTPC', desc: 'Non-Technical Popular Categories' },
      { name: 'Railway Group D', desc: 'Level 1 Posts' },
      { name: 'Railway RRB ALP', desc: 'Assistant Loco Pilot & Technician' }
    ],
    banking: [
      { name: 'SBI PO 2026', desc: 'State Bank of India Probationary Officer' },
      { name: 'SBI Clerk (Junior Associate)', desc: 'Clerical Cadre Examination' },
      { name: 'IBPS PO (CWE)', desc: 'Institute of Banking Personnel Selection' },
      { name: 'IBPS Clerk', desc: 'Public Sector Banks Clerk' },
      { name: 'IBPS RRB Officer Scale-I', desc: 'Regional Rural Banks' },
      { name: 'RBI Grade B Officer', desc: 'Reserve Bank of India Officers' }
    ],
    police: [
      { name: 'UP Police Constable 2026', desc: 'Uttar Pradesh Police Recruitment' },
      { name: 'UP Police Sub-Inspector (SI)', desc: 'Daroga Recruitment Exam' },
      { name: 'Delhi Police Constable', desc: 'Executive Constable Exam' },
      { name: 'Bihar Police Constable', desc: 'CSBC Bihar Police Recruitment' },
      { name: 'NDA 2026 (National Defence Academy)', desc: 'Army, Navy & Air Force' },
      { name: 'CDS (Combined Defence Services)', desc: 'IMA, INA, AFA & OTA' },
      { name: 'Indian Airforce Agniveer Vayu', desc: 'Airmen Group X & Y' }
    ],
    state_psc: [
      { name: 'BPSC CCE (Bihar Public Service)', desc: 'Combined Competitive Examination' },
      { name: 'UPPSC Combined State Services (PCS)', desc: 'Uttar Pradesh Civil Services' },
      { name: 'MPPSC State Service Exam', desc: 'Madhya Pradesh Civil Services' },
      { name: 'RAS / RTS (Rajasthan)', desc: 'Rajasthan Administrative Service' },
      { name: 'CTET Paper 1 & 2', desc: 'Central Teacher Eligibility Test' },
      { name: 'UPTET / Super TET', desc: 'State Teacher Eligibility' }
    ]
  };

  const handleSelectFinalGoal = (goalTitle: string) => {
    triggerHaptic('heavy');
    
    // Infer state from goal title
    let detectedState = 'All India';
    const lower = goalTitle.toLowerCase();
    if (lower.includes('bihar')) detectedState = 'Bihar';
    else if (lower.includes('up ') || lower.includes('uttar pradesh') || lower.includes('upmsp')) detectedState = 'Uttar Pradesh';
    else if (lower.includes('mp ') || lower.includes('madhya pradesh')) detectedState = 'Madhya Pradesh';
    else if (lower.includes('delhi')) detectedState = 'Delhi';
    else if (lower.includes('rajasthan')) detectedState = 'Rajasthan';

    const goalId = goalTitle.toLowerCase().replace(/[^a-z0-9]/g, '_');

    // 1. Immediately activate hyper-personalized target goal across all screens
    setTargetGoal(goalId, goalTitle, detectedState);

    // 2. Update local store user
    setUser({ targetExams: [goalTitle], selectedState: detectedState });

    // 3. Persist to MongoDB backend if user is authenticated
    if (isAuthenticated) {
      studentApi.updateProfile({
        targetExams: [goalTitle],
        selectedState: detectedState
      }).catch(err => console.warn('Failed to sync target goal to server:', err));
    }

    if (onSelectGoal) {
      onSelectGoal(goalTitle);
    }
    onClose();
  };

  const handleSchoolFinish = () => {
    const finalGoal = `${schoolClass || 'Class 10'} (${schoolBoard || 'CBSE Board'}${schoolStream ? ` • ${schoolStream}` : ''})`;
    handleSelectFinalGoal(finalGoal);
  };

  const handleBack = () => {
    triggerHaptic('light');
    if (schoolStream) {
      setSchoolStream(null);
    } else if (schoolBoard) {
      setSchoolBoard(null);
    } else if (schoolClass) {
      setSchoolClass(null);
    } else {
      setSelectedMainCat(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/70 backdrop-blur-md animate-fade-in select-none">
      <div className="relative w-full max-w-xl max-h-[90vh] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        
        {/* ── TOP HEADER BAR ── */}
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/80 dark:bg-slate-950/50">
          <div className="flex items-center gap-2.5">
            {selectedMainCat && (
              <button
                type="button"
                onClick={handleBack}
                className="p-1.5 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors"
                aria-label="Back"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
            )}
            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-1.5">
                <Target className="h-4 w-4 text-brand-500" />
                <span>
                  {!selectedMainCat 
                    ? 'Explore Academic & Exam Streams' 
                    : selectedMainCat === 'school' 
                      ? '🏫 School Education & Boards' 
                      : mainCategories.find(c => c.id === selectedMainCat)?.title}
                </span>
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {!selectedMainCat 
                  ? 'Select your domain to personalize tests & study material' 
                  : selectedMainCat === 'school' 
                    ? !schoolClass ? 'Step 1: Select Your Class (9th to 12th)' 
                      : !schoolBoard ? `Step 2: Select Board for ${schoolClass}` 
                      : (schoolClass === 'Class 11' || schoolClass === 'Class 12') && !schoolStream ? 'Step 3: Select Your Academic Stream'
                      : 'Step 4: Confirm Curriculum & Start Tests'
                    : 'Select your target examination to customize your tests'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* ── BODY CONTENT ── */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">

          {/* ════ LEVEL 0: ROOT MAIN CATEGORIES (School, College, Central, Banking, Police, State PSC) ════ */}
          {!selectedMainCat && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {mainCategories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    triggerHaptic('medium');
                    setSelectedMainCat(cat.id);
                  }}
                  className="p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900/60 hover:border-brand-500/60 hover:shadow-md transition-all text-left flex items-start gap-3.5 group cursor-pointer"
                >
                  <div className={`p-3 rounded-2xl border ${cat.bg} shrink-0 group-hover:scale-105 transition-transform`}>
                    {cat.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <h3 className="text-sm font-black text-slate-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
                        {cat.title}
                      </h3>
                      <ChevronRight className="h-4 w-4 text-slate-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                      {cat.subtitle}
                    </p>
                    <span className="inline-block mt-2 text-[9px] font-extrabold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {cat.badge}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* ════ LEVEL 1: SCHOOL EDUCATION HIERARCHY (Class ➔ Board ➔ Stream) ════ */}
          {selectedMainCat === 'school' && (
            <div className="space-y-4">
              
              {/* Step 1: Select Class (9th, 10th, 11th, 12th) */}
              {!schoolClass && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Select Your Standard / Class:
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {schoolClasses.map((sc) => (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() => {
                          triggerHaptic('light');
                          setSchoolClass(sc.name);
                        }}
                        className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/60 hover:border-purple-500 hover:bg-purple-50/20 text-left transition-all flex items-center justify-between group cursor-pointer"
                      >
                        <div>
                          <h4 className="text-sm font-black text-slate-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400">
                            {sc.name}
                          </h4>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{sc.desc}</p>
                        </div>
                        <ChevronRight className="h-4 w-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Step 2: Select Board for Class 9/10/11/12 */}
              {schoolClass && !schoolBoard && (
                <div className="space-y-2.5">
                  <div className="p-3 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-between text-xs text-purple-700 dark:text-purple-300 font-bold">
                    <span>Selected: {schoolClass}</span>
                    <button onClick={() => setSchoolClass(null)} className="underline text-[10px]">Change Class</button>
                  </div>

                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block pt-1">
                    Select Your Education Board:
                  </span>
                  
                  <div className="space-y-2">
                    {boards.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => {
                          triggerHaptic('light');
                          setSchoolBoard(b.name);
                          // If Class 9 or 10, no stream needed -> auto-ready
                          if (schoolClass === 'Class 9' || schoolClass === 'Class 10') {
                            const goal = `${schoolClass} (${b.name})`;
                            handleSelectFinalGoal(goal);
                          }
                        }}
                        className="w-full p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-purple-500 hover:bg-purple-50/20 text-left transition-all flex items-center justify-between group cursor-pointer"
                      >
                        <div>
                          <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400">
                            {b.name}
                          </h4>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400">{b.desc}</p>
                        </div>
                        <ChevronRight className="h-4 w-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Step 3: Select Stream for Class 11 & 12 (Science PCM/PCB, Commerce, Arts) */}
              {schoolClass && schoolBoard && (schoolClass === 'Class 11' || schoolClass === 'Class 12') && !schoolStream && (
                <div className="space-y-2.5">
                  <div className="p-3 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-between text-xs text-purple-700 dark:text-purple-300 font-bold">
                    <span>{schoolClass} • {schoolBoard}</span>
                    <button onClick={() => setSchoolBoard(null)} className="underline text-[10px]">Change Board</button>
                  </div>

                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block pt-1">
                    Select Your Senior Stream:
                  </span>

                  <div className="space-y-2">
                    {streams.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => {
                          triggerHaptic('medium');
                          setSchoolStream(st.name);
                          const goal = `${schoolClass} (${schoolBoard} • ${st.name})`;
                          handleSelectFinalGoal(goal);
                        }}
                        className="w-full p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-purple-500 hover:bg-purple-50/20 text-left transition-all flex items-center justify-between group cursor-pointer"
                      >
                        <div>
                          <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400">
                            {st.name}
                          </h4>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Core: {st.subjects}</p>
                        </div>
                        <ChevronRight className="h-4 w-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

            </div>
          )}

          {/* ════ LEVEL 2: GOVT, COLLEGE, BANKING, POLICE & STATE PSC EXAMS LIST ════ */}
          {selectedMainCat && selectedMainCat !== 'school' && (
            <div className="space-y-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Choose Specific Examination:
              </span>
              <div className="space-y-2">
                {(examsByCat[selectedMainCat] || []).map((exam, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSelectFinalGoal(exam.name)}
                    className="w-full p-3.5 sm:p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-brand-500 hover:bg-brand-50/20 text-left transition-all flex items-center justify-between group cursor-pointer shadow-xs"
                  >
                    <div>
                      <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400">
                        {exam.name}
                      </h4>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">{exam.desc}</p>
                    </div>
                    <div className="flex items-center gap-1 text-xs font-bold text-brand-600 dark:text-brand-400">
                      <span>Select</span>
                      <ChevronRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

        </div>

        {/* ── FOOTER BAR ── */}
        <div className="p-3.5 sm:p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/50 flex items-center justify-between text-xs text-slate-500">
          <span>Active Goal: <strong className="text-slate-800 dark:text-slate-200">{user?.targetExams?.[0] || 'SSC CGL 2026'}</strong></span>
          <button
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 font-bold text-slate-700 dark:text-slate-200 transition-colors"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
};
