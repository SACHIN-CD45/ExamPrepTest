import React, { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { 
  Clock, 
  Layers, 
  CheckCircle2, 
  HelpCircle, 
  BookOpen,
  Bookmark, 
  ChevronLeft, 
  ChevronRight, 
  RotateCcw, 
  Send, 
  Menu, 
  X,
  AlertCircle,
  ShieldAlert,
  Sparkles,
  Maximize2,
  Languages,
  ShieldCheck,
  Info,
  AlertTriangle,
  Radio,
  Lock,
  Check,
  Timer,
  Video,
  Mic,
  MicOff,
  Eye,
  EyeOff,
  UserX,
  Users,
  Volume2,
  Move,
  GripHorizontal,
  WifiOff,
  Wifi,
  RefreshCw,
  ZoomIn,
  ZoomOut,
  Hash
} from 'lucide-react';
import { useStore } from '../../../store/useStore';
import { translateBatch } from '../../../lib/translateService';
import { SUPPORTED_LANGUAGES, SupportedLanguage } from '../../../lib/i18n/translations';
import { Button, Badge, Modal, BottomSheet } from '../../../components/ui';
import { formatTime, triggerHaptic, cn } from '../../../lib/utils';
import { QuestionAttemptStatus } from '../../../types';
import { studentApi, getApiBaseUrl } from '../../../lib/api';
import { ProctoringEngine, ProctoringState, SecurityEventType } from '../../../lib/proctoringEngine';
import { savePendingOfflineAttempt } from '../../../lib/offlineSync';
import { io, Socket } from 'socket.io-client';
import { MathRenderer } from '../../../components/common/MathRenderer';

export const TestEngineScreen: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  
  const { 
    user,
    language: storeLanguage,
    setLanguage: setStoreLanguage,
    activeTest, 
    questions, 
    selectOption, 
    clearAnswer, 
    markForReview, 
    setSection, 
    setQuestionIndex, 
    decrementTimer, 
    submitTest,
    recordServerAttempt 
  } = useStore();

  const [paletteOpen, setPaletteOpen] = useState(false);
  const [submitConfirmOpen, setSubmitConfirmOpen] = useState(false);
  const [sectionSubmitModalOpen, setSectionSubmitModalOpen] = useState(false);
  const [backLeaveModalOpen, setBackLeaveModalOpen] = useState(false);
  const [isFullscreenActive, setIsFullscreenActive] = useState(true);
  
  const urlLang = searchParams.get('lang');
  const validLangs: SupportedLanguage[] = ['en', 'hi', 'mr', 'gu', 'te', 'bn'];
  const toValidLang = (val?: string | null): SupportedLanguage =>
    (val && validLangs.includes(val as SupportedLanguage)) ? (val as SupportedLanguage) : 'en';
  const storedLang = typeof window !== 'undefined' ? (localStorage.getItem('examlyn_lang') || localStorage.getItem('examlyn_preferred_lang')) : null;
  const initialLang: SupportedLanguage = urlLang ? toValidLang(urlLang) : (storedLang ? toValidLang(storedLang) : toValidLang(storeLanguage));
  const [activeLang, setActiveLang] = useState<SupportedLanguage>(initialLang);
  const [isTranslatingQ, setIsTranslatingQ] = useState(false);
  const [langToast, setLangToast] = useState<string | null>(null);
  const [dynHiTranslations, setDynHiTranslations] = useState<Record<string, string>>({});

  // Sync TestEngine language when global app language changes (supports all 6 regional languages)
  useEffect(() => {
    if (storeLanguage) {
      setActiveLang(toValidLang(storeLanguage));
    }
  }, [storeLanguage]);
  const [pipMinimized, setPipMinimized] = useState(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState<{ message: string; timestamp?: string } | null>(null);
  const [timeExtensionNotice, setTimeExtensionNotice] = useState<string | null>(null);
  const [zoomedDiagramUrl, setZoomedDiagramUrl] = useState<string | null>(null);
  const [diagramZoom, setDiagramZoom] = useState<number>(1);

  const handleKeypadPress = (val: string) => {
    triggerHaptic('light');
    const curr = String(currentAnswer?.selectedOptionId || '');
    if (val === 'Clear') {
      clearAnswer(currentQId || currentQuestion?.id);
    } else if (val === '⌫') {
      selectOption(currentQId || currentQuestion?.id, curr.slice(0, -1));
    } else {
      if (val === '.' && curr.includes('.')) return;
      if (val === '-' && curr.length > 0) return;
      selectOption(currentQId || currentQuestion?.id, curr + val);
    }
  };

  // ── DRAGGABLE PIP BOX POSITION ──
  const [pipPos, setPipPos] = useState<{ x: number; y: number }>(() => ({
    x: typeof window !== 'undefined' ? Math.max(16, window.innerWidth - 240) : 800,
    y: typeof window !== 'undefined' ? Math.max(80, window.innerHeight - 220) : 500
  }));
  const isDraggingRef = useRef(false);
  const dragOffsetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const handlePipPointerDown = (e: React.PointerEvent) => {
    isDraggingRef.current = true;
    dragOffsetRef.current = {
      x: e.clientX - pipPos.x,
      y: e.clientY - pipPos.y
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePipPointerMove = (e: React.PointerEvent) => {
    if (!isDraggingRef.current) return;
    const newX = Math.max(10, Math.min(window.innerWidth - 220, e.clientX - dragOffsetRef.current.x));
    const newY = Math.max(65, Math.min(window.innerHeight - 170, e.clientY - dragOffsetRef.current.y));
    setPipPos({ x: newX, y: newY });
  };

  const handlePipPointerUp = (e: React.PointerEvent) => {
    isDraggingRef.current = false;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch (err) {}
  };

  // ── FULLSCREEN CONTROLLER & ENFORCEMENT ──
  const requestExamFullscreen = useCallback(() => {
    try {
      const docEl = document.documentElement as any;
      if (docEl.requestFullscreen) {
        docEl.requestFullscreen().catch(() => {});
      } else if (docEl.webkitRequestFullscreen) {
        docEl.webkitRequestFullscreen();
      } else if (docEl.msRequestFullscreen) {
        docEl.msRequestFullscreen();
      }
    } catch (e) {}
  }, []);

  useEffect(() => {
    const checkFullscreen = () => {
      const isFull = Boolean(document.fullscreenElement || (document as any).webkitFullscreenElement);
      setIsFullscreenActive(isFull);
    };

    checkFullscreen();
    requestExamFullscreen();

    document.addEventListener('fullscreenchange', checkFullscreen);
    document.addEventListener('webkitfullscreenchange', checkFullscreen);

    return () => {
      document.removeEventListener('fullscreenchange', checkFullscreen);
      document.removeEventListener('webkitfullscreenchange', checkFullscreen);
    };
  }, [requestExamFullscreen]);

  // ── NETWORK CONNECTIVITY & OFFLINE AUTO-PAUSE ──
  const [isOnline, setIsOnline] = useState<boolean>(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [isCheckingConnection, setIsCheckingConnection] = useState(false);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setIsCheckingConnection(false);
      triggerHaptic('medium');
    };
    const handleOffline = () => {
      setIsOnline(false);
      triggerHaptic('heavy');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleRetryConnection = async () => {
    setIsCheckingConnection(true);
    try {
      const apiBase = getApiBaseUrl();
      const res = await fetch(`${apiBase}/health`, { method: 'GET', cache: 'no-store' });
      if (res.ok) {
        setIsOnline(true);
      }
    } catch (e) {
      // Still offline
    } finally {
      setIsCheckingConnection(false);
    }
  };

  // ── DETECT LIVE EXAM VS REGULAR PRACTICE MOCK ──
  // ONLY Live Mega Arena / Scheduled Tests get Camera & Mic. Standard mocks, subjects, topic tests, & PYQs get Screen Lock ONLY!
  const isLiveExam = Boolean(
    (activeTest.test?.type === 'live' || (activeTest.test as any)?.isLiveMegaArena) &&
    Boolean((activeTest.test as any)?.liveStartDate || (activeTest.test as any)?.startAt)
  );

  // ── AI PROCTORING & ANTI-CHEATING STATE ──
  const [warningCount, setWarningCount] = useState(0);
  const [warningModalOpen, setWarningModalOpen] = useState(false);
  const [warningReason, setWarningReason] = useState('');
  const [proctorState, setProctorState] = useState<ProctoringState>({
    isCameraActive: false,
    isAudioActive: false,
    isFacePresent: true,
    multipleFacesDetected: false,
    isSpeaking: false,
    audioDecibels: 0,
    faceMissingDurationSeconds: 0,
    voiceDurationSeconds: 0,
    totalWarnings: 0,
    lastViolationReason: ''
  });

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const proctorEngineRef = useRef<ProctoringEngine | null>(null);
  const isSubmittingRef = useRef(false);

  // ── GOVERNMENT EXAM SECTIONAL TIMING & LOCKING RULES ──
  const isSectionalTimed = Boolean(
    (activeTest.test as any)?.isSectionalTiming ||
    activeTest.test?.examName?.toLowerCase().includes('sbi') ||
    activeTest.test?.examName?.toLowerCase().includes('ibps') ||
    activeTest.test?.examName?.toLowerCase().includes('bank') ||
    activeTest.test?.examName?.toLowerCase().includes('rbi')
  );

  const totalSectionsCount = (Array.isArray(activeTest.test?.sections) && activeTest.test.sections.length > 0) ? activeTest.test.sections.length : 1;
  const sectionDurationSec = Math.max(60, Math.floor((activeTest.test?.durationMinutes || 60) * 60 / totalSectionsCount));
  
  const [sectionTimerSeconds, setSectionTimerSeconds] = useState<number>(sectionDurationSec);
  const [completedSectionIds, setCompletedSectionIds] = useState<string[]>([]);

  // Auto-recover questions if page was refreshed during active exam
  useEffect(() => {
    // First try recovering from custom localStorage drills
    if ((!activeTest.test || activeTest.testId !== id) && id) {
      try {
        const stored = localStorage.getItem('examlyn_custom_drills');
        if (stored) {
          const parsed = JSON.parse(stored);
          const custom = parsed[id];
          if (custom && custom.test && custom.questions) {
            useStore.getState().startTest(custom.test, custom.questions);
            return;
          }
        }
      } catch (e) {}
    }

    if (activeTest.test && activeTest.testId === id && (!questions || questions.length === 0)) {
      studentApi.getTestById(id).then((serverTest) => {
        if (serverTest && Array.isArray(serverTest.questions) && serverTest.questions.length > 0) {
          const timestamp = new Date().toISOString();
          const formatted = serverTest.questions.map((q: any, idx: number) => {
            const rawOpts = Array.isArray(q?.options) ? q.options : [];
            const safeOpts = rawOpts.map((opt: any, optIdx: number) => {
              if (typeof opt === 'string') {
                return {
                  id: ['A','B','C','D','E','F'][optIdx] || String.fromCharCode(65 + optIdx),
                  text: opt,
                  textHi: '',
                  imageUrl: ''
                };
              }
              return {
                id: opt?.id || ['A','B','C','D','E','F'][optIdx] || String.fromCharCode(65 + optIdx),
                text: opt?.text || '',
                textHi: opt?.textHi && opt.textHi !== opt.text ? opt.textHi : '',
                imageUrl: opt?.imageUrl || opt?.image || ''
              };
            });

            return {
              ...q,
              id: q?.id || q?._id || `q_${idx}`,
              text: q?.questionText || q?.text || 'Question Prompt',
              textHi: q?.questionTextHi || q?.textHi || '',
              options: safeOpts,
              correctOptionId: q?.correctAnswer || q?.correctOptionId || null,
              explanation: q?.explanation || '',
              explanationHi: q?.explanationHi || '',
              subjectId: q?.subjectId || 'general',
              subjectName: q?.subjectName || 'General Section',
              difficulty: q?.difficulty || 'medium',
              examIds: Array.isArray(q?.examIds) ? q.examIds : [],
              tags: Array.isArray(q?.tags) ? q.tags : [],
              createdAt: q?.createdAt || timestamp
            };
          });

          useStore.setState({ questions: formatted });
        }
      }).catch((err) => console.warn('Could not auto-recover questions:', err));
    }
  }, [activeTest.test, activeTest.testId, id, questions]);

  // If no active test initialized, redirect back to instructions
  useEffect(() => {
    if (!activeTest.test || activeTest.testId !== id) {
      // Check if drill exists in localStorage first before redirecting
      try {
        const stored = localStorage.getItem('examlyn_custom_drills');
        if (stored && id && JSON.parse(stored)[id]) {
          return;
        }
      } catch (e) {}
      navigate(`/user/tests/${id}/instructions`);
    }
  }, [activeTest.test, activeTest.testId, id, navigate]);

  // Overall test timer decrement (PAUSES AUTOMATICALLY WHEN OFFLINE)
  useEffect(() => {
    if (activeTest.isCompleted || activeTest.timeRemainingSeconds <= 0) {
      if (activeTest.timeRemainingSeconds <= 0 && !activeTest.isCompleted && !isSubmittingRef.current) {
        isSubmittingRef.current = true;
        const result = submitTest();
        if (result) navigate(`/user/results/${result.id}`);
      }
      return;
    }

    const timer = setInterval(() => {
      // FREEZE TIMER IF NETWORK DISCONNECTED
      if (!isOnline) return;

      decrementTimer();
      if (isSectionalTimed) {
        setSectionTimerSeconds((prev) => {
          if (prev <= 1) {
            handleSectionTimeExpiry();
            return sectionDurationSec;
          }
          return prev - 1;
        });
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [activeTest.isCompleted, activeTest.timeRemainingSeconds, isOnline, decrementTimer, submitTest, navigate, isSectionalTimed, sectionDurationSec]);

  // ── INITIALIZE PROCTORING ENGINE ──
  useEffect(() => {
    if (!activeTest.test) return;

    const attemptId = activeTest.testId || id || 'active_attempt';
    const engine = new ProctoringEngine(attemptId, (state, eventType, reason) => {
      setProctorState({ ...state });

      if (eventType && reason) {
        triggerHaptic('heavy');
        setWarningReason(reason);
        setWarningCount(state.totalWarnings);

        if (eventType === 'BACK_BUTTON_ATTEMPT') {
          setBackLeaveModalOpen(true);
        } else if (state.totalWarnings >= 5) {
          // 5th Strike: Immediate Force Auto-Submit
          if (!isSubmittingRef.current) {
            isSubmittingRef.current = true;
            setWarningModalOpen(false);
            const result = submitTest();
            if (result) {
              navigate(`/user/results/${result.id}?reason=proctor_disqualified&warnings=${state.totalWarnings}`);
            }
          }
        } else {
          setWarningModalOpen(true);
        }
      }
    });

    proctorEngineRef.current = engine;

    // Enable camera & mic ONLY if this is a Live Arena Exam
    engine.initialize(videoRef.current, { enableCameraAndAudio: isLiveExam });

    return () => {
      engine.destroy();
    };
  }, [activeTest.test, activeTest.testId, id, isLiveExam, submitTest, navigate]);

  // ── REAL-TIME SOCKET.IO ENGINE (Live Tests, Time Extensions, Broadcast Alerts) ──
  useEffect(() => {
    if (!activeTest.test || !id) return;

    let socket: Socket | null = null;
    try {
      const apiBase = getApiBaseUrl();
      const socketUrl = apiBase.replace(/\/api$/, '');
      
      socket = io(socketUrl, {
        transports: ['websocket', 'polling'],
        reconnectionAttempts: 5,
        reconnectionDelay: 2000,
      });

      socket.on('connect', () => {
        socket?.emit('join_live_test', {
          testId: id,
          userId: user?.id || (user as any)?._id || 'candidate_anonymous'
        });
      });

      // 1. Time Extension Listener
      socket.on('live_test_time_extended', (data: { testId: string; additionalMinutes: number; announcement?: string }) => {
        if (String(data.testId) === String(id)) {
          triggerHaptic('heavy');
          const extraSecs = (data.additionalMinutes || 5) * 60;
          useStore.setState((state) => ({
            activeTest: {
              ...state.activeTest,
              timeRemainingSeconds: state.activeTest.timeRemainingSeconds + extraSecs
            }
          }));
          setTimeExtensionNotice(data.announcement || `⏱️ +${data.additionalMinutes} Minutes Added by Exam Controller!`);
          setTimeout(() => setTimeExtensionNotice(null), 8000);
        }
      });

      // 2. Live Broadcast Announcement Listener
      const handleAnnouncement = (data: { testId?: string; message: string; timestamp?: string }) => {
        if (!data.testId || String(data.testId) === String(id)) {
          triggerHaptic('heavy');
          setLiveAnnouncement({
            message: data.message,
            timestamp: data.timestamp || new Date().toISOString()
          });
        }
      };
      socket.on('live_test_announcement', handleAnnouncement);
      socket.on('live_announcement', handleAnnouncement);

      // 3. Status Changed (Remote test end / pause)
      socket.on('live_test_status_changed', (data: { testId: string; status: string }) => {
        if (String(data.testId) === String(id)) {
          if (data.status === 'completed' && !isSubmittingRef.current) {
            isSubmittingRef.current = true;
            alert('Exam has been concluded by the Exam Controller. Auto-submitting your attempt now...');
            const result = submitTest();
            if (result) navigate(`/user/results/${result.id}`);
          }
        }
      });
    } catch (e) {
      console.warn('Socket connection fallback:', e);
    }

    return () => {
      if (socket) {
        socket.disconnect();
      }
    };
  }, [activeTest.test, id, user, submitTest, navigate]);

  // Auto-transition when section timer expires (Official CBT standard)
  const handleSectionTimeExpiry = useCallback(() => {
    if (!activeTest.test) return;
    const test = activeTest.test;
    const currentSecId = activeTest.currentSectionId;
    const currentSecIdx = test.sections.findIndex(s => s.id === currentSecId);

    setCompletedSectionIds(prev => Array.from(new Set([...prev, currentSecId])));

    if (currentSecIdx < test.sections.length - 1) {
      const nextSec = test.sections[currentSecIdx + 1];
      setSection(nextSec.id);
      setQuestionIndex(0);
      setSectionTimerSeconds(sectionDurationSec);
      triggerHaptic('heavy');
    } else {
      if (!isSubmittingRef.current) {
        isSubmittingRef.current = true;
        const result = submitTest();
        if (result) navigate(`/user/results/${result.id}`);
      }
    }
  }, [activeTest.test, activeTest.currentSectionId, setSection, setQuestionIndex, sectionDurationSec, submitTest, navigate]);

  // Manual Section Submission
  const handleConfirmSectionSubmit = () => {
    if (!activeTest.test) return;
    setSectionSubmitModalOpen(false);
    triggerHaptic('heavy');

    const test = activeTest.test;
    const currentSecId = activeTest.currentSectionId;
    const currentSecIdx = test.sections.findIndex(s => s.id === currentSecId);

    setCompletedSectionIds(prev => Array.from(new Set([...prev, currentSecId])));

    if (currentSecIdx < test.sections.length - 1) {
      const nextSec = test.sections[currentSecIdx + 1];
      setSection(nextSec.id);
      setQuestionIndex(0);
      setSectionTimerSeconds(sectionDurationSec);
    } else {
      handleFinalSubmit();
    }
  };

  const [isSubmittingServer, setIsSubmittingServer] = useState(false);

  const testHasAnyHindi = useMemo(() => {
    if (!Array.isArray(questions) || questions.length === 0) return false;
    return questions.some((q: any) => {
      if (!q) return false;
      const opts = Array.isArray(q.options) ? q.options : [];
      return Boolean(q.textHi || q.questionTextHi || opts.some((o: any) => o && (typeof o === 'string' ? false : Boolean(o.textHi))));
    });
  }, [questions]);

  // Real-time batch auto-translation for ALL regional languages (hi, mr, gu, te, bn)
  useEffect(() => {
    if (activeLang === 'en' || !activeTest.test || !Array.isArray(questions) || questions.length === 0) return;
    const activeSec = (Array.isArray(activeTest.test.sections) && activeTest.test.sections.length > 0)
      ? (activeTest.test.sections.find(s => s.id === activeTest.currentSectionId) || activeTest.test.sections[0])
      : null;
    const qId = activeSec?.questionIds?.[activeTest.currentQuestionIndex];
    const q: any = (qId ? questions.find(item => item.id === qId || (item as any)._id === qId || String(item.id) === String(qId)) : undefined)
      || questions[activeTest.currentQuestionIndex]
      || questions[0];
    if (!q) return;

    const cacheKey = (txt: string) => `${activeLang}:${txt}`;
    const toTranslate: string[] = [];
    const promptEn = String(q.text || q.questionText || '').trim();
    const hasNativeHi = activeLang === 'hi' && Boolean(q.textHi || q.questionTextHi);
    if (promptEn && !hasNativeHi && !dynHiTranslations[cacheKey(promptEn)]) {
      toTranslate.push(promptEn);
    }
    const passageEn = String(q.passage || q.direction || q.puzzleInfo || '').trim();
    const hasNativePassageHi = activeLang === 'hi' && Boolean(q.passageHi);
    if (passageEn && !hasNativePassageHi && !dynHiTranslations[cacheKey(passageEn)]) {
      toTranslate.push(passageEn);
    }
    (Array.isArray(q.options) ? q.options : []).forEach((opt: any) => {
      if (opt && typeof opt === 'object') {
        const optEn = String(opt.text || '').trim();
        const hasNativeOptHi = activeLang === 'hi' && Boolean(opt.textHi && opt.textHi !== optEn);
        if (optEn && !hasNativeOptHi && !dynHiTranslations[cacheKey(optEn)]) {
          toTranslate.push(optEn);
        }
      }
    });

    if (toTranslate.length === 0) return;
    let cancelled = false;
    setIsTranslatingQ(true);
    translateBatch(toTranslate, activeLang)
      .then((map) => {
        if (!cancelled && map && Object.keys(map).length > 0) {
          const prefixed: Record<string, string> = {};
          for (const [k, v] of Object.entries(map)) {
            prefixed[`${activeLang}:${k}`] = v;
          }
          setDynHiTranslations((prev) => ({ ...prev, ...prefixed }));
        }
      })
      .finally(() => {
        if (!cancelled) setIsTranslatingQ(false);
      });
    return () => { cancelled = true; };
  }, [activeLang, activeTest.currentQuestionIndex, activeTest.currentSectionId, activeTest.test, questions]);

  if (!activeTest.test || activeTest.testId !== id || (!questions || questions.length === 0)) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4 select-none">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-2xl p-8 text-center space-y-4 shadow-sm border border-slate-200 dark:border-slate-800 animate-fade-in">
          <div className="h-9 w-9 rounded-full border-2 border-brand-500/30 border-t-brand-600 animate-spin mx-auto" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">Connecting CBT Exam Session...</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">Verifying exam session and loading questions...</p>
        </div>
      </div>
    );
  }

  const test = activeTest.test;
  const currentSec = (Array.isArray(test.sections) && test.sections.length > 0)
    ? (test.sections.find(s => s.id === activeTest.currentSectionId) || test.sections[0])
    : { id: 'sec_1', name: 'General Section', questionIds: [], positiveMarks: test.positiveMarks !== undefined ? test.positiveMarks : 1, negativeMarks: test.negativeMarks !== undefined ? test.negativeMarks : 0 };

  const currentQId = (Array.isArray(currentSec.questionIds) && currentSec.questionIds.length > 0)
    ? currentSec.questionIds[activeTest.currentQuestionIndex]
    : undefined;

  const currentQuestion = 
    (currentQId ? questions.find(q => q.id === currentQId || (q as any)._id === currentQId || String((q as any)._id) === String(currentQId) || String(q.id) === String(currentQId)) : undefined) ||
    questions[activeTest.currentQuestionIndex] ||
    questions[0];

  const currentAnswer = currentQId ? activeTest.answers?.[currentQId] : undefined;

  const currentQHasHindi = Boolean(
    currentQuestion?.textHi || 
    (currentQuestion as any)?.questionTextHi || 
    (currentQuestion?.options && Array.isArray(currentQuestion.options) && currentQuestion.options.some((o: any) => o && (typeof o === 'string' ? false : Boolean(o.textHi))))
  );

  // Status counts for CURRENT active section
  let answeredCount = 0;
  let markedCount = 0;
  let notAnsweredCount = 0;
  let unvisitedCount = 0;

  (Array.isArray(currentSec.questionIds) ? currentSec.questionIds : []).forEach((qid) => {
    const ans = activeTest.answers?.[qid];
    if (ans?.status === 'answered') answeredCount++;
    else if (ans?.status === 'marked_for_review' || ans?.status === 'answered_and_marked') markedCount++;
    else if (ans?.status === 'not_answered') notAnsweredCount++;
    else unvisitedCount++;
  });

  const isCurrentSecLastQuestion = activeTest.currentQuestionIndex >= (currentSec.questionIds?.length || 1) - 1;
  const isOverallLastSection = (Array.isArray(test.sections) ? test.sections : []).findIndex(s => s.id === currentSec.id) === (test.sections?.length || 1) - 1;

  const handleNext = () => {
    triggerHaptic('light');

    if (currentQId && (!currentAnswer || currentAnswer.status === 'unvisited')) {
      useStore.setState((state) => ({
        activeTest: {
          ...state.activeTest,
          answers: {
            ...state.activeTest.answers,
            [currentQId]: {
              questionId: currentQId,
              status: 'not_answered',
              timeSpentSeconds: 1
            }
          }
        }
      }));
    }

    if (currentSec.questionIds && activeTest.currentQuestionIndex < currentSec.questionIds.length - 1) {
      setQuestionIndex(activeTest.currentQuestionIndex + 1);
    } else {
      if (isSectionalTimed) {
        setSectionSubmitModalOpen(true);
      } else {
        const secIdx = test.sections.findIndex(s => s.id === currentSec.id);
        if (secIdx >= 0 && secIdx < test.sections.length - 1) {
          setSection(test.sections[secIdx + 1].id);
          setQuestionIndex(0);
        } else {
          setSubmitConfirmOpen(true);
        }
      }
    }
  };

  const handlePrevious = () => {
    triggerHaptic('light');
    if (activeTest.currentQuestionIndex > 0) {
      setQuestionIndex(activeTest.currentQuestionIndex - 1);
    } else {
      if (!isSectionalTimed) {
        const secIdx = test.sections.findIndex(s => s.id === currentSec.id);
        if (secIdx > 0) {
          const prevSec = test.sections[secIdx - 1];
          setSection(prevSec.id);
          setQuestionIndex(Math.max(0, prevSec.questionIds.length - 1));
        }
      }
    }
  };

  const handleFinalSubmit = async (reason?: string) => {
    triggerHaptic('heavy');
    setSubmitConfirmOpen(false);
    setBackLeaveModalOpen(false);
    setIsSubmittingServer(true);
    isSubmittingRef.current = true;
    
    const localResult = submitTest();
    let targetAttemptId = localResult?.id;
    let isOfflineBuffered = false;

    try {
      if (test.id && !test.id.startsWith('mock-')) {
        const timeSpent = Math.max(1, (test.durationMinutes * 60) - activeTest.timeRemainingSeconds);
        
        if (typeof navigator !== 'undefined' && !navigator.onLine) {
          // Device is completely offline: buffer to offline sync queue immediately
          savePendingOfflineAttempt({
            id: targetAttemptId || `attempt-${Date.now()}`,
            testId: test.id,
            testTitle: test.title,
            examName: test.examName,
            userName: user?.name || 'Candidate',
            timeSpentSeconds: timeSpent,
            answers: activeTest.answers || {}
          });
          isOfflineBuffered = true;
        } else {
          const serverRes = await studentApi.submitTest({
            testId: test.id,
            userName: user?.name || 'Candidate',
            timeSpentSeconds: timeSpent,
            answers: activeTest.answers || {}
          });
          if (serverRes?.attempt) {
            recordServerAttempt(serverRes.attempt);
            targetAttemptId = String(serverRes.attempt.id || serverRes.attempt._id);
          }
        }
      }
    } catch (e) {
      console.warn('Network submission failed, safely buffering to offline sync queue:', e);
      if (test.id && !test.id.startsWith('mock-')) {
        const timeSpent = Math.max(1, (test.durationMinutes * 60) - activeTest.timeRemainingSeconds);
        savePendingOfflineAttempt({
          id: targetAttemptId || `attempt-${Date.now()}`,
          testId: test.id,
          testTitle: test.title,
          examName: test.examName,
          userName: user?.name || 'Candidate',
          timeSpentSeconds: timeSpent,
          answers: activeTest.answers || {}
        });
        isOfflineBuffered = true;
      }
    } finally {
      setIsSubmittingServer(false);
    }

    if (targetAttemptId) {
      navigate(`/user/results/${targetAttemptId}${reason ? `?reason=${reason}` : isOfflineBuffered ? '?offline=true' : ''}`);
    } else {
      navigate('/user/home');
    }
  };

  const getStatusColor = (status?: QuestionAttemptStatus) => {
    switch (status) {
      case 'answered':
        return 'bg-emerald-500 text-white border-emerald-600 font-black';
      case 'marked_for_review':
        return 'bg-purple-600 text-white border-purple-700 font-bold';
      case 'answered_and_marked':
        return 'bg-purple-600 text-white border-purple-700 font-bold relative after:content-[""] after:absolute after:bottom-1 after:right-1 after:w-2 after:h-2 after:bg-emerald-400 after:rounded-full';
      case 'not_answered':
        return 'bg-amber-500 text-white border-amber-600 font-bold';
      case 'unvisited':
      default:
        return 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700';
    }
  };

  return (
    <div className="flex flex-col h-[100dvh] bg-slate-50 dark:bg-slate-950 select-none overflow-hidden font-sans">
      
      {/* ─────────────────────────────────────────────────────────────
          1. TOP APP BAR (EXAM TITLE, TIMER, PROCTORING, SUBMIT)
      ───────────────────────────────────────────────────────────── */}
      <header className="h-14 sm:h-16 px-4 sm:px-6 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between z-20 shrink-0">
        
        {/* Left: Test info */}
        <div className="flex items-center gap-3 min-w-0">
          <img 
            src="/weblogoexamlyn.webp" 
            alt="Examlyn CBT" 
            className="h-8 sm:h-9 w-auto object-contain hidden sm:block shrink-0 mr-1" 
          />
          <div className="h-8 w-8 sm:h-9 sm:w-9 rounded-xl bg-brand-600 text-white font-black text-xs flex items-center justify-center shrink-0 shadow-sm">
            CBT
          </div>
          <div className="min-w-0">
            <h1 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white truncate flex items-center gap-2">
              <span>{test.title}</span>
              <span className="hidden xl:inline-block px-2 py-0.5 rounded-md bg-brand-500/10 text-brand-600 dark:text-brand-400 text-[10px] font-mono font-bold border border-brand-500/20">
                Roll: {user?.rollNumber || (user?.id ? 'EXM-2026-' + user.id.slice(-6).toUpperCase() : 'EXM-2026-LIVE89')}
              </span>
            </h1>
            <p className="text-[11px] text-slate-400 font-medium truncate">
              {currentSec.name} • Question {activeTest.currentQuestionIndex + 1}/{(currentSec.questionIds?.length || 1)}
            </p>
          </div>
        </div>

        {/* Right: Timers, Proctoring indicator, and Action Buttons */}
        <div className="flex items-center gap-2 sm:gap-4 shrink-0">
          
          {/* Security Status Indicator */}
          <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 shadow-2xs">
            <ShieldCheck className="h-4 w-4 text-emerald-500" />
            <span>{isLiveExam ? 'AI Proctored Live' : 'Secure CBT Exam'}</span>
            
            {/* Live Face Pill for Live Tests */}
            {isLiveExam && (
              <span className={cn(
                "px-1.5 py-0.5 rounded text-[10px] font-black uppercase tracking-wider",
                !proctorState.isFacePresent
                  ? "bg-rose-500 text-white animate-pulse"
                  : proctorState.multipleFacesDetected
                  ? "bg-amber-500 text-white"
                  : "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400"
              )}>
                {!proctorState.isFacePresent ? 'No Face' : proctorState.multipleFacesDetected ? 'Multi Face' : 'Live ✓'}
              </span>
            )}

            {/* Warning Pill */}
            {warningCount > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[10px] font-black animate-pulse">
                {warningCount}/5 Strikes
              </span>
            )}
          </div>

          {/* Sectional Timer (Government / Banking Pattern) */}
          {isSectionalTimed && (
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs font-black font-mono shadow-2xs">
              <Timer className="h-3.5 w-3.5 text-amber-500 animate-spin" style={{ animationDuration: '3s' }} />
              <span>Sec: {formatTime(sectionTimerSeconds)}</span>
            </div>
          )}

          {/* Total Test Countdown Clock */}
          <div className={cn(
            "flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs sm:text-sm font-black font-mono shadow-2xs",
            activeTest.timeRemainingSeconds < 300
              ? "bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-900 animate-pulse"
              : "bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white border-slate-200 dark:border-slate-700"
          )}>
            <Clock className="h-4 w-4 shrink-0 text-brand-500" />
            <span>{formatTime(activeTest.timeRemainingSeconds)}</span>
          </div>

          {/* Mobile Palette Drawer Toggle */}
          <button
            onClick={() => setPaletteOpen(true)}
            className="lg:hidden touch-target h-9 w-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-300"
            title="Question Palette"
          >
            <Menu className="h-4 w-4" />
          </button>

          {/* Direct Submit Button */}
          <Button
            variant="danger"
            size="sm"
            onClick={() => setSubmitConfirmOpen(true)}
            className="text-xs font-black px-3 py-1.5 rounded-xl shadow-sm"
          >
            Submit
          </Button>
        </div>
      </header>

      {/* ─────────────────────────────────────────────────────────────
          LIVE CONTROLLER NOTIFICATION (Time Extensions)
      ───────────────────────────────────────────────────────────── */}
      {timeExtensionNotice && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 animate-bounce bg-emerald-600 text-white px-5 py-2.5 rounded-full shadow-2xl flex items-center gap-2 border border-emerald-400 font-black text-xs ring-4 ring-emerald-500/20">
          <Clock className="h-4 w-4 shrink-0 text-white animate-spin" style={{ animationDuration: '4s' }} />
          <span>{timeExtensionNotice}</span>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          2. SECTION NAVIGATION TABS (WITH SECTION LOCK ENFORCEMENT)
      ───────────────────────────────────────────────────────────── */}
      <div className="h-11 px-4 sm:px-6 bg-slate-100/90 dark:bg-slate-900/90 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0 z-10">
        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 shrink-0 mr-1 hidden sm:inline">
          Sections:
        </span>
        {test.sections.map((sec, sIdx) => {
          const isSelected = sec.id === currentSec.id;
          const isCompleted = completedSectionIds.includes(sec.id);
          const isLocked = isSectionalTimed && !isSelected && !isCompleted && sIdx > test.sections.findIndex(s => s.id === currentSec.id);
          const isPastLocked = isSectionalTimed && isCompleted && !isSelected;

          return (
            <button
              key={sec.id}
              disabled={isLocked || isPastLocked}
              onClick={() => {
                if (isLocked || isPastLocked) return;
                triggerHaptic('light');
                setSection(sec.id);
              }}
              className={cn(
                "touch-target px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap shrink-0 border flex items-center gap-1.5",
                isSelected
                  ? "bg-brand-600 text-white border-brand-600 shadow-2xs"
                  : isPastLocked
                  ? "bg-slate-200 dark:bg-slate-800/50 text-slate-400 border-slate-300 dark:border-slate-800 cursor-not-allowed line-through opacity-70"
                  : isLocked
                  ? "bg-slate-100 dark:bg-slate-850 text-slate-400 border-slate-200 dark:border-slate-800 cursor-not-allowed opacity-60"
                  : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:border-slate-300"
              )}
            >
              {isPastLocked && <Check className="h-3 w-3 text-emerald-500" />}
              {isLocked && <Lock className="h-3 w-3 text-slate-400" />}
              <span>{sec.name} ({(Array.isArray(sec.questionIds) ? sec.questionIds.length : 0)})</span>
            </button>
          );
        })}
      </div>

      {/* ─────────────────────────────────────────────────────────────
          3. MAIN ENGINE SPLIT VIEW
      ───────────────────────────────────────────────────────────── */}
      <div className="flex-1 flex overflow-hidden relative">
        
        {/* ── LEFT: QUESTION & OPTIONS CONTAINER (WITH OFFICIAL WATERMARK) ── */}
        <div className="flex-1 flex flex-col justify-between overflow-y-auto p-4 sm:p-6 lg:p-8 max-w-4xl w-full mx-auto pb-28 lg:pb-8 relative">
          
          {/* ── OFFICIAL BRAND WATERMARK ON QUESTION PAPER (ANTI-CHEATING SECURITY) ── */}
          <div className="pointer-events-none select-none absolute inset-0 flex flex-col items-center justify-center overflow-hidden z-0">
            <img 
              src="/weblogoexamlyn.webp" 
              alt="" 
              className="w-72 sm:w-[460px] max-w-[85%] opacity-[0.06] dark:opacity-[0.035] object-contain rotate-[-10deg] filter grayscale contrast-125" 
            />
            <div className="text-[10px] sm:text-xs font-mono font-bold tracking-widest text-slate-900/10 dark:text-white/10 uppercase rotate-[-10deg] mt-2 select-none">
              EXAMLYN SECURE CBT • ROLL: {user?.rollNumber || (user?.id ? 'EXM-2026-' + user.id.slice(-6).toUpperCase() : 'EXM-2026-LIVE89')} • {user?.name || 'Candidate Aspirant'}
            </div>
          </div>

          <div className="space-y-6 relative z-10">
            
            {/* Question Header & Marks Badge */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <span className="text-sm sm:text-base font-black text-brand-600 dark:text-brand-400">
                  Question {activeTest.currentQuestionIndex + 1}
                </span>
                <span className="text-xs text-slate-400 font-medium">of {(currentSec.questionIds?.length || 1)}</span>
              </div>

              <div className="flex items-center gap-2.5">
                {/* ── FULL 6-LANGUAGE REGIONAL SWITCHER (EN · HI · MR · GU · TE · BN) ── */}
                <div className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-2 py-1 text-xs font-bold shadow-2xs">
                  <Languages className="w-3.5 h-3.5 text-brand-700 dark:text-brand-400 shrink-0" />
                  <select
                    aria-label="Question Language"
                    value={activeLang}
                    onChange={(e) => {
                      triggerHaptic('light');
                      const next = toValidLang(e.target.value);
                      setActiveLang(next);
                      setStoreLanguage(next);
                      localStorage.setItem('examlyn_preferred_lang', next);
                      localStorage.setItem('examlyn_lang', next);
                      if (typeof document !== 'undefined') document.documentElement.lang = next;
                      if (next !== 'en' && !(next === 'hi' && currentQHasHindi)) {
                        const langObj = SUPPORTED_LANGUAGES.find(l => l.code === next);
                        setLangToast(`Translating question to ${langObj?.nativeName || next.toUpperCase()}...`);
                        setTimeout(() => setLangToast(null), 2200);
                      }
                    }}
                    className="bg-transparent text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none cursor-pointer pr-1"
                  >
                    {SUPPORTED_LANGUAGES.map(l => (
                      <option key={l.code} value={l.code} className="text-slate-900 bg-white">
                        {l.shortLabel} · {l.nativeName}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-1.5 font-mono">
                  <Badge variant="success" size="sm">+{currentSec.positiveMarks !== undefined ? currentSec.positiveMarks : 1}</Badge>
                  {currentSec.negativeMarks !== undefined && Number(currentSec.negativeMarks) === 0 ? (
                    <Badge variant="default" size="sm">0 Neg</Badge>
                  ) : (
                    <Badge variant="danger" size="sm">-{currentSec.negativeMarks !== undefined ? currentSec.negativeMarks : 0.50}</Badge>
                  )}
                </div>
              </div>
            </div>

            {/* Language Guidance Banner */}
            {langToast && (
              <div className="px-3.5 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/80 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 text-xs font-medium flex items-center gap-2 animate-fade-in">
                <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span>{langToast}</span>
              </div>
            )}

            {/* Question Text & Options (protected from TreeWalker DOM mutation) */}
            {currentQuestion ? (
              <div className="space-y-4" data-no-dom-translate="true">
                {/* ── PASSAGE / COMPREHENSION / PUZZLE DIRECTION BOX ── */}
                {(() => {
                  const rawPassage = (currentQuestion as any).passage || (currentQuestion as any).direction || (currentQuestion as any).puzzleInfo || (currentQuestion as any).directionHi;
                  const passageText = activeLang === 'en'
                    ? rawPassage
                    : (activeLang === 'hi' && (currentQuestion as any).passageHi)
                      ? (currentQuestion as any).passageHi
                      : ((rawPassage && dynHiTranslations[`${activeLang}:${String(rawPassage).trim()}`]) || rawPassage);
                  if (!passageText) return null;
                  return (
                    <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-slate-800 dark:text-slate-200 text-sm leading-relaxed whitespace-pre-line shadow-xs">
                      <div className="flex items-center gap-2 mb-2 font-bold text-amber-700 dark:text-amber-400 text-xs uppercase tracking-wider">
                        <BookOpen className="w-4 h-4 shrink-0" />
                        <span>Comprehension Passage / Direction</span>
                      </div>
                      <div className="prose prose-sm dark:prose-invert max-w-none font-medium">
                        <MathRenderer text={passageText} />
                      </div>
                    </div>
                  );
                })()}
                <div className={cn(
                  "text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-relaxed whitespace-pre-line tracking-tight",
                  activeLang !== 'en' && "font-hindi text-lg sm:text-xl font-semibold leading-relaxed"
                )}>
                  <MathRenderer
                    text={(() => {
                      const promptEn = String(currentQuestion.text || (currentQuestion as any).questionText || 'Question Prompt').trim();
                      if (activeLang === 'en') return promptEn;
                      if (activeLang === 'hi' && (currentQuestion.textHi || (currentQuestion as any).questionTextHi)) {
                        return currentQuestion.textHi || (currentQuestion as any).questionTextHi;
                      }
                      return dynHiTranslations[`${activeLang}:${promptEn}`] || promptEn;
                    })()}
                  />
                </div>

                {activeLang !== 'en' && isTranslatingQ && (
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-brand-50 dark:bg-brand-950/50 border border-brand-200 dark:border-brand-800/60 text-brand-700 dark:text-brand-300 text-[11px] font-semibold">
                    <RefreshCw className="w-3 h-3 animate-spin shrink-0" />
                    <span>Translating question to {SUPPORTED_LANGUAGES.find(l => l.code === activeLang)?.nativeName || activeLang}...</span>
                  </div>
                )}

                {/* ── QUESTION DIAGRAM / FIGURE LIGHTBOX VIEWER ── */}
                {(() => {
                  const figureUrl = currentQuestion.imageUrl || (currentQuestion as any).image || (currentQuestion as any).diagramUrl;
                  if (!figureUrl) return null;
                  return (
                    <div className="relative group my-3 inline-block max-w-full">
                      <div className="overflow-hidden rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 shadow-sm inline-block">
                        <img
                          src={figureUrl}
                          alt="Question Diagram"
                          className="max-h-72 max-w-full rounded-xl object-contain cursor-zoom-in hover:opacity-95 transition-opacity"
                          onClick={() => {
                            setZoomedDiagramUrl(figureUrl);
                            setDiagramZoom(1);
                          }}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setZoomedDiagramUrl(figureUrl);
                          setDiagramZoom(1);
                        }}
                        className="mt-1.5 px-3 py-1 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-brand-600 text-white text-[11px] font-bold flex items-center gap-1.5 shadow-xs cursor-pointer transition-colors"
                      >
                        <ZoomIn className="w-3.5 h-3.5 text-brand-400" />
                        <span>Click to Enlarge / Zoom Figure 🔍</span>
                      </button>
                    </div>
                  );
                })()}

                {/* ── MATCH THE FOLLOWING DUAL COLUMN TABLE ── */}
                {(() => {
                  if (!currentQuestion) return null;
                  const qType = (currentQuestion as any)?.questionType;
                  const colA = (currentQuestion as any)?.columnA;
                  const colB = (currentQuestion as any)?.columnB;
                  if ((qType === 'match_the_following' || qType === 'matrix_match') && Array.isArray(colA) && colA.length > 0) {
                    const maxRows = Math.max(colA.length, (Array.isArray(colB) ? colB.length : 0));
                    return (
                      <div className="my-4 rounded-2xl border-2 border-slate-200 dark:border-slate-700 overflow-hidden bg-slate-50 dark:bg-slate-850/80 shadow-xs max-w-2xl">
                        <div className="grid grid-cols-2 bg-slate-200/80 dark:bg-slate-800 px-4 py-2.5 border-b border-slate-300 dark:border-slate-700 text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200">
                          <div className="flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-brand-500"></span>
                            <span>List I (Column A)</span>
                          </div>
                          <div className="flex items-center gap-1.5 border-l border-slate-300 dark:border-slate-700 pl-3">
                            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                            <span>List II (Column B)</span>
                          </div>
                        </div>
                        <div className="divide-y divide-slate-200 dark:divide-slate-700/60 text-xs sm:text-sm">
                          {Array.from({ length: maxRows }).map((_, rIdx) => {
                            const itemA = colA[rIdx];
                            const itemB = Array.isArray(colB) ? colB[rIdx] : null;
                            return (
                              <div key={rIdx} className="grid grid-cols-2 p-3 gap-3 hover:bg-white/60 dark:hover:bg-slate-800/40 transition-colors">
                                <div className="font-medium text-slate-900 dark:text-white flex items-start gap-2">
                                  {itemA && (
                                    <>
                                      <span className="font-black text-brand-600 dark:text-brand-400 shrink-0">({itemA.id || String.fromCharCode(65 + rIdx)})</span>
                                      <MathRenderer text={itemA.text} inline />
                                    </>
                                  )}
                                </div>
                                <div className="font-medium text-slate-900 dark:text-white flex items-start gap-2 border-l border-slate-200 dark:border-slate-700/40 pl-3">
                                  {itemB && (
                                    <>
                                      <span className="font-black text-emerald-600 dark:text-emerald-400 shrink-0">({itemB.id || `${rIdx + 1}`})</span>
                                      <MathRenderer text={itemB.text} inline />
                                    </>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  }
                  return null;
                })()}

                {/* ── HYBRID ENGINE: OBJECTIVE MCQS VS NUMERICAL VS SUBJECTIVE ── */}
                {(() => {
                  if (!currentQuestion) return null;
                  const qType = (currentQuestion as any)?.questionType;
                  const isNumerical = qType === 'numerical' || (currentQuestion as any)?.numericalRange || ((!currentQuestion?.options || currentQuestion.options.length === 0) && /^[+-]?\d+(?:\.\d+)?$/.test(String((currentQuestion as any)?.correctAnswer || currentQuestion?.correctOptionId || (currentQuestion as any)?.blankAnswer || '')));
                  const isFillBlank = qType === 'fill_blank' || (!isNumerical && (!currentQuestion?.options || currentQuestion.options.length === 0) && (currentQuestion as any)?.blankAnswer);
                  const isSubjective = qType === 'subjective' || qType === 'descriptive' || (!isNumerical && !isFillBlank && (!currentQuestion?.options || currentQuestion.options.length === 0));

                  if (isNumerical || isFillBlank) {
                    return (
                      <div className="space-y-4 pt-3 max-w-md">
                        <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-850/80 border-2 border-slate-200 dark:border-slate-800 space-y-4 shadow-xs">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-black uppercase tracking-wider text-brand-600 dark:text-brand-400 flex items-center gap-1.5">
                              <Hash className="w-4 h-4" />
                              {isNumerical ? 'CBT Numerical Value Input' : 'Fill in the Blank Answer'}
                            </span>
                            <span className="text-[10px] font-bold text-slate-400 bg-white dark:bg-slate-800 px-2 py-0.5 rounded-full border border-slate-200 dark:border-slate-700">
                              NTA / TCS Keypad
                            </span>
                          </div>

                          <div className="relative">
                            <input
                              type="text"
                              value={currentAnswer?.selectedOptionId || ''}
                              onChange={(e) => selectOption(currentQId || currentQuestion?.id, e.target.value)}
                              placeholder={isNumerical ? "Enter numerical value (e.g. 42 or 3.14)" : "Type your answer..."}
                              className="w-full text-center text-xl sm:text-2xl font-mono font-black py-3 px-4 rounded-xl border-2 border-brand-500 bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-inner focus:outline-none focus:ring-4 focus:ring-brand-500/20"
                            />
                            {currentAnswer?.selectedOptionId && (
                              <button
                                type="button"
                                onClick={() => clearAnswer(currentQId || currentQuestion?.id)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-rose-500 hover:text-rose-600 px-2 py-1 rounded-md bg-rose-50 dark:bg-rose-950/40"
                              >
                                Clear
                              </button>
                            )}
                          </div>

                          {/* CBT On-Screen Numerical Keypad */}
                          {isNumerical && (
                            <div className="pt-2">
                              <div className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-2">
                                Official Virtual CBT Keypad:
                              </div>
                              <div className="grid grid-cols-4 gap-2">
                                {['7', '8', '9', '⌫', '4', '5', '6', 'Clear', '1', '2', '3', '.', '0', '-'].map((key) => (
                                  <button
                                    key={key}
                                    type="button"
                                    onClick={() => handleKeypadPress(key)}
                                    className={cn(
                                      "h-11 rounded-xl text-base font-black flex items-center justify-center transition-all active:scale-95 shadow-xs cursor-pointer select-none",
                                      key === 'Clear'
                                        ? "bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/30"
                                        : key === '⌫'
                                        ? "bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30"
                                        : "bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-white border border-slate-200 dark:border-slate-700",
                                      key === '0' ? "col-span-2" : ""
                                    )}
                                  >
                                    {key}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  }

                  if (isSubjective) {
                    return (
                      <div className="space-y-3 pt-2">
                        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-850/80 border border-slate-200 dark:border-slate-800 space-y-3 shadow-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-black uppercase tracking-wider text-brand-600 dark:text-brand-400 flex items-center gap-1.5">
                              <Sparkles className="h-4 w-4" />
                              Descriptive / Subjective Answer Studio
                            </span>
                            <div className="flex items-center gap-2 text-[11px] font-mono font-bold text-slate-500">
                              <span className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                                Words: {currentAnswer?.selectedOptionId?.trim() ? currentAnswer.selectedOptionId.trim().split(/\s+/).length : 0}
                              </span>
                              <span className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                                Chars: {currentAnswer?.selectedOptionId?.length || 0}
                              </span>
                              {currentAnswer?.selectedOptionId && (
                                <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                                  ✓ Auto-Saved
                                </span>
                              )}
                            </div>
                          </div>

                          <textarea
                            value={currentAnswer?.selectedOptionId || ''}
                            onChange={(e) => {
                              selectOption(currentQId || currentQuestion.id, e.target.value);
                            }}
                            onPaste={(e) => {
                              e.preventDefault();
                              triggerHaptic('heavy');
                              alert('🚫 Anti-Cheating Guard: External text pasting is blocked to preserve examination integrity. Please compose your answer directly.');
                            }}
                            placeholder="Type your comprehensive explanation, essay, or numerical solution here... (Anti-Bot paste guard active)"
                            rows={8}
                            className="w-full p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm sm:text-base text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 resize-y leading-relaxed font-sans"
                          />

                          <div className="flex items-center justify-between text-[11px] text-slate-400">
                            <span className="flex items-center gap-1">
                              <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                              Anti-Bot Keystroke Monitor Active
                            </span>
                            <span>Structure: Introduction ➔ Key Points ➔ Conclusion</span>
                          </div>
                        </div>
                      </div>
                    );
                  }

                  return (
                    /* ── 4 OPTIONS OBJECTIVE GRID WITH OPTION FIGURES ── */
                    <div className="space-y-3 pt-2">
                      {(currentQuestion?.options || []).map((opt) => {
                        const isSelected = currentAnswer?.selectedOptionId === opt.id;
                        const optEn = String(opt.text || '').trim();
                        const optText = activeLang === 'en'
                          ? opt.text
                          : (activeLang === 'hi' && opt.textHi && opt.textHi !== optEn)
                            ? opt.textHi
                            : (dynHiTranslations[`${activeLang}:${optEn}`] || opt.text);
                        const optImg = (opt as any).image || (opt as any).imageUrl;

                        return (
                          <button
                            key={opt.id}
                            onClick={() => {
                              triggerHaptic('medium');
                              selectOption(currentQId || currentQuestion?.id, opt.id);
                            }}
                            className={cn(
                              "touch-target w-full p-4 rounded-xl border text-left flex items-start gap-3.5 transition-all duration-150 active:scale-[0.99]",
                              isSelected
                                ? "bg-brand-50 dark:bg-brand-950/60 border-brand-500 text-brand-950 dark:text-brand-100 shadow-sm ring-2 ring-brand-500/30"
                                : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-800 dark:text-slate-200"
                            )}
                          >
                            <div className={cn(
                              "h-7 w-7 rounded-full border-2 flex items-center justify-center font-bold text-xs shrink-0 transition-colors mt-0.5",
                              isSelected
                                ? "bg-brand-600 border-brand-600 text-white"
                                : "border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-400"
                            )}>
                              {opt.id}
                            </div>
                            <div className="flex-1 space-y-2">
                              {optText && (
                                <div className={cn(
                                  "text-sm sm:text-base font-medium leading-snug",
                                  activeLang === 'hi' && "font-hindi text-base sm:text-lg leading-relaxed"
                                )}>
                                  <MathRenderer text={optText} inline />
                                </div>
                              )}
                              {optImg && (
                                <div className="mt-2">
                                  <img
                                    src={optImg}
                                    alt={`Option ${opt.id} figure`}
                                    className="max-h-36 max-w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white p-1.5 object-contain"
                                  />
                                </div>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>
            ) : (
              <div className="text-center py-12 text-slate-500">
                Loading examination question...
              </div>
            )}

          </div>

          {/* Quick Clear Response */}
          {currentAnswer?.selectedOptionId && (
            <div className="pt-4 flex justify-end">
              <button
                onClick={() => {
                  triggerHaptic('light');
                  clearAnswer(currentQId || currentQuestion.id);
                }}
                className="text-xs font-bold text-rose-500 hover:text-rose-600 flex items-center gap-1 py-1 px-2 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Clear Response
              </button>
            </div>
          )}

        </div>

        {/* ── RIGHT: DESKTOP PALETTE SIDEBAR ── */}
        <div className="hidden lg:flex flex-col w-80 bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 p-5 space-y-4 overflow-y-auto">
          
          {/* Status Counts Card */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
                Palette Status
              </h3>
              <span className="text-[10px] text-slate-500 font-bold">{currentSec.name}</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/60 dark:border-emerald-900/40 flex items-center justify-between">
                <span className="text-emerald-700 dark:text-emerald-300 font-bold">Answered</span>
                <span className="font-black text-emerald-800 dark:text-emerald-200">{answeredCount}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200/60 dark:border-purple-900/40 flex items-center justify-between">
                <span className="text-purple-700 dark:text-purple-300 font-bold">Review</span>
                <span className="font-black text-purple-800 dark:text-purple-200">{markedCount}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/60 dark:border-amber-900/40 flex items-center justify-between">
                <span className="text-amber-700 dark:text-amber-300 font-bold">Not Answered</span>
                <span className="font-black text-amber-800 dark:text-amber-200">{notAnsweredCount}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <span className="text-slate-600 dark:text-slate-400 font-bold">Not Visited</span>
                <span className="font-black text-slate-800 dark:text-slate-200">{unvisitedCount}</span>
              </div>
            </div>
          </div>

          {/* Current Section Questions Grid */}
          <div className="flex-1 space-y-2">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
              {currentSec.name} Questions ({(Array.isArray(currentSec.questionIds) ? currentSec.questionIds.length : 0)})
            </h3>
            <div className="grid grid-cols-5 gap-2 max-h-80 overflow-y-auto p-1">
              {(currentSec.questionIds || []).map((qid, idx) => {
                const qAns = activeTest.answers?.[qid];
                const isCurrent = idx === activeTest.currentQuestionIndex;
                return (
                  <button
                    key={`${currentSec.id}_${qid}_${idx}`}
                    onClick={() => {
                      triggerHaptic('light');
                      setQuestionIndex(idx);
                    }}
                    className={cn(
                      "h-10 rounded-xl font-bold text-xs flex items-center justify-center border transition-all duration-150 hover:scale-105 active:scale-95 shadow-2xs",
                      getStatusColor(qAns?.status),
                      isCurrent && "ring-3 ring-brand-500 font-black scale-105"
                    )}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Desktop Section / Final Submit Button */}
          {isSectionalTimed && !isOverallLastSection ? (
            <Button
              variant="primary"
              size="lg"
              fullWidth
              onClick={() => setSectionSubmitModalOpen(true)}
              className="text-xs font-black py-3 rounded-xl shadow-md"
              leftIcon={<Check className="h-4 w-4" />}
            >
              Submit Section ({currentSec.name})
            </Button>
          ) : (
            <Button
              variant="danger"
              size="lg"
              fullWidth
              onClick={() => setSubmitConfirmOpen(true)}
              className="text-xs font-black py-3 rounded-xl shadow-lg shadow-rose-500/20"
              leftIcon={<Send className="h-4 w-4" />}
            >
              Submit Test
            </Button>
          )}

        </div>

        {/* ── 4. FREELY DRAGGABLE / MOVABLE LIVE CAMERA PIP BOX (LIVE EXAMS ONLY) ── */}
        {isLiveExam && (
          <div 
            style={{ left: `${pipPos.x}px`, top: `${pipPos.y}px` }}
            className={cn(
              "fixed z-40 rounded-2xl overflow-hidden border-2 bg-black shadow-2xl backdrop-blur-md transition-shadow select-none",
              pipMinimized ? "w-28 h-20 opacity-80 hover:opacity-100" : "w-44 sm:w-52 h-34 sm:h-40",
              !proctorState.isFacePresent
                ? "border-rose-500 ring-4 ring-rose-500/30 animate-pulse"
                : proctorState.multipleFacesDetected
                ? "border-amber-500 ring-4 ring-amber-500/30"
                : "border-emerald-500"
            )}
          >
            {/* Draggable Drag Handle Bar */}
            <div 
              onPointerDown={handlePipPointerDown}
              onPointerMove={handlePipPointerMove}
              onPointerUp={handlePipPointerUp}
              className="absolute top-0 inset-x-0 h-6 bg-gradient-to-b from-black/80 to-transparent z-20 cursor-grab active:cursor-grabbing flex items-center justify-between px-2 text-white/70 hover:text-white"
              title="Drag to move video box anywhere"
            >
              <div className="flex items-center gap-1">
                <GripHorizontal className="h-3 w-3" />
                <span className="text-[8px] uppercase tracking-wider font-bold">Drag Me</span>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setPipMinimized(!pipMinimized);
                }}
                className="p-0.5 rounded hover:bg-white/20 text-white"
                title="Toggle Size"
              >
                <Maximize2 className="h-2.5 w-2.5" />
              </button>
            </div>

            {/* Live Video Feed (Rendered 100% locally on device) */}
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover -scale-x-100"
            />

            {/* Overlay Status Badge */}
            <div className="absolute bottom-1.5 left-1.5 right-1.5 flex items-center justify-between pointer-events-none z-10">
              <span className={cn(
                "px-1.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider flex items-center gap-1 shadow-sm",
                !proctorState.isFacePresent
                  ? "bg-rose-600 text-white animate-bounce"
                  : proctorState.multipleFacesDetected
                  ? "bg-amber-600 text-white"
                  : "bg-emerald-600 text-white"
              )}>
                <span className="h-1.5 w-1.5 rounded-full bg-white animate-ping" />
                {!proctorState.isFacePresent ? 'No Face' : proctorState.multipleFacesDetected ? 'Multi' : 'Live'}
              </span>

              {/* Mic decibel level visualizer */}
              <div className="flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-black/60 text-white text-[9px] font-mono">
                <Volume2 className={cn("h-2.5 w-2.5", proctorState.isSpeaking ? "text-amber-400 animate-pulse" : "text-slate-400")} />
                <span>{proctorState.audioDecibels}dB</span>
              </div>
            </div>
          </div>
        )}

      </div>

      {/* ─────────────────────────────────────────────────────────────
          5. BOTTOM CONTROL BAR (REVIEW, PREV, NEXT / SUBMIT SECTION)
      ───────────────────────────────────────────────────────────── */}
      <footer className="h-16 sm:h-16 px-4 sm:px-6 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between z-20 shrink-0 pb-safe">
        
        {/* Mark for review */}
        <button
          onClick={() => {
            triggerHaptic('medium');
            markForReview(currentQId || currentQuestion.id);
          }}
          className={cn(
            "touch-target px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-all shadow-2xs",
            currentAnswer?.status === 'marked_for_review' || currentAnswer?.status === 'answered_and_marked'
              ? "bg-purple-600 text-white border-purple-700"
              : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-200"
          )}
        >
          <Bookmark className="h-3.5 w-3.5" />
          <span>Mark Review</span>
        </button>

        {/* Navigation Buttons */}
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            leftIcon={<ChevronLeft className="h-4 w-4" />}
            onClick={handlePrevious}
            disabled={activeTest.currentQuestionIndex === 0 && (isSectionalTimed || test.sections.findIndex(s => s.id === currentSec.id) === 0)}
            className="text-xs font-bold"
          >
            Prev
          </Button>

          {isCurrentSecLastQuestion && isSectionalTimed && !isOverallLastSection ? (
            <Button
              variant="primary"
              size="sm"
              rightIcon={<ChevronRight className="h-4 w-4" />}
              onClick={() => setSectionSubmitModalOpen(true)}
              className="text-xs font-black px-4 bg-amber-600 hover:bg-amber-700 text-white shadow-sm"
            >
              Submit Section ➔
            </Button>
          ) : (
            <Button
              variant="primary"
              size="sm"
              rightIcon={<ChevronRight className="h-4 w-4" />}
              onClick={handleNext}
              className="text-xs font-black px-4"
            >
              {isCurrentSecLastQuestion && isOverallLastSection ? 'Save & Finish' : 'Save & Next'}
            </Button>
          )}
        </div>
      </footer>

      {/* ─────────────────────────────────────────────────────────────
          6. MOBILE QUESTION PALETTE BOTTOM SHEET
      ───────────────────────────────────────────────────────────── */}
      <BottomSheet
        isOpen={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        title={`${currentSec.name} Palette`}
      >
        <div className="space-y-4">
          
          {/* Status summary */}
          <div className="grid grid-cols-4 gap-2 text-center text-xs">
            <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40">
              <p className="text-base font-black text-emerald-600">{answeredCount}</p>
              <p className="text-[10px] text-slate-500 font-semibold">Answered</p>
            </div>
            <div className="p-2 rounded-lg bg-purple-50 dark:bg-purple-950/40">
              <p className="text-base font-black text-purple-600">{markedCount}</p>
              <p className="text-[10px] text-slate-500 font-semibold">Review</p>
            </div>
            <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/40">
              <p className="text-base font-black text-amber-600">{notAnsweredCount}</p>
              <p className="text-[10px] text-slate-500 font-semibold">Not Ans</p>
            </div>
            <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800">
              <p className="text-base font-black text-slate-600 dark:text-slate-400">{unvisitedCount}</p>
              <p className="text-[10px] text-slate-500 font-semibold">Unvisited</p>
            </div>
          </div>

          {/* Section Picker */}
          <div className="flex gap-2 overflow-x-auto no-scrollbar py-1">
            {test.sections.map((sec, sIdx) => {
              const isSelected = sec.id === currentSec.id;
              const isCompleted = completedSectionIds.includes(sec.id);
              const isLocked = isSectionalTimed && !isSelected && !isCompleted && sIdx > test.sections.findIndex(s => s.id === currentSec.id);
              const isPastLocked = isSectionalTimed && isCompleted && !isSelected;

              return (
                <button
                  key={sec.id}
                  disabled={isLocked || isPastLocked}
                  onClick={() => {
                    if (isLocked || isPastLocked) return;
                    setSection(sec.id);
                  }}
                  className={cn(
                    "px-3 py-1 text-xs font-bold rounded-lg shrink-0 border flex items-center gap-1",
                    isSelected
                      ? "bg-brand-600 text-white border-brand-600"
                      : isLocked || isPastLocked
                      ? "bg-slate-100 text-slate-400 opacity-60 cursor-not-allowed"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                  )}
                >
                  {isLocked && <Lock className="h-3 w-3" />}
                  <span>{sec.name}</span>
                </button>
              );
            })}
          </div>

          {/* Matrix of buttons */}
          <div className="grid grid-cols-5 gap-2 max-h-56 overflow-y-auto p-1">
            {(currentSec.questionIds || []).map((qid, idx) => {
              const qAns = activeTest.answers?.[qid];
              const isCurrent = idx === activeTest.currentQuestionIndex;
              return (
                <button
                  key={`${currentSec.id}_m_${qid}_${idx}`}
                  onClick={() => {
                    triggerHaptic('light');
                    setQuestionIndex(idx);
                    setPaletteOpen(false);
                  }}
                  className={cn(
                    "h-11 rounded-xl font-bold text-xs flex items-center justify-center border transition-all",
                    getStatusColor(qAns?.status),
                    isCurrent && "ring-3 ring-brand-500 font-black scale-105"
                  )}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <Button
            variant="danger"
            size="md"
            fullWidth
            onClick={() => {
              setPaletteOpen(false);
              setSubmitConfirmOpen(true);
            }}
          >
            Submit Examination
          </Button>

        </div>
      </BottomSheet>

      {/* ─────────────────────────────────────────────────────────────
          7. SECTION SUBMIT MODAL
      ───────────────────────────────────────────────────────────── */}
      <Modal
        isOpen={sectionSubmitModalOpen}
        onClose={() => setSectionSubmitModalOpen(false)}
        title="Submit Section Confirmation"
        description={`Are you sure you want to submit "${currentSec.name}" and proceed to the next section?`}
        footer={
          <div className="flex items-center justify-end gap-3 w-full">
            <Button
              variant="outline"
              onClick={() => setSectionSubmitModalOpen(false)}
            >
              Continue Section
            </Button>
            <Button
              variant="primary"
              onClick={handleConfirmSectionSubmit}
            >
              Yes, Submit & Next Section ➔
            </Button>
          </div>
        }
      >
        <div className="space-y-3 text-xs">
          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 font-medium">
            ⚠️ <strong>Official CBT Rule:</strong> As per examination timing rules, once you submit this section, <strong>you cannot return to edit answers in {currentSec.name}</strong>.
          </div>
          <div className="grid grid-cols-2 gap-2 text-center pt-1 font-mono">
            <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800">
              <span className="text-slate-400 block text-[10px]">Answered</span>
              <span className="font-bold text-emerald-600 text-sm">{answeredCount} Qs</span>
            </div>
            <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800">
              <span className="text-slate-400 block text-[10px]">Unattempted</span>
              <span className="font-bold text-rose-500 text-sm">{((Array.isArray(currentSec.questionIds) ? currentSec.questionIds.length : 0) - answeredCount)} Qs</span>
            </div>
          </div>
        </div>
      </Modal>

      {/* ─────────────────────────────────────────────────────────────
          8. FINAL SUBMIT CONFIRMATION MODAL
      ───────────────────────────────────────────────────────────── */}
      <Modal
        isOpen={submitConfirmOpen}
        onClose={() => setSubmitConfirmOpen(false)}
        title="Submit Examination Confirmation"
        description="Are you sure you want to finish and submit your entire examination?"
        footer={
          <div className="flex items-center justify-end gap-3 w-full">
            <Button
              variant="outline"
              onClick={() => setSubmitConfirmOpen(false)}
            >
              Resume Test
            </Button>
            <Button
              variant="danger"
              onClick={() => handleFinalSubmit()}
            >
              Yes, Submit Examination
            </Button>
          </div>
        }
      >
        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center font-mono">
            <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200">
              <span className="text-[10px] text-slate-500 block">Answered</span>
              <span className="font-black text-emerald-600 text-base">{answeredCount}</span>
            </div>
            <div className="p-2.5 rounded-xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200">
              <span className="text-[10px] text-slate-500 block">Review</span>
              <span className="font-black text-purple-600 text-base">{markedCount}</span>
            </div>
            <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200">
              <span className="text-[10px] text-slate-500 block">Not Ans</span>
              <span className="font-black text-amber-600 text-base">{notAnsweredCount}</span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200">
              <span className="text-[10px] text-slate-500 block">Remaining</span>
              <span className="font-black text-slate-900 dark:text-white text-sm">{formatTime(activeTest.timeRemainingSeconds)}</span>
            </div>
          </div>
        </div>
      </Modal>

      {/* ─────────────────────────────────────────────────────────────
          8B. SUBMITTING OVERLAY
      ───────────────────────────────────────────────────────────── */}
      {isSubmittingServer && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 max-w-sm w-full shadow-2xl space-y-4">
            <div className="h-16 w-16 mx-auto rounded-2xl bg-brand-500/10 dark:bg-brand-500/20 text-brand-600 flex items-center justify-center">
              <div className="h-8 w-8 border-4 border-brand-600 border-t-transparent rounded-full animate-spin" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-black text-slate-900 dark:text-white">Submitting Examination...</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Evaluating responses & computing All India Rank...
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          9. 5-STRIKE PROCTORING WARNING ALERT MODAL
      ───────────────────────────────────────────────────────────── */}
      <Modal
        isOpen={warningModalOpen}
        onClose={() => setWarningModalOpen(false)}
        title="⚠️ Proctoring Security Violation Alert"
        description="A potential examination rule violation was detected."
      >
        <div className="space-y-4 text-xs">
          {/* 5-Strike Pills Visualizer */}
          <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-between">
            <span className="font-bold text-slate-700 dark:text-slate-300">Strike Counter:</span>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((strikeNum) => (
                <span
                  key={strikeNum}
                  className={cn(
                    "h-6 w-6 rounded-lg font-mono font-black text-xs flex items-center justify-center border transition-all",
                    warningCount >= strikeNum
                      ? "bg-rose-600 text-white border-rose-700 scale-110 shadow-sm"
                      : "bg-slate-200 dark:bg-slate-700 text-slate-400 border-slate-300 dark:border-slate-600"
                  )}
                >
                  {strikeNum}
                </span>
              ))}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400">
            <p className="font-bold text-sm">Violation: {warningReason}</p>
            <p className="mt-1.5 text-[11px] leading-relaxed">
              You have received warning <strong>{warningCount} of 5</strong>. As per official exam guidelines, <strong>reaching 5 strikes will automatically submit your exam sheet and disqualify your attempt</strong>.
            </p>
          </div>

          <Button
            variant="primary"
            fullWidth
            onClick={() => setWarningModalOpen(false)}
          >
            I Understand & Resume Examination
          </Button>
        </div>
      </Modal>

      {/* ─────────────────────────────────────────────────────────────
          10. ANDROID HARDWARE BACK BUTTON MODAL
      ───────────────────────────────────────────────────────────── */}
      <Modal
        isOpen={backLeaveModalOpen}
        onClose={() => setBackLeaveModalOpen(false)}
        title="Leave Secure Examination?"
        description="Are you sure you want to navigate away from the test?"
      >
        <div className="space-y-3 text-xs">
          <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 font-medium">
            ⚠️ <strong>Warning:</strong> Navigating away or closing the exam window is recorded as an official integrity violation.
          </div>
          <div className="flex gap-2 pt-2">
            <Button
              variant="outline"
              fullWidth
              onClick={() => setBackLeaveModalOpen(false)}
            >
              Continue Exam
            </Button>
            <Button
              variant="danger"
              fullWidth
              onClick={() => handleFinalSubmit('user_left_exam')}
            >
              Submit & Exit
            </Button>
          </div>
        </div>
      </Modal>

      {/* ─────────────────────────────────────────────────────────────
          11. FULLSCREEN LOCKOUT BARRIER OVERLAY
      ───────────────────────────────────────────────────────────── */}
      {!isFullscreenActive && (
        <div className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-md flex items-center justify-center p-4 select-none animate-fade-in">
          <div className="max-w-md w-full p-6 sm:p-8 rounded-3xl bg-slate-900 border border-slate-800 text-center space-y-5 shadow-2xl">
            <div className="h-16 w-16 rounded-3xl bg-brand-500/10 text-brand-400 border border-brand-500/30 flex items-center justify-center mx-auto shadow-inner animate-pulse">
              <Maximize2 className="h-8 w-8" />
            </div>

            <div className="space-y-2">
              <h2 className="text-lg sm:text-xl font-black text-white">
                Secure Exam Mode Required
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                In compliance with official CBT Examination Regulations, this exam must remain in <strong>Fullscreen Mode</strong>. Examination access and timers are locked until fullscreen is restored.
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700/60 text-xs text-amber-300 font-medium text-left space-y-1">
              <div className="flex items-center gap-1.5 font-bold">
                <ShieldAlert className="h-4 w-4 text-amber-400 shrink-0" />
                <span>Anti-Cheating Policy Alert</span>
              </div>
              <p className="text-[11px] text-slate-300">
                Repeatedly exiting fullscreen or switching windows will log security violation strikes and lead to automated exam disqualification.
              </p>
            </div>

            <Button
              variant="primary"
              size="lg"
              fullWidth
              onClick={() => {
                triggerHaptic('heavy');
                requestExamFullscreen();
              }}
              className="py-3.5 rounded-2xl text-xs font-black shadow-lg shadow-brand-500/25"
              leftIcon={<Maximize2 className="h-4 w-4" />}
            >
              ⛶ Resume Fullscreen & Unlock Exam
            </Button>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          12. NETWORK DISCONNECTION: OFFLINE CONTINUATION PROTOCOL (PWA Standard)
      ───────────────────────────────────────────────────────────── */}
      {!isOnline && (
        <div className="fixed top-16 sm:top-18 left-0 right-0 z-40 px-3 sm:px-4 pointer-events-none animate-slide-down">
          <div className="max-w-2xl mx-auto p-2.5 sm:p-3 rounded-2xl bg-amber-500 text-slate-950 border border-amber-400 shadow-2xl backdrop-blur-md flex items-center justify-between gap-3 pointer-events-auto">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-8 w-8 rounded-xl bg-slate-950/15 flex items-center justify-center shrink-0">
                <WifiOff className="h-4 w-4 text-slate-950 animate-pulse" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-black tracking-tight leading-none flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-slate-950 animate-ping inline-block" />
                  OFFLINE MODE ACTIVE
                </p>
                <p className="text-[11px] text-slate-900 font-medium truncate mt-0.5">
                  Clock frozen. Keep answering questions! All choices save locally & will auto-sync on reconnect.
                </p>
              </div>
            </div>
            <button
              onClick={handleRetryConnection}
              disabled={isCheckingConnection}
              className="px-3 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-900 text-white text-[11px] font-black shrink-0 active:scale-95 transition-all shadow-sm flex items-center gap-1.5"
            >
              <RefreshCw className={cn("h-3 w-3", isCheckingConnection && "animate-spin")} />
              {isCheckingConnection ? 'Testing...' : 'Check Net'}
            </button>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          13. LIVE EXAM FLASH BROADCAST ANNOUNCEMENT MODAL
      ───────────────────────────────────────────────────────────── */}
      <Modal
        isOpen={Boolean(liveAnnouncement)}
        onClose={() => setLiveAnnouncement(null)}
        title="Official Exam Controller Announcement"
      >
        <div className="space-y-4 text-left">
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200 space-y-2">
            <div className="flex items-center gap-2 font-black text-sm text-amber-300">
              <Radio className="h-4 w-4 animate-pulse text-amber-400" />
              <span>Broadcast from Exam Control Room</span>
            </div>
            <p className="text-sm font-semibold text-white leading-relaxed whitespace-pre-wrap">
              {liveAnnouncement?.message}
            </p>
            {liveAnnouncement?.timestamp && (
              <p className="text-[10px] text-slate-400 font-mono pt-1 border-t border-slate-700/50">
                Received at: {new Date(liveAnnouncement.timestamp).toLocaleTimeString()}
              </p>
            )}
          </div>
          <Button
            variant="primary"
            fullWidth
            onClick={() => {
              triggerHaptic('light');
              setLiveAnnouncement(null);
            }}
            className="py-3 rounded-xl font-black text-xs"
          >
            Acknowledge & Continue Exam
          </Button>
        </div>
      </Modal>

      {/* ── HIGH-RESOLUTION DIAGRAM ZOOM LIGHTBOX MODAL ── */}
      {zoomedDiagramUrl && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex flex-col items-center justify-center p-4">
          <div className="relative w-full max-w-4xl max-h-[90vh] flex flex-col bg-white dark:bg-slate-900 rounded-3xl overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800">
            {/* Header Toolbar */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850">
              <span className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Maximize2 className="w-4 h-4 text-brand-500" />
                High-Resolution Question Figure
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setDiagramZoom(z => Math.min(3, z + 0.25))}
                  className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:text-brand-500 cursor-pointer"
                  title="Zoom In"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setDiagramZoom(z => Math.max(0.5, z - 0.25))}
                  className="p-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:text-brand-500 cursor-pointer"
                  title="Zoom Out"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setDiagramZoom(1)}
                  className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  Reset
                </button>
                <button
                  onClick={() => setZoomedDiagramUrl(null)}
                  className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 hover:bg-rose-100 cursor-pointer"
                  title="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            {/* Image Canvas */}
            <div className="flex-1 overflow-auto p-6 flex items-center justify-center bg-slate-100 dark:bg-slate-950/80">
              <img
                src={zoomedDiagramUrl}
                alt="Enlarged Diagram"
                style={{ transform: `scale(${diagramZoom})`, transition: 'transform 0.15s ease-out' }}
                className="max-h-[70vh] object-contain rounded-xl shadow-md select-none"
              />
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
