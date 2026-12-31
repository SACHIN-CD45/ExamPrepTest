import React, { useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Play,
  Lock,
  CheckCircle2,
  Circle,
  FileText,
  Clock,
  ChevronDown,
  ChevronUp,
  Users,
  Video,
  Award,
  AlertCircle,
  ExternalLink,
  Copy,
  Check,
  Zap,
  Loader2,
  ShieldCheck
} from 'lucide-react';
import { courseApi, studentApi } from '../../../lib/api';
import { useStore } from '../../../store/useStore';
import { triggerHaptic, cn, isSafeCheckoutUrl, isSafeUpiUri, isSafeImageUrl } from '../../../lib/utils';
import { SeoHead } from '../../../components/seo/SeoHead';

function getEmbedUrl(url: string, provider?: string): { type: 'iframe' | 'video'; src: string } | null {
  if (!url) return null;
  const trimmed = url.trim();

  // YouTube
  const ytMatch = trimmed.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|live\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
  if (provider === 'youtube' || ytMatch) {
    const id = ytMatch?.[1];
    if (id) {
      return { type: 'iframe', src: `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1` };
    }
  }

  // Vimeo
  const vimeoMatch = trimmed.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (provider === 'vimeo' || vimeoMatch) {
    const id = vimeoMatch?.[1];
    if (id) {
      return { type: 'iframe', src: `https://player.vimeo.com/video/${id}` };
    }
  }

  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return { type: 'video', src: trimmed };
  }
  return null;
}

