import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { 
  Bell, 
  Radio, 
  Flame, 
  BookOpenCheck, 
  Sparkles,
  ArrowRight
} from 'lucide-react';
import { useStore } from '../../../store/useStore';
import { Card, Badge, Button, EmptyState } from '../../../components/ui';
import { triggerHaptic, cn } from '../../../lib/utils';
import { studentApi } from '../../../lib/api';

export const NotificationsScreen: React.FC = () => {
  const navigate = useNavigate();
  const { notifications: storeNotifs } = useStore();

  // Fetch real notifications from MongoDB
  const { data: serverNotifs = [] } = useQuery({
    queryKey: ['student-notifications'],
    queryFn: () => studentApi.getNotifications(),
    staleTime: 1000 * 30,
  });

  const notifications = serverNotifs.length > 0
    ? serverNotifs.map((n: any) => ({
        id: n._id || n.id,
        title: n.title,
        message: n.message,
        type: 'exam_alert',
        createdAt: n.createdAt,
        isRead: false,
        actionUrl: '/user/tests'
      }))
    : [];

  return (
    <div className="max-w-2xl mx-auto space-y-5 animate-fade-in pb-16">
      
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <Bell className="h-6 w-6 text-brand-600 dark:text-brand-400" />
            Notifications
            <Badge variant="brand" size="sm">Push Channel</Badge>
          </h1>
          <p className="text-xs text-slate-500">Live mock alerts, exam notifications and commission updates</p>
        </div>
      </div>

      {notifications.length === 0 ? (
        <EmptyState
          title="No notifications"
          description="You're all caught up! New exam announcements will appear here."
          icon={<Bell className="h-12 w-12 text-slate-400" />}
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((notif: any) => (
            <Card
              key={notif.id}
              className="p-4 border border-slate-200/80 dark:border-slate-800 flex items-start gap-3.5 hover:border-brand-500/40 transition-all cursor-pointer"
              onClick={() => {
                triggerHaptic('light');
                navigate(notif.actionUrl || '/user/tests');
              }}
            >
              <div className="h-10 w-10 rounded-xl bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 flex items-center justify-center shrink-0">
                <Radio className="h-5 w-5 text-brand-500" />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                    {notif.title}
                  </h3>
                  <span className="text-[10px] text-slate-400 shrink-0 font-mono">
                    {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                  {notif.message}
                </p>
              </div>
            </Card>
          ))}
        </div>
      )}

    </div>
  );
};
