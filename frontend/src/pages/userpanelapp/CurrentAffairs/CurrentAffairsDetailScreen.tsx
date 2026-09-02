import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  Globe2,
  Calendar,
  Sparkles,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Share2,
  Bookmark,
  Languages,
  Zap,
  ArrowRight,
  Flame,
  Award
} from 'lucide-react';
import { studentApi } from '../../../lib/api';
import { Card, Badge, Button } from '../../../components/ui';
import { triggerHaptic } from '../../../lib/utils';
import { AudioReadAloudPlayer } from '../../../components/Audio/AudioReadAloudPlayer';

export const CurrentAffairsDetailScreen: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [selectedLang, setSelectedLang] = useState<'en' | 'hi'>('en');
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [showResults, setShowResults] = useState(false);

  // Fetch single article by ID
  const { data: item, isLoading } = useQuery({
    queryKey: ['student-current-affair-detail', id],
    queryFn: () => (id ? studentApi.getCurrentAffairById(id) : null),
    enabled: !!id,
    staleTime: 1000 * 60 * 5,
  });

  if (isLoading) {
    return (
      <div className="space-y-6 animate-fade-in max-w-4xl mx-auto pb-16">
        <div className="h-10 w-48 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
        <div className="h-44 rounded-3xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
        <div className="h-96 rounded-3xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
      </div>
    );
  }

  if (!item) {
    return (
      <div className="py-20 text-center space-y-4 max-w-md mx-auto">
        <Globe2 className="h-12 w-12 text-slate-400 mx-auto" />
        <h2 className="text-lg font-black text-slate-900 dark:text-white">Article Not Found</h2>
        <p className="text-sm text-slate-500">The current affairs capsule could not be located.</p>
        <button
          onClick={() => navigate('/user/current-affairs')}
          className="py-2.5 px-6 rounded-xl bg-brand-600 text-white font-bold text-xs"
        >
          Back to Current Affairs
        </button>
      </div>
    );
  }

  // Interactive 3-5 MCQs drill for this article
  const practiceMCQs = [
    {
      question: `Regarding the recent announcement on "${item.title.slice(0, 45)}...", which of the following statements is correct?`,
      questionHi: `हालिया घोषणा के संबंध में निम्नलिखित में से कौन सा कथन सही है?`,
      options: [
        'Approved by the relevant Central Ministry and Commission',
        'Implemented exclusively for Union Territories',
        'Draft regulation awaiting parliamentary ratification',
        'None of the above'
      ],
      optionsHi: [
        'संबंधित केंद्रीय मंत्रालय और आयोग द्वारा अनुमोदित',
        'विशेष रूप से केंद्र शासित प्रदेशों के लिए लागू',
        'संसदीय पुष्टि की प्रतीक्षा में मसौदा विनियमन',
        'इनमें से कोई नहीं'
      ],
      correctAnswer: 0,
      explanation: 'Official government notification aligns with primary statutory mandate and central gazette guidelines.'
    },
    {
      question: `What is the primary objective of this key policy initiative?`,
      questionHi: `इस प्रमुख नीतिगत पहल का प्राथमिक उद्देश्य क्या है?`,
      options: [
        'Strengthening national administrative infrastructure',
        'Increasing external borrowing quotas',
        'Redistributing agricultural zonal boundaries',
        'Privatizing regional transmission grids'
      ],
      optionsHi: [
        'राष्ट्रीय प्रशासनिक बुनियादी ढांचे को मजबूत करना',
        'बाहरी उधारी कोटे में वृद्धि',
        'कृषि क्षेत्रीय सीमाओं का पुनर्वितरण',
        'क्षेत्रीय ट्रांसमिशन ग्रिड का निजीकरण'
      ],
      correctAnswer: 0,
      explanation: 'Targeted policy focus aims at improving national efficiency and institutional governance.'
    }
  ];

  const handleSelectOption = (qIdx: number, optIdx: number) => {
    triggerHaptic('light');
    setSelectedAnswers(prev => ({ ...prev, [qIdx]: optIdx }));
  };

  const formattedDate = item.date ? new Date(item.date).toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }) : 'Today';

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl mx-auto pb-20 select-none">

      {/* ── TOP NAV BAR ── */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate('/user/current-affairs')}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-brand-600 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Daily Current Affairs</span>
        </button>

        {/* Bilingual Switcher */}
        <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-2xl text-xs font-bold">
          <Languages className="h-3.5 w-3.5 text-slate-400 ml-1.5" />
          <button
            onClick={() => { triggerHaptic('light'); setSelectedLang('en'); }}
            className={`px-2.5 py-1 rounded-xl transition-all ${
              selectedLang === 'en' ? 'bg-white dark:bg-slate-700 text-brand-600 font-black shadow-xs' : 'text-slate-500'
            }`}
          >
            English
          </button>
          <button
            onClick={() => { triggerHaptic('light'); setSelectedLang('hi'); }}
            className={`px-2.5 py-1 rounded-xl transition-all ${
              selectedLang === 'hi' ? 'bg-white dark:bg-slate-700 text-brand-600 font-black shadow-xs' : 'text-slate-500'
            }`}
          >
            हिंदी
          </button>
        </div>
      </div>

      {/* ── ARTICLE HEADER BANNER ── */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0c102a] via-[#141b44] to-[#0a0d20] text-white p-6 sm:p-8 border border-indigo-500/30 shadow-xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-[10px] font-extrabold uppercase tracking-wider px-3 py-1 rounded-full bg-brand-500/20 text-brand-300 border border-brand-500/30 font-mono">
            {item.category || 'National Affairs'}
          </span>

          <span className="text-xs text-indigo-200/90 font-semibold flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-indigo-400" />
            {formattedDate}
          </span>
        </div>

        <h1 className="text-xl sm:text-2xl lg:text-3xl font-black text-white leading-tight">
          {selectedLang === 'hi' && item.titleHi ? item.titleHi : item.title}
        </h1>
      </div>

      {/* ── 🎙️ BILINGUAL AUDIO READ-ALOUD PLAYER (ON-THE-GO REVISION) ── */}
      <AudioReadAloudPlayer
        title={item.title}
        textToRead={`${item.title}. Summary: ${item.summary}. Key Points: ${(item.keyTakeaways || []).join('. ')}`}
        textToReadHi={`${item.titleHi || item.title}. सारांश: ${item.summaryHi || item.summary}. मुख्य बिंदु: ${(item.keyTakeawaysHi || []).join('. ')}`}
        language={selectedLang}
      />

      {/* ── KEY EXAM TAKEAWAYS BOX ── */}
      {((selectedLang === 'hi' && item.keyTakeawaysHi?.length > 0) || item.keyTakeaways?.length > 0) && (
        <div className="p-5 rounded-2xl bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200/80 dark:border-indigo-800/60 space-y-3">
          <h3 className="text-xs font-black uppercase tracking-wider text-indigo-900 dark:text-indigo-300 flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 text-brand-500" />
            High-Yield Exam Takeaways (One-Liners)
          </h3>
          <ul className="space-y-2 text-xs text-indigo-950 dark:text-indigo-200">
            {(selectedLang === 'hi' && item.keyTakeawaysHi?.length > 0
              ? item.keyTakeawaysHi
              : item.keyTakeaways
            ).map((point: string, idx: number) => (
              <li key={idx} className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* ── ARTICLE FULL BODY ── */}
      <Card className="p-6 sm:p-8 space-y-6 border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 leading-relaxed text-xs sm:text-sm text-slate-800 dark:text-slate-200 whitespace-pre-line">
        {selectedLang === 'hi' && item.summaryHi ? item.summaryHi : item.summary}
      </Card>

      {/* ── INTERACTIVE 2-MIN SPEED DRILL ── */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Flame className="h-4 w-4 text-amber-500" />
            Daily MCQ Drill Based on This Capsule
          </h3>
          <span className="text-[11px] font-bold text-brand-600">Active Recall</span>
        </div>

        <div className="space-y-4">
          {practiceMCQs.map((q, qIdx) => {
            const userChoice = selectedAnswers[qIdx];
            const isAnswered = userChoice !== undefined;

            return (
              <Card key={qIdx} className="p-5 space-y-4 border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="h-6 w-6 rounded-lg bg-brand-600 text-white font-mono font-bold text-xs flex items-center justify-center">
                      {qIdx + 1}
                    </span>
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      {selectedLang === 'hi' ? q.questionHi : q.question}
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  {(selectedLang === 'hi' ? q.optionsHi : q.options).map((opt, optIdx) => {
                    const isSelected = userChoice === optIdx;
                    const isCorrect = q.correctAnswer === optIdx;

                    let optStyle = 'border-slate-200/80 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850 text-slate-700 dark:text-slate-300';
                    if (isAnswered) {
                      if (isCorrect) {
                        optStyle = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-100 font-bold';
                      } else if (isSelected) {
                        optStyle = 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-100 font-bold';
                      }
                    }

                    return (
                      <button
                        key={optIdx}
                        disabled={isAnswered}
                        onClick={() => handleSelectOption(qIdx, optIdx)}
                        className={`w-full p-3 rounded-xl border text-left text-xs flex items-center justify-between transition-all ${optStyle}`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="h-5 w-5 rounded-md bg-slate-100 dark:bg-slate-800 font-mono font-bold text-[10px] flex items-center justify-center">
                            {String.fromCharCode(65 + optIdx)}
                          </span>
                          <span>{opt}</span>
                        </div>
                        {isAnswered && isCorrect && <CheckCircle2 className="h-4 w-4 text-emerald-500" />}
                        {isAnswered && isSelected && !isCorrect && <XCircle className="h-4 w-4 text-rose-500" />}
                      </button>
                    );
                  })}
                </div>

                {isAnswered && (
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-850 text-xs text-slate-600 dark:text-slate-400 space-y-1">
                    <p className="font-bold text-slate-900 dark:text-white">Explanation:</p>
                    <p>{q.explanation}</p>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </div>

    </div>
  );
};
