import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { 
  Camera, 
  Upload, 
  Printer, 
  FileText, 
  CheckCircle2, 
  Award, 
  Users, 
  RotateCcw, 
  Sparkles, 
  ShieldCheck, 
  ChevronRight, 
  Play, 
  RefreshCw, 
  Download, 
  Trophy, 
  Building2, 
  School, 
  Target, 
  AlertCircle,
  HelpCircle,
  ArrowRight,
  Settings,
  Lock,
  Zap,
  Check,
  CreditCard,
  QrCode,
  X,
  Eye
} from 'lucide-react';
import { studentApi } from '../../../lib/api';
import { useStore } from '../../../store/useStore';
import {
  downloadOMRKitPDF,
  downloadOMRSheetOnlyPDF,
  downloadQuestionPaperOnlyPDF,
  downloadAnswerKeyOnlyPDF,
  downloadQRCardPNG
} from '../../../lib/pdfExport';
import { MeritCertificateModal } from '../../../components/Certificate/MeritCertificateModal';
import { SeoHead } from '../../../components/seo/SeoHead';
import { triggerHaptic, formatNumber } from '../../../lib/utils';
import { scanOMRImage, OMRScanResult } from '../../../lib/omrVisionEngine';

export const OMRPortalScreen: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preSelectedTestId = searchParams.get('testId');
  const initialMode = searchParams.get('tab') === 'teacher' ? 'teacher' : 'student';

  const { user, targetGoal, isAuthenticated, openAuthModal, language: appLanguage } = useStore();
  const isSuperAdmin = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN' || (user as any)?.isAdmin === true;

  const [activeTab, setActiveTab] = useState<'student' | 'teacher'>(initialMode);
  const [studentInputMode, setStudentInputMode] = useState<'camera' | 'speedTap'>('speedTap');

  // ── 1. SUPERADMIN DYNAMIC CONFIGURATION QUERY ──
  const { data: omrSettings, refetch: refetchSettings } = useQuery({
    queryKey: ['omr-settings'],
    queryFn: () => studentApi.getOMRSettings(),
    staleTime: 1000 * 60 * 5,
  });

  const teacherFreeQuotaMax = omrSettings?.teacherFreeQuota ?? 3;
  const teacherProPrice = omrSettings?.teacherProPrice ?? 199;
  const teacherProBooklets = omrSettings?.teacherProBooklets ?? 10;
  const studentPassPrice = omrSettings?.studentPassPrice ?? 49;

  // ── 2. LIVE TESTS QUERY ──
  const { data: serverTests = [] } = useQuery({
    queryKey: ['omr-portal-tests'],
    queryFn: () => studentApi.getTests(),
    staleTime: 1000 * 60 * 5,
  });

  // ── B2B vs B2C AUDIENCE SEPARATION (Teacher vs Student Question Papers) ──
  const availableTestsForTab = serverTests.filter((t: any) => {
    if (activeTab === 'teacher') {
      // Teachers and Coaching can access standard tests plus Coaching-Exclusive question papers
      return true;
    } else {
      // Normal students NEVER see or download Coaching-Exclusive offline test booklets
      return t.targetAudience !== 'coaching_teachers_only' && !t.isTeacherExclusive;
    }
  });

  // Selected Test State
  const [selectedTestId, setSelectedTestId] = useState<string>(preSelectedTestId || '');

  useEffect(() => {
    if (availableTestsForTab.length > 0) {
      const exists = availableTestsForTab.some((t: any) => (t.id === selectedTestId || t._id === selectedTestId));
      if (!exists) {
        setSelectedTestId(availableTestsForTab[0].id || availableTestsForTab[0]._id);
      }
    }
  }, [activeTab, availableTestsForTab, selectedTestId]);

  const activeTest = availableTestsForTab.find((t: any) => (t.id === selectedTestId || t._id === selectedTestId)) || availableTestsForTab[0];

  // ── 3. DYNAMIC EXAM PATTERN RESOLVER ──
  const getInferredQCount = (test: any): number => {
    if (!test) return 100;
    const title = (test.title || '').toLowerCase();
    const exam = (test.examName || '').toLowerCase();
    if (title.includes('bihar board') || exam.includes('bihar board') || title.includes('matric') || title.includes('inter')) return 50;
    if (title.includes('ssc gd') || exam.includes('ssc gd')) return 80;
    if (title.includes('up police') || exam.includes('up police')) return 150;
    if (title.includes('neet') || exam.includes('neet')) return 180;
    if (title.includes('jee') || exam.includes('jee')) return 75;
    return test.totalQuestions || 100;
  };

  const [customQCount, setCustomQCount] = useState<number>(0);
  const totalQ = customQCount > 0 ? customQCount : getInferredQCount(activeTest);

  // ── 4. TEACHER HUB STATE & QR ANSWER KEY LOOKUP ──
  const [coachingName, setCoachingName] = useState(
    () => localStorage.getItem('examlyn_teacher_coaching') || ''
  );
  const [tagline, setTagline] = useState('');
  const urlSet = searchParams.get('set')?.toUpperCase();
  const urlPaperCode = searchParams.get('code')?.toUpperCase() || '';
  const urlView = searchParams.get('view') || '';
  const initialSet = (urlSet === 'A' || urlSet === 'B' || urlSet === 'C' || urlSet === 'D') ? urlSet : 'A';
  const [bookletSet, setBookletSet] = useState<'A' | 'B' | 'C' | 'D'>(initialSet);
  const [pdfLanguage, setPdfLanguage] = useState<'hi' | 'en' | 'bilingual'>(
    () => (appLanguage === 'hi' ? 'hi' : (appLanguage === 'en' ? 'en' : 'bilingual'))
  );
  const [isPrinting, setIsPrinting] = useState(false);
  const [classBatchRanks, setClassBatchRanks] = useState<any[]>([]);
  const [paperCodeInput, setPaperCodeInput] = useState(urlPaperCode);
  const [loadedAnswerKey, setLoadedAnswerKey] = useState<any | null>(null);
  const [answerKeyError, setAnswerKeyError] = useState('');
  const [loadingAnswerKey, setLoadingAnswerKey] = useState(false);
  const [evalError, setEvalError] = useState('');

  const handleLookupAnswerKey = async (overrideCode?: string, overrideTestId?: string) => {
    const code = (overrideCode ?? paperCodeInput).trim().toUpperCase();
    const tid = overrideTestId || '';
    if (!code && !tid) {
      setAnswerKeyError('Enter a Paper Code (e.g. EXM-2026-XXXXXX) or select a test.');
      return;
    }
    setLoadingAnswerKey(true);
    setAnswerKeyError('');
    try {
      const data = code
        ? await studentApi.getAnswerKeyByCode(code)
        : await studentApi.getAnswerKeyById(tid);
      if (!data) {
        setAnswerKeyError('Official answer key not found for this code.');
        setLoadedAnswerKey(null);
      } else {
        setLoadedAnswerKey(data);
      }
    } catch (err: any) {
      setLoadedAnswerKey(null);
      setAnswerKeyError(err?.response?.data?.error || 'Could not reach Examlyn server to load the answer key.');
    } finally {
      setLoadingAnswerKey(false);
    }
  };

  useEffect(() => {
    if (urlView === 'answer-key' && (urlPaperCode || preSelectedTestId)) {
      setActiveTab('teacher');
      handleLookupAnswerKey(urlPaperCode, preSelectedTestId || undefined);
    }
  }, [urlView, urlPaperCode, preSelectedTestId]);

  // ── 4B. SERVER-AUTHORITATIVE TEACHER PRO STATUS (ZERO localStorage BYPASS!) ──
  const { data: serverTeacherStatus, refetch: refetchTeacherStatus } = useQuery({
    queryKey: ['student-teacher-status', user?.id, isAuthenticated],
    queryFn: () => studentApi.getTeacherStatus(),
    enabled: Boolean(isAuthenticated),
    staleTime: 1000 * 15,
  });

  const isTeacherPro = Boolean(serverTeacherStatus?.isTeacherPro);
  const teacherQuotaUsed = Number(serverTeacherStatus?.freeQuotaUsed ?? 0);
  const serverBookletsUsed = Number(serverTeacherStatus?.bookletsUsed ?? 0);
  const serverBookletsLimit = Number(serverTeacherStatus?.bookletsLimit ?? teacherProBooklets);

  const [showTeacherUpgradeModal, setShowTeacherUpgradeModal] = useState(false);
  const [showAdminControlsModal, setShowAdminControlsModal] = useState(false);

  // SumioPay 5-min auto-verify state for Coaching Pro upgrade
  const [teacherOrder, setTeacherOrder] = useState<{
    orderId: string;
    sumioPayOrderId?: string;
    checkoutUrl?: string;
    qrImageUrl?: string;
    upiLinks?: { raw?: string; gpay?: string; phonepe?: string; paytm?: string; other?: string };
    exactAmount: number;
    finalAmount: number;
    expiresAt: string;
  } | null>(null);
  const [teacherOrderLoading, setTeacherOrderLoading] = useState(false);
  const [teacherOrderErr, setTeacherOrderErr] = useState('');
  const [teacherRemainingSec, setTeacherRemainingSec] = useState(300);
  const [teacherOrderExpired, setTeacherOrderExpired] = useState(false);

  const { data: teacherPayStatus } = useQuery({
    queryKey: ['teacher-gateway-status', teacherOrder?.orderId],
    queryFn: () => studentApi.getTeacherGatewayStatus(teacherOrder!.orderId),
    enabled: Boolean(showTeacherUpgradeModal && isAuthenticated && teacherOrder?.orderId && !teacherOrderExpired),
    refetchInterval: showTeacherUpgradeModal && teacherOrder?.orderId && !teacherOrderExpired ? 3000 : false,
    staleTime: 0,
  });

  useEffect(() => {
    if (!teacherOrder) return;
    const expMs = new Date(teacherOrder.expiresAt).getTime();
    const tick = () => {
      const rem = Math.max(0, Math.floor((expMs - Date.now()) / 1000));
      setTeacherRemainingSec(rem);
      if (rem === 0) setTeacherOrderExpired(true);
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [teacherOrder]);

  useEffect(() => {
    if (!teacherPayStatus) return;
    if (teacherPayStatus.unlocked || teacherPayStatus.status === 'PAID') {
      setTeacherOrder(null);
      setShowTeacherUpgradeModal(false);
      refetchTeacherStatus();
    } else if (teacherPayStatus.status === 'EXPIRED' || teacherPayStatus.status === 'CANCELLED') {
      setTeacherOrderExpired(true);
      setTeacherRemainingSec(0);
    }
  }, [teacherPayStatus, refetchTeacherStatus]);

  const handleStartTeacherSumioPay = async () => {
    if (!isAuthenticated) {
      openAuthModal();
      return;
    }
    setTeacherOrderErr('');
    setTeacherOrderExpired(false);
    setTeacherOrderLoading(true);
    try {
      const res = await studentApi.createTeacherGatewayOrder();
      if (!res?.success) {
        setTeacherOrder(null);
        setTeacherOrderErr(res?.error || 'Could not start SumioPay checkout.');
        return;
      }
      const expMs = res.expiresAt
        ? Math.min(new Date(res.expiresAt).getTime(), Date.now() + 5 * 60 * 1000)
        : Date.now() + 5 * 60 * 1000;
      setTeacherOrder({
        orderId: String(res.orderId),
        sumioPayOrderId: res.sumioPayOrderId || '',
        checkoutUrl: res.checkoutUrl || '',
        qrImageUrl: res.qrImageUrl || '',
        upiLinks: res.upiLinks || {},
        exactAmount: Number(res.exactAmount || res.finalAmount || teacherProPrice),
        finalAmount: Number(res.finalAmount || teacherProPrice),
        expiresAt: new Date(expMs).toISOString(),
      });
      setTeacherRemainingSec(Math.max(0, Math.floor((expMs - Date.now()) / 1000)));
    } catch (err: any) {
      setTeacherOrderErr(err?.response?.data?.error || 'SumioPay order failed. Please retry.');
    } finally {
      setTeacherOrderLoading(false);
    }
  };

  // Require login + server-side atomic quota before ANY teacher coaching download
  const ensureTeacherDownloadAllowed = async (): Promise<boolean> => {
    if (!isAuthenticated) {
      openAuthModal();
      return false;
    }
    try {
      await studentApi.consumeTeacherQuota();
      refetchTeacherStatus();
      return true;
    } catch (err: any) {
      if (err?.response?.status === 402 || err?.response?.data?.requireUpgrade) {
        setShowTeacherUpgradeModal(true);
      } else {
        setEvalError(err?.response?.data?.error || 'Could not verify teacher download quota.');
      }
      refetchTeacherStatus();
      return false;
    }
  };

  // ── 5. STUDENT EVALUATION STATE ──
  const [studentAnswers, setStudentAnswers] = useState<Record<number, string>>({});
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanMessage, setScanMessage] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Result & Certificate Modal State
  const [showSolutionsBreakdown, setShowSolutionsBreakdown] = useState(false);
  const [evalResult, setEvalResult] = useState<any | null>(null);
  const [showCertModal, setShowCertModal] = useState(false);
  const [visionScanResult, setVisionScanResult] = useState<OMRScanResult | null>(null);
  const [showAuditModal, setShowAuditModal] = useState(false);

  // SuperAdmin Form State
  const [editAdminQuota, setEditAdminQuota] = useState(teacherFreeQuotaMax);
  const [editAdminPrice, setEditAdminPrice] = useState(teacherProPrice);
  const [editAdminBooklets, setEditAdminBooklets] = useState(teacherProBooklets);
  const [editAdminStudentPrice, setEditAdminStudentPrice] = useState(studentPassPrice);
  const [isSavingAdmin, setIsSavingAdmin] = useState(false);

  useEffect(() => {
    setEditAdminQuota(teacherFreeQuotaMax);
    setEditAdminPrice(teacherProPrice);
    setEditAdminBooklets(teacherProBooklets);
    setEditAdminStudentPrice(studentPassPrice);
  }, [teacherFreeQuotaMax, teacherProPrice, teacherProBooklets, studentPassPrice]);

  // Stop camera on unmount or tab switch
  useEffect(() => {
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
      }
    };
  }, [cameraStream]);

  // ── TEACHER ACTIONS ──
  const handlePrintOMRSheetOnly = () => {
    triggerHaptic('medium');
    downloadOMRSheetOnlyPDF(
      activeTest?.title || 'Mock Examination',
      activeTest?.examName || 'Competitive Examination',
      totalQ,
      {
        coachingName: coachingName.trim() || 'XYZ ACADEMY',
        tagline: tagline.trim(),
        bookletSet,
        language: pdfLanguage,
        testId: activeTest?.id || activeTest?._id || '',
        positiveMarks: activeTest?.positiveMarks !== undefined ? Number(activeTest.positiveMarks) : 1,
        negativeMarks: activeTest?.negativeMarks !== undefined ? Number(activeTest.negativeMarks) : 0,
        totalMarks: activeTest?.totalMarks !== undefined ? Number(activeTest.totalMarks) : undefined
      }
    );
  };

  const handlePrintQuestionPaperOnly = async () => {
    triggerHaptic('medium');
    const allowed = await ensureTeacherDownloadAllowed();
    if (!allowed) return;
    setIsPrinting(true);
    try {
      let exportQs: any[] = [];
      if (activeTest?.id || activeTest?._id) {
        const fullData = await studentApi.getTestById(activeTest.id || activeTest._id, { includeAnswers: true });
        if (fullData?.questions && Array.isArray(fullData.questions)) {
          exportQs = fullData.questions.slice(0, totalQ).map((q: any) => ({
            id: q.id || q._id,
            questionText: q.questionText || q.text || '',
            questionTextHi: q.questionTextHi || q.textHi || '',
            positiveMarks: q.positiveMarks !== undefined ? Number(q.positiveMarks) : (activeTest?.positiveMarks !== undefined ? Number(activeTest.positiveMarks) : 1),
            negativeMarks: q.negativeMarks !== undefined ? Number(q.negativeMarks) : (activeTest?.negativeMarks !== undefined ? Number(activeTest.negativeMarks) : 0),
            options: (q.options || []).map((o: any, oIdx: number) => ({
              id: o.id || ['A', 'B', 'C', 'D'][oIdx] || 'A',
              text: o.text || '',
              textHi: o.textHi || o.text || ''
            }))
          }));
        }
      }

      downloadQuestionPaperOnlyPDF(
        activeTest?.title || 'Mock Examination',
        activeTest?.examName || 'Competitive Examination',
        totalQ,
        exportQs,
        {
          coachingName: coachingName.trim() || 'XYZ ACADEMY',
          tagline: tagline.trim(),
          bookletSet,
          language: pdfLanguage,
          testId: activeTest?.id || activeTest?._id || '',
          positiveMarks: activeTest?.positiveMarks !== undefined ? Number(activeTest.positiveMarks) : 1,
          negativeMarks: activeTest?.negativeMarks !== undefined ? Number(activeTest.negativeMarks) : 0,
          totalMarks: activeTest?.totalMarks !== undefined ? Number(activeTest.totalMarks) : undefined,
          duration: activeTest?.duration || 60
        }
      );
    } catch (err) {
      console.error('Error generating Question Paper PDF:', err);
    } finally {
      setIsPrinting(false);
    }
  };

  const handleDownloadTeacherKit = async () => {
    triggerHaptic('heavy');

    // Server-authoritative quota & Coaching Pro check (ZERO client bypass!)
    const allowed = await ensureTeacherDownloadAllowed();
    if (!allowed) return;

    setIsPrinting(true);
    try {
      let exportQs: any[] = [];
      if (activeTest?.id || activeTest?._id) {
        const fullData = await studentApi.getTestById(activeTest.id || activeTest._id, { includeAnswers: true });
        if (fullData?.questions && Array.isArray(fullData.questions)) {
          exportQs = fullData.questions.slice(0, totalQ).map((q: any) => ({
            id: q.id || q._id,
            questionText: q.questionText || q.text || '',
            questionTextHi: q.questionTextHi || q.textHi || '',
            positiveMarks: q.positiveMarks !== undefined ? Number(q.positiveMarks) : (activeTest?.positiveMarks !== undefined ? Number(activeTest.positiveMarks) : 1),
            negativeMarks: q.negativeMarks !== undefined ? Number(q.negativeMarks) : (activeTest?.negativeMarks !== undefined ? Number(activeTest.negativeMarks) : 0),
            options: (q.options || []).map((o: any, oIdx: number) => ({
              id: o.id || ['A', 'B', 'C', 'D'][oIdx] || 'A',
              text: o.text || '',
              textHi: o.textHi || o.text || ''
            }))
          }));
        }
      }

      downloadOMRKitPDF(
        activeTest?.title || 'Mock Examination',
        activeTest?.examName || 'Competitive Examination',
        totalQ,
        exportQs,
        {
          coachingName: coachingName.trim() || 'XYZ ACADEMY',
          tagline: tagline.trim(),
          bookletSet,
          language: pdfLanguage,
          testId: activeTest?.id || activeTest?._id || '',
          positiveMarks: activeTest?.positiveMarks !== undefined ? Number(activeTest.positiveMarks) : 1,
          negativeMarks: activeTest?.negativeMarks !== undefined ? Number(activeTest.negativeMarks) : 0,
          totalMarks: activeTest?.totalMarks !== undefined ? Number(activeTest.totalMarks) : undefined,
          duration: activeTest?.duration || 60
        }
      );
    } catch (err) {
      console.error('Error generating PDF:', err);
      downloadOMRKitPDF(
        activeTest?.title || 'Mock Examination',
        activeTest?.examName || 'Competitive Examination',
        totalQ,
        [],
        {
          coachingName: coachingName.trim(),
          bookletSet,
          language: pdfLanguage,
          testId: activeTest?.id || activeTest?._id || '',
          positiveMarks: activeTest?.positiveMarks !== undefined ? Number(activeTest.positiveMarks) : 1,
          negativeMarks: activeTest?.negativeMarks !== undefined ? Number(activeTest.negativeMarks) : 0,
          totalMarks: activeTest?.totalMarks !== undefined ? Number(activeTest.totalMarks) : undefined
        }
      );
    } finally {
      setIsPrinting(false);
    }
  };

  const handleDownloadActiveQR = async () => {
    if (!activeTest) return;
    const tid = String(activeTest.id || activeTest._id || '');
    const pCode = activeTest.paperCode || tid.slice(-6).toUpperCase();
    const origin = (typeof window !== 'undefined' && window.location.origin && !window.location.origin.includes('localhost'))
      ? window.location.origin
      : 'https://www.examlyn.in';
    const url = `${origin}/user/omr-portal?testId=${encodeURIComponent(tid)}&set=${encodeURIComponent(bookletSet)}&view=answer-key&code=${encodeURIComponent(pCode)}`;
    await downloadQRCardPNG(url, activeTest.title, pCode);
  };

  const handleDownloadOfficialAnswerKeyPDF = async () => {
    const keyTarget = loadedAnswerKey || null;
    if (keyTarget) {
      await downloadAnswerKeyOnlyPDF(keyTarget.title, keyTarget.examName || 'Examination', keyTarget.questions || [], {
        coachingName: coachingName.trim() || undefined,
        bookletSet,
        language: pdfLanguage,
        testId: keyTarget.testId,
        paperCode: keyTarget.paperCode
      });
      return;
    }
    if (!activeTest) return;
    setLoadingAnswerKey(true);
    setAnswerKeyError('');
    try {
      const data = await studentApi.getAnswerKeyById(activeTest.id || activeTest._id);
      if (!data) throw new Error('Answer key unavailable.');
      setLoadedAnswerKey(data);
      await downloadAnswerKeyOnlyPDF(data.title, data.examName || 'Examination', data.questions || [], {
        coachingName: coachingName.trim() || undefined,
        bookletSet,
        language: pdfLanguage,
        testId: data.testId,
        paperCode: data.paperCode
      });
    } catch (err: any) {
      setAnswerKeyError(err?.response?.data?.error || err?.message || 'Unable to load answer key from server.');
    } finally {
      setLoadingAnswerKey(false);
    }
  };

  // ── STUDENT EVALUATION ACTIONS ──
  const startCameraScan = async () => {
    triggerHaptic('medium');
    setIsCameraActive(true);
    setScanMessage('Position the OMR sheet inside the frame with 4 black corner boxes visible.');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }
      });
      setCameraStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch (err) {
      console.warn('Camera stream error:', err);
      setScanMessage('Camera permission required. Please allow camera access or upload photo.');
    }
  };

  const captureAndEvaluateCamera = async () => {
    triggerHaptic('heavy');
    setIsScanning(true);
    setScanMessage('Analyzing bubble darkness and corner alignment markers...');

    // 1. Process frame from video
    const video = videoRef.current;
    if (!video || !video.videoWidth) {
      setScanMessage('Camera feed unavailable. Please ensure camera is active and focused.');
      setIsScanning(false);
      return;
    }

    try {
      // Real Computer Vision OMR scan via FormScanner algorithms
      const result = await scanOMRImage(video, totalQ, (msg) => setScanMessage(msg));

      if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
        setCameraStream(null);
      }
      setIsCameraActive(false);

      setVisionScanResult(result);
      setStudentAnswers(result.detectedAnswers);

      // 3. Authoritative server evaluation with real detected answers
      await evaluateAnswers(result.detectedAnswers);
    } catch (err: any) {
      console.error('Camera vision evaluation error:', err);
      setScanMessage('Failed to detect bubbles. Switching to manual tap grid.');
    } finally {
      setIsScanning(false);
      setScanMessage(null);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    triggerHaptic('medium');
    setIsScanning(true);
    setScanMessage('Processing uploaded OMR sheet photo with Computer Vision...');

    try {
      const img = new Image();
      const objectUrl = URL.createObjectURL(file);
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = (err) => reject(err);
        img.src = objectUrl;
      });

      // Real Computer Vision OMR scan from high-resolution image
      const result = await scanOMRImage(img, totalQ, (msg) => setScanMessage(msg));
      URL.revokeObjectURL(objectUrl);

      setVisionScanResult(result);
      setStudentAnswers(result.detectedAnswers);

      await evaluateAnswers(result.detectedAnswers);
    } catch (err: any) {
      console.error('File OMR vision scan error:', err);
      alert('Could not detect OMR bubbles from this image. Please ensure the full page with 4 corner alignment markers is in focus.');
    } finally {
      setIsScanning(false);
      setScanMessage(null);
      if (e.target) e.target.value = '';
    }
  };

  const handleTapBubble = (qNum: number, opt: string) => {
    triggerHaptic('light');
    setStudentAnswers(prev => ({
      ...prev,
      [qNum]: prev[qNum] === opt ? '' : opt
    }));
  };

  const evaluateAnswers = async (answersMap = studentAnswers) => {
    triggerHaptic('heavy');
    setEvalError('');
    if (!activeTest?.id && !activeTest?._id) {
      setEvalError('No live exam paper is loaded from the server. Connect to the internet and select a published test.');
      return;
    }
    try {
      const serverResponse = await studentApi.evaluateOMR({
        testId: activeTest?.id || activeTest?._id,
        bookletSet,
        answers: answersMap,
        studentName: user?.name || 'Aspirant',
        rollNumber: (user as any)?.rollNumber || '',
        userId: user?.id || (user as any)?._id
      });

      if (serverResponse?.success && serverResponse?.result) {
        setEvalResult(serverResponse.result);
        setShowSolutionsBreakdown(false);
        if (typeof window !== 'undefined') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        return;
      }
      setEvalError(serverResponse?.error || 'Server could not evaluate this OMR sheet right now.');
    } catch (err: any) {
      setEvalError(err?.response?.data?.error || 'Examlyn server is unreachable. Real answer-key grading requires an active connection.');
    }
  };

  // ── SUPERADMIN SAVE HANDLER ──
  const handleSaveAdminSettings = async () => {
    triggerHaptic('heavy');
    setIsSavingAdmin(true);
    try {
      await studentApi.updateOMRSettings({
        teacherFreeQuota: editAdminQuota,
        teacherProPrice: editAdminPrice,
        teacherProBooklets: editAdminBooklets,
        studentPassPrice: editAdminStudentPrice,
      });
      await refetchSettings();
      setShowAdminControlsModal(false);
    } catch (err) {
      console.error('Failed to update OMR settings:', err);
    } finally {
      setIsSavingAdmin(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in w-full max-w-[1400px] mx-auto pb-16">
      <SeoHead
        title="Offline OMR Kit & AI Scanner Arena | Examlyn"
        description="Print official bilingual mock question papers and OMR sheets for coaching classrooms. Scan physical OMR sheets with mobile camera or enter marks for instant All-India Rank."
      />

      {/* ── TOP HERO HEADER BANNER ── */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand-800 via-brand-900 to-teal-950 text-white p-6 sm:p-8 border border-brand-500/30 shadow-xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-brand-500/15 rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 flex-wrap">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-500/20 text-brand-300 border border-brand-400/30 text-xs font-bold">
                <Building2 className="w-3.5 h-3.5 text-amber-300" />
                <span>Enterprise Offline-to-Online Arena</span>
              </div>

              {isSuperAdmin && (
                <button
                  onClick={() => setShowAdminControlsModal(true)}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/40 text-xs font-bold hover:bg-amber-400/30 cursor-pointer transition-colors shadow-2xs"
                >
                  <Settings className="w-3.5 h-3.5" />
                  <span>⚙️ SuperAdmin Controls</span>
                </button>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              🏛️ Offline OMR Arena & Teacher Portal
            </h1>
            <p className="text-xs sm:text-sm text-brand-200/90 leading-relaxed">
              Bridge physical classroom exams with national CBT analytics. Coaching institutes can generate custom branded booklets ({teacherFreeQuotaMax} Free/Mo), while students scan physical sheets for instant All-India Ranks.
            </p>
          </div>

          {/* Role Mode Switcher Tabs */}
          <div className="flex p-1.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 shrink-0 self-start md:self-auto">
            <button
              onClick={() => { triggerHaptic('medium'); setActiveTab('student'); }}
              className={`px-5 py-2.5 rounded-xl font-bold text-xs transition-all flex items-center gap-2 cursor-pointer ${
                activeTab === 'student'
                  ? 'bg-white text-brand-950 shadow-md scale-102'
                  : 'text-white hover:text-brand-200'
              }`}
            >
              <Camera className="w-4 h-4 text-brand-600" />
              <span>Student Evaluation</span>
            </button>

            <button
              onClick={() => { triggerHaptic('medium'); setActiveTab('teacher'); }}
              className={`px-5 py-2.5 rounded-xl font-bold text-xs transition-all flex items-center gap-2 cursor-pointer ${
                activeTab === 'teacher'
                  ? 'bg-white text-brand-950 shadow-md scale-102'
                  : 'text-white hover:text-brand-200'
              }`}
            >
              <School className="w-4 h-4 text-amber-500" />
              <span>Teacher / Coaching</span>
            </button>
          </div>
        </div>
      </div>

      {/* ── EXAM CONTEXT & DYNAMIC PATTERN SELECTOR BAR ── */}
      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-brand-500/10 text-brand-600 dark:text-brand-400 shrink-0">
            <Target className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Exam Context:</span>
              <span className="px-2 py-0.5 rounded-md bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300 font-extrabold text-[10px] border border-brand-200 dark:border-brand-800">
                Pattern: {totalQ} Questions
              </span>
            </div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
              {activeTest?.title || 'No published test loaded — connect to Examlyn server'}
            </h2>
          </div>
        </div>

        {/* Dynamic Question Pattern Selector Pills */}
        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          <span className="text-xs font-bold text-slate-500">Pattern:</span>
          {[50, 80, 100, 150, 180].map((count) => (
            <button
              key={count}
              type="button"
              onClick={() => {
                triggerHaptic('light');
                setCustomQCount(count);
                setStudentAnswers({});
                setEvalResult(null);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                totalQ === count
                  ? 'bg-brand-700 text-white border-brand-600 shadow-xs'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300'
              }`}
            >
              {count}Q {count === 50 ? '(Bihar Board)' : count === 80 ? '(SSC GD)' : count === 150 ? '(Police)' : count === 180 ? '(NEET)' : ''}
            </button>
          ))}

          <select
            value={selectedTestId}
            aria-label="Select Exam Paper"
            onChange={(e) => {
              triggerHaptic('light');
              setSelectedTestId(e.target.value);
              setCustomQCount(0);
              setStudentAnswers({});
              setEvalResult(null);
            }}
            className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-brand-500 min-w-[180px] max-w-[260px]"
          >
            {availableTestsForTab.length === 0 ? (
              <option value="">No live papers available</option>
            ) : (
              availableTestsForTab.map((t: any) => (
                <option key={t.id || t._id} value={t.id || t._id}>
                  {t.targetAudience === 'coaching_teachers_only' ? '[Coaching] ' : ''}{t.title}
                </option>
              ))
            )}
          </select>
        </div>
      </div>

      {evalError && (
        <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{evalError}</span>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          TAB 1: 👨‍🏫 TEACHER / COACHING HUB
      ───────────────────────────────────────────────────────────── */}
      {activeTab === 'teacher' && (
        <div className="space-y-6">
          
          {/* Teacher Quota & Status Banner */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/10 via-brand-500/10 to-brand-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400">
                <School className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-xs text-slate-900 dark:text-white">
                    {isTeacherPro ? 'Coaching Pro Plan Active' : 'Free Teacher Quota'}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-400/20 text-amber-700 dark:text-amber-300 border border-amber-400/30">
                    {isTeacherPro
                      ? `${serverBookletsUsed} / ${serverBookletsLimit} Pro Booklets Used`
                      : isAuthenticated
                        ? `${teacherQuotaUsed} / ${teacherFreeQuotaMax} Monthly Free Booklets Used`
                        : 'Sign in required for downloads'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {isTeacherPro 
                    ? `Enjoy unlimited question paper printing with official watermark & QR codes.`
                    : `Every coaching gets ${teacherFreeQuotaMax} free branded test booklets per month. Upgrade to Pro for ₹${teacherProPrice}/mo for ${teacherProBooklets} booklets.`}
                </p>
              </div>
            </div>

            {!isTeacherPro && (
              <button
                onClick={() => setShowTeacherUpgradeModal(true)}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-slate-950 font-bold text-xs shadow-md shadow-amber-500/20 flex items-center gap-1.5 cursor-pointer shrink-0 self-start sm:self-auto"
              >
                <Zap className="w-4 h-4 fill-slate-950" />
                <span>Upgrade to Pro (₹{teacherProPrice})</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            
            {/* Left Column: Dynamic Branding Form */}
            <div className="lg:col-span-7 space-y-5">
              <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <Printer className="w-5 h-5 text-brand-700 dark:text-brand-400" />
                    <h3 className="font-bold text-base text-slate-900 dark:text-white">
                      1. Dynamic Paper & OMR Generator
                    </h3>
                  </div>
                  <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md">
                    Bilingual Commission Blueprint
                  </span>
                </div>

                {/* Coaching Name Input */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Institute / Coaching Name:
                  </label>
                  <input
                    type="text"
                    value={coachingName}
                    onChange={(e) => setCoachingName(e.target.value)}
                    placeholder="Enter your Coaching Institute or School Name"
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-brand-500"
                  />
                  <p className="text-[11px] text-slate-400">
                    Printed prominently at the top of the question paper booklet & OMR sheet.
                  </p>
                </div>

                {/* Tagline / Center Address */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Branch Tagline / Contact Number:
                  </label>
                  <input
                    type="text"
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    placeholder="e.g. Ashok Rajpath Branch • 9876543210"
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                {/* Booklet Set Selector */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Booklet Set Identifier:
                  </label>
                  <div className="grid grid-cols-4 gap-2">
                    {(['A', 'B', 'C', 'D'] as const).map((set) => (
                      <button
                        key={set}
                        type="button"
                        onClick={() => { triggerHaptic('light'); setBookletSet(set); }}
                        className={`py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                          bookletSet === set
                            ? 'bg-brand-700 text-white border-brand-600 shadow-xs'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        Set {set}
                      </button>
                    ))}
                  </div>
                </div>

                {/* PDF Download Language Selector */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Question Paper / OMR Print Language:
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'hi', label: 'हिन्दी Only' },
                      { id: 'en', label: 'English Only' },
                      { id: 'bilingual', label: 'Both (EN + HI)' },
                    ].map((lang) => (
                      <button
                        key={lang.id}
                        type="button"
                        onClick={() => { triggerHaptic('light'); setPdfLanguage(lang.id as 'hi' | 'en' | 'bilingual'); }}
                        className={`py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                          pdfLanguage === lang.id
                            ? 'bg-emerald-700 text-white border-emerald-600 shadow-xs'
                            : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {lang.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Strict Anti-Mistake Instructions Preview */}
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs space-y-2">
                  <span className="font-bold text-slate-900 dark:text-white block text-[11px] uppercase tracking-wider">
                    Official OMR Anti-Mistake Guidelines (Auto-Embedded in PDF):
                  </span>
                  <ul className="space-y-1 text-slate-600 dark:text-slate-300 text-[11px] leading-relaxed">
                    <li>• <strong>FULL NAME:</strong> Candidate Name must be filled in <u>CAPITAL (BLOCK) LETTERS</u> only.</li>
                    <li>• <strong>PEN:</strong> Use Blue or Black Ballpoint Pen only. Gel pens/pencils are strictly invalid.</li>
                    <li>• <strong>DARKENING:</strong> Circles must be darkened completely [ ⬤ ]. No tick [ ✔ ] or cross [ ✖ ].</li>
                    <li>• <strong>4 CORNER ANCHORS:</strong> 4 black fiducial alignment boxes are embedded for instant camera scanning.</li>
                  </ul>
                </div>

                {/* Three Specialized PDF Print Actions (The Teacher Loop) */}
                <div className="space-y-2 pt-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      onClick={handlePrintOMRSheetOnly}
                      disabled={isPrinting}
                      className="py-3 px-3.5 rounded-xl bg-white dark:bg-slate-800 border-2 border-brand-600 text-brand-700 dark:text-brand-400 hover:bg-brand-50 dark:hover:bg-brand-950/40 font-bold text-xs shadow-xs flex items-center justify-center gap-2 active:scale-98 transition-all cursor-pointer disabled:opacity-50"
                    >
                      <Printer className="w-4 h-4 shrink-0" />
                      <span>📄 Print OMR Sheet Only (1 Page)</span>
                    </button>

                    <button
                      onClick={handlePrintQuestionPaperOnly}
                      disabled={isPrinting}
                      className="py-3 px-3.5 rounded-xl bg-white dark:bg-slate-800 border-2 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/80 font-bold text-xs shadow-xs flex items-center justify-center gap-2 active:scale-98 transition-all cursor-pointer disabled:opacity-50"
                    >
                      <FileText className="w-4 h-4 text-brand-600 shrink-0" />
                      <span>📖 Print Question Booklet Only</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={handleDownloadActiveQR}
                      disabled={!activeTest}
                      className="py-2.5 px-3 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-300 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <QrCode className="w-4 h-4 shrink-0" />
                      <span>Download QR PNG</span>
                    </button>
                    <button
                      onClick={handleDownloadOfficialAnswerKeyPDF}
                      disabled={loadingAnswerKey || (!activeTest && !loadedAnswerKey)}
                      className="py-2.5 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>Answer Key PDF</span>
                    </button>
                  </div>

                  <button
                    onClick={handleDownloadTeacherKit}
                    disabled={isPrinting || !activeTest}
                    className="w-full py-3.5 rounded-xl bg-gradient-to-r from-brand-600 via-brand-600 to-brand-700 hover:from-brand-500 hover:to-brand-500 text-white font-bold text-xs shadow-md flex items-center justify-center gap-2 active:scale-98 transition-all cursor-pointer disabled:opacity-50"
                  >
                    {isPrinting ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Download className="w-4 h-4" />
                    )}
                    <span>
                      {isPrinting ? 'Compiling Official PDF Kit...' : `📦 Download Complete Kit (OMR + Booklet + Key)`}
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* Right Column: QR / Paper Code Official Answer Key Lookup */}
            <div className="lg:col-span-5 space-y-5">
              <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <QrCode className="w-5 h-5 text-brand-700" />
                    <h3 className="font-bold text-base text-slate-900 dark:text-white">
                      2. QR &amp; Paper Code Answer Key
                    </h3>
                  </div>
                  <span className="text-[10px] font-bold uppercase text-brand-700 dark:text-brand-400 bg-brand-50 dark:bg-brand-950 px-2 py-0.5 rounded-md">
                    Live DB
                  </span>
                </div>

                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Scan the QR printed on any Examlyn Model Paper or enter its Paper Code below to fetch &amp; download the official verified Answer Key PDF.
                </p>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={paperCodeInput}
                    onChange={(e) => setPaperCodeInput(e.target.value.toUpperCase())}
                    placeholder="e.g. EXM-2026-AB12CD"
                    className="flex-1 px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono font-bold uppercase focus:outline-hidden focus:ring-2 focus:ring-brand-500"
                  />
                  <button
                    type="button"
                    onClick={() => handleLookupAnswerKey()}
                    disabled={loadingAnswerKey}
                    className="px-4 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    {loadingAnswerKey ? 'Loading...' : 'Fetch Key'}
                  </button>
                </div>

                {answerKeyError && (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-xs font-semibold text-rose-700 dark:text-rose-300">
                    {answerKeyError}
                  </div>
                )}

                {loadedAnswerKey && (
                  <div className="space-y-3 pt-1">
                    <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
                      <div className="text-xs font-bold text-emerald-900 dark:text-emerald-200">{loadedAnswerKey.title}</div>
                      <div className="text-[11px] text-emerald-700 dark:text-emerald-300 mt-0.5">
                        Code: <code>{loadedAnswerKey.paperCode}</code> • {loadedAnswerKey.totalQuestions} Questions • {loadedAnswerKey.totalMarks} Marks
                      </div>
                    </div>
                    <div className="grid grid-cols-5 gap-1.5 max-h-56 overflow-y-auto p-1">
                      {(loadedAnswerKey.questions || []).map((q: any) => (
                        <div key={q.id || q.number} className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 p-1.5 text-center">
                          <div className="text-[9px] text-slate-400 font-bold">Q{q.number}</div>
                          <div className="text-xs font-bold text-brand-700 dark:text-brand-400">{q.correctAnswer || '-'}</div>
                        </div>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={handleDownloadOfficialAnswerKeyPDF}
                      className="w-full py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      Download Official Answer Key PDF
                    </button>
                  </div>
                )}

                {classBatchRanks.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div className="text-xs font-bold">Scanned Batch ({classBatchRanks.length} Students)</div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          TAB 2: 🎓 STUDENT HUB (DUAL SUBMISSION ENGINE)
      ───────────────────────────────────────────────────────────── */}
      {activeTab === 'student' && (
        <div className="space-y-6">
          
          {/* Submission Mode Selector */}
          <div className="flex items-center justify-between p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Choose Submission Method:</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => { triggerHaptic('light'); setStudentInputMode('speedTap'); }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  studentInputMode === 'speedTap'
                    ? 'bg-brand-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>⚡ Speed Tap Grid (90 Secs)</span>
              </button>

              <button
                onClick={() => { triggerHaptic('light'); setStudentInputMode('camera'); }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                  studentInputMode === 'camera'
                    ? 'bg-brand-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                <Camera className="w-3.5 h-3.5" />
                <span>📷 AI Camera Scanner</span>
              </button>
            </div>
          </div>

          {/* METHOD 1: AI CAMERA SCANNER */}
          {studentInputMode === 'camera' && (
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="space-y-0.5">
                  <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                    <Camera className="w-5 h-5 text-brand-700" />
                    <span>AI OMR Camera Scanner ({totalQ} Questions)</span>
                  </h3>
                  <p className="text-xs text-slate-400">
                    Align the physical sheet with the 4 corner alignment markers in the viewfinder.
                  </p>
                </div>
              </div>

              {/* Viewfinder Container */}
              <div className="relative w-full max-w-xl mx-auto aspect-[4/3] rounded-2xl bg-slate-950 overflow-hidden border-2 border-dashed border-brand-500/40 flex items-center justify-center">
                {isCameraActive ? (
                  <>
                    <video ref={videoRef} className="w-full h-full object-cover" playsInline muted autoPlay />
                    {/* Corner Guides Overlay */}
                    <div className="absolute top-4 left-4 w-10 h-10 border-t-4 border-l-4 border-emerald-400"></div>
                    <div className="absolute top-4 right-4 w-10 h-10 border-t-4 border-r-4 border-emerald-400"></div>
                    <div className="absolute bottom-4 left-4 w-10 h-10 border-b-4 border-l-4 border-emerald-400"></div>
                    <div className="absolute bottom-4 right-4 w-10 h-10 border-b-4 border-r-4 border-emerald-400"></div>
                    <div className="absolute inset-x-8 top-1/2 h-0.5 bg-red-500/60 shadow-md animate-pulse"></div>
                  </>
                ) : (
                  <div className="text-center p-6 space-y-3">
                    <Camera className="w-12 h-12 text-brand-400 mx-auto " />
                    <div className="space-y-1">
                      <p className="text-sm font-bold text-white">Camera is ready</p>
                      <p className="text-xs text-slate-400">Tap below to open camera or upload an OMR sheet photo</p>
                    </div>
                  </div>
                )}

                {isScanning && (
                  <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xs flex flex-col items-center justify-center gap-2 text-white">
                    <RefreshCw className="w-8 h-8 text-brand-400 animate-spin" />
                    <span className="text-xs font-bold">{scanMessage || 'Scanning sheet...'}</span>
                  </div>
                )}
              </div>

              {/* Controls */}
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                {!isCameraActive ? (
                  <button
                    onClick={startCameraScan}
                    className="px-6 py-3 rounded-xl bg-brand-700 hover:bg-brand-500 text-white font-bold text-xs flex items-center gap-2 shadow-md cursor-pointer active:scale-95"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Open Live Camera</span>
                  </button>
                ) : (
                  <button
                    onClick={captureAndEvaluateCamera}
                    disabled={isScanning}
                    className="px-8 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-2 shadow-md cursor-pointer active:scale-95"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Snap & Evaluate Now</span>
                  </button>
                )}

                <label className="px-5 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs flex items-center gap-2 border border-slate-300 dark:border-slate-700 cursor-pointer">
                  <Upload className="w-4 h-4" />
                  <span>Upload OMR Photo</span>
                  <input type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
                </label>
              </div>
            </div>
          )}

          {/* ── REAL COMPUTER VISION SCAN VERIFICATION BANNER ── */}
          {visionScanResult && (
            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 flex flex-wrap items-center justify-between gap-3 text-xs shadow-xs animate-fade-in">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-2xl bg-emerald-600 text-white flex items-center justify-center font-bold shrink-0 shadow-sm">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-extrabold text-emerald-950 dark:text-emerald-100 text-sm flex items-center gap-1.5">
                    <span>Optical Vision Scan Verified</span>
                    {visionScanResult.cornersDetected && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-200 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200 text-[10px] font-mono">
                        4/4 Corners Locked
                      </span>
                    )}
                  </p>
                  <p className="text-emerald-700 dark:text-emerald-300 text-xs">
                    Detected {visionScanResult.filledCount} filled answers • {visionScanResult.emptyCount} blank • Confidence: {visionScanResult.averageConfidence}%
                  </p>
                </div>
              </div>

              {visionScanResult.auditImageUrl && (
                <button
                  onClick={() => setShowAuditModal(true)}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm cursor-pointer active:scale-95 transition-all"
                >
                  <Eye className="w-4 h-4" />
                  <span>View Scanned Sheet Overlay</span>
                </button>
              )}
            </div>
          )}

          {/* METHOD 2: SPEED TAP OMR BUBBLE GRID */}
          {studentInputMode === 'speedTap' && (
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                    <FileText className="w-5 h-5 text-brand-600" />
                    <span>Speed Tap OMR Bubble Grid ({totalQ} Questions)</span>
                  </h3>
                  <p className="text-xs text-slate-400">
                    Keep your physical sheet in hand. Tap the corresponding bubbles (A, B, C, D) in 60-90 seconds.
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold text-slate-500">
                    Filled: <strong className="text-brand-600">{Object.values(studentAnswers).filter(Boolean).length}</strong>/{totalQ}
                  </span>
                  <button
                    onClick={() => evaluateAnswers()}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs shadow-md shadow-emerald-500/20 active:scale-95 cursor-pointer"
                  >
                    Submit & View Rank ➔
                  </button>
                </div>
              </div>

              {/* Dynamic Bubble Grid */}
              <div className={`grid gap-4 max-h-[500px] overflow-y-auto p-2 rounded-2xl bg-slate-50/70 dark:bg-slate-950/40 border border-slate-200/70 dark:border-slate-800/70 ${
                totalQ <= 50 ? 'grid-cols-1 sm:grid-cols-2 md:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 md:grid-cols-4'
              }`}>
                {Array.from({ length: totalQ }, (_, i) => i + 1).map((qNum) => {
                  const selected = studentAnswers[qNum];
                  return (
                    <div 
                      key={qNum}
                      className={`flex items-center justify-between px-3 py-1.5 rounded-xl border transition-all ${
                        selected 
                          ? 'bg-brand-50/80 dark:bg-brand-950/40 border-brand-300 dark:border-brand-800' 
                          : 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800'
                      }`}
                    >
                      <span className="text-xs font-mono font-bold text-slate-500 w-7">
                        {qNum < 10 ? `0${qNum}` : qNum}
                      </span>

                      <div className="flex items-center gap-1.5">
                        {['A', 'B', 'C', 'D'].map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => handleTapBubble(qNum, opt)}
                            className={`h-7 w-7 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center justify-center border ${
                              selected === opt
                                ? 'bg-brand-700 text-white border-brand-700 shadow-xs scale-105'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:bg-slate-200'
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Bottom Submit Action */}
              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => { triggerHaptic('light'); setStudentAnswers({}); }}
                  className="px-3 py-2 text-xs font-bold text-rose-500 hover:underline cursor-pointer"
                >
                  Reset All Bubbles
                </button>

                <button
                  type="button"
                  onClick={() => evaluateAnswers()}
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold text-xs shadow-md shadow-emerald-500/20 active:scale-95 cursor-pointer"
                >
                  Calculate My National All-India Rank 🏆
                </button>
              </div>
            </div>
          )}

          {/* FINAL OMR RESULT SCREEN (Full-Focus Overlay — Never buried below!) */}
          {evalResult && (
            <div
              role="dialog"
              aria-modal="true"
              aria-label="OMR Final Result"
              className="fixed inset-0 z-[99990] bg-slate-950/90 backdrop-blur-sm overflow-y-auto p-0 sm:p-6 flex items-start justify-center animate-fade-in"
            >
            <div className="w-full max-w-2xl min-h-screen sm:min-h-0 sm:rounded-2xl bg-gradient-to-br from-slate-900 via-[#041D3D] to-slate-950 text-white border-0 sm:border border-brand-500/40 shadow-xl p-5 sm:p-6 pt-[max(20px,env(safe-area-inset-top,0px))] pb-[max(28px,env(safe-area-inset-bottom,0px))] space-y-6 my-auto">
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-white/10">
                <div className="min-w-0">
                  <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[11px] font-bold mb-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Final AI OMR Assessment Result
                  </div>
                  <h3 className="text-lg sm:text-xl font-bold text-white tracking-tight">
                    {activeTest?.title} ({totalQ} Questions)
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={() => setEvalResult(null)}
                  aria-label="Close result"
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white shrink-0 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setShowCertModal(true)}
                  className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer min-h-[42px]"
                >
                  <Trophy className="w-4 h-4" />
                  <span>Download Merit Certificate</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEvalResult(null)}
                  className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer min-h-[42px]"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Evaluate Another Sheet</span>
                </button>
              </div>

              {/* Score Matrix */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Final Score</span>
                  <span className="text-xl sm:text-2xl font-bold text-emerald-400 mt-1 block">
                    {evalResult.score}/{evalResult.totalMarks}
                  </span>
                </div>

                <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">All-India Rank</span>
                  <span className="text-xl sm:text-2xl font-bold text-amber-400 mt-1 block">
                    #{evalResult.simulatedRank}
                  </span>
                  <span className="text-[9px] text-slate-400">out of {formatNumber(evalResult.totalCandidates)}</span>
                </div>

                <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Accuracy</span>
                  <span className="text-xl sm:text-2xl font-bold text-brand-300 mt-1 block">
                    {evalResult.accuracy}%
                  </span>
                </div>

                <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Percentile</span>
                  <span className="text-xl sm:text-2xl font-bold text-slate-300 mt-1 block">
                    {evalResult.percentile}%ile
                  </span>
                </div>
              </div>

              {/* Questions Breakdown */}
              <div className="flex items-center justify-around p-3 rounded-2xl bg-white/5 text-xs text-slate-300">
                <span>Correct: <strong className="text-emerald-400 font-bold">{evalResult.correctCount}</strong></span>
                <span>Wrong: <strong className="text-rose-400 font-bold">{evalResult.wrongCount}</strong></span>
                <span>Unattempted: <strong className="text-slate-400 font-bold">{evalResult.unattempted}</strong></span>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  onClick={() => setShowSolutionsBreakdown(prev => !prev)}
                  className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs flex items-center gap-1.5 border border-white/15 transition-colors cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{showSolutionsBreakdown ? 'Hide Solution Breakdown' : 'View Question-by-Question Key'}</span>
                </button>

                <button
                  onClick={() => navigate(`/user/tests/${activeTest?.id || activeTest?._id}/solutions`)}
                  className="px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md transition-colors cursor-pointer"
                >
                  <span>Read Full Bilingual Solutions</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Expandable Question-by-Question Solution Breakdown */}
              {showSolutionsBreakdown && evalResult.questionsResult && (
                <div className="mt-4 pt-4 border-t border-white/10 space-y-3 max-h-96 overflow-y-auto pr-2">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-300">
                    <span>Verified Answer Keys ({evalResult.questionsResult.length} Questions):</span>
                    <span className="text-[11px] text-slate-400">Green = Correct • Red = Incorrect • Gray = Unattempted</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {evalResult.questionsResult.map((q: any) => (
                      <div
                        key={q.qNum}
                        className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${
                          q.status === 'correct'
                            ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                            : q.status === 'wrong'
                            ? 'bg-rose-950/40 border-rose-500/40 text-rose-200'
                            : 'bg-white/5 border-white/10 text-slate-400'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold w-6">#{q.qNum}</span>
                          <span className="truncate max-w-[160px] font-medium text-[11px]">{q.questionText}</span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0 font-mono font-bold text-xs">
                          <span>Marked: <strong className={q.isCorrect ? 'text-emerald-400' : 'text-rose-400'}>{q.chosenOption || '-'}</strong></span>
                          <span>| Key: <strong className="text-emerald-400">{q.correctAnswer}</strong></span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            </div>
          )}
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL 1: TEACHER COACHING PRO UPGRADE MODAL (₹199 / 10 BOOKLETS)
      ───────────────────────────────────────────────────────────── */}
      {showTeacherUpgradeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-5 shadow-lg relative">
            <button
              onClick={() => setShowTeacherUpgradeModal(false)}
              className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3">
              <div className="p-3 rounded-2xl bg-amber-500/20 text-amber-600 dark:text-amber-400">
                <Building2 className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase text-amber-600 tracking-wider">Free Monthly Quota Exhausted</span>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Coaching Pro Pass (₹{teacherProPrice}/mo)
                </h3>
              </div>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              You have downloaded your <strong>{teacherFreeQuotaMax} Free Test Booklets</strong> for this month. Upgrade to Coaching Pro to unlock <strong>{teacherProBooklets} Custom Branded Booklets</strong>, batch camera scanning, and whole-class merit PDFs.
            </p>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold">
                <span>Coaching Pro Pass:</span>
                <span className="text-base text-emerald-600 font-extrabold">₹{teacherProPrice} / Month</span>
              </div>
              <ul className="text-[11px] text-slate-600 dark:text-slate-300 space-y-1">
                <li>• {teacherProBooklets} High-Yield Commission Mock Booklets</li>
                <li>• Custom Institute Name & Center Tagline</li>
                <li>• AI 4-Corner Barcode OMR Sheets included</li>
                <li>• Unlimited Batch Camera Scans for whole classroom</li>
              </ul>
            </div>

            {teacherOrderErr && (
              <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs font-semibold text-rose-700 dark:text-rose-300">
                {teacherOrderErr}
              </div>
            )}

            {!teacherOrder ? (
              <button
                type="button"
                disabled={teacherOrderLoading}
                onClick={handleStartTeacherSumioPay}
                className="w-full min-h-[48px] py-3 rounded-xl bg-brand-700 hover:bg-brand-800 text-white font-bold text-xs shadow-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Zap className="w-4 h-4 text-amber-300" />
                <span>{teacherOrderLoading ? 'Starting Secure Checkout...' : `Pay ₹${teacherProPrice} Securely`}</span>
              </button>
            ) : (
              <div className="space-y-3">
                <div className={`px-3 py-2 rounded-xl border flex items-center justify-between text-xs font-bold ${
                  teacherOrderExpired
                    ? 'bg-rose-50 border-rose-200 text-rose-700'
                    : teacherRemainingSec <= 60
                      ? 'bg-amber-50 border-amber-200 text-amber-800'
                      : 'bg-brand-50 border-brand-200 text-brand-800'
                }`}>
                  <span>{teacherOrderExpired ? 'Session expired' : 'Expires in'}</span>
                  <span className="font-mono">{String(Math.floor(teacherRemainingSec / 60)).padStart(2, '0')}:{String(teacherRemainingSec % 60).padStart(2, '0')}</span>
                </div>

                {teacherOrderExpired ? (
                  <button
                    type="button"
                    disabled={teacherOrderLoading}
                    onClick={handleStartTeacherSumioPay}
                    className="w-full min-h-[44px] rounded-xl bg-brand-700 hover:bg-brand-800 text-white font-bold text-xs cursor-pointer"
                  >
                    Generate New Payment QR
                  </button>
                ) : (
                  <>
                    {teacherOrder.qrImageUrl && (
                      <div className="text-center space-y-1">
                        <img src={teacherOrder.qrImageUrl} alt="SumioPay QR" className="w-40 h-40 mx-auto rounded-xl bg-white p-2 border border-slate-200" />
                        <p className="text-xs font-mono font-bold text-slate-900 dark:text-white">
                          Pay Exact: ₹{Number(teacherOrder.exactAmount).toFixed(2)}
                        </p>
                      </div>
                    )}
                    <div className="grid grid-cols-2 gap-2">
                      {teacherOrder.upiLinks?.gpay && <a href={teacherOrder.upiLinks.gpay} className="min-h-[40px] rounded-lg bg-[#1A73E8] text-white text-xs font-bold flex items-center justify-center">Google Pay</a>}
                      {teacherOrder.upiLinks?.phonepe && <a href={teacherOrder.upiLinks.phonepe} className="min-h-[40px] rounded-lg bg-[#5F259F] text-white text-xs font-bold flex items-center justify-center">PhonePe</a>}
                      {teacherOrder.upiLinks?.paytm && <a href={teacherOrder.upiLinks.paytm} className="min-h-[40px] rounded-lg bg-[#00BAF2] text-slate-950 text-xs font-bold flex items-center justify-center">Paytm</a>}
                      {teacherOrder.upiLinks?.other && <a href={teacherOrder.upiLinks.other} className="min-h-[40px] rounded-lg bg-slate-900 text-white text-xs font-bold flex items-center justify-center">Other UPI</a>}
                    </div>
                    {teacherOrder.checkoutUrl && (
                      <a href={teacherOrder.checkoutUrl} target="_blank" rel="noopener noreferrer" className="block w-full text-center py-2 rounded-lg border border-brand-200 bg-brand-50 text-brand-800 text-xs font-bold">
                        Pay with UPI ID / SumioPay Checkout
                      </a>
                    )}
                    <p className="text-[11px] text-center font-semibold text-emerald-700 dark:text-emerald-300">
                      Waiting for payment confirmation...
                    </p>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL 2: ⚙️ SUPERADMIN LIVE PRICING & QUOTA CONTROLS
      ───────────────────────────────────────────────────────────── */}
      {showAdminControlsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-lg w-full p-6 space-y-5 shadow-lg relative">
            <button
              onClick={() => setShowAdminControlsModal(false)}
              className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3">
              <div className="p-3 rounded-2xl bg-brand-500/20 text-brand-700 dark:text-brand-400">
                <Settings className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase text-brand-700 tracking-wider">SuperAdmin Master Panel</span>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Live OMR Pricing & Quota Controls
                </h3>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Teacher Free Quota (Monthly):</label>
                <input
                  type="number"
                  value={editAdminQuota}
                  onChange={(e) => setEditAdminQuota(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Teacher Pro Price (₹):</label>
                <input
                  type="number"
                  value={editAdminPrice}
                  onChange={(e) => setEditAdminPrice(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Teacher Pro Booklets Count:</label>
                <input
                  type="number"
                  value={editAdminBooklets}
                  onChange={(e) => setEditAdminBooklets(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300">Student Pass Price (₹):</label>
                <input
                  type="number"
                  value={editAdminStudentPrice}
                  onChange={(e) => setEditAdminStudentPrice(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAdminControlsModal(false)}
                className="px-4 py-2 text-xs font-bold text-slate-500 hover:text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveAdminSettings}
                disabled={isSavingAdmin}
                className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-md flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {isSavingAdmin ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                <span>{isSavingAdmin ? 'Saving to Database...' : 'Save Live Settings'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MERIT CERTIFICATE MODAL ── */}
      {showCertModal && evalResult && (
        <MeritCertificateModal
          isOpen={showCertModal}
          onClose={() => setShowCertModal(false)}
          data={{
            candidateName: user?.name || 'Aspirant Candidate',
            targetGoal: targetGoal?.examName || 'Competitive Exam',
            testTitle: activeTest?.title || 'National Mock Exam',
            examName: activeTest?.examName || 'Govt & Academic Exam',
            score: evalResult.score,
            totalMarks: evalResult.totalMarks,
            accuracy: evalResult.accuracy,
            percentile: evalResult.percentile,
            allIndiaRank: evalResult.simulatedRank,
            totalParticipants: evalResult.totalCandidates,
            timeSpentStr: '45 mins (OMR)',
            dateStr: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
            certificateId: `EXAMLYN-OMR-${Math.floor(100000 + Math.random() * 900000)}`
          }}
        />
      )}

      {/* ── COMPUTER VISION AUDIT MODAL (VISUAL SHEET RECOGNITION PROOF) ── */}
      {showAuditModal && visionScanResult?.auditImageUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-3xl w-full p-6 space-y-4 shadow-lg overflow-hidden">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="space-y-0.5">
                <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-emerald-500" />
                  <span>Computer Vision OMR Optical Audit Sheet</span>
                </h3>
                <p className="text-xs text-slate-400">
                  Green circles = detected dark bubbles • Red = multiple fills • Green bounding box = 4/4 corner markers
                </p>
              </div>
              <button
                onClick={() => setShowAuditModal(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="max-h-[65vh] overflow-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-950 flex items-center justify-center p-2">
              <img
                src={visionScanResult.auditImageUrl}
                alt="Audited OMR Sheet"
                className="max-w-full h-auto rounded-xl object-contain shadow-md"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs">
              <div className="flex items-center gap-3">
                <span className="text-emerald-600 font-extrabold">● Filled: {visionScanResult.filledCount}</span>
                <span className="text-slate-500 font-bold">○ Blank: {visionScanResult.emptyCount}</span>
                {visionScanResult.multipleCount > 0 && (
                  <span className="text-rose-500 font-bold">⚠️ Multiple: {visionScanResult.multipleCount}</span>
                )}
                <span className="font-mono font-bold text-slate-400">Confidence: {visionScanResult.averageConfidence}%</span>
              </div>
              <button
                onClick={() => setShowAuditModal(false)}
                className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs cursor-pointer"
              >
                Close Audit Sheet
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
