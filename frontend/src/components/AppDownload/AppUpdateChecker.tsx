import React, { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, X } from 'lucide-react';
import { studentApi, clearApiReadCache } from '../../lib/api';

// Keep synchronized with SuperAdmin Integrations -> apkVersionCode when building a new native APK
const INSTALLED_APK_VERSION_CODE = 2;
const WEB_VER_KEY = 'examlyn_synced_web_ver';

const isSafeDownloadUrl = (url = '') => {
  const trimmed = String(url).trim();
  return trimmed.startsWith('https://') || trimmed.startsWith('/');
};

export const AppUpdateChecker: React.FC = () => {
  const queryClient = useQueryClient();
  const isNative = Capacitor.isNativePlatform();
  const [dismissed, setDismissed] = useState(false);

  const { data: info } = useQuery({
    queryKey: ['public-integrations'],
    queryFn: () => studentApi.getPublicIntegrations(),
    staleTime: 1000 * 60 * 5,
    refetchOnWindowFocus: true,
  });

  // 1. Live Soft Auto-Update (No APK Reinstall Needed!)
  // Whenever SuperAdmin bumps webReleaseVersion, clear stale WebView caches & refetch live content automatically
  useEffect(() => {
    const remoteWebVer = info?.webReleaseVersion;
    if (!remoteWebVer) return;
    try {
      const saved = localStorage.getItem(WEB_VER_KEY);
      if (saved && saved !== remoteWebVer) {
        localStorage.setItem(WEB_VER_KEY, remoteWebVer);
        clearApiReadCache();
        if ('caches' in window) {
          caches.keys().then((keys) => keys.forEach((k) => caches.delete(k))).catch(() => {});
        }
        queryClient.invalidateQueries();
      } else if (!saved) {
        localStorage.setItem(WEB_VER_KEY, remoteWebVer);
      }
    } catch {
      // ignore storage errors
    }
  }, [info?.webReleaseVersion, queryClient]);

  // 2. Native APK Version Check (Prompts 1-tap APK update only if native binary versionCode increased)
  const remoteCode = Number(info?.apkVersionCode || 0);
  const needsNativeUpdate = isNative && remoteCode > INSTALLED_APK_VERSION_CODE;
  const rawUrl = info?.apkDownloadUrl || '/Examlyn.apk';
  const downloadUrl = rawUrl.startsWith('/')
    ? `https://examlyn.in${rawUrl}`
    : (isSafeDownloadUrl(rawUrl) ? rawUrl : 'https://examlyn.in/Examlyn.apk');

  if (!needsNativeUpdate || (dismissed && !info?.forceUpdate)) return null;

  return (
    <div
      role="dialog"
      aria-label="App update available"
      className="fixed bottom-20 inset-x-3 sm:inset-x-auto sm:right-4 sm:bottom-4 sm:w-96 z-50 rounded-2xl bg-slate-900 text-white border border-slate-700 shadow-2xl p-4 flex items-start gap-3"
    >
      <img
        src="/examlyn-icon-192.png"
        alt="Examlyn"
        className="w-10 h-10 rounded-xl shrink-0 border border-white/10"
      />
      <div className="flex-1 min-w-0 space-y-1.5">
        <div className="flex items-start justify-between gap-2">
          <div className="text-xs font-bold">
            Examlyn Update ({info?.apkVersionLabel || `v${remoteCode}`})
          </div>
          {!info?.forceUpdate && (
            <button
              type="button"
              onClick={() => setDismissed(true)}
              aria-label="Dismiss update notice"
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <p className="text-[11px] text-slate-300 leading-relaxed">
          {info?.updateMessage || 'A newer version of the Examlyn Android app is available with the latest fixes and features.'}
        </p>
        <a
          href={downloadUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-brand-600 hover:bg-brand-500 text-white text-xs font-bold"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Download Update</span>
        </a>
      </div>
    </div>
  );
};
