import React, { useState, useEffect, useRef } from 'react';
import {
  Bot,
  Sparkles,
  Camera,
  Upload,
  X,
  Send,
  Check,
  RotateCcw,
  BookOpen,
  HelpCircle,
  ChevronRight,
  Lightbulb,
  AlertTriangle,
  CheckCircle2,
  Image as ImageIcon,
  FileText,
  Trash2,
  History,
  RefreshCw,
  ArrowRight,
  Calculator,
  Compass,
  Zap,
  Volume2
} from 'lucide-react';
import { Card } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { MathRenderer } from '../../../components/common/MathRenderer';
import { AudioReadAloudPlayer } from '../../../components/Audio/AudioReadAloudPlayer';
import { assistantApi } from '../../../lib/api';
import { useStore } from '../../../store/useStore';
import { triggerHaptic } from '../../../lib/utils';
import { SeoHead } from '../../../components/seo/SeoHead';

interface StepItem {
  step: number;
  title: string;
  titleHi?: string;
  desc: string;
  descHi?: string;
  math?: string;
}

interface TeacherSolution {
  coreConcept: string;
  coreConceptHi?: string;
  formulaKaTeX?: string;
  steps: StepItem[];
  shortcutTrick: string;
  shortcutTrickHi?: string;
  commonMistake: string;
  commonMistakeHi?: string;
  finalAnswer: string;
}

interface SolvedDoubtData {
  id: string;
  timestamp: string;
  subjectGuru: string;
  guru: {
    name: string;
    title: string;
    avatarBg: string;
    badge: string;
    voiceGreeting?: string;
  };
  scannedText: string;
  solution: TeacherSolution;
  speechText?: string;
  relatedPracticeQuestions: Array<{
    id: string;
    questionText: string;
    questionTextHi?: string;
    options: Array<{ id: string; text: string; textHi?: string }>;
    correctAnswer: string;
    explanation?: string;
    difficulty?: string;
  }>;
}

