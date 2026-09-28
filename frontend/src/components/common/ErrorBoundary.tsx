import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home, ShieldCheck } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
  };

  public static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('🛡️ [Examlyn Safe Boundary Caught Render Error]:', error, errorInfo);
    this.setState({ errorInfo });

    // Auto-heal chunk loading / deployment mismatch errors
    const errorMsg = error?.message || String(error || '');
    const isChunkError =
      errorMsg.includes('Failed to fetch dynamically imported module') ||
      errorMsg.includes('Expected a JavaScript-or-Wasm module script') ||
      errorMsg.includes('error loading dynamically imported module') ||
      errorMsg.includes('Loading chunk') ||
      errorMsg.includes('MIME type');

    if (isChunkError && typeof window !== 'undefined') {
      const lastHeal = sessionStorage.getItem('examlyn_boundary_healed');
      const now = Date.now();
      if (!lastHeal || now - parseInt(lastHeal, 10) > 15000) {
        sessionStorage.setItem('examlyn_boundary_healed', now.toString());
        console.info('⚡ [Safe Boundary] Auto-healing chunk mismatch by purging stale cache and reloading...');
        if ('caches' in window) {
          caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k)))).catch(() => {});
        }
        window.location.reload();
        return;
      }
    }

    try {
      let meta = document.querySelector('meta[name="robots"]');
      if (!meta) {
        meta = document.createElement('meta');
        meta.setAttribute('name', 'robots');
        document.head.appendChild(meta);
      }
      meta.setAttribute('content', 'noindex, nofollow, noarchive');
      document.title = 'Page Error | Examlyn';
    } catch (e) {}
  }

  private handleReload = async () => {
    // Purge all stale browser caches before reload to guarantee fresh download
    if (typeof window !== 'undefined' && 'caches' in window) {
      try {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      } catch (e) {}
    }
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      try {
        const regs = await navigator.serviceWorker.getRegistrations();
        for (const reg of regs) {
          await reg.update().catch(() => {});
        }
      } catch (e) {}
    }
    window.location.reload();
  };

  private handleGoHome = () => {
    window.location.href = '/user/home';
  };

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      const errorMsg = this.state.error?.message || String(this.state.error || '');
      const isChunkError =
        errorMsg.includes('Failed to fetch dynamically imported module') ||
        errorMsg.includes('Expected a JavaScript-or-Wasm module script') ||
        errorMsg.includes('error loading dynamically imported module') ||
        errorMsg.includes('Loading chunk') ||
        errorMsg.includes('MIME type');

      return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4 font-sans select-none">
          <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl p-6 sm:p-8 text-center space-y-6 animate-fade-in">
            {/* Animated Shield / Update Icon */}
            <div className={`relative mx-auto w-16 h-16 rounded-2xl flex items-center justify-center border ${
              isChunkError
                ? 'bg-indigo-500/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 border-indigo-500/30'
                : 'bg-brand-500/10 dark:bg-brand-500/20 text-brand-600 dark:text-brand-400 border-brand-500/30'
            }`}>
              {isChunkError ? (
                <RefreshCw className="w-8 h-8 animate-spin" style={{ animationDuration: '4s' }} />
              ) : (
                <ShieldCheck className="w-8 h-8 animate-pulse" />
              )}
              <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-amber-500 text-white flex items-center justify-center text-[10px]">
                <AlertTriangle className="w-3 h-3" />
              </div>
            </div>

            {/* Error Copy */}
            <div className="space-y-2">
              <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
                {isChunkError ? 'New Update Ready / नया अपडेट उपलब्ध है' : 'Exam Session Protected'}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                {isChunkError
                  ? 'Examlyn has been updated with a newer, faster version. Click below to load the latest exam engine and continue.'
                  : 'An unexpected interface issue was intercepted. Your exam attempts, score records, and profile data are completely safe in our database.'}
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                onClick={this.handleReload}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold transition-all shadow-md shadow-brand-600/30 flex items-center justify-center gap-2 cursor-pointer active:scale-98"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{isChunkError ? 'Update & Start Exam' : 'Reload Page'}</span>
              </button>

              <button
                onClick={this.handleGoHome}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold transition-all border border-slate-200 dark:border-slate-700 flex items-center justify-center gap-2 cursor-pointer active:scale-98"
              >
                <Home className="w-3.5 h-3.5" />
                <span>Go to Dashboard</span>
              </button>
            </div>

            {/* Dev Stack Trace in Development */}
            {import.meta.env.DEV && this.state.error && (
              <details className="text-left pt-4 border-t border-slate-200 dark:border-slate-800 text-[11px] text-rose-500 font-mono overflow-auto max-h-40">
                <summary className="cursor-pointer font-bold text-slate-400 mb-1">Developer Details</summary>
                <p className="font-bold">{this.state.error.toString()}</p>
                <pre className="whitespace-pre-wrap text-[10px] text-slate-500 mt-1">
                  {this.state.errorInfo?.componentStack}
                </pre>
              </details>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
