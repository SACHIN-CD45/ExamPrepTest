import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Award,
  HelpCircle,
  FileCheck2,
  FileCode,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  Zap,
  PlayCircle,
  FileSpreadsheet,
  Globe2,
  CreditCard,
  Layers,
  Copy,
  Check
} from 'lucide-react';
import { Card, BentoCard, Badge, Button } from '../../components/ui';

export const GuideScreen: React.FC = () => {
  const navigate = useNavigate();
  const [copiedSample, setCopiedSample] = useState(false);

  const samplePaperText = `Q1. What is the capital city of India?
A) Mumbai
B) Kolkata
C) New Delhi
D) Chennai
Answer: C
Explanation: New Delhi was made the capital of India in 1911 during the Delhi Durbar.

Q2. Which Constitutional Article guarantees the 'Right to Constitutional Remedies'?
A) Article 21
B) Article 19
C) Article 32
D) Article 44
Answer: C
Explanation: Article 32 was termed by Dr. B.R. Ambedkar as the 'Heart and Soul of the Constitution'.

Q3. What is the value of (25% of 400) + (50% of 200)?
A) 150
B) 200
C) 250
D) 300
Answer: B
Explanation: (25/100 * 400) + (50/100 * 200) = 100 + 100 = 200.`;

  const handleCopySample = () => {
    navigator.clipboard.writeText(samplePaperText);
    setCopiedSample(true);
    setTimeout(() => setCopiedSample(false), 2500);
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-16 animate-fade-in">
      
      {/* ── HEADER HERO ── */}
      <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-brand-950 via-slate-900 to-indigo-950 border border-brand-500/30 text-white relative overflow-hidden space-y-3">
        <div className="flex items-center gap-2">
          <Badge variant="warning" pulse>
            Step-by-Step Visual Guide
          </Badge>
          <span className="text-xs text-slate-300">• Zero Confusion Guide</span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
          SuperAdmin Se Student App Tak Ka Pura Flow 🚀
        </h1>
        <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
          Ye guide aapko simple Hindi + English me samjhata hai ki kaise <strong className="text-amber-400">Exam, Subject, Topic, Question Paper, Notes</strong> upload hote hain aur student ko test ke baad <strong className="text-emerald-400">Correct Answer & Result</strong> kaise milta hai.
        </p>
      </div>

      {/* ── 1. THE 4-TIER HIERARCHY ── */}
      <div className="space-y-4">
        <h2 className="text-lg font-black text-white flex items-center gap-2">
          <Layers className="h-5 w-5 text-indigo-400" />
          1. Content Hierarchy (Ek Ke Andar Ek Kaise Judta Hai?)
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Level 1 */}
          <Card className="p-5 border-slate-800 space-y-3 bg-slate-900/90 relative">
            <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300">
              Level 1: Exam & Syllabus
            </span>
            <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-400 w-fit">
              <Award className="h-6 w-6" />
            </div>
            <h3 className="text-sm font-black text-white">1. Exam Master</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Yahan aap exam banate hain (e.g. <strong>SSC CGL</strong>, <strong>Railway NTPC</strong>, <strong>Banking PO</strong>) aur uska Official Syllabus likhte hain.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/exams')}
              className="w-full text-xs"
            >
              Go to Exams Master
            </Button>
          </Card>

          {/* Level 2 */}
          <Card className="p-5 border-slate-800 space-y-3 bg-slate-900/90 relative">
            <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-blue-500/20 text-blue-300">
              Level 2: Subjects & Topics
            </span>
            <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-400 w-fit">
              <BookOpen className="h-6 w-6" />
            </div>
            <h3 className="text-sm font-black text-white">2. Subjects Master</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Exam ke sections (e.g. <strong>Maths</strong>, <strong>Reasoning</strong>, <strong>General Awareness</strong>, <strong>English</strong>).
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/subjects')}
              className="w-full text-xs"
            >
              Go to Subjects
            </Button>
          </Card>

          {/* Level 3 */}
          <Card className="p-5 border-slate-800 space-y-3 bg-slate-900/90 relative">
            <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
              Level 3: Question + Answer
            </span>
            <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 w-fit">
              <HelpCircle className="h-6 w-6" />
            </div>
            <h3 className="text-sm font-black text-white">3. Question Bank</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Question text, 4 options A/B/C/D, <strong>Correct Answer Key (e.g. C)</strong> aur step-by-step <strong>Solution</strong>.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/questions')}
              className="w-full text-xs"
            >
              Go to Questions
            </Button>
          </Card>

          {/* Level 4 */}
          <Card className="p-5 border-slate-800 space-y-3 bg-slate-900/90 relative">
            <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-amber-500/20 text-amber-300">
              Level 4: Full Test Paper
            </span>
            <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400 w-fit">
              <FileCheck2 className="h-6 w-6" />
            </div>
            <h3 className="text-sm font-black text-white">4. Mock Test</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              25 ya 100 questions ko jodkar 1 Full Mock Test banate hain with 60 Mins Timer and +2 / -0.50 Marking.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/mock-tests')}
              className="w-full text-xs"
            >
              Go to Mock Tests
            </Button>
          </Card>
        </div>
      </div>

      {/* ── 2. HOW DOES STUDENT GET RESULT & ANSWERS? ── */}
      <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-4">
        <h2 className="text-lg font-black text-white flex items-center gap-2">
          <Zap className="h-5 w-5 text-amber-400" />
          2. Student Ko Test Ke Baad Answer Aur Result Kaise Milta Hai?
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl bg-slate-850 border border-slate-800 space-y-2">
            <div className="text-xs font-bold text-indigo-400">Step 1: Test Dete Waqt (CBT Screen)</div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Student jab test de raha hota hai, to use timer dikhta hai aur 4 options milte hain. Cheating rokne ke liye <strong className="text-rose-400">test ke dauran answer nahi dikhta</strong>.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-850 border border-slate-800 space-y-2">
            <div className="text-xs font-bold text-amber-400">Step 2: Submit Karte Hi (Auto-Grading)</div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Jaise hi student <strong>"Submit Test"</strong> dabata hai, backend system candidate ke selected options ko SuperAdmin ke <strong className="text-emerald-400">Correct Answer Key</strong> se match karta hai:
            </p>
            <ul className="text-[11px] text-slate-400 space-y-1">
              <li>• Sahi Answer = <strong>+2.00 Marks</strong></li>
              <li>• Galat Answer = <strong>-0.50 Negative</strong></li>
              <li>• Unattempted = <strong>0 Marks</strong></li>
            </ul>
          </div>

          <div className="p-4 rounded-2xl bg-slate-850 border border-slate-800 space-y-2">
            <div className="text-xs font-bold text-emerald-400">Step 3: Instant Result & Detailed Solution</div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Student ko turant Scorecard, Category Cutoff, Accuracy %, aur <strong>Har Question Ka Detailed Hindi/English Solution</strong> mil jata hai. Galat answers uski <strong>Mistake Notebook</strong> me save ho jate hain!
            </p>
          </div>
        </div>
      </div>

      {/* ── 3. UPLOAD QUESTION PAPER IN 1 CLICK (PRACTICE BOX) ── */}
      <div className="p-6 rounded-3xl bg-gradient-to-br from-slate-900 to-indigo-950/50 border border-indigo-500/30 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              <FileCode className="h-5 w-5 text-brand-400" />
              3. Sabse Asaan Tarika: Paper Upload Studio (Word / Raw Text)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Aapko ek-ek question type karne ki zaroorat nahi hai. Bas is format me text paste karein:
            </p>
          </div>

          <Button
            size="sm"
            onClick={handleCopySample}
            leftIcon={copiedSample ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
            variant="outline"
          >
            {copiedSample ? 'Copied Sample!' : 'Copy Sample Questions'}
          </Button>
        </div>

        <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 font-mono text-xs text-emerald-400/90 whitespace-pre-wrap leading-relaxed">
          {samplePaperText}
        </div>

        <div className="flex items-center justify-between pt-2">
          <span className="text-xs text-slate-400">
            Ise copy karke Paper Upload Studio me paste karein aur 1-Click me Test publish karein:
          </span>
          <Button
            onClick={() => navigate('/mock-tests/upload-studio')}
            leftIcon={<Sparkles className="h-4 w-4" />}
          >
            Open Paper Upload Studio
          </Button>
        </div>
      </div>

      {/* ── 4. QUICK LINKS SUMMARY ── */}
      <div className="space-y-3">
        <h2 className="text-base font-black text-white">SuperAdmin Quick Access Shortcuts:</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <button
            onClick={() => navigate('/mock-tests/upload-studio')}
            className="p-3 rounded-2xl bg-slate-900 border border-slate-800 hover:border-brand-500 text-left space-y-1 transition-all"
          >
            <p className="text-xs font-black text-white">⚡ Upload Full Paper</p>
            <p className="text-[10px] text-slate-400">Word/Text Auto Parser</p>
          </button>

          <button
            onClick={() => navigate('/notes')}
            className="p-3 rounded-2xl bg-slate-900 border border-slate-800 hover:border-purple-500 text-left space-y-1 transition-all"
          >
            <p className="text-xs font-black text-white">📖 Short Notes CMS</p>
            <p className="text-[10px] text-slate-400">Formulas & PDF eBooks</p>
          </button>

          <button
            onClick={() => navigate('/current-affairs')}
            className="p-3 rounded-2xl bg-slate-900 border border-slate-800 hover:border-indigo-500 text-left space-y-1 transition-all"
          >
            <p className="text-xs font-black text-white">🌐 Daily Current Affairs</p>
            <p className="text-[10px] text-slate-400">AI Capsule & 10-Min Quiz</p>
          </button>

          <button
            onClick={() => navigate('/plans')}
            className="p-3 rounded-2xl bg-slate-900 border border-slate-800 hover:border-emerald-500 text-left space-y-1 transition-all"
          >
            <p className="text-xs font-black text-white">💳 Test Passes (₹49-₹99)</p>
            <p className="text-[10px] text-slate-400">Monetization Pricing</p>
          </button>
        </div>
      </div>
    </div>
  );
};
