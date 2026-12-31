import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Download,
  ShieldCheck,
  Smartphone,
  Camera,
  Wifi,
  CheckCircle2,
  ChevronDown,
  ChevronUp
} from 'lucide-react';

interface AppDownloadModalProps {
  isOpen: boolean;
  onClose: () => void;
  apkUrl?: string;
  versionLabel?: string;
}

export const AppDownloadModal: React.FC<AppDownloadModalProps> = ({
  isOpen,
  onClose,
  apkUrl = '/Examlyn.apk',
  versionLabel = 'v1.0 Android APK'
}) => {
  const [showSteps, setShowSteps] = useState(true);

  if (!isOpen) return null;

  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = apkUrl || '/Examlyn.apk';
    a.download = 'Examlyn.apk';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setShowSteps(true);
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Download Examlyn Android App"
      onClick={onClose}
      className="fixed inset-0 z-[99999] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/75 backdrop-blur-sm animate-fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden text-slate-900 dark:text-white"
      >
        {/* Top bar */}
        <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-brand-700 dark:text-brand-400">
            <Smartphone className="w-4 h-4" />
            Official Android App
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Play Store-style header */}
        <div className="p-5 space-y-4">
          <div className="flex items-center gap-4">
            <img
              src="/examlyn.webp"
              alt="Examlyn App Icon"
              className="w-16 h-16 rounded-2xl border border-slate-200 dark:border-slate-700 object-cover shadow-sm shrink-0"
            />
            <div className="min-w-0">
              <h3 className="text-lg font-black leading-tight truncate">Examlyn</h3>
              <p className="text-xs font-semibold text-brand-700 dark:text-brand-400">SumioTech</p>
              <div className="flex flex-wrap items-center gap-2 mt-1 text-[10px] font-semibold text-slate-500">
                <span>{versionLabel}</span>
                <span>•</span>
                <span>~10 MB</span>
                <span>•</span>
                <span className="inline-flex items-center gap-0.5 text-emerald-700 dark:text-emerald-400">
                  <ShieldCheck className="w-3 h-3" /> HTTPS Verified
                </span>
              </div>
            </div>
          </div>

          {/* Primary Install CTA */}
          <button
            type="button"
            onClick={handleDownload}
            className="w-full py-3.5 px-4 rounded-xl bg-brand-700 hover:bg-brand-800 active:scale-[0.99] text-white font-black text-sm flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Install Examlyn.apk
          </button>

          {/* Compact permissions & highlights */}
          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 flex items-center gap-2">
              <Wifi className="w-4 h-4 text-brand-700 shrink-0" />
              <span className="font-semibold">Internet Access</span>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 flex items-center gap-2">
              <Camera className="w-4 h-4 text-brand-700 shrink-0" />
              <span className="font-semibold">Camera (OMR / AI)</span>
            </div>
          </div>

          {/* Collapsible Install Steps */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <button
              type="button"
              onClick={() => setShowSteps(!showSteps)}
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between text-xs font-bold cursor-pointer"
            >
              <span>How to install APK safely</span>
              {showSteps ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            {showSteps && (
              <ol className="p-3.5 space-y-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                <li className="flex items-start gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" /><span>Tap <strong>Install Examlyn.apk</strong> above to download.</span></li>
                <li className="flex items-start gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" /><span>Open the downloaded file from your notification bar.</span></li>
                <li className="flex items-start gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" /><span>If prompted, enable <strong>Allow from this source</strong> and tap <strong>Install</strong>.</span></li>
              </ol>
            )}
          </div>

          <p className="text-[10px] text-center text-slate-400">
            Support: examlyn@sumiotech.in • +91 9875182659
          </p>
        </div>
      </div>
    </div>,
    document.body
  );
};
