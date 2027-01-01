import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  CalendarClock,
  Clock,
  Play,
  RotateCcw,
  FileCheck2,
  FileText,
  Sparkles,
} from 'lucide-react';
import { api } from '../../lib/api';
import { Button, Card, Badge } from '../../components/ui';

const scheduleApi = {
  getQueue: () => api.get('/admin/schedule-queue').then((r) => r.data),
  assign: (data: { itemType: 'test' | 'note'; itemIds: string[]; startDate: string; timeIst: string; intervalDays: number }) =>
    api.post('/admin/schedule-queue/assign', data).then((r) => r.data),
  publishNow: (type: 'test' | 'note', id: string) =>
    api.post(`/admin/schedule-queue/${type}/${id}/publish-now`).then((r) => r.data),
  unschedule: (type: 'test' | 'note', id: string) =>
    api.post(`/admin/schedule-queue/${type}/${id}/unschedule`).then((r) => r.data),
};

const formatIst = (iso?: string) => {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }) + ' IST';
};

export const ScheduleQueueScreen: React.FC = () => {
  const queryClient = useQueryClient();
  const [itemType, setItemType] = useState<'test' | 'note'>('test');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const [startDate, setStartDate] = useState(tomorrow);
  const [timeIst, setTimeIst] = useState('06:00');
  const [intervalDays, setIntervalDays] = useState(1);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const notify = (type: 'success' | 'error', text: string) => {
    setBanner({ type, text });
    setTimeout(() => setBanner(null), 5000);
  };

  const { data, isLoading } = useQuery({
    queryKey: ['admin-schedule-queue'],
    queryFn: () => scheduleApi.getQueue(),
    refetchInterval: 30000,
  });

  const assignMutation = useMutation({
    mutationFn: () => scheduleApi.assign({ itemType, itemIds: selectedIds, startDate, timeIst, intervalDays }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['admin-schedule-queue'] });
      setSelectedIds([]);
      notify('success', res?.message || 'Queue scheduled successfully!');
    },
    onError: (err: any) => notify('error', err?.response?.data?.error || 'Scheduling failed'),
  });

  const publishNowMutation = useMutation({
    mutationFn: ({ type, id }: { type: 'test' | 'note'; id: string }) => scheduleApi.publishNow(type, id),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['admin-schedule-queue'] });
      notify('success', res?.message || 'Published live!');
    },
    onError: (err: any) => notify('error', err?.response?.data?.error || 'Publish failed'),
  });

  const unscheduleMutation = useMutation({
    mutationFn: ({ type, id }: { type: 'test' | 'note'; id: string }) => scheduleApi.unschedule(type, id),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['admin-schedule-queue'] });
      notify('success', res?.message || 'Moved back to draft.');
    },
  });

  const drafts: any[] = itemType === 'test' ? data?.draftTests || [] : data?.draftNotes || [];
  const scheduled: any[] = itemType === 'test' ? data?.scheduledTests || [] : data?.scheduledNotes || [];

  const toggleId = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <CalendarClock className="w-5 h-5 text-brand-600 dark:text-brand-400" />
            Scheduled Publishing Queue (Auto-Publish Routine)
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Upload 10 papers today and schedule them Day 1, Day 2, Day 3... automatically at your chosen IST time (worker runs every 60s).
          </p>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-slate-200/70 dark:bg-slate-900 border border-slate-300 dark:border-slate-800">
          <button
            type="button"
            onClick={() => { setItemType('test'); setSelectedIds([]); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
              itemType === 'test' ? 'bg-white dark:bg-slate-800 text-brand-700 dark:text-white shadow-xs' : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <FileCheck2 className="w-3.5 h-3.5" /> Tests & Daily Quizzes
          </button>
          <button
            type="button"
            onClick={() => { setItemType('note'); setSelectedIds([]); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
              itemType === 'note' ? 'bg-white dark:bg-slate-800 text-brand-700 dark:text-white shadow-xs' : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <FileText className="w-3.5 h-3.5" /> Notes & PYQ PDFs
          </button>
        </div>
      </div>

      {banner && (
        <div
          className={`px-4 py-3 rounded-xl text-xs font-bold border ${
            banner.type === 'success'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-700 dark:text-emerald-200'
              : 'bg-rose-50 border-rose-300 text-rose-800 dark:bg-rose-950/40 dark:border-rose-700 dark:text-rose-200'
          }`}
        >
          {banner.text}
        </div>
      )}

      {/* Bulk Day-Wise Scheduler */}
      <Card className="p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-500" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Day-Wise Auto-Schedule Builder</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Start Date (First Release)</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Publish Time (IST)</label>
            <input
              type="time"
              value={timeIst}
              onChange={(e) => setTimeIst(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">Gap Between Items</label>
            <select
              value={intervalDays}
              onChange={(e) => setIntervalDays(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            >
              <option value={1}>Every Day (Daily)</option>
              <option value={2}>Every 2 Days</option>
              <option value={3}>Every 3 Days</option>
              <option value={7}>Weekly (Every 7 Days)</option>
            </select>
          </div>
          <Button
            disabled={selectedIds.length === 0 || assignMutation.isPending}
            isLoading={assignMutation.isPending}
            onClick={() => assignMutation.mutate()}
            leftIcon={<Clock className="w-4 h-4" />}
          >
            Schedule {selectedIds.length} Selected
          </Button>
        </div>

        <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Select Draft {itemType === 'test' ? 'Tests / Quizzes' : 'Notes / PDFs'} ({drafts.length})
            </p>
            {drafts.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedIds(selectedIds.length === drafts.length ? [] : drafts.map((d) => d._id))}
                className="text-[11px] font-bold text-brand-700 dark:text-brand-400 hover:underline cursor-pointer"
              >
                {selectedIds.length === drafts.length ? 'Clear Selection' : 'Select All'}
              </button>
            )}
          </div>
          {isLoading ? (
            <p className="text-xs text-slate-500 py-4">Loading drafts...</p>
          ) : drafts.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">
              No Draft {itemType === 'test' ? 'tests' : 'notes'} found. Save new papers as Draft to queue them here!
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-64 overflow-y-auto">
              {drafts.map((d, idx) => {
                const checked = selectedIds.includes(d._id);
                const orderIdx = selectedIds.indexOf(d._id);
                return (
                  <label
                    key={d._id}
                    className={`flex items-center justify-between gap-2 p-3 rounded-xl border text-xs cursor-pointer transition-colors ${
                      checked
                        ? 'bg-brand-50 dark:bg-brand-950/30 border-brand-500'
                        : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <input type="checkbox" checked={checked} onChange={() => toggleId(d._id)} />
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 dark:text-white truncate">{d.title}</p>
                        <p className="text-[10px] text-slate-500">
                          {d.examId?.name || d.examName || 'General'} · {d.type || d.materialType || 'item'}
                        </p>
                      </div>
                    </div>
                    {orderIdx >= 0 && (
                      <Badge variant="primary" size="sm">Day {orderIdx * intervalDays + 1}</Badge>
                    )}
                    {idx === -1 && null}
                  </label>
                );
              })}
            </div>
          )}
        </div>
      </Card>

      {/* Active Queue Timeline */}
      <Card className="p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Clock className="w-4 h-4 text-emerald-600" />
            Active Scheduled Queue ({scheduled.length})
          </h3>
          <span className="text-[11px] text-slate-500">Auto-refreshes every 30s</span>
        </div>

        {scheduled.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500">
            Queue is empty right now. Pick drafts above and click Schedule!
          </div>
        ) : (
          <div className="space-y-2">
            {scheduled.map((it) => (
              <div
                key={it._id}
                className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-xs text-slate-900 dark:text-white">{it.title}</span>
                    <Badge variant="warning" size="sm">Scheduled</Badge>
                  </div>
                  <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
                    <Clock className="w-3 h-3 text-brand-600" />
                    <span>Publishes: <strong className="text-slate-700 dark:text-slate-300">{formatIst(it.scheduledAt)}</strong></span>
                    <span>· {it.examId?.name || it.examName || 'General'}</span>
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => unscheduleMutation.mutate({ type: itemType, id: it._id })}
                    leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
                  >
                    Draft
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => publishNowMutation.mutate({ type: itemType, id: it._id })}
                    leftIcon={<Play className="w-3.5 h-3.5" />}
                  >
                    Publish Now
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};
