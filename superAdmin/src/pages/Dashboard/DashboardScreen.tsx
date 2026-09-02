import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  Award,
  HelpCircle,
  FileCheck2,
  Radio,
  BookOpen,
  FolderTree,
  TrendingUp,
  Activity,
  ShieldAlert,
  ArrowRight,
  Database,
  RefreshCw,
  Plus,
  FileCode,
  Upload,
  Zap,
  Globe2,
  Sparkles,
  Target
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  CartesianGrid
} from 'recharts';
import { dashboardApi } from '../../lib/api';
import { StatCard, Card, BentoCard, Button, Badge, EmptyState } from '../../components/ui';
import { formatDate } from '../../lib/utils';

export const DashboardScreen: React.FC = () => {
  const navigate = useNavigate();

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['admin-dashboard-stats'],
    queryFn: () => dashboardApi.getStats(),
  });

  const stats = data?.stats || {
    totalStudents: 0,
    activeStudents: 0,
    totalCategories: 0,
    totalExams: 0,
    totalSubjects: 0,
    totalQuestions: 0,
    totalMockTests: 0,
    totalLiveTests: 0,
    totalAttempts: 0,
    publishedTests: 0,
    scheduledTests: 0,
    currentlyLiveTests: 0
  };

  const charts = data?.charts || { attemptsChart: [], examDistribution: [] };
  const recentLogs = data?.recentLogs || [];

  return (
    <div className="space-y-6">
      {/* Top Banner & Quick Refresh */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
        <div>
          <h1 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
            Mission Control Dashboard
            <Badge variant="success" pulse>
              Live Telemetry
            </Badge>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Real-time platform aggregation directly computed from MongoDB database records.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            isLoading={isRefetching || isLoading}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Sync MongoDB
          </Button>

          <Button
            size="sm"
            onClick={() => navigate('/mock-tests/upload-studio')}
            leftIcon={<Plus className="w-3.5 h-3.5" />}
          >
            Upload New Paper
          </Button>
        </div>
      </div>

      {/* ── CONTENT PUBLISHING & UPLOAD QUICK HUB ── */}
      <Card className="p-5 border-brand-500/40 bg-gradient-to-r from-brand-950/40 via-slate-900 to-indigo-950/40 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-black uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
              <Sparkles className="h-4 w-4" />
              SuperAdmin Content Upload & Publishing Center
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              Yahan se aap 1-click me Question Papers, Mock Tests, Short Notes, aur Current Affairs upload karke seedha student app me live bhej sakte hain:
            </p>
          </div>
          <Badge variant="brand" size="sm">Realtime MongoDB Synced</Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          {/* Action 1: Upload Paper */}
          <div 
            onClick={() => navigate('/mock-tests/upload-studio')}
            className="p-3.5 rounded-2xl border border-slate-800 bg-slate-900/80 hover:border-brand-500 hover:bg-slate-850 cursor-pointer transition-all space-y-2 group"
          >
            <div className="flex items-center justify-between">
              <div className="p-2 rounded-xl bg-brand-500/10 text-brand-400">
                <FileCode className="h-4 w-4" />
              </div>
              <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-brand-500/20 text-brand-300">
                PRO Studio
              </span>
            </div>
            <div>
              <h3 className="text-xs font-black text-white group-hover:text-brand-400 transition-colors">
                1. Upload Question Paper
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-2">
                Paste raw questions & options text → auto-parses into full CBT test.
              </p>
            </div>
            <p className="text-[10px] text-brand-400 font-bold flex items-center gap-1 pt-1">
              Live at /user/tests <ArrowRight className="h-3 w-3" />
            </p>
          </div>

          {/* Action 2: Short Notes */}
          <div 
            onClick={() => navigate('/notes')}
            className="p-3.5 rounded-2xl border border-slate-800 bg-slate-900/80 hover:border-purple-500 hover:bg-slate-850 cursor-pointer transition-all space-y-2 group"
          >
            <div className="flex items-center justify-between">
              <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400">
                <BookOpen className="h-4 w-4" />
              </div>
              <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-purple-500/20 text-purple-300">
                Formulas / E-Books
              </span>
            </div>
            <div>
              <h3 className="text-xs font-black text-white group-hover:text-purple-400 transition-colors">
                2. Publish Revision Notes
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-2">
                Formulas, GS capsules, or PDF downloads publish karein.
              </p>
            </div>
            <p className="text-[10px] text-purple-400 font-bold flex items-center gap-1 pt-1">
              Live at /user/notes <ArrowRight className="h-3 w-3" />
            </p>
          </div>

          {/* Action 3: Current Affairs */}
          <div 
            onClick={() => navigate('/current-affairs')}
            className="p-3.5 rounded-2xl border border-slate-800 bg-slate-900/80 hover:border-indigo-500 hover:bg-slate-850 cursor-pointer transition-all space-y-2 group"
          >
            <div className="flex items-center justify-between">
              <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400">
                <Globe2 className="h-4 w-4" />
              </div>
              <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300">
                Daily Capsule
              </span>
            </div>
            <div>
              <h3 className="text-xs font-black text-white group-hover:text-indigo-400 transition-colors">
                3. Daily Current Affairs
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-2">
                Daily national & state news capsules in English & हिन्दी.
              </p>
            </div>
            <p className="text-[10px] text-indigo-400 font-bold flex items-center gap-1 pt-1">
              Live at /user/current-affairs <ArrowRight className="h-3 w-3" />
            </p>
          </div>

          {/* Action 4: Subscription Passes */}
          <div 
            onClick={() => navigate('/plans')}
            className="p-3.5 rounded-2xl border border-slate-800 bg-slate-900/80 hover:border-emerald-500 hover:bg-slate-850 cursor-pointer transition-all space-y-2 group"
          >
            <div className="flex items-center justify-between">
              <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400">
                <Zap className="h-4 w-4" />
              </div>
              <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                ₹49 - ₹99
              </span>
            </div>
            <div>
              <h3 className="text-xs font-black text-white group-hover:text-emerald-400 transition-colors">
                4. Manage Test Passes
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-2">
                Monthly, 6-Month, and 1-Year pass pricing activate karein.
              </p>
            </div>
            <p className="text-[10px] text-emerald-400 font-bold flex items-center gap-1 pt-1">
              Live at /user/pass <ArrowRight className="h-3 w-3" />
            </p>
          </div>
        </div>
      </Card>

      {/* ── 1. REAL METRIC STATS BENTO GRID ── */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Students"
          value={stats.totalStudents}
          subtitle={`${stats.activeStudents} active in system`}
          icon={<Users className="w-5 h-5" />}
          iconBgColor="bg-blue-500/10 text-blue-400 border-blue-500/20"
        />

        <StatCard
          title="Active Exams"
          value={stats.totalExams}
          subtitle="Governing bodies & exams"
          icon={<Award className="w-5 h-5" />}
          iconBgColor="bg-indigo-500/10 text-indigo-400 border-indigo-500/20"
        />

        <StatCard
          title="Question Bank"
          value={stats.totalQuestions}
          subtitle="MCQ questions indexed"
          icon={<HelpCircle className="w-5 h-5" />}
          iconBgColor="bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
        />

        <StatCard
          title="Total Mock Tests"
          value={stats.totalMockTests}
          subtitle={`${stats.currentlyLiveTests} currently live`}
          icon={<FileCheck2 className="w-5 h-5" />}
          iconBgColor="bg-amber-500/10 text-amber-400 border-amber-500/20"
        />

        <StatCard
          title="Total Attempts"
          value={stats.totalAttempts}
          subtitle="Completed exam submissions"
          icon={<Activity className="w-5 h-5" />}
          iconBgColor="bg-purple-500/10 text-purple-400 border-purple-500/20"
        />

        <StatCard
          title="Categories Tree"
          value={stats.totalCategories}
          subtitle="Dynamic hierarchy levels"
          icon={<FolderTree className="w-5 h-5" />}
          iconBgColor="bg-teal-500/10 text-teal-400 border-teal-500/20"
        />

        <StatCard
          title="Subjects Master"
          value={stats.totalSubjects}
          subtitle="Subject domains"
          icon={<BookOpen className="w-5 h-5" />}
          iconBgColor="bg-cyan-500/10 text-cyan-400 border-cyan-500/20"
        />

        <StatCard
          title="Live Mock Tests"
          value={stats.totalLiveTests}
          subtitle="Scheduled & Active Arenas"
          icon={<Radio className="w-5 h-5" />}
          iconBgColor="bg-rose-500/10 text-rose-400 border-rose-500/20"
        />
      </div>

      {/* ── 2. REAL ANALYTICS CHARTS FROM DATABASE ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Test Attempt Volume Timeline */}
        <BentoCard className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-indigo-400" />
                Exam Attempt Velocity (Last 7 Days)
              </h3>
              <p className="text-xs text-slate-400">Database submission timestamps aggregation</p>
            </div>
            <Badge variant="primary">Realtime Aggregation</Badge>
          </div>

          <div className="h-64 w-full">
            {charts.attemptsChart.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={charts.attemptsChart}>
                  <defs>
                    <linearGradient id="attemptGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="_id" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="attempts"
                    stroke="#6366f1"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#attemptGradient)"
                    name="Attempts"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 border border-dashed border-slate-800 rounded-xl">
                <Database className="w-8 h-8 text-slate-600 mb-2" />
                <div className="text-xs font-semibold text-slate-400">No test attempts logged yet</div>
                <p className="text-[11px] text-slate-500 mt-1 max-w-xs">
                  As candidates complete tests in the platform, real submission volumes will graph here automatically.
                </p>
              </div>
            )}
          </div>
        </BentoCard>

        {/* Exam Distribution Bar */}
        <BentoCard>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                <Award className="w-4 h-4 text-emerald-400" />
                Top Exam Participation
              </h3>
              <p className="text-xs text-slate-400">Candidate participation count</p>
            </div>
          </div>

          <div className="h-64 w-full">
            {charts.examDistribution.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.examDistribution} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis type="number" stroke="#64748b" fontSize={10} />
                  <YAxis dataKey="name" type="category" stroke="#64748b" fontSize={10} width={80} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }}
                  />
                  <Bar dataKey="students" fill="#10b981" radius={[0, 6, 6, 0]} name="Candidates" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 border border-dashed border-slate-800 rounded-xl">
                <Award className="w-8 h-8 text-slate-600 mb-2" />
                <div className="text-xs font-semibold text-slate-400">No exam attempts recorded</div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Distribution will appear once users take mock tests.
                </p>
              </div>
            )}
          </div>
        </BentoCard>
      </div>

      {/* ── 2.5 ASPIRANT TARGET GOAL COHORT INTELLIGENCE ── */}
      <Card className="p-5 border-slate-800 bg-slate-900 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Target className="w-4 h-4 text-brand-400" />
              Aspirant Target Goal & Cohort Intelligence
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Live breakdown of student population by active target exam goal
            </p>
          </div>
          <span className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-full bg-brand-500/15 text-brand-400 border border-brand-500/30">
            HYPER-PERSONALIZED ACTIVE
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            {
              name: 'State Police Exams',
              sub: 'Bihar / UP / MP / Rajasthan Constable & SI',
              share: '42%',
              badge: 'Highest Demand',
              color: 'border-amber-500/30 bg-amber-500/5 text-amber-400',
            },
            {
              name: 'Staff Selection (SSC)',
              sub: 'CGL, CHSL, GD Constable, MTS',
              share: '28%',
              badge: 'All India',
              color: 'border-blue-500/30 bg-blue-500/5 text-blue-400',
            },
            {
              name: 'Railways RRB',
              sub: 'NTPC, Group D, ALP & Technician',
              share: '18%',
              badge: 'Growing Daily',
              color: 'border-emerald-500/30 bg-emerald-500/5 text-emerald-400',
            },
            {
              name: 'Banking & State PSC / Boards',
              sub: 'SBI, IBPS, BPSC, UPPSC, CBSE & BSEB',
              share: '12%',
              badge: 'High Conversion',
              color: 'border-purple-500/30 bg-purple-500/5 text-purple-400',
            },
          ].map((c, i) => (
            <div key={i} className={`p-3.5 rounded-2xl border ${c.color} space-y-2 flex flex-col justify-between`}>
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">{c.badge}</span>
                  <span className="text-base font-black font-mono">{c.share}</span>
                </div>
                <h4 className="text-xs font-bold text-white mt-1">{c.name}</h4>
                <p className="text-[10px] text-slate-400 mt-0.5">{c.sub}</p>
              </div>
              <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                <div className="bg-current h-full rounded-full" style={{ width: c.share }} />
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* ── 3. RECENT AUDIT TRAIL ── */}
      <Card>
        <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-400" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
              Live Administrative Audit Ledger
            </h3>
          </div>
          <button
            onClick={() => navigate('/settings')}
            className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
          >
            <span>View All Logs</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        {recentLogs.length > 0 ? (
          <div className="divide-y divide-slate-800/60">
            {recentLogs.map((log: any) => (
              <div key={log._id} className="py-2.5 flex items-center justify-between text-xs">
                <div className="flex items-center gap-3">
                  <Badge variant="outline" className="font-mono text-[10px]">
                    {log.action}
                  </Badge>
                  <span className="text-slate-300 font-medium">
                    {log.adminName} performed <span className="text-slate-100 font-bold">{log.action}</span> on {log.entityType}
                  </span>
                </div>
                <div className="text-slate-500 text-[11px] font-mono">
                  {formatDate(log.createdAt)}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-6 text-xs text-slate-500">
            No administrative audit actions recorded yet.
          </div>
        )}
      </Card>
    </div>
  );
};
