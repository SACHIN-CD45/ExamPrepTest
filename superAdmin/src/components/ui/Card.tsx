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
        "bg-slate-900/90 backdrop-blur-md border border-slate-800 rounded-2xl p-5 shadow-subtle text-slate-100",
        hoverEffect && "hover:border-slate-700 hover:shadow-premium transition-all duration-200",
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
        "bg-gradient-to-b from-slate-900/95 to-slate-900/70 backdrop-blur-xl border border-slate-800/80 rounded-2xl p-6 shadow-bento relative overflow-hidden group hover:border-slate-700/80 transition-all duration-300",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};
