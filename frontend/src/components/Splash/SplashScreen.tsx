import React, { useState, useEffect } from 'react';
import { ShieldCheck } from 'lucide-react';

interface SplashScreenProps {
  onComplete: () => void;
  minDurationMs?: number;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({
  onComplete,
  minDurationMs = 900,
}) => {
  const [progress, setProgress] = useState(25);
  const [isFadingOut, setIsFadingOut] = useState(false);

  useEffect(() => {
    const progressInterval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(progressInterval);
          return 100;
        }
        return Math.min(100, prev + 30);
      });
    }, 180);

    const timer = setTimeout(() => {
      setIsFadingOut(true);
      setTimeout(onComplete, 260);
    }, minDurationMs);

    return () => {
      clearInterval(progressInterval);
      clearTimeout(timer);
    };
  }, [minDurationMs, onComplete]);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-between p-8 bg-[#041D3D] text-white transition-opacity duration-250 ${
        isFadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="w-full flex items-center justify-between pt-safe">
        <span className="text-[11px] font-semibold tracking-wider text-brand-200 uppercase">
          Examlyn
        </span>
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-300">
          <ShieldCheck className="h-3.5 w-3.5 text-brand-300" />
          SumioTech
        </span>
      </div>

      <div className="flex flex-col items-center text-center space-y-5">
        <img
          src="/examlyn-icon-192.png"
          alt="Examlyn"
          className="h-24 w-24 rounded-[24px] shadow-lg border border-white/15 object-cover"
        />

        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight text-white">
            Examlyn
          </h1>
          <p className="text-sm text-slate-300 font-medium">
            Mock Tests, Video Batches &amp; Printable OMR
          </p>
        </div>
      </div>

      <div className="w-full max-w-[220px] space-y-2 pb-safe">
        <div className="w-full h-1 bg-white/15 rounded-full overflow-hidden">
          <div
            className="h-full bg-brand-400 rounded-full transition-all duration-200"
            style={{ width: `${Math.min(progress, 100)}%` }}
          />
        </div>
        <p className="text-[11px] text-center text-slate-400 font-medium">
          Preparing your workspace...
        </p>
      </div>
    </div>
  );
};
