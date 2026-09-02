import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { cn } from '../../lib/utils';

export const ThemeToggle: React.FC<{ className?: string }> = ({ className }) => {
  const { isDarkMode, toggleDarkMode } = useStore();

  return (
    <button
      onClick={toggleDarkMode}
      className={cn(
        "touch-target h-10 w-10 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition-colors shadow-subtle",
        className
      )}
      aria-label="Toggle Dark Mode"
    >
      {isDarkMode ? <Sun className="h-5 w-5 text-amber-400 animate-fade-in" /> : <Moon className="h-5 w-5 text-slate-700 animate-fade-in" />}
    </button>
  );
};
