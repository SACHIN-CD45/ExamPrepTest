import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  Award,
  FileCheck2,
  BookOpen,
  FolderTree,
  RefreshCw,
  Plus,
  IndianRupee,
  CreditCard,
  CheckCircle2,
  Video,
  ClipboardList,
  Clock,
  ArrowRight,
  HelpCircle,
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
  CartesianGrid
} from 'recharts';
import { dashboardApi } from '../../lib/api';
import { Card, Button, Badge } from '../../components/ui';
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
    newUsersToday: 0,
    proStudents: 0,
    totalEarnings: 0,
    monthEarnings: 0,
    pendingPaymentsCount: 0,
    approvedPaymentsCount: 0,
    totalCategories: 0,
    totalExams: 0,
    totalSubjects: 0,
    totalQuestions: 0,
    totalMockTests: 0,
    totalLiveTests: 0,
    totalAttempts: 0,
    publishedTests: 0,
    totalCourses: 0,
    publishedCourses: 0,
    totalVideoLectures: 0,
    freeCourseJoins: 0,
    paidCourseJoins: 0,
    adminGrantJoins: 0,
    totalEnrollments: 0,
    staffCount: 0,
    openTasksCount: 0
  };

  const categoryDistribution: any[] = data?.categoryDistribution || [];
  const charts = data?.charts || { attemptsChart: [], monthlyTrafficChart: [], monthlyRevenueChart: [] };
  const recentLogs: any[] = data?.recentLogs || [];

  const isDarkMode = typeof document !== 'undefined' && document.documentElement.classList.contains('dark');
  const gridStroke = isDarkMode ? '#1e293b' : '#e2e8f0';
  const tooltipStyle = {
    backgroundColor: isDarkMode ? '#0f172a' : '#ffffff',
    borderColor: isDarkMode ? '#334155' : '#e2e8f0',
    borderRadius: '10px',
    fontSize: '12px',
    color: isDarkMode ? '#f8fafc' : '#0f172a'
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
            Master Admin Overview
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Live platform counts computed directly from MongoDB — users, passes, free vs paid course joins, videos, tests, and staff tasks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            isLoading={isRefetching || isLoading}
            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Refresh
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate('/courses')}
            leftIcon={<Video className="w-3.5 h-3.5" />}
          >
            Add Video Batch
          </Button>
          <Button
            size="sm"
            onClick={() => navigate('/mock-tests/upload-studio')}
            leftIcon={<Plus className="w-3.5 h-3.5" />}
          >
            Upload Paper
          </Button>
        </div>
      </div>

      {/* Executive KPI Row 1: Users, Revenue, Subscriptions */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Total Users</span>
            <Users className="w-4 h-4 text-brand-700 dark:text-brand-400" />
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">{stats.totalStudents || 0}</p>
          <p className="text-[11px] text-emerald-700 dark:text-emerald-400 mt-1">
            {stats.activeStudents || 0} active · +{stats.newUsersToday || 0} today
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Paid Subscribers</span>
            <CreditCard className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">{stats.proStudents || 0}</p>
          <p className="text-[11px] text-slate-500 mt-1">
            {stats.approvedPaymentsCount || 0} approved · <span className="text-amber-700 dark:text-amber-400 font-semibold">{stats.pendingPaymentsCount || 0} pending</span>
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Total Revenue</span>
            <IndianRupee className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">₹{(stats.totalEarnings || 0).toLocaleString('en-IN')}</p>
          <p className="text-[11px] text-slate-500 mt-1">₹{(stats.monthEarnings || 0).toLocaleString('en-IN')} this month</p>
        </Card>

        <Card className="p-4 cursor-pointer hover:border-brand-400 transition-colors" onClick={() => navigate('/staff')}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Staff &amp; Open Tasks</span>
            <ClipboardList className="w-4 h-4 text-brand-700 dark:text-brand-400" />
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">{stats.staffCount || 0} / {stats.openTasksCount || 0}</p>
          <p className="text-[11px] text-brand-700 dark:text-brand-400 mt-1 font-medium">Manage team &amp; assign work</p>
        </Card>
      </div>

      {/* Executive KPI Row 2: Courses, Free vs Paid Joins, Tests & Content */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        <Card className="p-3.5 cursor-pointer hover:border-brand-400" onClick={() => navigate('/courses')}>
          <div className="flex items-center justify-between"><span className="text-[11px] text-slate-500">Video Batches</span><Video className="w-3.5 h-3.5 text-brand-700 dark:text-brand-400" /></div>
          <p className="text-xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">{stats.totalCourses || 0}</p>
          <p className="text-[10px] text-slate-500">{stats.totalVideoLectures || 0} lectures</p>
        </Card>

        <Card className="p-3.5 cursor-pointer hover:border-emerald-400" onClick={() => navigate('/courses')}>
          <div className="flex items-center justify-between"><span className="text-[11px] text-slate-500">Free Course Joins</span><GraduationCap className="w-3.5 h-3.5 text-emerald-600" /></div>
          <p className="text-xl font-bold text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">{stats.freeCourseJoins || 0}</p>
          <p className="text-[10px] text-slate-500">Active enrollments</p>
        </Card>

        <Card className="p-3.5 cursor-pointer hover:border-amber-400" onClick={() => navigate('/courses')}>
          <div className="flex items-center justify-between"><span className="text-[11px] text-slate-500">Paid Course Joins</span><CreditCard className="w-3.5 h-3.5 text-amber-600" /></div>
          <p className="text-xl font-bold text-amber-700 dark:text-amber-400 mt-1 tabular-nums">{stats.paidCourseJoins || 0}</p>
          <p className="text-[10px] text-slate-500">+{stats.adminGrantJoins || 0} granted</p>
        </Card>

        <Card className="p-3.5 cursor-pointer hover:border-brand-400" onClick={() => navigate('/mock-tests')}>
          <div className="flex items-center justify-between"><span className="text-[11px] text-slate-500">Mock Tests</span><FileCheck2 className="w-3.5 h-3.5 text-brand-700 dark:text-brand-400" /></div>
          <p className="text-xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">{stats.totalMockTests || 0}</p>
          <p className="text-[10px] text-slate-500">{stats.publishedTests || 0} published</p>
        </Card>

        <Card className="p-3.5 cursor-pointer hover:border-brand-400" onClick={() => navigate('/questions')}>
          <div className="flex items-center justify-between"><span className="text-[11px] text-slate-500">Question Bank</span><HelpCircle className="w-3.5 h-3.5 text-slate-500" /></div>
          <p className="text-xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">{stats.totalQuestions || 0}</p>
          <p className="text-[10px] text-slate-500">{stats.totalExams || 0} exams</p>
        </Card>

        <Card className="p-3.5 cursor-pointer hover:border-brand-400" onClick={() => navigate('/results')}>
          <div className="flex items-center justify-between"><span className="text-[11px] text-slate-500">Test Attempts</span><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /></div>
          <p className="text-xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">{stats.totalAttempts || 0}</p>
          <p className="text-[10px] text-slate-500">{stats.totalCategories || 0} active boards</p>
        </Card>
      </div>

      {/* Category & Board Control Panel (Class 8-12, Police, SSC, Railway) */}
      <Card className="p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FolderTree className="w-4 h-4 text-brand-700 dark:text-brand-400" />
              Boards &amp; Exam Stream Activation Control
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Turn Class 8th–12th Boards, Bihar Police, UP Police, MP Police, or SSC CGL on/off from Categories &amp; Boards and post videos, notes, or tests inside each.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => navigate('/categories')} rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
            Manage Categories
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {categoryDistribution.slice(0, 12).map((cat: any) => (
            <div
              key={cat.categoryId}
              onClick={() => navigate('/categories')}
              className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-brand-400 bg-slate-50/60 dark:bg-slate-800/40 cursor-pointer transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-900 dark:text-white truncate">{cat.name}</span>
                <Badge variant={cat.isActive ? 'success' : 'default'}>{cat.isActive ? 'Active' : 'Paused'}</Badge>
              </div>
              <div className="text-[11px] text-slate-500 mt-1.5 flex items-center gap-2">
                <span>{cat.examsCount} exams</span>
                <span>·</span>
                <span>{cat.testsCount} tests ({cat.freeTestsCount} free)</span>
              </div>
            </div>
          ))}
          {categoryDistribution.length === 0 && (
            <div className="col-span-full py-6 text-center text-xs text-slate-500">
              No categories found yet. Open Categories &amp; Boards to create Class 8th–12th, Bihar Police, UP Police, MP Police, and SSC CGL.
            </div>
          )}
        </div>
      </Card>

      {/* Quick Publishing Workflow */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        {[
          { step: '1', title: 'Categories & Boards', desc: 'Enable Class 8–12, Police, SSC', path: '/categories', icon: FolderTree },
          { step: '2', title: 'Exams & Subjects', desc: 'Set pattern, syllabus & topics', path: '/exams', icon: Award },
          { step: '3', title: 'Videos, Tests & Notes', desc: 'Post batches, mocks & PDFs', path: '/courses', icon: BookOpen },
          { step: '4', title: 'Assign Staff & Track', desc: 'Delegate work & verify payments', path: '/staff', icon: ClipboardList },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.step}
              type="button"
              onClick={() => navigate(item.path)}
              className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-brand-500 text-left transition-colors cursor-pointer space-y-1.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-brand-700 dark:text-brand-400">Step {item.step}</span>
                <Icon className="w-4 h-4 text-slate-400" />
              </div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">{item.title}</div>
              <div className="text-xs text-slate-500">{item.desc}</div>
            </button>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">Revenue (Last 6 Months)</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.monthlyRevenueChart || []}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="revenue" fill="#0B5CAD" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">Daily Test Attempts (Last 7 Days)</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.attemptsChart || []}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                <XAxis dataKey="_id" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area type="monotone" dataKey="attempts" stroke="#0B5CAD" fill="#0D9488" fillOpacity={0.18} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Recent Audit Activity */}
      <Card className="p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Recent Admin Activity</h3>
          <button onClick={() => navigate('/settings')} className="text-xs font-semibold text-brand-700 dark:text-brand-400 hover:underline cursor-pointer">
            View Audit Logs
          </button>
        </div>
        {recentLogs.length === 0 ? (
          <p className="text-xs text-slate-500 py-3">No recent activity logged.</p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {recentLogs.map((log: any) => (
              <div key={log._id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <Badge variant="default">{log.action}</Badge>
                  <span className="text-slate-600 dark:text-slate-300 truncate">{log.entityType}</span>
                </div>
                <span className="text-slate-400 shrink-0 inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {formatDate(log.createdAt)}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};
