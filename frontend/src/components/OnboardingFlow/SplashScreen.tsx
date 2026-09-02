import React, { useState, useEffect } from 'react';
import { Sparkles, GraduationCap } from 'lucide-react';

interface SplashScreenProps {
  onComplete: () => void;
  minDurationMs?: number;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ 
  onComplete, 
  minDurationMs = 1800 
}) => {
  const [isFadingOut, setIsFadingOut] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsFadingOut(true);
      setTimeout(() => {
        onComplete();
      }, 300);
    }, minDurationMs);

    return () => clearTimeout(timer);
  }, [minDurationMs, onComplete]);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-between p-8 bg-[#0b0e1b] text-white transition-opacity duration-300 select-none overflow-hidden ${
        isFadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Top Status Area / Safe Area */}
      <div className="w-full flex items-center justify-between pt-safe opacity-60">
        <span className="text-[11px] font-semibold tracking-wider font-mono">9:41</span>
        <div className="flex items-center gap-1.5 text-xs">
          <span className="h-2 w-2 rounded-full bg-emerald-400"></span>
          <span className="text-[10px] font-bold">5G</span>
        </div>
      </div>

      {/* Center Main Logo & Branding (Matching Screen 1) */}
      <div className="flex flex-col items-center text-center space-y-6 animate-scale-up my-auto">
        <div className="relative">
          {/* Subtle Outer Glowing Purple Aura */}
          <div className="absolute -inset-4 bg-gradient-to-tr from-indigo-500/40 to-purple-600/40 rounded-3xl blur-2xl opacity-75 animate-pulse" />
          
          {/* Geometric Graduation Cap Box */}
          <div className="relative h-28 w-28 rounded-3xl bg-gradient-to-br from-[#1e1b4b] via-[#312e81] to-[#1e1b4b] border border-indigo-400/30 flex items-center justify-center text-white shadow-2xl shadow-indigo-500/30">
            <div className="relative flex items-center justify-center">
              <GraduationCap className="h-14 w-14 text-indigo-300 drop-shadow-md" />
              <Sparkles className="absolute -top-1 -right-1 h-5 w-5 text-amber-400 animate-bounce" />
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white flex items-center justify-center gap-2">
            Examlyn
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 font-medium tracking-wide">
            Prepare. Perform. Progress.
          </p>
        </div>
      </div>

      {/* Bottom Particle Wave & Loading Spinner (Matching Screen 1) */}
      <div className="w-full max-w-xs flex flex-col items-center space-y-4 pb-safe relative">
        {/* Glowing Bottom Mesh Wave */}
        <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 w-96 h-36 bg-gradient-to-t from-indigo-600/20 via-purple-500/10 to-transparent blur-xl pointer-events-none" />

        <div className="flex items-center gap-2.5 text-xs text-slate-300 font-medium z-10">
          <div className="h-4 w-4 rounded-full border-2 border-indigo-400 border-t-transparent animate-spin" />
          <span>Loading...</span>
        </div>
      </div>
    </div>
  );
};
