import React from 'react';

interface HomeHeaderAbstractBackgroundProps {
  className?: string;
}

export const HomeHeaderAbstractBackground: React.FC<HomeHeaderAbstractBackgroundProps> = ({
  className = ''
}) => {
  return (
    <div 
      aria-hidden="true" 
      className={`absolute inset-0 pointer-events-none overflow-hidden select-none z-0 ${className}`}
    >
      {/* ── 1. GRADIENT MESH LIGHTING & SOFT RADIAL PURPLE GLOWS ── */}
      {/* Primary Soft Radial Purple Glow (Anchored Upper Right) */}
      <div 
        className="absolute -top-16 -right-16 w-80 sm:w-96 h-80 sm:h-96 rounded-full blur-3xl opacity-40 dark:opacity-50 pointer-events-none transition-opacity duration-700"
        style={{
          background: 'radial-gradient(circle, rgba(168, 85, 247, 0.28) 0%, rgba(139, 92, 246, 0.14) 45%, rgba(99, 102, 241, 0) 70%)'
        }}
      />

      {/* Secondary Ambient Indigo Mesh Glow (Lower Center-Right) */}
      <div 
        className="absolute -bottom-20 right-1/4 w-64 sm:w-80 h-64 sm:h-80 rounded-full blur-2xl opacity-25 dark:opacity-35 pointer-events-none transition-opacity duration-700"
        style={{
          background: 'radial-gradient(circle, rgba(99, 102, 241, 0.22) 0%, rgba(147, 51, 234, 0.10) 50%, rgba(0, 0, 0, 0) 75%)'
        }}
      />

      {/* Subtle Linear Mesh Lighting Sweep */}
      <div 
        className="absolute inset-0 opacity-30 dark:opacity-40 pointer-events-none"
        style={{
          backgroundImage: 'linear-gradient(115deg, transparent 40%, rgba(168, 85, 247, 0.04) 65%, rgba(99, 102, 241, 0.06) 100%)'
        }}
      />

      {/* ── 2. SUBTLE FLOWING CONTOUR WAVE LINES (RIGHT SIDE TOPOGRAPHY) ── */}
      <svg 
        className="absolute top-0 right-0 h-full w-3/5 sm:w-1/2 max-w-[560px] opacity-25 dark:opacity-35 pointer-events-none transition-opacity duration-700"
        viewBox="0 0 500 200" 
        fill="none" 
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="contourGrad1" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#A855F7" stopOpacity="0.0" />
            <stop offset="40%" stopColor="#A855F7" stopOpacity="0.5" />
            <stop offset="75%" stopColor="#6366F1" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#818CF8" stopOpacity="0.1" />
          </linearGradient>

          <linearGradient id="contourGrad2" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#C084FC" stopOpacity="0.0" />
            <stop offset="50%" stopColor="#9333EA" stopOpacity="0.4" />
            <stop offset="85%" stopColor="#4F46E5" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.0" />
          </linearGradient>

          <linearGradient id="contourGrad3" x1="10%" y1="0%" x2="100%" y2="80%">
            <stop offset="0%" stopColor="#E879F9" stopOpacity="0.0" />
            <stop offset="60%" stopColor="#A855F7" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#4338CA" stopOpacity="0.05" />
          </linearGradient>
        </defs>

        {/* Contour Wave Line 1 */}
        <path 
          d="M 50 190 C 140 160, 220 185, 310 130 C 380 90, 440 60, 500 40" 
          stroke="url(#contourGrad1)" 
          strokeWidth="1.25" 
          strokeDasharray="4 2"
          className="opacity-75"
        />

        {/* Contour Wave Line 2 (Main Flowing Swell) */}
        <path 
          d="M 100 200 C 180 140, 260 155, 340 95 C 410 50, 460 30, 500 15" 
          stroke="url(#contourGrad1)" 
          strokeWidth="1.5" 
        />

        {/* Contour Wave Line 3 */}
        <path 
          d="M 160 200 C 230 125, 310 135, 380 75 C 430 35, 470 15, 500 -5" 
          stroke="url(#contourGrad2)" 
          strokeWidth="1.25" 
        />

        {/* Contour Wave Line 4 */}
        <path 
          d="M 230 200 C 290 120, 360 115, 420 55 C 460 20, 485 5, 500 -20" 
          stroke="url(#contourGrad2)" 
          strokeWidth="1" 
          strokeDasharray="6 3"
          className="opacity-60"
        />

        {/* Contour Wave Line 5 (High Crest Wave) */}
        <path 
          d="M 290 200 C 340 130, 410 100, 460 40 C 480 15, 495 0, 500 -30" 
          stroke="url(#contourGrad3)" 
          strokeWidth="1.2" 
        />

        {/* Contour Wave Line 6 (Subtle Edge Rhythm) */}
        <path 
          d="M 350 200 C 400 145, 450 110, 490 60 C 498 45, 500 35, 500 30" 
          stroke="url(#contourGrad3)" 
          strokeWidth="0.8" 
          className="opacity-40"
        />
      </svg>

      {/* ── 3. MINIMAL FLOATING GLOWING PARTICLES ── */}
      {/* Particle 1 */}
      <div 
        className="absolute right-[8%] top-[22%] w-1.5 h-1.5 rounded-full bg-purple-400 dark:bg-purple-300 opacity-50 dark:opacity-60 blur-[0.5px] animate-pulse" 
        style={{ animationDuration: '3.2s' }}
      />

      {/* Particle 2 */}
      <div 
        className="absolute right-[19%] top-[68%] w-2 h-2 rounded-full bg-indigo-400 dark:bg-indigo-300 opacity-40 dark:opacity-50 blur-[0.6px] animate-pulse" 
        style={{ animationDuration: '4.5s', animationDelay: '1s' }}
      />

      {/* Particle 3 (Micro 4-Point Sparkle) */}
      <svg 
        className="absolute right-[28%] top-[28%] w-3 h-3 text-purple-400/40 dark:text-purple-300/50 animate-pulse" 
        style={{ animationDuration: '3.8s', animationDelay: '0.5s' }}
        viewBox="0 0 24 24" 
        fill="currentColor"
      >
        <path d="M12 0L14.5 9.5L24 12L14.5 14.5L12 24L9.5 14.5L0 12L9.5 9.5L12 0Z" />
      </svg>

      {/* Particle 4 */}
      <div 
        className="absolute right-[36%] top-[55%] w-1 h-1 rounded-full bg-fuchsia-400/50 dark:bg-fuchsia-300/60 blur-[0.3px]" 
      />

      {/* Particle 5 */}
      <div 
        className="absolute right-[14%] top-[45%] w-1.5 h-1.5 rounded-full bg-indigo-300/40 dark:bg-indigo-200/50 blur-[0.4px] animate-pulse" 
        style={{ animationDuration: '5s', animationDelay: '2s' }}
      />

      {/* Particle 6 */}
      <div 
        className="absolute right-[44%] top-[32%] w-1 h-1 rounded-full bg-purple-300/30 dark:bg-purple-200/40" 
      />

      {/* Particle 7 */}
      <div 
        className="absolute right-[5%] top-[78%] w-1.5 h-1.5 rounded-full bg-purple-400/40 dark:bg-purple-300/50 blur-[0.5px]" 
      />
    </div>
  );
};
