import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  RotateCcw,
  Sparkles,
  Zap,
  Calendar,
  Clock,
  CheckCircle2,
  Archive,
  ArrowRight,
  HelpCircle,
  Award,
  Layers,
  ShieldCheck,
  Flame,
  FileCheck2,
  Play
} from 'lucide-react';
import { dailyAutoPilotApi } from '../../lib/api';
import { Card, Button, Badge } from '../../components/ui';

export const DailyQuizAutoPilotScreen: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [isRotating, setIsRotating] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  // Fetch Auto-Pilot Status
  const { data: statusData, isLoading, refetch } = useQuery({
    queryKey: ['daily-autopilot-status'],
    queryFn: () => dailyAutoPilotApi.getStatus(),
    refetchInterval: 1000 * 30 // 30s auto-refresh
  });

  const rotateMutation = useMutation({
    mutationFn: () => dailyAutoPilotApi.rotate(),
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['daily-autopilot-status'] });
      queryClient.invalidateQueries({ queryKey: ['admin-tests'] });
      setSuccessMsg(data.message || 'Daily Quiz rotated successfully!');
      setTimeout(() => setSuccessMsg(''), 5000);
    },
    onError: (err: any) => {
      alert(err?.response?.data?.error || 'Failed to rotate daily quiz');
    }
  });

  const handleManualRotation = () => {
    if (window.confirm("Are you sure you want to rotate Daily Quiz right now? This will archive the previous daily quiz and launch today's fresh AI-generated quiz.")) {
      rotateMutation.mutate();
    }
  };

  const status = statusData || {
    status: 'active',
    lastRotatedAt: new Date().toISOString(),
    activeTopic: 'Profit and Loss & Marked Price Discount',
    todayTopic: { topic: 'Profit and Loss & Marked Price Discount', subject: 'Quantitative Aptitude', exam: 'SSC CGL' },
    upcomingQueue: [],
    history: []
  };

  return (
    <div className="space-y-6 sm:space-y-8 animate-fade-in max-w-6xl mx-auto pb-16">
      
      {/* ── HEADER ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-black border border-emerald-500/20 uppercase tracking-wider">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
              AUTO-PILOT ACTIVE (GROQ + GEMINI)
            </span>
            <span className="text-xs text-slate-500 font-semibold">Autonomous Cron Engine</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight mt-2 flex items-center gap-2">
            Daily Quiz Auto-Pilot Hub
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Node.js automated scheduler rotates high-yield exam topics daily, compiles fresh MCQs, and archives old quizzes automatically.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="primary"
            onClick={handleManualRotation}
            disabled={rotateMutation.isPending}
            className="text-xs font-black px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 shadow-lg shadow-emerald-500/20"
            leftIcon={<RotateCcw className={`h-4 w-4 ${rotateMutation.isPending ? 'animate-spin' : ''}`} />}
          >
            {rotateMutation.isPending ? 'Rotating Quiz with AI...' : '⚡ Trigger Rotation Now'}
          </Button>
        </div>
      </div>

      {successMsg && (
        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 font-bold text-xs flex items-center gap-2 animate-fade-in">
          <CheckCircle2 className="h-4 w-4" />
          {successMsg}
        </div>
      )}

      {/* ── TOP STATS OVERVIEW ── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-5 border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Engine Status</span>
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
          </div>
          <div className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-500" />
            24/7 Auto-Pilot
          </div>
          <p className="text-xs text-slate-500">Hourly cron check active</p>
        </Card>

        <Card className="p-5 border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Today's Active Topic</span>
            <Sparkles className="h-4 w-4 text-violet-500" />
          </div>
          <div className="text-base font-black text-slate-900 dark:text-white truncate">
            {status.activeTopic || status.todayTopic?.topic || 'Percentages & Profit Loss'}
          </div>
          <p className="text-xs text-violet-600 dark:text-violet-400 font-bold">
            {status.todayTopic?.subject} • {status.todayTopic?.exam}
          </p>
        </Card>

        <Card className="p-5 border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Quizzes Rotated</span>
            <Archive className="h-4 w-4 text-amber-500" />
          </div>
          <div className="text-xl font-black text-slate-900 dark:text-white">
            {status.totalRotations || status.history?.length || 1} Days
          </div>
          <p className="text-xs text-slate-500">Auto-archived in history</p>
        </Card>
      </div>

      {/* ── UPCOMING 7-DAY ROTATION QUEUE ── */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
            <Calendar className="h-4 w-4 text-brand-500" />
            Upcoming 7-Day Curriculum Schedule
          </h2>
          <span className="text-xs text-slate-400 font-medium">Auto-executes at 00:00 Daily</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {(status.upcomingQueue || []).map((item: any, idx: number) => (
            <Card key={idx} className="p-4 border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20">
                  {item.dayName}
                </span>
                <span className="text-[11px] font-mono text-slate-400">10 MCQs</span>
              </div>
              <h3 className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200 line-clamp-2">
                {item.topic}
              </h3>
              <div className="text-[11px] font-medium text-slate-500 flex items-center justify-between">
                <span>{item.subject}</span>
                <strong className="text-indigo-600 dark:text-indigo-400">{item.exam}</strong>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* ── ROTATION HISTORY & ARCHIVE LOGS ── */}
      <div className="space-y-4">
        <h2 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
          <Archive className="h-4 w-4 text-amber-500" />
          Recent Daily Quiz Archive History
        </h2>

        {status.history && status.history.length > 0 ? (
          <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            {status.history.map((hist: any, hIdx: number) => (
              <div key={hIdx} className="p-4 flex items-center justify-between gap-3 text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-slate-400">{hist.date}</span>
                    <Badge variant="secondary" size="sm">{hist.subject}</Badge>
                    <span className="font-bold text-slate-800 dark:text-slate-200">{hist.exam}</span>
                  </div>
                  <p className="font-bold text-slate-900 dark:text-white mt-1">{hist.title}</p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                    Archived ✓
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate('/mock-tests')}
                    className="text-xs"
                  >
                    View in Tests
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <Card className="p-8 text-center border-dashed border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            <Clock className="h-8 w-8 text-slate-400 mx-auto mb-2" />
            <p className="text-xs font-bold text-slate-600 dark:text-slate-300">Auto-Pilot is active and recording daily rotation history</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Every midnight, old quizzes are archived and fresh quizzes are published.</p>
          </Card>
        )}
      </div>

    </div>
  );
};
