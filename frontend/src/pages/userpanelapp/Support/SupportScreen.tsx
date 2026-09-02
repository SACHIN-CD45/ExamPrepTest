import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  HelpCircle,
  MessageSquare,
  ChevronDown,
  ChevronUp,
  Send,
  CheckCircle2,
  Clock,
  ShieldCheck,
  AlertTriangle,
  FileQuestion,
  Headphones,
  Sparkles,
  ArrowRight,
  LifeBuoy,
  Mail
} from 'lucide-react';
import { studentApi } from '../../../lib/api';
import { useStore } from '../../../store/useStore';
import { Card, Badge, Button } from '../../../components/ui';
import { triggerHaptic } from '../../../lib/utils';

export const SupportScreen: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useStore();

  const [activeFaq, setActiveFaq] = useState<number | null>(0);
  const [issueType, setIssueType] = useState('PAYMENT_ISSUE');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  // Query my submitted tickets
  const { data: myTickets = [], isLoading } = useQuery({
    queryKey: ['student-my-tickets', user?.id],
    queryFn: () => (user?.id ? studentApi.getMyTickets(user.id) : []),
    enabled: !!user?.id,
    staleTime: 1000 * 30,
  });

  const faqs = [
    {
      q: 'How does Examlyn Pass unlock test series?',
      a: 'Once subscribed, Examlyn Pass instantly unlocks all 500+ official mock tests, previous year papers (PYQs), and All India Live Arenas with detailed bilingual solutions.'
    },
    {
      q: 'Are the mock tests based on the latest official examination pattern?',
      a: 'Yes! Every test paper follows the exact sectional timing, positive/negative marking scheme, and CBT interface used in actual SSC, Railways, Banking, and Police recruitment examinations.'
    },
    {
      q: 'How is the All India Rank (AIR) and percentile calculated?',
      a: 'Your percentile and national rank are computed in real-time by benchmarking your score against thousands of active aspirants attempting the same mock paper nationally.'
    },
    {
      q: 'What should I do if I find an error in a question explanation?',
      a: 'You can report any question directly using the Flag icon on the Test Solutions screen, or submit a ticket below. Our academic subject experts review all reports within 24 hours.'
    }
  ];

  const handleRaiseTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !description.trim()) {
      alert('Please provide a subject and description for your ticket.');
      return;
    }

    triggerHaptic('heavy');
    setIsSubmitting(true);

    try {
      await studentApi.submitTicket({
        userId: user?.id || 'guest_student',
        userName: user?.name || 'Aspirant',
        userEmail: user?.email || '',
        issueType,
        subject,
        description
      });

      queryClient.invalidateQueries({ queryKey: ['student-my-tickets'] });
      setIsSubmitting(false);
      setSubmitSuccess(true);
      setSubject('');
      setDescription('');

      setTimeout(() => setSubmitSuccess(false), 4000);
    } catch {
      setIsSubmitting(false);
      alert('Failed to submit ticket. Please try again.');
    }
  };

  return (
    <div className="space-y-6 sm:space-y-8 animate-fade-in w-full max-w-[1600px] mx-auto pb-20 select-none">

      {/* ── HEADER BANNER ── */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0d122e] via-[#151b47] to-[#0a0e24] text-white p-6 sm:p-8 border border-indigo-500/30 shadow-xl space-y-3">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-500/20 text-brand-300 font-black text-[10px] border border-brand-500/30 uppercase tracking-wider">
          <LifeBuoy className="h-3.5 w-3.5" />
          Candidate Support & Helpdesk
        </span>
        <h1 className="text-xl sm:text-2xl lg:text-3xl font-black text-white leading-tight">
          How can we help you today?
        </h1>
        <p className="text-xs sm:text-sm text-indigo-200/80 max-w-xl leading-relaxed">
          Browse common candidate questions or raise a direct support ticket to our academic and technical teams.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <a
            href="mailto:support@examlyn.in"
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/20 transition-colors shadow-xs"
          >
            <Mail className="h-4 w-4 text-emerald-400" />
            <span>Email: support@examlyn.in</span>
          </a>
          <span className="text-xs text-indigo-300 flex items-center gap-1 font-medium">
            <Clock className="h-3.5 w-3.5 text-amber-400" /> Response Time: &lt; 2 Hours
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

        {/* ── LEFT COLUMN: FAQ ACCORDION ── */}
        <div className="space-y-4">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <HelpCircle className="h-4 w-4 text-brand-500" />
            Frequently Asked Questions
          </h2>

          <div className="space-y-3">
            {faqs.map((faq, idx) => {
              const isOpen = activeFaq === idx;
              return (
                <Card
                  key={idx}
                  className="p-4 border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 cursor-pointer transition-all"
                  onClick={() => { triggerHaptic('light'); setActiveFaq(isOpen ? null : idx); }}
                >
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white leading-snug">
                      {faq.q}
                    </h3>
                    {isOpen ? <ChevronUp className="h-4 w-4 text-brand-500 shrink-0" /> : <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />}
                  </div>

                  {isOpen && (
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-2.5 pt-2.5 border-t border-slate-100 dark:border-slate-800 leading-relaxed">
                      {faq.a}
                    </p>
                  )}
                </Card>
              );
            })}
          </div>
        </div>

        {/* ── RIGHT COLUMN: RAISE TICKET FORM ── */}
        <div className="space-y-4">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <MessageSquare className="h-4 w-4 text-brand-500" />
            Raise a Support Ticket
          </h2>

          <Card className="p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
            {submitSuccess && (
              <div className="p-3.5 mb-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>Ticket submitted! Our team will respond within 24 hours.</span>
              </div>
            )}

            <form onSubmit={handleRaiseTicket} className="space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 dark:text-slate-300">Issue Category</label>
                <select
                  value={issueType}
                  onChange={(e) => setIssueType(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 text-slate-900 dark:text-white"
                >
                  <option value="PAYMENT_ISSUE">Payment / Pass Activation Issue</option>
                  <option value="QUESTION_DOUBT">Question Content / Answer Key Error</option>
                  <option value="TEST_TIMER_BUG">Test Engine / Timer Technical Bug</option>
                  <option value="APP_FEEDBACK">Feature Request / Feedback</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 dark:text-slate-300">Subject</label>
                <input
                  type="text"
                  placeholder="Brief summary of your issue..."
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 text-slate-900 dark:text-white placeholder:text-slate-400"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-700 dark:text-slate-300">Description</label>
                <textarea
                  rows={4}
                  placeholder="Provide complete details so our support engineers can resolve it fast..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 text-slate-900 dark:text-white placeholder:text-slate-400"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-black flex items-center justify-center gap-1.5 shadow-md active:scale-98 transition-all disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{isSubmitting ? 'Submitting Ticket...' : 'Submit Support Ticket'}</span>
              </button>
            </form>
          </Card>
        </div>

      </div>

      {/* ── MY SUBMITTED TICKETS HISTORY ── */}
      {myTickets.length > 0 && (
        <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Clock className="h-4 w-4 text-brand-500" />
            My Ticket History ({myTickets.length})
          </h2>

          <div className="space-y-3">
            {myTickets.map((t: any) => (
              <Card key={t._id} className="p-4 border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                      #{t._id.toString().slice(-6)}
                    </span>
                    <h4 className="text-xs font-black text-slate-900 dark:text-white">{t.subject}</h4>
                  </div>

                  <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                    t.status === 'RESOLVED'
                      ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20'
                      : 'bg-amber-500/10 text-amber-600 border border-amber-500/20'
                  }`}>
                    {t.status || 'OPEN'}
                  </span>
                </div>

                <p className="text-xs text-slate-500 leading-relaxed">{t.description}</p>

                {t.resolutionNotes && (
                  <div className="p-3 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-500/20 text-xs text-emerald-900 dark:text-emerald-300">
                    <p className="font-bold">Academic Board Resolution:</p>
                    <p className="mt-0.5">{t.resolutionNotes}</p>
                  </div>
                )}
              </Card>
            ))}
          </div>
        </div>
      )}

    </div>
  );
};
