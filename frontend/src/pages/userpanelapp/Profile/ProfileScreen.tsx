import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { 
  User as UserIcon, 
  Flame, 
  Trophy, 
  Target, 
  MapPin, 
  GraduationCap, 
  Moon, 
  Sun, 
  CheckCircle2, 
  LogOut, 
  Lock,
  Sparkles,
  Smile,
  BookOpen,
  ShieldCheck,
  Zap,
  Clock,
  AlertCircle,
  RefreshCw,
  ExternalLink,
  IndianRupee,
  CreditCard
} from 'lucide-react';
import { useStore } from '../../../store/useStore';
import { Card, Badge, Button, Input, Select, UserAvatar } from '../../../components/ui';
import { AVATAR_COLLECTION, AvatarItem } from '../../../lib/avatarHelper';
import { formatNumber, triggerHaptic } from '../../../lib/utils';
import { studentApi } from '../../../lib/api';
import { INDIAN_STATES, QUALIFICATIONS, SOCIAL_CATEGORIES } from '../../../lib/constants';

function inferDefaultQualification(targetGoalName: string, currentQual?: string): string {
  const lower = (targetGoalName || '').toLowerCase();
  if (lower.includes('class 9') || lower.includes('9th')) return 'Class 9th (School Student)';
  if (lower.includes('class 10') || lower.includes('10th') || lower.includes('matric')) return 'Class 10th (Matric Appearing)';
  if (lower.includes('class 11') || lower.includes('11th')) return 'Class 11th (Senior Secondary)';
  if (lower.includes('class 12') || lower.includes('12th') || lower.includes('inter')) return 'Class 12th (Inter Appearing)';
  if (lower.includes('bihar police') || lower.includes('up police')) {
    if (currentQual && currentQual.includes('12th')) return currentQual;
    return '12th Pass (Higher Secondary)';
  }
  if (lower.includes('gd constable') || lower.includes('group d')) return '10th Pass (Matriculation)';
  if (currentQual && currentQual.trim() && currentQual !== 'Graduate') return currentQual;
  return currentQual || 'Graduate (Any Stream)';
}

