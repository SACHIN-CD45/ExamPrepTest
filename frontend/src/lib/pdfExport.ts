/**
 * Enterprise PDF & Printable Document Exporter for Examlyn
 * Generates official, commission-grade and coaching-standard A4 printable documents:
 * - Bilingual / English / Hindi Question Booklets
 * - Camera-Scannable Offline OMR Bubble Sheets with Real QR Code
 * - Master Answer Key & Evaluation Matrix
 * - Verified Candidate Scorecard with AIR Rank & Security QR Verification
 * - Syllabus Blueprint & High-Yield Study Capsules
 */

import QRCode from 'qrcode';
import { EXAMLYN_ICON_DATA_URI } from './examlynIconData';

export type PDFLanguageMode = 'bilingual' | 'en' | 'hi';

const DEVANAGARI_RE = /[\u0900-\u097F]/;

/**
 * Resolve PDF export language:
 * 1. Explicit caller option (`options.language`) wins.
 * 2. Otherwise automatically follows the user's active app language switcher.
 */
export const resolvePdfLanguage = (explicitLang?: PDFLanguageMode | string): PDFLanguageMode => {
  if (explicitLang === 'hi' || explicitLang === 'en' || explicitLang === 'bilingual') {
    return explicitLang;
  }
  try {
    if (typeof window !== 'undefined') {
      const saved = (localStorage.getItem('examlyn_lang') || localStorage.getItem('examlyn_preferred_lang') || '').toLowerCase();
      if (saved === 'hi' || saved === 'hindi') return 'hi';
      if (saved === 'en' || saved === 'english') return 'en';
      if (saved === 'bilingual') return 'bilingual';
    }
  } catch {}
  return 'bilingual';
};

/**
 * Split pre-combined `"English text / हिन्दी पाठ"` option/question strings cleanly
 * so Hindi-only mode NEVER leaks English prefixes and English-only mode never leaks Hindi.
 */
const splitBilingualSlash = (value: string): { enPart: string; hiPart: string } | null => {
  if (!value || !value.includes(' / ')) return null;
  const parts = value.split(' / ');
  if (parts.length !== 2) return null;
  const left = parts[0].trim();
  const right = parts[1].trim();
  if (!DEVANAGARI_RE.test(left) && DEVANAGARI_RE.test(right)) {
    return { enPart: left, hiPart: right };
  }
  if (DEVANAGARI_RE.test(left) && !DEVANAGARI_RE.test(right)) {
    return { enPart: right, hiPart: left };
  }
  return null;
};

const pickLocalizedText = (
  enRaw: string | undefined,
  hiRaw: string | undefined,
  langMode: PDFLanguageMode
): { primary: string; secondary?: string } => {
  const en = String(enRaw || '').trim();
  const hi = String(hiRaw || '').trim();

  // Handle combined `"English / हिन्दी"` values inside either field
  const splitHi = splitBilingualSlash(hi);
  const splitEn = splitBilingualSlash(en);
  const cleanEn = splitEn ? splitEn.enPart : (splitHi && !DEVANAGARI_RE.test(en) ? (en || splitHi.enPart) : en);
  const cleanHi = splitHi ? splitHi.hiPart : (splitEn ? splitEn.hiPart : hi);
  const hasRealHi = Boolean(cleanHi && (DEVANAGARI_RE.test(cleanHi) || (cleanHi !== cleanEn && langMode === 'hi')));

  if (langMode === 'hi') {
    if (cleanHi && DEVANAGARI_RE.test(cleanHi)) return { primary: cleanHi };
    if (splitEn?.hiPart) return { primary: splitEn.hiPart };
    return { primary: cleanHi || cleanEn };
  }
  if (langMode === 'en') {
    return { primary: cleanEn || cleanHi };
  }
  // bilingual
  if (hasRealHi && cleanHi !== cleanEn) {
    return { primary: cleanEn || cleanHi, secondary: cleanEn ? cleanHi : undefined };
  }
  return { primary: cleanEn || cleanHi };
};

export interface QuestionExportItem {
  id: string;
  questionText: string;
  questionTextHi?: string;
  questionType?: string; // 'single_choice' | 'multiple_choice' | 'subjective' | 'descriptive' | 'fill_blank' | 'match_the_following'
  options: { id: string; text: string; textHi?: string }[];
  correctAnswer: string;
  explanation?: string;
  explanationHi?: string;
  subjectName?: string;
  sectionName?: string;
  positiveMarks?: number;
  negativeMarks?: number;
  columnA?: { id?: string; text: string; textHi?: string }[];
  columnB?: { id?: string; text: string; textHi?: string }[];
  matchPairs?: { leftId: string; rightId: string }[];
  blankAnswer?: string;
}

export interface ScorecardExportData {
  testTitle: string;
  examName: string;
  userName: string;
  rollNumber?: string;
  submitDate: string;
  score: number;
  totalMarks: number;
  accuracy: number;
  percentile: number;
  allIndiaRank: number;
  totalParticipants: number;
  timeSpentStr: string;
  correctCount: number;
  wrongCount: number;
  skippedCount: number;
  sectionBreakdown?: { sectionName: string; score: number; maxScore: number; accuracy: number }[];
}

export interface SyllabusExportData {
  examName: string;
  conductingBody: string;
  qualification?: string;
  durationMinutes: number;
  totalMarks: number;
  positiveMarks: number;
  negativeMarks: number;
  sections: { name: string; questionsCount: number; marks: number }[];
  chapters: { subjectName: string; topics: { name: string; weightage: string; description: string }[] }[];
}

export interface OMRKitOptions {
  coachingName?: string;
  tagline?: string;
  bookletSet?: 'A' | 'B' | 'C' | 'D' | string;
  examDate?: string;
  watermark?: string;
  testId?: string;
  paperCode?: string;
  language?: PDFLanguageMode;
  showSolutions?: boolean;
  qrCodeUrl?: string;
  positiveMarks?: number;
  negativeMarks?: number;
  totalMarks?: number;
  duration?: number;
  board?: string;
  classLevel?: string;
  isSamplePaper?: boolean;
}

/**
 * Escape untrusted text before interpolating into generated HTML print documents
 */
const escapeHtml = (value: unknown): string => {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

export const getLogoAssetUrl = (): string => EXAMLYN_ICON_DATA_URI;

/**
 * Generate razor-sharp vector QR Code data URL (pure offline, 300 DPI ready)
 */
export const generateQRCodeDataUrl = async (url: string): Promise<string> => {
  try {
    return await QRCode.toDataURL(url, {
      width: 280,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0a0f1d',
        light: '#ffffff'
      }
    });
  } catch (err) {
    console.warn('QR Code generation fallback note:', err);
    return `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(url)}&margin=4`;
  }
};

/**
 * Print & Save A4 Document with Professional Styling & Google Fonts.
 * Works across Desktop browsers, Mobile Web, and native Android Capacitor WebView
 * (where window.open / popups are blocked).
 */
