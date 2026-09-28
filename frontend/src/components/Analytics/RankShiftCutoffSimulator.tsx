import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  TrendingUp, 
  Sparkles, 
  Target, 
  Trophy, 
  ArrowUpRight, 
  CheckCircle2, 
  AlertCircle, 
  Sliders, 
  Zap,
  ArrowRight,
  Flame,
  Award
} from 'lucide-react';
import { Card, Badge, Button } from '../ui';
import { formatNumber, triggerHaptic } from '../../lib/utils';

interface RankShiftCutoffSimulatorProps {
  attempt: {
    score: number;
    totalMarks: number;
    accuracy: number;
    allIndiaRank: number;
    totalParticipants: number;
    percentile: number;
    sectionBreakdown?: Array<{
      sectionId?: string;
      sectionName: string;
      score: number;
      maxScore: number;
      accuracy?: number;
    }>;
  };
  expectedCutoffs?: {
    ur: number;
    obc: number;
    sc: number;
    st: number;
    ews: number;
  };
}

export const RankShiftCutoffSimulator: React.FC<RankShiftCutoffSimulatorProps> = ({
  attempt,
  expectedCutoffs = {
    ur: Math.round(attempt.totalMarks * 0.68),
    obc: Math.round(attempt.totalMarks * 0.62),
    ews: Math.round(attempt.totalMarks * 0.60),
    sc: Math.round(attempt.totalMarks * 0.52),
    st: Math.round(attempt.totalMarks * 0.48),
  }
}) => {
  const navigate = useNavigate();
  const [extraMarks, setExtraMarks] = useState<number>(5);
  
  const sections = useMemo(() => {
    return (attempt.sectionBreakdown || []).map(s => s.sectionName);
  }, [attempt.sectionBreakdown]);

  const [selectedSubject, setSelectedSubject] = useState<string>(
    sections.length > 0 ? sections[0] : 'Reasoning & Aptitude'
  );

  // Dynamic simulation calculations
  const simulation = useMemo(() => {
    const currentScore = Number(attempt.score) || 0;
    const totalMarks = Math.max(1, Number(attempt.totalMarks) || 200);
    const simulatedScore = Math.min(totalMarks, currentScore + extraMarks);

    // Score ratio
    const currentRatio = Math.max(0, Math.min(1, currentScore / totalMarks));
    const simulatedRatio = Math.max(0, Math.min(1, simulatedScore / totalMarks));

    // Percentile simulation
    const simulatedPercentile = Number(
      Math.min(99.9, Math.max(attempt.percentile, simulatedRatio * 75 + ((attempt.accuracy + 6) * 0.20) + 5)).toFixed(1)
    );

    // Rank calculation (Standard normal distribution curve approximation)
    const participants = Math.max(100, attempt.totalParticipants || 15000);
    const simulatedRank = Math.max(
      1,
      Math.round(((100 - simulatedPercentile) / 100) * (participants - 1)) + 1
    );

    const rankJump = Math.max(0, attempt.allIndiaRank - simulatedRank);

    // Cutoff status
    const clearsUR = simulatedScore >= expectedCutoffs.ur;
    const clearsOBC = simulatedScore >= expectedCutoffs.obc;
    const clearsEWS = simulatedScore >= expectedCutoffs.ews;
    const clearsSC = simulatedScore >= expectedCutoffs.sc;

    const baseClearsUR = currentScore >= expectedCutoffs.ur;

    return {
      simulatedScore,
      simulatedPercentile,
      simulatedRank,
      rankJump,
      clearsUR,
      clearsOBC,
      clearsEWS,
      clearsSC,
      baseClearsUR
    };
  }, [attempt, extraMarks, expectedCutoffs]);

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    setExtraMarks(val);
    triggerHaptic('light');
  };

  return (
    <Card className="p-5 sm:p-7 space-y-6 border-2 border-indigo-500/30 dark:border-indigo-500/20 bg-gradient-to-br from-white via-indigo-50/20 to-white dark:from-slate-900 dark:via-indigo-950/20 dark:to-slate-900 shadow-md">
      
      {/* ── HEADER ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200/80 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-brand-600 text-white flex items-center justify-center shadow-md shadow-brand-500/20 shrink-0">
            <TrendingUp className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 text-[10px] font-black uppercase tracking-wider">
                AI Growth Engine
              </span>
              <span className="flex items-center gap-1 text-[11px] font-black text-amber-500">
                <Sparkles className="h-3 w-3 fill-current" />
                Live Rank Predictor
              </span>
            </div>
            <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white mt-0.5">
              Rank Shift & Cutoff Simulator
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Simulate the impact of improving marks in your weak areas on your National All-India Rank (AIR).
            </p>
          </div>
        </div>

        {/* Selected Focus Subject Pill */}
        {sections.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
            {sections.slice(0, 4).map((sec) => (
              <button
                key={sec}
                onClick={() => {
                  triggerHaptic('light');
                  setSelectedSubject(sec);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
                  selectedSubject === sec
                    ? 'bg-indigo-600 text-white shadow-xs font-black'
                    : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-indigo-400'
                }`}
              >
                {sec}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ── INTERACTIVE SLIDER ARENA ── */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 space-y-4 shadow-2xs">
        <div className="flex items-center justify-between">
          <label className="text-xs sm:text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Sliders className="h-4 w-4 text-indigo-500" />
            <span>Simulate Extra Marks in <strong className="text-indigo-600 dark:text-indigo-400">{selectedSubject}</strong>:</span>
          </label>
          <div className="px-3 py-1 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-600 dark:text-indigo-400 font-mono font-black text-sm sm:text-base">
            +{extraMarks} Marks
          </div>
        </div>

        {/* Range Input Slider */}
        <input
          type="range"
          min="1"
          max="25"
          step="1"
          value={extraMarks}
          onChange={handleSliderChange}
          className="w-full h-2.5 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-600 focus:outline-hidden"
        />

        <div className="flex items-center justify-between text-[11px] font-bold text-slate-400">
          <span>+1 Mark (Minor Tuning)</span>
          <span>+10 Marks (1-2 Topics Mastered)</span>
          <span>+25 Marks (Major Jump)</span>
        </div>
      </div>

      {/* ── SIMULATION METRICS COMPARISON GRID ── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        
        {/* Score Shift Card */}
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 space-y-1">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
            Projected Score
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
              {simulation.simulatedScore}
            </span>
            <span className="text-xs text-slate-400 font-medium">/ {attempt.totalMarks}</span>
            <span className="ml-auto text-xs font-black text-emerald-600 dark:text-emerald-400 flex items-center">
              <ArrowUpRight className="h-3.5 w-3.5" /> +{extraMarks}
            </span>
          </div>
          <span className="text-[10px] text-slate-500 block">
            Current: {attempt.score} marks
          </span>
        </div>

        {/* National AIR Shift Card */}
        <div className="p-4 rounded-2xl bg-indigo-500/10 dark:bg-indigo-950/40 border border-indigo-500/30 space-y-1">
          <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider block">
            Projected All India Rank
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-black text-indigo-600 dark:text-indigo-400">
              #{formatNumber(simulation.simulatedRank)}
            </span>
            {simulation.rankJump > 0 && (
              <span className="ml-auto px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-[10px] font-black">
                ↑ {formatNumber(simulation.rankJump)} Jump
              </span>
            )}
          </div>
          <span className="text-[10px] text-indigo-400 block">
            Current AIR: #{formatNumber(attempt.allIndiaRank)}
          </span>
        </div>

        {/* Percentile Shift Card */}
        <div className="p-4 rounded-2xl bg-amber-500/10 dark:bg-amber-950/40 border border-amber-500/30 space-y-1">
          <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider block">
            Projected Percentile
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-black text-amber-600 dark:text-amber-400">
              {simulation.simulatedPercentile}%ile
            </span>
            <span className="ml-auto text-xs font-black text-emerald-600 dark:text-emerald-400 flex items-center">
              <ArrowUpRight className="h-3.5 w-3.5" /> +{Number((simulation.simulatedPercentile - attempt.percentile).toFixed(1))}%
            </span>
          </div>
          <span className="text-[10px] text-amber-500 block">
            Current: {attempt.percentile}%ile
          </span>
        </div>

      </div>

      {/* ── CUTOFF BENCHMARK GAUGE ── */}
      <div className="p-4 rounded-2xl bg-slate-900 text-white space-y-3 shadow-md border border-slate-800">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Target className="h-4 w-4 text-emerald-400" />
            <span className="text-xs font-black tracking-tight">Category Cutoff Forecast:</span>
          </div>
          <span className="text-[10px] text-slate-400 font-mono">
            {simulation.clearsUR ? '🟢 General Merit Cleared' : simulation.clearsOBC ? '🟡 OBC/EWS Cleared' : '🔴 Requires Practice'}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className={`p-2.5 rounded-xl border flex items-center justify-between ${
            simulation.clearsUR 
              ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300' 
              : 'bg-slate-800 border-slate-700 text-slate-400'
          }`}>
            <div>
              <span className="text-[10px] font-bold block">UR (General)</span>
              <span className="font-mono font-bold text-white">{expectedCutoffs.ur} Marks</span>
            </div>
            {simulation.clearsUR ? <CheckCircle2 className="h-4 w-4 text-emerald-400" /> : <AlertCircle className="h-4 w-4 text-slate-500" />}
          </div>

          <div className={`p-2.5 rounded-xl border flex items-center justify-between ${
            simulation.clearsOBC 
              ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300' 
              : 'bg-slate-800 border-slate-700 text-slate-400'
          }`}>
            <div>
              <span className="text-[10px] font-bold block">OBC (NCL)</span>
              <span className="font-mono font-bold text-white">{expectedCutoffs.obc} Marks</span>
            </div>
            {simulation.clearsOBC ? <CheckCircle2 className="h-4 w-4 text-emerald-400" /> : <AlertCircle className="h-4 w-4 text-slate-500" />}
          </div>

          <div className={`p-2.5 rounded-xl border flex items-center justify-between ${
            simulation.clearsEWS 
              ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300' 
              : 'bg-slate-800 border-slate-700 text-slate-400'
          }`}>
            <div>
              <span className="text-[10px] font-bold block">EWS</span>
              <span className="font-mono font-bold text-white">{expectedCutoffs.ews} Marks</span>
            </div>
            {simulation.clearsEWS ? <CheckCircle2 className="h-4 w-4 text-emerald-400" /> : <AlertCircle className="h-4 w-4 text-slate-500" />}
          </div>

          <div className={`p-2.5 rounded-xl border flex items-center justify-between ${
            simulation.clearsSC 
              ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300' 
              : 'bg-slate-800 border-slate-700 text-slate-400'
          }`}>
            <div>
              <span className="text-[10px] font-bold block">SC / ST</span>
              <span className="font-mono font-bold text-white">{expectedCutoffs.sc} Marks</span>
            </div>
            {simulation.clearsSC ? <CheckCircle2 className="h-4 w-4 text-emerald-400" /> : <AlertCircle className="h-4 w-4 text-slate-500" />}
          </div>
        </div>

        {/* Motivational Coaching Takeaway */}
        <div className="pt-2 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-slate-300 leading-relaxed">
            💡 <strong>Action Plan:</strong> If you convert just <strong>{Math.ceil(extraMarks / 2)}</strong> wrong questions into correct ones in <strong>{selectedSubject}</strong>, your AIR jumps by <strong>{formatNumber(simulation.rankJump)} positions</strong> into the safe selection zone!
          </p>

          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              triggerHaptic('heavy');
              navigate(`/user/mistakes?subject=${encodeURIComponent(selectedSubject)}`);
            }}
            className="shrink-0 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs py-2 px-4 rounded-xl shadow-sm"
            rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
          >
            Practice Weakness Now
          </Button>
        </div>

      </div>

    </Card>
  );
};
