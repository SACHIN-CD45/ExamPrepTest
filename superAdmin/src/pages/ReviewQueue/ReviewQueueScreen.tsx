import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ShieldCheck, CheckCircle2, XCircle, Radio, Clock, AlertCircle, RefreshCw } from 'lucide-react';
import { reviewQueueApi } from '../../lib/api';
import { Button, Card, Badge, Modal, Textarea, EmptyState } from '../../components/ui';

export const ReviewQueueScreen: React.FC = () => {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<'pending' | 'changes_requested' | 'all'>('pending');
  const [rejectItem, setRejectItem] = useState<any | null>(null);
  const [rejectNotes, setRejectNotes] = useState('');
  const [toast, setToast] = useState('');

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['admin-review-queue', filter],
    queryFn: () => reviewQueueApi.getAll(filter),
  });

  const items: any[] = data?.items || [];

  const approveMutation = useMutation({
    mutationFn: ({ id, targetStatus }: { id: string; targetStatus: 'published' | 'live' }) =>
      reviewQueueApi.approve(id, targetStatus),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-review-queue'] });
      queryClient.invalidateQueries({ queryKey: ['admin-tests'] });
      setToast('Paper approved and published live!');
      setTimeout(() => setToast(''), 3500);
    }
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, notes }: { id: string; notes: string }) =>
      reviewQueueApi.reject(id, notes),
    onSuccess: () => {
      setRejectItem(null);
      setRejectNotes('');
      queryClient.invalidateQueries({ queryKey: ['admin-review-queue'] });
      setToast('Sent back to uploader with review notes.');
      setTimeout(() => setToast(''), 3500);
    }
  });

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-black text-slate-900 dark:text-white flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-brand-700 dark:text-brand-400" />
            Paper Review &amp; Approval Queue
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Staff uploaders submit papers for quality checks here. Reviewers verify answers and approve to Publish or Go Live.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {(['pending', 'changes_requested', 'all'] as const).map(f => (
            <Button
              key={f}
              size="sm"
              variant={filter === f ? 'primary' : 'outline'}
              onClick={() => setFilter(f)}
            >
              {f === 'pending' ? 'Pending Check' : f === 'changes_requested' ? 'Changes Requested' : 'All'}
            </Button>
          ))}
          <Button size="sm" variant="outline" onClick={() => refetch()} leftIcon={<RefreshCw className="w-3.5 h-3.5" />}>
            Refresh
          </Button>
        </div>
      </div>

      {toast && (
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 text-emerald-800 dark:text-emerald-200 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {toast}
        </div>
      )}

      {isLoading ? (
        <div className="p-12 text-center text-xs text-slate-500">Loading review queue...</div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Clock className="w-8 h-8 text-brand-600" />}
          title="No papers awaiting review"
          description="When staff upload a paper using 'Send to Review', it appears here for checking and approval."
        />
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <Card key={item._id} className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant={item.reviewStatus === 'changes_requested' ? 'danger' : 'warning'}>
                    {item.reviewStatus === 'changes_requested' ? 'CHANGES REQUESTED' : 'PENDING CHECK'}
                  </Badge>
                  {item.paperCode && <Badge variant="secondary">{item.paperCode}</Badge>}
                  <span className="text-xs text-slate-500">{item.examId?.name || 'General'}</span>
                </div>
                <h3 className="text-base font-black text-slate-900 dark:text-white">{item.title}</h3>
                <div className="text-xs text-slate-500">
                  {item.totalQuestions} Qs • {item.totalMarks} Marks • {item.duration} Min • +{item.positiveMarks}/-{item.negativeMarks}
                  {item.submittedBy?.name ? ` • Uploaded by: ${item.submittedBy.name}` : ''}
                </div>
                {item.reviewerNotes && (
                  <div className="mt-2 p-2 rounded-lg bg-amber-50 dark:bg-amber-950/20 text-xs text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    Reviewer note: {item.reviewerNotes}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 flex-wrap shrink-0">
                <Button
                  size="sm"
                  onClick={() => approveMutation.mutate({ id: item._id, targetStatus: 'published' })}
                  isLoading={approveMutation.isPending}
                  leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                >
                  Approve &amp; Publish
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => approveMutation.mutate({ id: item._id, targetStatus: 'live' })}
                  leftIcon={<Radio className="w-3.5 h-3.5" />}
                >
                  Launch Live
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => setRejectItem(item)}
                  leftIcon={<XCircle className="w-3.5 h-3.5" />}
                >
                  Request Changes
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {rejectItem && (
        <Modal
          isOpen={true}
          onClose={() => setRejectItem(null)}
          title="Request Changes"
          subtitle={`Sending "${rejectItem.title}" back to draft for corrections.`}
        >
          <div className="space-y-4">
            <Textarea
              label="Correction Notes for Uploader *"
              value={rejectNotes}
              onChange={(e) => setRejectNotes(e.target.value)}
              placeholder="e.g. Q12 and Q27 have incorrect answer keys; please verify Hindi translations."
              rows={4}
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setRejectItem(null)}>Cancel</Button>
              <Button
                variant="danger"
                isLoading={rejectMutation.isPending}
                onClick={() => rejectMutation.mutate({ id: rejectItem._id, notes: rejectNotes || 'Please verify answer keys and resubmit.' })}
              >
                Send Back for Fixes
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