export const printDocument = (htmlContent: string, title: string) => {
  const safeTitle = escapeHtml(title);
  const logoUrl = escapeHtml(getLogoAssetUrl());
  const safeFileName = `${String(title || 'Examlyn-Paper')
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60) || 'Examlyn-Paper'}.html`;

  const fullHtml = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${safeTitle}</title>
      <link rel="preconnect" href="https://fonts.googleapis.com">
      <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
      <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=Noto+Sans+Devanagari:wght@400;500;600;700;800;900&display=swap" rel="stylesheet">
      <style>
        @page {
          size: A4;
          margin: 12mm 14mm 14mm 14mm;
        }
        * {
          box-sizing: border-box;
          font-family: 'Inter', 'Noto Sans Devanagari', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        body {
          margin: 0;
          padding: 16px;
          color: #0f172a;
          background: #ffffff;
          font-size: 12.5px;
          line-height: 1.5;
          position: relative;
        }
        .watermark-overlay {
          position: fixed;
          inset: 0;
          pointer-events: none;
          z-index: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
        }
        .watermark-lockup {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 10px;
          transform: rotate(-24deg);
          opacity: 0.085;
          white-space: nowrap;
        }
        .watermark-top {
          display: flex;
          align-items: center;
          gap: 16px;
        }
        .watermark-icon {
          width: 82px;
          height: 82px;
          border-radius: 18px;
          object-fit: cover;
          display: block;
        }
        .watermark-title {
          font-size: 56px;
          font-weight: 900;
          letter-spacing: 5px;
          color: #041D3D;
          line-height: 1;
        }
        .watermark-sub {
          font-size: 17px;
          font-weight: 800;
          letter-spacing: 4px;
          color: #0B5CAD;
          text-transform: lowercase;
          margin-top: 2px;
        }
        .examlyn-brand-strip {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding-bottom: 8px;
          margin-bottom: 10px;
          border-bottom: 1.5px solid #cbd5e1;
        }
        .examlyn-brand-lockup {
          display: flex;
          align-items: center;
          gap: 9px;
        }
        .examlyn-brand-lockup img {
          width: 34px;
          height: 34px;
          border-radius: 8px;
          object-fit: cover;
          display: block;
        }
        .content-wrap {
          position: relative;
          z-index: 1;
        }
        .page-break-avoid, .q-item, .question-card {
          break-inside: avoid !important;
          page-break-inside: avoid !important;
        }
        .header {
          border-bottom: 2.5px solid #1e3a8a;
          padding-bottom: 12px;
          margin-bottom: 16px;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .header-title {
          font-size: 19px;
          font-weight: 900;
          color: #0f172a;
          margin: 0;
          line-height: 1.25;
        }
        .header-subtitle {
          font-size: 11px;
          color: #475569;
          font-weight: 600;
          margin-top: 3px;
        }
        .badge {
          display: inline-block;
          padding: 3px 9px;
          border-radius: 6px;
          font-size: 10.5px;
          font-weight: 800;
          background: #eff6ff;
          color: #1e3a8a;
          border: 1px solid #bfdbfe;
        }
        .grid-stats {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 8px;
          margin-bottom: 16px;
          padding: 10px;
          background: #f8fafc;
          border: 1.5px solid #cbd5e1;
          border-radius: 8px;
        }
        .stat-box {
          text-align: center;
        }
        .stat-label {
          font-size: 9.5px;
          text-transform: uppercase;
          color: #64748b;
          font-weight: 800;
          letter-spacing: 0.5px;
        }
        .stat-value {
          font-size: 17px;
          font-weight: 900;
          color: #0f172a;
          margin-top: 2px;
          font-family: monospace;
        }
        .q-item {
          margin-bottom: 14px;
          padding-bottom: 12px;
          border-bottom: 1px solid #e2e8f0;
        }
        .q-header {
          display: flex;
          justify-content: space-between;
          font-weight: 800;
          font-size: 11px;
          margin-bottom: 5px;
          color: #334155;
        }
        .q-text-en {
          font-size: 12.5px;
          font-weight: 700;
          color: #0f172a;
          margin-bottom: 4px;
          line-height: 1.45;
        }
        .q-text-hi {
          font-size: 12px;
          font-weight: 600;
          color: #334155;
          margin-bottom: 8px;
          padding-left: 14px;
          border-left: 2px solid #cbd5e1;
          line-height: 1.45;
        }
        .q-options {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 6px 12px;
          margin-bottom: 8px;
          margin-left: 4px;
        }
        .opt-item {
          padding: 5px 8px;
          border-radius: 6px;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          font-size: 11.5px;
          display: flex;
          align-items: baseline;
          gap: 4px;
        }
        .opt-correct {
          background: #ecfdf5;
          border-color: #10b981;
          color: #047857;
          font-weight: 700;
        }
        .explanation {
          padding: 8px 12px;
          background: #f1f5f9;
          border-radius: 6px;
          border-left: 3.5px solid #2563eb;
          font-size: 11.5px;
          color: #334155;
          margin-top: 6px;
          line-height: 1.45;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 16px;
        }
        th, td {
          padding: 7px 10px;
          border: 1px solid #e2e8f0;
          text-align: left;
          font-size: 11.5px;
        }
        th {
          background: #f1f5f9;
          font-weight: 800;
          color: #334155;
        }
        .footer {
          margin-top: 24px;
          border-top: 1.5px dashed #cbd5e1;
          padding-top: 10px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 9.5px;
          color: #64748b;
        }
        @media print {
          body { 
            padding: 0; 
          }
          .no-print { display: none !important; }
        }
      </style>
    </head>
    <body>
      <div class="watermark-overlay">
        <div class="watermark-lockup">
          <div class="watermark-top">
            <img src="${EXAMLYN_ICON_DATA_URI}" class="watermark-icon" alt="" />
            <span class="watermark-title">EXAMLYN</span>
          </div>
          <div class="watermark-sub">www.examlyn.in</div>
        </div>
      </div>
      <div class="content-wrap">
        <div class="examlyn-brand-strip">
          <div class="examlyn-brand-lockup">
            <img src="${logoUrl}" alt="Examlyn" />
            <div style="line-height:1.15;">
              <div style="font-size:16px;font-weight:900;color:#041D3D;letter-spacing:0.6px;">EXAMLYN</div>
              <div style="font-size:9px;font-weight:700;color:#0B5CAD;letter-spacing:1.2px;">BY SUMIOTECH • www.examlyn.in</div>
            </div>
          </div>
          <div style="text-align:right;font-size:9.5px;color:#475569;font-weight:700;line-height:1.35;">
            <div>OFFICIAL A4 PRINTABLE EDITION</div>
            <div style="color:#0B5CAD;">www.examlyn.in • +91 9875182659</div>
          </div>
        </div>
        ${htmlContent}
        <div class="footer">
          <div>
            <strong>Examlyn</strong> • Developed by SumioTech • Printable A4 Booklet &amp; OMR Sheet
          </div>
          <div style="font-weight: 700; color: #0B5CAD;">
            https://www.examlyn.in
          </div>
        </div>
      </div>
      <script>
        window.onload = function() {
          var imgs = Array.prototype.slice.call(document.images || []);
          var pending = imgs.filter(function(i) { return !i.complete; });
          var fire = function() { setTimeout(function() { window.print(); }, 250); };
          if (pending.length === 0) { fire(); }
          else {
            var done = 0;
            pending.forEach(function(img) {
              var next = function() { if (++done >= pending.length) fire(); };
              img.addEventListener('load', next);
              img.addEventListener('error', next);
            });
            setTimeout(fire, 1200);
          }
        };
      </script>
    </body>
    </html>
  `;

  const isNativeAndroid =
    typeof window !== 'undefined' && Boolean((window as any).Capacitor?.isNativePlatform?.());

  const nativePrintBridge =
    typeof window !== 'undefined' ? (window as any).ExamlynNativePrint : undefined;

  const triggerNativePrintPdf = () => {
    const cleanHtmlForPdf = fullHtml.replace(/window\.print\(\);?/g, '/* handled natively */');
    if (nativePrintBridge && typeof nativePrintBridge.printHtml === 'function') {
      nativePrintBridge.printHtml(cleanHtmlForPdf, String(title || 'Examlyn-Document').slice(0, 60));
      return true;
    }
    return false;
  };

  // Desktop/standard browsers: open dedicated print tab when allowed
  if (!isNativeAndroid) {
    const printWindow = window.open('', '_blank', 'width=950,height=800');
    if (printWindow) {
      printWindow.document.open();
      printWindow.document.write(fullHtml);
      printWindow.document.close();
      return;
    }
  }

  // Android Capacitor WebView / popup-blocked fallback: inline preview modal with Native Android PDF Save & Print
  const existing = document.getElementById('examlyn-print-preview-overlay');
  if (existing) existing.remove();

  const overlay = document.createElement('div');
  overlay.id = 'examlyn-print-preview-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.style.cssText = 'position:fixed;inset:0;z-index:100000;background:#0f172a;display:flex;flex-direction:column;';

  const bar = document.createElement('div');
  bar.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px 14px;padding-top:max(12px,env(safe-area-inset-top,0px));background:#041D3D;color:#fff;font-family:Inter,sans-serif;';

  const heading = document.createElement('span');
  heading.textContent = String(title || 'Printable Document').slice(0, 32);
  heading.style.cssText = 'font-size:13px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';

  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex;align-items:center;gap:6px;flex-shrink:0;';

  const makeBtn = (label: string, bg: string, color: string) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.style.cssText = `padding:8px 12px;border-radius:8px;border:none;background:${bg};color:${color};font-size:12px;font-weight:700;cursor:pointer;min-height:36px;`;
    return b;
  };

  const iframe = document.createElement('iframe');
  iframe.style.cssText = 'flex:1;width:100%;border:none;background:#fff;';
  iframe.srcdoc = fullHtml.replace(/window\.print\(\);?/g, '/* ready */');

  const downloadBtn = makeBtn('Save HTML', '#ffffff', '#0B5CAD');
  downloadBtn.onclick = () => {
    if (isNativeAndroid && triggerNativePrintPdf()) {
      return;
    }
    const cleanHtml = fullHtml.replace(/window\.print\(\);?/g, '/* saved */');
    const blob = new Blob([cleanHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = safeFileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  const printBtn = makeBtn(isNativeAndroid ? 'Save PDF / Print' : 'Print / PDF', '#0B5CAD', '#ffffff');
  printBtn.onclick = () => {
    if (triggerNativePrintPdf()) {
      return;
    }
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } catch {
      downloadBtn.click();
    }
  };

  const closeBtn = makeBtn('Close', 'rgba(255,255,255,0.2)', '#ffffff');
  closeBtn.onclick = () => overlay.remove();

  actions.append(...(isNativeAndroid ? [printBtn, closeBtn] : [printBtn, downloadBtn, closeBtn]));
  bar.append(heading, actions);
  overlay.append(bar, iframe);
  document.body.appendChild(overlay);
};

// Helper to generate deterministic SVG barcode from code string
const generateBarcodeSvg = (code: string) => {
  const input = String(code || 'EXAMLYN');
  const bars: number[] = [];
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    bars.push(((ch >> 0) % 3) + 1, ((ch >> 2) % 2) + 1, ((ch >> 4) % 3) + 1, 1);
  }
  let currentX = 5;
  const rects = bars.map((w, i) => {
    const fill = i % 2 === 0 ? '#000' : 'transparent';
    const rect = `<rect x="${currentX}" y="0" width="${w}" height="22" fill="${fill}" />`;
    currentX += w;
    return rect;
  }).join('');

  return `
    <svg width="${currentX + 5}" height="24" viewBox="0 0 ${currentX + 5} 24" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeHtml(input)}">
      <rect x="0" y="0" width="${currentX + 5}" height="24" fill="#ffffff" />
      ${rects}
    </svg>
  `;
};

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * 1. BUILD OFFICIAL 1-PAGE CAMERA-SCANNABLE OMR ANSWER SHEET HTML
 * Includes Real Scannable QR Code, Barcode, 4 Fiducial Markers & Anti-Mistake Instructions
 * ─────────────────────────────────────────────────────────────────────────────
 */
export const buildOMRSheetHtml = async (
  testTitle: string,
  examName: string,
  totalQuestions: number = 100,
  options: OMRKitOptions = {},
  isMultiPage: boolean = false
): Promise<string> => {
  const coachingName = escapeHtml(options.coachingName || '');
  const tagline = escapeHtml(options.tagline || '');
  const bookletSet = escapeHtml(options.bookletSet || 'A');
  const langMode = resolvePdfLanguage(options.language);
  const isHi = langMode === 'hi';
  const isEn = langMode === 'en';
  const examDate = escapeHtml(options.examDate || new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }));
  const safeTestTitle = escapeHtml(testTitle);
  const safeExamName = escapeHtml(examName);
  const logoUrl = escapeHtml(getLogoAssetUrl());
  const testId = options.testId && options.testId !== 'EXAM-CBT-101' ? options.testId : '';
  const barcodeNumber = `EX-${(testId || 'TEST').slice(-8).toUpperCase()}-${options.bookletSet || 'A'}`;
  const barcodeSvg = generateBarcodeSvg(barcodeNumber);

  // Dynamic marks configuration
  const posMarks = options.positiveMarks !== undefined ? Number(options.positiveMarks) : 1;
  const negMarks = options.negativeMarks !== undefined ? Number(options.negativeMarks) : 0;
  const qCount = Math.min(180, Math.max(10, totalQuestions || 100));
  const totalMarks = options.totalMarks !== undefined && Number(options.totalMarks) > 0
    ? Number(options.totalMarks)
    : (qCount * posMarks);

  // Generate real camera-scannable QR code targeting online submission
  const origin = (typeof window !== 'undefined' && window.location.origin && !window.location.origin.includes('localhost'))
    ? window.location.origin
    : 'https://www.examlyn.in';

  const paperCodeParam = options.paperCode ? `&code=${encodeURIComponent(options.paperCode)}` : '';
  const qrTargetUrl = options.qrCodeUrl || (testId
    ? `${origin}/user/omr-portal?testId=${encodeURIComponent(testId)}&set=${encodeURIComponent(bookletSet)}&view=answer-key${paperCodeParam}`
    : (options.paperCode
      ? `${origin}/user/omr-portal?view=answer-key&code=${encodeURIComponent(options.paperCode)}`
      : `${origin}/user/omr-portal`));
  const qrCodeDataUrl = await generateQRCodeDataUrl(qrTargetUrl);

  const columns = qCount <= 50 ? 2 : (qCount <= 80 ? 4 : (qCount <= 100 ? 4 : 5));
  const rowsPerCol = Math.ceil(qCount / columns);

  // Build OMR Bubble Columns
  let omrGridHtml = '';
  for (let c = 0; c < columns; c++) {
    omrGridHtml += `<div style="flex: 1; margin: 0 4px;">`;
    for (let r = 1; r <= rowsPerCol; r++) {
      const qNum = c * rowsPerCol + r;
      if (qNum <= qCount) {
        omrGridHtml += `
          <div style="display: flex; align-items: center; justify-content: space-between; padding: 2px 4px; border-bottom: 1px dashed #cbd5e1; font-size: 9.5px; font-family: monospace;">
            <span style="font-weight: 900; width: 22px; color: #0f172a;">${qNum < 10 ? '0' + qNum : qNum}</span>
            <div style="display: flex; gap: 4px;">
              <span style="display: inline-block; width: 13px; height: 13px; border: 1.5px solid #000; border-radius: 50%; text-align: center; line-height: 11px; font-size: 8px; font-weight: 900; color: #000;">A</span>
              <span style="display: inline-block; width: 13px; height: 13px; border: 1.5px solid #000; border-radius: 50%; text-align: center; line-height: 11px; font-size: 8px; font-weight: 900; color: #000;">B</span>
              <span style="display: inline-block; width: 13px; height: 13px; border: 1.5px solid #000; border-radius: 50%; text-align: center; line-height: 11px; font-size: 8px; font-weight: 900; color: #000;">C</span>
              <span style="display: inline-block; width: 13px; height: 13px; border: 1.5px solid #000; border-radius: 50%; text-align: center; line-height: 11px; font-size: 8px; font-weight: 900; color: #000;">D</span>
            </div>
          </div>
        `;
      }
    }
    omrGridHtml += `</div>`;
  }

  return `
    <div style="${isMultiPage ? 'page-break-after: always;' : ''} position: relative; padding: 4px; font-family: 'Inter', 'Noto Sans Devanagari', system-ui, sans-serif;">
      
      <!-- ── 4 FIDUCIAL CORNER ALIGNMENT MARKERS (FOR AI & CAMERA SCANNER) ── -->
      <div style="position: absolute; top: 0; left: 0; width: 18px; height: 18px; background: #000;"></div>
      <div style="position: absolute; top: 0; right: 0; width: 18px; height: 18px; background: #000;"></div>
      <div style="position: absolute; bottom: 0; left: 0; width: 18px; height: 18px; background: #000;"></div>
      <div style="position: absolute; bottom: 0; right: 0; width: 18px; height: 18px; background: #000;"></div>

      <div style="margin: 4px 14px;">
        <!-- Header Strip -->
        <div style="border-bottom: 2px solid #0f172a; padding-bottom: 6px; margin-bottom: 8px;">
          <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px;">
            <div style="display: flex; align-items: center; gap: 8px;">
              <img src="${logoUrl}" style="height: 38px; width: auto;" alt="Examlyn" />
              <div>
                ${coachingName ? `
                  <div style="font-size: 15px; font-weight: 900; color: #1e3a8a; text-transform: uppercase; letter-spacing: 0.5px;">${coachingName}</div>
                  ${tagline ? `<div style="font-size: 9.5px; color: #475569; font-weight: 600;">${tagline}</div>` : ''}
                  <div style="font-size: 8.5px; color: #64748b; font-weight: 600;">Academic Partner: EXAMLYN</div>
                ` : `
                  <div style="font-size: 15px; font-weight: 900; color: #1e3a8a; text-transform: uppercase;">EXAMLYN PRACTICE SHEET</div>
                `}
                <h2 style="margin: 1px 0 0 0; font-size: 13.5px; font-weight: 900; text-transform: uppercase; color: #0f172a; letter-spacing: 0.5px;">
                  ${isHi ? 'ओएमआर उत्तर पुस्तिका (OMR SHEET)' : 'OMR ANSWER RESPONSE SHEET'}
                </h2>
                <div style="font-size: 9.5px; font-weight: 700; color: #334155;">
                  ${safeExamName} • ${safeTestTitle} (${qCount} ${isHi ? 'प्रश्न' : 'Questions'} • ${totalMarks} ${isHi ? 'अंक' : 'Marks'} • ${isHi ? 'अंकन' : 'Marking'}: +${posMarks} / ${negMarks > 0 ? `-${negMarks}` : (isHi ? '0 [कोई नेगेटिव नहीं]' : '0 [No Negative]')})
                </div>
              </div>
            </div>

            <!-- Real Working Scannable QR Code & Booklet Set Block -->
            <div style="display: flex; align-items: center; gap: 8px;">
              <div style="border: 2px solid #000; padding: 3px 8px; font-family: monospace; font-size: 8.5px; font-weight: 900; text-align: center; background: #eff6ff; border-radius: 4px;">
                SET<br/><strong style="font-size: 16px; color: #1e3a8a;">${bookletSet}</strong>
              </div>
              <div style="text-align: center;">
                <img src="${qrCodeDataUrl}" style="width: 58px; height: 58px; border: 1.5px solid #000; padding: 1px; background: #fff;" alt="Scan QR" />
                <span style="display: block; font-size: 7.5px; font-weight: 800; color: #1e3a8a; margin-top: 1px;">SCAN FOR AIR</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Candidate Metadata Grid -->
        <div style="display: grid; grid-template-columns: 2fr 1fr 1fr; gap: 6px; margin-bottom: 7px; font-size: 9.5px;">
          <div style="border: 1.5px solid #0f172a; padding: 4px 6px; border-radius: 4px; background: #fff;">
            <strong style="display: block; margin-bottom: 1px; color: #0f172a; font-size: 8.5px;">
              ${isHi ? 'उम्मीदवार का पूरा नाम (बड़े अक्षरों में):' : 'CANDIDATE FULL NAME (IN CAPITAL LETTERS ONLY):'}
            </strong>
            <div style="border-bottom: 1px solid #94a3b8; height: 14px;"></div>
          </div>

          <div style="border: 1.5px solid #0f172a; padding: 4px 6px; border-radius: 4px; background: #fff;">
            <strong style="display: block; margin-bottom: 1px; color: #0f172a; font-size: 8.5px;">${isHi ? 'रोल नंबर:' : 'ROLL NUMBER:'}</strong>
            <div style="display: flex; gap: 2px;">
              ${[1,2,3,4,5,6,7,8,9,10].map(() => `<span style="flex: 1; border: 1px solid #0f172a; height: 14px; display: inline-block;"></span>`).join('')}
            </div>
          </div>

          <div style="border: 1.5px solid #0f172a; padding: 4px 6px; border-radius: 4px; background: #fff;">
            <strong style="display: block; margin-bottom: 1px; color: #0f172a; font-size: 8.5px;">${isHi ? 'परीक्षा तिथि:' : 'EXAM DATE:'}</strong>
            <div style="font-size: 9.5px; font-weight: 700; color: #0f172a; margin-top: 1px;">${examDate}</div>
          </div>
        </div>

        <!-- Anti-Mistake Instructions Bar -->
        <div style="background: #f8fafc; border: 1.5px solid #0f172a; padding: 4px 8px; border-radius: 5px; font-size: 8px; line-height: 1.3; margin-bottom: 7px; color: #0f172a;">
          <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #cbd5e1; padding-bottom: 2px; margin-bottom: 3px;">
            <strong style="color: #b91c1c; font-size: 8.5px;">${isHi ? 'उम्मीदवारों के लिए अनिवार्य निर्देश:' : isEn ? 'MANDATORY INSTRUCTIONS:' : 'MANDATORY INSTRUCTIONS / उम्मीदवारों के लिए निर्देश:'}</strong>
            <span style="font-weight: 800; color: #1e3a8a; font-family: monospace; font-size: 8px;">www.examlyn.in</span>
          </div>
          ${isHi ? `
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 4px;">
            <div>
              • <strong>नाम:</strong> केवल साफ बड़े अक्षरों में लिखें।<br/>
              • <strong>पेन:</strong> केवल नीले या काले बॉलपॉइंट पेन का उपयोग करें। पेंसिल/जेल पेन वर्जित।
            </div>
            <div>
              • <strong>गोला भरें:</strong> गोले को पूरा काला करें <span style="display: inline-block; width: 7px; height: 7px; background: #000; border-radius: 50%; vertical-align: middle;"></span>। टिक (✔) या क्रॉस (✖) न लगाएं।<br/>
              • <strong>अंकन:</strong> सही: +${posMarks} | गलत: ${negMarks > 0 ? `-${negMarks}` : '0 (कोई नेगेटिव नहीं)'}। सेट (${bookletSet}) प्रश्न पत्र से मिलना चाहिए।
            </div>
          </div>
          ` : `
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 4px;">
            <div>
              • <strong>NAME:</strong> Use <u>CAPITAL (BLOCK) LETTERS</u> only.<br/>
              • <strong>PEN:</strong> Use <u>Blue or Black Ballpoint Pen</u> only. Gel pen/pencil prohibited.
            </div>
            <div>
              • <strong>DARKENING:</strong> Darken circle completely <span style="display: inline-block; width: 7px; height: 7px; background: #000; border-radius: 50%; vertical-align: middle;"></span>. Do NOT tick (✔) or cross (✖).<br/>
              • <strong>MARKING:</strong> Correct: +${posMarks} | Incorrect: ${negMarks > 0 ? `-${negMarks}` : '0 (No Negative Marking)'}. Set (${bookletSet}) must match question paper.
            </div>
          </div>
          `}
        </div>

        <!-- OMR Bubble Matrix -->
        <div style="border: 1.5px solid #0f172a; padding: 4px; border-radius: 5px; display: flex; justify-content: space-between; background: #fff;">
          ${omrGridHtml}
        </div>

        <!-- Callout Banner -->
        <div style="margin-top: 5px; padding: 4px 8px; background: #eff6ff; border: 1.5px solid #3b82f6; border-radius: 5px; text-align: center; font-size: 8.5px; color: #1e3a8a; display: flex; align-items: center; justify-content: space-between; gap: 8px;">
          <div style="text-align: left;">
            <strong style="color: #1d4ed8; font-size: 9px;">SCAN QR CODE FOR ONLINE EVALUATION:</strong><br/>
            Visit <strong>${escapeHtml(qrTargetUrl)}</strong> to view answer key &amp; analytics.
          </div>
          <div style="flex-shrink: 0;">${barcodeSvg}</div>
        </div>

        <!-- Signatures Footer -->
        <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px; margin-top: 5px; font-size: 8px;">
          <div style="border: 1px solid #94a3b8; padding: 3px; text-align: center; border-radius: 4px; height: 32px;">
            <span style="color: #64748b; display: block;">Candidate Left Thumb</span>
          </div>
          <div style="border: 1px solid #94a3b8; padding: 3px; text-align: center; border-radius: 4px; height: 32px;">
            <span style="color: #64748b; display: block;">Candidate Signature</span>
          </div>
          <div style="border: 1px solid #94a3b8; padding: 3px; text-align: center; border-radius: 4px; height: 32px;">
            <span style="color: #64748b; display: block;">Invigilator Signature</span>
          </div>
        </div>
      </div>
    </div>
  `;
};

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * 2. BUILD INDUSTRY-STANDARD QUESTION BOOKLET HTML (Bilingual / English / Hindi)
 * Includes Real Working Scannable QR Code, Commission Header, and Answer Key
 * ─────────────────────────────────────────────────────────────────────────────
 */
export const buildQuestionBookletHtml = async (
  testTitle: string,
  examName: string,
  totalQuestions: number = 100,
  questions: QuestionExportItem[] = [],
  options: OMRKitOptions = {}
): Promise<string> => {
  const coachingName = escapeHtml(options.coachingName || '');
  const bookletSet = escapeHtml(options.bookletSet || 'A');
  const safeTestTitle = escapeHtml(testTitle);
  const safeExamName = escapeHtml(examName);
  const logoUrl = escapeHtml(getLogoAssetUrl());
  const effectiveTotal = questions.length || totalQuestions || 100;

  // Dynamic marking scheme
  const posMarks = options.positiveMarks !== undefined
    ? Number(options.positiveMarks)
    : (questions[0]?.positiveMarks !== undefined ? Number(questions[0].positiveMarks) : 1);

  const negMarks = options.negativeMarks !== undefined
    ? Number(options.negativeMarks)
    : (questions[0]?.negativeMarks !== undefined ? Number(questions[0].negativeMarks) : 0);

  const calculatedTotalMarks = questions.reduce((sum, q) => {
    const qMarks = q.positiveMarks !== undefined ? Number(q.positiveMarks) : posMarks;
    return sum + qMarks;
  }, 0);

  const totalMarks = options.totalMarks !== undefined && Number(options.totalMarks) > 0
    ? Number(options.totalMarks)
    : (calculatedTotalMarks > 0 ? calculatedTotalMarks : effectiveTotal * posMarks);

  const durationStr = options.duration ? `${options.duration} ${resolvePdfLanguage(options.language) === 'hi' ? 'मिनट' : 'Mins'} • ` : '';
  const langMode: PDFLanguageMode = resolvePdfLanguage(options.language);
  const isHiBooklet = langMode === 'hi';
  const isEnBooklet = langMode === 'en';
  const testId = options.testId && options.testId !== 'CBT-TEST' ? options.testId : '';

  const origin = (typeof window !== 'undefined' && window.location.origin && !window.location.origin.includes('localhost'))
    ? window.location.origin
    : 'https://www.examlyn.in';

  // Real Scannable QR code linking to Teacher Answer Key / Evaluation Portal
  const bookletSetParam = encodeURIComponent(options.bookletSet || 'A');
  const paperCodeParam = options.paperCode ? `&code=${encodeURIComponent(options.paperCode)}` : '';
  const qrTargetUrl = options.qrCodeUrl || (testId
    ? `${origin}/user/omr-portal?testId=${encodeURIComponent(testId)}&set=${bookletSetParam}&view=answer-key${paperCodeParam}`
    : (options.paperCode
      ? `${origin}/user/omr-portal?view=answer-key&code=${encodeURIComponent(options.paperCode)}`
      : `${origin}/user/tests`));
  const qrCodeDataUrl = await generateQRCodeDataUrl(qrTargetUrl);

  const langLabel = langMode === 'bilingual' ? 'Bilingual (English + हिन्दी)' : (langMode === 'hi' ? 'हिन्दी माध्यम' : 'English Edition');

  return `
    <div style="font-family: 'Inter', 'Noto Sans Devanagari', system-ui, sans-serif; padding: 4px 6px; color: #0f172a;">
      <!-- ── OFFICIAL BOOKLET COVER & HEADER STRIP ── -->
      <div style="border-bottom: 2.5px solid #1e3a8a; padding-bottom: 10px; margin-bottom: 14px;">
        <div style="display: flex; justify-content: space-between; align-items: center; gap: 10px;">
          <div style="display: flex; align-items: center; gap: 10px;">
            <img src="${logoUrl}" style="height: 42px; width: auto;" alt="Examlyn" />
            <div>
              <div style="font-size: 11px; font-weight: 800; color: #1e3a8a; text-transform: uppercase; letter-spacing: 0.5px;">
                ${coachingName ? `${coachingName} • ` : ''}EXAMLYN QUESTION BOOKLET
              </div>
              <h2 style="margin: 2px 0 0 0; font-size: 17px; font-weight: 900; color: #0f172a; line-height: 1.25;">
                ${safeTestTitle}
              </h2>
              <div style="font-size: 11px; color: #475569; font-weight: 600;">
                ${safeExamName} • ${escapeHtml(langLabel)} Question Paper Booklet
              </div>
            </div>
          </div>

          <!-- Booklet Set & Real Scannable QR Code -->
          <div style="display: flex; align-items: center; gap: 8px;">
            <div style="text-align: right; display: flex; flex-direction: column; align-items: flex-end; gap: 2px;">
              <div style="border: 2px solid #1e3a8a; padding: 2px 10px; font-family: monospace; font-size: 9px; font-weight: 900; background: #eff6ff; border-radius: 4px;">
                SET: <strong style="font-size: 15px; color: #1e3a8a;">${bookletSet}</strong>
              </div>
              <div style="font-size: 10px; font-weight: 800; color: #0f172a; margin-top: 1px;">
                ${durationStr}Qs: ${effectiveTotal} • Marks: ${totalMarks}
              </div>
              <div style="font-size: 9px; font-weight: 700; color: ${negMarks > 0 ? '#dc2626' : '#166534'};">
                Marking: +${posMarks} / ${negMarks > 0 ? `-${negMarks}` : '0 (No Negative)'}
              </div>
            </div>

            <div style="text-align: center;">
              <img src="${qrCodeDataUrl}" style="width: 58px; height: 58px; border: 1.5px solid #1e3a8a; padding: 1px; background: #fff;" alt="Online Test QR" />
              <span style="display: block; font-size: 7.5px; font-weight: 800; color: #1e3a8a; margin-top: 1px;">SCAN FOR CBT</span>
            </div>
          </div>
        </div>

        <!-- Candidate Identification Strip -->
        <div style="margin-top: 10px; display: grid; grid-template-columns: 2fr 1fr 1fr; gap: 6px; font-size: 9.5px; background: #f8fafc; padding: 6px; border: 1.5px solid #cbd5e1; border-radius: 6px;">
          <div>
            <span style="color: #64748b; font-weight: 800; display: block; margin-bottom: 2px;">${isHiBooklet ? 'उम्मीदवार का रोल नंबर:' : 'Candidate Roll Number:'}</span>
            <div style="display: flex; gap: 2px;">
              ${Array.from({ length: 10 }).map(() => '<div style="width: 16px; height: 16px; border: 1px solid #475569; background: #fff;"></div>').join('')}
            </div>
          </div>
          <div>
            <span style="color: #64748b; font-weight: 800; display: block; margin-bottom: 2px;">${isHiBooklet ? 'उम्मीदवार का पूरा नाम:' : 'Candidate Full Name:'}</span>
            <div style="border-bottom: 1px dashed #475569; height: 16px;"></div>
          </div>
          <div>
            <span style="color: #64748b; font-weight: 800; display: block; margin-bottom: 2px;">${isHiBooklet ? 'वीक्षक के हस्ताक्षर:' : 'Invigilator Signature:'}</span>
            <div style="border-bottom: 1px dashed #475569; height: 16px;"></div>
          </div>
        </div>

        <!-- Standard Commission Instructions Box -->
        <div style="margin-top: 8px; padding: 6px 10px; background: #f1f5f9; border-left: 3.5px solid #1e3a8a; border-radius: 4px; font-size: 9px; line-height: 1.45; color: #334155;">
          ${isHiBooklet ? `
            <strong>महत्वपूर्ण परीक्षा निर्देश:</strong><br />
            1. ओएमआर उत्तर पुस्तिका पर केवल नीले या काले बॉलपॉइंट पेन से गोले भरें।<br />
            2. प्रत्येक प्रश्न के चार विकल्प (A, B, C, D) हैं। सही उत्तर: +${posMarks} अंक${negMarks > 0 ? `, गलत उत्तर: -${negMarks} अंक` : ' (कोई ऋणात्मक अंकन नहीं)'}।<br />
            3. ऑनलाइन CBT टेस्ट, रैंक और उत्तर कुंजी के लिए ऊपर दिए गए QR कोड को स्कैन करें या <strong>www.examlyn.in</strong> पर जाएं।
          ` : isEnBooklet ? `
            <strong>IMPORTANT EXAMINATION INSTRUCTIONS:</strong><br />
            1. Use Blue or Black Ballpoint Pen only to darken bubbles on the OMR Response Sheet.<br />
            2. Each question has four options (A, B, C, D). Marking scheme: +${posMarks} for correct${negMarks > 0 ? `, -${negMarks} for incorrect` : ' (No negative marking)'}.<br />
            3. Scan the QR code above or visit <strong>www.examlyn.in</strong> for online CBT mode, answer key &amp; national percentile.
          ` : `
            <strong>IMPORTANT EXAMINATION INSTRUCTIONS / महत्वपूर्ण निर्देश:</strong><br />
            1. Use Blue or Black Ballpoint Pen only to darken bubbles on the OMR Response Sheet. / ओएमआर उत्तर पुस्तिका पर केवल नीले या काले बॉलपॉइंट पेन का उपयोग करें।<br />
            2. Each question consists of four alternatives (A, B, C, D). Marking scheme: +${posMarks} for correct response${negMarks > 0 ? `, -${negMarks} for incorrect response` : ' (No negative marking)'}. / प्रत्येक प्रश्न के चार विकल्प (A, B, C, D) हैं। सही उत्तर के लिए +${posMarks} अंक${negMarks > 0 ? ` तथा गलत उत्तर के लिए -${negMarks} अंक काटे जाएंगे` : ' (कोई ऋणात्मक अंकन नहीं)'}।<br />
            3. Candidates can scan the QR code printed above or visit <strong>www.examlyn.in</strong> to take this exam in live CBT mode and verify national percentiles.
          `}
        </div>
      </div>

      <!-- ── QUESTIONS LIST ── -->
      <div style="margin-top: 8px;">
        ${(() => {
          let lastSection = '';
          return questions.length > 0 ? questions.map((q, idx) => {
            const qTextObj = pickLocalizedText(q.questionText, q.questionTextHi, langMode);
            const isSubjective = q.questionType === 'subjective' || q.questionType === 'descriptive';
            const isMatch = q.questionType === 'match_the_following' && ((q.columnA && q.columnA.length > 0) || (q.columnB && q.columnB.length > 0));
            const isFillBlank = q.questionType === 'fill_blank';
            const qPosMarks = q.positiveMarks !== undefined ? Number(q.positiveMarks) : (isSubjective ? 5 : posMarks);

            // Check if section changed
            let sectionBannerHtml = '';
            if (q.sectionName && q.sectionName !== lastSection) {
              lastSection = q.sectionName;
              sectionBannerHtml = `
                <div style="margin: 20px 0 12px 0; background: #1e3a8a; color: #fff; padding: 7px 14px; border-radius: 6px; font-size: 11.5px; font-weight: 800; letter-spacing: 0.4px; display: flex; justify-content: space-between; align-items: center; break-inside: avoid; page-break-after: avoid;">
                  <span>${escapeHtml(q.sectionName)}</span>
                  <span style="font-size: 9.5px; font-weight: 700; background: rgba(255,255,255,0.2); padding: 2px 8px; border-radius: 4px;">+${qPosMarks}</span>
                </div>
              `;
            }

            const expObj = pickLocalizedText(q.explanation, q.explanationHi, langMode);

            return `
              ${sectionBannerHtml}
              <div class="page-break-avoid q-item" style="margin-bottom: 14px; padding-bottom: 10px; border-bottom: 1px solid #e2e8f0; break-inside: avoid; page-break-inside: avoid;">
                <div style="display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 4px;">
                  <div style="font-weight: 700; font-size: 12px; color: #0f172a; line-height: 1.45;">
                    <span style="color: #1e3a8a; font-weight: 800; margin-right: 4px;">${isHiBooklet ? 'प्र.' : 'Q'}${idx + 1}.</span>${escapeHtml(qTextObj.primary)}
                  </div>
                  <div style="display: flex; align-items: center; gap: 4px; flex-shrink: 0; margin-left: 8px;">
                    <span style="font-size: 9px; font-weight: 800; color: #1e3a8a; background: #eff6ff; padding: 1.5px 6px; border-radius: 4px; border: 1px solid #bfdbfe;">[${qPosMarks} ${isHiBooklet ? 'अंक' : (qPosMarks === 1 ? 'Mark' : 'Marks')}]</span>
                    ${q.subjectName ? `<span style="font-size: 8.5px; font-weight: 700; color: #475569; background: #f1f5f9; padding: 1px 6px; border-radius: 4px; border: 1px solid #e2e8f0;">${escapeHtml(q.subjectName)}</span>` : ''}
                  </div>
                </div>

                ${qTextObj.secondary ? `
                  <div style="font-weight: 600; font-size: 11.5px; color: #334155; margin-bottom: 6px; padding-left: 18px; line-height: 1.45; border-left: 2px solid #cbd5e1;">
                    ${escapeHtml(qTextObj.secondary)}
                  </div>
                ` : ''}

                ${isSubjective ? `
                  <!-- Subjective / Board Descriptive Handwriting Area -->
                  <div style="margin: 8px 0 10px 18px; border: 1.5px dashed #cbd5e1; border-radius: 6px; height: 95px; background: repeating-linear-gradient(transparent, transparent 23px, #f1f5f9 24px); position: relative;">
                    <span style="font-size: 8px; font-weight: 800; color: #94a3b8; padding: 4px 8px; display: block; text-transform: uppercase;">${isHiBooklet ? 'परीक्षार्थी के उत्तर हेतु स्थान:' : 'Candidate Answer Space:'}</span>
                  </div>
                ` : isMatch ? `
                  <!-- Match The Following Two-Column Format -->
                  <div style="margin: 8px 0 8px 18px; display: grid; grid-template-columns: 1fr 1fr; gap: 10px; background: #f8fafc; padding: 8px 12px; border-radius: 6px; border: 1px solid #e2e8f0; font-size: 11px;">
                    <div>
                      <strong style="color: #1e3a8a; font-size: 10px; display: block; margin-bottom: 4px; text-transform: uppercase;">${isHiBooklet ? 'स्तम्भ-I' : isEnBooklet ? 'List - I' : 'List - I / स्तम्भ-I'}</strong>
                      ${(q.columnA || []).map((col: any, cIdx: number) => `<div style="margin-bottom: 2px;"><strong>${String.fromCharCode(65 + cIdx)}.</strong> ${escapeHtml(typeof col === 'string' ? col : pickLocalizedText(col.text, col.textHi, langMode).primary)}</div>`).join('')}
                    </div>
                    <div>
                      <strong style="color: #1e3a8a; font-size: 10px; display: block; margin-bottom: 4px; text-transform: uppercase;">${isHiBooklet ? 'स्तम्भ-II' : isEnBooklet ? 'List - II' : 'List - II / स्तम्भ-II'}</strong>
                      ${(q.columnB || []).map((col: any, cIdx: number) => `<div style="margin-bottom: 2px;"><strong>${cIdx + 1}.</strong> ${escapeHtml(typeof col === 'string' ? col : pickLocalizedText(col.text, col.textHi, langMode).primary)}</div>`).join('')}
                    </div>
                  </div>
                  ${q.options && q.options.length > 0 ? `
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px 14px; font-size: 11px; margin-left: 18px; margin-top: 5px;">
                      ${q.options.map(opt => {
                        const lo = pickLocalizedText(opt.text, opt.textHi, langMode);
                        return `
                        <div style="display: flex; align-items: baseline; gap: 4px;">
                          <strong style="color: #1e3a8a; font-size: 11px; width: 22px; flex-shrink: 0;">(${escapeHtml(opt.id)})</strong>
                          <span style="color: #1e293b; font-weight: 500;">${escapeHtml(lo.primary)}${lo.secondary ? ` <span style="color: #64748b; font-size: 10px;">/ ${escapeHtml(lo.secondary)}</span>` : ''}</span>
                        </div>
                      `;
                      }).join('')}
                    </div>
                  ` : ''}
                ` : isFillBlank ? `
                  <!-- Fill in the Blanks Slot -->
                  <div style="margin: 8px 0 8px 18px; font-size: 11px; color: #334155;">
                    <strong>${isHiBooklet ? 'उत्तर:' : 'Answer:'}</strong> ____________________________________________________________________
                  </div>
                ` : `
                  <!-- Standard Multiple Choice Options -->
                  <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px 14px; font-size: 11px; margin-left: 18px; margin-top: 5px;">
                    ${(q.options || []).map(opt => {
                      const lo = pickLocalizedText(opt.text, opt.textHi, langMode);
                      const optHtml = lo.secondary
                        ? `${escapeHtml(lo.primary)} <span style="color: #64748b; font-size: 10px; font-weight: 600;">/ ${escapeHtml(lo.secondary)}</span>`
                        : escapeHtml(lo.primary);
                      return `
                        <div style="display: flex; align-items: baseline; gap: 4px;">
                          <strong style="color: #1e3a8a; font-size: 11px; width: 22px; flex-shrink: 0;">(${escapeHtml(opt.id)})</strong>
                          <span style="color: #1e293b; font-weight: 500;">${optHtml}</span>
                        </div>
                      `;
                    }).join('')}
                  </div>
                `}

                ${options.showSolutions && (expObj.primary || q.correctAnswer) ? `
                  <div class="explanation" style="margin-left: 18px; margin-top: 8px; background: #f0fdf4; border-left: 3.5px solid #16a34a; padding: 7px 12px; border-radius: 4px;">
                    <div style="font-size: 9.5px; font-weight: 800; color: #166534; text-transform: uppercase;">
                      ${isSubjective ? (isHiBooklet ? 'मॉडल उत्तर एवं अंक विभाजन योजना:' : 'Model Answer & Marking Scheme:') : (isHiBooklet ? 'विस्तृत हल:' : 'Detailed Solution:')}
                    </div>
                    <div style="font-size: 11px; color: #0f172a; margin-top: 3px; line-height: 1.45; white-space: pre-line;">${escapeHtml(expObj.primary || (isHiBooklet ? `सही विकल्प: (${q.correctAnswer})` : `Correct Option: (${q.correctAnswer})`))}</div>
                    ${expObj.secondary ? `<div style="font-size: 10.5px; color: #334155; margin-top: 3px; line-height: 1.45; white-space: pre-line;">${escapeHtml(expObj.secondary)}</div>` : ''}
                  </div>
                ` : ''}
              </div>
            `;
          }).join('') : `
            <p style="text-align: center; color: #64748b; padding: 40px; font-size: 12px;">
              Question booklet generated. All questions are mapped with official commission curriculum.
            </p>
          `;
        })()}
      </div>

      <!-- ── OFFICIAL MASTER ANSWER KEY / EVALUATION MATRIX ── -->
      ${questions.some(q => q.correctAnswer) ? `
        <div class="page-break-avoid" style="margin-top: 24px; padding-top: 14px; border-top: 2.5px dashed #0f172a; break-inside: avoid; page-break-inside: avoid;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
            <div style="font-size: 12px; font-weight: 900; color: #1e3a8a; text-transform: uppercase;">
              OFFICIAL MASTER ANSWER KEY & EVALUATION MATRIX (SET ${bookletSet})
            </div>
            <div style="font-size: 9.5px; color: #64748b; font-weight: 700;">
              Self-Evaluation & OMR Verification Guide
            </div>
          </div>

          <div style="display: grid; grid-template-columns: repeat(5, 1fr); gap: 4px; font-family: monospace; font-size: 9.5px;">
            ${questions.map((q, idx) => `
              <div style="display: flex; justify-content: space-between; padding: 3px 6px; border: 1px solid #cbd5e1; background: #f8fafc; border-radius: 3px;">
                <span style="font-weight: 800; color: #475569;">Q${idx + 1 < 10 ? '0' + (idx + 1) : idx + 1}</span>
                <strong style="color: ${q.correctAnswer ? '#047857' : '#94a3b8'}; font-weight: 900;">
                  ${escapeHtml(q.correctAnswer || '-')}
                </strong>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}
    </div>
  `;
};

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * 3. DOWNLOAD ACTIONS FOR STUDENTS AND COACHING INSTITUTES
 * ─────────────────────────────────────────────────────────────────────────────
 */

// Print 1-Page OMR Answer Sheet
export const downloadOMRSheetOnlyPDF = async (
  testTitle: string,
  examName: string,
  totalQuestions: number = 100,
  coachingNameOrOptions?: string | OMRKitOptions
) => {
  const options: OMRKitOptions = typeof coachingNameOrOptions === 'string'
    ? { coachingName: coachingNameOrOptions }
    : (coachingNameOrOptions || {});

  const html = await buildOMRSheetHtml(testTitle, examName, totalQuestions, options, false);
  const cleanName = (options.coachingName || examName).replace(/\s+/g, '_');
  printDocument(html, `${cleanName}_OMR_Sheet_Set_${options.bookletSet || 'A'}.pdf`);
};

// Print Question Booklet
export const downloadQuestionPaperOnlyPDF = async (
  testTitle: string,
  examName: string,
  totalQuestions: number = 100,
  questions: QuestionExportItem[] = [],
  coachingNameOrOptions?: string | OMRKitOptions
) => {
  const options: OMRKitOptions = typeof coachingNameOrOptions === 'string'
    ? { coachingName: coachingNameOrOptions }
    : (coachingNameOrOptions || {});

  const html = await buildQuestionBookletHtml(testTitle, examName, totalQuestions, questions, options);
  const cleanName = (options.coachingName || examName).replace(/\s+/g, '_');
  printDocument(html, `${cleanName}_Question_Booklet_Set_${options.bookletSet || 'A'}.pdf`);
};

// Print Official Board Model Paper with Marking Scheme & Solutions Blueprint
export const downloadBoardSamplePaperWithSolutionsPDF = async (
  testTitle: string,
  examName: string,
  totalQuestions: number = 100,
  questions: QuestionExportItem[] = [],
  coachingNameOrOptions?: string | OMRKitOptions
) => {
  const options: OMRKitOptions = typeof coachingNameOrOptions === 'string'
    ? { coachingName: coachingNameOrOptions, showSolutions: true }
    : { ...(coachingNameOrOptions || {}), showSolutions: true };

  const html = await buildQuestionBookletHtml(testTitle, examName, totalQuestions, questions, options);
  const cleanName = (options.coachingName || examName).replace(/\s+/g, '_');
  printDocument(html, `${cleanName}_Official_Marking_Scheme_Solutions.pdf`);
};

// Print Official Master Answer Key Only (with QR Code + Paper Code)
export const downloadAnswerKeyOnlyPDF = async (
  testTitle: string,
  examName: string,
  questions: QuestionExportItem[] = [],
  options: OMRKitOptions = {}
) => {
  const safeTitle = escapeHtml(testTitle);
  const safeExam = escapeHtml(examName);
  const coaching = escapeHtml(options.coachingName || 'EXAMLYN');
  const code = escapeHtml(options.paperCode || (options.testId ? options.testId.slice(-6).toUpperCase() : 'KEY'));
  const origin = (typeof window !== 'undefined' && window.location.origin && !window.location.origin.includes('localhost'))
    ? window.location.origin
    : 'https://www.examlyn.in';
  const qrUrl = options.qrCodeUrl || (options.paperCode
    ? `${origin}/user/omr-portal?view=answer-key&code=${encodeURIComponent(options.paperCode)}`
    : (options.testId
      ? `${origin}/user/omr-portal?testId=${encodeURIComponent(options.testId)}&view=answer-key`
      : `${origin}/user/omr-portal`));
  const qrData = await generateQRCodeDataUrl(qrUrl);

  const keyCells = questions.map((q, idx) => `
    <div style="border: 1px solid #cbd5e1; border-radius: 6px; padding: 6px; text-align: center; background: #f8fafc;">
      <div style="font-size: 9px; color: #64748b; font-weight: 700;">Q${idx + 1}</div>
      <div style="font-size: 13px; font-weight: 900; color: #0B5CAD;">${escapeHtml(q.correctAnswer || '-')}</div>
    </div>
  `).join('');

  const keyLangMode = resolvePdfLanguage(options.language);
  const explanations = questions.map((q, idx) => {
    const expObj = pickLocalizedText(q.explanation, q.explanationHi, keyLangMode);
    if (!expObj.primary) return '';
    return `
      <div style="padding: 6px 8px; border-bottom: 1px dashed #e2e8f0; font-size: 10.5px; break-inside: avoid;">
        <strong>${keyLangMode === 'hi' ? 'प्र.' : 'Q'}${idx + 1} (${escapeHtml(q.correctAnswer || '-')}):</strong> ${escapeHtml(expObj.primary)}${expObj.secondary ? `<div style="color:#475569;margin-top:2px;">${escapeHtml(expObj.secondary)}</div>` : ''}
      </div>
    `;
  }).join('');

  const html = `
    <div style="padding: 8px; font-family: 'Inter', 'Noto Sans Devanagari', sans-serif;">
      <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 2.5px solid #0B5CAD; padding-bottom: 10px; margin-bottom: 14px;">
        <div>
          <div style="font-size: 10px; font-weight: 800; color: #0B5CAD; text-transform: uppercase;">${coaching} • OFFICIAL ANSWER KEY</div>
          <h2 style="margin: 2px 0; font-size: 17px; font-weight: 900; color: #0f172a;">${safeTitle}</h2>
          <div style="font-size: 11px; color: #475569;">${safeExam} • Set ${escapeHtml(options.bookletSet || 'A')} • Paper Code: <strong>${code}</strong> • ${questions.length} Questions</div>
        </div>
        <div style="text-align: center;">
          <img src="${qrData}" style="width: 68px; height: 68px; border: 1.5px solid #0f172a; padding: 2px; background: #fff;" alt="Answer Key QR" />
          <div style="font-size: 7.5px; font-weight: 800; color: #0B5CAD;">SCAN FOR KEY</div>
        </div>
      </div>
      <div style="display: grid; grid-template-columns: repeat(8, 1fr); gap: 6px; margin-bottom: 18px;">
        ${keyCells || '<div style="grid-column: span 8; padding: 12px; text-align: center; color: #64748b;">No questions loaded from server.</div>'}
      </div>
      ${explanations ? `<h3 style="font-size: 12px; font-weight: 900; color: #0B5CAD; border-bottom: 1.5px solid #0B5CAD; padding-bottom: 4px; margin-bottom: 6px;">Detailed Explanations</h3>${explanations}` : ''}
    </div>
  `;
  printDocument(html, `${testTitle}_Answer_Key_${code}.pdf`);
};

// Download Standalone Scannable QR Code Card (PNG) for Teachers
export const downloadQRCardPNG = async (url: string, title: string, paperCode?: string) => {
  const qrDataUrl = await generateQRCodeDataUrl(url);
  const canvas = document.createElement('canvas');
  canvas.width = 480;
  canvas.height = 580;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#0B5CAD';
  ctx.lineWidth = 8;
  ctx.strokeRect(12, 12, canvas.width - 24, canvas.height - 24);

  ctx.fillStyle = '#0B5CAD';
  ctx.font = 'bold 20px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('EXAMLYN • ANSWER KEY QR', canvas.width / 2, 54);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 16px Inter, sans-serif';
  ctx.fillText(String(title || 'Question Paper').slice(0, 38), canvas.width / 2, 86);

  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = (err) => reject(err);
    img.src = qrDataUrl;
  });
  ctx.drawImage(img, 90, 108, 300, 300);

  if (paperCode) {
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 22px monospace';
    ctx.fillText(`CODE: ${paperCode}`, canvas.width / 2, 450);
  }
  ctx.fillStyle = '#475569';
  ctx.font = '13px Inter, sans-serif';
  ctx.fillText('Scan with phone camera to view Official Answer Key', canvas.width / 2, 488);
  ctx.fillStyle = '#64748b';
  ctx.font = '11px Inter, sans-serif';
  ctx.fillText('Examlyn • Developed by SumioTech', canvas.width / 2, 542);

  const a = document.createElement('a');
  a.href = canvas.toDataURL('image/png');
  a.download = `Examlyn_QR_${(paperCode || 'Paper').replace(/[^a-zA-Z0-9_-]/g, '_')}.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
};

// Print Complete Teacher Master Pack (OMR Answer Sheet + Question Booklet + Master Key)
export const downloadOMRKitPDF = async (
  testTitle: string,
  examName: string,
  totalQuestions: number = 100,
  questions: QuestionExportItem[] = [],
  coachingNameOrOptions?: string | OMRKitOptions
) => {
  const options: OMRKitOptions = typeof coachingNameOrOptions === 'string'
    ? { coachingName: coachingNameOrOptions }
    : (coachingNameOrOptions || {});

  const omrPage = await buildOMRSheetHtml(testTitle, examName, totalQuestions, options, true);
  const bookletPage = await buildQuestionBookletHtml(testTitle, examName, totalQuestions, questions, options);
  const cleanName = (options.coachingName || examName).replace(/\s+/g, '_');
  printDocument(omrPage + bookletPage, `${cleanName}_Complete_Teacher_Pack.pdf`);
};

// Print Candidate Scorecard with AIR Rank & Verification QR Code
export const downloadScorecardPDF = async (data: ScorecardExportData) => {
  const verificationUrl = `https://www.examlyn.in/user/results/${encodeURIComponent(data.rollNumber || 'SCORECARD')}`;
  const qrCodeDataUrl = await generateQRCodeDataUrl(verificationUrl);
  const logoUrl = escapeHtml(getLogoAssetUrl());

  const html = `
    <div class="header">
      <div style="display: flex; align-items: center; gap: 12px;">
        <img src="${logoUrl}" style="height: 40px; width: auto; object-fit: contain;" alt="Examlyn" />
        <div>
          <h1 class="header-title">Candidate Merit Scorecard</h1>
          <div class="header-subtitle">${escapeHtml(data.examName)} • ${escapeHtml(data.testTitle)}</div>
        </div>
      </div>
      <div style="display: flex; align-items: center; gap: 10px;">
        <span class="badge" style="font-size: 13px; padding: 4px 12px;">All India Rank #${escapeHtml(data.allIndiaRank)}</span>
        <img src="${qrCodeDataUrl}" style="width: 50px; height: 50px; border: 1.5px solid #1e3a8a; padding: 1px;" alt="Verify Scorecard" />
      </div>
    </div>

    <div style="margin-bottom: 16px; display: flex; justify-content: space-between; font-size: 12px; color: #334155; background: #f8fafc; padding: 10px 14px; border-radius: 8px; border: 1.5px solid #cbd5e1;">
      <div>Candidate Name: <strong>${escapeHtml(data.userName)}</strong></div>
      <div>Roll Number: <strong style="font-family: monospace; color: #1e3a8a;">${escapeHtml(data.rollNumber || 'N/A')}</strong></div>
      <div>Submission Date: <strong>${escapeHtml(data.submitDate)}</strong></div>
    </div>

    <div class="grid-stats">
      <div class="stat-box">
        <div class="stat-label">Total Score</div>
        <div class="stat-value" style="color: #2563eb;">${data.score} / ${data.totalMarks}</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">All India Rank</div>
        <div class="stat-value" style="color: #d97706;">#${data.allIndiaRank} <span style="font-size: 10px; font-weight: normal; color: #64748b;">/ ${data.totalParticipants}</span></div>
      </div>
      <div class="stat-box">
        <div class="stat-label">Accuracy</div>
        <div class="stat-value" style="color: #059669;">${data.accuracy}%</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">National Percentile</div>
        <div class="stat-value" style="color: #7c3aed;">${data.percentile}%ile</div>
      </div>
    </div>

    <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 20px;">
      <div style="padding: 10px; background: #ecfdf5; border-radius: 6px; border: 1px solid #a7f3d0; text-align: center;">
        <span style="font-size: 11px; color: #047857; font-weight: 700;">Correct Answers</span>
        <div style="font-size: 16px; font-weight: 800; color: #059669;">${data.correctCount} Qs</div>
      </div>
      <div style="padding: 10px; background: #fef2f2; border-radius: 6px; border: 1px solid #fecaca; text-align: center;">
        <span style="font-size: 11px; color: #b91c1c; font-weight: 700;">Incorrect Answers</span>
        <div style="font-size: 16px; font-weight: 800; color: #dc2626;">${data.wrongCount} Qs</div>
      </div>
      <div style="padding: 10px; background: #fffbeb; border-radius: 6px; border: 1px solid #fde68a; text-align: center;">
        <span style="font-size: 11px; color: #b45309; font-weight: 700;">Time Spent</span>
        <div style="font-size: 16px; font-weight: 800; color: #d97706;">${data.timeSpentStr}</div>
      </div>
    </div>

    ${data.sectionBreakdown && data.sectionBreakdown.length > 0 ? `
      <h3 style="font-size: 13.5px; font-weight: 800; margin-bottom: 8px; color: #1e293b;">Section-wise Performance Breakdown</h3>
      <table>
        <thead>
          <tr>
            <th>Section Name</th>
            <th>Score Obtained</th>
            <th>Maximum Marks</th>
            <th>Accuracy Rate</th>
          </tr>
        </thead>
        <tbody>
          ${data.sectionBreakdown.map(sec => `
            <tr>
              <td><strong>${escapeHtml(sec.sectionName)}</strong></td>
              <td style="font-weight: 700; color: #2563eb;">${escapeHtml(sec.score)}</td>
              <td>${escapeHtml(sec.maxScore)}</td>
              <td style="font-weight: 700; color: ${sec.accuracy >= 70 ? '#059669' : '#dc2626'};">${escapeHtml(sec.accuracy)}%</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    ` : ''}
  `;

  printDocument(html, `${data.testTitle}_Scorecard.pdf`);
};

// Print Question Paper with Detailed Solutions
export const downloadQuestionPaperPDF = async (
  testTitle: string, 
  examName: string, 
  questions: QuestionExportItem[], 
  coachingName?: string,
  options?: OMRKitOptions
) => {
  const mergedOptions: OMRKitOptions = {
    ...(options || {}),
    coachingName: coachingName || options?.coachingName,
    showSolutions: true
  };
  const html = await buildQuestionBookletHtml(testTitle, examName, questions.length, questions, mergedOptions);
  printDocument(html, `${testTitle}_QuestionPaper_Solutions.pdf`);
};

// Print Official Exam Syllabus Sheet
export const downloadSyllabusPDF = (data: SyllabusExportData) => {
  const logoUrl = escapeHtml(getLogoAssetUrl());
  const html = `
    <div class="header">
      <div style="display: flex; align-items: center; gap: 12px;">
        <img src="${logoUrl}" style="height: 38px; width: auto; object-fit: contain;" alt="Examlyn" />
        <div>
          <h1 class="header-title">${escapeHtml(data.examName)} - Syllabus</h1>
          <div class="header-subtitle">${escapeHtml(data.conductingBody)} • Exam Pattern &amp; Weightage</div>
        </div>
      </div>
      <div>
        <span class="badge">Syllabus Blueprint</span>
      </div>
    </div>

    <div class="grid-stats">
      <div class="stat-box">
        <div class="stat-label">Duration</div>
        <div class="stat-value">${data.durationMinutes} Mins</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">Total Marks</div>
        <div class="stat-value">${data.totalMarks}</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">Marking Scheme</div>
        <div class="stat-value" style="color: #059669;">+${data.positiveMarks} / -${data.negativeMarks}</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">Eligibility</div>
        <div class="stat-value" style="font-size: 13px;">${data.qualification || 'Graduate / 10+2'}</div>
      </div>
    </div>

    ${data.sections && data.sections.length > 0 ? `
      <h3 style="font-size: 13.5px; font-weight: 800; margin-bottom: 8px; color: #1e293b;">Examination Structure & Section Weightage</h3>
      <table>
        <thead>
          <tr>
            <th>Section / Subject Name</th>
            <th>Number of Questions</th>
            <th>Maximum Marks</th>
          </tr>
        </thead>
        <tbody>
          ${data.sections.map(s => `
            <tr>
              <td><strong>${escapeHtml(s.name)}</strong></td>
              <td>${escapeHtml(s.questionsCount)} Questions</td>
              <td style="font-weight: 700; color: #2563eb;">${escapeHtml(s.marks)} Marks</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    ` : ''}

    <h3 style="font-size: 13.5px; font-weight: 800; margin-top: 20px; margin-bottom: 8px; color: #1e293b;">Subject-wise Chapter Breakdown</h3>
    ${data.chapters.map(ch => `
      <div class="page-break-avoid" style="margin-bottom: 16px;">
        <h4 style="font-size: 12.5px; font-weight: 800; color: #1e3a8a; margin: 0 0 6px 0; border-left: 3px solid #1e3a8a; padding-left: 6px;">
          ${escapeHtml(ch.subjectName)}
        </h4>
        <table>
          <thead>
            <tr>
              <th style="width: 28%;">Chapter / Topic</th>
              <th style="width: 18%;">Weightage</th>
              <th>Key Examination Focus</th>
            </tr>
          </thead>
          <tbody>
            ${ch.topics.map(t => `
              <tr>
                <td><strong>${escapeHtml(t.name)}</strong></td>
                <td style="font-weight: 700; color: #d97706;">${escapeHtml(t.weightage)}</td>
                <td style="color: #475569;">${escapeHtml(t.description)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `).join('')}
  `;

  printDocument(html, `${data.examName}_Official_Syllabus.pdf`);
};

// Print Official Study Capsule / Notes
export const downloadNotePDF = (note: {
  title: string;
  category?: string;
  subjectId?: { name?: string };
  subjectName?: string;
  readTimeMinutes?: number;
  content?: string;
  contentMarkdown?: string;
  description?: string;
  updatedAt?: string;
}) => {
  const subject = note.subjectId?.name || note.subjectName || note.category || 'High-Yield Revision Capsule';
  const readTime = note.readTimeMinutes || 5;
  const rawContent = note.contentMarkdown || note.content || '';

  const renderMarkdown = (text: string) => {
    const lines = text.split('\n');
    let html = '';
    let inList = false;

    const formatInline = (raw: string) =>
      escapeHtml(raw)
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*?)\*/g, '<em>$1</em>');

    lines.forEach(line => {
      const trimmed = line.trim();
      if (!trimmed) {
        if (inList) { html += '</ul>'; inList = false; }
        return;
      }

      if (trimmed.startsWith('### ')) {
        if (inList) { html += '</ul>'; inList = false; }
        html += `<h3 style="font-size: 13.5px; font-weight: 800; color: #1e3a8a; margin-top: 14px; margin-bottom: 6px; padding-bottom: 4px; border-bottom: 1.5px solid #e2e8f0;">${formatInline(trimmed.replace('### ', ''))}</h3>`;
      } else if (trimmed.startsWith('## ')) {
        if (inList) { html += '</ul>'; inList = false; }
        html += `<h2 style="font-size: 15px; font-weight: 900; color: #0f172a; margin-top: 18px; margin-bottom: 8px; border-left: 3.5px solid #2563eb; padding-left: 8px;">${formatInline(trimmed.replace('## ', ''))}</h2>`;
      } else if (trimmed.startsWith('# ')) {
        if (inList) { html += '</ul>'; inList = false; }
        html += `<h1 style="font-size: 17px; font-weight: 900; color: #0f172a; margin-top: 20px; margin-bottom: 10px;">${formatInline(trimmed.replace('# ', ''))}</h1>`;
      } else if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
        if (!inList) { html += '<ul style="margin: 6px 0; padding-left: 18px;">'; inList = true; }
        html += `<li style="margin-bottom: 4px; color: #334155; font-size: 11.5px; line-height: 1.55;">${formatInline(trimmed.replace(/^[-*]\s+/, ''))}</li>`;
      } else {
        if (inList) { html += '</ul>'; inList = false; }
        html += `<p style="margin: 6px 0; font-size: 11.5px; color: #334155; line-height: 1.55;">${formatInline(trimmed)}</p>`;
      }
    });

    if (inList) { html += '</ul>'; }
    return html;
  };

  const parsedBody = renderMarkdown(rawContent);
  const logoUrl = escapeHtml(getLogoAssetUrl());

  const html = `
    <div class="header">
      <div style="display: flex; align-items: center; gap: 12px;">
        <img src="${logoUrl}" style="height: 38px; width: auto; object-fit: contain;" alt="Examlyn" />
        <div>
          <div style="font-size: 10.5px; font-weight: 800; letter-spacing: 1.5px; color: #1e3a8a; text-transform: uppercase;">
            EXAMLYN STUDY NOTE
          </div>
          <div style="font-size: 11px; color: #475569; font-weight: 600;">
            Curriculum-Mapped Revision Material • Print Edition
          </div>
        </div>
      </div>

      <div style="text-align: right;">
        <span class="badge">Print Edition</span>
        <div style="font-size: 9.5px; color: #64748b; margin-top: 3px;">
          ${new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
        </div>
      </div>
    </div>

    <div style="background: #1e3a8a; color: #fff; padding: 16px 20px; border-radius: 10px; margin-bottom: 14px;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
        <span style="font-size: 9.5px; font-weight: 800; letter-spacing: 1px; text-transform: uppercase; background: rgba(255,255,255,0.15); padding: 2px 8px; border-radius: 4px;">
          ${escapeHtml(subject)}
        </span>
        <span style="font-size: 10.5px; opacity: 0.9;">${escapeHtml(readTime)} min read</span>
      </div>
      <h1 style="font-size: 19px; font-weight: 800; margin: 0 0 4px 0; line-height: 1.3; color: #ffffff;">
        ${escapeHtml(note.title)}
      </h1>
      <p style="font-size: 11.5px; opacity: 0.85; margin: 0; line-height: 1.45;">
        ${escapeHtml(note.description || 'Key formulas, concepts, and revision highlights.')}
      </p>
    </div>

    <div style="background: #ffffff; border: 1px solid #cbd5e1; border-radius: 8px; padding: 18px; margin-bottom: 18px; line-height: 1.55;">
      ${parsedBody}
    </div>
  `;

  const cleanTitle = (note.title || 'Examlyn_Study_Capsule').replace(/[^a-zA-Z0-9_\u0900-\u097F]/g, '_').substring(0, 50);
  printDocument(html, `${cleanTitle}_StudyCapsule.pdf`);
};

export default {
  printDocument,
  generateQRCodeDataUrl,
  buildOMRSheetHtml,
  buildQuestionBookletHtml,
  downloadOMRSheetOnlyPDF,
  downloadQuestionPaperOnlyPDF,
  downloadOMRKitPDF,
  downloadScorecardPDF,
  downloadQuestionPaperPDF,
  downloadSyllabusPDF,
  downloadNotePDF
};