export const AITeacherScreen: React.FC = () => {
  const { targetGoal, user } = useStore();

  // Active Subject Guru Selection
  const [selectedGuru, setSelectedGuru] = useState<string>('auto');

  // Input states
  const [questionText, setQuestionText] = useState('');
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanStepMessage, setScanStepMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Active Solution state
  const [activeSolution, setActiveSolution] = useState<SolvedDoubtData | null>(null);
  const [solutionLang, setSolutionLang] = useState<'en' | 'hi'>('en');
  const [savedToMistakes, setSavedToMistakes] = useState(false);

  // Practice Question interactive states
  const [practiceAnswers, setPracticeAnswers] = useState<Record<string, string>>({});
  const [revealedExplanations, setRevealedExplanations] = useState<Record<string, boolean>>({});

  // Sample Doubts
  const [sampleDoubts, setSampleDoubts] = useState<Array<{ subject: string; title: string; text: string }>>([]);

  // Recent Doubts History
  const [recentDoubts, setRecentDoubts] = useState<SolvedDoubtData[]>([]);
  const [showHistoryDrawer, setShowHistoryDrawer] = useState(false);

  // File input refs
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const solutionCardRef = useRef<HTMLDivElement | null>(null);

  // Teacher Personas definitions
  const TEACHER_PERSONAS = [
    { id: 'auto', label: 'Auto Guru', icon: '🤖', badge: 'Smart AI Auto-Detect', color: 'from-indigo-600 to-purple-600' },
    { id: 'maths', label: 'Maths Guru', icon: '📐', badge: 'Ramanujan Formula Master', color: 'from-amber-500 to-orange-600' },
    { id: 'science', label: 'Science Guru', icon: '⚡', badge: 'Physics & Chemistry Faculty', color: 'from-emerald-500 to-teal-600' },
    { id: 'reasoning', label: 'Reasoning Master', icon: '🧠', badge: 'Chanakya Logic Specialist', color: 'from-purple-500 to-indigo-600' },
    { id: 'gs', label: 'GS & Polity Guru', icon: '🏛️', badge: 'Constitution & History Mentor', color: 'from-blue-500 to-cyan-600' },
    { id: 'language', label: 'Language Guru', icon: '📖', badge: 'English & Hindi Vyakaran', color: 'from-rose-500 to-pink-600' },
  ];

  // Load sample doubts and stored history on mount
  useEffect(() => {
    assistantApi.getSampleDoubts()
      .then(samples => {
        if (Array.isArray(samples)) setSampleDoubts(samples);
      })
      .catch(() => {});

    try {
      const stored = localStorage.getItem('examlyn_ai_teacher_doubts');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) setRecentDoubts(parsed.slice(0, 10));
      }
    } catch (e) {}
  }, []);

  // Handle Photo selection from camera or file picker
  const handleImageFile = (file: File) => {
    if (!file) return;
    triggerHaptic('light');
    setSelectedImage(file);
    const previewUrl = URL.createObjectURL(file);
    setImagePreview(previewUrl);
    setErrorMessage(null);
  };

  const handleClearImage = () => {
    triggerHaptic('light');
    setSelectedImage(null);
    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
      setImagePreview(null);
    }
  };

  // Submit Doubt to AI Teacher
  const handleSolveDoubt = async () => {
    if (!questionText.trim() && !selectedImage) {
      setErrorMessage('Please either type your doubt or capture a photo of the question.');
      triggerHaptic('heavy');
      return;
    }

    triggerHaptic('medium');
    setIsScanning(true);
    setErrorMessage(null);
    setSavedToMistakes(false);
    setPracticeAnswers({});
    setRevealedExplanations({});

    // Progressive step indicator
    setScanStepMessage('Examlyn OCR is reading question & math symbols...');
    const t1 = setTimeout(() => {
      setScanStepMessage('AI Teacher is identifying governing formulas & syllabus concepts...');
    }, 1200);
    const t2 = setTimeout(() => {
      setScanStepMessage('Formulating step-by-step KaTeX derivation & shortcut tricks...');
    }, 2400);

    try {
      let res: any;
      if (selectedImage) {
        const formData = new FormData();
        formData.append('image', selectedImage);
        if (questionText.trim()) {
          formData.append('questionText', questionText.trim());
        }
        formData.append('subjectGuru', selectedGuru);
        formData.append('examTarget', targetGoal?.examName || '');
        res = await assistantApi.solveDoubt(formData);
      } else {
        res = await assistantApi.solveDoubt({
          questionText: questionText.trim(),
          subjectGuru: selectedGuru,
          examTarget: targetGoal?.examName || ''
        });
      }

      clearTimeout(t1);
      clearTimeout(t2);

      if (res && res.success) {
        const solvedEntry: SolvedDoubtData = {
          id: `doubt_${Date.now()}`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          subjectGuru: res.subjectGuru,
          guru: res.guru,
          scannedText: res.scannedText,
          solution: res.solution,
          speechText: res.speechText,
          relatedPracticeQuestions: res.relatedPracticeQuestions || []
        };

        setActiveSolution(solvedEntry);

        // Update local history
        setRecentDoubts(prev => {
          const updated = [solvedEntry, ...prev.filter(d => d.scannedText !== solvedEntry.scannedText)].slice(0, 10);
          try {
            localStorage.setItem('examlyn_ai_teacher_doubts', JSON.stringify(updated));
          } catch (e) {}
          return updated;
        });

        // Smooth scroll to solution
        setTimeout(() => {
          solutionCardRef.current?.scrollIntoView({ behavior: 'smooth' });
        }, 150);
      } else {
        throw new Error(res?.error || 'Unable to solve doubt. Please ensure the question is clear.');
      }
    } catch (err: any) {
      console.error('Solve doubt error:', err);
      setErrorMessage(err.message || 'AI Teacher server is busy. Please try again or rephrase your question.');
      triggerHaptic('heavy');
    } finally {
      clearTimeout(t1);
      clearTimeout(t2);
      setIsScanning(false);
    }
  };

  // Load a sample question directly
  const handleLoadSample = (sample: { subject: string; text: string }) => {
    triggerHaptic('light');
    setSelectedGuru(sample.subject);
    setQuestionText(sample.text);
    handleClearImage();
    setErrorMessage(null);
  };

  // Re-open past solved doubt
  const handleLoadPastDoubt = (pastDoubt: SolvedDoubtData) => {
    triggerHaptic('light');
    setActiveSolution(pastDoubt);
    setSelectedGuru(pastDoubt.subjectGuru);
    setQuestionText(pastDoubt.scannedText);
    setShowHistoryDrawer(false);
    setTimeout(() => {
      solutionCardRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 150);
  };

  // Handle Practice Option selection
  const handleSelectPracticeOption = (qId: string, optId: string) => {
    triggerHaptic('light');
    setPracticeAnswers(prev => ({ ...prev, [qId]: optId }));
    setRevealedExplanations(prev => ({ ...prev, [qId]: true }));
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 pb-20 pt-3 sm:pt-6 transition-colors">
      <SeoHead
        title="24x7 AI Personal Teacher & Photo Doubt Solver | Examlyn"
        description="Instant step-by-step doubt resolution with KaTeX mathematical formulas, Ramanujan Maths Guru, Science Guru, and real exam practice drills."
      />

      <div className="max-w-6xl mx-auto px-3 sm:px-6 space-y-6">

        {/* ── TOP HERO HEADER ── */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-900 via-indigo-800 to-purple-900 p-5 sm:p-8 text-white shadow-xl">
          <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />
          
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 relative z-10">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/30 text-indigo-200 border border-indigo-400/30 text-[10px] sm:text-xs font-black tracking-wide uppercase flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  100% Free Forever • Zero API Bills
                </span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold text-[10px]">
                  ● Active 24x7
                </span>
              </div>
              
              <h1 className="text-xl sm:text-3xl font-extrabold tracking-tight">
                Examlyn 24x7 AI Personal Teacher Studio
              </h1>
              
              <p className="text-xs sm:text-sm text-indigo-200 max-w-2xl leading-relaxed">
                Snap a photo of any NCERT, textbook or PYQ question, or type your doubt. 
                Your personal AI Guru breaks it down with **KaTeX formulas, step-by-step derivations, and 30-second exam shortcut tricks.**
              </p>
            </div>

            {/* Recent History Button */}
            {recentDoubts.length > 0 && (
              <button
                onClick={() => {
                  triggerHaptic('light');
                  setShowHistoryDrawer(!showHistoryDrawer);
                }}
                className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold text-white transition-all shrink-0"
              >
                <History className="w-4 h-4 text-amber-300" />
                <span>My Past Doubts ({recentDoubts.length})</span>
              </button>
            )}
          </div>

          {/* ── TEACHER PERSONA SELECTOR TABS ── */}
          <div className="mt-6 pt-5 border-t border-indigo-700/50">
            <label className="text-[11px] font-bold text-indigo-300 uppercase tracking-wider block mb-2.5">
              Choose Your Subject Guru:
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              {TEACHER_PERSONAS.map(p => {
                const isActive = selectedGuru === p.id;
                return (
                  <button
                    key={p.id}
                    onClick={() => {
                      triggerHaptic('light');
                      setSelectedGuru(p.id);
                    }}
                    className={`flex items-center gap-2 p-2.5 rounded-2xl text-left transition-all ${
                      isActive
                        ? 'bg-white text-slate-900 shadow-lg scale-102 ring-2 ring-indigo-400 font-bold'
                        : 'bg-indigo-950/60 hover:bg-indigo-900/60 text-indigo-200 border border-indigo-700/40 text-xs'
                    }`}
                  >
                    <span className="text-lg">{p.icon}</span>
                    <div className="truncate">
                      <div className="text-xs font-black truncate">{p.label}</div>
                      <div className={`text-[9px] truncate ${isActive ? 'text-indigo-600' : 'text-indigo-400'}`}>
                        {p.badge}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* ── RECENT DOUBTS DRAWER (Collapsible) ── */}
        {showHistoryDrawer && recentDoubts.length > 0 && (
          <div className="p-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-md space-y-3 animate-in slide-in-from-top-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <History className="w-4 h-4 text-indigo-500" />
                Recently Solved Doubts (Offline Saved)
              </h3>
              <button
                onClick={() => setShowHistoryDrawer(false)}
                className="text-xs text-slate-400 hover:text-slate-600"
              >
                Close
              </button>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {recentDoubts.map(rd => (
                <div
                  key={rd.id}
                  onClick={() => handleLoadPastDoubt(rd)}
                  className="p-3 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-indigo-500/50 bg-slate-50 dark:bg-slate-950/60 cursor-pointer transition-all hover:shadow-xs group"
                >
                  <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
                    <span className="font-bold text-indigo-600 dark:text-indigo-400">{rd.guru.name}</span>
                    <span>{rd.timestamp}</span>
                  </div>
                  <p className="text-xs font-medium text-slate-800 dark:text-slate-200 line-clamp-2">
                    {rd.scannedText}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── WORKSPACE GRID: INPUT COMPONENT (LEFT) & TEACHER SOLUTION (RIGHT) ── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

          {/* LEFT SECTION: DOUBT INGESTION BOX (5 Cols on Desktop) */}
          <div className="lg:col-span-5 space-y-4">
            <Card className="p-5 space-y-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <HelpCircle className="w-4 h-4 text-indigo-500" />
                  Submit Your Doubt
                </span>
                <span className="text-[11px] font-mono text-slate-400">
                  Target: {targetGoal?.examName || 'Board / Govt Exam'}
                </span>
              </div>

              {/* Photo Upload / Camera Zone */}
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  {/* Camera Snap Button (Direct Phone Camera) */}
                  <button
                    onClick={() => {
                      triggerHaptic('light');
                      cameraInputRef.current?.click();
                    }}
                    className="flex flex-col items-center justify-center gap-1.5 p-3.5 rounded-2xl border-2 border-dashed border-indigo-400/40 hover:border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/20 text-indigo-700 dark:text-indigo-300 font-bold text-xs transition-all active:scale-98 cursor-pointer"
                  >
                    <Camera className="w-5 h-5 text-indigo-600 dark:text-indigo-400 animate-pulse" />
                    <span>📷 Snap Photo</span>
                    <span className="text-[10px] text-indigo-500 font-normal">Use Phone Camera</span>
                  </button>
                  <input
                    ref={cameraInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files?.[0]) handleImageFile(e.target.files[0]);
                    }}
                  />

                  {/* Gallery / File Picker */}
                  <button
                    onClick={() => {
                      triggerHaptic('light');
                      fileInputRef.current?.click();
                    }}
                    className="flex flex-col items-center justify-center gap-1.5 p-3.5 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-indigo-500 bg-slate-50 dark:bg-slate-800/40 text-slate-700 dark:text-slate-300 font-bold text-xs transition-all active:scale-98 cursor-pointer"
                  >
                    <Upload className="w-5 h-5 text-slate-500" />
                    <span>📁 Upload Image</span>
                    <span className="text-[10px] text-slate-400 font-normal">Gallery / Screenshot</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files?.[0]) handleImageFile(e.target.files[0]);
                    }}
                  />
                </div>

                {/* Image Preview Box (if selected) */}
                {imagePreview && (
                  <div className="relative p-2 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3 animate-in fade-in-50">
                    <div className="flex items-center gap-2.5 overflow-hidden">
                      <img
                        src={imagePreview}
                        alt="Question preview"
                        className="w-12 h-12 object-cover rounded-xl border border-slate-300 dark:border-slate-600 shrink-0"
                      />
                      <div className="truncate">
                        <div className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                          {selectedImage?.name || 'Captured Photo'}
                        </div>
                        <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
                          ✓ Ready for Tesseract OCR extraction
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={handleClearImage}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                      title="Remove image"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              {/* Text Area for Typing / Editing Question */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between">
                  <span>Type or Paste Question:</span>
                  <span className="text-[10px] text-slate-400 font-mono">
                    {questionText.length} characters
                  </span>
                </label>
                <textarea
                  rows={5}
                  value={questionText}
                  onChange={(e) => setQuestionText(e.target.value)}
                  placeholder="e.g. Find roots of 2x^2 - 4x + 3 = 0, or paste any physics / reasoning question with options A, B, C, D..."
                  className="w-full p-3 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 leading-relaxed font-sans"
                />
              </div>

              {/* Error Message */}
              {errorMessage && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-rose-500" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Submit Button */}
              <Button
                variant="primary"
                onClick={handleSolveDoubt}
                disabled={isScanning || (!questionText.trim() && !selectedImage)}
                className="w-full justify-center py-3.5 rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-extrabold text-sm shadow-md shadow-indigo-600/30 active:scale-98 transition-all"
                leftIcon={isScanning ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Bot className="w-4 h-4" />}
              >
                {isScanning ? 'AI Guru is Solving...' : 'Solve Doubt with AI Guru'}
              </Button>

              {/* Progressive Scanning Feedback */}
              {isScanning && (
                <div className="p-3 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 space-y-2 text-center animate-pulse">
                  <div className="text-xs font-bold text-indigo-900 dark:text-indigo-300">
                    {scanStepMessage}
                  </div>
                  <div className="w-full bg-indigo-200 dark:bg-indigo-900 h-1.5 rounded-full overflow-hidden">
                    <div className="bg-indigo-600 h-full rounded-full animate-indeterminate" />
                  </div>
                </div>
              )}

              {/* 1-Click Sample Doubt Chips */}
              {sampleDoubts.length > 0 && (
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                  <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                    ⚡ Try 1-Click High-Yield Questions:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {sampleDoubts.map((s, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleLoadSample(s)}
                        className="px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-950/60 dark:hover:text-indigo-300 text-slate-700 dark:text-slate-300 text-[11px] font-medium transition-colors border border-slate-200 dark:border-slate-700 text-left truncate max-w-full"
                      >
                        {s.title}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          </div>

          {/* RIGHT SECTION: AI TEACHER SOLUTION DISPLAY (7 Cols on Desktop) */}
          <div ref={solutionCardRef} className="lg:col-span-7 space-y-4">
            {activeSolution ? (
              <div className="space-y-4 animate-in fade-in-50 duration-200">
                
                {/* ── TEACHER GREETING & PERSONA BANNER ── */}
                <div className={`p-4 rounded-3xl bg-gradient-to-r ${activeSolution.guru.avatarBg} text-white shadow-md flex items-center justify-between gap-3`}>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center font-black text-xl shrink-0">
                      👨‍🏫
                    </div>
                    <div>
                      <h4 className="text-sm font-extrabold tracking-tight">
                        {activeSolution.guru.name}
                      </h4>
                      <p className="text-[11px] text-white/80">
                        {activeSolution.guru.title}
                      </p>
                    </div>
                  </div>

                  {/* Bilingual Toggle (EN / HI) */}
                  <div className="flex items-center gap-1 bg-black/20 p-1 rounded-xl text-xs font-bold shrink-0">
                    <button
                      onClick={() => {
                        triggerHaptic('light');
                        setSolutionLang('en');
                      }}
                      className={`px-2 py-0.5 rounded-lg transition-all ${
                        solutionLang === 'en' ? 'bg-white text-slate-900 shadow-xs' : 'text-white/70'
                      }`}
                    >
                      English
                    </button>
                    <button
                      onClick={() => {
                        triggerHaptic('light');
                        setSolutionLang('hi');
                      }}
                      className={`px-2 py-0.5 rounded-lg transition-all ${
                        solutionLang === 'hi' ? 'bg-white text-slate-900 shadow-xs' : 'text-white/70'
                      }`}
                    >
                      हिंदी
                    </button>
                  </div>
                </div>

                {/* ── SCANNED QUESTION CONFIRMATION BOX ── */}
                <Card className="p-4 sm:p-5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2">
                  <div className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                    Identified Question Prompt:
                  </div>
                  <div className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 leading-relaxed">
                    <MathRenderer text={activeSolution.scannedText} renderMarkdown={true} />
                  </div>
                </Card>

                {/* ── CORE CONCEPT & FORMULA CARD ── */}
                <Card className="p-5 border border-amber-300 dark:border-amber-900/60 bg-gradient-to-br from-amber-50/50 via-white to-orange-50/30 dark:from-slate-900 dark:via-slate-900 dark:to-amber-950/20 space-y-3 shadow-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black uppercase tracking-wider text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                      <Lightbulb className="w-4 h-4 text-amber-500" />
                      Core Concept & Governing Identity:
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-700 dark:text-amber-300 text-[10px] font-bold">
                      Standard Syllabus
                    </span>
                  </div>

                  <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                    <MathRenderer
                      text={
                        solutionLang === 'hi' && activeSolution.solution.coreConceptHi
                          ? activeSolution.solution.coreConceptHi
                          : activeSolution.solution.coreConcept
                      }
                      renderMarkdown={true}
                    />
                  </div>

                  {activeSolution.solution.formulaKaTeX && (
                    <div className="p-3 rounded-2xl bg-amber-100/60 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/80 text-center font-mono overflow-x-auto text-xs sm:text-sm text-slate-900 dark:text-amber-200">
                      <MathRenderer text={`$$${activeSolution.solution.formulaKaTeX}$$`} />
                    </div>
                  )}
                </Card>

                {/* ── STEP-BY-STEP DERIVATION CARDS ── */}
                <div className="space-y-3">
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-indigo-500" />
                    Step-by-Step Pedagogical Walkthrough:
                  </h4>

                  {activeSolution.solution.steps.map((st) => (
                    <Card
                      key={st.step}
                      className="p-4 sm:p-5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2 relative overflow-hidden"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="w-6 h-6 rounded-lg bg-indigo-600 text-white font-mono font-bold text-xs flex items-center justify-center shrink-0">
                          {st.step}
                        </span>
                        <h5 className="font-extrabold text-xs sm:text-sm text-slate-900 dark:text-white">
                          {solutionLang === 'hi' && st.titleHi ? st.titleHi : st.title}
                        </h5>
                      </div>

                      <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 pl-8 leading-relaxed">
                        <MathRenderer
                          text={solutionLang === 'hi' && st.descHi ? st.descHi : st.desc}
                          renderMarkdown={true}
                        />
                      </div>

                      {st.math && (
                        <div className="ml-8 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono text-xs overflow-x-auto text-indigo-700 dark:text-indigo-300">
                          <MathRenderer text={`$${st.math}$`} />
                        </div>
                      )}
                    </Card>
                  ))}
                </div>

                {/* ── EXAM SHORTCUT TRICK ("EXAMLYN PRO TIP") ── */}
                {activeSolution.solution.shortcutTrick && (
                  <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-amber-500/10 via-orange-500/10 to-amber-500/10 border border-amber-500/30 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-amber-600 dark:text-amber-400">
                      <Zap className="w-4 h-4 text-amber-500 fill-amber-500" />
                      Examlyn 30-Second Shortcut Trick:
                    </div>
                    <div className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed font-medium">
                      <MathRenderer
                        text={
                          solutionLang === 'hi' && activeSolution.solution.shortcutTrickHi
                            ? activeSolution.solution.shortcutTrickHi
                            : activeSolution.solution.shortcutTrick
                        }
                        renderMarkdown={true}
                      />
                    </div>
                  </div>
                )}

                {/* ── COMMON MISTAKE TRAP WARNING ── */}
                {activeSolution.solution.commonMistake && (
                  <div className="p-4 rounded-2xl bg-rose-50/80 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-rose-700 dark:text-rose-400">
                      <AlertTriangle className="w-4 h-4 text-rose-500" />
                      Exam Trap & Silly Mistake to Avoid:
                    </div>
                    <div className="text-xs text-rose-900 dark:text-rose-200 leading-relaxed">
                      <MathRenderer
                        text={
                          solutionLang === 'hi' && activeSolution.solution.commonMistakeHi
                            ? activeSolution.solution.commonMistakeHi
                            : activeSolution.solution.commonMistake
                        }
                        renderMarkdown={true}
                      />
                    </div>
                  </div>
                )}

                {/* ── ACTION CONTROLS (AUDIO PLAYER, MISTAKE VAULT, RESET) ── */}
                <Card className="p-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    {/* Audio Read Aloud */}
                    {activeSolution.speechText && (
                      <AudioReadAloudPlayer
                        compact
                        textToRead={activeSolution.speechText}
                        language={solutionLang}
                      />
                    )}

                    {/* Save to Mistake Vault */}
                    <button
                      onClick={() => {
                        triggerHaptic('medium');
                        setSavedToMistakes(true);
                      }}
                      disabled={savedToMistakes}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all ${
                        savedToMistakes
                          ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                          : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs'
                      }`}
                    >
                      {savedToMistakes ? (
                        <>
                          <Check className="w-3.5 h-3.5" /> Saved in Mistake Vault
                        </>
                      ) : (
                        <>
                          <RotateCcw className="w-3.5 h-3.5" /> Save to Mistake Vault
                        </>
                      )}
                    </button>
                  </div>

                  <button
                    onClick={() => {
                      triggerHaptic('light');
                      setQuestionText('');
                      handleClearImage();
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 transition-colors"
                  >
                    Solve Another Doubt
                  </button>
                </Card>

                {/* ── 3 RELATED PRACTICE QUESTIONS (FROM REAL MONGODB DATABASE) ── */}
                {activeSolution.relatedPracticeQuestions.length > 0 && (
                  <div className="space-y-3 pt-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                        <BookOpen className="w-4 h-4 text-brand-500" />
                        Live Practice: 3 Similar Questions (From Examlyn Question Bank)
                      </h4>
                      <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
                        Test Your Understanding
                      </span>
                    </div>

                    <div className="space-y-3">
                      {activeSolution.relatedPracticeQuestions.map((pq, pqIdx) => {
                        const selectedOpt = practiceAnswers[pq.id];
                        const isRevealed = revealedExplanations[pq.id];

                        return (
                          <Card
                            key={pq.id}
                            className="p-4 sm:p-5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-[10px]">
                                Q{pqIdx + 1} • {pq.difficulty?.toUpperCase()}
                              </span>
                              {selectedOpt && (
                                <span
                                  className={`px-2 py-0.5 rounded-md text-[10px] font-black ${
                                    selectedOpt === pq.correctAnswer
                                      ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                                      : 'bg-rose-500/20 text-rose-600 dark:text-rose-400'
                                  }`}
                                >
                                  {selectedOpt === pq.correctAnswer ? '✓ Correct Answer' : '✗ Incorrect Attempt'}
                                </span>
                              )}
                            </div>

                            <div className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 leading-relaxed">
                              <MathRenderer
                                text={
                                  solutionLang === 'hi' && pq.questionTextHi
                                    ? pq.questionTextHi
                                    : pq.questionText
                                }
                              />
                            </div>

                            {/* Options Grid */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {pq.options.map((opt) => {
                                const isChosen = selectedOpt === opt.id;
                                const isCorrect = opt.id === pq.correctAnswer;
                                let optStyle = 'border-slate-200 dark:border-slate-800 hover:border-indigo-400 bg-slate-50 dark:bg-slate-950/60 text-slate-800 dark:text-slate-200';
                                
                                if (isRevealed) {
                                  if (isCorrect) {
                                    optStyle = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-bold';
                                  } else if (isChosen && !isCorrect) {
                                    optStyle = 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200 line-through';
                                  }
                                }

                                return (
                                  <button
                                    key={opt.id}
                                    onClick={() => handleSelectPracticeOption(pq.id, opt.id)}
                                    className={`p-2.5 rounded-xl border text-left text-xs transition-all flex items-center gap-2 cursor-pointer ${optStyle}`}
                                  >
                                    <span className="w-5 h-5 rounded-md bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-mono font-bold text-[10px] flex items-center justify-center shrink-0">
                                      {opt.id}
                                    </span>
                                    <span className="truncate">
                                      <MathRenderer
                                        text={solutionLang === 'hi' && opt.textHi ? opt.textHi : opt.text}
                                        inline
                                      />
                                    </span>
                                  </button>
                                );
                              })}
                            </div>

                            {/* Revealed Explanation */}
                            {isRevealed && pq.explanation && (
                              <div className="p-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 text-xs text-indigo-950 dark:text-indigo-200 leading-relaxed font-sans">
                                <strong>Explanation:</strong> <MathRenderer text={pq.explanation} />
                              </div>
                            )}
                          </Card>
                        );
                      })}
                    </div>
                  </div>
                )}

              </div>
            ) : (
              /* Empty Placeholder Studio View */
              <Card className="p-8 sm:p-12 text-center space-y-4 border border-dashed border-slate-300 dark:border-slate-800 bg-white/60 dark:bg-slate-900/60">
                <div className="w-16 h-16 rounded-3xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto text-3xl">
                  👨‍🏫
                </div>
                <div className="space-y-1">
                  <h3 className="text-base sm:text-lg font-extrabold text-slate-800 dark:text-slate-200">
                    Your Personal AI Teacher is Ready
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
                    Upload a question photo or type your doubt on the left. The AI Teacher will break down the problem with formula derivations, shortcut tricks, and similar practice questions.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] text-slate-400">
                  <span>✓ 100% Free Forever</span>
                  <span>•</span>
                  <span>✓ KaTeX Math Equations</span>
                  <span>•</span>
                  <span>✓ Hindi & English Support</span>
                </div>
              </Card>
            )}
          </div>

        </div>

      </div>
    </div>
  );
};

export default AITeacherScreen;
