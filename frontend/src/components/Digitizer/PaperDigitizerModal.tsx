import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FileText,
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Zap,
  X,
  Calculator,
  Play,
  FileCheck,
  Cpu,
  BookOpen,
  ArrowRight
} from 'lucide-react';
import { digitizerApi } from '../../lib/api';
import { MathRenderer } from '../common/MathRenderer';
import { triggerHaptic } from '../../lib/utils';

interface PaperDigitizerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PaperDigitizerModal: React.FC<PaperDigitizerModalProps> = ({ isOpen, onClose }) => {
  const navigate = useNavigate();

  const [inputType, setInputType] = useState<'file' | 'text'>('file');
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [paperText, setPaperText] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isCreatingTest, setIsCreatingTest] = useState<boolean>(false);
  const [parsedData, setParsedData] = useState<any | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleLoadSample = () => {
    const sample = `=====================================================
EXAMLYN PRACTICE DRILL 2026 - MATHEMATICS & REASONING
Time: 45 Minutes                     Max Marks: 50
Negative Marking: 0.50
=====================================================

Q.1 If $x + \\frac{1}{x} = 5$, find the value of $x^2 + \\frac{1}{x^2}$.
यदि $x + \\frac{1}{x} = 5$ है, तो $x^2 + \\frac{1}{x^2}$ का मान ज्ञात कीजिए।
(A) 23
(B) 25
(C) 27
(D) 21
Answer: (A)
Explanation: $(x + \\frac{1}{x})^2 = x^2 + \\frac{1}{x^2} + 2 \\implies 25 - 2 = 23$.

Q.2 What is the chemical formula of Sulphuric Acid?
सल्फ्यूरिक अम्ल का रासायनिक सूत्र क्या है?
(A) $HCl$
(B) $HNO_3$
(C) $H_2SO_4$
(D) $NaCl$
Ans: C
Explanation: Sulphuric acid is $H_2SO_4$.

Q.3 Find the value of $\\sqrt{144} \\times 5$:
(a) 50    (b) 60    (c) 70    (d) 80

-----------------------------------------------------
ANSWER KEY:
3. (B)

SOLUTIONS:
3. $\\sqrt{144} = 12 \\implies 12 \\times 5 = 60$. Correct answer is B.`;

    setPaperText(sample);
    setInputType('text');
    setErrorMessage(null);
  };

  const handleDigitize = async () => {
    setIsProcessing(true);
    setErrorMessage(null);
    triggerHaptic('medium');

    try {
      let res: any;

      if (inputType === 'file') {
        if (!uploadedFile) {
          setErrorMessage('Please select a PDF file or scanned question sheet image first.');
          setIsProcessing(false);
          return;
        }
        const formData = new FormData();
        formData.append('file', uploadedFile);
        formData.append('defaultMarks', '2');
        formData.append('defaultNegativeMarks', '0.50');
        res = await digitizerApi.parsePaper(formData);
      } else {
        if (!paperText.trim()) {
          setErrorMessage('Please paste exam paper text or click "Load Sample Paper".');
          setIsProcessing(false);
          return;
        }
        res = await digitizerApi.parsePaperText({
          rawText: paperText,
          defaultMarks: 2,
          defaultNegativeMarks: 0.50
        });
      }

      if (res?.success && res.data) {
        setParsedData(res.data);
      } else {
        setErrorMessage(res?.error || 'Failed to parse questions from paper.');
      }
    } catch (err: any) {
      console.error('Digitizer error:', err);
      setErrorMessage(err?.response?.data?.error || err?.message || 'Error occurred while processing paper.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleLaunchTest = async () => {
    if (!parsedData || !parsedData.questions?.length) return;
    setIsCreatingTest(true);
    triggerHaptic('heavy');

    try {
      const res = await digitizerApi.createTest({
        testMeta: {
          title: parsedData.meta?.title || 'Digitized Practice Test',
          durationMinutes: parsedData.meta?.durationMinutes || 60,
          totalMarks: parsedData.meta?.totalMarks || (parsedData.questions.length * 2),
          positiveMarks: parsedData.meta?.positiveMarks || 2,
          negativeMarks: parsedData.meta?.negativeMarks || 0.50,
          mode: 'online_cbt',
          type: 'practice_test'
        },
        questions: parsedData.questions,
        saveToQuestionBank: false
      });

      if (res?.success && res.test?._id) {
        onClose();
        navigate(`/user/tests/${res.test._id}/instructions`);
      } else {
        alert(res?.error || 'Could not initialize exam session.');
      }
    } catch (err: any) {
      alert(err?.response?.data?.error || err?.message || 'Failed to start test.');
    } finally {
      setIsCreatingTest(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col bg-slate-900 border border-indigo-500/30 rounded-3xl shadow-2xl overflow-hidden text-slate-100">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800 bg-slate-900/90 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
              <Cpu className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-black text-white tracking-tight">
                  AI Exam Paper Digitizer
                </h3>
                <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 font-mono text-[10px] font-bold border border-amber-500/30">
                  Nougat & OCR
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Convert any PDF paper, scanned sheet photo, or LaTeX text into a live interactive CBT test.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {!parsedData ? (
            <div className="space-y-4">
              {/* Input Switcher */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex p-1 bg-slate-950 border border-slate-800 rounded-2xl">
                  <button
                    onClick={() => setInputType('file')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                      inputType === 'file'
                        ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <UploadCloud className="w-3.5 h-3.5" />
                    Upload PDF / Photo
                  </button>
                  <button
                    onClick={() => setInputType('text')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                      inputType === 'text'
                        ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    Paste Question Text / LaTeX
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleLoadSample}
                  className="px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 transition-all flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Try Bilingual Sample Paper
                </button>
              </div>

              {/* Upload Zone */}
              {inputType === 'file' ? (
                <div className="p-8 border-2 border-dashed border-indigo-500/30 hover:border-indigo-500/60 bg-slate-950/40 rounded-3xl text-center space-y-4 transition-all">
                  <div className="w-14 h-14 mx-auto rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center">
                    <FileText className="w-7 h-7" />
                  </div>

                  <div className="space-y-1">
                    <h4 className="text-sm font-bold text-white">
                      Drop Question Paper PDF or Question Photo
                    </h4>
                    <p className="text-xs text-slate-400 max-w-md mx-auto">
                      Supports PDF question papers, camera photos, LaTeX equations, and bilingual English/Hindi questions.
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
                    <label className="cursor-pointer">
                      <span className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-lg shadow-indigo-600/30 transition-all flex items-center gap-2">
                        <FileCheck className="w-4 h-4" /> Browse File
                      </span>
                      <input
                        type="file"
                        accept=".pdf,image/png,image/jpeg,image/jpg,image/webp,.txt,.md"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) setUploadedFile(f);
                        }}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {uploadedFile && (
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-mono text-indigo-300">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> {uploadedFile.name} ({(uploadedFile.size / 1024).toFixed(1)} KB)
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  <textarea
                    rows={9}
                    value={paperText}
                    onChange={(e) => setPaperText(e.target.value)}
                    placeholder="Paste question paper text here...
Q.1 If $x + \frac{1}{x} = 5$, find $x^2 + \frac{1}{x^2}$.
(A) 23  (B) 25  (C) 27  (D) 21
Answer: (A)
Explanation: ..."
                    className="w-full px-4 py-3 rounded-2xl bg-slate-950 border border-slate-800 font-mono text-xs text-slate-200 focus:ring-1 focus:ring-indigo-500 leading-relaxed"
                  />
                </div>
              )}

              {errorMessage && (
                <div className="p-3.5 rounded-2xl bg-rose-950/40 border border-rose-500/40 text-rose-300 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                  {errorMessage}
                </div>
              )}
            </div>
          ) : (
            /* ── PREVIEW OF DIGITIZED QUESTIONS ── */
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-indigo-950/30 border border-indigo-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h4 className="text-sm font-bold text-white flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    {parsedData.meta?.title || 'Digitized Exam Paper'}
                  </h4>
                  <div className="flex items-center gap-3 text-xs text-slate-400 mt-1 flex-wrap font-mono">
                    <span>{parsedData.questions?.length} Questions</span>
                    <span>•</span>
                    <span className="text-amber-400 flex items-center gap-1">
                      <Calculator className="w-3.5 h-3.5" />
                      {parsedData.meta?.detectedMathFormulas || 0} Math Formulas (KaTeX)
                    </span>
                    <span>•</span>
                    <span>{parsedData.meta?.durationMinutes || 60} Mins</span>
                  </div>
                </div>

                <button
                  onClick={() => setParsedData(null)}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-colors"
                >
                  Upload Another Paper
                </button>
              </div>

              {/* Questions List */}
              <div className="space-y-3 max-h-[48vh] overflow-y-auto pr-1">
                {parsedData.questions.map((q: any, idx: number) => (
                  <div key={idx} className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-3">
                    <div className="flex items-center justify-between text-xs pb-1 border-b border-slate-800/80">
                      <span className="px-2 py-0.5 rounded-md bg-indigo-500/20 text-indigo-400 font-mono font-bold">
                        Q.{q.questionNumber || (idx + 1)}
                      </span>
                      <span className="font-mono text-emerald-400 font-bold">
                        Correct: ({q.correctAnswer})
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <div className="text-xs sm:text-sm font-medium text-slate-100 leading-relaxed">
                        <MathRenderer text={q.questionText} />
                      </div>
                      {q.questionTextHi && (
                        <div className="text-xs text-slate-300 font-normal leading-relaxed border-l-2 border-amber-500/40 pl-2">
                          <MathRenderer text={q.questionTextHi} />
                        </div>
                      )}
                    </div>

                    {q.options?.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                        {q.options.map((opt: any) => {
                          const isCorrect = opt.id === q.correctAnswer;
                          return (
                            <div
                              key={opt.id}
                              className={`flex items-start gap-2 p-2 rounded-xl text-xs border ${
                                isCorrect
                                  ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200'
                                  : 'bg-slate-900/40 border-slate-800 text-slate-300'
                              }`}
                            >
                              <span className={`w-5 h-5 rounded-md flex items-center justify-center font-mono font-bold text-[11px] shrink-0 ${
                                isCorrect ? 'bg-emerald-500 text-slate-950 font-black' : 'bg-slate-800 text-slate-400'
                              }`}>
                                {opt.id}
                              </span>
                              <div className="flex-1">
                                <MathRenderer text={opt.text} />
                                {opt.textHi && (
                                  <div className="text-[11px] text-slate-400 mt-0.5">
                                    <MathRenderer text={opt.textHi} />
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer Actions */}
        <div className="p-4 sm:p-5 border-t border-slate-800 bg-slate-900/90 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-400 hidden sm:block">
            {parsedData ? `Ready to test with ${parsedData.questions?.length} questions.` : '100% Client-Side & AI Academic Transcriber'}
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <button
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-colors"
            >
              Cancel
            </button>

            {!parsedData ? (
              <button
                onClick={handleDigitize}
                disabled={isProcessing || (inputType === 'file' ? !uploadedFile : !paperText.trim())}
                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold shadow-lg shadow-indigo-600/30 transition-all flex items-center gap-2"
              >
                {isProcessing ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                    Digitizing with Nougat...
                  </>
                ) : (
                  <>
                    <Zap className="w-3.5 h-3.5 text-amber-300" />
                    ⚡ Digitize Paper
                  </>
                )}
              </button>
            ) : (
              <button
                onClick={handleLaunchTest}
                disabled={isCreatingTest}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold shadow-lg shadow-emerald-600/30 transition-all flex items-center gap-2"
              >
                {isCreatingTest ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                    Starting CBT Exam...
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    Launch Interactive CBT Exam Engine ➔
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
