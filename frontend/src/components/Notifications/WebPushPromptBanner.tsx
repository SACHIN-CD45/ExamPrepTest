import React, { useState, useEffect } from 'react';
import { Bell, Sparkles, X, CheckCircle2 } from 'lucide-react';
import { notificationService } from '../../services/notificationService';
import { triggerHaptic, triggerConfetti } from '../../lib/utils';

export const WebPushPromptBanner: React.FC = () => {
  const [isVisible, setIsVisible] = useState(false);
  const [isGranted, setIsGranted] = useState(false);
  const [isRequesting, setIsRequesting] = useState(false);

  useEffect(() => {
    notificationService.init();

    const status = notificationService.getPermissionStatus();
    const isDismissed = localStorage.getItem('examlyn_push_banner_dismissed');

    // Only show if supported, permission is 'default' (not yet asked), and not dismissed recently
    if (notificationService.isSupported() && status === 'default' && !isDismissed) {
      const timer = setTimeout(() => {
        setIsVisible(true);
      }, 4000); // 4 seconds after page load
      return () => clearTimeout(timer);
    }
  }, []);

  const handleEnable = async () => {
    triggerHaptic('medium');
    setIsRequesting(true);
    const granted = await notificationService.requestPermission();
    setIsRequesting(false);

    if (granted) {
      setIsGranted(true);
      triggerConfetti();
      setTimeout(() => {
        setIsVisible(false);
      }, 3000);
    } else {
      setIsVisible(false);
      localStorage.setItem('examlyn_push_banner_dismissed', 'true');
    }
  };

  const handleDismiss = () => {
    triggerHaptic('light');
    setIsVisible(false);
    // Dismiss for 7 days
    localStorage.setItem('examlyn_push_banner_dismissed', 'true');
  };

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-md z-50 animate-bounce-in">
      <div className="rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-950 text-white p-4 sm:p-5 shadow-2xl border border-indigo-500/30 backdrop-blur-xl relative space-y-3">
        
        {/* Close Button */}
        <button
          onClick={handleDismiss}
          className="absolute top-3 right-3 text-slate-400 hover:text-white p-1 rounded-lg transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {isGranted ? (
          <div className="flex items-center gap-3 py-1 animate-fade-in">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-black text-white">Alerts Activated!</h4>
              <p className="text-xs text-slate-300">You will receive Daily 8 AM Quiz & Live Mock Test updates.</p>
            </div>
          </div>
        ) : (
          <>
            <div className="flex items-start gap-3 pr-6">
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center shrink-0 mt-0.5">
                <Bell className="w-5 h-5 animate-pulse" />
              </div>
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-500/20 text-indigo-300 text-[10px] font-bold">
                  <Sparkles className="w-3 h-3 text-amber-400" /> Never Miss a Mock Test
                </div>
                <h4 className="text-sm font-black text-white leading-snug">
                  Get Daily Free Quizzes & Live Test Alerts
                </h4>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Join 100,000+ aspirants for instant morning speed drills, All-India rank results & official exam cutoff announcements.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                onClick={handleDismiss}
                className="px-3 py-1.5 text-xs text-slate-400 hover:text-white font-semibold transition-colors cursor-pointer"
              >
                Not Now
              </button>
              <button
                onClick={handleEnable}
                disabled={isRequesting}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-slate-950 font-black text-xs shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Bell className="w-3.5 h-3.5" />
                <span>{isRequesting ? 'Activating...' : 'Turn On Free Alerts'}</span>
              </button>
            </div>
          </>
        )}

      </div>
    </div>
  );
};
