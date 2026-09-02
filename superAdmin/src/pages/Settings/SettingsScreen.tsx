import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Settings,
  ShieldCheck,
  Download,
  Database,
  Server,
  Lock,
  Search,
  Filter,
  CheckCircle2,
  RefreshCw
} from 'lucide-react';
import { auditLogsApi } from '../../lib/api';
import { Button, Card, BentoCard, Badge, Input } from '../../components/ui';
import { formatDate } from '../../lib/utils';

export const SettingsScreen: React.FC = () => {
  const [page, setPage] = useState(1);
  const [actionFilter, setActionFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['admin-audit-logs', page, actionFilter],
    queryFn: () => auditLogsApi.getPaginated({
      page,
      limit: 30,
      action: actionFilter || undefined
    }),
  });

  const logs = data?.logs || [];
  const pagination = data?.pagination || { page: 1, total: 0, totalPages: 1 };

  const handleExportJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(logs, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `audit_log_export_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
        <div>
          <h1 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <Settings className="w-5 h-5 text-indigo-400" />
            Platform Governance & Security Audit Trail
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Immutable administrative action logs, server configuration, and compliance ledgers.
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
            Refresh Logs
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={handleExportJSON}
            leftIcon={<Download className="w-3.5 h-3.5" />}
          >
            Export JSON Audit
          </Button>
        </div>
      </div>

      {/* System Infrastructure Bento Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-4 space-y-2 border-slate-800 bg-slate-900/60">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
            <Database className="w-4 h-4 text-emerald-400" />
            <span>MongoDB Data Tier</span>
          </div>
          <div className="text-xs text-slate-400">
            Engine: <span className="text-white font-mono font-bold">MongoDB 7.x Mongoose</span>
          </div>
          <div className="text-[11px] text-emerald-400 flex items-center gap-1 font-mono">
            <CheckCircle2 className="w-3.5 h-3.5" /> Indexes & Collections Active
          </div>
        </Card>

        <Card className="p-4 space-y-2 border-slate-800 bg-slate-900/60">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
            <Lock className="w-4 h-4 text-indigo-400" />
            <span>Authentication & RBAC</span>
          </div>
          <div className="text-xs text-slate-400">
            Mechanism: <span className="text-white font-mono font-bold">JWT Bearer + Role Guard</span>
          </div>
          <div className="text-[11px] text-indigo-400 flex items-center gap-1 font-mono">
            <ShieldCheck className="w-3.5 h-3.5" /> Super Admin Tier Authorized
          </div>
        </Card>

        <Card className="p-4 space-y-2 border-slate-800 bg-slate-900/60">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
            <Server className="w-4 h-4 text-amber-400" />
            <span>Server Authoritative Timer</span>
          </div>
          <div className="text-xs text-slate-400">
            Sync: <span className="text-white font-mono font-bold">Server UTC + Socket.IO</span>
          </div>
          <div className="text-[11px] text-amber-400 flex items-center gap-1 font-mono">
            <CheckCircle2 className="w-3.5 h-3.5" /> Anti-Tamper Timer Enabled
          </div>
        </Card>
      </div>

      {/* Audit Log Table */}
      <Card className="p-0 overflow-hidden border-slate-800 space-y-4">
        <div className="p-4 border-b border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-200">
            Security Audit Trail ({pagination.total} Records)
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <input
              type="text"
              placeholder="Filter by Action (e.g. CREATE_EXAM)..."
              value={actionFilter}
              onChange={(e) => { setActionFilter(e.target.value); setPage(1); }}
              className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="p-12 text-center text-xs text-slate-500">Loading audit logs from MongoDB...</div>
        ) : logs.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-500">
            No audit logs found for the current query.
          </div>
        ) : (
          <div className="overflow-x-auto max-h-[460px] custom-scrollbar">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-slate-950 text-slate-400 font-bold uppercase tracking-wider border-b border-slate-800 sticky top-0 font-sans">
                <tr>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Entity</th>
                  <th className="py-3 px-4">Administrator</th>
                  <th className="py-3 px-4">IP Address</th>
                  <th className="py-3 px-4">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {logs.map((log: any) => (
                  <tr key={log._id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-4">
                      <Badge variant="primary" className="font-mono text-[10px]">
                        {log.action}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-slate-300 font-sans font-bold">
                      {log.entityType}
                    </td>
                    <td className="py-3 px-4 text-slate-200 font-sans">
                      {log.adminName} <span className="text-[10px] text-slate-500">({log.adminRole})</span>
                    </td>
                    <td className="py-3 px-4 text-slate-400">
                      {log.ipAddress}
                    </td>
                    <td className="py-3 px-4 text-slate-400 text-[11px]">
                      {formatDate(log.createdAt)}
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
