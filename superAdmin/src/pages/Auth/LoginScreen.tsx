import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Lock, Mail, ArrowRight, Eye, EyeOff, KeyRound, ArrowLeft, RefreshCw } from 'lucide-react';
import { useAuth, type TwoFactorChallenge } from '../../context/AuthContext';
import { authApi } from '../../lib/api';
import { Button, Input, Card } from '../../components/ui';

export const LoginScreen: React.FC = () => {
  const { login, verify2FA } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [challenge, setChallenge] = useState<TwoFactorChallenge | null>(null);
  const [otpCode, setOtpCode] = useState('');
  const [useRecovery, setUseRecovery] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [resending, setResending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (!email.trim() || !password.trim()) {
      setError('Please enter both administrative email and password.');
      return;
    }

    setIsLoading(true);
    try {
      const result = await login(email.trim(), password);
      if (result && result.requires2FA) {
        setChallenge(result);
        setOtpCode('');
        setUseRecovery(false);
        if (result.method === 'email') {
          setInfo(`A 6-digit security code was emailed to ${result.maskedEmail}.`);
        }
      } else {
        navigate('/dashboard');
      }
    } catch (err: any) {
      setError(err?.response?.data?.error || err?.message || 'Authentication failed.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerify2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!challenge) return;
    setError(null);
    setInfo(null);
    setIsLoading(true);
    try {
      await verify2FA(challenge.challengeToken, otpCode.trim(), useRecovery);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err?.response?.data?.error || err?.message || 'Invalid verification code.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendEmailOtp = async () => {
    if (!challenge) return;
    setResending(true);
    setError(null);
    try {
      const res = await authApi.resend2FAEmail(challenge.challengeToken);
      setInfo(res?.message || 'A fresh 2FA code has been emailed.');
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Could not resend OTP.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0F14] flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-slate-900 border border-slate-700 text-brand-400 shadow-lg mb-2">
            <ShieldCheck className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Private Admin Console
          </h1>
          <p className="text-xs text-slate-400">
            Authorized Examlyn staff &amp; Super Admin access only
          </p>
        </div>

        <Card className="p-6 md:p-8 space-y-5 bg-slate-900 border-slate-800 shadow-2xl">
          {error && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs text-rose-300">
              {error}
            </div>
          )}
          {info && (
            <div className="p-3 bg-brand-500/10 border border-brand-500/30 rounded-xl text-xs text-brand-200">
              {info}
            </div>
          )}

          {!challenge ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label="Admin Email Address"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@examlyn.in"
                leftIcon={<Mail className="w-4 h-4" />}
                autoComplete="username"
                required
              />

              <Input
                label="Password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                leftIcon={<Lock className="w-4 h-4" />}
                rightIcon={
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setShowPassword(!showPassword)}
                    className="p-1 text-slate-400 hover:text-slate-200 cursor-pointer"
                    title={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                }
                autoComplete="current-password"
                required
              />

              <Button
                type="submit"
                className="w-full mt-2"
                isLoading={isLoading}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                Continue
              </Button>
            </form>
          ) : (
            <form onSubmit={handleVerify2FA} className="space-y-4">
              <div className="space-y-1">
                <h2 className="text-sm font-bold text-white flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-brand-400" />
                  Two-Factor Verification
                </h2>
                <p className="text-xs text-slate-400">
                  {useRecovery
                    ? 'Enter one of your 8-character backup recovery codes (e.g. ABCD-1234).'
                    : challenge.method === 'totp'
                      ? 'Open your Authenticator App and enter the current 6-digit code.'
                      : `Enter the 6-digit OTP emailed to ${challenge.maskedEmail}.`}
                </p>
              </div>

              <Input
                label={useRecovery ? 'Backup Recovery Code' : '6-Digit Security Code'}
                type="text"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                placeholder={useRecovery ? 'ABCD-1234' : '123456'}
                className="font-mono tracking-widest text-center text-base"
                autoComplete="one-time-code"
                required
              />

              <Button
                type="submit"
                className="w-full"
                isLoading={isLoading}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                Verify &amp; Enter Dashboard
              </Button>

              <div className="flex items-center justify-between pt-2 text-xs">
                <button
                  type="button"
                  onClick={() => { setChallenge(null); setError(null); setInfo(null); }}
                  className="text-slate-400 hover:text-white inline-flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back
                </button>
                <div className="flex items-center gap-3">
                  {challenge.method === 'email' && !useRecovery && (
                    <button
                      type="button"
                      disabled={resending}
                      onClick={handleResendEmailOtp}
                      className="text-brand-400 hover:underline inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3 h-3 ${resending ? 'animate-spin' : ''}`} /> Resend OTP
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => { setUseRecovery(!useRecovery); setOtpCode(''); setError(null); }}
                    className="text-slate-400 hover:text-white underline cursor-pointer"
                  >
                    {useRecovery ? 'Use 6-digit code' : 'Use backup code'}
                  </button>
                </div>
              </div>
            </form>
          )}
        </Card>

        <div className="text-center text-[10px] text-slate-500">
          noindex private console · Server-side JWT, RBAC &amp; optional 2FA enabled
        </div>
      </div>
    </div>
  );
};
