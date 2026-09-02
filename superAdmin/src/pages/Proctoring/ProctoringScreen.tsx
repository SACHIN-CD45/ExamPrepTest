import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  ShieldAlert, 
  AlertTriangle, 
  CheckCircle2, 
  Ban, 
  Eye, 
  Search, 
  RefreshCw, 
  Activity, 
  Monitor, 
  Flame, 
  Lock 
} from 'lucide-react';
import { proctoringApi } from '../../lib/api';
import { Button, Input, Select, Modal, Badge, EmptyState, Card } from '../../components/ui';

export const ProctoringScreen: React.FC = () => {
  const queryClient = useQueryClient();
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAttempt, setSelectedAttempt] = useState<any | null>(null);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['admin-proctoring-logs'],
    queryFn: () => proctoringApi.getFlaggedAttempts(),
    refetchInterval: 1000 * 15, // Live auto-poll every 15s during test halls
  });

  const logs = data?.logs || [];
  const flaggedCount = data?.flaggedCount || 0;

  const disqualifyMutation = useMutation({
    mutationFn: (payload: { attemptId: string; reason: string }) => proctoringApi.disqualify(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-proctoring-logs'] });
      setSelectedAttempt(null);
      alert('Candidate has been disqualified from Leaderboard.');
    },
    onError: (err: any) => alert(err?.response?.data?.error || 'Disqualification failed'),
  });

  const filteredLogs = logs.filter((l: any) => {
    const matchesSearch = 
      l.userName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      l.testTitle?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = filterStatus === 'all' || l.proctoringStatus === filterStatus;
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="space-y-6">
      {/* ── HEADER ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-600 border border-rose-500/20 flex items-center gap-1">
              <Activity className="h-3 w-3 animate-pulse text-rose-600" />
              Live Security Telemetry
            </span>
            <span className="text-xs text-slate-500">• Official CBT Anti-Cheat Audit</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight mt-1 flex items-center gap-2">
            <ShieldAlert className="h-6 w-6 text-rose-600 dark:text-rose-400" />
            CBT Anti-Cheat & Proctoring Incident Desk
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Real-time tracking of candidate tab-switching, fullscreen exits, copy-paste events, and suspicious activity.
          </p>
        </div>

        <Button
          variant="outline"
          leftIcon={<RefreshCw className="h-4 w-4" />}
          onClick={() => refetch()}
          className="font-bold shrink-0"
        >
          Refresh Feed
        </Button>
      </div>

      {/* ── KPI METRICS CARDS ── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="p-4 border-slate-200 dark:border-slate-800 flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-600">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-500 uppercase">Suspicious Flagged Candidates</p>
            <p className="text-2xl font-black text-rose-600 mt-0.5">{flaggedCount}</p>
          </div>
        </Card>

        <Card className="p-4 border-slate-200 dark:border-slate-800 flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-brand-50 dark:bg-brand-950/40 text-brand-600">
            <Monitor className="h-6 w-6" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-500 uppercase">Total Attempts Monitored</p>
            <p className="text-2xl font-black text-slate-900 dark:text-white mt-0.5">{logs.length}</p>
          </div>
        </Card>

        <Card className="p-4 border-slate-200 dark:border-slate-800 flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-500 uppercase">Clean Integrity Rate</p>
            <p className="text-2xl font-black text-emerald-600 mt-0.5">
              {logs.length > 0 ? Math.round(((logs.length - flaggedCount) / logs.length) * 100) : 100}%
            </p>
          </div>
        </Card>
      </div>

      {/* ── SEARCH & FILTER ── */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search candidate name or test..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setFilterStatus('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border ${
              filterStatus === 'all'
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 border-transparent'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600'
            }`}
          >
            All Logs ({logs.length})
          </button>
          <button
            onClick={() => setFilterStatus('FLAGGED')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border ${
              filterStatus === 'FLAGGED'
                ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-rose-600'
            }`}
          >
            Flagged Suspicious ({flaggedCount})
          </button>
          <button
            onClick={() => setFilterStatus('CLEAN')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border ${
              filterStatus === 'CLEAN'
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600'
            }`}
          >
            Clean
          </button>
        </div>
      </div>

      {/* ── INCIDENT LOG TABLE ── */}
      {isLoading ? (
        <div className="p-12 text-center text-xs text-slate-400">Loading security logs...</div>
      ) : filteredLogs.length === 0 ? (
        <EmptyState
          icon={<CheckCircle2 className="h-10 w-10 text-emerald-500" />}
          title="All Candidates Clean"
          description="No suspicious tab switching or proctoring violations detected in the selected filter."
        />
      ) : (
        <Card className="overflow-hidden border-slate-200 dark:border-slate-800">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-850/80 text-slate-500 uppercase text-[10px] font-black tracking-wider border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="p-3.5">Candidate</th>
                  <th className="p-3.5">Test Title</th>
                  <th className="p-3.5">Tab Switches</th>
                  <th className="p-3.5">Fullscreen Exits</th>
                  <th className="p-3.5">Score / Accuracy</th>
                  <th className="p-3.5">Security Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredLogs.map((l: any) => (
                  <tr key={l.attemptId} className="hover:bg-slate-50/50 dark:hover:bg-slate-850/50 transition-colors">
                    <td className="p-3.5 font-bold text-slate-900 dark:text-white">
                      {l.userName}
                    </td>
                    <td className="p-3.5 text-slate-600 dark:text-slate-300 font-medium">
                      {l.testTitle}
                    </td>
                    <td className="p-3.5 font-mono">
                      <span className={`px-2 py-0.5 rounded-md font-bold ${
                        l.tabSwitches > 0 ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300' : 'text-slate-500'
                      }`}>
                        {l.tabSwitches} switches
                      </span>
                    </td>
                    <td className="p-3.5 font-mono">
                      <span className={`px-2 py-0.5 rounded-md font-bold ${
                        l.fullscreenExits > 0 ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300' : 'text-slate-500'
                      }`}>
                        {l.fullscreenExits} exits
                      </span>
                    </td>
                    <td className="p-3.5 font-mono text-slate-700 dark:text-slate-300">
                      {l.score} / {l.totalMarks} ({l.accuracy}%)
                    </td>
                    <td className="p-3.5">
                      <Badge variant={l.proctoringStatus === 'FLAGGED' ? 'danger' : 'success'} size="sm">
                        {l.proctoringStatus === 'FLAGGED' ? '⚠ Suspicious' : '✓ Verified Clean'}
                      </Badge>
                    </td>
                    <td className="p-3.5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedAttempt(l)}
                        >
                          Review Telemetry
                        </Button>
                        {l.proctoringStatus === 'FLAGGED' && (
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() => {
                              if (confirm(`Disqualify candidate "${l.userName}" for test violation?`)) {
                                disqualifyMutation.mutate({
                                  attemptId: l.attemptId,
                                  reason: `Anti-cheat violation (${l.tabSwitches} tab switches)`
                                });
                              }
                            }}
                          >
                            Disqualify
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* ── TELEMETRY DETAIL MODAL ── */}
      {selectedAttempt && (
        <Modal
          isOpen={!!selectedAttempt}
          onClose={() => setSelectedAttempt(null)}
          title={`Proctoring Telemetry: ${selectedAttempt.userName}`}
          description={`Test: ${selectedAttempt.testTitle} • Tab Switches: ${selectedAttempt.tabSwitches}`}
        >
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Attempt ID:</span>
                <span className="font-mono font-bold text-slate-700 dark:text-slate-300">{selectedAttempt.attemptId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Score & Accuracy:</span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {selectedAttempt.score}/{selectedAttempt.totalMarks} ({selectedAttempt.accuracy}%)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Total Duration:</span>
                <span className="font-bold text-slate-700 dark:text-slate-300">{selectedAttempt.timeSpentSeconds} seconds</span>
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-black uppercase text-slate-500">Event Stream Timestamps:</h4>
              {selectedAttempt.events && selectedAttempt.events.length > 0 ? (
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {selectedAttempt.events.map((ev: any, idx: number) => (
                    <div key={idx} className="p-2 rounded-lg bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/40 flex items-center justify-between text-xs">
                      <span className="font-bold text-rose-700 dark:text-rose-400">
                        {ev.type || 'TAB_SWITCH'}
                      </span>
                      <span className="text-slate-400 font-mono text-[11px]">
                        {ev.timestamp ? new Date(ev.timestamp).toLocaleTimeString() : 'During test'}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400 italic">No infraction event triggers recorded. Candidate stayed in fullscreen mode throughout.</p>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-4 border-t border-slate-100 dark:border-slate-800">
              <Button variant="outline" size="sm" onClick={() => setSelectedAttempt(null)}>
                Close
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={() => {
                  if (confirm(`Disqualify candidate "${selectedAttempt.userName}"?`)) {
                    disqualifyMutation.mutate({
                      attemptId: selectedAttempt.attemptId,
                      reason: 'Disqualified by SuperAdmin Proctoring Desk'
                    });
                  }
                }}
              >
                Disqualify from Leaderboard
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
