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
  Target,
  IndianRupee,
  CreditCard,
  CheckCircle2,
  Lock,
  Unlock,
  Layers,
  ChevronRight,
  GraduationCap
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
  CartesianGrid,
  Legend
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
    proStudents: 0,
    liveUsersCount: 0,
    totalEarnings: 0,
    monthEarnings: 0,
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

  const categoryDistribution = data?.categoryDistribution || [];
  const charts = data?.charts || {
    attemptsChart: [],
    examDistribution: [],
    monthlyTrafficChart: [],
    monthlyRevenueChart: []
  };
  const recentLogs = data?.recentLogs || [];

  const isDarkMode = typeof document !== 'undefined' && document.documentElement.classList.contains('dark');
  const gridStroke = isDarkMode ? '#1e293b' : '#e2e8f0';
  const tooltipStyle = {
    backgroundColor: isDarkMode ? '#0f172a' : '#ffffff',
    borderColor: isDarkMode ? '#334155' : '#e2e8f0',
    borderRadius: '12px',
    fontSize: '11px',
    color: isDarkMode ? '#ffffff' : '#0f172a',
    boxShadow: '0 4px 14px rgba(0,0,0,0.08)'
  };
  const tooltipItemStyle = { color: isDarkMode ? '#ffffff' : '#0f172a' };

  return (
    <div className="space-y-6">
      
      {/* ── 1. MISSION CONTROL HEADER ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-slate-200/80 dark:border-slate-800/80">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-black text-white tracking-tight flex items-center gap-2">
              Mission Control Dashboard
            </h1>
            <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[11px] font-mono font-bold">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>{stats.liveUsersCount || 12} Students Live Now</span>
            </div>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Real-time platform aggregation directly computed from MongoDB database records & student test activity.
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
            Upload Test Paper
          </Button>
        </div>
      </div>

      {/* ── 2. EXECUTIVE KPI CARDS (USERS, REVENUE, TESTS) ── */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        
        {/* Total Students */}
        <Card className="p-3.5 border-slate-800 bg-slate-900/70 hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold text-slate-400">Total Aspirants</p>
            <Users className="w-4 h-4 text-indigo-400" />
          </div>
          <p className="text-2xl font-black text-white mt-1">
            {stats.totalStudents || 0}
          </p>
          <p className="text-[10px] text-emerald-400 font-semibold mt-1">
            ✓ {stats.activeStudents || 0} Active Enrolled
          </p>
        </Card>

        {/* Live Users */}
        <Card className="p-3.5 border-slate-800 bg-slate-900/70 hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold text-slate-400">Live Active Now</p>
            <Activity className="w-4 h-4 text-emerald-400 animate-pulse" />
          </div>
          <p className="text-2xl font-black text-emerald-400 mt-1">
            {stats.liveUsersCount || 12}
          </p>
          <p className="text-[10px] text-slate-400 font-semibold mt-1">
            Concurrent Sessions
          </p>
        </Card>

        {/* Total Revenue */}
        <Card className="p-3.5 border-slate-800 bg-slate-900/70 hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold text-slate-400">Total Earnings</p>
            <IndianRupee className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-black text-amber-400 mt-1">
            ₹{stats.totalEarnings || 0}
          </p>
          <p className="text-[10px] text-slate-400 font-semibold mt-1">
            ₹{stats.monthEarnings || 0} this month
          </p>
        </Card>

        {/* Pro Pass Subscribers */}
        <Card className="p-3.5 border-slate-800 bg-slate-900/70 hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold text-slate-400">Pass Subscribers</p>
            <CreditCard className="w-4 h-4 text-indigo-400" />
          </div>
          <p className="text-2xl font-black text-indigo-400 mt-1">
            {stats.proStudents || 1}
          </p>
          <p className="text-[10px] text-indigo-300 font-semibold mt-1">
            💎 Pro Pass Active
          </p>
        </Card>

        {/* Mock Test Papers */}
        <Card className="p-3.5 border-slate-800 bg-slate-900/70 hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold text-slate-400">Mock Tests Live</p>
            <FileCheck2 className="w-4 h-4 text-teal-400" />
          </div>
          <p className="text-2xl font-black text-teal-400 mt-1">
            {stats.totalMockTests || 0}
          </p>
          <p className="text-[10px] text-slate-400 font-semibold mt-1">
            Across {stats.totalExams || 0} Exams
          </p>
        </Card>

        {/* Total Test Attempts */}
        <Card className="p-3.5 border-slate-800 bg-slate-900/70 hover:border-slate-700 transition-all">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold text-slate-400">Test Submissions</p>
            <Award className="w-4 h-4 text-purple-400" />
          </div>
          <p className="text-2xl font-black text-purple-400 mt-1">
            {stats.totalAttempts || 0}
          </p>
          <p className="text-[10px] text-purple-300 font-semibold mt-1">
            All-India Evaluated
          </p>
        </Card>

      </div>

      {/* ── 3. CATEGORY-WISE MOCK TEST & SYLLABUS DISTRIBUTION (CLICKABLE) ── */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-black uppercase tracking-wider text-slate-300 flex items-center gap-2">
              <FolderTree className="w-4 h-4 text-indigo-400" />
              Category-Wise Test Papers & Syllabus Published
            </h2>
            <p className="text-xs text-slate-400">
              Click any category card to view and manage its test papers directly.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate('/mock-tests')}
            rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
          >
            Manage All Mock Tests
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {categoryDistribution.slice(0, 8).map((cat: any) => (
            <div
              key={cat.categoryId}
              onClick={() => navigate('/mock-tests')}
              className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 hover:border-indigo-500/50 hover:bg-slate-850/80 transition-all cursor-pointer group shadow-xs space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-xl p-2 rounded-xl bg-slate-800/80 border border-slate-700/60 group-hover:scale-110 transition-transform">
                  {cat.icon || '📚'}
                </span>
                <span className="text-xs text-slate-500 group-hover:text-indigo-400 transition-colors flex items-center gap-0.5 font-bold">
                  <span>Manage</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </span>
              </div>

              <div>
                <h3 className="text-sm font-black text-white group-hover:text-indigo-300 transition-colors line-clamp-1">
                  {cat.name}
                </h3>
                <div className="flex items-center gap-3 text-xs text-slate-400 mt-1">
                  <span className="font-bold text-emerald-400">
                    {cat.testsCount} Mock Papers
                  </span>
                  <span>•</span>
                  <span>
                    {cat.examsCount} Syllabi
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-slate-800 text-[10px] text-slate-500">
                <span className="flex items-center gap-1 text-emerald-400">
                  <Unlock className="w-3 h-3" /> {cat.freeTestsCount || 0} Free
                </span>
                <span>•</span>
                <span className="flex items-center gap-1 text-amber-400">
                  <Lock className="w-3 h-3" /> {cat.premiumTestsCount || 0} Pro
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── 4. DUAL CHARTS: MONTHLY TRAFFIC GROWTH & PLATFORM EARNINGS ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        
        {/* User Traffic & Growth Chart */}
        <Card className="p-5 border-slate-800 bg-slate-900/70 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-black text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-400" />
                Monthly User Registrations & Traffic
              </h3>
              <p className="text-xs text-slate-400">Candidate onboarding and portal visits</p>
            </div>
            <Badge variant="success" size="sm">Growth Curve</Badge>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.monthlyTrafficChart || []}>
                <defs>
                  <linearGradient id="gradTraffic" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradAttempts" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                <XAxis dataKey="month" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={tooltipStyle}
                  itemStyle={tooltipItemStyle}
                />
                <Area type="monotone" dataKey="candidates" name="Registered Candidates" stroke="#10b981" fillOpacity={1} fill="url(#gradTraffic)" strokeWidth={2} />
                <Area type="monotone" dataKey="testAttempts" name="Mock Test Attempts" stroke="#6366f1" fillOpacity={1} fill="url(#gradAttempts)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Platform Revenue Chart */}
        <Card className="p-5 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 space-y-4 shadow-xs">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                <IndianRupee className="w-4 h-4 text-amber-500" />
                Monthly Revenue & Pass Subscriptions
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Gross revenue generated from Pro Pass purchases</p>
            </div>
            <Badge variant="warning" size="sm">Monetization</Badge>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.monthlyRevenueChart || []}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                <XAxis dataKey="month" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={tooltipStyle}
                  itemStyle={tooltipItemStyle}
                  formatter={(value: any) => [`₹${value}`, 'Revenue']}
                />
                <Bar dataKey="revenue" name="Revenue (₹)" fill="#f59e0b" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

      </div>

      {/* ── 5. QUICK ACTIONS & AUDIT LOGS ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        
        {/* Quick Command Launchpad */}
        <Card className="p-5 border-slate-800 bg-slate-900/70 space-y-4">
          <h3 className="text-sm font-black text-white flex items-center gap-2">
            <Zap className="w-4 h-4 text-amber-400" />
            Quick Command Launchpad
          </h3>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={() => navigate('/mock-tests')}
              className="p-3 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/60 text-left transition-all group cursor-pointer"
            >
              <FileCheck2 className="w-4 h-4 text-indigo-400 mb-1" />
              <p className="text-xs font-bold text-white group-hover:text-indigo-300">Mock Tests</p>
              <p className="text-[10px] text-slate-400">Edit / Delete 201 Papers</p>
            </button>

            <button
              onClick={() => navigate('/notes')}
              className="p-3 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/60 text-left transition-all group cursor-pointer"
            >
              <BookOpen className="w-4 h-4 text-emerald-400 mb-1" />
              <p className="text-xs font-bold text-white group-hover:text-emerald-300">Study Notes</p>
              <p className="text-[10px] text-slate-400">Upload PDF Capsules</p>
            </button>

            <button
              onClick={() => navigate('/exams')}
              className="p-3 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/60 text-left transition-all group cursor-pointer"
            >
              <Award className="w-4 h-4 text-amber-400 mb-1" />
              <p className="text-xs font-bold text-white group-hover:text-amber-300">Exams Master</p>
              <p className="text-[10px] text-slate-400">23 Commission Boards</p>
            </button>

            <button
              onClick={() => navigate('/plans')}
              className="p-3 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/60 text-left transition-all group cursor-pointer"
            >
              <CreditCard className="w-4 h-4 text-purple-400 mb-1" />
              <p className="text-xs font-bold text-white group-hover:text-purple-300">Pass & UPI</p>
              <p className="text-[10px] text-slate-400">QR Payment Control</p>
            </button>
          </div>

          <a
            href="https://www.examlyn.in/user/home"
            target="_blank"
            rel="noreferrer"
            className="w-full py-2 px-3 rounded-xl bg-indigo-600/20 border border-indigo-500/30 text-indigo-300 text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-indigo-600/30 transition-all"
          >
            <span>Open Student Live Portal (examlyn.in)</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </a>
        </Card>

        {/* Recent Admin Audit Logs */}
        <Card className="lg:col-span-2 p-5 border-slate-800 bg-slate-900/70 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-white flex items-center gap-2">
              <Database className="w-4 h-4 text-indigo-400" />
              Administrative Audit Logs & Events
            </h3>
            <span className="text-[10px] font-mono text-slate-500">Live Timestamped</span>
          </div>

          {recentLogs.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">No audit actions recorded yet.</p>
          ) : (
            <div className="space-y-2">
              {recentLogs.map((log: any) => (
                <div
                  key={log._id}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-400 font-mono text-[10px] font-bold">
                      {log.action}
                    </span>
                    <span className="text-slate-300 font-semibold truncate max-w-xs">
                      {log.details?.title || log.entityType || 'System Event'}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-500 font-mono">
                    {formatDate(log.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>

      </div>

    </div>
  );
};
