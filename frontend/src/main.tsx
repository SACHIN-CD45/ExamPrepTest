import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { injectSpeedInsights } from '@vercel/speed-insights'
import { inject as injectAnalytics } from '@vercel/analytics'
import './index.css'
import 'katex/dist/katex.min.css'
import App from './App'

// Vercel Production Analytics & Speed Insights (Web only — skip inside native Capacitor APK)
const isNativeCapacitor =
  typeof window !== 'undefined' && Boolean((window as any).Capacitor?.isNativePlatform?.());
if (!isNativeCapacitor) {
  injectSpeedInsights();
  injectAnalytics();
}

// ── VITE DEPLOYMENT AUTO-SYNC & CHUNK SELF-HEALER ──
// Intercepts Vite preload failures when new code chunks are deployed to Vercel/CDN
if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    console.warn('⚡ [Vite Preload Error]: New deployment detected. Synchronizing bundle...');
    const lastReload = sessionStorage.getItem('examlyn_chunk_reload');
    const now = Date.now();
    if (!lastReload || now - parseInt(lastReload, 10) > 10000) {
      sessionStorage.setItem('examlyn_chunk_reload', now.toString());
      if ('caches' in window) {
        caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k)))).catch(() => {});
      }
      window.location.reload();
    }
  });

  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason;
    const msg = reason?.message || String(reason || '');
    const isChunkError =
      msg.includes('Failed to fetch dynamically imported module') ||
      msg.includes('Expected a JavaScript-or-Wasm module script') ||
      msg.includes('error loading dynamically imported module') ||
      msg.includes('Loading chunk') ||
      msg.includes('MIME type');

    if (isChunkError) {
      event.preventDefault();
      console.warn('⚡ [Chunk Module Error]: Intercepted stale bundle rejection. Auto-reloading latest version...');
      const lastReload = sessionStorage.getItem('examlyn_chunk_reload');
      const now = Date.now();
      if (!lastReload || now - parseInt(lastReload, 10) > 10000) {
        sessionStorage.setItem('examlyn_chunk_reload', now.toString());
        if ('caches' in window) {
          caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k)))).catch(() => {});
        }
        window.location.reload();
      }
    }
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
