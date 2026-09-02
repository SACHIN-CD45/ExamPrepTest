import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  HelpCircle, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Search, 
  Edit3, 
  FileText, 
  MessageSquare, 
  Check 
} from 'lucide-react';
import { ticketsApi } from '../../lib/api';
import { Button, Input, Select, Textarea, Modal, Badge, EmptyState, Card } from '../../components/ui';

interface TicketItem {
  _id: string;
  userName: string;
  userEmail: string;
  questionId?: string;
  questionText?: string;
  testTitle?: string;
  issueType: string;
  subject: string;
  description: string;
  status: 'OPEN' | 'IN_REVIEW' | 'RESOLVED' | 'REJECTED';
  priority: string;
  resolutionNotes?: string;
  resolvedBy?: string;
  resolvedAt?: string;
  createdAt: string;
}

export const SupportTicketsScreen: React.FC = () => {
  const queryClient = useQueryClient();
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterType, setFilterType] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [resolvingTicket, setResolvingTicket] = useState<TicketItem | null>(null);
  const [resolutionNotes, setResolutionNotes] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-tickets', filterStatus, filterType],
    queryFn: () => ticketsApi.getAll({ status: filterStatus, issueType: filterType }),
  });

  const tickets: TicketItem[] = data?.tickets || [];

  const resolveMutation = useMutation({
    mutationFn: ({ id, notes }: { id: string; notes: string }) => 
      ticketsApi.resolve(id, { status: 'RESOLVED', resolutionNotes: notes }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-tickets'] });
      setResolvingTicket(null);
      setResolutionNotes('');
    },
    onError: (err: any) => alert(err?.response?.data?.error || 'Failed to update ticket'),
  });

  const filteredTickets = tickets.filter((t) => {
    const q = searchQuery.toLowerCase();
    return (
      t.userName?.toLowerCase().includes(q) ||
      t.subject?.toLowerCase().includes(q) ||
      t.description?.toLowerCase().includes(q) ||
      (t.questionText && t.questionText.toLowerCase().includes(q))
    );
  });

  const openResolveModal = (t: TicketItem) => {
    setResolvingTicket(t);
    setResolutionNotes(t.resolutionNotes || 'Question verified and updated in question bank.');
  };

  const handleResolveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolvingTicket) return;
    resolveMutation.mutate({ id: resolvingTicket._id, notes: resolutionNotes });
  };

  return (
    <div className="space-y-6">
      {/* ── HEADER ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 border border-amber-500/20">
              Academic Helpdesk
            </span>
            <span className="text-xs text-slate-500">• Question Reports & Doubts</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight mt-1 flex items-center gap-2">
            <HelpCircle className="h-6 w-6 text-amber-500" />
            Candidate Doubts & Question Error Desk
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Review reported answer key discrepancies, question typos, and candidate queries.
          </p>
        </div>
      </div>

      {/* ── SEARCH & FILTER ── */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search reports or questions..."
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
            All ({tickets.length})
          </button>
          <button
            onClick={() => setFilterStatus('OPEN')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border ${
              filterStatus === 'OPEN'
                ? 'bg-amber-500 text-white border-amber-500'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-amber-600'
            }`}
          >
            Open Reports
          </button>
          <button
            onClick={() => setFilterStatus('RESOLVED')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border ${
              filterStatus === 'RESOLVED'
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-emerald-600'
            }`}
          >
            Resolved
          </button>
        </div>
      </div>

      {/* ── TICKETS LIST ── */}
      {isLoading ? (
        <div className="p-12 text-center text-xs text-slate-400">Loading issue reports...</div>
      ) : filteredTickets.length === 0 ? (
        <EmptyState
          icon={<CheckCircle2 className="h-10 w-10 text-emerald-500" />}
          title="No Issue Reports Pending"
          description="All candidate question error tickets and doubts have been resolved."
        />
      ) : (
        <div className="space-y-3">
          {filteredTickets.map((t) => (
            <Card key={t._id} className="p-5 border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge variant={t.status === 'OPEN' ? 'warning' : 'success'} size="sm">
                    {t.status}
                  </Badge>
                  <span className="text-xs font-mono text-slate-400">#{t._id.slice(-6)}</span>
                  <Badge variant="brand" size="sm" className="text-[10px]">
                    {t.issueType.replace('_', ' ')}
                  </Badge>
                </div>
                <span className="text-xs text-slate-400">
                  Reported by <strong className="text-slate-700 dark:text-slate-300">{t.userName}</strong> on {new Date(t.createdAt).toLocaleDateString()}
                </span>
              </div>

              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {t.subject}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 bg-slate-50 dark:bg-slate-850 p-3 rounded-xl border border-slate-100 dark:border-slate-800 leading-relaxed">
                  "{t.description}"
                </p>
              </div>

              {t.questionText && (
                <div className="p-3 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/30 text-xs">
                  <p className="font-bold text-amber-800 dark:text-amber-300 mb-1">Attached Question Reference:</p>
                  <p className="text-slate-700 dark:text-slate-300 line-clamp-2">{t.questionText}</p>
                </div>
              )}

              {t.resolutionNotes && (
                <div className="p-3 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/60 text-xs text-emerald-800 dark:text-emerald-300">
                  <strong>Resolution:</strong> {t.resolutionNotes} (by {t.resolvedBy || 'Academic Admin'})
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                {t.status === 'OPEN' && (
                  <Button
                    variant="primary"
                    size="sm"
                    leftIcon={<Check className="h-4 w-4" />}
                    onClick={() => openResolveModal(t)}
                  >
                    Resolve & Close Ticket
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* ── RESOLUTION MODAL ── */}
      {resolvingTicket && (
        <Modal
          isOpen={!!resolvingTicket}
          onClose={() => setResolvingTicket(null)}
          title="Resolve Candidate Issue Report"
          description={`Report #${resolvingTicket._id.slice(-6)} by ${resolvingTicket.userName}`}
        >
          <form onSubmit={handleResolveSubmit} className="space-y-4">
            <Textarea
              label="Academic Resolution Notes *"
              placeholder="e.g. Verified question #14, typo in Option B has been corrected in Question Bank."
              value={resolutionNotes}
              onChange={(e) => setResolutionNotes(e.target.value)}
              rows={3}
              required
            />
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <Button type="button" variant="outline" onClick={() => setResolvingTicket(null)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" isLoading={resolveMutation.isPending}>
                Mark Resolved
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
