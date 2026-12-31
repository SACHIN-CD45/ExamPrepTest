import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { cn } from '../../lib/utils';

export const ThemeToggle: React.FC<{ className?: string; iconClassName?: string }> = ({ className, iconClassName }) => {
  const { isDarkMode, toggleDarkMode } = useStore();

  return (
    <button
      onClick={toggleDarkMode}
      className={cn(
        "touch-target h-10 w-10 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition-colors shadow-subtle cursor-pointer",
        className
      )}
      aria-label="Toggle Dark Mode"
    >
      {isDarkMode ? (
        <Sun className={cn("h-4 w-4 text-amber-400 animate-fade-in", iconClassName)} />
      ) : (
        <Moon className={cn("h-4 w-4 text-slate-600 animate-fade-in", iconClassName)} />
      )}
    </button>
  );
};
