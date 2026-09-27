import React, { useState, useEffect } from 'react';
import {
  X,
  Monitor,
  Smartphone,
  CheckCircle2,
  Clock,
  Layers,
  ChevronLeft,
  ChevronRight,
  Bookmark,
  Sparkles,
  HelpCircle,
  Eye,
  AlertCircle
} from 'lucide-react';
import { Button, Badge } from '../../components/ui';
import { CanonicalTestPackage, CanonicalQuestion } from '../../lib/universalJsonAdapter';

interface StudentPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  pkg: CanonicalTestPackage | any;
}

export const StudentExperiencePreviewModal: React.FC<StudentPreviewModalProps> = ({
  isOpen,
  onClose,
  pkg
}) => {
  const [deviceView, setDeviceView] = useState<'desktop' | 'mobile'>('desktop');
  const [activeSectionIdx, setActiveSectionIdx] = useState(0);
  const [activeQuestionIdx, setActiveQuestionIdx] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [markedForReview, setMarkedForReview] = useState<Record<string, boolean>>({});
  const [showExplanation, setShowExplanation] = useState(false);
  const [simulatedSeconds, setSimulatedSeconds] = useState(3600);
  const [previewLang, setPreviewLang] = useState<'en' | 'hi'>('en');

  const sections = pkg?.sections || [];
  const currentSection = sections[activeSectionIdx] || sections[0] || { questions: [] };
  const questions: CanonicalQuestion[] = currentSection.questions || [];
  const currentQ = questions[activeQuestionIdx];

  // Reset indices when package changes
  useEffect(() => {
    if (isOpen) {
      setActiveSectionIdx(0);
      setActiveQuestionIdx(0);
      setSelectedAnswers({});
      setMarkedForReview({});
      setShowExplanation(false);
      const dur = pkg?.testMeta?.durationMinutes || pkg?.durationMinutes || 60;
      setSimulatedSeconds(dur * 60);
    }
  }, [isOpen, pkg]);

  // Simulated countdown clock
  useEffect(() => {
    if (!isOpen) return;
    const timer = setInterval(() => {
      setSimulatedSeconds(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [isOpen]);

  if (!isOpen || !pkg) return null;

  const formatTimer = (secs: number) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    if (h > 0) {
      return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    }
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleSelectOption = (optId: string) => {
    if (!currentQ) return;
    const qKey = `${activeSectionIdx}_${activeQuestionIdx}`;
    setSelectedAnswers(prev => ({
      ...prev,
      [qKey]: optId
    }));
  };

  const handleClearAnswer = () => {
    const qKey = `${activeSectionIdx}_${activeQuestionIdx}`;
    setSelectedAnswers(prev => {
      const next = { ...prev };
      delete next[qKey];
      return next;
    });
  };

  const handleToggleReview = () => {
    const qKey = `${activeSectionIdx}_${activeQuestionIdx}`;
    setMarkedForReview(prev => ({
      ...prev,
      [qKey]: !prev[qKey]
    }));
  };

  const getQuestionPaletteStatus = (secIdx: number, qIdx: number) => {
    const qKey = `${secIdx}_${qIdx}`;
    const isMarked = Boolean(markedForReview[qKey]);
    const isAnswered = Boolean(selectedAnswers[qKey]);

    if (isMarked && isAnswered) return 'marked-answered';
    if (isMarked) return 'marked';
    if (isAnswered) return 'answered';
    if (secIdx === activeSectionIdx && qIdx === activeQuestionIdx) return 'current';
    return 'unvisited';
  };

  const currentQKey = `${activeSectionIdx}_${activeQuestionIdx}`;
  const currentSelectedOpt = selectedAnswers[currentQKey];
  const isCurrentMarked = Boolean(markedForReview[currentQKey]);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex flex-col items-center justify-center p-2 sm:p-4 overflow-hidden">
      {/* Top Controller Bar */}
      <div className="w-full max-w-7xl flex items-center justify-between px-4 py-2.5 bg-slate-900 border border-slate-800 rounded-2xl mb-2 text-xs">
        <div className="flex items-center gap-3">
          <div className="px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 font-bold flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            STUDENT EXPERIENCE PREVIEW
          </div>
          <span className="text-slate-300 font-medium hidden sm:inline truncate max-w-md">
            {pkg.title || pkg.testMeta?.title || 'Mock Test Paper'}
          </span>
        </div>

        {/* Viewport Toggle & Close */}
        <div className="flex items-center gap-2">
          <div className="bg-slate-950 p-0.5 rounded-xl border border-slate-800 flex items-center">
            <button
              onClick={() => setDeviceView('desktop')}
              className={`px-3 py-1 rounded-lg font-bold flex items-center gap-1.5 transition-all ${
                deviceView === 'desktop'
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" /> Desktop
            </button>
            <button
              onClick={() => setDeviceView('mobile')}
              className={`px-3 py-1 rounded-lg font-bold flex items-center gap-1.5 transition-all ${
                deviceView === 'mobile'
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" /> Mobile
            </button>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-all ml-2"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main Viewport Container */}
      <div
        className={`bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col transition-all duration-300 ${
          deviceView === 'desktop'
            ? 'w-full max-w-7xl h-[88vh]'
            : 'w-[400px] h-[86vh] border-4 border-slate-700 rounded-[42px] shadow-[0_0_50px_rgba(0,0,0,0.8)]'
        }`}
      >
        {/* Real Student Exam Header */}
        <div className="bg-slate-950 px-4 py-2.5 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 truncate">
            <div className="w-6 h-6 rounded-md bg-brand-600 flex items-center justify-center text-white font-black text-xs">
              E
            </div>
            <span className="font-bold text-white text-xs truncate">
              {pkg.title || pkg.testMeta?.title}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-900 border border-slate-800 text-amber-400 font-mono text-xs font-bold">
              <Clock className="w-3.5 h-3.5" />
              {formatTimer(simulatedSeconds)}
            </div>

            <Button size="sm" variant="outline" className="text-[11px] h-7 hidden sm:flex">
              Submit Test (Disabled in Preview)
            </Button>
          </div>
        </div>

        {/* Section Switcher Tabs */}
        {sections.length > 1 && (
          <div className="bg-slate-950/80 px-4 py-1.5 border-b border-slate-800 flex items-center gap-2 overflow-x-auto scrollbar-none shrink-0">
            {sections.map((sec: any, sIdx: number) => {
              const secQs = sec.questions || [];
              const isActive = sIdx === activeSectionIdx;
              return (
                <button
                  key={sec.id || sIdx}
                  onClick={() => {
                    setActiveSectionIdx(sIdx);
                    setActiveQuestionIdx(0);
                    setShowExplanation(false);
                  }}
                  className={`px-3 py-1 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-brand-600/20 text-brand-400 border border-brand-500/40'
                      : 'text-slate-400 hover:text-white bg-slate-900/50'
                  }`}
                >
                  <span>{sec.name}</span>
                  <span className="px-1.5 py-0.2 rounded-full bg-slate-800 text-[10px] text-slate-300">
                    {secQs.length}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Test Engine Body: Split Screen on Desktop, Stack on Mobile */}
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
          {/* Left / Center: Question Viewer Area */}
          <div className="flex-1 flex flex-col overflow-y-auto p-4 sm:p-6 bg-slate-900/40 border-r border-slate-800/80">
            {currentQ ? (
              <div className="space-y-5 max-w-3xl">
                {/* Question Meta Bar */}
                <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-white text-sm">
                      Question {activeQuestionIdx + 1}
                    </span>
                    <Badge variant="outline" size="sm" className="text-[10px]">
                      Single Choice
                    </Badge>

                    {/* Bilingual Language Switcher for Questions with Hindi translation */}
                    {Boolean(currentQ.questionTextHi && currentQ.questionTextHi.trim()) && (
                      <div className="flex items-center bg-slate-950 rounded-lg p-0.5 border border-slate-800 ml-2">
                        <button
                          type="button"
                          onClick={() => setPreviewLang('en')}
                          className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all ${
                            previewLang === 'en' ? 'bg-brand-600 text-white' : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          EN
                        </button>
                        <button
                          type="button"
                          onClick={() => setPreviewLang('hi')}
                          className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all ${
                            previewLang === 'hi' ? 'bg-brand-600 text-white' : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          हिंदी
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-3 text-xs">
                    <span className="text-emerald-400 font-bold">
                      +{currentQ.marks || 2} Marks
                    </span>
                    <span className="text-rose-400 font-bold">
                      {Number(currentQ.negativeMarks) === 0 ? '0 Mark (No Negative)' : `-${currentQ.negativeMarks ?? 0.5} Mark`}
                    </span>
                  </div>
                </div>

                {/* Question Text (with optional passage/puzzle markdown) */}
                <div className="text-sm sm:text-base text-slate-100 font-medium leading-relaxed whitespace-pre-wrap">
                  {(previewLang === 'hi' && currentQ.questionTextHi) ? currentQ.questionTextHi : currentQ.questionText}
                </div>

                {/* Options List */}
                <div className="space-y-2.5 pt-2">
                  {(currentQ.options || []).map(opt => {
                    const isSelected = currentSelectedOpt === opt.id;
                    const isRealCorrect = currentQ.correctAnswer === opt.id;
                    const optText = (previewLang === 'hi' && opt.textHi) ? opt.textHi : opt.text;

                    return (
                      <div
                        key={opt.id}
                        onClick={() => handleSelectOption(opt.id)}
                        className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex items-start gap-3 ${
                          isSelected
                            ? 'bg-brand-600/15 border-brand-500 text-white shadow-md'
                            : 'bg-slate-950/60 border-slate-800/80 text-slate-300 hover:border-slate-700 hover:bg-slate-950'
                        } ${showExplanation && isRealCorrect ? 'border-emerald-500 bg-emerald-950/30' : ''}`}
                      >
                        <div
                          className={`w-6 h-6 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 transition-all ${
                            isSelected
                              ? 'bg-brand-600 text-white'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {opt.id}
                        </div>
                        <div className="text-xs sm:text-sm pt-0.5">{optText}</div>
                      </div>
                    );
                  })}
                </div>

                {/* Super Admin Solution Inspector Toggle */}
                <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowExplanation(!showExplanation)}
                    leftIcon={<Eye className="w-3.5 h-3.5 text-amber-400" />}
                    className="text-xs"
                  >
                    {showExplanation ? 'Hide Answer Key & Explanation' : 'Inspect Verified Solution'}
                  </Button>

                  <div className="flex items-center gap-2">
                    {currentSelectedOpt && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleClearAnswer}
                        className="text-xs text-slate-400 hover:text-white"
                      >
                        Clear Response
                      </Button>
                    )}
                    <Button
                      variant={isCurrentMarked ? 'secondary' : 'outline'}
                      size="sm"
                      onClick={handleToggleReview}
                      leftIcon={<Bookmark className="w-3.5 h-3.5" />}
                      className="text-xs"
                    >
                      {isCurrentMarked ? 'Marked for Review' : 'Mark for Review'}
                    </Button>
                  </div>
                </div>

                {/* Solution Reveal Box */}
                {showExplanation && (
                  <div className="p-4 rounded-2xl bg-emerald-950/20 border border-emerald-500/30 space-y-2">
                    <div className="flex items-center gap-2 font-bold text-xs text-emerald-400">
                      <CheckCircle2 className="w-4 h-4" />
                      Correct Option: {currentQ.correctAnswer}
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">
                      {(previewLang === 'hi' && currentQ.explanationHi) ? currentQ.explanationHi : (currentQ.explanation || 'No detailed explanation provided.')}
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center text-slate-500 py-12">No questions available.</div>
            )}
          </div>

          {/* Right / Sidebar: Question Palette & Navigation */}
          <div
            className={`${
              deviceView === 'desktop' ? 'w-80' : 'w-full'
            } bg-slate-950 p-4 flex flex-col shrink-0 border-t md:border-t-0 border-slate-800`}
          >
            {/* Palette Summary Legend */}
            <div className="grid grid-cols-2 gap-2 text-[11px] pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded bg-emerald-600 text-[9px] font-bold text-white flex items-center justify-center">
                  1
                </span>
                <span className="text-slate-400">Answered</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded bg-purple-600 text-[9px] font-bold text-white flex items-center justify-center">
                  1
                </span>
                <span className="text-slate-400">Review</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded bg-slate-800 text-[9px] font-bold text-slate-400 flex items-center justify-center">
                  1
                </span>
                <span className="text-slate-400">Unvisited</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded border border-brand-500 text-[9px] font-bold text-brand-400 flex items-center justify-center">
                  1
                </span>
                <span className="text-slate-400">Current</span>
              </div>
            </div>

            {/* Question Grid */}
            <div className="flex-1 overflow-y-auto py-3">
              <h4 className="text-[11px] font-bold text-slate-400 mb-2 uppercase tracking-wider">
                Question Palette ({questions.length} Questions)
              </h4>

              <div className="grid grid-cols-5 gap-2">
                {questions.map((_, qIdx) => {
                  const status = getQuestionPaletteStatus(activeSectionIdx, qIdx);
                  let bgClass = 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700';

                  if (status === 'answered') {
                    bgClass = 'bg-emerald-600 border-emerald-500 text-white font-bold';
                  } else if (status === 'marked' || status === 'marked-answered') {
                    bgClass = 'bg-purple-600 border-purple-500 text-white font-bold';
                  } else if (status === 'current') {
                    bgClass = 'border-2 border-brand-500 bg-brand-600/20 text-white font-bold';
                  }

                  return (
                    <button
                      key={qIdx}
                      onClick={() => {
                        setActiveQuestionIdx(qIdx);
                        setShowExplanation(false);
                      }}
                      className={`h-9 rounded-xl border text-xs flex items-center justify-center transition-all ${bgClass}`}
                    >
                      {qIdx + 1}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Prev / Next Controls */}
            <div className="pt-3 border-t border-slate-800 flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={activeQuestionIdx === 0}
                onClick={() => {
                  setActiveQuestionIdx(prev => Math.max(0, prev - 1));
                  setShowExplanation(false);
                }}
                leftIcon={<ChevronLeft className="w-4 h-4" />}
                className="flex-1 text-xs"
              >
                Previous
              </Button>

              <Button
                variant="primary"
                size="sm"
                disabled={activeQuestionIdx === questions.length - 1}
                onClick={() => {
                  setActiveQuestionIdx(prev => Math.min(questions.length - 1, prev + 1));
                  setShowExplanation(false);
                }}
                rightIcon={<ChevronRight className="w-4 h-4" />}
                className="flex-1 text-xs"
              >
                Next
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
