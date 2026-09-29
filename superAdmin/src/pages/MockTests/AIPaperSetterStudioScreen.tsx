import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Zap,
  BookOpen,
  HelpCircle,
  Clock,
  Award,
  Layers,
  Send,
  Eye,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Languages,
  Sliders,
  FileCode,
  Flame,
  Database,
  GraduationCap,
  ArrowRight,
  Check
} from 'lucide-react';
import { examsApi, subjectsApi, aiPaperApi } from '../../lib/api';
import { Button, Input, Select, Card, Badge, Modal } from '../../components/ui';
import { MathRenderer } from '../../components/common/MathRenderer';

export const AIPaperSetterStudioScreen: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [examName, setExamName] = useState('CBSE Class 10');
  const [selectedSubject, setSelectedSubject] = useState('Mathematics');
  const [topic, setTopic] = useState('Real Numbers (वास्तविक संख्याएं)');
  const [totalQuestions, setTotalQuestions] = useState('10');
  const [difficulty, setDifficulty] = useState('medium');
  const [paperType, setPaperType] = useState('topic_wise'); // 'topic_wise' | 'daily_quiz' | 'full_mock' | 'live'
  const [isLive, setIsLive] = useState(false);

  const [generatedPaper, setGeneratedPaper] = useState<any>(null);
  const [successMessage, setSuccessMessage] = useState('');

  // Fetch Exams & Subjects
  const { data: examsData } = useQuery({ queryKey: ['admin-exams'], queryFn: () => examsApi.getAll() });
  const { data: subjectsData } = useQuery({ queryKey: ['admin-subjects'], queryFn: () => subjectsApi.getAll() });

  const exams = examsData?.exams || [];
  const subjects = subjectsData?.subjects || [];

  // Generate Mutation
  const generateMutation = useMutation({
    mutationFn: (payload: any) => aiPaperApi.generate(payload),
    onSuccess: (data: any) => {
      setGeneratedPaper(data.paper);
      setSuccessMessage('AI Exam Paper compiled successfully with verified JSON schema & KaTeX formulas!');
    },
    onError: (err: any) => {
      alert(err?.response?.data?.error || 'AI generation failed');
    }
  });

  // Publish as Live Mock Test Mutation
  const publishMutation = useMutation({
    mutationFn: (payload: any) => aiPaperApi.publish(payload),
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['admin-tests'] });
      queryClient.invalidateQueries({ queryKey: ['admin-questions'] });
      alert('🎉 Exam Paper Published Successfully to Student App & MongoDB as a Live Test!');
      navigate('/mock-tests');
    },
    onError: (err: any) => {
      alert(err?.response?.data?.error || 'Publishing failed');
    }
  });

  // Save to Question Bank Only Mutation
  const saveToBankMutation = useMutation({
    mutationFn: (payload: any) => aiPaperApi.publish({ ...payload, saveOnlyToQuestionBank: true }),
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['admin-questions'] });
      alert(data?.message || '🎉 Successfully saved AI-generated questions directly to Question Bank!');
      navigate('/question-bank');
    },
    onError: (err: any) => {
      alert(err?.response?.data?.error || 'Saving to Question Bank failed');
    }
  });

  const handleGenerate = () => {
    setSuccessMessage('');
    generateMutation.mutate({
      examName,
      subjectName: selectedSubject,
      topic,
      totalQuestions: Number(totalQuestions),
      difficulty,
      type: paperType
    });
  };

  const handlePublish = () => {
    if (!generatedPaper) return;
    const targetExam = exams.find((e: any) => e.name === examName);
    const targetSubject = subjects.find((s: any) => s.name === selectedSubject);

    publishMutation.mutate({
      title: generatedPaper.title,
      examId: targetExam?._id,
      examName,
      subjectId: targetSubject?._id,
      topic,
      type: paperType,
      durationMinutes: generatedPaper.durationMinutes,
      questions: generatedPaper.questions,
      positiveMarks: generatedPaper.positiveMarks || 2,
      negativeMarks: generatedPaper.negativeMarks || 0.50,
      isLive: paperType === 'live' || isLive
    });
  };

  const handleSaveToBank = () => {
    if (!generatedPaper) return;
    const targetExam = exams.find((e: any) => e.name === examName);
    const targetSubject = subjects.find((s: any) => s.name === selectedSubject);

    saveToBankMutation.mutate({
      title: generatedPaper.title,
      examId: targetExam?._id,
      examName,
      subjectId: targetSubject?._id,
      topic,
      type: paperType,
      questions: generatedPaper.questions,
      saveOnlyToQuestionBank: true
    });
  };

  // Quick 1-Click Topic Presets
  const QUICK_TOPICS = [
    { name: 'Real Numbers (वास्तविक संख्याएं)', exam: 'CBSE Class 10', subject: 'Mathematics' },
    { name: 'Polynomials (बहुपद)', exam: 'CBSE Class 10', subject: 'Mathematics' },
    { name: 'Quadratic Equations (द्विघात समीकरण)', exam: 'CBSE Class 10', subject: 'Mathematics' },
    { name: 'Introduction to Trigonometry (त्रिकोणमिति)', exam: 'CBSE Class 10', subject: 'Mathematics' },
    { name: 'Percentages, Profit & Loss', exam: 'SSC CGL', subject: 'Quantitative Aptitude' },
    { name: 'Syllogism & Logical Venn Diagrams', exam: 'SSC CGL', subject: 'General Intelligence & Reasoning' },
    { name: 'Fundamental Rights & Indian Constitution', exam: 'BPSC Civil Services', subject: 'General Awareness' }
  ];

  return (
    <div className="space-y-6 sm:space-y-8 animate-fade-in max-w-6xl mx-auto pb-16">
      
      {/* ── HEADER ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-500/10 text-violet-600 dark:text-violet-400 text-xs font-black border border-violet-500/20 uppercase tracking-wider">
              <Sparkles className="h-3.5 w-3.5" />
              AI EXAM PAPER & QUESTION SETTER 2.0
            </span>
            <span className="text-xs text-slate-500 font-semibold">KaTeX Math + Board Exam + Gov Exams</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight mt-2 flex items-center gap-2">
            AI Exam Paper Studio
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Type any NCERT chapter (e.g. Real Numbers 10th Math) or competitive topic. Instantly generates MCQs with KaTeX formulas, bilingual text, and step-by-step solutions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => navigate('/question-bank')}
            className="text-xs font-bold"
            leftIcon={<Database className="h-3.5 w-3.5" />}
          >
            Question Bank
          </Button>
          <Button
            variant="outline"
            onClick={() => navigate('/mock-tests')}
            className="text-xs font-bold"
          >
            Mock Tests
          </Button>
        </div>
      </div>

      {/* ── MAIN STUDIO GRID ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left: Configuration Form */}
        <Card className="lg:col-span-5 p-6 space-y-5 border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <Sliders className="h-4 w-4 text-violet-500" />
            <h2 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider">
              Paper & Topic Configuration
            </h2>
          </div>

          {/* Exam Selector */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              Target Board or Competitive Exam
            </label>
            <select
              value={examName}
              onChange={(e) => setExamName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200"
            >
              <optgroup label="Board Exams (NCERT / State)">
                <option value="CBSE Class 10">CBSE Class 10 (Board Exam)</option>
                <option value="BSEB 10th Matric">BSEB 10th Matric (Bihar Board)</option>
                <option value="UP Board 10th">UP Board 10th (High School)</option>
                <option value="CBSE Class 12">CBSE Class 12 (Board Exam)</option>
              </optgroup>
              <optgroup label="Government & Competitive Exams">
                <option value="SSC CGL">SSC CGL</option>
                <option value="UP Police Constable">UP Police Constable</option>
                <option value="SBI Clerk">SBI Clerk</option>
                <option value="Bihar Police Constable">Bihar Police Constable</option>
                <option value="BCECE Bihar Combined">BCECE Bihar Combined</option>
                <option value="Railway RRB NTPC">Railway RRB NTPC</option>
                <option value="BPSC Civil Services">BPSC Civil Services</option>
              </optgroup>
              {exams.length > 0 && (
                <optgroup label="Custom Created Exams">
                  {exams.map((ex: any) => (
                    <option key={ex._id} value={ex.name}>{ex.name}</option>
                  ))}
                </optgroup>
              )}
            </select>
          </div>

          {/* Subject & Paper Type */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Subject Section
              </label>
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200"
              >
                <option value="Mathematics">Mathematics (गणित)</option>
                <option value="Quantitative Aptitude">Quantitative Aptitude</option>
                <option value="General Science">General Science (Physics/Chem/Bio)</option>
                <option value="General Intelligence & Reasoning">Reasoning</option>
                <option value="General Awareness">General Awareness / SST</option>
                <option value="Language Comprehension">Language (Hindi/Eng)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Target Action Type
              </label>
              <select
                value={paperType}
                onChange={(e) => {
                  setPaperType(e.target.value);
                  if (e.target.value === 'live') setIsLive(true);
                }}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200"
              >
                <option value="topic_wise">Topic Practice Test</option>
                <option value="daily_quiz">Daily Speed Quiz (Auto-Rotates)</option>
                <option value="full_mock">Full Official Mock</option>
                <option value="live">Live Mega Arena</option>
              </select>
            </div>
          </div>

          {/* Specific Topic */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              Specific Chapter / Topic
            </label>
            <Input
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. Real Numbers, Polynomials, Trigonometry, Profit & Loss..."
              className="text-xs"
            />
          </div>

          {/* Quick 1-Click Topic Pills */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <GraduationCap className="h-3.5 w-3.5 text-violet-500" />
              1-Click Topic Quick-Select:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_TOPICS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => {
                    setTopic(preset.name);
                    setExamName(preset.exam);
                    setSelectedSubject(preset.subject);
                  }}
                  className={`text-[10px] font-bold px-2 py-1 rounded-md border transition-all ${
                    topic === preset.name
                      ? 'bg-violet-600 text-white border-violet-600 shadow-sm'
                      : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {preset.name}
                </button>
              ))}
            </div>
          </div>

          {/* Questions Count & Difficulty */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Question Count
              </label>
              <select
                value={totalQuestions}
                onChange={(e) => setTotalQuestions(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200"
              >
                <option value="5">5 Questions (Quick Test)</option>
                <option value="10">10 Questions (Daily Quiz)</option>
                <option value="15">15 Questions (Speed Test)</option>
                <option value="25">25 Questions (Sectional)</option>
                <option value="50">50 Questions (Mega Quiz)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Difficulty
              </label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200"
              >
                <option value="easy">Easy (Fundamentals)</option>
                <option value="medium">Medium (Board / CBT Standard)</option>
                <option value="hard">Hard (Advanced Level)</option>
              </select>
            </div>
          </div>

          {/* Action CTA */}
          <Button
            variant="primary"
            onClick={handleGenerate}
            disabled={generateMutation.isPending}
            className="w-full justify-center py-3 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 font-black text-xs shadow-lg shadow-violet-500/20"
            leftIcon={<Sparkles className="h-4 w-4" />}
          >
            {generateMutation.isPending ? 'Generating MCQs with AI...' : '🚀 Generate MCQs with AI'}
          </Button>

          {successMessage && (
            <p className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 p-2.5 rounded-lg border border-emerald-500/20 flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 flex-shrink-0" />
              {successMessage}
            </p>
          )}
        </Card>

        {/* Right: Interactive Paper Preview & Dual Action Studio */}
        <div className="lg:col-span-7 space-y-4">
          {generatedPaper ? (
            <div className="space-y-4 animate-fade-in">
              {/* Paper Meta Card */}
              <Card className="p-5 border border-violet-500/30 bg-gradient-to-br from-violet-500/5 via-white to-white dark:from-violet-950/20 dark:via-slate-900 dark:to-slate-900 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-black text-[10px] uppercase border border-emerald-500/20">
                      <CheckCircle2 className="h-3 w-3" />
                      AI Paper Verified & Ready ({generatedPaper.questions.length} MCQs)
                    </span>
                    <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white mt-1.5">
                      {generatedPaper.title}
                    </h3>
                  </div>

                  {/* Dual Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="outline"
                      onClick={handleSaveToBank}
                      disabled={saveToBankMutation.isPending || publishMutation.isPending}
                      className="text-xs font-black px-3 py-2 border-violet-300 dark:border-violet-700 text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/30 shadow-sm"
                      leftIcon={<Database className="h-3.5 w-3.5" />}
                    >
                      {saveToBankMutation.isPending ? 'Saving...' : 'Save to Question Bank Only'}
                    </Button>
                    <Button
                      variant="primary"
                      onClick={handlePublish}
                      disabled={publishMutation.isPending || saveToBankMutation.isPending}
                      className="text-xs font-black px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 shadow-sm"
                      leftIcon={<Send className="h-3.5 w-3.5" />}
                    >
                      {publishMutation.isPending ? 'Publishing...' : 'Publish Live CBT Test'}
                    </Button>
                  </div>
                </div>

                {/* Meta Specs */}
                <div className="grid grid-cols-4 gap-2 text-center p-2.5 rounded-xl bg-slate-100/70 dark:bg-slate-800/70 border border-slate-200/60 dark:border-slate-700/60 font-mono text-xs">
                  <div>
                    <span className="text-[10px] text-slate-400 block font-sans">Questions</span>
                    <strong className="text-slate-800 dark:text-slate-200">{generatedPaper.questions.length} MCQs</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block font-sans">Duration</span>
                    <strong className="text-slate-800 dark:text-slate-200">{generatedPaper.durationMinutes} Mins</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block font-sans">Total Marks</span>
                    <strong className="text-emerald-600 dark:text-emerald-400">{generatedPaper.totalMarks} Marks</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block font-sans">Marking</span>
                    <strong className="text-brand-600">+{generatedPaper.positiveMarks}/-{generatedPaper.negativeMarks}</strong>
                  </div>
                </div>
              </Card>

              {/* Questions List with KaTeX Math Rendering */}
              <div className="space-y-3 max-h-[550px] overflow-y-auto pr-1">
                {generatedPaper.questions.map((q: any, qIdx: number) => (
                  <Card key={qIdx} className="p-4 space-y-3 border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-black text-violet-600 dark:text-violet-400">
                        Q{qIdx + 1}. {q.topic}
                      </span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                        Ans: {q.correctAnswer}
                      </span>
                    </div>

                    {/* Question Text in English & Hindi with MathRenderer */}
                    <div className="space-y-1.5">
                      <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-relaxed">
                        <MathRenderer text={q.questionText} />
                      </div>
                      {q.questionTextHi && (
                        <div className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed font-sans">
                          <MathRenderer text={q.questionTextHi} />
                        </div>
                      )}
                    </div>

                    {/* 4 Options Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                      {q.options.map((opt: any) => (
                        <div
                          key={opt.id}
                          className={`p-2.5 rounded-lg border text-xs flex items-start gap-2 ${
                            opt.id === q.correctAnswer
                              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-900 dark:text-emerald-200 font-bold'
                              : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          <span className="font-mono font-black">{opt.id}.</span>
                          <div className="flex-1">
                            <div><MathRenderer text={opt.text} /></div>
                            {opt.textHi && opt.textHi !== opt.text && (
                              <div className="text-[11px] text-slate-500 mt-0.5"><MathRenderer text={opt.textHi} /></div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Solution / Explanation */}
                    <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-900 dark:text-amber-300 leading-relaxed space-y-1">
                      <div>
                        <strong>Solution: </strong> <MathRenderer text={q.explanation} />
                      </div>
                      {q.explanationHi && q.explanationHi !== q.explanation && (
                        <div className="text-amber-800 dark:text-amber-400 pt-0.5">
                          <strong>व्याख्या: </strong> <MathRenderer text={q.explanationHi} />
                        </div>
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          ) : (
            <Card className="p-12 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
              <div className="h-16 w-16 rounded-3xl bg-violet-500/10 text-violet-500 flex items-center justify-center mx-auto">
                <FileCode className="h-8 w-8" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  No Exam Paper Generated Yet
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto mt-1">
                  Configure your exam parameters or click any 1-click topic pill on the left (e.g. Real Numbers 10th Math) and click "Generate MCQs with AI" to compile authentic questions instantly.
                </p>
              </div>
            </Card>
          )}
        </div>

      </div>

    </div>
  );
};