export const CourseDetailScreen: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isAuthenticated, openAuthModal } = useStore();

  const [selectedLectureId, setSelectedLectureId] = useState<string | null>(null);
  const [openChapters, setOpenChapters] = useState<Record<string, boolean>>({});
  const [feedbackBanner, setFeedbackBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [buyModalOpen, setBuyModalOpen] = useState(false);
  const [buyTab, setBuyTab] = useState<'gateway' | 'upi'>('upi');
  const [copiedCourseUpi, setCopiedCourseUpi] = useState(false);
  const [gatewayOrder, setGatewayOrder] = useState<{ orderId: string; checkoutUrl: string; finalAmount: number } | null>(null);
  const [startingGateway, setStartingGateway] = useState(false);
  const [utrInput, setUtrInput] = useState('');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountAmount: number } | null>(null);
  const [couponStatus, setCouponStatus] = useState<string>('');
  const [orderMsg, setOrderMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const { data: publicIntegrations } = useQuery({
    queryKey: ['public-integrations'],
    queryFn: () => studentApi.getPublicIntegrations(),
    enabled: buyModalOpen,
    staleTime: 1000 * 60 * 2,
  });

  const gatewayEnabled = Boolean(publicIntegrations?.gatewayEnabled);
  const upiFallbackEnabled = publicIntegrations?.upiFallbackEnabled !== false;

  React.useEffect(() => {
    if (buyModalOpen && publicIntegrations) {
      setBuyTab(gatewayEnabled ? 'gateway' : 'upi');
    }
  }, [buyModalOpen, publicIntegrations, gatewayEnabled]);

  const { data: myCourseRequest, refetch: refetchMyRequest } = useQuery({
    queryKey: ['student-course-request', id, isAuthenticated],
    queryFn: () => courseApi.getMyCourseRequest(id!),
    enabled: Boolean(id && isAuthenticated),
    refetchInterval: (query) => {
      const req = query.state.data as any;
      return req?.status === 'pending' || Boolean(gatewayOrder) ? 4000 : false;
    },
    staleTime: 1000 * 15,
  });

  React.useEffect(() => {
    if (myCourseRequest?.status === 'approved') {
      setGatewayOrder(null);
      setBuyModalOpen(false);
      queryClient.invalidateQueries({ queryKey: ['student-course-detail', id] });
      queryClient.invalidateQueries({ queryKey: ['student-my-enrollments'] });
    }
  }, [myCourseRequest?.status, id, queryClient]);

  const { data: paymentSettings } = useQuery({
    queryKey: ['course-payment-settings'],
    queryFn: () => studentApi.getPaymentSettings(),
    enabled: buyModalOpen,
    staleTime: 1000 * 60 * 5,
  });

  const handleStartCourseGateway = async () => {
    if (!course) return;
    setOrderMsg(null);
    setStartingGateway(true);
    try {
      const res = await courseApi.createCourseGatewayOrder(course._id, {
        couponCode: appliedCoupon?.code || undefined,
      });
      if (!res?.success || !isSafeCheckoutUrl(res?.checkoutUrl)) {
        setOrderMsg({ type: 'error', text: res?.error || 'Gateway unavailable — please use Direct UPI QR & UTR.' });
        if (res?.fallbackToUpi && upiFallbackEnabled) setBuyTab('upi');
        return;
      }
      setGatewayOrder({ orderId: String(res.orderId), checkoutUrl: res.checkoutUrl, finalAmount: Number(res.finalAmount || course.price) });
      window.open(res.checkoutUrl, '_blank', 'noopener,noreferrer');
      setOrderMsg({ type: 'success', text: 'Secure payment page opened. Your batch unlocks automatically once confirmed.' });
      refetchMyRequest();
    } catch (err: any) {
      setOrderMsg({ type: 'error', text: err?.response?.data?.error || 'Could not start instant checkout.' });
      if (upiFallbackEnabled) setBuyTab('upi');
    } finally {
      setStartingGateway(false);
    }
  };

  const buyCourseMutation = useMutation({
    mutationFn: () => courseApi.submitCourseUtr(course._id, {
      utrNumber: utrInput.trim().toUpperCase(),
      couponCode: appliedCoupon?.code || couponInput.trim().toUpperCase() || undefined
    }),
    onSuccess: (res: any) => {
      triggerHaptic('medium');
      setOrderMsg({ type: 'success', text: res?.message || 'Payment submitted! Admin verification unlocks your batch automatically.' });
      setUtrInput('');
      setCouponInput('');
      setAppliedCoupon(null);
      setCouponStatus('');
      refetchMyRequest();
    },
    onError: (err: any) => {
      setOrderMsg({ type: 'error', text: err?.response?.data?.error || 'Could not submit payment.' });
    }
  });

  const handleApplyCourseCoupon = async () => {
    const clean = couponInput.trim().toUpperCase();
    if (!clean || !course) return;
    setCouponStatus('Checking...');
    try {
      const res = await studentApi.validateCoupon(clean, Number(course.price || 0));
      if (res?.coupon) {
        setAppliedCoupon({ code: res.coupon.code, discountAmount: Number(res.coupon.discountAmount || 0) });
        setCouponStatus(`Applied! You save ₹${res.coupon.discountAmount}`);
      } else {
        setAppliedCoupon(null);
        setCouponStatus('Invalid coupon code.');
      }
    } catch (err: any) {
      setAppliedCoupon(null);
      setCouponStatus(err?.response?.data?.error || 'Coupon invalid or expired.');
    }
  };

  const { data, isLoading, isError } = useQuery({
    queryKey: ['student-course-detail', id, isAuthenticated],
    queryFn: () => courseApi.getCourseById(id!),
    enabled: Boolean(id),
    staleTime: 1000 * 30,
  });

  const course = data?.course;
  const lectures: any[] = data?.lectures || [];
  const enrollment = data?.enrollment;

  const groupedChapters = useMemo(() => {
    const map = new Map<string, any[]>();
    lectures.forEach((lec) => {
      const ch = lec.chapterName || 'Chapter 1';
      if (!map.has(ch)) map.set(ch, []);
      map.get(ch)!.push(lec);
    });
    return Array.from(map.entries());
  }, [lectures]);

  const activeLecture = useMemo(() => {
    if (selectedLectureId) {
      const found = lectures.find((l) => String(l._id) === String(selectedLectureId));
      if (found) return found;
    }
    return lectures.find((l) => l.isUnlocked) || lectures[0] || null;
  }, [selectedLectureId, lectures]);

  const embedInfo = useMemo(
    () => (activeLecture?.isUnlocked ? getEmbedUrl(activeLecture.videoUrl, activeLecture.videoProvider) : null),
    [activeLecture]
  );

  const enrollMutation = useMutation({
    mutationFn: () => courseApi.enrollFree(course._id),
    onSuccess: () => {
      triggerHaptic('medium');
      setFeedbackBanner({ type: 'success', text: 'Batch enrolled! All classes are now unlocked.' });
      queryClient.invalidateQueries({ queryKey: ['student-course-detail', id] });
      queryClient.invalidateQueries({ queryKey: ['student-my-enrollments'] });
    },
    onError: (err: any) => {
      setFeedbackBanner({ type: 'error', text: err?.response?.data?.error || 'Could not enroll in batch.' });
    }
  });

  const progressMutation = useMutation({
    mutationFn: ({ lectureId, completed }: { lectureId: string; completed: boolean }) =>
      courseApi.setLectureProgress(course._id, lectureId, completed),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['student-course-detail', id] });
      queryClient.invalidateQueries({ queryKey: ['student-my-enrollments'] });
    }
  });

  const handleEnroll = () => {
    if (!isAuthenticated) {
      openAuthModal(() => {
        if (course?.isFree || course?.hasAccess) enrollMutation.mutate();
        else setBuyModalOpen(true);
      });
      return;
    }
    if (course?.isFree || course?.hasAccess) {
      enrollMutation.mutate();
    } else {
      setOrderMsg(null);
      setBuyModalOpen(true);
    }
  };

  const toggleChapter = (chapterName: string) => {
    setOpenChapters((prev) => ({
      ...prev,
      [chapterName]: prev[chapterName] === undefined ? false : !prev[chapterName]
    }));
  };

  if (isLoading) {
    return (
      <div className="max-w-[1440px] mx-auto py-16 text-center space-y-3">
        <div className="w-8 h-8 border-2 border-brand-200 border-t-brand-700 rounded-full animate-spin mx-auto" />
        <p className="text-xs font-medium text-slate-500">Loading course player...</p>
      </div>
    );
  }

  if (isError || !course) {
    return (
      <div className="max-w-md mx-auto my-12 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-3">
        <AlertCircle className="w-8 h-8 text-amber-600 mx-auto" />
        <h2 className="text-base font-bold text-slate-900 dark:text-white">Batch Not Found</h2>
        <button
          onClick={() => navigate('/user/courses')}
          className="px-4 py-2 rounded-lg bg-brand-700 text-white text-xs font-semibold cursor-pointer"
        >
          Back to Batches
        </button>
      </div>
    );
  }

  const completedCount = lectures.filter((l) => l.isCompleted).length;
  const progressPct = enrollment?.progressPercent ?? (lectures.length > 0 ? Math.round((completedCount / lectures.length) * 100) : 0);

  return (
    <div className="space-y-5 animate-fade-in pb-24 w-full max-w-[1440px] mx-auto">
      <SeoHead
        title={`${course.title} — ${course.isFree ? 'Free' : 'Online'} Video Batch & Notes | Examlyn`}
        description={course.description || `Learn with ${course.title} structured video lectures, chapter-wise PDF class notes, and practice mock tests on Examlyn.`}
        keywords={`${course.title}, free video class, online batch, ${course.category || 'exam preparation'}, Examlyn`}
        canonicalUrl={`https://www.examlyn.in/user/courses/${course.slug || course._id || id}`}
        ogImage={course.thumbnail && isSafeImageUrl(course.thumbnail) ? (course.thumbnail.startsWith('http') ? course.thumbnail : `https://www.examlyn.in${course.thumbnail}`) : 'https://www.examlyn.in/images/hero-edtech-aspirants.jpg'}
        breadcrumbs={[
          { name: 'Home', url: '/' },
          { name: 'Video Batches', url: '/user/courses' },
          { name: course.title, url: `/user/courses/${course.slug || course._id || id}` }
        ]}
      />
      {/* Top Back Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('/user/courses')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-brand-700 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Batches
        </button>

        {!course.hasAccess ? (
          <button
            type="button"
            onClick={handleEnroll}
            className="px-4 py-2 rounded-lg bg-brand-700 hover:bg-brand-800 text-white text-xs font-semibold cursor-pointer"
          >
            {course.isFree ? 'Enroll Free' : `Buy Batch (₹${course.price})`}
          </button>
        ) : !course.isEnrolled ? (
          <button
            type="button"
            onClick={handleEnroll}
            disabled={enrollMutation.isPending}
            className="px-4 py-2 rounded-lg bg-brand-700 hover:bg-brand-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
          >
            {enrollMutation.isPending ? 'Enrolling...' : (course.isFree ? 'Join Free Batch' : 'Enroll (Included in Pass)')}
          </button>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5" /> Enrolled · {progressPct}% Done
          </span>
        )}
      </div>

      {myCourseRequest?.status === 'pending' && !course.isEnrolled && (
        <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 text-xs font-semibold text-amber-900 dark:text-amber-200 flex items-center justify-between gap-2">
          <span>Payment submitted (UTR: <code>{myCourseRequest.utrNumber}</code>) — awaiting Admin verification for ₹{myCourseRequest.finalAmount}.</span>
          <span className="px-2 py-0.5 rounded bg-amber-500/20 text-[10px] font-bold uppercase">Pending</span>
        </div>
      )}

      {feedbackBanner && (
        <div
          role="status"
          className={cn(
            'p-3 rounded-xl border text-xs font-medium',
            feedbackBanner.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
          )}
        >
          {feedbackBanner.text}
        </div>
      )}

      {/* Main Split Layout: Video Player (8 cols) + Chapter Playlist (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Video Player & Details */}
        <div className="lg:col-span-8 space-y-4">
          <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-950 shadow-sm">
            <div className="aspect-video w-full relative">
              {activeLecture && !activeLecture.isUnlocked ? (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center text-white space-y-3 bg-slate-900">
                  <div className="w-12 h-12 rounded-xl bg-amber-600/20 border border-amber-500/40 text-amber-400 flex items-center justify-center">
                    <Lock className="w-6 h-6" />
                  </div>
                  <h2 className="text-base font-bold">This lecture is part of the Pro Batch</h2>
                  <p className="text-xs text-slate-300 max-w-sm">
                    Activate your Examlyn Pass to unlock all video lectures, PDF class notes, and linked mock tests.
                  </p>
                  <button
                    type="button"
                    onClick={handleEnroll}
                    className="px-5 py-2.5 rounded-lg bg-brand-700 hover:bg-brand-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    Unlock Full Batch
                  </button>
                </div>
              ) : embedInfo?.type === 'iframe' ? (
                <iframe
                  key={embedInfo.src}
                  src={embedInfo.src}
                  title={activeLecture?.title || course.title}
                  className="w-full h-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : embedInfo?.type === 'video' ? (
                <video
                  key={embedInfo.src}
                  src={embedInfo.src}
                  controls
                  playsInline
                  className="w-full h-full bg-black"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center text-slate-300 space-y-2">
                  <Video className="w-10 h-10 text-teal-400" />
                  <p className="text-sm font-semibold text-white">No video lectures uploaded yet</p>
                  <p className="text-xs text-slate-400">Classes added in SuperAdmin will stream right here.</p>
                </div>
              )}
            </div>
          </div>

          {/* Active Lecture Action Bar */}
          {activeLecture && (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-brand-700 dark:text-brand-400">
                    {activeLecture.chapterName}
                  </p>
                  <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white leading-snug">
                    {activeLecture.title}
                  </h1>
                  {activeLecture.description && (
                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed pt-1">
                      {activeLecture.description}
                    </p>
                  )}
                </div>

                {activeLecture.isUnlocked && (
                  <button
                    type="button"
                    disabled={progressMutation.isPending}
                    onClick={() => {
                      if (!isAuthenticated) {
                        openAuthModal();
                        return;
                      }
                      progressMutation.mutate({
                        lectureId: activeLecture._id,
                        completed: !activeLecture.isCompleted
                      });
                    }}
                    className={cn(
                      'shrink-0 px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 border transition-colors cursor-pointer min-h-[40px]',
                      activeLecture.isCompleted
                        ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300'
                        : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-brand-600'
                    )}
                  >
                    {activeLecture.isCompleted ? <CheckCircle2 className="w-4 h-4" /> : <Circle className="w-4 h-4" />}
                    <span>{activeLecture.isCompleted ? 'Completed' : 'Mark Complete'}</span>
                  </button>
                )}
              </div>

              {/* Attachments: PDF Notes & Linked Practice Test */}
              {(activeLecture.notesPdfUrl || activeLecture.linkedTestId) && activeLecture.isUnlocked && (
                <div className="flex flex-wrap gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
                  {activeLecture.notesPdfUrl && (
                    <a
                      href={activeLecture.notesPdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5"
                    >
                      <FileText className="w-3.5 h-3.5 text-brand-700 dark:text-brand-400" />
                      Class Notes PDF
                      <ExternalLink className="w-3 h-3 opacity-60" />
                    </a>
                  )}
                  {activeLecture.linkedTestId && (
                    <button
                      type="button"
                      onClick={() => navigate(`/user/tests/${activeLecture.linkedTestId._id || activeLecture.linkedTestId}/instructions`)}
                      className="px-3.5 py-2 rounded-lg bg-brand-700 hover:bg-brand-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Award className="w-3.5 h-3.5" />
                      Practice Test: {activeLecture.linkedTestId.title || 'Start Quiz'}
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* About Course */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-400">
              <span className="font-semibold text-slate-900 dark:text-white">{course.instructorName}</span>
              <span>·</span>
              <span>{course.language || 'Bilingual'}</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1"><Users className="w-3.5 h-3.5" /> {course.enrolledCount || 0} learners</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1"><Video className="w-3.5 h-3.5" /> {lectures.length} classes</span>
            </div>

            {course.description && (
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{course.description}</p>
            )}

            {Array.isArray(course.syllabusHighlights) && course.syllabusHighlights.length > 0 && (
              <div className="pt-2">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">What you will cover</h2>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700 dark:text-slate-300">
                  {course.syllabusHighlights.map((item: string, idx: number) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* Right: Chapter-wise Lecture Playlist */}
        <aside className="lg:col-span-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden lg:sticky lg:top-20">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">Course Curriculum</h2>
              <span className="text-xs font-medium text-slate-500">{completedCount}/{lectures.length} done</span>
            </div>
            <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-brand-700 transition-all"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <div className="max-h-[60vh] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
            {groupedChapters.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">No lectures scheduled yet.</div>
            ) : (
              groupedChapters.map(([chapterName, items]) => {
                const isOpen = openChapters[chapterName] !== false;
                return (
                  <div key={chapterName}>
                    <button
                      type="button"
                      onClick={() => toggleChapter(chapterName)}
                      className="w-full px-4 py-3 flex items-center justify-between gap-2 text-left bg-slate-50/70 dark:bg-slate-800/40 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{chapterName}</div>
                        <div className="text-[11px] text-slate-500">{items.length} lectures</div>
                      </div>
                      {isOpen ? <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" /> : <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />}
                    </button>

                    {isOpen && (
                      <div className="divide-y divide-slate-100/80 dark:divide-slate-800/70">
                        {items.map((lec: any, idx: number) => {
                          const isActive = activeLecture && String(activeLecture._id) === String(lec._id);
                          return (
                            <button
                              key={lec._id}
                              type="button"
                              onClick={() => {
                                triggerHaptic('light');
                                setSelectedLectureId(lec._id);
                              }}
                              className={cn(
                                'w-full px-4 py-3 flex items-start gap-3 text-left transition-colors cursor-pointer',
                                isActive
                                  ? 'bg-brand-50 dark:bg-brand-950/50 border-l-2 border-brand-700'
                                  : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                              )}
                            >
                              <div className={cn(
                                'w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5',
                                lec.isCompleted
                                  ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                                  : !lec.isUnlocked
                                    ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                                    : isActive
                                      ? 'bg-brand-700 text-white'
                                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                              )}>
                                {lec.isCompleted ? <CheckCircle2 className="w-3.5 h-3.5" /> : !lec.isUnlocked ? <Lock className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className={cn(
                                  'text-xs font-semibold leading-snug line-clamp-2',
                                  isActive ? 'text-brand-800 dark:text-brand-300' : 'text-slate-800 dark:text-slate-200'
                                )}>
                                  {idx + 1}. {lec.title}
                                </div>
                                <div className="flex items-center gap-2 mt-1 text-[10px] text-slate-500">
                                  {lec.durationMinutes > 0 && (
                                    <span className="inline-flex items-center gap-0.5"><Clock className="w-2.5 h-2.5" /> {lec.durationMinutes}m</span>
                                  )}
                                  {lec.isFreePreview && !course.hasAccess && (
                                    <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold">Preview</span>
                                  )}
                                  {lec.linkedTestId && (
                                    <span className="text-brand-700 dark:text-brand-400 font-medium">+ Test</span>
                                  )}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </aside>
      </div>

      {/* Direct Paid Course Purchase Modal (SumioPay Instant + UPI QR/UTR) */}
      {buyModalOpen && (() => {
        const payable = Math.max(1, Number(course.price || 0) - (appliedCoupon?.discountAmount || 0));
        const rawUpi = paymentSettings?.upiId
          ? `upi://pay?pa=${encodeURIComponent(paymentSettings.upiId)}&pn=${encodeURIComponent(paymentSettings.merchantName || 'Examlyn')}&am=${payable}&cu=INR&tn=${encodeURIComponent(String(course.title).slice(0, 30))}`
          : '';
        const safeUpiUri = isSafeUpiUri(rawUpi) ? rawUpi : '';
        const safeQr = isSafeImageUrl(paymentSettings?.customQrImageUrl) ? paymentSettings.customQrImageUrl : '';

        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Buy Batch Checkout"
            className="fixed inset-0 z-[99999] bg-slate-950/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
            onClick={() => setBuyModalOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-lg p-5 space-y-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white truncate">Buy Batch: {course.title}</h3>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full shrink-0">
                    <ShieldCheck className="w-3 h-3" /> Verified
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Server-verified payable: <strong className="text-brand-700 dark:text-brand-400">₹{payable}</strong>
                  {appliedCoupon ? <span className="line-through text-slate-400 ml-1">₹{course.price}</span> : null}
                </p>
              </div>

              {gatewayEnabled && upiFallbackEnabled && (
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => setBuyTab('gateway')}
                    className={cn(
                      'min-h-[40px] rounded-lg text-xs font-bold flex items-center justify-center gap-1 cursor-pointer',
                      buyTab === 'gateway' ? 'bg-white dark:bg-slate-900 text-brand-700 shadow-sm' : 'text-slate-500'
                    )}
                  >
                    <Zap className="w-3.5 h-3.5 text-amber-500" /> Instant Verify
                  </button>
                  <button
                    type="button"
                    onClick={() => setBuyTab('upi')}
                    className={cn(
                      'min-h-[40px] rounded-lg text-xs font-bold cursor-pointer',
                      buyTab === 'upi' ? 'bg-white dark:bg-slate-900 text-brand-700 shadow-sm' : 'text-slate-500'
                    )}
                  >
                    UPI QR &amp; UTR
                  </button>
                </div>
              )}

              {/* Coupon Row (shared across both tabs) */}
              <div className="space-y-1.5">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))}
                    placeholder="Coupon Code (Optional)"
                    className="flex-1 min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono uppercase"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCourseCoupon}
                    className="min-h-[42px] px-3.5 py-2 rounded-xl bg-slate-800 text-white text-xs font-bold cursor-pointer"
                  >
                    Apply
                  </button>
                </div>
                {couponStatus && <p className="text-[11px] font-semibold text-brand-700 dark:text-brand-400">{couponStatus}</p>}
              </div>

              {buyTab === 'gateway' && gatewayEnabled ? (
                <div className="space-y-3">
                  {gatewayOrder ? (
                    <div className="p-3.5 rounded-xl bg-brand-50 dark:bg-brand-950/40 border border-brand-200 text-xs space-y-2">
                      <div className="flex items-center gap-2 font-bold text-brand-800 dark:text-brand-300">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Checking payment status every 4s...</span>
                      </div>
                      <a
                        href={gatewayOrder.checkoutUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block w-full text-center py-2.5 rounded-lg bg-brand-700 text-white font-bold"
                      >
                        Re-open Payment Page
                      </a>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={startingGateway}
                      onClick={handleStartCourseGateway}
                      className="w-full min-h-[48px] py-3 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                    >
                      {startingGateway ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4 text-amber-300" />}
                      <span>{startingGateway ? 'Creating Order...' : `Pay ₹${payable} Securely`}</span>
                    </button>
                  )}
                </div>
              ) : (
                <>
                  {(paymentSettings?.upiId || safeQr) ? (
                    <div className="p-3 rounded-xl bg-brand-50 dark:bg-brand-950/40 border border-brand-200 dark:border-brand-800 text-xs space-y-2">
                      {safeQr && (
                        <img src={safeQr} alt="UPI QR" className="w-36 h-36 mx-auto rounded-lg bg-white p-1 border" />
                      )}
                      {paymentSettings?.upiId && (
                        <>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono font-bold text-slate-800 dark:text-slate-100 truncate">{paymentSettings.upiId}</span>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard?.writeText(paymentSettings.upiId);
                                setCopiedCourseUpi(true);
                                setTimeout(() => setCopiedCourseUpi(false), 2000);
                              }}
                              className="px-2.5 py-1.5 rounded-md bg-brand-700 text-white text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                            >
                              {copiedCourseUpi ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                              <span>{copiedCourseUpi ? 'Copied' : 'Copy'}</span>
                            </button>
                          </div>
                          {safeUpiUri && (
                            <a
                              href={safeUpiUri}
                              className="block w-full text-center min-h-[44px] py-2.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold"
                            >
                              Open UPI App to Pay ₹{payable}
                            </a>
                          )}
                        </>
                      )}
                    </div>
                  ) : (
                    <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 text-xs text-amber-800 dark:text-amber-300">
                      Merchant UPI details are being configured in SuperAdmin. Please check back shortly.
                    </div>
                  )}

                  <input
                    type="text"
                    value={utrInput}
                    onChange={(e) => setUtrInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 24))}
                    placeholder="Enter 10-24 char UPI UTR / Transaction ID *"
                    className="w-full min-h-[46px] px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono font-bold uppercase"
                  />
                </>
              )}

              {orderMsg && (
                <div className={cn(
                  'p-2.5 rounded-lg text-xs font-semibold border',
                  orderMsg.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-700'
                )}>
                  {orderMsg.text}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setBuyModalOpen(false)}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer"
                >
                  Close
                </button>
                {buyTab === 'upi' && (
                  <button
                    type="button"
                    disabled={utrInput.trim().length < 10 || buyCourseMutation.isPending}
                    onClick={() => buyCourseMutation.mutate()}
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                  >
                    {buyCourseMutation.isPending ? 'Submitting...' : 'Submit Payment UTR'}
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
