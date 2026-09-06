import React from 'react';
import { cn } from '../../lib/utils';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  hoverable?: boolean;
  hoverEffect?: boolean;
  glass?: boolean;
  variant?: 'default' | 'minimal' | 'flat' | 'outline';
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, hoverable = false, hoverEffect = false, glass = false, variant = 'default', padding = 'md', children, ...props }, ref) => {
    const isHover = hoverable || hoverEffect;
    const paddingStyles = {
      none: 'p-0',
      sm: 'p-3 sm:p-4',
      md: 'p-4 sm:p-5',
      lg: 'p-5 sm:p-7'
    };

    const variantStyles = {
      default: 'border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs',
      minimal: 'border border-slate-200/60 dark:border-slate-800/80 bg-white dark:bg-slate-900 shadow-none',
      flat: 'border border-slate-100 dark:border-slate-800/60 bg-slate-50/60 dark:bg-slate-900/40 shadow-none',
      outline: 'border border-slate-200 dark:border-slate-800 bg-transparent shadow-none'
    };

    return (
      <div
        ref={ref}
        className={cn(
          'rounded-2xl text-slate-900 dark:text-slate-100 transition-all duration-200',
          variantStyles[variant],
          glass && 'glass-card',
          isHover && 'hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700 hover:-translate-y-0.5 cursor-pointer',
          paddingStyles[padding],
          className
        )}
        {...props}
      >
        {children}
      </div>
    );
  }
);

Card.displayName = 'Card';

export interface BentoCardProps extends React.HTMLAttributes<HTMLDivElement> {
  title?: string;
  subtitle?: string;
  badge?: React.ReactNode;
  icon?: React.ReactNode;
  gradient?: boolean;
}

export const BentoCard: React.FC<BentoCardProps> = ({
  className,
  title,
  subtitle,
  badge,
  icon,
  gradient = false,
  children,
  ...props
}) => {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-2xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900/90 p-5 sm:p-6 shadow-bento transition-all duration-300 hover:shadow-premium hover:border-slate-300 dark:hover:border-slate-700',
        gradient && 'bg-gradient-to-br from-brand-50/50 via-white to-slate-50 dark:from-brand-950/20 dark:via-slate-900 dark:to-slate-950',
        className
      )}
      {...props}
    >
      {(title || badge || icon) && (
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            {icon && (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 border border-brand-100 dark:border-brand-900/40">
                {icon}
              </div>
            )}
            <div>
              {title && <h3 className="font-bold text-base sm:text-lg tracking-tight text-slate-900 dark:text-white">{title}</h3>}
              {subtitle && <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>}
            </div>
          </div>
          {badge && <div className="shrink-0">{badge}</div>}
        </div>
      )}
      {children}
    </div>
  );
};
