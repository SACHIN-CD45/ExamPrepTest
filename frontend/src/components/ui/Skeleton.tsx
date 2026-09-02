import React from 'react';
import { cn } from '../../lib/utils';

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'text' | 'circular' | 'rounded' | 'rectangular';
  width?: string | number;
  height?: string | number;
}

export const Skeleton: React.FC<SkeletonProps> = ({
  className,
  variant = 'rounded',
  width,
  height,
  style,
  ...props
}) => {
  const variantClasses = {
    text: 'h-4 w-full rounded-md',
    circular: 'rounded-full',
    rounded: 'rounded-2xl',
    rectangular: 'rounded-none'
  };

  return (
    <div
      className={cn(
        'animate-shimmer bg-slate-200 dark:bg-slate-800/80',
        variantClasses[variant],
        className
      )}
      style={{
        width,
        height,
        ...style
      }}
      {...props}
    />
  );
};

// ── 1. HERO PROMO & LIVE ARENA BANNER SKELETON ──
export const HeroBannerSkeleton: React.FC = () => (
  <div className="relative overflow-hidden rounded-3xl bg-slate-900/90 border border-slate-800 p-6 sm:p-8 space-y-4 shadow-xl">
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <Skeleton className="h-6 w-28 rounded-full bg-slate-800" />
        <Skeleton className="h-6 w-32 rounded-full bg-slate-800 hidden sm:block" />
      </div>
      <Skeleton className="h-5 w-24 rounded-full bg-slate-800" />
    </div>

    <div className="space-y-2 py-2">
      <Skeleton className="h-7 w-3/4 sm:w-1/2 bg-slate-800" />
      <Skeleton className="h-4 w-full sm:w-2/3 bg-slate-800" />
    </div>

    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
      <Skeleton className="h-12 rounded-xl bg-slate-800/80" />
      <Skeleton className="h-12 rounded-xl bg-slate-800/80" />
      <Skeleton className="h-12 rounded-xl bg-slate-800/80" />
      <Skeleton className="h-12 rounded-xl bg-slate-800/80" />
    </div>

    <div className="flex items-center justify-between pt-3 border-t border-slate-800">
      <Skeleton className="h-4 w-40 bg-slate-800" />
      <Skeleton className="h-11 w-44 rounded-2xl bg-slate-700" />
    </div>
  </div>
);

// ── 2. DAILY HABIT & SPEED QUIZ SKELETON GRID ──
export const DailyHabitSkeleton: React.FC = () => (
  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
    {[1, 2, 3].map((i) => (
      <div
        key={i}
        className="rounded-3xl p-5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4 flex flex-col justify-between"
      >
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Skeleton className="h-5 w-24 rounded-full" />
            <Skeleton className="h-4 w-16 rounded-full" />
          </div>
          <Skeleton className="h-6 w-4/5" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </div>
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-4 w-4 rounded-full" />
        </div>
      </div>
    ))}
  </div>
);

// ── 3. QUICK MODULES SKELETON GRID (6 Cards) ──
export const QuickModulesSkeleton: React.FC = () => (
  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
    {[1, 2, 3, 4, 5, 6].map((i) => (
      <div
        key={i}
        className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 space-y-3"
      >
        <Skeleton className="h-10 w-10 rounded-xl" />
        <div className="space-y-1.5">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-3 w-14" />
        </div>
      </div>
    ))}
  </div>
);

// ── 4. SUBJECT MASTERY SKELETON CARD & GRID ──
export const SubjectCardSkeleton: React.FC = () => (
  <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 space-y-3">
    <div className="flex items-center justify-between">
      <Skeleton className="h-10 w-10 rounded-xl" />
      <Skeleton className="h-4 w-16 rounded-full" />
    </div>
    <div className="space-y-1">
      <Skeleton className="h-4 w-28" />
      <Skeleton className="h-3 w-36" />
    </div>
    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
      <Skeleton className="h-3 w-20" />
      <Skeleton className="h-3 w-12" />
    </div>
  </div>
);

export const SubjectGridSkeleton: React.FC<{ count?: number }> = ({ count = 4 }) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
    {Array.from({ length: count }).map((_, i) => (
      <SubjectCardSkeleton key={i} />
    ))}
  </div>
);

// ── 5. GOVT EXAM DIRECTORY SKELETON CARD & GRID ──
export const ExamCardSkeleton: React.FC = () => (
  <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-4">
    <div className="flex items-start justify-between">
      <Skeleton className="h-5 w-32 rounded-md" />
      <Skeleton className="h-5 w-24 rounded-full" />
    </div>
    <div className="space-y-1.5">
      <Skeleton className="h-5 w-3/4" />
      <Skeleton className="h-3.5 w-full" />
      <Skeleton className="h-3.5 w-4/5" />
    </div>
    <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-850">
      <Skeleton className="h-8 rounded-lg" />
      <Skeleton className="h-8 rounded-lg" />
      <Skeleton className="h-8 rounded-lg" />
    </div>
    <div className="flex items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
      <Skeleton className="h-9 w-1/2 rounded-xl" />
      <Skeleton className="h-9 w-1/2 rounded-xl" />
    </div>
  </div>
);

export const ExamGridSkeleton: React.FC<{ count?: number }> = ({ count = 6 }) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
    {Array.from({ length: count }).map((_, i) => (
      <ExamCardSkeleton key={i} />
    ))}
  </div>
);

