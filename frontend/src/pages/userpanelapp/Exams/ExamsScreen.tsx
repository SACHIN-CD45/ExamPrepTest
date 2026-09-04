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

export const ExamsScreen: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { requireAuth, targetGoal } = useStore();

  const goalOnlyFromUrl = searchParams.get('goalOnly') === 'true';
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
    const actualTestCount = serverTests.filter((t: any) => t.examId?._id === examId || t.examId === examId).length;

    return {
      id: examId,
      title: e.name || e.title,
      organization: e.conductingBody || 'Examination Authority',
      category: e.categoryIds?.[0]?.name || 'Central / State Exam',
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

  const filteredExams = exams.filter((exam: any) => {
    if (filterByGoal && targetGoal && targetGoal.examId !== 'all') {
      if (!isGoalMatch(targetGoal, exam)) return false;
    }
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
      
      {/* ── SCREEN HEADER ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20">
              Official Examination Directory
            </span>
            <span className="text-xs text-slate-500 font-bold">• Real-time Live Verified Directory</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight mt-1">
            Government & Central Recruitment Exams
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Select your target recruitment board to unlock full syllabus mocks, sectionals, and topic drills.
          </p>
        </div>

        {/* Search Bar */}
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search exam or board..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all shadow-xs"
          />
        </div>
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
        <div className="py-16 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 max-w-md mx-auto space-y-3">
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
                    <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20">
                      {exam.organization}
                    </span>
                    <Badge variant="brand" size="sm">
                      {exam.totalTests > 0 ? `${exam.totalTests} Full Mocks` : 'Official Series'}
                    </Badge>
                  </div>

                  {/* Title & Description */}
                  <div>
                    <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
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
                      <div className="text-xs font-black text-slate-800 dark:text-slate-200 mt-0.5">{exam.durationMinutes} M</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400 font-sans font-bold">Max Marks</div>
                      <div className="text-xs font-black text-slate-800 dark:text-slate-200 mt-0.5">{exam.totalMarks}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400 font-sans font-bold">Negative</div>
                      <div className="text-xs font-black text-rose-500 mt-0.5">-{exam.negativeMarks}</div>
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
                    className="w-1/2 text-xs font-black justify-center shadow-xs"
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
                  <h4 className="text-sm font-black text-brand-900 dark:text-brand-200">{selectedExam.title}</h4>
                  <p className="text-xs text-brand-700 dark:text-brand-400 mt-0.5">{selectedExam.organization}</p>
                </div>
                <Badge variant="brand">{selectedExam.mocksCount > 0 ? `${selectedExam.mocksCount} Mock Papers` : 'Official Series'}</Badge>
              </div>
            </div>

            <div className="space-y-2">
              <h5 className="text-xs font-black uppercase tracking-wider text-slate-500">Official Syllabus Coverage</h5>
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
              className="w-full justify-center text-xs font-black py-3 rounded-xl shadow-md shadow-brand-500/20"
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
