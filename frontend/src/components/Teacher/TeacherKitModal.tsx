import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { 
  X, 
  Printer, 
  Building2, 
  FileText, 
  Sparkles, 
  CheckCircle2, 
  Download, 
  Users, 
  Layers, 
  QrCode,
  ArrowRight
} from 'lucide-react';
import { downloadOMRKitPDF, QuestionExportItem } from '../../lib/pdfExport';
import { triggerHaptic, triggerConfetti } from '../../lib/utils';
import { useStore } from '../../store/useStore';

interface TeacherKitModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedTestId?: string;
}

export const TeacherKitModal: React.FC<TeacherKitModalProps> = ({
  isOpen,
  onClose,
  selectedTestId
}) => {
  const { mockTests, questions } = useStore();
  
  const [coachingName, setCoachingName] = useState(
    localStorage.getItem('examlyn_teacher_coaching') || ''
  );
  const [batchName, setBatchName] = useState('Super-50 Batch');
  const [testId, setTestId] = useState(selectedTestId || (mockTests[0]?.id || ''));
  const [isGenerating, setIsGenerating] = useState(false);
  const [success, setSuccess] = useState(false);

  if (!isOpen) return null;

  const currentTest = mockTests.find(t => t.id === testId) || mockTests[0];

  const handleGenerate = () => {
    if (!currentTest) return;
    triggerHaptic('medium');
    setIsGenerating(true);

    if (coachingName.trim()) {
      localStorage.setItem('examlyn_teacher_coaching', coachingName.trim());
    }

    // Map test questions
    const mappedQuestions: QuestionExportItem[] = (currentTest.questions || []).map((q: any, idx: number) => {
      const qFull = questions.find(item => item.id === q.id || item.id === q) || q;
      return {
        id: qFull.id || `q_${idx + 1}`,
        questionText: qFull.questionText || qFull.text || `Question ${idx + 1}`,
        questionTextHi: qFull.questionTextHi || qFull.textHi,
        options: qFull.options || [
          { id: 'A', text: 'Option A' },
          { id: 'B', text: 'Option B' },
          { id: 'C', text: 'Option C' },
          { id: 'D', text: 'Option D' }
        ],
        correctAnswer: qFull.correctAnswer || qFull.correctOptionId || null,
        explanation: qFull.explanation,
        explanationHi: qFull.explanationHi,
        subjectName: qFull.subjectName || currentTest.subjectName || 'General Studies',
        positiveMarks: currentTest.positiveMarks || 2,
        negativeMarks: currentTest.negativeMarks || 0.5
      };
    });

    try {
      downloadOMRKitPDF(
        currentTest.title,
        currentTest.examName || 'Government Competitive Examination',
        currentTest.totalQuestions || 100,
        mappedQuestions,
        coachingName.trim() || undefined
      );

      triggerConfetti();
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setIsGenerating(false);
    }
  };

  return createPortal(
    <div 
      className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md overflow-y-auto animate-fade-in"
      onClick={onClose}
    >
      <div 
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 sm:p-7 relative overflow-hidden space-y-5 my-auto text-slate-900 dark:text-white"
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="space-y-1.5 pr-6">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 text-[11px] font-black uppercase tracking-wider">
            <Building2 className="w-3.5 h-3.5" /> Coaching & Teacher Exam Portal
          </div>
          <h3 className="text-xl sm:text-2xl font-black tracking-tight">
            Free Offline OMR & Question Paper Kit
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Conduct 100% authentic offline mock tests in your coaching institute with custom institute branding and standard bubble OMR answer sheets.
          </p>
        </div>

        {/* Viral Growth Hook Notice */}
        <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-900 dark:text-amber-300 flex items-start gap-3">
          <QrCode className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <span className="font-bold block">Automated All-India Rank Evaluation:</span>
            <span className="text-[11px] text-amber-800/90 dark:text-amber-300/90 leading-relaxed">
              Every printed test paper and OMR sheet includes your students' online submission link. They can submit their bubble answers on Examlyn to get instant national rank, accuracy radar & solution analysis!
            </span>
          </div>
        </div>

        {/* Form Inputs */}
        <div className="space-y-3.5">
          {/* Coaching Name Input */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between">
              <span>Coaching Institute / Academy Name:</span>
              <span className="text-[10px] text-slate-400 font-normal">Prints at top of paper</span>
            </label>
            <input
              type="text"
              value={coachingName}
              onChange={(e) => setCoachingName(e.target.value)}
              placeholder="e.g. Lakshya Career Academy, Patna"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          {/* Batch / Target Info */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Batch / Section:
              </label>
              <input
                type="text"
                value={batchName}
                onChange={(e) => setBatchName(e.target.value)}
                placeholder="e.g. Batch A"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Select Exam Paper:
              </label>
              <select
                value={testId}
                onChange={(e) => setTestId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                {mockTests.slice(0, 30).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title} ({t.examName})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Paper Blueprint Summary */}
          {currentTest && (
            <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-xs flex items-center justify-between">
              <span className="font-bold text-slate-700 dark:text-slate-300">
                {currentTest.title}
              </span>
              <span className="text-[11px] font-black text-brand-600 dark:text-brand-400">
                {currentTest.totalQuestions || 100} Questions • {currentTest.durationMinutes || 120} Mins • {currentTest.totalMarks || 100} Marks
              </span>
            </div>
          )}
        </div>

        {/* Action Button */}
        <div className="pt-2">
          <button
            onClick={handleGenerate}
            disabled={isGenerating}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-brand-600 via-indigo-600 to-brand-700 hover:from-brand-500 hover:to-indigo-500 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-brand-500/25 transition-all cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>
              {isGenerating ? 'Preparing Print Kit...' : 'Print Coaching Test Kit (Paper + OMR)'}
            </span>
          </button>
          
          <div className="text-center pt-2 text-[10px] text-slate-400">
            100% Free for Coaching Centers, Tutors & Study Circles • Powered by Examlyn.in
          </div>
        </div>

      </div>
    </div>,
    document.body
  );
};
