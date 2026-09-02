import React, { useState, useEffect } from 'react';
import { Sparkles, ShieldCheck, Zap } from 'lucide-react';

interface SplashScreenProps {
  onComplete: () => void;
  minDurationMs?: number;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ 
  onComplete, 
  minDurationMs = 1400 
}) => {
  const [progress, setProgress] = useState(15);
  const [isFadingOut, setIsFadingOut] = useState(false);

  useEffect(() => {
    const progressInterval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(progressInterval);
          return 100;
        }
        return prev + Math.floor(Math.random() * 25) + 15;
      });
    }, 180);

    const timer = setTimeout(() => {
      setIsFadingOut(true);
      setTimeout(() => {
        onComplete();
      }, 350);
    }, minDurationMs);

    return () => {
      clearInterval(progressInterval);
      clearTimeout(timer);
    };
  }, [minDurationMs, onComplete]);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-between p-8 bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-950 text-white transition-opacity duration-300 ${
        isFadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Top subtle glow light */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-96 h-96 bg-brand-500/20 rounded-full blur-3xl pointer-events-none" />

      {/* Top Spacer */}
      <div className="w-full flex items-center justify-between pt-safe">
        <span className="text-[10px] font-mono tracking-widest text-indigo-400/80 uppercase font-black">
          EXAMLYN CBT ENGINE 2.0
        </span>
        <span className="px-2 py-0.5 rounded-full bg-brand-500/20 border border-brand-500/30 text-brand-300 text-[10px] font-bold">
          ⚡ PRO V2
        </span>
      </div>

      {/* Center Hero Identity */}
      <div className="flex flex-col items-center text-center space-y-5 animate-scale-up">
        <div className="relative">
          {/* Pulsing Aura */}
          <div className="absolute -inset-4 bg-gradient-to-tr from-brand-600 to-indigo-600 rounded-3xl blur-xl opacity-60 animate-pulse" />
          
          <div className="relative h-24 w-24 rounded-3xl bg-gradient-to-tr from-brand-600 via-indigo-600 to-purple-600 flex items-center justify-center text-white shadow-2xl shadow-brand-500/40 border border-white/20">
            <Sparkles className="h-12 w-12 animate-bounce" />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-center gap-2">
            <h1 className="text-3xl font-black tracking-tight text-white">
              Examlyn
            </h1>
            <span className="px-2 py-0.5 rounded-md bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 font-black text-xs tracking-wider shadow-xs">
              PRO
            </span>
          </div>
          <p className="text-xs sm:text-sm text-indigo-200/90 font-medium">
            Government Exam Preparation & Live Arena
          </p>
        </div>

        <div className="flex items-center gap-3 pt-2">
          <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20">
            <ShieldCheck className="h-3.5 w-3.5" /> 100% Real Syllabus
          </span>
          <span className="flex items-center gap-1 text-[11px] font-bold text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded-full border border-amber-500/20">
            <Zap className="h-3.5 w-3.5" /> Real All India Ranks
          </span>
        </div>
      </div>

      {/* Bottom Loading Progress Bar */}
      <div className="w-full max-w-xs space-y-3 pb-safe">
        <div className="w-full h-1.5 bg-slate-800/80 rounded-full overflow-hidden border border-white/10 p-0.5">
          <div
            className="h-full bg-gradient-to-r from-brand-500 via-indigo-400 to-emerald-400 rounded-full transition-all duration-200"
            style={{ width: `${Math.min(progress, 100)}%` }}
          />
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-400 font-medium">
          <span>Loading student arena...</span>
          <span className="font-mono font-bold text-indigo-300">{Math.min(progress, 100)}%</span>
        </div>
      </div>
    </div>
  );
};
