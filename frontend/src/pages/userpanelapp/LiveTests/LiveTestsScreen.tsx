import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { 
  Radio, 
  Clock, 
  Users, 
  Play, 
  Calendar, 
  Sparkles, 
  AlertCircle,
  Trophy,
  ArrowRight,
  Flame,
  FileText,
  Zap,
  Lock,
  Unlock,
  CheckCircle2,
  Target
} from 'lucide-react';
import { useStore } from '../../../store/useStore';
import { Card, Badge, Button, TestGridSkeleton } from '../../../components/ui';
import { formatNumber, triggerHaptic, cn } from '../../../lib/utils';
import { studentApi } from '../../../lib/api';
import { isGoalMatch } from '../../../lib/goalEngine';

export const LiveTestsScreen: React.FC = () => {
  const navigate = useNavigate();
  const { user, requireAuth, targetGoal } = useStore();
  const hasActivePass = user?.subscription?.status === 'active' || (user as any)?.isPro === true;
  const [filterByGoal, setFilterByGoal] = useState<boolean>(targetGoal?.examId !== 'all');

  React.useEffect(() => {
    if (targetGoal && targetGoal.examId !== 'all') {
      setFilterByGoal(true);
    }
  }, [targetGoal?.examId, targetGoal?.examName]);

  // Fetch tests from MongoDB
  const { data: serverTestsRaw = [], isLoading } = useQuery({
    queryKey: ['student-live-tests'],
    queryFn: () => studentApi.getTests(),
    staleTime: 1000 * 30,
  });

  // Deduplicate and filter by target goal
  const seenLiveTitles = new Set<string>();
  const serverTests = serverTestsRaw
    .filter((t: any) => {
      const cleanTitle = (t.title || '').trim().toLowerCase();
      if (!cleanTitle || seenLiveTitles.has(cleanTitle)) return false;
      seenLiveTitles.add(cleanTitle);
      return true;
    })
    .filter((t: any) => {
      if (filterByGoal && targetGoal && targetGoal.examId !== 'all') {
        if (!isGoalMatch(targetGoal, t)) return false;
      }
      return true;
    });

  const now = new Date();

  // Categorize Tests based on real dates and statuses
  const liveTests = serverTests.filter((t: any) => {
    if (t.isLiveNow === true) return true;
    if (t.type === 'live' || t.status === 'live' || t.isLive) {
      if (t.endAt && new Date(t.endAt) < now) return false;
      if (t.startAt && new Date(t.startAt) > now) return false;
      return true;
    }
    return false;
  });

  const scheduledTests = serverTests.filter((t: any) => {
    if (t.liveStatus === 'upcoming' || t.status === 'scheduled') return true;
    if (t.startAt && new Date(t.startAt) > now) return true;
    return false;
  });

  const completedTests = serverTests.filter((t: any) => {
    if (t.liveStatus === 'completed' || t.status === 'completed') return true;
    if (t.endAt && new Date(t.endAt) < now && (t.type === 'live' || t.isLive)) return true;
    return false;
  });

  const [activeTab, setActiveTab] = useState<'live' | 'upcoming' | 'completed' | 'all'>('live');

  const handleJoinTest = (test: any) => {
    triggerHaptic('heavy');
    requireAuth(() => {
      if (!test.isFree && test.accessType !== 'free' && !hasActivePass) {
        navigate('/user/pass');
        return;
      }
      navigate(`/user/tests/${test._id || test.id}/instructions`);
    });
  };

  return (
    <div className="space-y-6 sm:space-y-8 animate-fade-in pb-16 w-full max-w-[1600px] mx-auto">
      
      {/* ── HEADER ── */}
      <div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-500/10 text-rose-500 text-[11px] font-extrabold border border-rose-500/20 uppercase tracking-wider">
            <span className="h-2 w-2 rounded-full bg-rose-500 animate-ping" />
            NATIONAL LIVE ARENA
          </span>
          <span className="text-xs text-slate-500 font-semibold">• Real-Time Examination Hall</span>
        </div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight mt-2 flex items-center gap-2">
          <Radio className="h-6 w-6 text-rose-500" />
          All-India Live Mock Examinations
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
          Compete simultaneously in scheduled live windows with thousands of verified candidates across India.
        </p>
      </div>

      {/* ── ACTIVE GOAL LIVE ARENA BANNER ── */}
      {targetGoal && targetGoal.examId !== 'all' && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-brand-50/80 dark:bg-brand-950/40 border border-brand-200 dark:border-brand-800 text-xs shadow-xs">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-brand-500 shrink-0" />
            <div>
              <span className="text-slate-700 dark:text-slate-300">
                Live Arena for Target Goal: <strong className="text-brand-700 dark:text-brand-300">{targetGoal.examName}</strong> ({targetGoal.state})
              </span>
            </div>
            {filterByGoal && (
              <span className="px-2 py-0.5 rounded-full bg-brand-500/15 text-brand-600 dark:text-brand-400 font-bold text-[10px] border border-brand-500/20">
                Goal Filter Active
              </span>
            )}
          </div>
          <button
            onClick={() => {
              triggerHaptic('light');
              setFilterByGoal(!filterByGoal);
            }}
            className="px-3.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold text-slate-700 dark:text-slate-200 hover:text-brand-600 dark:hover:text-brand-400 transition-all cursor-pointer shadow-2xs text-[11px]"
          >
            {filterByGoal ? 'Show All Live Exams 🌐' : `Filter for ${targetGoal.examName.split(' ')[0]} Only 🎯`}
          </button>
        </div>
      )}

      {/* ── STATS / TABS ROW ── */}
      <div className="grid grid-cols-3 gap-3">
        <div 
          onClick={() => setActiveTab('live')}
          className={cn(
            "p-3.5 rounded-2xl text-center cursor-pointer transition-all border",
            activeTab === 'live'
              ? "bg-rose-500/10 border-rose-500/50 shadow-md shadow-rose-500/10"
              : "bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:border-rose-300"
          )}
        >
          <p className="text-xl font-black text-rose-600 dark:text-rose-400">{liveTests.length}</p>
          <p className="text-[10px] font-bold uppercase tracking-wider text-rose-500/90 flex items-center justify-center gap-1 mt-0.5">
            <span className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-ping" />
            Active Live
          </p>
        </div>

        <div 
          onClick={() => setActiveTab('upcoming')}
          className={cn(
            "p-3.5 rounded-2xl text-center cursor-pointer transition-all border",
            activeTab === 'upcoming'
              ? "bg-amber-500/10 border-amber-500/50 shadow-md shadow-amber-500/10"
              : "bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:border-amber-300"
          )}
        >
          <p className="text-xl font-black text-amber-600 dark:text-amber-400">{scheduledTests.length}</p>
          <p className="text-[10px] font-bold uppercase tracking-wider text-amber-500/90 mt-0.5">Upcoming</p>
        </div>

        <div 
          onClick={() => setActiveTab('completed')}
          className={cn(
            "p-3.5 rounded-2xl text-center cursor-pointer transition-all border",
            activeTab === 'completed'
              ? "bg-emerald-500/10 border-emerald-500/50 shadow-md shadow-emerald-500/10"
              : "bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:border-emerald-300"
          )}
        >
          <p className="text-xl font-black text-emerald-600 dark:text-emerald-400">{completedTests.length}</p>
          <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-500/90 mt-0.5">Completed</p>
        </div>
      </div>

      {/* ── ACTIVE LIVE TESTS ── */}
      {(activeTab === 'live' || activeTab === 'all') && (
        <div className="space-y-4">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-rose-600 dark:text-rose-400 flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500 animate-ping" />
            Running Live Right Now
          </h2>

          {isLoading && serverTests.length === 0 ? (
            <TestGridSkeleton count={2} />
          ) : liveTests.length === 0 ? (
            <div className="text-center py-10 px-4 rounded-3xl border border-dashed border-rose-200 dark:border-rose-900/40 bg-white dark:bg-slate-900">
              <Radio className="h-9 w-9 text-rose-300 dark:text-rose-700 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-700 dark:text-slate-300">No live tests running at this moment</p>
              <p className="text-xs text-slate-500 mt-0.5">Explore scheduled upcoming tests below or attempt full mocks</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {liveTests.map((test: any) => (
                <div
                  key={test._id || test.id}
                  className="rounded-2xl bg-gradient-to-br from-white to-rose-50/40 dark:from-slate-900 dark:to-rose-950/20 border border-rose-200 dark:border-rose-900/50 shadow-md p-5 space-y-4 hover:shadow-lg transition-all"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-500/10 text-rose-500 text-[10px] font-black border border-rose-500/20">
                          <span className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-ping" />
                          LIVE NOW
                        </span>
                        {test.isFree || test.accessType === 'free' ? (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-[10px] font-bold">
                            🟢 Free Demo
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 text-[10px] font-bold">
                            🔒 Test Pass
                          </span>
                        )}
                      </div>
                      <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white mt-1.5">
                        {test.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {test.description || 'All India Live Test with real AIR percentiles'}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Participants</span>
                      <span className="text-sm font-black text-rose-600 dark:text-rose-400 flex items-center justify-end gap-1">
                        <Users className="h-3.5 w-3.5" />
                        {formatNumber(test.attemptsCount || 0)}
                      </span>
                    </div>
                  </div>

                  {/* Real Live Schedule Details */}
                  <div className="p-3 rounded-xl bg-white/90 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-rose-500 flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5" />
                        {test.endAt 
                          ? `Closes at ${new Date(test.endAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                          : 'Live Window Open'}
                      </span>
                      <span className="text-slate-500 font-semibold font-mono">
                        {test.duration ? `${test.duration} Mins` : '60 Mins'} • {test.totalMarks || 200} Marks
                      </span>
                    </div>
                    {test.startAt && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        🗓️ Window: {new Date(test.startAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })} - {test.endAt ? new Date(test.endAt).toLocaleTimeString([], { timeStyle: 'short' }) : 'Open'}
                      </p>
                    )}
                  </div>

                  <button
                    onClick={() => handleJoinTest(test)}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-600 hover:to-pink-700 text-white font-black text-sm flex items-center justify-center gap-2 transition-all shadow-md active:scale-98"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    Enter Live Examination Hall
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── UPCOMING SCHEDULED TESTS ── */}
      {(activeTab === 'upcoming' || activeTab === 'all') && scheduledTests.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-amber-500 dark:text-amber-400 flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            Upcoming Scheduled Live Arenas
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {scheduledTests.map((test: any) => (
              <div
                key={test._id || test.id}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-amber-200/80 dark:border-amber-900/40 p-5 space-y-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 text-[10px] font-black border border-amber-500/20">
                      <Clock className="h-3 w-3" />
                      UPCOMING
                    </span>
                    <h3 className="text-base font-black text-slate-900 dark:text-white mt-1.5">
                      {test.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {test.examId?.name || test.examName || 'Competitive Examination'}
                    </p>
                  </div>
                </div>

                {/* Scheduled Date Display */}
                <div className="p-3 rounded-xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/50 dark:border-amber-900/30 text-xs text-amber-700 dark:text-amber-300 font-medium space-y-1">
                  <p className="font-bold flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5" />
                    Live Starts: {test.startAt ? new Date(test.startAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : 'Scheduled Soon'}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Pattern: {test.duration || 60} Minutes • {test.totalMarks || 200} Marks • Standard Marking (+2/-0.50)
                  </p>
                </div>

                <button
                  onClick={() => handleJoinTest(test)}
                  className="w-full py-2.5 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors border border-amber-500/20 active:scale-98"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Pre-Register / View Schedule ➔
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── ALL AVAILABLE TEST SERIES ── */}
      <div className="space-y-4">
        <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-2">
          <FileText className="h-4 w-4" />
          All Test Series
        </h2>

        {isLoading && serverTests.length === 0 ? (
          <TestGridSkeleton count={3} />
        ) : serverTests.length === 0 ? (
          <div className="text-center py-12 px-4 rounded-3xl border border-dashed border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <FileText className="h-10 w-10 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
            <p className="text-sm font-bold text-slate-700 dark:text-slate-300">No tests available yet</p>
            <p className="text-xs text-slate-500 mt-0.5">Publish tests from Super Admin</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {serverTests.filter((t: any) => t.type !== 'live' && t.status !== 'live').map((test: any) => (
              <div
                key={test._id || test.id}
                onClick={() => handleJoinTest(test)}
                className="group rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 hover:border-brand-500/40 hover:shadow-lg hover:-translate-y-0.5 transition-all cursor-pointer space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-brand-600 dark:text-brand-400 truncate">
                    {test.examId?.name || test.examName || 'Exam'}
                  </span>
                  <span className="shrink-0 px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-[10px] font-bold capitalize">
                    {test.type === 'pyq' ? 'PYQ' : test.type === 'sectional' ? 'Subject' : test.type === 'daily_quiz' ? 'Daily' : 'Mock'}
                  </span>
                </div>

                <div>
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white line-clamp-1 group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
                    {test.title}
                  </h4>
                  <p className="text-[11px] text-slate-500 line-clamp-1">{test.description || 'Full Mock Test'}</p>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium pt-2 border-t border-slate-100 dark:border-slate-800">
                  <span>{test.duration ? `${test.duration} Mins` : 'Official Pattern'} {test.questionIds?.length > 0 ? `• ${test.questionIds.length} Qs` : ''}</span>
                  <span className="flex items-center gap-0.5 text-brand-600 dark:text-brand-400 font-bold group-hover:gap-1 transition-all">
                    Start <ArrowRight className="h-3 w-3" />
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
};

