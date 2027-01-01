import React from 'react';
import { createPortal } from 'react-dom';
import { FileDown, Languages, X } from 'lucide-react';
import type { PDFLanguageMode } from '../../lib/pdfExport';
import { triggerHaptic } from '../../lib/utils';

interface PdfLanguagePickerModalProps {
  isOpen: boolean;
  title?: string;
  subtitle?: string;
  defaultLanguage?: PDFLanguageMode;
  onSelect: (lang: PDFLanguageMode) => void;
  onClose: () => void;
}

const OPTIONS: { id: PDFLanguageMode; label: string; native: string; desc: string; accent: string }[] = [
  {
    id: 'hi',
    label: 'Hindi Only',
    native: 'हिन्दी माध्यम',
    desc: 'केवल हिन्दी प्रश्न, विकल्प, निर्देश और हल',
    accent: 'from-amber-50 to-orange-50/70 dark:from-amber-950/40 dark:to-slate-900 hover:from-amber-100/80 text-amber-900 dark:text-amber-200 ring-amber-200/80 dark:ring-amber-800/60',
  },
  {
    id: 'en',
    label: 'English Only',
    native: 'English Medium',
    desc: 'Only English questions, options, instructions & solutions',
    accent: 'from-sky-50 to-blue-50/70 dark:from-blue-950/40 dark:to-slate-900 hover:from-blue-100/80 text-blue-900 dark:text-blue-200 ring-blue-200/80 dark:ring-blue-800/60',
  },
  {
    id: 'bilingual',
    label: 'Both Languages',
    native: 'English + हिन्दी',
    desc: 'Dual medium side-by-side / bilingual print copy',
    accent: 'from-indigo-50 to-violet-50/70 dark:from-indigo-950/40 dark:to-slate-900 hover:from-indigo-100/80 text-indigo-900 dark:text-indigo-200 ring-indigo-200/80 dark:ring-indigo-800/60',
  },
];

export const PdfLanguagePickerModal: React.FC<PdfLanguagePickerModalProps> = ({
  isOpen,
  title = 'Choose PDF Language',
  subtitle = 'Select the exact language you want inside your printable Question Paper or OMR Sheet.',
  defaultLanguage,
  onSelect,
  onClose,
}) => {
  if (!isOpen) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[99999] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/55 backdrop-blur-xs animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdf-lang-picker-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl shadow-2xl p-5 sm:p-6 space-y-4 animate-slide-up pb-safe"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <Languages className="w-5 h-5" />
            </div>
            <div>
              <h3 id="pdf-lang-picker-title" className="text-base font-bold text-slate-900 dark:text-white leading-tight">
                {title}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                {subtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2.5">
          {OPTIONS.map((opt) => {
            const isDefault = defaultLanguage === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  triggerHaptic('medium');
                  onSelect(opt.id);
                }}
                className={`w-full p-4 rounded-2xl bg-gradient-to-r ${opt.accent} ring-1 transition-all flex items-center justify-between gap-3 text-left cursor-pointer active:scale-[0.99]`}
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold">{opt.native}</span>
                    <span className="text-[11px] font-semibold opacity-75">· {opt.label}</span>
                    {isDefault && (
                      <span className="text-[9.5px] font-bold px-2 py-0.5 rounded-full bg-white/80 dark:bg-slate-900/70 text-slate-700 dark:text-slate-200">
                        Active
                      </span>
                    )}
                  </div>
                  <p className="text-[11.5px] opacity-80 leading-snug">{opt.desc}</p>
                </div>
                <div className="w-9 h-9 rounded-xl bg-white/80 dark:bg-slate-900/70 flex items-center justify-center shrink-0">
                  <FileDown className="w-4 h-4" />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>,
    document.body
  );
};
