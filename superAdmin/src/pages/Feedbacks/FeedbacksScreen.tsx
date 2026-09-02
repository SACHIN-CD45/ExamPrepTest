import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Star, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Trash2, 
  Search, 
  Sparkles, 
  MessageSquare, 
  Filter,
  Check,
  X,
  Award
} from 'lucide-react';
import { feedbackAdminApi } from '../../lib/api';
import { Card, Button, Input, Badge } from '../../components/ui';

export const FeedbacksScreen: React.FC = () => {
  const queryClient = useQueryClient();
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-feedbacks', selectedStatus, searchQuery],
    queryFn: () => feedbackAdminApi.getAll({ status: selectedStatus, search: searchQuery }),
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status, isFeatured }: { id: string; status?: string; isFeatured?: boolean }) =>
      feedbackAdminApi.updateStatus(id, { status, isFeatured }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-feedbacks'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => feedbackAdminApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-feedbacks'] });
    },
  });

  const feedbacks = data?.feedbacks || [];
  const counts = data?.counts || { all: 0, pending: 0, approved: 0, rejected: 0 };

  return (
    <div className="space-y-6 animate-fade-in p-6">
      
      {/* ── 1. HEADER ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/30 text-xs font-bold">
              <Star className="w-3.5 h-3.5 fill-amber-400" /> Quality Desk
            </span>
            <span className="text-xs text-slate-400 font-mono">100% Genuine Aspirant Feedback</span>
          </div>
          <h1 className="text-2xl font-black text-white tracking-tight mt-1">
            Candidate Reviews & Testimonial Moderation
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Review post-exam candidate feedback. Only approved reviews appear on the public website and dynamic SEO schema.
          </p>
        </div>
      </div>

      {/* ── 2. FILTER TABS & SEARCH BAR ── */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        
        {/* Status Tabs */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-900 rounded-2xl border border-slate-800 w-full sm:w-auto overflow-x-auto">
          {[
            { id: 'all', label: 'All Reviews', count: counts.all },
            { id: 'pending', label: 'Pending Approval', count: counts.pending, color: 'text-amber-400 bg-amber-500/20' },
            { id: 'approved', label: 'Approved & Live', count: counts.approved, color: 'text-emerald-400 bg-emerald-500/20' },
            { id: 'rejected', label: 'Rejected', count: counts.rejected, color: 'text-rose-400 bg-rose-500/20' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSelectedStatus(tab.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                selectedStatus === tab.id
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <span>{tab.label}</span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono font-bold ${tab.color || 'bg-slate-800 text-slate-300'}`}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search candidate, exam, comment..."
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-hidden focus:border-brand-500"
          />
        </div>

      </div>

      {/* ── 3. REVIEWS GRID ── */}
      {isLoading ? (
        <div className="text-center py-16 text-xs text-slate-400 font-mono">
          Loading student reviews from MongoDB Atlas...
        </div>
      ) : feedbacks.length === 0 ? (
        <Card className="p-12 text-center space-y-3 bg-slate-900 border-slate-800">
          <MessageSquare className="w-10 h-10 text-slate-600 mx-auto" />
          <h3 className="text-base font-bold text-white">No Reviews Found</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            {selectedStatus === 'pending'
              ? 'Great job! No pending feedback reviews waiting for moderation.'
              : 'No candidate reviews match the active filter.'}
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {feedbacks.map((item: any) => (
            <Card
              key={item._id}
              className={`p-5 rounded-2xl border transition-all space-y-4 ${
                item.status === 'approved'
                  ? 'bg-slate-900/90 border-emerald-500/30'
                  : item.status === 'rejected'
                  ? 'bg-slate-900/50 border-rose-500/20 opacity-70'
                  : 'bg-slate-900 border-amber-500/30 shadow-lg shadow-amber-500/5'
              }`}
            >
              
              {/* Review Card Header */}
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-white text-sm">{item.userName}</span>
                    <span className="text-xs text-slate-400 font-medium">• {item.state}</span>
                    <Badge
                      variant={
                        item.status === 'approved'
                          ? 'success'
                          : item.status === 'rejected'
                          ? 'danger'
                          : 'warning'
                      }
                      size="sm"
                    >
                      {item.status.toUpperCase()}
                    </Badge>
                    {item.isFeatured && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                        <Sparkles className="w-2.5 h-2.5" /> Featured on Landing
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-brand-400 font-semibold">
                    Target Exam: {item.targetExam}
                  </div>
                </div>

                {/* Stars */}
                <div className="flex items-center gap-0.5 shrink-0 bg-slate-950 px-2.5 py-1 rounded-xl border border-slate-800">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`w-3.5 h-3.5 ${
                        i < item.rating
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-slate-700'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Review Text */}
              <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800/80 text-xs text-slate-200 leading-relaxed font-sans">
                "{item.comment}"
              </div>

              {/* Test Context & Timestamp */}
              <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-800">
                <span>
                  {item.testTitle ? `Mock Test: ${item.testTitle}` : 'General Feedback'}
                </span>
                <span>{new Date(item.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
              </div>

              {/* Moderation Actions */}
              <div className="flex items-center justify-between gap-2 pt-2">
                
                <div className="flex items-center gap-2">
                  {item.status !== 'approved' && (
                    <Button
                      size="sm"
                      variant="primary"
                      leftIcon={<Check className="w-3.5 h-3.5" />}
                      className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
                      onClick={() => updateStatusMutation.mutate({ id: item._id, status: 'approved' })}
                    >
                      Approve & Publish
                    </Button>
                  )}

                  {item.status !== 'rejected' && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-rose-400 hover:bg-rose-500/10 border-rose-500/30"
                      onClick={() => updateStatusMutation.mutate({ id: item._id, status: 'rejected' })}
                    >
                      Reject
                    </Button>
                  )}

                  <button
                    onClick={() => updateStatusMutation.mutate({ id: item._id, isFeatured: !item.isFeatured })}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer border ${
                      item.isFeatured
                        ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40'
                        : 'text-slate-400 border-slate-800 hover:text-white'
                    }`}
                  >
                    {item.isFeatured ? '★ Featured' : '☆ Feature'}
                  </button>
                </div>

                <button
                  onClick={() => {
                    if (window.confirm(`Delete review from ${item.userName}?`)) {
                      deleteMutation.mutate(item._id);
                    }
                  }}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                  title="Delete review"
                >
                  <Trash2 className="w-4 h-4" />
                </button>

              </div>

            </Card>
          ))}
        </div>
      )}

    </div>
  );
};
export default FeedbacksScreen;