export const ProfileScreen: React.FC = () => {
  const navigate = useNavigate();
  const { 
    user, 
    setUser, 
    isDarkMode, 
    toggleDarkMode, 
    isAuthenticated, 
    openAuthModal, 
    logoutStudent,
    targetGoal,
    setTargetGoal
  } = useStore();

  const initialTarget = (targetGoal?.examId !== 'all' ? targetGoal?.examName : user.targetExams?.[0]) || 'General Competitive Exam';
  const [name, setName] = useState(user.name || (isAuthenticated ? '' : 'Guest Aspirant'));
  const [email, setEmail] = useState(user.email || '');
  const [selectedAvatarId, setSelectedAvatarId] = useState(user.avatar || 'male-scholar');
  const [selectedGender, setSelectedGender] = useState<'male' | 'female'>('male');
  const [selectedState, setSelectedState] = useState(user.selectedState || 'Bihar');
  const [qualification, setQualification] = useState(inferDefaultQualification(initialTarget, user.qualification));
  const [socialCategory, setSocialCategory] = useState<string>(user.socialCategory || 'UR');
  const [targetExam, setTargetExam] = useState(initialTarget);
  const [isSaved, setIsSaved] = useState(false);
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);

  useEffect(() => {
    setName(user.name || (isAuthenticated ? '' : 'Guest Aspirant'));
    setEmail(user.email || '');
    setSelectedAvatarId(user.avatar || 'male-scholar');
    setSelectedState(user.selectedState || 'Bihar');
    const target = (targetGoal?.examId !== 'all' ? targetGoal?.examName : user.targetExams?.[0]) || 'General Competitive Exam';
    setTargetExam(target);
    setQualification(inferDefaultQualification(target, user.qualification));
    setSocialCategory(user.socialCategory || 'UR');
    setTargetExam(target);
  }, [user, isAuthenticated]);

  // Live real candidate performance from MongoDB Atlas
  const { data: performanceData } = useQuery({
    queryKey: ['student-profile-performance'],
    queryFn: () => studentApi.getPerformanceAnalysis(),
    staleTime: 1000 * 30,
  });

  const { data: serverExams = [] } = useQuery({
    queryKey: ['student-profile-exams'],
    queryFn: () => studentApi.getExams(),
    staleTime: 1000 * 60 * 5,
  });

  // Live real candidate profile & active subscription from MongoDB Atlas
  const { data: liveProfile, refetch: refetchProfile, isFetching: isFetchingProfile } = useQuery({
    queryKey: ['student-live-profile'],
    queryFn: () => studentApi.getStudentProfile(),
    enabled: isAuthenticated,
    staleTime: 1000 * 15,
  });

  // Fetch candidate's latest subscription / UTR payment submission
  const { data: latestUtrRequest, refetch: refetchUtrRequest, isFetching: isFetchingUtr } = useQuery({
    queryKey: ['student-latest-utr-request', user?.id],
    queryFn: () => (user?.id ? studentApi.getMySubscriptionRequest(user.id) : null),
    enabled: isAuthenticated && !!user?.id,
    staleTime: 1000 * 10,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === 'pending' ? 8000 : false;
    }
  });

  // Sync subscription if updated in DB
  useEffect(() => {
    if (liveProfile?.subscription) {
      const liveSub = liveProfile.subscription;
      if (liveSub.status !== user?.subscription?.status || liveSub.planName !== user?.subscription?.planName) {
        setUser({ subscription: liveSub, isPro: liveProfile.isPro });
      }
    }
  }, [liveProfile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    triggerHaptic('success');
    setUser({
      name,
      email,
      avatar: selectedAvatarId,
      selectedState,
      qualification,
      socialCategory: socialCategory as any,
      targetExams: [targetExam]
    });

    setTargetGoal(targetExam.toLowerCase().replace(/[^a-z0-9]/g, '_'), targetExam, selectedState);

    try {
      await studentApi.updateProfile({
        userId: user.id,
        email,
        name,
        selectedState,
        qualification,
        socialCategory,
        targetExams: [targetExam],
        avatar: selectedAvatarId
      });
    } catch (err) {
      console.warn('Profile sync to MongoDB:', err);
    }

    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 3000);
  };

  const handleLogout = () => {
    triggerHaptic('medium');
    logoutStudent();
    navigate('/user/home');
  };

  const indianStates = INDIAN_STATES;
  const qualificationsList = QUALIFICATIONS;

  const totalTests = performanceData?.summary?.totalTests || 0;
  const avgAccuracy = performanceData?.summary?.avgAccuracy || 0;
  const avgScore = performanceData?.summary?.avgScore || 0;
  const bestScore = performanceData?.summary?.bestScore || 0;

  const filteredAvatars = AVATAR_COLLECTION.filter(a => a.gender === selectedGender);

  // Active Plan & Subscription Computation
  const currentSub = liveProfile?.subscription || user?.subscription || { status: 'free', planName: 'Free Aspirant' };
  const isProActive = currentSub.status === 'pro' || currentSub.status === 'active' || user?.isPro || liveProfile?.isPro;
  
  let daysRemaining: number | null = null;
  let formattedExpiry: string | null = null;
  if (currentSub.expiresAt) {
    const expDate = new Date(currentSub.expiresAt);
    const diffMs = expDate.getTime() - Date.now();
    daysRemaining = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
    formattedExpiry = expDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  return (
    <div className="w-full max-w-[1600px] mx-auto space-y-6 sm:space-y-8 animate-fade-in pb-16">
      
      {/* ─────────────────────────────────────────────────────────────
          1. CANDIDATE HERO PROFILE CARD (With Stylized Vector Avatar)
      ───────────────────────────────────────────────────────────── */}
      <div className="p-6 rounded-3xl bg-gradient-to-br from-brand-600 via-indigo-700 to-slate-900 text-white shadow-xl flex flex-col sm:flex-row items-center gap-5">
        <div className="relative">
          <UserAvatar
            avatarId={selectedAvatarId}
            name={name}
            size="xl"
            showStatusDot
            className="ring-4 ring-white/20"
          />
          <button
            onClick={() => setShowAvatarPicker(!showAvatarPicker)}
            className="absolute bottom-0 right-0 p-1.5 rounded-full bg-white text-slate-900 shadow-md hover:bg-slate-100 transition-transform active:scale-95"
            title="Change Avatar"
          >
            <Smile className="h-4 w-4 text-brand-600" />
          </button>
        </div>

        <div className="text-center sm:text-left space-y-1 flex-1">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <h1 className="text-xl sm:text-2xl font-black">{name}</h1>
            <Badge variant="brand" size="sm" className="bg-white/20 text-white border-white/30">
              {isAuthenticated ? 'VERIFIED ASPIRANT' : 'GUEST CANDIDATE'}
            </Badge>
            {isProActive && (
              <Badge variant="success" size="sm" className="bg-emerald-400/20 text-emerald-300 border-emerald-400/30 flex items-center gap-1 font-black">
                <Zap className="h-3 w-3 fill-emerald-300" /> PRO PASS ACTIVE
              </Badge>
            )}
          </div>
          <p className="text-xs text-indigo-100">{email}</p>
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 pt-1 text-xs text-indigo-200 font-medium">
            <span className="flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-amber-300" /> {selectedState}
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <GraduationCap className="h-3.5 w-3.5 text-emerald-300" /> {qualification}
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-purple-300" /> Category: {socialCategory}
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <Target className="h-3.5 w-3.5 text-rose-300" /> Target: {targetExam}
            </span>
          </div>
        </div>

        {/* Auth Button */}
        {isAuthenticated ? (
          <Button
            variant="danger"
            size="sm"
            leftIcon={<LogOut className="h-4 w-4" />}
            onClick={handleLogout}
            className="shrink-0 text-xs font-bold"
          >
            Sign Out
          </Button>
        ) : (
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Lock className="h-4 w-4 text-amber-400" />}
            onClick={() => openAuthModal()}
            className="shrink-0 text-xs font-bold"
          >
            Sign In / Register
          </Button>
        )}
      </div>

      {/* ─────────────────────────────────────────────────────────────
          2. CANDIDATE PASS & SUBSCRIPTION STATUS CARD (Active Plan / Verification)
      ───────────────────────────────────────────────────────────── */}
      <Card className="p-6 border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className={`h-11 w-11 rounded-2xl flex items-center justify-center shadow-xs ${
              isProActive 
                ? 'bg-gradient-to-br from-emerald-500 to-teal-700 text-white' 
                : latestUtrRequest?.status === 'pending'
                ? 'bg-gradient-to-br from-amber-500 to-orange-600 text-white animate-pulse'
                : 'bg-gradient-to-br from-indigo-500 to-brand-700 text-white'
            }`}>
              {isProActive ? <ShieldCheck className="h-6 w-6" /> : latestUtrRequest?.status === 'pending' ? <Clock className="h-6 w-6" /> : <CreditCard className="h-6 w-6" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  {isProActive ? (currentSub.planName || 'Examlyn Pass Pro') : 'Membership & Pass Status'}
                </h3>
                {isProActive ? (
                  <Badge variant="success" size="sm" className="font-extrabold uppercase">
                    Active Plan
                  </Badge>
                ) : latestUtrRequest?.status === 'pending' ? (
                  <Badge variant="warning" size="sm" className="font-extrabold uppercase animate-pulse">
                    Pending Verification
                  </Badge>
                ) : (
                  <Badge variant="default" size="sm" className="font-extrabold uppercase">
                    Free Tier
                  </Badge>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {isProActive 
                  ? `Unlimited access to all mock tests, sectional papers & live tests` 
                  : latestUtrRequest?.status === 'pending'
                  ? 'Your 12-digit UTR payment is under review by administration'
                  : 'Upgrade your pass to unlock full test papers and official exam simulations'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start md:self-auto">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                triggerHaptic('light');
                refetchProfile();
                refetchUtrRequest();
              }}
              disabled={isFetchingProfile || isFetchingUtr}
              leftIcon={<RefreshCw className={`h-3.5 w-3.5 ${isFetchingProfile || isFetchingUtr ? 'animate-spin' : ''}`} />}
              className="text-xs font-semibold"
            >
              Refresh Status
            </Button>
            <Button
              variant={isProActive ? 'secondary' : 'primary'}
              size="sm"
              onClick={() => navigate('/user/pass')}
              leftIcon={<Sparkles className="h-3.5 w-3.5 text-amber-400" />}
              className="text-xs font-black"
            >
              {isProActive ? 'Upgrade / Extend Pass' : 'View Pass Plans'}
            </Button>
          </div>
        </div>

        {/* Dynamic Pass Content Display */}
        {isProActive ? (
          <div className="pt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/40 space-y-1">
              <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">
                Active Pass Plan
              </span>
              <p className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                <Zap className="h-4 w-4 text-emerald-600 fill-emerald-600" />
                {currentSub.planName || 'Examlyn Pass Pro'}
              </p>
              <p className="text-[11px] text-emerald-800 dark:text-emerald-300 font-medium">
                Full CBT access enabled across all exams
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-1">
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Validity & Expiry Date
              </span>
              <p className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-indigo-500" />
                {formattedExpiry || '365 Days Access'}
              </p>
              <p className="text-[11px] text-slate-600 dark:text-slate-300 font-medium">
                {daysRemaining !== null ? `${daysRemaining} Days remaining on active pass` : 'Valid until expiration'}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/40 space-y-1">
              <span className="text-[11px] font-bold text-indigo-700 dark:text-indigo-400 uppercase tracking-wider">
                Included Benefits
              </span>
              <ul className="text-xs text-slate-700 dark:text-slate-300 space-y-1 pt-0.5 font-medium">
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" /> 500+ Official CBT Full Mocks & Sections
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" /> Live Arena AIR Rank & Solutions
                </li>
              </ul>
            </div>
          </div>
        ) : latestUtrRequest && latestUtrRequest.status === 'pending' ? (
          <div className="mt-4 p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800/60 space-y-3">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h4 className="text-xs font-black text-amber-900 dark:text-amber-200 uppercase tracking-wider">
                  Payment Verification in Progress (UTR: {latestUtrRequest.utrNumber})
                </h4>
                <p className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
                  You submitted payment for <strong>{latestUtrRequest.planName}</strong> (₹{latestUtrRequest.finalAmount}). 
                  SuperAdmin is currently matching your 12-digit UTR reference with bank records. Your Pass will unlock automatically once verified.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-amber-700 dark:text-amber-400 font-semibold">
                  <span>Reference: <code className="font-mono bg-amber-200/60 dark:bg-amber-900/60 px-1.5 py-0.5 rounded">{latestUtrRequest.utrNumber}</code></span>
                  <span>•</span>
                  <span>Amount: ₹{latestUtrRequest.finalAmount}</span>
                  <span>•</span>
                  <span>Plan: {latestUtrRequest.planName}</span>
                </div>
              </div>
            </div>
          </div>
        ) : latestUtrRequest && latestUtrRequest.status === 'rejected' ? (
          <div className="mt-4 p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-300 dark:border-rose-800/60 space-y-2">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-black text-rose-900 dark:text-rose-200 uppercase tracking-wider">
                  Payment Reference Issue
                </h4>
                <p className="text-xs text-rose-800 dark:text-rose-300 leading-relaxed">
                  {latestUtrRequest.adminRemarks || 'The 12-digit UTR provided could not be matched with our banking records. Please double-check your bank statement.'}
                </p>
                <div className="pt-2">
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => navigate('/user/pass')}
                    className="text-xs font-bold"
                  >
                    Re-submit Payment UTR
                  </Button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-xs font-black text-slate-800 dark:text-slate-200">
                You are currently on the Free Aspirant tier
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Choose 1 Month (30 Days), 6 Months, or 1 Year Pass to unlock all tests for Police, UPSC, SSC, Railways, School & College exams.
              </p>
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={() => navigate('/user/pass')}
              leftIcon={<Zap className="h-3.5 w-3.5" />}
              className="text-xs font-extrabold shrink-0"
            >
              Get Examlyn Pass Pro
            </Button>
          </div>
        )}
      </Card>

      {/* ─────────────────────────────────────────────────────────────
          2. MALE / FEMALE AVATAR CHOOSER PALETTE
      ───────────────────────────────────────────────────────────── */}
      {showAvatarPicker && (
        <Card className="p-5 border-brand-300 dark:border-brand-900 bg-brand-50/40 dark:bg-slate-850 space-y-4 animate-fade-in">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
              <Smile className="h-4 w-4 text-brand-600" />
              Choose Category Avatar
            </h3>

            {/* Gender Switcher */}
            <div className="flex items-center bg-slate-200 dark:bg-slate-750 p-1 rounded-xl text-xs font-bold">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setSelectedGender('male');
                }}
                className={`px-3 py-1 rounded-lg transition-all ${
                  selectedGender === 'male'
                    ? 'bg-blue-600 text-white shadow-xs font-black'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                👨 Male Aspirant
              </button>

              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setSelectedGender('female');
                }}
                className={`px-3 py-1 rounded-lg transition-all ${
                  selectedGender === 'female'
                    ? 'bg-pink-600 text-white shadow-xs font-black'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                👩 Female Aspirant
              </button>
            </div>
          </div>

          {/* Dynamic Male / Female Avatars Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            {filteredAvatars.map((av) => (
              <button
                key={av.id}
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setSelectedAvatarId(av.id);
                  setShowAvatarPicker(false);
                }}
                className={`p-3 rounded-2xl border flex items-center gap-3 transition-all ${
                  selectedAvatarId === av.id
                    ? 'bg-white dark:bg-slate-800 border-brand-500 shadow-md ring-2 ring-brand-500/30'
                    : 'bg-white/60 dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-brand-400'
                }`}
              >
                <div className={`h-11 w-11 rounded-full flex items-center justify-center bg-gradient-to-br ${av.bgGradient} text-xl shadow-xs select-none`}>
                  {av.icon}
                </div>
                <div className="text-left">
                  <p className="text-xs font-extrabold text-slate-900 dark:text-white leading-tight">
                    {av.name}
                  </p>
                  <span className="text-[10px] text-slate-500 capitalize">{av.gender}</span>
                </div>
              </button>
            ))}
          </div>
        </Card>
      )}

      {/* ─────────────────────────────────────────────────────────────
          3. CANDIDATE ACCURACY & METRICS (Synced with MongoDB Atlas)
      ───────────────────────────────────────────────────────────── */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Trophy className="h-4 w-4 text-amber-500" />
            Candidate Statistics & Accuracy
          </h2>
          <Badge variant="brand" size="sm">MongoDB Synced</Badge>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 font-mono">
          <Card className="p-4 border-slate-200/80 dark:border-slate-800 text-center">
            <p className="text-[11px] text-slate-500 font-sans">Total Mocks Attempted</p>
            <p className="text-2xl font-black text-slate-900 dark:text-white mt-1">
              {totalTests}
            </p>
          </Card>

          <Card className="p-4 border-slate-200/80 dark:border-slate-800 text-center">
            <p className="text-[11px] text-slate-500 font-sans">Average Accuracy</p>
            <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
              {avgAccuracy}%
            </p>
          </Card>

          <Card className="p-4 border-slate-200/80 dark:border-slate-800 text-center">
            <p className="text-[11px] text-slate-500 font-sans">Average Score</p>
            <p className="text-2xl font-black text-brand-600 dark:text-brand-400 mt-1">
              {avgScore}
            </p>
          </Card>

          <Card className="p-4 border-slate-200/80 dark:border-slate-800 text-center">
            <p className="text-[11px] text-slate-500 font-sans">Personal Best Score</p>
            <p className="text-2xl font-black text-amber-500 mt-1">
              {bestScore}
            </p>
          </Card>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          4. EDIT PROFILE & TARGET EXAM SETTINGS
      ───────────────────────────────────────────────────────────── */}
      <Card className="p-6 border-slate-200/80 dark:border-slate-800 space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              Aspirant Profile & Commission Preferences
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Customize your candidate identity and target competitive exam
            </p>
          </div>
          {isSaved && (
            <Badge variant="success" size="sm">
              <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Profile Updated
            </Badge>
          )}
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Candidate Full Name *"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <Input
              label="Registered Email Address *"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Select
              label="Home State / UT *"
              value={selectedState}
              onChange={(e) => setSelectedState(e.target.value)}
            >
              {indianStates.map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </Select>

            <Select
              label="Highest Qualification *"
              value={qualification}
              onChange={(e) => setQualification(e.target.value)}
            >
              {qualificationsList.map((q) => (
                <option key={q} value={q}>{q}</option>
              ))}
            </Select>

            <Select
              label="Social Category *"
              value={socialCategory}
              onChange={(e) => setSocialCategory(e.target.value)}
            >
              {SOCIAL_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </Select>

            <Select
              label="Primary Target Exam *"
              value={targetExam}
              onChange={(e) => {
                const newTarget = e.target.value;
                setTargetExam(newTarget);
                setQualification(inferDefaultQualification(newTarget));
              }}
            >
              <optgroup label="👮 State Police Examinations">
                <option value="Bihar Police Constable (CSBC)">Bihar Police Constable (CSBC)</option>
                <option value="Bihar Police SI Sub-Inspector (BPSSC)">Bihar Police SI (BPSSC)</option>
                <option value="UP Police Constable 2026">UP Police Constable 2026</option>
                <option value="UP Police Sub Inspector (UPSI)">UP Police Sub Inspector (UPSI)</option>
                <option value="MP Police Constable (ESB)">MP Police Constable (ESB)</option>
                <option value="Rajasthan Police Constable">Rajasthan Police Constable</option>
              </optgroup>
              <optgroup label="🏛️ Staff Selection (SSC)">
                <option value="SSC CGL (Tier-I & Tier-II)">SSC CGL (Tier-I & Tier-II)</option>
                <option value="SSC CHSL (10+2 Combined Level)">SSC CHSL (10+2 Level)</option>
                <option value="SSC GD Constable (CAPF, SSF)">SSC GD Constable</option>
                <option value="SSC MTS & Havaldar">SSC MTS & Havaldar</option>
              </optgroup>
              <optgroup label="🚆 Railways RRB">
                <option value="Railway RRB NTPC (CBT-1 & CBT-2)">Railway RRB NTPC (CBT-1 & 2)</option>
                <option value="Railway Group D (Level-1)">Railway Group D (Level-1)</option>
                <option value="RRB ALP & Technician">RRB ALP & Technician</option>
              </optgroup>
              <optgroup label="🏦 Banking & Insurance">
                <option value="SBI Clerk (Junior Associates)">SBI Clerk Prelims & Mains</option>
                <option value="SBI Probationary Officer (PO)">SBI PO Prelims & Mains</option>
                <option value="IBPS PO Prelims & Mains">IBPS PO Prelims & Mains</option>
                <option value="IBPS Clerk Prelims">IBPS Clerk Prelims</option>
              </optgroup>
              <optgroup label="📜 State PSC & Civil Services">
                <option value="BPSC Integrated CCE Prelims (71st/72nd)">BPSC Integrated CCE (Bihar PSC)</option>
                <option value="UPPSC Combined State Services (PCS)">UPPSC Combined State Services (UP PCS)</option>
                <option value="MPPSC State Service Prelims">MPPSC State Service Prelims</option>
              </optgroup>
              <optgroup label="🎓 College Degrees & Semester Exams">
                <option value="B.Tech Computer Science & Engineering">B.Tech Engineering (All Branches)</option>
                <option value="BCA (Bachelor of Computer Applications)">BCA Semester Examination</option>
                <option value="B.Sc (Physics, Chemistry, Math / Bio)">B.Sc Science Semester</option>
              </optgroup>
              <optgroup label="🏫 School Boards">
                <option value="CBSE & State Board Class 9th Foundations">CBSE & State Board Class 9th Foundations</option>
                <option value="CBSE Class 10th Board Exam">CBSE Class 10th Board</option>
                <option value="CBSE Class 12th Board Exam (Science/Commerce/Arts)">CBSE Class 12th Board</option>
                <option value="Bihar Board Class 10th (BSEB Matric)">Bihar Board 10th (BSEB Matric)</option>
                <option value="Bihar Board Class 12th (BSEB Inter)">Bihar Board 12th (BSEB Inter)</option>
                <option value="UP Board Class 10th (UPMSP High School)">UP Board 10th (UPMSP High School)</option>
                <option value="UP Board Class 12th (UPMSP Intermediate)">UP Board 12th (UPMSP)</option>
              </optgroup>
            </Select>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Theme Mode:</span>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  toggleDarkMode();
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                {isDarkMode ? <Moon className="h-4 w-4 text-brand-400" /> : <Sun className="h-4 w-4 text-amber-500" />}
                <span>{isDarkMode ? 'Dark Mode' : 'Light Mode'}</span>
              </button>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="md"
              className="font-extrabold"
            >
              Save Profile Changes
            </Button>
          </div>
        </form>
      </Card>

    </div>
  );
};
