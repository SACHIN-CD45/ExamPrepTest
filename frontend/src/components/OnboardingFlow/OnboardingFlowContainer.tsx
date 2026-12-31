import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import { 
  Sparkles, 
  X, 
  CheckCircle2, 
  ShieldCheck, 
  Trophy, 
  Zap, 
  Layers,
  ArrowRight
} from 'lucide-react';
import { useStore } from '../../store/useStore';
import { SplashScreen } from './SplashScreen';
import { WelcomeStep } from './WelcomeStep';
import { ChooseGoalStep } from './ChooseGoalStep';
import { SelectExamStep } from './SelectExamStep';
import { PersonalizeStep } from './PersonalizeStep';
import { NotificationStep } from './NotificationStep';
import { ReadyToGoStep } from './ReadyToGoStep';
import { triggerHaptic } from '../../lib/utils';

interface OnboardingFlowContainerProps {
  isOpen: boolean;
  onComplete: () => void;
}

export const OnboardingFlowContainer: React.FC<OnboardingFlowContainerProps> = ({
  isOpen,
  onComplete
}) => {
  const { user, setUser } = useStore();
  // 1: Splash, 2: Welcome, 3: Goal, 4: Exam, 5: Personalize, 6: Alerts, 7: Ready
  const [currentStep, setCurrentStep] = useState<number>(2);

  // Form State (populated live from SuperAdmin active categories/exams)
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedExam, setSelectedExam] = useState<string>('');
  const [qualification, setQualification] = useState<string>('Graduate');
  const [stateName, setStateName] = useState<string>('Uttar Pradesh');
  const [dailyGoal, setDailyGoal] = useState<string>('1 hour');

  if (!isOpen) return null;

  const handleFinish = () => {
    triggerHaptic('medium');
    localStorage.setItem('examlyn_onboarding_completed', 'true');
    sessionStorage.setItem('examlyn_flow_session_done', 'true');
    setUser({
      targetExams: [selectedExam, ...selectedCategories.filter(c => c !== selectedExam)],
      qualification,
      selectedState: stateName
    });
    onComplete();
  };

  const handleSkipDirectly = () => {
    triggerHaptic('light');
    localStorage.setItem('examlyn_onboarding_completed', 'true');
    sessionStorage.setItem('examlyn_flow_session_done', 'true');
    onComplete();
  };

  const handleTriggerConfetti = () => {
    try {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 }
      });
    } catch {
      // Ignored if canvas not ready
    }
  };

  const stepLabels = [
    { num: 2, label: 'Platform Intro' },
    { num: 3, label: 'Choose Domain' },
    { num: 4, label: 'Target Exam' },
    { num: 5, label: 'Personalize' },
    { num: 6, label: 'Exam Alerts' },
    { num: 7, label: 'Ready to Practice' }
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-0 sm:p-4 md:p-6 overflow-y-auto animate-fade-in select-none">
      
      {/* ── ENTERPRISE ADAPTIVE CARD (Full on Mobile, Dual-Column Card on Desktop) ── */}
      <div className="relative w-full max-w-4xl min-h-screen sm:min-h-[580px] sm:max-h-[92vh] bg-white dark:bg-slate-900 sm:rounded-3xl shadow-2xl border-0 sm:border border-slate-200/80 dark:border-slate-800 flex flex-col md:flex-row overflow-hidden">
        
        {/* ── LEFT ENTERPRISE BRANDING & ROADMAP PANEL (Desktop >= 768px) ── */}
        <div className="hidden md:flex md:w-[35%] p-7 bg-gradient-to-br from-[#0c0e2a] via-[#141747] to-[#090a1f] text-white flex-col justify-between relative overflow-hidden border-r border-brand-500/20 shrink-0">
          {/* Ambient Glow */}
          <div className="absolute -top-16 -left-16 w-48 h-48 bg-brand-500/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-16 -right-16 w-48 h-48 bg-purple-500/20 rounded-full blur-3xl pointer-events-none" />

          {/* Top Brand Tag */}
          <div className="space-y-2 relative z-10">
            <div className="flex items-center gap-2">
              <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-brand-500 to-brand-600 flex items-center justify-center text-white font-black text-lg shadow-md shadow-brand-500/30">
                ES
              </div>
              <div>
                <h2 className="text-base font-black tracking-tight text-white leading-tight">
                  Examlyn
                </h2>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-brand-300">
                  Enterprise CBT Suite
                </span>
              </div>
            </div>
            <p className="text-xs text-brand-200/80 leading-relaxed pt-2">
              India's premier computer-based test prep standard with verified official blueprint patterns.
            </p>
          </div>

          {/* Center Visual Progress Stepper */}
          <div className="space-y-3.5 my-6 relative z-10">
            <p className="text-[10px] font-black uppercase tracking-wider text-brand-300/80">
              Personalization Progress
            </p>
            <div className="space-y-2.5">
              {stepLabels.map((s) => {
                const isPassed = currentStep > s.num;
                const isCurrent = currentStep === s.num;

                return (
                  <div key={s.num} className="flex items-center gap-3 text-xs font-semibold">
                    <div
                      className={`h-6 w-6 rounded-full flex items-center justify-center text-[10px] font-bold transition-all shrink-0 ${
                        isPassed
                          ? 'bg-emerald-500 text-slate-950 font-black shadow-xs'
                          : isCurrent
                          ? 'bg-brand-500 text-white font-black ring-4 ring-brand-500/30'
                          : 'bg-white/10 text-slate-400'
                      }`}
                    >
                      {isPassed ? '✓' : s.num - 1}
                    </div>
                    <span
                      className={`transition-colors ${
                        isCurrent
                          ? 'text-white font-black text-sm'
                          : isPassed
                          ? 'text-emerald-300 font-bold'
                          : 'text-slate-400'
                      }`}
                    >
                      {s.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bottom Security / Trust Metrics */}
          <div className="p-3 rounded-2xl bg-white/5 border border-white/10 space-y-1 relative z-10">
            <div className="flex items-center gap-1.5 text-xs font-black text-amber-300">
              <Trophy className="h-3.5 w-3.5" />
              <span>National Benchmarking</span>
            </div>
            <p className="text-[11px] text-brand-200/70">
              500+ Official Mock Series • Real AIR Percentiles • 100% Free Guest Mode
            </p>
          </div>
        </div>

        {/* ── RIGHT INTERACTIVE QUESTIONNAIRE & STEP CONTAINER (All Screens) ── */}
        <div className="flex-1 flex flex-col justify-between bg-white dark:bg-slate-900 relative overflow-y-auto">
          
          {/* Top Floating Action Bar */}
          <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800/80 shrink-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 border border-brand-200/50 dark:border-brand-900/40">
                Step {Math.max(1, currentStep - 1)} of 6
              </span>
            </div>

            <button
              type="button"
              onClick={handleSkipDirectly}
              className="px-3 py-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold text-slate-500 hover:text-slate-900 dark:hover:text-white transition-all flex items-center gap-1 cursor-pointer"
            >
              <span>Skip to Dashboard</span>
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* ── STEP CONTENT SWITCHER ── */}
          <div className="flex-1 flex flex-col p-4 sm:p-6 lg:p-8">
            {/* STEP 1 / 2: WELCOME */}
            {currentStep <= 2 && (
              <WelcomeStep onNext={() => setCurrentStep(3)} />
            )}

            {/* STEP 3: CHOOSE GOAL CATEGORIES */}
            {currentStep === 3 && (
              <ChooseGoalStep
                selectedCategories={selectedCategories}
                onSelectCategories={setSelectedCategories}
                onNext={() => setCurrentStep(4)}
              />
            )}

            {/* STEP 4: SELECT TARGET EXAM */}
            {currentStep === 4 && (
              <SelectExamStep
                selectedExam={selectedExam}
                onSelectExam={setSelectedExam}
                onNext={() => setCurrentStep(5)}
                onBack={() => setCurrentStep(3)}
                onSkip={() => setCurrentStep(5)}
              />
            )}

            {/* STEP 5: PERSONALIZE PREPARATION */}
            {currentStep === 5 && (
              <PersonalizeStep
                qualification={qualification}
                stateName={stateName}
                dailyGoal={dailyGoal}
                onUpdate={(data) => {
                  if (data.qualification) setQualification(data.qualification);
                  if (data.stateName) setStateName(data.stateName);
                  if (data.dailyGoal) setDailyGoal(data.dailyGoal);
                }}
                onNext={() => setCurrentStep(6)}
                onBack={() => setCurrentStep(4)}
                onSkip={() => setCurrentStep(6)}
              />
            )}

            {/* STEP 6: NOTIFICATIONS */}
            {currentStep === 6 && (
              <NotificationStep
                onEnable={() => {
                  handleTriggerConfetti();
                  setCurrentStep(7);
                }}
                onSkip={() => {
                  handleTriggerConfetti();
                  setCurrentStep(7);
                }}
              />
            )}

            {/* STEP 7: READY TO GO */}
            {currentStep === 7 && (
              <ReadyToGoStep onGoHome={handleFinish} />
            )}
          </div>

        </div>

      </div>

    </div>
  );
};
