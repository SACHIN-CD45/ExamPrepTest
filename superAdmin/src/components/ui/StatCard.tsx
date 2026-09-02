import React from 'react';
import { Card } from './Card';
import { cn, formatNumber } from '../../lib/utils';

export interface StatCardProps {
  title: string;
  value: number | string;
  subtitle?: string;
  icon: React.ReactNode;
  iconBgColor?: string;
  trend?: string;
  trendUp?: boolean;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon,
  iconBgColor = 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
  trend,
  trendUp,
}) => {
  return (
    <Card hoverEffect className="flex flex-col justify-between relative overflow-hidden">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          {title}
        </span>
        <div className={cn("p-2.5 rounded-xl border", iconBgColor)}>
          {icon}
        </div>
      </div>
      <div>
        <div className="text-2xl font-extrabold text-slate-100 tracking-tight">
          {typeof value === 'number' ? formatNumber(value) : value}
        </div>
        {subtitle && (
          <p className="text-xs text-slate-400 mt-1 flex items-center gap-1.5">
            {trend && (
              <span className={cn("font-semibold", trendUp ? "text-emerald-400" : "text-rose-400")}>
                {trend}
              </span>
            )}
            <span>{subtitle}</span>
          </p>
        )}
      </div>
    </Card>
  );
};
