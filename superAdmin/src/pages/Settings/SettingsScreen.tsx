import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Settings,
  ShieldCheck,
  Download,
  Database,
  Server,
  Lock,
  CheckCircle2,
  RefreshCw,
  KeyRound,
  Copy,
  Check,
  AlertCircle,
  ExternalLink
} from 'lucide-react';
import { auditLogsApi, authApi } from '../../lib/api';
import { Button, Card, Badge, Input } from '../../components/ui';
import { formatDate } from '../../lib/utils';

export const SettingsScreen: React.FC = () => {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [actionFilter, setActionFilter] = useState('');

  // 2FA Security State
  const [totpSetup, setTotpSetup] = useState<{ secret: string; otpauthUri: string } | null>(null);
  const [totpCode, setTotpCode] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [backupCodes, setBackupCodes] = useState<string[] | null>(null);
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [twoFaMsg, setTwoFaMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [twoFaBusy, setTwoFaBusy] = useState(false);

  const { data: twoFaStatus, refetch: refetch2FA } = useQuery({
    queryKey: ['admin-2fa-status'],
    queryFn: () => authApi.get2FAStatus(),
  });

  const handleInitTotp = async () => {
    setTwoFaMsg(null);
    setTwoFaBusy(true);
    try {
      const res = await authApi.initTotp();
      setTotpSetup({ secret: res.secret, otpauthUri: res.otpauthUri });
      setBackupCodes(null);
    } catch (err: any) {
      setTwoFaMsg({ type: 'error', text: err?.response?.data?.error || 'Could not start Authenticator setup.' });
    } finally {
      setTwoFaBusy(false);
    }
  };

  const handleEnableTotp = async () => {
    setTwoFaMsg(null);
    setTwoFaBusy(true);
    try {
      const res = await authApi.enableTotp(totpCode.trim());
      setBackupCodes(res.backupCodes || []);
      setTotpSetup(null);
      setTotpCode('');
      setTwoFaMsg({ type: 'success', text: res.message || 'Authenticator App 2FA enabled!' });
      refetch2FA();
      queryClient.invalidateQueries({ queryKey: ['admin-2fa-status'] });
    } catch (err: any) {
      setTwoFaMsg({ type: 'error', text: err?.response?.data?.error || 'Verification failed.' });
    } finally {
      setTwoFaBusy(false);
    }
  };

  const handleEnableEmail2FA = async () => {
    setTwoFaMsg(null);
    setTwoFaBusy(true);
    try {
      const res = await authApi.enableEmail2FA(confirmPassword);
      setBackupCodes(res.backupCodes || []);
      setConfirmPassword('');
      setTwoFaMsg({ type: 'success', text: res.message || 'Email OTP 2FA enabled!' });
      refetch2FA();
    } catch (err: any) {
      setTwoFaMsg({ type: 'error', text: err?.response?.data?.error || 'Could not enable Email 2FA.' });
    } finally {
      setTwoFaBusy(false);
    }
  };

  const handleDisable2FA = async () => {
    setTwoFaMsg(null);
    setTwoFaBusy(true);
    try {
      const res = await authApi.disable2FA(confirmPassword);
      setConfirmPassword('');
      setBackupCodes(null);
      setTwoFaMsg({ type: 'success', text: res.message || '2FA disabled.' });
      refetch2FA();
    } catch (err: any) {
      setTwoFaMsg({ type: 'error', text: err?.response?.data?.error || 'Could not disable 2FA.' });
    } finally {
      setTwoFaBusy(false);
    }
  };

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
            <Settings className="w-5 h-5 text-brand-400" />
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
            <Lock className="w-4 h-4 text-brand-400" />
            <span>Authentication & RBAC</span>
          </div>
          <div className="text-xs text-slate-400">
            Mechanism: <span className="text-white font-mono font-bold">JWT Bearer + Role Guard</span>
          </div>
          <div className="text-[11px] text-brand-400 flex items-center gap-1 font-mono">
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

      {/* Two-Factor Authentication (2FA) Security Panel */}
      <Card className="p-5 space-y-4 border-slate-800 bg-slate-900/70">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-brand-400" />
              Two-Factor Authentication (2FA)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Protect your Super Admin login with an Authenticator App (Google Authenticator / Authy) or Email OTP.
            </p>
          </div>
          <Badge variant={twoFaStatus?.enabled ? 'success' : 'secondary'}>
            {twoFaStatus?.enabled
              ? `ENABLED (${twoFaStatus.method?.toUpperCase()} · ${twoFaStatus.remainingBackupCodes} backup codes)`
              : 'NOT ENABLED'}
          </Badge>
        </div>

        {twoFaMsg && (
          <div className={`p-3 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
            twoFaMsg.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
          }`}>
            {twoFaMsg.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            <span>{twoFaMsg.text}</span>
          </div>
        )}

        {backupCodes && backupCodes.length > 0 && (
          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-2">
            <p className="text-xs font-bold text-amber-300">
              Save these one-time recovery codes safely right now (shown once):
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-xs text-white">
              {backupCodes.map((c) => (
                <div key={c} className="px-2.5 py-1.5 rounded bg-slate-950 border border-slate-700 text-center">{c}</div>
              ))}
            </div>
          </div>
        )}

        {!twoFaStatus?.enabled ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
            {/* Option A: Authenticator App (TOTP — zero external secret leak) */}
            <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-3">
              <h3 className="text-xs font-bold text-white">Option 1: Authenticator App (Recommended)</h3>
              {!totpSetup ? (
                <>
                  <p className="text-[11px] text-slate-400">
                    Works completely offline using Google Authenticator, Microsoft Authenticator, or Authy. No SMTP required.
                  </p>
                  <Button size="sm" isLoading={twoFaBusy} onClick={handleInitTotp}>
                    Setup Authenticator App
                  </Button>
                </>
              ) : (
                <div className="space-y-2.5">
                  <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px] space-y-1">
                    <span className="text-slate-400 block">Manual Setup Key (Secret):</span>
                    <div className="flex items-center justify-between gap-2">
                      <code className="font-mono text-brand-300 break-all">{totpSetup.secret}</code>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(totpSetup.secret);
                          setCopiedSecret(true);
                          setTimeout(() => setCopiedSecret(false), 2000);
                        }}
                        className="px-2 py-1 rounded bg-slate-800 text-slate-200 inline-flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        {copiedSecret ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedSecret ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                  </div>
                  <a
                    href={totpSetup.otpauthUri}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-400 hover:underline"
                  >
                    <ExternalLink className="w-3 h-3" /> Open directly in Authenticator App
                  </a>
                  <div className="flex gap-2">
                    <Input
                      placeholder="Enter 6-digit code"
                      value={totpCode}
                      onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      className="font-mono"
                    />
                    <Button size="sm" isLoading={twoFaBusy} onClick={handleEnableTotp} disabled={totpCode.length !== 6}>
                      Enable
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {/* Option B: Email OTP 2FA */}
            <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-3">
              <h3 className="text-xs font-bold text-white">Option 2: Email OTP 2FA</h3>
              <p className="text-[11px] text-slate-400">
                Requires SMTP configured &amp; tested inside Integrations first. Sends a 6-digit code on every admin login.
              </p>
              <div className="flex gap-2">
                <Input
                  type="password"
                  placeholder="Confirm current password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
                <Button size="sm" variant="outline" isLoading={twoFaBusy} onClick={handleEnableEmail2FA} disabled={!confirmPassword}>
                  Enable
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row items-end gap-3 pt-2 border-t border-slate-800">
            <div className="flex-1 w-full">
              <Input
                label="Confirm Password to Disable 2FA"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Enter current password"
              />
            </div>
            <Button variant="danger" size="sm" isLoading={twoFaBusy} onClick={handleDisable2FA} disabled={!confirmPassword}>
              Disable 2FA
            </Button>
          </div>
        )}
      </Card>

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
              className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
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
