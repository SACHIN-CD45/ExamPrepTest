import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  IndianRupee,
  TrendingUp,
  Users,
  Video,
  CreditCard,
  CheckCircle2,
  XCircle,
  Download,
  RefreshCw,
  Search
} from 'lucide-react';
import { revenueApi, plansApi } from '../../lib/api';
import { Button, Card, Badge } from '../../components/ui';

export const RevenueAnalyticsScreen: React.FC = () => {
  const queryClient = useQueryClient();
  const [sourceFilter, setSourceFilter] = useState<'ALL' | 'TEST_PASS' | 'COURSE_PAID' | 'COURSE_FREE' | 'PENDING'>('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['admin-revenue-overview'],
    queryFn: () => revenueApi.getOverview(),
  });

  const actionMutation = useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'approve' | 'reject' }) =>
      plansApi.actionRequest(id, action, action === 'approve' ? 'Verified from Revenue Hub' : 'Rejected from Revenue Hub'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-revenue-overview'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard-stats'] });
    }
  });

  const summary = data?.summary || {
    totalRevenue: 0,
    passRevenue: 0,
    courseRevenue: 0,
    pendingPassCount: 0,
    approvedPassCount: 0,
    paidCourseEnrollments: 0,
    freeCourseJoins: 0,
    uniquePayingStudents: 0,
    totalStudents: 0
  };
  const courseSales: any[] = data?.courseSales || [];
  const planSales: any[] = data?.planSales || [];
  const ledger: any[] = data?.ledger || [];

  const filteredLedger = ledger.filter((row) => {
    if (sourceFilter === 'PENDING' && row.status !== 'pending') return false;
    if (sourceFilter === 'TEST_PASS' && row.source !== 'TEST_PASS') return false;
    if (sourceFilter === 'COURSE_PAID' && row.source !== 'COURSE_PAID') return false;
    if (sourceFilter === 'COURSE_FREE' && row.source !== 'COURSE_FREE') return false;
    if (searchTerm.trim()) {
      const s = searchTerm.toLowerCase();
      return (
        String(row.studentName || '').toLowerCase().includes(s) ||
        String(row.studentEmail || '').toLowerCase().includes(s) ||
        String(row.itemName || '').toLowerCase().includes(s) ||
        String(row.reference || '').toLowerCase().includes(s)
      );
    }
    return true;
  });

  const exportCsv = () => {
    const header = ['Date', 'Student', 'Email', 'Phone', 'Source', 'Item', 'Amount_INR', 'Coupon', 'Reference_UTR', 'Status'];
    const rows = filteredLedger.map(r => [
      new Date(r.createdAt).toISOString(),
      r.studentName,
      r.studentEmail,
      r.studentPhone,
      r.source,
      r.itemName,
      r.amount,
      r.couponCode,
      r.reference,
      r.status
    ].map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','));
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `examlyn_payments_ledger_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const fmtInr = (n: number) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <IndianRupee className="w-5 h-5 text-brand-700 dark:text-brand-400" />
            Payments, Orders &amp; Course Sales
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Real-time MongoDB revenue ledger: student-wise payments, UPI approvals, course sales, free joins, and coupon usage.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => refetch()} leftIcon={<RefreshCw className="w-3.5 h-3.5" />}>Refresh</Button>
          <Button size="sm" onClick={exportCsv} leftIcon={<Download className="w-3.5 h-3.5" />}>Export CSV</Button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-500"><span>Gross Revenue</span><TrendingUp className="w-4 h-4 text-emerald-600" /></div>
          <div className="text-2xl font-black text-emerald-700 dark:text-emerald-400 mt-1">{fmtInr(summary.totalRevenue)}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Pass: {fmtInr(summary.passRevenue)} · Courses: {fmtInr(summary.courseRevenue)}</div>
        </Card>
        <Card className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-500"><span>Paying Students</span><Users className="w-4 h-4 text-brand-700" /></div>
          <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">{summary.uniquePayingStudents}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Out of {summary.totalStudents} registered</div>
        </Card>
        <Card className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-500"><span>Course Joins</span><Video className="w-4 h-4 text-amber-600" /></div>
          <div className="text-2xl font-black text-slate-900 dark:text-white mt-1">{summary.paidCourseEnrollments + summary.freeCourseJoins}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Paid: {summary.paidCourseEnrollments} · Free: {summary.freeCourseJoins}</div>
        </Card>
        <Card className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-500"><span>Pending UPI Approvals</span><CreditCard className="w-4 h-4 text-rose-600" /></div>
          <div className="text-2xl font-black text-rose-600 mt-1">{summary.pendingPassCount}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Approved Passes: {summary.approvedPassCount}</div>
        </Card>
      </div>

      {/* Course & Plan Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
          <h2 className="text-sm font-black text-slate-900 dark:text-white">Course-wise Sales &amp; Joins</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-[10px] uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
                <tr><th className="py-2">Course</th><th className="py-2">Paid</th><th className="py-2">Free</th><th className="py-2 text-right">Revenue</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {courseSales.length === 0 ? (
                  <tr><td colSpan={4} className="py-4 text-center text-slate-500">No courses created yet.</td></tr>
                ) : courseSales.map(c => (
                  <tr key={c.courseId}>
                    <td className="py-2 font-semibold text-slate-900 dark:text-white">{c.title}</td>
                    <td className="py-2 font-mono">{c.paidCount}</td>
                    <td className="py-2 font-mono text-slate-500">{c.freeCount}</td>
                    <td className="py-2 font-black text-emerald-700 dark:text-emerald-400 text-right">{fmtInr(c.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
          <h2 className="text-sm font-black text-slate-900 dark:text-white">Test Pass Plan Sales</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-[10px] uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
                <tr><th className="py-2">Plan</th><th className="py-2">Approved</th><th className="py-2">Pending</th><th className="py-2 text-right">Revenue</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {planSales.length === 0 ? (
                  <tr><td colSpan={4} className="py-4 text-center text-slate-500">No plan sales yet.</td></tr>
                ) : planSales.map(p => (
                  <tr key={p.planId}>
                    <td className="py-2 font-semibold text-slate-900 dark:text-white">{p.name}</td>
                    <td className="py-2 font-mono">{p.approvedCount}</td>
                    <td className="py-2 font-mono text-amber-600">{p.pendingCount}</td>
                    <td className="py-2 font-black text-emerald-700 dark:text-emerald-400 text-right">{fmtInr(p.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      {/* Unified Student Payment Ledger */}
      <Card className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-sm font-black text-slate-900 dark:text-white">Student Payment &amp; Enrollment Ledger ({filteredLedger.length})</h2>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search student / UTR..."
                className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
              />
            </div>
            {(['ALL', 'PENDING', 'TEST_PASS', 'COURSE_PAID', 'COURSE_FREE'] as const).map(f => (
              <Button key={f} size="sm" variant={sourceFilter === f ? 'primary' : 'outline'} onClick={() => setSourceFilter(f)}>
                {f.replace('_', ' ')}
              </Button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div className="p-8 text-center text-xs text-slate-500">Loading payment ledger...</div>
        ) : filteredLedger.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">No transactions match this filter.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 dark:bg-slate-800 text-[10px] uppercase text-slate-500">
                <tr>
                  <th className="p-2.5">Date</th>
                  <th className="p-2.5">Student</th>
                  <th className="p-2.5">Source / Item</th>
                  <th className="p-2.5">Amount</th>
                  <th className="p-2.5">UTR / Ref</th>
                  <th className="p-2.5">Status</th>
                  <th className="p-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredLedger.map((r) => (
                  <tr key={`${r.source}_${r.id}`}>
                    <td className="p-2.5 font-mono text-[11px] whitespace-nowrap">{new Date(r.createdAt).toLocaleDateString('en-IN')}</td>
                    <td className="p-2.5">
                      <div className="font-bold text-slate-900 dark:text-white">{r.studentName}</div>
                      <div className="text-[10px] text-slate-500">{r.studentEmail}{r.studentPhone ? ` · ${r.studentPhone}` : ''}</div>
                    </td>
                    <td className="p-2.5">
                      <Badge variant={r.source === 'COURSE_FREE' ? 'secondary' : 'primary'}>{r.source.replace('_', ' ')}</Badge>
                      <div className="text-[11px] font-semibold mt-0.5">{r.itemName}</div>
                    </td>
                    <td className="p-2.5 font-black text-emerald-700 dark:text-emerald-400">
                      {fmtInr(r.amount)}
                      {r.couponCode && <div className="text-[10px] text-slate-400 font-mono">{r.couponCode}</div>}
                    </td>
                    <td className="p-2.5 font-mono text-[11px]">{r.reference || '-'}</td>
                    <td className="p-2.5">
                      <Badge variant={r.status === 'approved' ? 'success' : r.status === 'pending' ? 'warning' : 'danger'}>
                        {String(r.status).toUpperCase()}
                      </Badge>
                    </td>
                    <td className="p-2.5 text-right">
                      {['TEST_PASS', 'COURSE_PENDING'].includes(r.source) && r.status === 'pending' ? (
                        <div className="inline-flex gap-1">
                          <button onClick={() => actionMutation.mutate({ id: r.id, action: 'approve' })} className="p-1.5 rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100 cursor-pointer" title="Approve"><CheckCircle2 className="w-4 h-4" /></button>
                          <button onClick={() => actionMutation.mutate({ id: r.id, action: 'reject' })} className="p-1.5 rounded bg-rose-50 text-rose-700 hover:bg-rose-100 cursor-pointer" title="Reject"><XCircle className="w-4 h-4" /></button>
                        </div>
                      ) : <span className="text-[10px] text-slate-400">—</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
};
