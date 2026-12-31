import React from 'react';

interface HomeHeaderAbstractBackgroundProps {
  className?: string;
}

/**
 * Subtle architectural grid background for header depth without distracting glows or animations.
 */
export const HomeHeaderAbstractBackground: React.FC<HomeHeaderAbstractBackgroundProps> = ({
  className = ''
}) => {
  return (
    <div
      aria-hidden="true"
      className={`absolute inset-0 pointer-events-none overflow-hidden select-none z-0 ${className}`}
    >
      <div
        className="absolute inset-0 opacity-[0.35] dark:opacity-[0.18]"
        style={{
          backgroundImage: 'radial-gradient(circle, rgba(100, 116, 139, 0.25) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
          maskImage: 'linear-gradient(to left, rgba(0,0,0,0.9), transparent 70%)',
          WebkitMaskImage: 'linear-gradient(to left, rgba(0,0,0,0.9), transparent 70%)',
        }}
      />
      <div className="absolute inset-x-0 bottom-0 h-px bg-slate-200/80 dark:bg-slate-800/80" />
    </div>
  );
};
