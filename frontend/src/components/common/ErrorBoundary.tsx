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
    try {
      localStorage.removeItem('examlyn_release_ver');
      sessionStorage.clear();
      if (typeof window !== 'undefined' && 'caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        for (const reg of regs) {
          await reg.unregister();
        }
      }
    } catch (e) {}
    window.location.href = window.location.href.split('#')[0];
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
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4 font-sans">
          <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-6 sm:p-8 text-center space-y-5 animate-fade-in">
            <div className={`mx-auto w-12 h-12 rounded-xl flex items-center justify-center border ${
              isChunkError
                ? 'bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-400 border-brand-200 dark:border-brand-800'
                : 'bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800'
            }`}>
              {isChunkError ? (
                <RefreshCw className="w-6 h-6" />
              ) : (
                <ShieldCheck className="w-6 h-6" />
              )}
            </div>

            <div className="space-y-2">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
                {isChunkError ? 'Update Available' : 'Something went wrong'}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {isChunkError
                  ? 'A newer version of Examlyn is ready. Reload this page to continue.'
                  : 'An unexpected display error occurred. Your saved attempts and profile remain safe.'}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
              <button
                onClick={this.handleReload}
                className="w-full sm:w-auto px-5 py-2.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>{isChunkError ? 'Reload App' : 'Reload Page'}</span>
              </button>

              <button
                onClick={this.handleGoHome}
                className="w-full sm:w-auto px-5 py-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold transition-colors border border-slate-200 dark:border-slate-700 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Home className="w-4 h-4" />
                <span>Dashboard</span>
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
