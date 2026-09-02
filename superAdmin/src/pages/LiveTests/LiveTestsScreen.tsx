import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Radio,
  Play,
  Pause,
  Clock,
  Send,
  Square,
  Users,
  Activity,
  Award,
  AlertTriangle,
  RefreshCw,
  Plus
} from 'lucide-react';
import { liveTestsApi } from '../../lib/api';
import { Button, Input, Modal, Badge, EmptyState, Card, BentoCard } from '../../components/ui';

export const LiveTestsScreen: React.FC = () => {
  const queryClient = useQueryClient();
  const [broadcastMessage, setBroadcastMessage] = useState('');
  const [activeTestForBroadcast, setActiveTestForBroadcast] = useState<string | null>(null);

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['admin-live-tests'],
    queryFn: () => liveTestsApi.getAll(),
  });

  const liveTests = data?.liveTests || [];

  const startMutation = useMutation({
    mutationFn: (id: string) => liveTestsApi.start(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-live-tests'] }),
  });

  const pauseMutation = useMutation({
    mutationFn: (id: string) => liveTestsApi.pause(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-live-tests'] }),
  });

  const extendMutation = useMutation({
    mutationFn: ({ id, minutes }: { id: string; minutes: number }) => liveTestsApi.extend(id, minutes),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-live-tests'] }),
  });

  const broadcastMutation = useMutation({
    mutationFn: ({ id, message }: { id: string; message: string }) => liveTestsApi.broadcast(id, message),
    onSuccess: () => {
      setActiveTestForBroadcast(null);
      setBroadcastMessage('');
      alert('Broadcast message dispatched to candidate screens!');
    },
  });

  const endMutation = useMutation({
    mutationFn: (id: string) => liveTestsApi.end(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-live-tests'] }),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
        <div>
          <h1 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <Radio className="w-5 h-5 text-rose-500 animate-pulse" />
            Live Test Mission Control Room
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Real-time candidate telemetry from MongoDB TestAttempts, remote time extension, and emergency flash broadcasts.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          isLoading={isRefetching || isLoading}
          leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
        >
          Refresh Telemetry
        </Button>
      </div>

      {isLoading ? (
        <div className="p-12 text-center text-xs text-slate-500">Connecting to Live Exam Telemetry...</div>
      ) : liveTests.length === 0 ? (
        <EmptyState
          icon={<Radio className="w-8 h-8 text-rose-500" />}
          title="No live or scheduled live tests found"
          description="Create a test with type 'Live Arena' in Mock Tests to monitor real-time candidate attempts and broadcast flash announcements."
        />
      ) : (
        <div className="space-y-4">
          {liveTests.map((t: any) => (
            <BentoCard key={t._id} className="space-y-5 border-slate-800">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="danger" pulse={t.status === 'live'}>
                      {t.status.toUpperCase()}
                    </Badge>
                    <span className="text-xs font-bold text-indigo-400 font-mono">
                      {t.examId?.name || 'General Exam'}
                    </span>
                  </div>
                  <h3 className="text-lg font-extrabold text-white">{t.title}</h3>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {t.status !== 'live' ? (
                    <Button
                      size="sm"
                      onClick={() => startMutation.mutate(t._id)}
                      isLoading={startMutation.isPending}
                      leftIcon={<Play className="w-3.5 h-3.5" />}
                    >
                      Start Live
                    </Button>
                  ) : (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => pauseMutation.mutate(t._id)}
                      isLoading={pauseMutation.isPending}
                      leftIcon={<Pause className="w-3.5 h-3.5" />}
                    >
                      Pause
                    </Button>
                  )}

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => extendMutation.mutate({ id: t._id, minutes: 5 })}
                    isLoading={extendMutation.isPending}
                    leftIcon={<Clock className="w-3.5 h-3.5" />}
                  >
                    +5 Mins
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => extendMutation.mutate({ id: t._id, minutes: 10 })}
                    isLoading={extendMutation.isPending}
                    leftIcon={<Clock className="w-3.5 h-3.5" />}
                  >
                    +10 Mins
                  </Button>

                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setActiveTestForBroadcast(t._id)}
                    leftIcon={<Send className="w-3.5 h-3.5" />}
                  >
                    Broadcast Alert
                  </Button>

                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => endMutation.mutate(t._id)}
                    isLoading={endMutation.isPending}
                    leftIcon={<Square className="w-3.5 h-3.5" />}
                  >
                    End Test
                  </Button>
                </div>
              </div>

              {/* Real Telemetry Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-slate-950/80 p-4 rounded-xl border border-slate-800/80 text-xs font-mono">
                <div>
                  <div className="text-slate-500">Real Submissions:</div>
                  <div className="text-base font-bold text-indigo-400 mt-0.5">
                    {t.realAttemptsCount || 0} Submissions
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Allocated Duration:</div>
                  <div className="text-base font-bold text-white mt-0.5">
                    {t.duration} Minutes
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Average Score:</div>
                  <div className="text-base font-bold text-emerald-400 mt-0.5">
                    {t.liveAvgScore} / {t.totalMarks}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Current Top Score:</div>
                  <div className="text-base font-bold text-amber-400 mt-0.5">
                    {t.liveTopScore} Marks
                  </div>
                </div>
              </div>
            </BentoCard>
          ))}
        </div>
      )}

      {/* Broadcast Flash Modal */}
      {activeTestForBroadcast && (
        <Modal
          isOpen={true}
          onClose={() => setActiveTestForBroadcast(null)}
          title="Broadcast Flash Announcement to Test Candidates"
          subtitle="This message will immediately pop up in real-time on all active candidate screens via Socket.IO."
        >
          <div className="space-y-4">
            <Input
              label="Flash Announcement Text *"
              value={broadcastMessage}
              onChange={(e) => setBroadcastMessage(e.target.value)}
              placeholder="e.g. Attention: 10 minutes remaining! Ensure all marked answers are verified."
              required
            />

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
              <Button variant="outline" onClick={() => setActiveTestForBroadcast(null)}>
                Cancel
              </Button>
              <Button
                onClick={() => broadcastMutation.mutate({ id: activeTestForBroadcast, message: broadcastMessage })}
                isLoading={broadcastMutation.isPending}
                disabled={!broadcastMessage.trim()}
                leftIcon={<Send className="w-4 h-4" />}
              >
                Send Realtime Broadcast
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
