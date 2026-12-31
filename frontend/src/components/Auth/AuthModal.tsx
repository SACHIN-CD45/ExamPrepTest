import React, { useState, useEffect, useMemo } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { 
  ArrowRight, 
  CheckCircle2, 
  X,
  Target,
  ChevronRight,
  ShieldCheck
} from 'lucide-react';
import { useStore } from '../../store/useStore';
import { Button, Input, Select, Badge } from '../ui';
import { api, studentApi } from '../../lib/api';
import { triggerHaptic } from '../../lib/utils';

export const AuthModal: React.FC = () => {
  const { authModalOpen, closeAuthModal, loginStudent, setUser, setTargetGoal, targetGoal, openGoalModal } = useStore();

  const [mode, setMode] = useState<'login' | 'register' | 'otp'>('login');
  const [step, setStep] = useState<'auth' | 'profile'>('auth');
  const [identifier, setIdentifier] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpBusy, setOtpBusy] = useState(false);
  const [otpInfo, setOtpInfo] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSendOtp = async () => {
    setErrorMsg('');
    setOtpInfo('');
    const cleanEmail = identifier.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    setOtpBusy(true);
    try {
      const res = await studentApi.sendEmailOtp(cleanEmail);
      setOtpSent(true);
      setOtpInfo(res?.message || `OTP sent to ${cleanEmail}`);
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.error || 'Could not send OTP right now.');
    } finally {
      setOtpBusy(false);
    }
  };

  const handleVerifyOtp = async () => {
    setErrorMsg('');
    setOtpBusy(true);
    try {
      const res = await studentApi.verifyEmailOtp({
        email: identifier.trim().toLowerCase(),
        otp: otpCode.trim(),
        name: name.trim() || undefined,
      });
      if (res?.token && res?.user) {
        loginStudent(res.user, res.token);
        setOtpCode('');
        setOtpSent(false);
        setOtpInfo('');
        closeAuthModal();
      } else {
        setErrorMsg(res?.error || 'Verification failed.');
      }
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.error || 'Incorrect or expired OTP.');
    } finally {
      setOtpBusy(false);
    }
  };

  // Profile completion fields — populated from live SuperAdmin active categories/exams/states
  const [socialCategory, setSocialCategory] = useState<'UR' | 'OBC_NCL' | 'OBC_CL' | 'EWS' | 'SC' | 'ST'>('UR');
  const [selectedState, setSelectedState] = useState(targetGoal?.state || 'All India');
  const [selectedGoalValue, setSelectedGoalValue] = useState(
    targetGoal?.examId && targetGoal.examId !== 'all' ? targetGoal.examName : ''
  );

  const { data: liveCategories = [] } = useQuery({
    queryKey: ['auth-live-active-categories'],
    queryFn: () => studentApi.getCategories(),
    enabled: authModalOpen,
    staleTime: 1000 * 60,
  });

  const { data: liveExams = [] } = useQuery({
    queryKey: ['auth-live-active-exams'],
    queryFn: () => studentApi.getExams(),
    enabled: authModalOpen,
    staleTime: 1000 * 60,
  });

  const { data: liveStates = [] } = useQuery({
    queryKey: ['auth-live-states'],
    queryFn: () => studentApi.getStates(),
    enabled: authModalOpen,
    staleTime: 1000 * 60 * 5,
  });

  const goalOptions = useMemo(() => {
    const out: Array<{ label: string; value: string; id: string; categoryId?: string; group: string }> = [];
    liveCategories.forEach((cat: any) => {
      out.push({
        label: cat.name,
        value: cat.name,
        id: cat.slug || String(cat._id),
        categoryId: String(cat._id),
        group: 'Active Categories & Boards',
      });
    });
    liveExams.forEach((ex: any) => {
      if (!out.some((o) => o.label.toLowerCase() === String(ex.name || '').toLowerCase())) {
        out.push({
          label: ex.name,
          value: ex.name,
          id: ex.slug || String(ex._id),
          categoryId: ex.categoryIds?.[0]?._id ? String(ex.categoryIds[0]._id) : undefined,
          group: 'Active Exams',
        });
      }
    });
    return out;
  }, [liveCategories, liveExams]);

  useEffect(() => {
    if (targetGoal?.examId && targetGoal.examId !== 'all') {
      setSelectedGoalValue(targetGoal.examName);
    }
  }, [targetGoal?.examId, targetGoal?.examName]);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && authModalOpen) {
        closeAuthModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [authModalOpen, closeAuthModal]);

  const loginMutation = useMutation({
    mutationFn: async (payload: { identifier: string; password?: string }) => {
      const res = await api.post('/auth/student/login', payload);
      return res.data;
    },
    onSuccess: (data) => {
      triggerHaptic('success');
      loginStudent(data.user, data.token);
      // Check if profile is complete
      if (!data.user.socialCategory || data.user.socialCategory === 'UR') {
        setSocialCategory(data.user.socialCategory || 'UR');
        setSelectedState(data.user.selectedState || 'Bihar');
        setStep('profile');
      } else {
        handleClose();
      }
    },
    onError: (err: any) => {
      setErrorMsg(err?.response?.data?.error || 'Authentication failed. Please try again.');
    }
  });

  const registerMutation = useMutation({
    mutationFn: async (payload: { name: string; email?: string; phone?: string; password?: string }) => {
      const res = await api.post('/auth/student/register', payload);
      return res.data;
    },
    onSuccess: (data) => {
      triggerHaptic('success');
      loginStudent(data.user, data.token);
      setStep('profile');
    },
    onError: (err: any) => {
      setErrorMsg(err?.response?.data?.error || 'Registration failed. Please check your details.');
    }
  });

  const profileMutation = useMutation({
    mutationFn: async (payload: any) => {
      const res = await api.patch('/auth/student/profile', payload);
      return res.data;
    },
    onSuccess: (data) => {
      triggerHaptic('success');
      if (data.user) {
        setUser(data.user);
      }
      const chosenName = selectedGoalValue || targetGoal.examName;
      const chosenOpt = goalOptions.find((o) => o.value === chosenName);
      if (chosenName && chosenName !== 'All Exams & Courses') {
        setTargetGoal(chosenOpt?.id || targetGoal.examId || 'all', chosenName, selectedState, {
          categoryId: chosenOpt?.categoryId || targetGoal.categoryId,
          categoryName: chosenOpt?.label || targetGoal.categoryName,
        });
      }
      handleClose();
    },
    onError: (err: any) => {
      setErrorMsg(err?.response?.data?.error || 'Failed to update profile.');
    }
  });

  const resetForm = () => {
    setIdentifier('');
    setName('');
    setPassword('');
    setErrorMsg('');
    setStep('auth');
  };

  const handleClose = () => {
    triggerHaptic('light');
    resetForm();
    closeAuthModal();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (step === 'profile') {
      const chosenGoal = selectedGoalValue || (targetGoal.examId !== 'all' ? targetGoal.examName : '');
      profileMutation.mutate({
        socialCategory,
        selectedState,
        targetExams: chosenGoal ? [chosenGoal] : [],
      });
      return;
    }

    if (mode === 'login') {
      if (!identifier.trim()) {
        setErrorMsg('Please enter your Mobile number or Email.');
        return;
      }
      loginMutation.mutate({ identifier, password });
    } else {
      if (!name.trim() || !identifier.trim()) {
        setErrorMsg('Please provide your Name and Mobile/Email.');
        return;
      }
      if (!password || password.length < 6) {
        setErrorMsg('Please choose a password of at least 6 characters.');
        return;
      }
      const isEmail = identifier.includes('@');
      registerMutation.mutate({
        name,
        email: isEmail ? identifier : undefined,
        phone: !isEmail ? identifier : undefined,
        password
      });
    }
  };

  if (!authModalOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          handleClose();
        }
      }}
    >
      <div 
        className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden transform transition-all"
        role="dialog"
        aria-modal="true"
      >
        {/* Close Button */}
        <button
          onClick={handleClose}
          className="absolute top-4 right-4 z-30 p-2 rounded-full bg-white/20 hover:bg-white/30 text-white border border-white/20 backdrop-blur-md transition-all active:scale-95 shadow-md flex items-center justify-center"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Modal Header */}
        <div className="p-6 pb-4 bg-gradient-to-br from-brand-900 via-brand-900 to-slate-950 text-white relative overflow-hidden">
          <div className="relative z-10 space-y-1.5 pr-8">
            <div className="flex items-center gap-2">
              <Badge variant="brand" size="sm">
                <span className="font-mono font-bold">
                  {step === 'profile' ? 'PROFILE SETUP' : 'ASPIRANT ACCESS'}
                </span>
              </Badge>
              <span className="text-[11px] text-brand-200 font-semibold flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                Verified Prep Portal
              </span>
            </div>

            <h2 className="text-xl font-extrabold tracking-tight text-white">
              {step === 'profile' 
                ? 'Complete Aspirant Profile' 
                : (mode === 'login' ? 'Sign In to Examlyn' : 'Create Free Account')}
            </h2>
            <p className="text-xs text-brand-200/90 leading-relaxed">
              {step === 'profile' 
                ? 'Select category & state for accurate All-India Rank and cut-off predictions.'
                : 'Unlock All-India Live Mocks, national ranks, and AI performance coaching.'}
            </p>
          </div>
        </div>

        {/* Tab Switcher (Only on Auth Step) */}
        {step === 'auth' && (
          <div className="flex border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850/60 p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg('');
              }}
              className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                mode === 'login'
                  ? 'bg-white dark:bg-slate-800 text-brand-700 dark:text-brand-400 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Sign In
            </button>

            <button
              type="button"
              onClick={() => {
                setMode('otp');
                setErrorMsg('');
                setOtpInfo('');
              }}
              className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                mode === 'otp'
                  ? 'bg-white dark:bg-slate-800 text-brand-700 dark:text-brand-400 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Email OTP
            </button>

            <button
              type="button"
              onClick={() => {
                setMode('register');
                setErrorMsg('');
              }}
              className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                mode === 'register'
                  ? 'bg-white dark:bg-slate-800 text-brand-700 dark:text-brand-400 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Register
            </button>
          </div>
        )}

        {/* Form Body */}
        {step === 'auth' && mode === 'otp' ? (
          <div className="p-6 space-y-4">
            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-medium">
                {errorMsg}
              </div>
            )}
            {otpInfo && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-medium">
                {otpInfo}
              </div>
            )}
            <Input
              label="Email Address *"
              type="email"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="student@example.com"
              disabled={otpSent}
            />
            {otpSent && (
              <>
                <Input
                  label="6-Digit Email OTP *"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Enter 6-digit code"
                />
                <Input
                  label="Full Name (only if new account)"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                />
              </>
            )}
            {!otpSent ? (
              <Button type="button" className="w-full" isLoading={otpBusy} onClick={handleSendOtp} rightIcon={<ArrowRight className="h-4 w-4" />}>
                Send Verification OTP
              </Button>
            ) : (
              <div className="space-y-2">
                <Button type="button" className="w-full" isLoading={otpBusy} disabled={otpCode.length !== 6} onClick={handleVerifyOtp}>
                  Verify OTP &amp; Sign In
                </Button>
                <button
                  type="button"
                  onClick={() => { setOtpSent(false); setOtpCode(''); setOtpInfo(''); }}
                  className="w-full text-center text-xs font-semibold text-brand-700 dark:text-brand-400 hover:underline cursor-pointer"
                >
                  Change email or resend OTP
                </button>
              </div>
            )}
          </div>
        ) : (
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-medium">
              {errorMsg}
            </div>
          )}

          {step === 'auth' ? (
            <>
              {/* Selected Goal Chip (PW / KGS style pre-selection before signup) */}
              {mode === 'register' && (
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    openGoalModal();
                  }}
                  className="w-full p-3 rounded-xl border border-brand-200 dark:border-brand-800 bg-brand-50/70 dark:bg-brand-950/40 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-brand-50 dark:hover:bg-brand-950/60 transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-brand-700 text-white flex items-center justify-center shrink-0">
                      <Target className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-brand-700 dark:text-brand-400 block">
                        Selected Category / Goal
                      </span>
                      <span className="text-[13px] font-semibold text-slate-900 dark:text-white truncate block">
                        {targetGoal.examId !== 'all' ? targetGoal.examName : 'Tap to choose your class or exam'}
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-brand-700 dark:text-brand-400 shrink-0" />
                </button>
              )}

              {mode === 'register' && (
                <Input
                  label="Full Name *"
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              )}

              <Input
                label="Mobile Number or Email *"
                placeholder="Enter mobile number or email"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                required
              />

              <Input
                label="Password *"
                type="password"
                placeholder={mode === 'register' ? 'At least 6 characters' : 'Enter your password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />

              <Button
                type="submit"
                variant="primary"
                className="w-full h-11 font-bold shadow-md shadow-brand-500/20"
                isLoading={loginMutation.isPending || registerMutation.isPending}
                rightIcon={<ArrowRight className="h-4 w-4" />}
              >
                {mode === 'login' ? 'Sign In & Continue' : 'Create Account'}
              </Button>
            </>
          ) : (
            /* ── STEP 2: PROFILE SETUP (Live SuperAdmin Categories, State, Reservation) ── */
            <div className="space-y-3.5">
              <Select
                label="Social Category (For Cut-off & Reservation)"
                value={socialCategory}
                onChange={(e) => setSocialCategory(e.target.value as any)}
              >
                <option value="UR">UR / General (Unreserved)</option>
                <option value="OBC_NCL">OBC (Non-Creamy Layer)</option>
                <option value="OBC_CL">OBC (Creamy Layer)</option>
                <option value="EWS">EWS (Economically Weaker Section)</option>
                <option value="SC">SC (Scheduled Caste)</option>
                <option value="ST">ST (Scheduled Tribe)</option>
              </Select>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Select
                  label="Home State"
                  value={selectedState}
                  onChange={(e) => setSelectedState(e.target.value)}
                >
                  <option value="All India">All India</option>
                  {liveStates.map((st: any) => (
                    <option key={st._id || st.name} value={st.name}>
                      {st.name}
                    </option>
                  ))}
                </Select>

                <Select
                  label="Target Category / Exam"
                  value={selectedGoalValue}
                  onChange={(e) => setSelectedGoalValue(e.target.value)}
                >
                  <option value="">All Active Categories</option>
                  {goalOptions.filter((o) => o.group === 'Active Categories & Boards').length > 0 && (
                    <optgroup label="Categories & Boards">
                      {goalOptions
                        .filter((o) => o.group === 'Active Categories & Boards')
                        .map((opt) => (
                          <option key={`cat-${opt.id}`} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                    </optgroup>
                  )}
                  {goalOptions.filter((o) => o.group === 'Active Exams').length > 0 && (
                    <optgroup label="Exams">
                      {goalOptions
                        .filter((o) => o.group === 'Active Exams')
                        .map((opt) => (
                          <option key={`ex-${opt.id}`} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                    </optgroup>
                  )}
                </Select>
              </div>

              <Button
                type="submit"
                variant="primary"
                className="w-full h-11 font-bold shadow-md shadow-brand-500/20 mt-2"
                isLoading={profileMutation.isPending}
                rightIcon={<CheckCircle2 className="h-4 w-4" />}
              >
                Save Profile & Start Learning
              </Button>
            </div>
          )}

          {/* Bottom Cancel / Skip Button */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={handleClose}
              className="w-full py-2 text-center text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
            >
              ✕ Skip & Explore App as Guest
            </button>
          </div>
        </form>
        )}
      </div>
    </div>
  );
};
