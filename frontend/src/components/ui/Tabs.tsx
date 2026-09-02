import React from 'react';
import { cn, triggerHaptic } from '../../lib/utils';

export interface TabItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  count?: number;
}

export interface TabsProps {
  tabs: TabItem[];
  activeTab: string;
  onChange: (tabId: string) => void;
  variant?: 'pills' | 'underline' | 'segmented';
  fullWidth?: boolean;
}

export const Tabs: React.FC<TabsProps> = ({
  tabs,
  activeTab,
  onChange,
  variant = 'pills',
  fullWidth = false
}) => {
  const handleSelect = (tabId: string) => {
    triggerHaptic('light');
    onChange(tabId);
  };

  if (variant === 'segmented') {
    return (
      <div className={cn(
        "flex p-1 bg-slate-200/70 dark:bg-slate-800/80 rounded-xl overflow-x-auto no-scrollbar",
        fullWidth && "w-full"
      )}>
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => handleSelect(tab.id)}
              className={cn(
                "touch-target flex items-center justify-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all duration-150 whitespace-nowrap",
                fullWidth && "flex-1",
                isActive 
                  ? "bg-white dark:bg-slate-900 text-brand-600 dark:text-brand-400 shadow-sm font-bold" 
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              )}
            >
              {tab.icon && <span>{tab.icon}</span>}
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && (
                <span className={cn(
                  "text-[10px] px-1.5 py-0.5 rounded-full font-bold",
                  isActive ? "bg-brand-100 text-brand-700 dark:bg-brand-950 dark:text-brand-300" : "bg-slate-300/60 dark:bg-slate-700"
                )}>
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className={cn(
      "flex gap-2 overflow-x-auto no-scrollbar pb-1",
      fullWidth && "w-full"
    )}>
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            onClick={() => handleSelect(tab.id)}
            className={cn(
              "touch-target flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-full transition-all duration-150 whitespace-nowrap border shrink-0",
              isActive 
                ? "bg-brand-600 text-white border-brand-600 shadow-sm shadow-brand-500/20" 
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
            )}
          >
            {tab.icon && <span>{tab.icon}</span>}
            <span>{tab.label}</span>
            {typeof tab.count === 'number' && (
              <span className={cn(
                "text-[10px] px-1.5 py-0.5 rounded-full font-bold",
                isActive ? "bg-white/20 text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
              )}>
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};
