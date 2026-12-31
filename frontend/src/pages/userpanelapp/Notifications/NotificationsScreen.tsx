import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Bell,
  Radio,
  Tag,
  Copy,
  Check,
  ArrowRight,
  FileText,
} from 'lucide-react';
import { Card, EmptyState } from '../../../components/ui';
import { triggerHaptic } from '../../../lib/utils';
import { studentApi } from '../../../lib/api';

export const NotificationsScreen: React.FC = () => {
  const navigate = useNavigate();
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const { data: serverNotifs = [], isLoading } = useQuery({
    queryKey: ['student-notifications'],
    queryFn: () => studentApi.getNotifications(),
    staleTime: 1000 * 20,
  });

  const handleCopy = (e: React.MouseEvent, code: string) => {
    e.stopPropagation();
    triggerHaptic('light');
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5 animate-fade-in pb-16">
      <div className="space-y-1">
        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
          <Bell className="h-5 w-5 text-brand-700 dark:text-brand-400" />
          Notifications
        </h1>
        <p className="text-xs text-slate-500">
          Pass offers, live test schedules, and exam updates
        </p>
      </div>

      {isLoading ? (
        <div className="p-10 text-center text-xs text-slate-500">Loading updates...</div>
      ) : serverNotifs.length === 0 ? (
        <EmptyState
          title="No notifications yet"
          description="You're all caught up. New offers and exam alerts will show up here."
          icon={<Bell className="h-10 w-10 text-slate-400" />}
        />
      ) : (
        <div className="space-y-3">
          {serverNotifs.map((n: any) => {
            const isOffer = n.type === 'offer' || Boolean(n.promoCode);
            const isLive = n.type === 'live_test';
            const targetLink = n.link || (isOffer ? '/user/pass' : '/user/tests');

            return (
              <Card
                key={n._id || n.id}
                className="p-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-start gap-3.5 hover:border-slate-300 dark:hover:border-slate-700 transition-colors cursor-pointer"
                onClick={() => {
                  triggerHaptic('light');
                  navigate(targetLink);
                }}
              >
                <div className="h-10 w-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-brand-700 dark:text-brand-400 flex items-center justify-center shrink-0">
                  {isOffer ? (
                    <Tag className="h-4.5 w-4.5" />
                  ) : isLive ? (
                    <Radio className="h-4.5 w-4.5" />
                  ) : (
                    <FileText className="h-4.5 w-4.5" />
                  )}
                </div>

                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white leading-snug">
                      {n.title}
                    </h3>
                    <span className="text-[11px] text-slate-400 shrink-0 tabular-nums">
                      {new Date(n.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {n.message}
                  </p>

                  {n.promoCode && (
                    <div className="pt-1 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={(e) => handleCopy(e, n.promoCode)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono font-bold text-slate-900 dark:text-white cursor-pointer"
                      >
                        {copiedCode === n.promoCode ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-slate-500" />
                        )}
                        <span>{n.promoCode}</span>
                      </button>

                      <span className="text-xs font-semibold text-brand-700 dark:text-brand-400 inline-flex items-center gap-1">
                        Use on Pass <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