// ── 6. MOCK TEST SERIES SKELETON CARD & GRID ──
export const TestCardSkeleton: React.FC = () => (
  <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-4 flex flex-col justify-between">
    <div className="space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Skeleton className="h-5 w-24 rounded-md" />
          <Skeleton className="h-5 w-16 rounded-md" />
        </div>
        <Skeleton className="h-5 w-20 rounded-md" />
      </div>

      <div className="space-y-1.5">
        <Skeleton className="h-5 w-4/5" />
        <Skeleton className="h-3.5 w-full" />
      </div>

      <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-850">
        <Skeleton className="h-9 rounded-lg" />
        <Skeleton className="h-9 rounded-lg" />
        <Skeleton className="h-9 rounded-lg" />
      </div>

      <div className="flex items-center justify-between px-1">
        <Skeleton className="h-3.5 w-28" />
        <Skeleton className="h-3.5 w-24" />
      </div>
    </div>

    <div className="pt-2">
      <Skeleton className="h-10 w-full rounded-xl" />
    </div>
  </div>
);

export const TestGridSkeleton: React.FC<{ count?: number }> = ({ count = 6 }) => (
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
    {Array.from({ length: count }).map((_, i) => (
      <TestCardSkeleton key={i} />
    ))}
  </div>
);

// ── 7. LEADERBOARD PODIUM & TABLE SKELETON ──
export const LeaderboardSkeleton: React.FC = () => (
  <div className="space-y-6">
    {/* Top 3 Podium Cards */}
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          className="rounded-2xl p-5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col items-center justify-between space-y-4"
        >
          <Skeleton className="h-14 w-14 rounded-full" />
          <div className="space-y-1.5 text-center w-full">
            <Skeleton className="h-4 w-28 mx-auto" />
            <Skeleton className="h-3 w-36 mx-auto" />
          </div>
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 w-full grid grid-cols-2 gap-2">
            <Skeleton className="h-8 rounded-lg" />
            <Skeleton className="h-8 rounded-lg" />
          </div>
        </div>
      ))}
    </div>

    {/* Table Rows Skeleton */}
    <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
      {[1, 2, 3, 4, 5, 6].map((i) => (
        <div key={i} className="flex items-center justify-between py-2.5 border-b border-slate-100 dark:border-slate-800 last:border-0">
          <div className="flex items-center gap-3">
            <Skeleton className="h-4 w-6" />
            <Skeleton className="h-7 w-7 rounded-full" />
            <Skeleton className="h-4 w-32" />
          </div>
          <div className="flex items-center gap-6">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-4 w-12" />
            <Skeleton className="h-4 w-16" />
          </div>
        </div>
      ))}
    </div>
  </div>
);

// ── 8. CURRENT AFFAIRS SKELETON FEED ──
export const CurrentAffairsSkeleton: React.FC<{ count?: number }> = ({ count = 3 }) => (
  <div className="space-y-4">
    {Array.from({ length: count }).map((_, i) => (
      <div
        key={i}
        className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Skeleton className="h-5 w-20 rounded-full" />
            <Skeleton className="h-4 w-24" />
          </div>
          <Skeleton className="h-6 w-24 rounded-xl" />
        </div>
        <div className="space-y-2">
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-4/5" />
        </div>
        <Skeleton className="h-16 rounded-2xl bg-slate-50 dark:bg-slate-850" />
        <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
          <Skeleton className="h-3.5 w-32" />
          <Skeleton className="h-8 w-36 rounded-xl" />
        </div>
      </div>
    ))}
  </div>
);

// ── 9. MISTAKE VAULT SKELETON ──
export const MistakeSkeleton: React.FC<{ count?: number }> = ({ count = 3 }) => (
  <div className="space-y-4">
    {Array.from({ length: count }).map((_, i) => (
      <div
        key={i}
        className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Skeleton className="h-4 w-8" />
            <Skeleton className="h-5 w-24 rounded-full" />
            <Skeleton className="h-4 w-32" />
          </div>
          <Skeleton className="h-7 w-28 rounded-xl" />
        </div>
        <div className="space-y-2">
          <Skeleton className="h-5 w-full" />
          <Skeleton className="h-5 w-3/4" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <Skeleton className="h-11 rounded-xl" />
          <Skeleton className="h-11 rounded-xl" />
          <Skeleton className="h-11 rounded-xl" />
          <Skeleton className="h-11 rounded-xl" />
        </div>
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
          <Skeleton className="h-4 w-48" />
        </div>
      </div>
    ))}
  </div>
);

// ── 10. SHORT NOTES SKELETON ──
export const NotesSkeleton: React.FC<{ count?: number }> = ({ count = 6 }) => (
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
    {Array.from({ length: count }).map((_, i) => (
      <div
        key={i}
        className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-4 flex flex-col justify-between"
      >
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Skeleton className="h-5 w-24 rounded-full" />
            <Skeleton className="h-4 w-16" />
          </div>
          <div className="space-y-1.5">
            <Skeleton className="h-5 w-4/5" />
            <Skeleton className="h-3.5 w-full" />
            <Skeleton className="h-3.5 w-2/3" />
          </div>
        </div>
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
          <Skeleton className="h-8 w-full rounded-xl" />
          <Skeleton className="h-8 w-10 rounded-xl" />
        </div>
      </div>
    ))}
  </div>
);
