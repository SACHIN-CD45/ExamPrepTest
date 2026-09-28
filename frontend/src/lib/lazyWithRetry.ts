import React from 'react';

/**
 * Enterprise Lazy Loader with Automatic Deployment Desync Self-Healing
 * 
 * When a new version of the app is deployed to production:
 * 1. Existing clients have older chunk hashes in memory.
 * 2. Navigating to an un-cached route triggers a dynamic import for a chunk that no longer exists on the server.
 * 3. lazyWithRetry detects chunk fetch failures, purges stale browser/service-worker caches,
 *    and seamlessly reloads the window to load the latest production manifest.
 * 4. A session counter prevents infinite reload loops in case of genuine code or network errors.
 */
export function lazyWithRetry<T extends React.ComponentType<any>>(
  factory: () => Promise<{ default: T } | any>,
  chunkName = 'module'
): React.LazyExoticComponent<T> {
  return React.lazy(async () => {
    const retryKey = `examlyn_chunk_retry_${chunkName}`;
    const reloadKey = 'examlyn_last_chunk_reload';
    
    try {
      const component = await factory();
      // On successful load, clean up the retry key
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem(retryKey);
      }
      return component;
    } catch (error: any) {
      console.warn(`⚡ [Examlyn LazyWithRetry] Chunk load failed for "${chunkName}":`, error);

      const errorMessage = error?.message || String(error || '');
      const isChunkOrDeployError =
        errorMessage.includes('Failed to fetch dynamically imported module') ||
        errorMessage.includes('Expected a JavaScript-or-Wasm module script') ||
        errorMessage.includes('error loading dynamically imported module') ||
        errorMessage.includes('Loading chunk') ||
        errorMessage.includes('MIME type') ||
        error?.name === 'ChunkLoadError';

      if (typeof window !== 'undefined' && isChunkOrDeployError) {
        const hasRetried = sessionStorage.getItem(retryKey);
        const lastReloadTime = sessionStorage.getItem(reloadKey);
        const now = Date.now();
        const reloadedRecently = lastReloadTime && (now - parseInt(lastReloadTime, 10)) < 15000;

        if (!hasRetried && !reloadedRecently) {
          sessionStorage.setItem(retryKey, 'true');
          sessionStorage.setItem(reloadKey, now.toString());

          // Clean up service worker and browser caches before reloading
          if ('caches' in window) {
            try {
              const keys = await caches.keys();
              await Promise.all(keys.map((k) => caches.delete(k)));
            } catch (e) {}
          }

          if ('serviceWorker' in navigator) {
            try {
              const regs = await navigator.serviceWorker.getRegistrations();
              for (const reg of regs) {
                await reg.update().catch(() => {});
              }
            } catch (e) {}
          }

          console.info(`🔄 [Examlyn LazyWithRetry] Reloading page to sync latest deployment bundle for "${chunkName}"...`);
          // Hard reload to fetch new HTML & JS manifests
          window.location.reload();

          // Return a pending promise so React Suspense keeps showing PageLoader until reload completes
          return new Promise<{ default: T }>(() => {});
        }
      }

      // If already retried or genuine error, throw so ErrorBoundary handles it
      throw error;
    }
  });
}
