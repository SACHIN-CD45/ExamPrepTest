import React from 'react';
import { Button } from './Button';
import { Plus } from 'lucide-react';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  actionLabel?: string;
  actionText?: string;
  onAction?: () => void;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  actionLabel,
  actionText,
  onAction,
  action,
}) => {
  const btnText = actionLabel || actionText;
  return (
    <div className="flex flex-col items-center justify-center p-12 text-center rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 bg-white/70 dark:bg-slate-900/40 my-4 shadow-2xs">
      {icon && (
        <div className="p-4 mb-4 rounded-2xl bg-indigo-50 dark:bg-slate-800/80 text-indigo-600 dark:text-indigo-400 border border-indigo-200/80 dark:border-slate-700/50 shadow-2xs">
          {icon}
        </div>
      )}
      <h4 className="text-base font-bold text-slate-900 dark:text-slate-200">{title}</h4>
      {description && (
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mt-1 mb-6 leading-relaxed">
          {description}
        </p>
      )}
      {action ? (
        action
      ) : btnText && onAction ? (
        <Button onClick={onAction} leftIcon={<Plus className="w-4 h-4" />}>
          {btnText}
        </Button>
      ) : null}
    </div>
  );
};
