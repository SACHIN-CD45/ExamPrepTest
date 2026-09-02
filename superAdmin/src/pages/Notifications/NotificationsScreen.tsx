import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Bell, Send, CheckCircle2, Smartphone, Sparkles } from 'lucide-react';
import { notificationsApi, examsApi } from '../../lib/api';
import { Button, Input, Select, Textarea, Card, BentoCard, Badge, EmptyState } from '../../components/ui';
import { formatDate } from '../../lib/utils';

export const NotificationsScreen: React.FC = () => {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [targetAudience, setTargetAudience] = useState('All Candidates');
  const [selectedExamId, setSelectedExamId] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-notifications'],
    queryFn: () => notificationsApi.getAll(),
  });

  const { data: examsData } = useQuery({
    queryKey: ['admin-exams'],
    queryFn: () => examsApi.getAll(),
  });

  const notifications = data?.notifications || [];
  const exams = examsData?.exams || [];

  const sendMutation = useMutation({
    mutationFn: (notifData: any) => notificationsApi.send(notifData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-notifications'] });
      setTitle('');
      setMessage('');
      alert('Broadcast notification successfully dispatched to candidate devices!');
    },
    onError: (err: any) => alert(err?.response?.data?.error || 'Failed to dispatch notification'),
  });

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;

    sendMutation.mutate({
      title,
      message,
      targetAudience,
      examId: selectedExamId || undefined
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
        <div>
          <h1 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <Bell className="w-5 h-5 text-indigo-400" />
            Broadcast & Push Notification Dispatcher
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Send real-time alerts, new exam announcements, and scheduled test alerts to mobile and web candidates.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Composer Form */}
        <div className="lg:col-span-7 space-y-4">
          <Card className="p-6 space-y-4 border-slate-800">
            <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              <Send className="w-4 h-4 text-indigo-400" />
              Compose Push Notification
            </h3>

            <form onSubmit={handleSend} className="space-y-4">
              <Input
                label="Notification Headline / Title *"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. 🔴 Mega Live Mock Arena Starts in 15 Minutes!"
                required
              />

              <div className="grid grid-cols-2 gap-4">
                <Select
                  label="Target Aspirant Goal / Cohort *"
                  value={targetAudience}
                  onChange={(e) => setTargetAudience(e.target.value)}
                >
                  <option value="All Candidates">🌐 All Registered Candidates (Global Broadcast)</option>
                  <option value="Bihar Police Aspirants">👮 Bihar Police (Constable & BPSSC SI)</option>
                  <option value="UP Police Aspirants">👮 UP Police (Constable & UPSI)</option>
                  <option value="SSC Aspirants">🏛️ Staff Selection SSC (CGL, CHSL, GD, MTS)</option>
                  <option value="Railway Aspirants">🚆 Railways RRB (NTPC, Group D, ALP)</option>
                  <option value="Banking Aspirants">🏦 Banking & Insurance (SBI & IBPS)</option>
                  <option value="State PSC Aspirants">📜 State PSC (BPSC, UPPSC, MPPSC)</option>
                  <option value="College & Boards">🎓 College Degrees & School Boards</option>
                </Select>

                <Select
                  label="Linked Exam (Optional)"
                  value={selectedExamId}
                  onChange={(e) => setSelectedExamId(e.target.value)}
                >
                  <option value="">None (Global Alert)</option>
                  {exams.map((e: any) => (
                    <option key={e._id} value={e._id}>{e.name}</option>
                  ))}
                </Select>
              </div>

              <Textarea
                label="Message Body *"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Detailed notification announcement text..."
                className="min-h-[100px]"
                required
              />

              <Button
                type="submit"
                isLoading={sendMutation.isPending}
                leftIcon={<Send className="w-4 h-4" />}
                className="w-full"
              >
                Dispatch Realtime Broadcast
              </Button>
            </form>
          </Card>
        </div>

        {/* Live Mobile Lockscreen Mockup */}
        <div className="lg:col-span-5 flex flex-col items-center justify-start">
          <div className="w-72 bg-slate-950 rounded-[38px] p-3 border-4 border-slate-800 shadow-2xl space-y-4">
            {/* Mobile notch / speaker */}
            <div className="w-20 h-4 bg-slate-800 rounded-full mx-auto" />

            {/* Lockscreen Time */}
            <div className="text-center space-y-0.5 pt-4">
              <div className="text-4xl font-extrabold text-slate-100 font-sans tracking-tight">
                09:41
              </div>
              <div className="text-[11px] text-slate-400 font-medium">
                Thursday, August 27
              </div>
            </div>

            {/* Simulated Push Notification Banner */}
            <div className="p-3 bg-slate-900/90 backdrop-blur-xl border border-slate-800/80 rounded-2xl shadow-xl space-y-1.5 transition-all">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-[10px] font-bold text-indigo-400">
                  <div className="w-3.5 h-3.5 rounded bg-indigo-600 flex items-center justify-center text-[8px] text-white">
                    PM
                  </div>
                  <span>PREPMASTER PRO</span>
                </div>
                <span className="text-[9px] text-slate-500 font-mono">now</span>
              </div>

              <div className="text-xs font-bold text-white truncate">
                {title || 'Sample Notification Title'}
              </div>
              <p className="text-[11px] text-slate-300 leading-snug line-clamp-3">
                {message || 'Type your message on the left to preview how students will see it on their mobile devices.'}
              </p>
            </div>

            <div className="w-24 h-1 bg-slate-700 rounded-full mx-auto pt-16" />
          </div>
          <p className="text-[11px] text-slate-500 mt-2 font-mono">Mobile Lockscreen Simulation</p>
        </div>
      </div>

      {/* Dispatched History */}
      <Card className="space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
          Dispatched Notification History
        </h3>

        {notifications.length > 0 ? (
          <div className="divide-y divide-slate-800/60">
            {notifications.map((n: any) => (
              <div key={n._id} className="py-3 flex items-start justify-between text-xs gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-100">{n.title}</span>
                    <Badge variant="primary" size="sm">{n.targetAudience}</Badge>
                  </div>
                  <p className="text-slate-400 text-[11px]">{n.message}</p>
                </div>
                <div className="text-slate-500 font-mono text-[10px] shrink-0">
                  {formatDate(n.createdAt)}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-6 text-xs text-slate-500">
            No broadcast notifications dispatched yet.
          </div>
        )}
      </Card>
    </div>
  );
};
