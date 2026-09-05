import React, { useState, useEffect } from 'react';
import { useMutation } from '@tanstack/react-query';
import { 
  Lock, 
  Mail, 
  Phone, 
  User as UserIcon, 
  Sparkles, 
  ArrowRight, 
  CheckCircle2, 
  X,
  ShieldCheck,
  Zap,
  Award,
  MapPin,
  GraduationCap
} from 'lucide-react';
import { useStore } from '../../store/useStore';
import { Button, Input, Badge, Select } from '../ui';
import { api } from '../../lib/api';
import { triggerHaptic } from '../../lib/utils';

export const AuthModal: React.FC = () => {
  const { authModalOpen, closeAuthModal, loginStudent, user, setUser, setTargetGoal, targetGoal } = useStore();

  const inferQual = (examName: string) => {
    const lower = examName.toLowerCase();
    if (lower.includes('class 9') || lower.includes('9th')) return 'Class 9th (School Student)';
    if (lower.includes('class 10') || lower.includes('10th') || lower.includes('matric')) return 'Class 10th (Matric Appearing)';
    if (lower.includes('class 11') || lower.includes('11th')) return 'Class 11th (Senior Secondary)';
    if (lower.includes('class 12') || lower.includes('12th') || lower.includes('inter')) return 'Class 12th (Inter Appearing)';
    if (lower.includes('police')) return '12th Pass (Higher Secondary)';
    if (lower.includes('gd constable') || lower.includes('group d')) return '10th Pass (Matriculation)';
    return 'Graduate (Any Stream)';
  };

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [step, setStep] = useState<'auth' | 'profile'>('auth');
  const [identifier, setIdentifier] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Profile completion fields
  const [socialCategory, setSocialCategory] = useState<'UR' | 'OBC_NCL' | 'OBC_CL' | 'EWS' | 'SC' | 'ST'>('UR');
  const [selectedState, setSelectedState] = useState(targetGoal?.state || 'Bihar');
  const [targetExam, setTargetExam] = useState(targetGoal?.examId !== 'all' ? targetGoal?.examName : 'General Competitive Exam');
  const [qualification, setQualification] = useState(inferQual(targetGoal?.examId !== 'all' ? targetGoal?.examName : 'Graduate'));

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
      setTargetGoal(targetExam.toLowerCase().replace(/[^a-z0-9]/g, '_'), targetExam, selectedState);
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
      profileMutation.mutate({
        socialCategory,
        selectedState,
        qualification,
        targetExams: [targetExam]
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
      const isEmail = identifier.includes('@');
      registerMutation.mutate({
        name,
        email: isEmail ? identifier : undefined,
        phone: !isEmail ? identifier : undefined,
        password: password || 'Candidate@123'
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
        <div className="p-6 pb-4 bg-gradient-to-br from-indigo-900 via-brand-900 to-slate-950 text-white relative overflow-hidden">
          <div className="relative z-10 space-y-1.5 pr-8">
            <div className="flex items-center gap-2">
              <Badge variant="brand" size="sm">
                <span className="font-mono font-bold">
                  {step === 'profile' ? 'PROFILE SETUP' : 'ASPIRANT ACCESS'}
                </span>
              </Badge>
              <span className="text-[11px] text-indigo-200 font-semibold flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                Verified Prep Portal
              </span>
            </div>

            <h2 className="text-xl font-extrabold tracking-tight text-white">
              {step === 'profile' 
                ? 'Complete Aspirant Profile' 
                : (mode === 'login' ? 'Sign In to Examlyn' : 'Create Free Account')}
            </h2>
            <p className="text-xs text-indigo-200/90 leading-relaxed">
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
              onClick={() => {
                setMode('login');
                setErrorMsg('');
              }}
              className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${
                mode === 'login'
                  ? 'bg-white dark:bg-slate-800 text-brand-600 dark:text-brand-400 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Sign In
            </button>

            <button
              onClick={() => {
                setMode('register');
                setErrorMsg('');
              }}
              className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${
                mode === 'register'
                  ? 'bg-white dark:bg-slate-800 text-brand-600 dark:text-brand-400 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              New Registration
            </button>
          </div>
        )}

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-medium">
              {errorMsg}
            </div>
          )}

          {step === 'auth' ? (
            <>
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
                label={mode === 'login' ? 'Password (Optional for Instant Access)' : 'Password *'}
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />

              <Button
                type="submit"
                variant="primary"
                className="w-full h-11 font-bold shadow-md shadow-brand-500/20"
                isLoading={loginMutation.isPending || registerMutation.isPending}
                rightIcon={<ArrowRight className="h-4 w-4" />}
              >
                {mode === 'login' ? 'Sign In & Continue' : 'Register & Setup Profile'}
              </Button>
            </>
          ) : (
            /* ── STEP 2: PROFILE SETUP (GEN / OBC / SC / ST, State, Target Exam) ── */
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

              <div className="grid grid-cols-2 gap-3">
                <Select
                  label="Home State"
                  value={selectedState}
                  onChange={(e) => setSelectedState(e.target.value)}
                >
                  <option value="Bihar">Bihar</option>
                  <option value="Uttar Pradesh">Uttar Pradesh</option>
                  <option value="Rajasthan">Rajasthan</option>
                  <option value="Madhya Pradesh">Madhya Pradesh</option>
                  <option value="Delhi">Delhi NCR</option>
                  <option value="Haryana">Haryana</option>
                  <option value="West Bengal">West Bengal</option>
                  <option value="Jharkhand">Jharkhand</option>
                  <option value="Maharashtra">Maharashtra</option>
                  <option value="All India">All India</option>
                </Select>

                <Select
                  label="Target Exam Goal *"
                  value={targetExam}
                  onChange={(e) => {
                    const val = e.target.value;
                    setTargetExam(val);
                    setQualification(inferQual(val));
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
                    <option value="Bihar Board Class 12th (BSEB Inter)">Bihar Board 12th (BSEB)</option>
                    <option value="UP Board Class 12th (UPMSP Intermediate)">UP Board 12th (UPMSP)</option>
                  </optgroup>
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
      </div>
    </div>
  );
};
