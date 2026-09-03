import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Globe2, Check, X } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { SUPPORTED_LANGUAGES, SupportedLanguage, changePlatformLanguage } from '../../lib/i18n/translations';
import { triggerHaptic } from '../../lib/utils';

interface LanguageSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const LanguageSelectorModal: React.FC<LanguageSelectorModalProps> = ({ isOpen, onClose }) => {
  const { language, setLanguage } = useStore();

  useEffect(() => {
    if (isOpen) {
      const original = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = original;
      };
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return createPortal(
    <div 
      onClick={onClose}
      className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in"
    >
      <div 
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col my-auto"
      >
        {/* Header */}
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-gradient-to-r from-indigo-50/50 to-purple-50/30 dark:from-slate-850 dark:to-indigo-950/20">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
              <Globe2 className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                Select Platform Language
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                Choose your preferred Indian regional language
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Language Grid */}
        <div className="p-4 space-y-2 max-h-[60vh] overflow-y-auto">
          {SUPPORTED_LANGUAGES.map((lang) => {
            const isSelected = language === lang.code;
            return (
              <button
                key={lang.code}
                onClick={() => {
                  triggerHaptic('medium');
                  const selected = lang.code as SupportedLanguage;
                  setLanguage(selected);
                  changePlatformLanguage(selected);
                  onClose();
                }}
                className={`w-full flex items-center justify-between p-3.5 rounded-2xl border transition-all text-left cursor-pointer ${
                  isSelected
                    ? 'bg-indigo-50 dark:bg-indigo-950/50 border-indigo-500/40 text-indigo-900 dark:text-indigo-200 shadow-xs'
                    : 'bg-white dark:bg-slate-850/60 border-slate-200/80 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/80 text-slate-800 dark:text-slate-200'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-xl leading-none">{lang.flag}</span>
                  <div>
                    <div className="text-sm font-black flex items-center gap-1.5">
                      <span>{lang.nativeName}</span>
                      <span className="text-xs font-medium text-slate-400 dark:text-slate-500">
                        ({lang.name})
                      </span>
                    </div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      {lang.shortLabel} • Indian Regional Script
                    </span>
                  </div>
                </div>

                <div className={`h-6 w-6 rounded-full flex items-center justify-center border transition-all ${
                  isSelected 
                    ? 'bg-indigo-600 text-white border-indigo-600' 
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800'
                }`}>
                  {isSelected && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                </div>
              </button>
            );
          })}
        </div>

        {/* Footer Note */}
        <div className="p-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 text-center">
          <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
            ⚡ Powered by Examlyn Native Bilingual Translation Engine
          </p>
        </div>
      </div>
    </div>,
    document.body
  );
};
