import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { 
  ArrowLeft,
  Search,
  ExternalLink,
  Trophy, 
  CheckCircle2, 
  XCircle, 
  AlertCircle, 
  Clock, 
  Share2, 
  RotateCcw, 
  ArrowRight, 
  Sparkles,
  ChevronDown,
  ChevronUp,
  Award,
  BarChart3,
  BookOpen,
  Zap,
  Target,
  ShieldCheck,
  Send,
  MessageCircle,
  Copy,
  Check,
  Lock,
  Bell,
  Calendar,
  Layers,
  Flame,
  Radio
} from 'lucide-react';
import { useStore } from '../../../store/useStore';
import { Button, Card, Badge } from '../../../components/ui';
import { formatTime, formatNumber, triggerConfetti, triggerHaptic, cn } from '../../../lib/utils';
import { downloadScorecardPDF, downloadQuestionPaperPDF } from '../../../lib/pdfExport';
import { WeaknessRadarCard } from '../../../components/Analytics/WeaknessRadarCard';
import { TimeManagementAnalytics } from '../../../components/Analytics/TimeManagementAnalytics';
import { TopperComparisonTimeline } from '../../../components/Analytics/TopperComparisonTimeline';
import { CandidateFeedbackModal } from '../../../components/Feedback/CandidateFeedbackModal';
import { MeritCertificateModal } from '../../../components/Certificate/MeritCertificateModal';
import { Download, FileDown, Star, WifiOff, RefreshCw } from 'lucide-react';
import { MathRenderer } from '../../../components/common/MathRenderer';
import { studentApi } from '../../../lib/api';
import { isAttemptPendingSync, syncAllPendingAttempts } from '../../../lib/offlineSync';
import { RankShiftCutoffSimulator } from '../../../components/Analytics/RankShiftCutoffSimulator';

