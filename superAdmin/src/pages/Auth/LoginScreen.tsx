import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Lock, Mail, ArrowRight, Sparkles, KeyRound } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button, Input, Card } from '../../components/ui';

export const LoginScreen: React.FC = () => {
  const { login, setupSuperAdmin } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('support@examlyn.in');
  const [password, setPassword] = useState('Swt@ss#35$1987');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err?.response?.data?.error || err?.message || 'Authentication failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleBootstrap = async () => {
    setError(null);
    setIsLoading(true);
    try {
      await setupSuperAdmin('Examlyn Master SuperAdmin', 'adminjob@examlyn.com', 'Swt@ss#35$1987');
      navigate('/dashboard');
    } catch (err: any) {
      setError(err?.response?.data?.error || err?.message || 'Bootstrap failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center p-4 relative overflow-hidden">
      {/* Background glow accents */}
      <div className="absolute -top-40 -left-40 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-purple-600/20 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md space-y-6 relative z-10">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-indigo-600 to-indigo-400 text-white shadow-xl shadow-indigo-600/30 mb-2">
            <ShieldCheck className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">
            Examlyn Super Admin Suite
          </h1>
          <p className="text-xs text-slate-400">
            Government Exam Preparation & CBT Platform • Master Control
          </p>
        </div>

        {/* Login Form Card */}
        <Card className="p-6 md:p-8 space-y-5 bg-slate-900/90 border-slate-800 shadow-2xl">
          {error && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-xs text-rose-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Admin Email Address"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="support@examlyn.in"
              leftIcon={<Mail className="w-4 h-4" />}
              required
            />

            <Input
              label="Secret Key / Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              leftIcon={<Lock className="w-4 h-4" />}
              required
            />

            <Button
              type="submit"
              className="w-full mt-2"
              isLoading={isLoading}
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              Sign In to Super Admin
            </Button>
          </form>

          <div className="pt-4 border-t border-slate-800 space-y-3 text-center">
            <div className="text-[11px] text-slate-400">
              First time setup or initializing database?
            </div>
            <button
              type="button"
              onClick={handleBootstrap}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-400 hover:text-indigo-300 hover:underline"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Initialize / Reset Super Admin Credentials</span>
            </button>
          </div>
        </Card>

        {/* Security watermark */}
        <div className="text-center text-[10px] text-slate-600">
          Protected by Server-Side JWT & RBAC Authorization • MongoDB Connected
        </div>
      </div>
    </div>
  );
};
