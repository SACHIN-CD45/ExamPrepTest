import React from 'react';
import { cn } from '../../lib/utils';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  hoverEffect?: boolean;
}

export const Card: React.FC<CardProps> = ({
  children,
  className,
  hoverEffect = false,
  ...props
}) => {
  return (
    <div
      className={cn(
        "bg-white dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 shadow-xs text-slate-900 dark:text-slate-100 transition-colors",
        hoverEffect && "hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-md dark:hover:shadow-premium transition-all duration-200",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};

export const BentoCard: React.FC<CardProps> = ({
  children,
  className,
  ...props
}) => {
  return (
    <div
      className={cn(
        "bg-white dark:bg-gradient-to-b dark:from-slate-900/95 dark:to-slate-900/70 backdrop-blur-xl border border-slate-200/90 dark:border-slate-800/80 rounded-2xl p-6 shadow-xs dark:shadow-bento relative overflow-hidden group hover:border-slate-300 dark:hover:border-slate-700/80 transition-all duration-300 text-slate-900 dark:text-slate-100",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};