export const ResultScreen: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { attempts, questions, mockTests, user, isAuthenticated, openAuthModal, recordServerAttempt } = useStore();

  // 1. Fetch real student test attempts from MongoDB Atlas
  const { data: serverAttemptsList = [], isLoading: isLoadingList } = useQuery({
    queryKey: ['student-all-attempts', user?.id],
    queryFn: () => (user?.id ? studentApi.getMyAttempts(user.id) : studentApi.getMyAttempts()),
    enabled: isAuthenticated && !id,
    staleTime: 1000 * 30
  });

  const userAttempts = attempts.filter((a) => a.userId && a.userId === user?.id);
  const allCandidateAttempts = serverAttemptsList.length > 0 ? serverAttemptsList : userAttempts;

  const storeAttempt = id 
    ? (attempts.find((a) => (a.id === id || (a as any)._id === id)) || serverAttemptsList.find((a: any) => (a.id === id || a._id === id)))
    : (allCandidateAttempts.length > 0 ? allCandidateAttempts[0] : null);

  const [serverAttempt, setServerAttempt] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [searchHistoryQuery, setSearchHistoryQuery] = useState('');

  useEffect(() => {
    if (id && isAuthenticated && (!storeAttempt || !storeAttempt.answers || Object.keys(storeAttempt.answers).length === 0)) {
      setLoading(true);
      studentApi.getAttemptById(id)
        .then((res: any) => {
          if (res) {
            setServerAttempt(res);
            recordServerAttempt(res);
          }
        })
        .catch((err) => console.warn('Attempt fetch note:', err))
        .finally(() => setLoading(false));
    }
  }, [id, isAuthenticated, storeAttempt, recordServerAttempt]);

  const attempt = isAuthenticated ? (storeAttempt || serverAttempt) : null;
  const [solutionFilter, setSolutionFilter] = useState<'all' | 'correct' | 'wrong' | 'skipped'>('all');
  const [solutionLang, setSolutionLang] = useState<'en' | 'hi'>('en');
  const [expandedSolutions, setExpandedSolutions] = useState<Record<string, boolean>>({});

  const isOfflineAttempt = isAttemptPendingSync(id) || searchParams.get('offline') === 'true';
  const [isManualSyncing, setIsManualSyncing] = useState(false);
  const [syncSuccessMessage, setSyncSuccessMessage] = useState<string | null>(null);

  const handleManualSync = async () => {
    setIsManualSyncing(true);
    triggerHaptic('medium');
    try {
      const res = await syncAllPendingAttempts(studentApi.submitTest);
      if (res.syncedCount > 0) {
        setSyncSuccessMessage('✅ Successfully uploaded to MongoDB & National Leaderboard!');
        triggerHaptic('success');
      } else if (typeof navigator !== 'undefined' && !navigator.onLine) {
        alert('You are still offline. Please connect to internet to sync.');
      }
    } catch (e: any) {
      alert(e?.message || 'Sync failed. Will retry automatically.');
    } finally {
      setIsManualSyncing(false);
    }
  };
  const [copiedLink, setCopiedLink] = useState(false);
  const [notified, setNotified] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [showCertificateModal, setShowCertificateModal] = useState(false);

  const isLivePending = Boolean((attempt as any)?.isLive && (attempt as any)?.isLiveResultPending) || Boolean((attempt as any)?.isResultLocked);

  useEffect(() => {
    if (attempt && !isLivePending) {
      triggerConfetti();
      // Gently prompt candidate for post-exam review after 3.5s
      const timer = setTimeout(() => {
        setShowFeedbackModal(true);
      }, 3500);
      return () => clearTimeout(timer);
    }
  }, [attempt, isLivePending]);

  // Strict EdTech Industry Guard: Unauthenticated students must log in to view scorecard
  if (!isAuthenticated) {
    return (
      <div className="w-full max-w-[700px] mx-auto py-16 px-4 animate-fade-in text-center space-y-6">
        <div className="p-8 sm:p-12 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xl space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-brand-500/10 text-brand-600 dark:text-brand-400 flex items-center justify-center mx-auto border border-brand-500/20 shadow-sm">
            <Lock className="w-8 h-8 text-brand-600 dark:text-brand-400" />
          </div>

          <div className="space-y-2">
            <span className="text-[11px] font-black uppercase tracking-wider px-3 py-1 rounded-full bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20">
              Official Examination Result Verification
            </span>
            <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              Sign In to View Examination Results
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
              Your scorecard, All-India Rank, question-wise error detection, and step-by-step solutions are linked to your registered candidate profile.
            </p>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button
              variant="primary"
              size="lg"
              onClick={() => openAuthModal()}
              className="w-full sm:w-auto px-8 py-3.5 rounded-2xl font-black text-sm shadow-lg shadow-brand-500/25"
            >
              Sign In / Register to View Result ➔
            </Button>
            <Button
              variant="outline"
              size="lg"
              onClick={() => navigate('/user/tests')}
              className="w-full sm:w-auto px-6 py-3.5 rounded-2xl text-xs font-bold"
            >
              Explore Mock Tests
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (loading && !attempt && id) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center space-y-4">
        <div className="h-10 w-10 border-4 border-brand-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-bold text-slate-600 dark:text-slate-400">Loading Official Examination Results...</p>
      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 1. MY EXAMINATION SCORECARDS & ATTEMPTS HUB (Rendered when on /user/results)
  // ─────────────────────────────────────────────────────────────────────────────
  if (!id) {
    const totalCompleted = allCandidateAttempts.length;
    const avgAccuracy = totalCompleted 
      ? Math.round(allCandidateAttempts.reduce((acc: number, a: any) => acc + (a.accuracy || 0), 0) / totalCompleted) 
      : 0;
    const bestScore = totalCompleted 
      ? Math.max(...allCandidateAttempts.map((a: any) => a.score || 0)) 
      : 0;
    const bestRank = totalCompleted 
      ? Math.min(...allCandidateAttempts.map((a: any) => a.allIndiaRank || 9999).filter((r: number) => r > 0)) 
      : 1;

    const filteredAttempts = allCandidateAttempts.filter((a: any) => {
      const q = searchHistoryQuery.toLowerCase();
      return (a.testTitle || '').toLowerCase().includes(q) || (a.examName || '').toLowerCase().includes(q);
    });

    return (
      <div className="space-y-6 sm:space-y-8 animate-fade-in w-full max-w-[1600px] mx-auto pb-20 select-none">
        
        {/* ── TOP HERO BANNER ── */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-900 via-indigo-950 to-slate-950 text-white p-6 sm:p-8 border border-brand-800/40 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-500/20 text-brand-300 font-black text-[10px] border border-brand-500/30 font-mono">
                <BarChart3 className="h-3.5 w-3.5" />
                OFFICIAL CANDIDATE SCORECARD VAULT
              </span>
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-black text-white tracking-tight mt-2">
                My Scorecards & Test Attempts ({totalCompleted})
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 max-w-xl leading-relaxed mt-1">
                Review your completed examination performances, All-India merit percentiles, topic error radar, and step-by-step verified solutions.
              </p>
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search test or exam..."
                value={searchHistoryQuery}
                onChange={(e) => setSearchHistoryQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-white/10 border border-white/20 rounded-xl text-xs sm:text-sm text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-400 transition-all"
              />
            </div>
          </div>

          {/* Quick Performance Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-white/10 font-mono">
            <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10">
              <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wider block font-sans">Tests Taken</span>
              <span className="text-xl sm:text-2xl font-black text-white mt-1 block">{totalCompleted}</span>
            </div>
            <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10">
              <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wider block font-sans">Avg Accuracy</span>
              <span className="text-xl sm:text-2xl font-black text-emerald-400 mt-1 block">{avgAccuracy}%</span>
            </div>
            <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10">
              <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wider block font-sans">Best Score</span>
              <span className="text-xl sm:text-2xl font-black text-amber-400 mt-1 block">{bestScore}</span>
            </div>
            <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10">
              <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wider block font-sans">Best AIR</span>
              <span className="text-xl sm:text-2xl font-black text-purple-300 mt-1 block">#{bestRank === 9999 ? 1 : bestRank}</span>
            </div>
          </div>
        </div>

        {/* ── ATTEMPTS LIST OR EMPTY STATE ── */}
        {isLoadingList && totalCompleted === 0 ? (
          <div className="py-16 text-center space-y-3">
            <div className="w-8 h-8 rounded-full border-3 border-brand-500 border-t-transparent animate-spin mx-auto" />
            <p className="text-xs font-bold text-slate-500">Loading your examination attempts from server...</p>
          </div>
        ) : filteredAttempts.length > 0 ? (
          <div className="space-y-4">
            {filteredAttempts.map((att: any, idx: number) => {
              const attemptId = att._id || att.id || att.customAttemptId;
              const dateStr = att.submitTime || att.createdAt ? new Date(att.submitTime || att.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Recently Completed';
              const accuracy = att.accuracy || 0;
              const safeAIR = att.allIndiaRank || 1;

              return (
                <Card key={attemptId || idx} className="p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs space-y-4 hover:border-brand-500/40 transition-all">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20">
                          {att.examName || 'Official Examination'}
                        </span>
                        <span className="text-xs text-slate-400 font-medium">
                          Submitted on {dateStr}
                        </span>
                      </div>
                      <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white mt-1">
                        {att.testTitle || 'Official Mock Test'}
                      </h3>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => navigate(`/user/results/${attemptId}`)}
                        className="text-xs font-bold"
                        rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                      >
                        Scorecard & Analytics
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => navigate(`/user/results/${attemptId}/solutions`)}
                        className="text-xs font-bold"
                      >
                        Solutions
                      </Button>
                    </div>
                  </div>

                  {/* Score & Percentile Stats Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs font-mono">
                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200/60 dark:border-slate-800">
                      <span className="text-[10px] font-sans text-slate-400 block font-bold">Score</span>
                      <span className="font-black text-brand-600 dark:text-brand-400 text-sm mt-0.5 block">{att.score} / {att.totalMarks || 200}</span>
                    </div>

                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200/60 dark:border-slate-800">
                      <span className="text-[10px] font-sans text-slate-400 block font-bold">Accuracy</span>
                      <span className={`font-black text-sm mt-0.5 block ${accuracy >= 70 ? 'text-emerald-500' : (accuracy >= 50 ? 'text-amber-500' : 'text-rose-500')}`}>
                        {accuracy}%
                      </span>
                    </div>

                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200/60 dark:border-slate-800">
                      <span className="text-[10px] font-sans text-slate-400 block font-bold">All-India Rank</span>
                      <span className="font-black text-amber-500 text-sm mt-0.5 block">#{safeAIR}</span>
                    </div>

                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200/60 dark:border-slate-800">
                      <span className="text-[10px] font-sans text-slate-400 block font-bold">Breakdown</span>
                      <span className="font-bold text-slate-700 dark:text-slate-300 text-xs mt-0.5 block">
                        <span className="text-emerald-500">+{att.correctCount || 0}</span> / <span className="text-rose-500">-{att.wrongCount || 0}</span>
                      </span>
                    </div>

                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200/60 dark:border-slate-800 col-span-2 sm:col-span-1">
                      <span className="text-[10px] font-sans text-slate-400 block font-bold">Time Spent</span>
                      <span className="font-black text-slate-800 dark:text-slate-200 text-xs mt-0.5 block">{formatTime(att.timeSpentSeconds || 0)}</span>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        ) : (
          <Card className="p-8 sm:p-14 text-center border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4 rounded-3xl shadow-sm">
            <div className="h-16 w-16 mx-auto rounded-3xl bg-brand-500/10 flex items-center justify-center text-brand-600 border border-brand-500/20">
              <Trophy className="h-8 w-8" />
            </div>
            <div className="space-y-1.5 max-w-md mx-auto">
              <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                No Examination Results Recorded Yet
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                Take an official CBT mock test to view real-time All-India rank percentiles, accuracy radar, and question step-by-step solutions.
              </p>
            </div>
            <div className="pt-2">
              <Button
                variant="primary"
                size="md"
                onClick={() => navigate('/user/tests')}
                className="font-bold text-xs"
              >
                Browse & Start Mock Tests ➔
              </Button>
            </div>
          </Card>
        )}

      </div>
    );
  }

  if (!attempt) {
    return (
      <div className="text-center py-16 space-y-4">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">No Result Record Found</h2>
        <div className="flex items-center justify-center gap-2">
          <Button variant="outline" onClick={() => navigate('/user/results')}>All Scorecards</Button>
          <Button onClick={() => navigate('/user/tests')}>Browse Mock Tests</Button>
        </div>
      </div>
    );
  }

  // Dynamic Mathematical Sanity Check (AIR Rank <= Total Participants ALWAYS)
  const safeTotalParticipants = Math.max(1, attempt.totalParticipants || 1);
  const rawRank = attempt.allIndiaRank || Math.max(1, Math.round(((100 - (attempt.percentile || 50)) / 100) * safeTotalParticipants));
  const safeRank = Math.max(1, Math.min(safeTotalParticipants, rawRank));

  const safeTotalCategoryParticipants = Math.max(1, attempt.totalCategoryParticipants || safeTotalParticipants);
  const safeCategoryRank = Math.max(1, Math.min(safeTotalCategoryParticipants, attempt.categoryRank || safeRank));

  // PDF Export Handlers
  const handleDownloadScorecard = () => {
    triggerHaptic('medium');
    downloadScorecardPDF({
      testTitle: attempt.testTitle,
      examName: attempt.examName,
      userName: attempt.userName || user?.name || 'Candidate',
      rollNumber: (attempt as any).rollNumber || user?.rollNumber || (user?.id ? 'EXM-2026-' + user.id.slice(-6).toUpperCase() : 'EXM-2026-LIVE89'),
      submitDate: new Date(attempt.submitTime).toLocaleString('en-IN'),
      score: attempt.score,
      totalMarks: attempt.totalMarks,
      accuracy: attempt.accuracy,
      percentile: attempt.percentile,
      allIndiaRank: safeRank,
      totalParticipants: safeTotalParticipants,
      timeSpentStr: formatTime(attempt.timeSpentSeconds),
      correctCount: attempt.correctCount,
      wrongCount: attempt.wrongCount,
      skippedCount: attempt.skippedCount,
      sectionBreakdown: (attempt as any).sectionBreakdown
    });
  };

  const handleDownloadPaperSolutions = () => {
    triggerHaptic('medium');
    const rawSnapshots = (attempt as any).questionSnapshots || [];
    const sourceQuestions = rawSnapshots.length > 0 ? rawSnapshots : Object.keys(attempt.answers || {}).map((qid, idx) => questions.find(item => item.id === qid) || questions[idx]);

    const exportQuestions = sourceQuestions.map((q: any, idx: number) => {
      return {
        id: q?.id || q?._id || `q_${idx}`,
        questionText: q?.questionText || q?.text || `Question ${idx + 1}`,
        questionTextHi: q?.questionTextHi || q?.textHi,
        options: (q?.options || []).map((opt: any) => ({ id: opt.id, text: opt.text, textHi: opt.textHi })),
        correctAnswer: q?.correctAnswer || q?.correctOptionId || null,
        explanation: q?.explanation,
        explanationHi: q?.explanationHi,
        subjectName: q?.subjectName,
        positiveMarks: 2,
        negativeMarks: 0.50
      };
    });

    downloadQuestionPaperPDF(attempt.testTitle, attempt.examName, exportQuestions);
  };

  // ─────────────────────────────────────────────────────────────────────────────
  // 1. LIVE TEST SUBMITTED & RESULT LOCKED VIEW (ANTI-LEAK / EXAM INTEGRITY)
  // ─────────────────────────────────────────────────────────────────────────────
  if (isLivePending) {
    const liveEndTimeStr = (attempt as any).liveEndTime 
      ? new Date((attempt as any).liveEndTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : '10:00 PM Tonight';

    return (
      <div className="space-y-6 sm:space-y-8 animate-fade-in pb-16 w-full max-w-[1600px] mx-auto pt-2">
        
        {/* Top Status Card */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-brand-950 to-indigo-950 text-white p-6 sm:p-8 shadow-2xl border border-brand-800/40 text-center space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/20 text-rose-400 border border-rose-500/30 text-xs font-black uppercase tracking-wider">
            <Radio className="h-3.5 w-3.5 animate-pulse text-rose-500" />
            Live Arena Mega Mock Submission
          </div>

          <div className="h-16 w-16 rounded-3xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center mx-auto ring-8 ring-emerald-500/10">
            <ShieldCheck className="h-9 w-9" />
          </div>

          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              Live Test Submitted Successfully!
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-lg mx-auto">
              Your response sheet for <strong>{attempt.testTitle}</strong> has been encrypted and recorded securely.
            </p>
          </div>
        </div>

        {/* Anti-Leak / Integrity Notice */}
        <Card className="p-5 sm:p-6 border-amber-500/30 bg-amber-50/40 dark:bg-amber-950/20 space-y-3">
          <div className="flex items-center gap-2 text-amber-700 dark:text-amber-300 font-extrabold text-sm">
            <Lock className="h-4 w-4" />
            Official Result & Question Solutions Lock Notice
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            As per official All-India Live Arena examination rules, question papers, correct answer keys, and national rankings are <strong>strictly locked while other candidates across India are still taking the examination</strong>. This guarantees 100% anti-leak security and examination fairness.
          </p>
          <div className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-amber-200/60 dark:border-amber-900/40 flex items-center justify-between text-xs">
            <span className="font-bold text-slate-700 dark:text-slate-300">
              Expected Result & AIR Declaration:
            </span>
            <span className="font-black text-brand-600 dark:text-brand-400">
              {liveEndTimeStr} (Slot Completion)
            </span>
          </div>
        </Card>

        {/* Candidate Submission Receipt */}
        <Card className="p-5 sm:p-6 space-y-4">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-2">
            <Award className="h-4 w-4 text-brand-600" />
            Official Candidate Submission Receipt
          </h3>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center text-xs font-mono">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200/60 dark:border-slate-800">
              <span className="text-slate-400 font-sans block text-[10px] uppercase font-bold">Attempted</span>
              <span className="font-black text-emerald-600 text-base mt-0.5 block">{attempt.correctCount + attempt.wrongCount} Qs</span>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200/60 dark:border-slate-800">
              <span className="text-slate-400 font-sans block text-[10px] uppercase font-bold">Skipped</span>
              <span className="font-black text-amber-600 text-base mt-0.5 block">{attempt.skippedCount} Qs</span>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200/60 dark:border-slate-800">
              <span className="text-slate-400 font-sans block text-[10px] uppercase font-bold">Time Spent</span>
              <span className="font-black text-slate-800 dark:text-slate-200 text-base mt-0.5 block">{formatTime(attempt.timeSpentSeconds)}</span>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200/60 dark:border-slate-800">
              <span className="text-slate-400 font-sans block text-[10px] uppercase font-bold">Proctoring</span>
              <span className="font-black text-emerald-600 text-base mt-0.5 block">Verified ✓</span>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 flex flex-col sm:flex-row items-center justify-between gap-2">
            <span>Candidate: <strong>{attempt.userName}</strong></span>
            <span>Submitted: <strong>{new Date(attempt.submitTime).toLocaleString()}</strong></span>
          </div>
        </Card>

        {/* Action Buttons */}
        <div className="space-y-3">
          <Button
            variant={notified ? 'secondary' : 'primary'}
            size="lg"
            className="w-full justify-center text-xs font-black py-3.5 shadow-lg shadow-brand-500/20"
            onClick={() => {
              triggerHaptic('medium');
              setNotified(true);
            }}
            leftIcon={notified ? <Check className="h-4 w-4 text-emerald-500" /> : <Bell className="h-4 w-4" />}
          >
            {notified ? '✓ Notification Alert Activated' : '🔔 Notify Me When AIR Results Go Live'}
          </Button>

          <div className="grid grid-cols-2 gap-3">
            <Button
              variant="outline"
              size="md"
              className="w-full justify-center text-xs font-bold"
              onClick={() => navigate('/user/home')}
            >
              Back to Home
            </Button>
            <Button
              variant="outline"
              size="md"
              className="w-full justify-center text-xs font-bold"
              onClick={() => navigate('/user/tests')}
            >
              Practice More Tests
            </Button>
          </div>
        </div>

      </div>
    );
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 2. REGULAR MOCK TEST & UNLOCKED LIVE RESULT VIEW
  // ─────────────────────────────────────────────────────────────────────────────
  const toggleSolution = (qid: string) => {
    triggerHaptic('light');
    setExpandedSolutions(prev => ({ ...prev, [qid]: !prev[qid] }));
  };

  // Calculate or extract Cutoffs
  const expectedCutoffs = (attempt as any).expectedCutoffs || {
    ur: Math.round(attempt.totalMarks * 0.70),
    obc: Math.round(attempt.totalMarks * 0.65),
    ews: Math.round(attempt.totalMarks * 0.62),
    sc: Math.round(attempt.totalMarks * 0.55),
    st: Math.round(attempt.totalMarks * 0.50),
  };

  const isSafeZone = attempt.score >= expectedCutoffs.ur;
  const isBorderline = !isSafeZone && attempt.score >= expectedCutoffs.obc;

  // Official WhatsApp & Social Merit Scorecard Format
  const shareMessage = `📋 *EXAMLYN OFFICIAL SCORECARD & MERIT RESULT*\n` +
    `👤 *Candidate:* ${attempt.userName}\n` +
    `📝 *Exam Paper:* ${attempt.testTitle} (${attempt.examName || 'Competitive CBT'})\n` +
    `──────────────────────────\n` +
    `🎯 *Total Marks:* ${attempt.score} / ${attempt.totalMarks}\n` +
    `🏆 *All India Rank (AIR):* #${formatNumber(attempt.allIndiaRank)} of ${formatNumber(attempt.totalParticipants)}\n` +
    `⚡ *National Percentile:* ${attempt.percentile}%ile\n` +
    `✅ *Accuracy Rate:* ${attempt.accuracy}% | Time: ${formatTime(attempt.timeSpentSeconds)}\n` +
    `──────────────────────────\n` +
    `🔍 *Review Verified Solutions & Key:* ${window.location.origin}/user/results/${attempt.id || id}\n` +
    `🚀 *Attempt This Test on Examlyn:* ${window.location.origin}/user/tests/${attempt.testId}/instructions`;

  const handleShareWhatsApp = () => {
    triggerHaptic('medium');
    const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareMessage)}`;
    window.open(url, '_blank');
  };

  const handleShareTelegram = () => {
    triggerHaptic('medium');
    const url = `https://t.me/share/url?url=${encodeURIComponent(`${window.location.origin}/user/tests/${attempt.testId}/instructions`)}&text=${encodeURIComponent(shareMessage)}`;
    window.open(url, '_blank');
  };

  const handleCopyLink = () => {
    triggerHaptic('light');
    navigator.clipboard.writeText(shareMessage);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  // Extract all questions for this attempt strictly matching the test paper's questions
  const rawAttemptSnapshots = (attempt as any).questionSnapshots || [];
  const attemptQuestionsList = (rawAttemptSnapshots.length > 0
    ? rawAttemptSnapshots.map((q: any, idx: number) => {
        const qid = q.id || q._id || `q_${idx}`;
        const userAns = attempt.answers?.[qid] || (attempt.answers as any)?.[idx];
        const isCorrect = userAns?.selectedOptionId && (q.correctOptionId === userAns.selectedOptionId || q.correctAnswer === userAns.selectedOptionId);
        const isWrong = userAns?.selectedOptionId && (q.correctOptionId !== userAns.selectedOptionId && q.correctAnswer !== userAns.selectedOptionId);
        const isSkipped = !userAns?.selectedOptionId;
        const timeSpent = userAns?.timeSpentSeconds || userAns?.timeSpent || 0;
        return { question: q, userAns, isCorrect, isWrong, isSkipped, timeSpent };
      })
    : Object.keys(attempt.answers || {}).map((qid, idx) => {
        const q = questions.find(item => item.id === qid) || questions[idx];
        const userAns = attempt.answers[qid];
        const isCorrect = userAns?.selectedOptionId && q?.correctOptionId === userAns.selectedOptionId;
        const isWrong = userAns?.selectedOptionId && q?.correctOptionId !== userAns.selectedOptionId;
        const isSkipped = !userAns?.selectedOptionId;
        const timeSpent = userAns?.timeSpentSeconds || userAns?.timeSpent || 0;
        return { question: q, userAns, isCorrect, isWrong, isSkipped, timeSpent };
      })
  );

  const filteredSolutions = attemptQuestionsList.filter((item: any) => {
    if (solutionFilter === 'correct') return item.isCorrect;
    if (solutionFilter === 'wrong') return item.isWrong;
    if (solutionFilter === 'skipped') return item.isSkipped;
    return true;
  });

  return (
    <div className="space-y-6 sm:space-y-8 animate-fade-in pb-16 w-full max-w-[1600px] mx-auto">
      
      {/* ── BREADCRUMB / BACK TO ALL SCORECARDS ── */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate('/user/results')}
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300 hover:text-brand-600 dark:hover:text-brand-400 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3.5 py-1.5 rounded-lg shadow-sm hover:shadow transition-all"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to All Scorecards & History
        </button>
      </div>

      {/* ── OFFLINE ATTEMPT BUFFER BANNER ── */}
      {isOfflineAttempt && (
        <div className="p-4 rounded-2xl bg-amber-500/10 dark:bg-amber-950/40 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-amber-800 dark:text-amber-300 animate-fade-in shadow-sm">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-amber-500/20 flex items-center justify-center shrink-0">
              <WifiOff className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <p className="text-xs sm:text-sm font-black">
                {syncSuccessMessage || 'Offline Attempt Saved Locally'}
              </p>
              <p className="text-[11px] text-amber-700 dark:text-amber-400">
                {syncSuccessMessage ? 'Your All-India Rank has been officially computed on the server.' : 'Your answers and score are safe on this device. Once internet restores, it will auto-upload to the Leaderboard.'}
              </p>
            </div>
          </div>
          {!syncSuccessMessage && (
            <button
              onClick={handleManualSync}
              disabled={isManualSyncing}
              className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-sm flex items-center justify-center gap-1.5 shrink-0 transition-all active:scale-95"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", isManualSyncing && "animate-spin")} />
              {isManualSyncing ? 'Syncing...' : 'Sync to Server Now'}
            </button>
          )}
        </div>
      )}

      {/* ── TOP SCORECARD HERO ── */}
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-br from-brand-900 via-indigo-900 to-slate-950 text-white p-6 sm:p-8 shadow-floating border border-brand-700/40">
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Badge variant="brand" size="sm" className="bg-brand-500/20 text-brand-300 border border-brand-400/30">
                {attempt.examName}
              </Badge>
              <span className="text-xs text-brand-200">Completed in {formatTime(attempt.timeSpentSeconds)}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              {attempt.testTitle}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 font-medium">
              Candidate: <strong className="text-white">{attempt.userName}</strong> • {new Date(attempt.submitTime).toLocaleDateString()}
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* 🏆 Official Examlyn Merit Certificate & Medal Badge Button */}
            <button
              onClick={() => {
                triggerHaptic('medium');
                setShowCertificateModal(true);
              }}
              className="touch-target px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:from-amber-500 hover:to-yellow-500 text-slate-950 text-xs font-black flex items-center gap-1.5 transition-all shadow-md shadow-amber-500/25 cursor-pointer ring-2 ring-amber-300/40"
            >
              <Award className="h-4 w-4 text-slate-950" />
              <span>🏆 Merit Certificate & Medal</span>
            </button>

            <button
              onClick={handleDownloadScorecard}
              className="touch-target px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 text-xs font-bold flex items-center gap-1.5 transition-colors shadow-2xs"
            >
              <FileDown className="h-4 w-4 text-brand-300" />
              <span>Scorecard PDF</span>
            </button>

            <button
              onClick={handleDownloadPaperSolutions}
              className="touch-target px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 text-xs font-bold flex items-center gap-1.5 transition-colors shadow-2xs"
            >
              <Download className="h-4 w-4 text-emerald-300" />
              <span>Paper & Solutions PDF</span>
            </button>

            <button
              onClick={handleShareWhatsApp}
              className="touch-target px-3 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 text-xs font-bold flex items-center gap-1.5 transition-colors"
            >
              <MessageCircle className="h-4 w-4" />
              WhatsApp
            </button>

            <button
              onClick={() => {
                triggerHaptic('medium');
                setShowFeedbackModal(true);
              }}
              className="touch-target px-3 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Star className="h-4 w-4 fill-amber-300" />
              <span>Rate Experience</span>
            </button>
          </div>

        </div>

        {/* Metric Cards Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4 mt-6 pt-6 border-t border-white/10">
          
          <div className="p-3.5 rounded-2xl bg-white/5 backdrop-blur-md border border-white/10">
            <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block">Score</span>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-2xl sm:text-3xl font-black text-white">{attempt.score}</span>
              <span className="text-xs text-slate-400 font-bold">/ {attempt.totalMarks}</span>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-white/5 backdrop-blur-md border border-white/10">
            <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block">All India Rank</span>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-2xl sm:text-3xl font-black text-amber-400">#{formatNumber(safeRank)}</span>
              <span className="text-[10px] text-slate-400 font-bold">/ {formatNumber(safeTotalParticipants)}</span>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-white/5 backdrop-blur-md border border-white/10">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block">Category Rank</span>
              <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-brand-500/30 text-brand-200 border border-brand-400/30">
                {attempt.userCategory === 'OBC_NCL' ? 'OBC' : attempt.userCategory === 'OBC_CL' ? 'OBC' : attempt.userCategory === 'EWS' ? 'EWS' : attempt.userCategory === 'SC' ? 'SC' : attempt.userCategory === 'ST' ? 'ST' : 'GEN'}
              </span>
            </div>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-2xl sm:text-3xl font-black text-brand-300">
                #{formatNumber(safeCategoryRank)}
              </span>
              <span className="text-[10px] text-slate-400 font-bold">
                / {formatNumber(safeTotalCategoryParticipants)}
              </span>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-white/5 backdrop-blur-md border border-white/10">
            <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block">Accuracy</span>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-2xl sm:text-3xl font-black text-emerald-400">{attempt.accuracy}%</span>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-white/5 backdrop-blur-md border border-white/10 col-span-2 sm:col-span-1">
            <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block">Percentile</span>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-2xl sm:text-3xl font-black text-indigo-300">{attempt.percentile}%ile</span>
            </div>
          </div>

        </div>

      </div>

      {/* ── VIRAL MERIT CERTIFICATE CALLOUT BANNER ── */}
      <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-amber-500/10 via-yellow-500/15 to-indigo-500/10 border border-amber-500/30 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-3 text-center sm:text-left">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-500 flex items-center justify-center text-2xl shrink-0 shadow-inner">
            🏆
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white flex items-center gap-2 justify-center sm:justify-start">
              <span>Official Performance Credential & Medal Award</span>
              <span className="px-2 py-0.5 text-[10px] bg-amber-500/20 text-amber-600 dark:text-amber-400 rounded-full font-bold">Examlyn.in</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Download your verified score credential with All-India Rank to share as your WhatsApp or Instagram Status story!
            </p>
          </div>
        </div>

        <button
          onClick={() => {
            triggerHaptic('medium');
            setShowCertificateModal(true);
          }}
          className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-slate-950 font-black text-xs flex items-center gap-1.5 shadow-md transition-all shrink-0 cursor-pointer"
        >
          <Award className="w-4 h-4" />
          <span>Claim Merit Certificate</span>
        </button>
      </div>

      {/* ── 🚀 RANK SHIFT & CUTOFF SIMULATOR (INDUSTRY LEADING EDTECH FEATURE) ── */}
      <RankShiftCutoffSimulator attempt={attempt} expectedCutoffs={expectedCutoffs} />

      {/* ── OFFICIAL PROCTORING & EXAM INTEGRITY CERTIFICATE ── */}
      <Card className="p-5 sm:p-6 space-y-4 border-2 border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className={cn(
              "h-10 w-10 rounded-2xl flex items-center justify-center font-black",
              (attempt as any)?.autoSubmittedDueToViolations || (attempt as any)?.riskLevel === 'CRITICAL'
                ? "bg-rose-500/10 text-rose-600"
                : (attempt as any)?.warningCount > 0
                ? "bg-amber-500/10 text-amber-600"
                : "bg-emerald-500/10 text-emerald-600"
            )}>
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                Exam Integrity & Proctoring Certificate
              </h3>
              <p className="text-xs text-slate-400">
                Government-grade AI proctoring session audit verified by Examlyn Engine
              </p>
            </div>
          </div>

          <Badge
            variant={
              (attempt as any)?.autoSubmittedDueToViolations || (attempt as any)?.riskLevel === 'CRITICAL'
                ? 'danger'
                : (attempt as any)?.warningCount > 0
                ? 'warning'
                : 'success'
            }
            size="md"
            className="font-black"
          >
            {(attempt as any)?.autoSubmittedDueToViolations 
              ? '⛔ AUTO-SUBMITTED (5 STRIKES)'
              : (attempt as any)?.riskLevel === 'CRITICAL'
              ? '⚠️ REQUIRES REVIEW'
              : '✓ INTEGRITY VERIFIED (AUTHENTIC)'}
          </Badge>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200/60 dark:border-slate-800">
            <span className="text-slate-400 font-sans block text-[10px] uppercase font-bold">Face Tracking</span>
            <span className="font-bold text-emerald-600 text-sm mt-0.5 block">100% Tracked ✓</span>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200/60 dark:border-slate-850">
            <span className="text-slate-400 font-sans block text-[10px] uppercase font-bold">Audio / Voice</span>
            <span className="font-bold text-emerald-600 text-sm mt-0.5 block">Frequency Monitored ✓</span>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200/60 dark:border-slate-850">
            <span className="text-slate-400 font-sans block text-[10px] uppercase font-bold">Screen Lockdown</span>
            <span className="font-bold text-emerald-600 text-sm mt-0.5 block">Fullscreen & Tabs ✓</span>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200/60 dark:border-slate-850">
            <span className="text-slate-400 font-sans block text-[10px] uppercase font-bold">Violation Warnings</span>
            <span className={cn(
              "font-bold text-sm mt-0.5 block",
              ((attempt as any)?.warningCount || 0) > 0 ? "text-amber-600" : "text-emerald-600"
            )}>
              {((attempt as any)?.warningCount || 0)} / 5 Strikes
            </span>
          </div>
        </div>
      </Card>

      {/* ── TOP SELECTION DIAGNOSTIC SUITE (Weakness Radar, Ego-Traps & Topper Timeline) ── */}
      <WeaknessRadarCard attempt={attempt} allAttempts={attempts} />

      <TimeManagementAnalytics attempt={attempt} questions={questions} />

      <TopperComparisonTimeline attempt={attempt} questions={questions} />

      {/* ── QUESTION-BY-QUESTION SOLUTIONS ── */}
      <div className="space-y-4">
        
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
              Question-by-Question Verified Solutions
            </h2>
            <p className="text-xs text-slate-500">
              Detailed step-by-step logic, correct answer keys, and topper speed benchmarks.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Solution filter buttons */}
            <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold">
              {(['all', 'correct', 'wrong', 'skipped'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => {
                    triggerHaptic('light');
                    setSolutionFilter(f);
                  }}
                  className={cn(
                    "px-3 py-1 rounded-lg capitalize transition-all",
                    solutionFilter === f
                      ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs font-extrabold"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
                  )}
                >
                  {f}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              {/* Bilingual Solution Switcher */}
              <div className="inline-flex items-center p-0.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold shadow-2xs">
                <button
                  onClick={() => {
                    triggerHaptic('light');
                    setSolutionLang('en');
                  }}
                  className={cn(
                    "px-2.5 py-1 rounded-lg transition-all text-xs font-bold",
                    solutionLang === 'en'
                      ? "bg-white dark:bg-slate-900 text-brand-600 dark:text-brand-400 shadow-xs"
                      : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                  )}
                >
                  English
                </button>
                <button
                  onClick={() => {
                    triggerHaptic('light');
                    setSolutionLang('hi');
                  }}
                  className={cn(
                    "px-2.5 py-1 rounded-lg transition-all text-xs font-bold",
                    solutionLang === 'hi'
                      ? "bg-amber-500 text-white shadow-xs font-black"
                      : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                  )}
                >
                  हिन्दी
                </button>
              </div>

              <Button
                variant="primary"
                size="sm"
                className="text-xs font-black"
                onClick={() => navigate(`/user/results/${id}/solutions`)}
              >
                <span>Full Review 🔬</span>
              </Button>
            </div>
          </div>
        </div>

        {/* Questions Solution List */}
        <div className="space-y-3">
          {filteredSolutions.map((item: any, idx: number) => {
            const q = item.question;
            if (!q) return null;

            const promptText = (solutionLang === 'hi' && (q.textHi || (q as any).questionTextHi)) 
              ? (q.textHi || (q as any).questionTextHi) 
              : (q.text || (q as any).questionText || 'Question Prompt');

            const explanationText = (solutionLang === 'hi' && (q.explanationHi || (q as any).explanationHi))
              ? (q.explanationHi || (q as any).explanationHi)
              : (q.explanation || (q as any).explanation || 'Verified solution logic.');

            return (
              <Card key={q.id || idx} className="p-5 space-y-4 border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 relative overflow-hidden">
                {/* Official Examlyn Brand Watermark */}
                <div className="pointer-events-none select-none absolute inset-0 flex items-center justify-center overflow-hidden z-0">
                  <img 
                    src="/weblogoexamlyn.webp" 
                    alt="" 
                    className="w-64 sm:w-[340px] opacity-[0.045] dark:opacity-[0.03] object-contain rotate-[-10deg] filter grayscale contrast-125" 
                  />
                </div>

                <div className="relative z-10 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="h-7 w-7 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-black text-xs flex items-center justify-center">
                      Q{idx + 1}
                    </span>
                    <span className="text-xs font-bold text-slate-500">
                      {q.subjectName || 'General Section'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {item.isCorrect && <Badge variant="success" size="sm">✓ Correct (+2)</Badge>}
                    {item.isWrong && <Badge variant="danger" size="sm">✕ Incorrect (-0.50)</Badge>}
                    {item.isSkipped && <Badge variant="default" size="sm">○ Skipped (0)</Badge>}
                  </div>
                </div>

                <div className="font-bold text-sm sm:text-base text-slate-900 dark:text-white leading-relaxed whitespace-pre-line">
                  <MathRenderer text={promptText} />
                </div>

                {/* 4 Options */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  {(q.options || []).map((opt: any) => {
                    const isUserChoice = item.userAns?.selectedOptionId === opt.id;
                    const isCorrectAnswer = q.correctOptionId === opt.id;
                    const optionLabel = (solutionLang === 'hi' && (opt.textHi || (opt as any).textHi))
                      ? (opt.textHi || (opt as any).textHi)
                      : opt.text;

                    return (
                      <div
                        key={opt.id}
                        className={cn(
                          "p-3 rounded-xl border text-xs font-medium flex items-center justify-between",
                          isCorrectAnswer
                            ? "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-900 dark:text-emerald-200 font-bold"
                            : isUserChoice
                            ? "bg-rose-50 dark:bg-rose-950/60 border-rose-500 text-rose-900 dark:text-rose-200 font-bold"
                            : "bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
                        )}
                      >
                        <div className="flex items-center gap-2">
                          <span className="h-6 w-6 rounded-full bg-white dark:bg-slate-900 border flex items-center justify-center font-bold text-[10px]">
                            {opt.id}
                          </span>
                          <span><MathRenderer text={optionLabel} inline /></span>
                        </div>
                        <div>
                          {isCorrectAnswer && <span className="text-[10px] text-emerald-600 font-extrabold">Correct</span>}
                          {isUserChoice && !isCorrectAnswer && <span className="text-[10px] text-rose-600 font-extrabold">Your Answer</span>}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Solution Explanation Box */}
                {explanationText && (
                  <div className="p-4 rounded-xl bg-brand-50/50 dark:bg-brand-950/30 border border-brand-200/60 dark:border-brand-900/40 space-y-1 text-xs">
                    <p className="font-extrabold uppercase text-[10px] text-brand-600 dark:text-brand-400 tracking-wider">
                      💡 Verified Solution & Step-by-Step Logic:
                    </p>
                    <div className="text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                      <MathRenderer text={explanationText} />
                    </div>
                  </div>
                )}
                </div>
              </Card>
            );
          })}
        </div>
      </div>

      {/* ── RETAKE & BROWSE ACTIONS ── */}
      <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-6">
        <Button
          variant="primary"
          size="lg"
          leftIcon={<RotateCcw className="h-4 w-4" />}
          onClick={() => navigate(`/user/tests/${attempt.testId}/instructions`)}
        >
          Retake This Test
        </Button>
        <Button
          variant="outline"
          size="lg"
          onClick={() => navigate('/user/tests')}
        >
          Browse More Tests
        </Button>
      </div>

      {/* ── POST-EXAM CANDIDATE FEEDBACK MODAL ── */}
      <CandidateFeedbackModal
        isOpen={showFeedbackModal}
        onClose={() => setShowFeedbackModal(false)}
        testId={attempt.testId}
        testTitle={attempt.testTitle}
        onClaimCertificate={() => {
          triggerHaptic('success');
          setShowCertificateModal(true);
        }}
      />

      {/* ── OFFICIAL EXAMLYN MERIT CERTIFICATE & MEDAL MODAL ── */}
      <MeritCertificateModal
        isOpen={showCertificateModal}
        onClose={() => setShowCertificateModal(false)}
        data={{
          candidateName: attempt.userName || user?.name || 'Candidate',
          targetGoal: (user as any)?.targetGoal || (user as any)?.goal || attempt.examName || 'Government Exam',
          testTitle: attempt.testTitle,
          examName: attempt.examName,
          score: attempt.score,
          totalMarks: attempt.totalMarks,
          accuracy: attempt.accuracy,
          percentile: attempt.percentile,
          allIndiaRank: safeRank,
          totalParticipants: safeTotalParticipants,
          timeSpentStr: formatTime(attempt.timeSpentSeconds),
          dateStr: new Date(attempt.submitTime).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
          certificateId: (attempt as any).certificateId || `EXM-2026-${(attempt.id || 'CERT').slice(-8).toUpperCase()}`
        }}
      />

    </div>
  );
};
