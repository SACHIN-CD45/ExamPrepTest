import React, { useEffect, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { triggerHaptic } from '../../lib/utils';

interface PullToRefreshProps {
  onRefresh: () => Promise<unknown> | void;
  disabled?: boolean;
}

const THRESHOLD_PX = 54;
const MAX_PULL_PX = 96;

/**
 * Passive, zero-scroll-blocking Android Material SwipeRefresh indicator.
 * Attaches passive touch listeners to window so native vertical scrolling and
 * horizontal carousels remain completely unrestricted.
 */
export const PullToRefresh: React.FC<PullToRefreshProps> = ({ onRefresh, disabled = false }) => {
  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const startYRef = useRef<number | null>(null);
  const startXRef = useRef<number | null>(null);
  const isPullingRef = useRef(false);
  const hasHaptickedRef = useRef(false);
  const pullDistanceRef = useRef(0);
  const isRefreshingRef = useRef(false);

  useEffect(() => {
    isRefreshingRef.current = isRefreshing;
  }, [isRefreshing]);

  useEffect(() => {
    if (disabled) return;

    const getScrollTop = () =>
      window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0;

    const isInsideScrollableOverlay = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      return Boolean(target.closest('[role="dialog"], [data-no-ptr="true"]'));
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (isRefreshingRef.current || e.touches.length !== 1) return;
      if (isInsideScrollableOverlay(e.target)) return;
      if (getScrollTop() > 2) {
        startYRef.current = null;
        return;
      }
      startYRef.current = e.touches[0].clientY;
      startXRef.current = e.touches[0].clientX;
      isPullingRef.current = false;
      hasHaptickedRef.current = false;
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (isRefreshingRef.current || startYRef.current === null || startXRef.current === null) return;
      if (getScrollTop() > 2) {
        if (isPullingRef.current) {
          isPullingRef.current = false;
          pullDistanceRef.current = 0;
          setPullDistance(0);
        }
        return;
      }

      const dy = e.touches[0].clientY - startYRef.current;
      const dx = e.touches[0].clientX - startXRef.current;

      // Only engage on clear vertical downward pull from the top
      if (dy > 10 && Math.abs(dy) > Math.abs(dx) * 1.4) {
        isPullingRef.current = true;
        const damped = Math.min(MAX_PULL_PX, Math.round((dy - 10) * 0.58));
        pullDistanceRef.current = damped;
        setPullDistance(damped);

        if (damped >= THRESHOLD_PX && !hasHaptickedRef.current) {
          hasHaptickedRef.current = true;
          triggerHaptic('light');
        }
      } else if (dy <= 0 && isPullingRef.current) {
        isPullingRef.current = false;
        pullDistanceRef.current = 0;
        setPullDistance(0);
      }
    };

    const handleTouchEnd = async () => {
      if (startYRef.current === null) return;
      startYRef.current = null;
      startXRef.current = null;

      if (!isPullingRef.current) return;
      isPullingRef.current = false;

      if (pullDistanceRef.current >= THRESHOLD_PX && !isRefreshingRef.current) {
        setIsRefreshing(true);
        pullDistanceRef.current = 52;
        setPullDistance(52);
        try {
          await onRefresh();
        } finally {
          setTimeout(() => {
            setIsRefreshing(false);
            pullDistanceRef.current = 0;
            setPullDistance(0);
          }, 350);
        }
      } else {
        pullDistanceRef.current = 0;
        setPullDistance(0);
      }
    };

    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });
    window.addEventListener('touchcancel', handleTouchEnd, { passive: true });

    return () => {
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('touchcancel', handleTouchEnd);
    };
  }, [disabled, onRefresh]);

  if (pullDistance <= 2 && !isRefreshing) return null;

  const progress = Math.min(1, pullDistance / THRESHOLD_PX);

  return (
    <div
      aria-live="polite"
      className="fixed left-1/2 z-50 pointer-events-none lg:hidden transition-transform duration-150 ease-out"
      style={{
        top: 'calc(env(safe-area-inset-top, 0px) + 52px)',
        transform: `translate(-50%, ${Math.max(0, pullDistance - 24)}px)`,
        opacity: isRefreshing ? 1 : Math.max(0.2, progress),
      }}
    >
      <div className="w-10 h-10 rounded-full bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 shadow-lg flex items-center justify-center text-brand-700 dark:text-brand-300">
        <RefreshCw
          className={isRefreshing ? 'w-5 h-5 animate-spin' : 'w-5 h-5'}
          style={isRefreshing ? undefined : { transform: `rotate(${Math.round(progress * 270)}deg)` }}
        />
      </div>
    </div>
  );
};
