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
  ArrowRight,
  Languages,
  BookOpen
} from 'lucide-react';
import { 
  downloadOMRKitPDF, 
  downloadQuestionPaperOnlyPDF, 
  downloadOMRSheetOnlyPDF,
  downloadAnswerKeyOnlyPDF,
  downloadQRCardPNG,
  generateQRCodeDataUrl,
  QuestionExportItem, 
  PDFLanguageMode 
} from '../../lib/pdfExport';
import { studentApi } from '../../lib/api';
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
  const [bookletSet, setBookletSet] = useState<'A' | 'B' | 'C' | 'D'>('A');
  const [language, setLanguage] = useState<PDFLanguageMode>('bilingual');
  const [testId, setTestId] = useState(selectedTestId || (mockTests[0]?.id || ''));
  const [isGenerating, setIsGenerating] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [qrPreview, setQrPreview] = useState('');

  if (!isOpen) return null;

  const currentTest = mockTests.find(t => t.id === testId || (t as any)._id === testId) || mockTests[0];
  const currentTestId = currentTest ? String(currentTest.id || (currentTest as any)._id || '') : '';
  const currentPaperCode = (currentTest as any)?.paperCode || '';
  const qrOrigin = (typeof window !== 'undefined' && window.location.origin && !window.location.origin.includes('localhost'))
    ? window.location.origin
    : 'https://www.examlyn.in';
  const qrTargetUrl = currentPaperCode
    ? `${qrOrigin}/user/omr-portal?testId=${encodeURIComponent(currentTestId)}&set=${encodeURIComponent(bookletSet)}&view=answer-key&code=${encodeURIComponent(currentPaperCode)}`
    : `${qrOrigin}/user/omr-portal?testId=${encodeURIComponent(currentTestId)}&set=${encodeURIComponent(bookletSet)}&view=answer-key`;

  const fetchRealMappedQuestions = async (): Promise<QuestionExportItem[]> => {
    if (!currentTestId) return [];
    let rawList: any[] = [];
    try {
      const keyData = await studentApi.getAnswerKeyById(currentTestId);
      if (keyData?.questions?.length) rawList = keyData.questions;
    } catch {
      try {
        const full = await studentApi.getTestById(currentTestId, { includeAnswers: true });
        if (full?.questions?.length) rawList = full.questions;
      } catch {
        rawList = [];
      }
    }

    if (rawList.length === 0) {
      throw new Error('Could not load official questions from server. Check your internet connection or unlock timing.');
    }

    return rawList.map((q: any, idx: number) => ({
      id: q.id || q._id || `q_${idx + 1}`,
      questionText: q.questionText || q.text || `Question ${idx + 1}`,
      questionTextHi: q.questionTextHi || q.textHi,
      options: (q.options || []).map((opt: any, oIdx: number) => (
        typeof opt === 'string'
          ? { id: String.fromCharCode(65 + oIdx), text: opt }
          : { id: opt.id || String.fromCharCode(65 + oIdx), text: opt.text || '', textHi: opt.textHi }
      )),
      correctAnswer: q.correctAnswer || '',
      explanation: q.explanation,
      explanationHi: q.explanationHi,
      subjectName: q.subjectName || currentTest?.subjectName || 'General Studies',
      positiveMarks: currentTest?.positiveMarks ?? 1,
      negativeMarks: currentTest?.negativeMarks ?? 0
    }));
  };

  const handleGenerateCompletePack = async () => {
    if (!currentTest) return;
    triggerHaptic('medium');
    setIsGenerating(true);
    setErrorMsg('');

    if (coachingName.trim()) {
      localStorage.setItem('examlyn_teacher_coaching', coachingName.trim());
    }

    try {
      const mappedQuestions = await fetchRealMappedQuestions();
      await downloadOMRKitPDF(
        currentTest.title,
        currentTest.examName || 'Official Competitive Examination',
        currentTest.totalQuestions || mappedQuestions.length,
        mappedQuestions,
        {
          coachingName: coachingName.trim() || undefined,
          tagline: batchName.trim() || undefined,
          bookletSet,
          language,
          testId: currentTestId,
          paperCode: currentPaperCode || undefined,
          qrCodeUrl: qrTargetUrl,
          positiveMarks: currentTest.positiveMarks !== undefined ? Number(currentTest.positiveMarks) : 1,
          negativeMarks: currentTest.negativeMarks !== undefined ? Number(currentTest.negativeMarks) : 0,
          totalMarks: currentTest.totalMarks !== undefined ? Number(currentTest.totalMarks) : undefined,
          duration: currentTest.duration || currentTest.durationMinutes || 60
        }
      );

      triggerConfetti();
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to load paper from server.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateQuestionPaperOnly = async () => {
    if (!currentTest) return;
    triggerHaptic('medium');
    setIsGenerating(true);
    setErrorMsg('');

    if (coachingName.trim()) {
      localStorage.setItem('examlyn_teacher_coaching', coachingName.trim());
    }

    try {
      const mappedQuestions = await fetchRealMappedQuestions();
      await downloadQuestionPaperOnlyPDF(
        currentTest.title,
        currentTest.examName || 'Official Competitive Examination',
        currentTest.totalQuestions || mappedQuestions.length,
        mappedQuestions,
        {
          coachingName: coachingName.trim() || undefined,
          tagline: batchName.trim() || undefined,
          bookletSet,
          language,
          testId: currentTestId,
          paperCode: currentPaperCode || undefined,
          qrCodeUrl: qrTargetUrl,
          positiveMarks: currentTest.positiveMarks !== undefined ? Number(currentTest.positiveMarks) : 1,
          negativeMarks: currentTest.negativeMarks !== undefined ? Number(currentTest.negativeMarks) : 0,
          totalMarks: currentTest.totalMarks !== undefined ? Number(currentTest.totalMarks) : undefined,
          duration: currentTest.duration || currentTest.durationMinutes || 60
        }
      );

      triggerConfetti();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to load paper from server.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownloadAnswerKey = async () => {
    if (!currentTest) return;
    triggerHaptic('medium');
    setIsGenerating(true);
    setErrorMsg('');
    try {
      const mappedQuestions = await fetchRealMappedQuestions();
      await downloadAnswerKeyOnlyPDF(
        currentTest.title,
        currentTest.examName || 'Official Competitive Examination',
        mappedQuestions,
        {
          coachingName: coachingName.trim() || undefined,
          bookletSet,
          testId: currentTestId,
          paperCode: currentPaperCode || undefined,
          qrCodeUrl: qrTargetUrl
        }
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Answer key unavailable right now.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownloadQR = async () => {
    if (!currentTest) return;
    const preview = await generateQRCodeDataUrl(qrTargetUrl);
    setQrPreview(preview);
    await downloadQRCardPNG(qrTargetUrl, currentTest.title, currentPaperCode || currentTestId.slice(-6).toUpperCase());
  };

  const handleGenerateOMROnly = async () => {
    if (!currentTest) return;
    triggerHaptic('medium');
    setIsGenerating(true);

    if (coachingName.trim()) {
      localStorage.setItem('examlyn_teacher_coaching', coachingName.trim());
    }

    try {
      await downloadOMRSheetOnlyPDF(
        currentTest.title,
        currentTest.examName || 'Official Competitive Examination',
        currentTest.totalQuestions || 100,
        {
          coachingName: coachingName.trim() || undefined,
          tagline: batchName.trim() || undefined,
          bookletSet,
          testId: currentTest.id || (currentTest as any)._id,
          positiveMarks: currentTest.positiveMarks !== undefined ? Number(currentTest.positiveMarks) : 1,
          negativeMarks: currentTest.negativeMarks !== undefined ? Number(currentTest.negativeMarks) : 0,
          totalMarks: currentTest.totalMarks !== undefined ? Number(currentTest.totalMarks) : undefined
        }
      );

      triggerConfetti();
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
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-500/10 text-brand-700 dark:text-brand-400 border border-brand-500/20 text-[11px] font-black uppercase tracking-wider">
            <Building2 className="w-3.5 h-3.5" /> Coaching & Teacher Exam Portal
          </div>
          <h3 className="text-xl sm:text-2xl font-black tracking-tight">
            Free Offline OMR & Question Paper Kit
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Conduct 100% authentic offline mock tests in your coaching institute with custom institute branding, scannable QR codes, and standard bubble OMR answer sheets.
          </p>
        </div>

        {/* QR Code Scan Viral Notice */}
        <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-900 dark:text-amber-300 flex items-start gap-3">
          <QrCode className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <span className="font-bold block">Camera-Scannable Real QR & Barcode Included:</span>
            <span className="text-[11px] text-amber-800/90 dark:text-amber-300/90 leading-relaxed">
              Every printed test paper and OMR sheet includes your students' online submission QR code. They can scan it with any phone camera to submit bubble answers on Examlyn for instant national rank, accuracy radar & solution analysis!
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
              placeholder="Enter your Coaching Institute or School Name"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          {/* Batch & Booklet Set Grid */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Batch / Section:
              </label>
              <input
                type="text"
                value={batchName}
                onChange={(e) => setBatchName(e.target.value)}
                placeholder="e.g. Super-50 Batch"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Booklet Set Code:
              </label>
              <select
                value={bookletSet}
                onChange={(e) => setBookletSet(e.target.value as any)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500 font-mono"
              >
                <option value="A">Set A (Alpha)</option>
                <option value="B">Set B (Beta)</option>
                <option value="C">Set C (Gamma)</option>
                <option value="D">Set D (Delta)</option>
              </select>
            </div>
          </div>

          {/* Language Selection Mode (Bilingual / English / Hindi) */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Languages className="w-3.5 h-3.5 text-brand-500" />
                Paper Language Medium:
              </span>
              <span className="text-[10px] text-slate-400 font-normal">Choose booklet format</span>
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => { triggerHaptic('light'); setLanguage('bilingual'); }}
                className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
                  language === 'bilingual'
                    ? 'bg-brand-500 text-white border-brand-500 shadow-xs'
                    : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-brand-500'
                }`}
              >
                🌐 Bilingual (Both)
              </button>
              <button
                type="button"
                onClick={() => { triggerHaptic('light'); setLanguage('en'); }}
                className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
                  language === 'en'
                    ? 'bg-brand-500 text-white border-brand-500 shadow-xs'
                    : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-brand-500'
                }`}
              >
                🇬🇧 English Only
              </button>
              <button
                type="button"
                onClick={() => { triggerHaptic('light'); setLanguage('hi'); }}
                className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
                  language === 'hi'
                    ? 'bg-brand-500 text-white border-brand-500 shadow-xs'
                    : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-brand-500'
                }`}
              >
                🇮🇳 हिन्दी केवल
              </button>
            </div>
          </div>

          {/* Select Exam Paper */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Select Exam Mock Paper:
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

        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs font-semibold text-rose-700 dark:text-rose-300">
            {errorMsg}
          </div>
        )}

        {qrPreview && (
          <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
            <img src={qrPreview} alt="Answer Key QR" className="w-16 h-16 rounded-lg border bg-white p-1" />
            <div className="text-[11px] text-slate-600 dark:text-slate-300">
              <strong className="block text-slate-900 dark:text-white">QR Card Ready!</strong>
              Code: <code>{currentPaperCode || currentTestId.slice(-6).toUpperCase()}</code>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="pt-2 space-y-2.5">
          <button
            onClick={handleGenerateCompletePack}
            disabled={isGenerating || !currentTest}
            className="w-full py-3.5 px-4 rounded-2xl bg-brand-600 hover:bg-brand-700 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-brand-500/25 transition-all active:scale-[0.99] disabled:opacity-50 cursor-pointer"
          >
            {isGenerating ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Rendering Professional A4 Kit...
              </span>
            ) : success ? (
              <span className="flex items-center gap-2 text-emerald-200">
                <CheckCircle2 className="w-4 h-4" /> Ready to Print!
              </span>
            ) : (
              <>
                <Download className="w-4 h-4" />
                Download Complete Master Kit (OMR + Paper + Key)
              </>
            )}
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={handleGenerateQuestionPaperOnly}
              disabled={isGenerating || !currentTest}
              className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer border border-slate-200 dark:border-slate-700"
            >
              <FileText className="w-3.5 h-3.5 text-brand-500" />
              Paper Only ({language === 'bilingual' ? 'Bilingual' : (language === 'hi' ? 'Hindi' : 'English')})
            </button>

            <button
              onClick={handleGenerateOMROnly}
              disabled={isGenerating || !currentTest}
              className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer border border-slate-200 dark:border-slate-700"
            >
              <Printer className="w-3.5 h-3.5 text-brand-500" />
              1-Page OMR Only (Set {bookletSet})
            </button>

            <button
              onClick={handleDownloadAnswerKey}
              disabled={isGenerating || !currentTest}
              className="py-2.5 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer border border-emerald-200 dark:border-emerald-800"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Answer Key PDF
            </button>

            <button
              onClick={handleDownloadQR}
              disabled={isGenerating || !currentTest}
              className="py-2.5 px-3 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer border border-amber-200 dark:border-amber-800"
            >
              <QrCode className="w-3.5 h-3.5" />
              Download QR PNG
            </button>
          </div>
        </div>

      </div>
    </div>,
    document.body
  );
};
