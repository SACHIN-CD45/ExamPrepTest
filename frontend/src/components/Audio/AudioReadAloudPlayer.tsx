import React, { useState, useEffect, useRef } from 'react';
import { Volume2, VolumeX, Play, Pause, RotateCcw, FastForward, Sparkles, Radio } from 'lucide-react';
import { triggerHaptic } from '../../lib/utils';

interface AudioReadAloudProps {
  title?: string;
  textToRead: string;
  textToReadHi?: string;
  language?: 'en' | 'hi';
  compact?: boolean;
}

export const AudioReadAloudPlayer: React.FC<AudioReadAloudProps> = ({
  title = 'Audio Read-Aloud Mode',
  textToRead,
  textToReadHi,
  language = 'en',
  compact = false
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [speed, setSpeed] = useState<number>(1.0);
  const [currentLang, setCurrentLang] = useState<'en' | 'hi'>(language);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  const activeText = currentLang === 'hi' && textToReadHi ? textToReadHi : textToRead;

  // Clean text from Markdown tags or bullets for smooth speech
  const cleanSpeechText = (raw: string) => {
    return raw
      .replace(/[#*_`~>[\]()]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  };

  const handlePlay = () => {
    triggerHaptic('medium');
    if (!('speechSynthesis' in window)) {
      alert('Speech synthesis audio is not supported on this browser.');
      return;
    }

    if (isPaused) {
      window.speechSynthesis.resume();
      setIsPaused(false);
      setIsPlaying(true);
      return;
    }

    window.speechSynthesis.cancel();

    const cleanText = cleanSpeechText(activeText);
    if (!cleanText) return;

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utteranceRef.current = utterance;

    // Resolve Best Indian / Hindi / English Voice
    const voices = window.speechSynthesis.getVoices();
    if (currentLang === 'hi') {
      const hiVoice = voices.find(v => v.lang.includes('hi') || v.lang.includes('IN'));
      if (hiVoice) utterance.voice = hiVoice;
      utterance.lang = 'hi-IN';
    } else {
      const enVoice = voices.find(v => v.lang.includes('en-IN') || v.name.includes('India')) || voices.find(v => v.lang.includes('en'));
      if (enVoice) utterance.voice = enVoice;
      utterance.lang = 'en-IN';
    }

    utterance.rate = speed;
    utterance.pitch = 1.0;

    utterance.onend = () => {
      setIsPlaying(false);
      setIsPaused(false);
    };

    utterance.onerror = () => {
      setIsPlaying(false);
      setIsPaused(false);
    };

    window.speechSynthesis.speak(utterance);
    setIsPlaying(true);
    setIsPaused(false);
  };

  const handlePause = () => {
    triggerHaptic('light');
    if (window.speechSynthesis.speaking) {
      window.speechSynthesis.pause();
      setIsPaused(true);
      setIsPlaying(false);
    }
  };

  const handleStop = () => {
    triggerHaptic('light');
    window.speechSynthesis.cancel();
    setIsPlaying(false);
    setIsPaused(false);
  };

  const toggleSpeed = () => {
    triggerHaptic('light');
    const speeds = [1.0, 1.25, 1.5, 2.0];
    const nextIdx = (speeds.indexOf(speed) + 1) % speeds.length;
    const nextSpeed = speeds[nextIdx];
    setSpeed(nextSpeed);

    if (isPlaying) {
      handleStop();
      setTimeout(handlePlay, 100);
    }
  };

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  if (compact) {
    return (
      <div className="inline-flex items-center gap-1.5 p-1 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200/80 dark:border-indigo-800/60 text-xs font-bold">
        <button
          onClick={isPlaying ? handlePause : handlePlay}
          className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white flex items-center gap-1 text-[11px] font-extrabold shadow-2xs transition-all"
        >
          {isPlaying ? <Pause className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
          <span>{isPlaying ? 'Pause Audio' : 'Listen 🎙️'}</span>
        </button>

        {isPlaying && (
          <button
            onClick={toggleSpeed}
            className="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800 text-[10px] font-mono font-bold text-indigo-600"
          >
            {speed}x
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="p-3.5 sm:p-4 rounded-2xl bg-gradient-to-r from-indigo-900 via-brand-950 to-slate-900 text-white border border-indigo-700/40 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      
      {/* Title & Live Soundwave */}
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-brand-500/20 border border-brand-400/30 flex items-center justify-center text-brand-300 shrink-0">
          {isPlaying ? <Radio className="h-5 w-5 animate-pulse text-rose-400" /> : <Volume2 className="h-5 w-5 text-indigo-300" />}
        </div>

        <div className="space-y-0.5 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black uppercase tracking-wider text-brand-300 px-1.5 py-0.2 rounded bg-brand-500/20">
              🎙️ Audio Read-Aloud
            </span>
            {isPlaying && (
              <div className="flex items-center gap-0.5">
                <span className="h-2 w-0.5 bg-emerald-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="h-3.5 w-0.5 bg-emerald-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="h-2.5 w-0.5 bg-emerald-400 animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            )}
          </div>
          <p className="text-xs font-bold text-slate-200 truncate">
            {title} • On-The-Go Commute Revision
          </p>
        </div>
      </div>

      {/* Audio Controls */}
      <div className="flex items-center gap-2 self-end sm:self-auto flex-wrap">
        
        {/* Language Switch */}
        <button
          onClick={() => {
            triggerHaptic('light');
            setCurrentLang(prev => prev === 'en' ? 'hi' : 'en');
            if (isPlaying) {
              handleStop();
            }
          }}
          className="px-2.5 py-1 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-[11px] font-bold text-slate-200"
        >
          {currentLang === 'hi' ? '🇮🇳 हिन्दी' : '🇬🇧 English'}
        </button>

        {/* Speed Toggle */}
        <button
          onClick={toggleSpeed}
          className="px-2.5 py-1 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-[11px] font-mono font-bold text-amber-300"
        >
          {speed}x
        </button>

        {/* Play/Pause Button */}
        <button
          onClick={isPlaying ? handlePause : handlePlay}
          className="px-4 py-1.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-md transition-all active:scale-95"
        >
          {isPlaying ? (
            <>
              <Pause className="h-3.5 w-3.5" /> Pause
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5 fill-current" /> {isPaused ? 'Resume' : 'Play Audio'}
            </>
          )}
        </button>

        {/* Stop Button */}
        {(isPlaying || isPaused) && (
          <button
            onClick={handleStop}
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 text-xs"
            title="Stop Audio"
          >
            <VolumeX className="h-4 w-4" />
          </button>
        )}

      </div>

    </div>
  );
};
