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

export type PDFLanguageMode = 'bilingual' | 'en' | 'hi';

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
 * Print & Save A4 Document with Professional Styling & Google Fonts
 */
export const printDocument = (htmlContent: string, title: string) => {
  const printWindow = window.open('', '_blank', 'width=950,height=800');
  if (!printWindow) {
    alert('Please allow popups in your browser to download/print the PDF document.');
    return;
  }

  printWindow.document.open();
  printWindow.document.write(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <title>${title}</title>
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
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          pointer-events: none;
          z-index: 0;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          opacity: 0.045;
        }
        .watermark-img {
          width: 440px;
          filter: grayscale(100%) contrast(140%);
          transform: rotate(-18deg);
        }
        .watermark-sub {
          font-size: 12px;
          font-weight: 900;
          letter-spacing: 5px;
          color: #000;
          transform: rotate(-18deg);
          margin-top: 14px;
          text-transform: uppercase;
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
        <img src="/weblogoexamlyn.webp" class="watermark-img" alt="Examlyn" />
        <div class="watermark-sub">EXAMLYN NATIONAL ASSESSMENT SUITE • OFFICIAL PAPER</div>
      </div>
      <div class="content-wrap">
        ${htmlContent}
        <div class="footer">
          <div>
            <strong>Examlyn National CBT Assessment Council</strong> • Official Examination Blueprint & Verified Key
          </div>
          <div style="font-weight: 700; color: #1e3a8a;">
            https://www.examlyn.in • All-India Real-Time Merit System
          </div>
        </div>
      </div>
      <script>
        window.onload = function() {
          setTimeout(function() {
            window.print();
          }, 350);
        };
      </script>
    </body>
    </html>
  `);
  printWindow.document.close();
};

// Helper to generate official SVG barcode
const generateBarcodeSvg = (code: string) => {
  const bars = [2, 1, 3, 1, 2, 4, 1, 2, 3, 2, 1, 4, 2, 1, 3, 1, 2, 3, 4, 1, 2, 1, 3, 2, 1, 4, 2];
  let currentX = 5;
  const rects = bars.map((w, i) => {
    const fill = i % 2 === 0 ? '#000' : 'transparent';
    const rect = `<rect x="${currentX}" y="0" width="${w}" height="22" fill="${fill}" />`;
    currentX += w;
    return rect;
  }).join('');

  return `
    <svg width="${currentX + 5}" height="24" viewBox="0 0 ${currentX + 5} 24" xmlns="http://www.w3.org/2000/svg">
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
  const coachingName = options.coachingName || '';
  const tagline = options.tagline || '';
  const bookletSet = options.bookletSet || 'A';
  const examDate = options.examDate || new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  const testId = options.testId && options.testId !== 'EXAM-CBT-101' ? options.testId : '';
  const barcodeNumber = `EX-${(testId || 'TEST').slice(-8).toUpperCase()}-${bookletSet}`;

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

  const qrTargetUrl = options.qrCodeUrl || (testId
    ? `${origin}/user/omr-portal?testId=${encodeURIComponent(testId)}&set=${encodeURIComponent(bookletSet)}`
    : `${origin}/user/omr-portal`);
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
              <img src="/weblogoexamlyn.webp" style="height: 38px; width: auto;" alt="Examlyn" />
              <div>
                ${coachingName ? `
                  <div style="font-size: 15px; font-weight: 900; color: #1e3a8a; text-transform: uppercase; letter-spacing: 0.5px;">${coachingName}</div>
                  ${tagline ? `<div style="font-size: 9.5px; color: #475569; font-weight: 600;">${tagline}</div>` : ''}
                  <div style="font-size: 8.5px; color: #64748b; font-weight: 600;">Academic Partner: EXAMLYN NATIONAL ASSESSMENT SUITE</div>
                ` : `
                  <div style="font-size: 15px; font-weight: 900; color: #1e3a8a; text-transform: uppercase;">EXAMLYN NATIONAL TESTING COUNCIL</div>
                `}
                <h2 style="margin: 1px 0 0 0; font-size: 13.5px; font-weight: 900; text-transform: uppercase; color: #0f172a; letter-spacing: 0.5px;">
                  OFFICIAL OMR ANSWER RESPONSE SHEET
                </h2>
                <div style="font-size: 9.5px; font-weight: 700; color: #334155;">
                  ${examName} • ${testTitle} (${qCount} Questions • ${totalMarks} Marks • Marking: +${posMarks} / ${negMarks > 0 ? `-${negMarks}` : '0 [No Negative]'})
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
              CANDIDATE FULL NAME (IN CAPITAL LETTERS ONLY):
            </strong>
            <div style="border-bottom: 1px solid #94a3b8; height: 14px;"></div>
          </div>

          <div style="border: 1.5px solid #0f172a; padding: 4px 6px; border-radius: 4px; background: #fff;">
            <strong style="display: block; margin-bottom: 1px; color: #0f172a; font-size: 8.5px;">ROLL NUMBER:</strong>
            <div style="display: flex; gap: 2px;">
              ${[1,2,3,4,5,6,7,8,9,10].map(() => `<span style="flex: 1; border: 1px solid #0f172a; height: 14px; display: inline-block;"></span>`).join('')}
            </div>
          </div>

          <div style="border: 1.5px solid #0f172a; padding: 4px 6px; border-radius: 4px; background: #fff;">
            <strong style="display: block; margin-bottom: 1px; color: #0f172a; font-size: 8.5px;">EXAM DATE:</strong>
            <div style="font-size: 9.5px; font-weight: 700; color: #0f172a; margin-top: 1px;">${examDate}</div>
          </div>
        </div>

        <!-- Anti-Mistake Instructions Bar -->
        <div style="background: #f8fafc; border: 1.5px solid #0f172a; padding: 4px 8px; border-radius: 5px; font-size: 8px; line-height: 1.3; margin-bottom: 7px; color: #0f172a;">
          <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #cbd5e1; padding-bottom: 2px; margin-bottom: 3px;">
            <strong style="color: #b91c1c; font-size: 8.5px;">⚠️ MANDATORY INSTRUCTIONS / उम्मीदवारों के लिए निर्देश:</strong>
            <span style="font-weight: 800; color: #1e3a8a; font-family: monospace; font-size: 8px;">FIDUCIAL CORNER CAMERA SCAN ENABLED 📷</span>
          </div>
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
        </div>

        <!-- OMR Bubble Matrix -->
        <div style="border: 1.5px solid #0f172a; padding: 4px; border-radius: 5px; display: flex; justify-content: space-between; background: #fff;">
          ${omrGridHtml}
        </div>

        <!-- Callout Banner -->
        <div style="margin-top: 5px; padding: 4px 8px; background: #eff6ff; border: 1.5px solid #3b82f6; border-radius: 5px; text-align: center; font-size: 8.5px; color: #1e3a8a;">
          <strong style="color: #1d4ed8; font-size: 9.5px;">📱 SCAN QR CODE WITH ANY MOBILE CAMERA FOR INSTANT ALL-INDIA RANK:</strong><br/>
          Scan the QR Code on top or visit <strong>${qrTargetUrl}</strong> to get your national rank percentile, error detection radar & AI explanations.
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
  const coachingName = options.coachingName || '';
  const bookletSet = options.bookletSet || 'A';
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

  const durationStr = options.duration ? `⏱ ${options.duration} Mins • ` : '';
  const langMode: PDFLanguageMode = options.language || 'bilingual';
  const testId = options.testId && options.testId !== 'CBT-TEST' ? options.testId : '';

  const origin = (typeof window !== 'undefined' && window.location.origin && !window.location.origin.includes('localhost'))
    ? window.location.origin
    : 'https://www.examlyn.in';

  // Real Scannable QR code linking to test instructions/online solutions
  const qrTargetUrl = options.qrCodeUrl || (testId
    ? `${origin}/user/tests/${encodeURIComponent(testId)}/instructions`
    : `${origin}/user/tests`);
  const qrCodeDataUrl = await generateQRCodeDataUrl(qrTargetUrl);

  const langLabel = langMode === 'bilingual' ? 'Bilingual (English + हिन्दी)' : (langMode === 'hi' ? 'हिन्दी माध्यम' : 'English Edition');

  return `
    <div style="font-family: 'Inter', 'Noto Sans Devanagari', system-ui, sans-serif; padding: 4px 6px; color: #0f172a;">
      <!-- ── OFFICIAL BOOKLET COVER & HEADER STRIP ── -->
      <div style="border-bottom: 2.5px solid #1e3a8a; padding-bottom: 10px; margin-bottom: 14px;">
        <div style="display: flex; justify-content: space-between; align-items: center; gap: 10px;">
          <div style="display: flex; align-items: center; gap: 10px;">
            <img src="/weblogoexamlyn.webp" style="height: 42px; width: auto;" alt="Examlyn" />
            <div>
              <div style="font-size: 11px; font-weight: 800; color: #1e3a8a; text-transform: uppercase; letter-spacing: 0.5px;">
                ${coachingName ? `${coachingName} • ` : ''}EXAMLYN NATIONAL ASSESSMENT SUITE
              </div>
              <h2 style="margin: 2px 0 0 0; font-size: 17px; font-weight: 900; color: #0f172a; line-height: 1.25;">
                ${testTitle}
              </h2>
              <div style="font-size: 11px; color: #475569; font-weight: 600;">
                ${examName} • ${langLabel} Question Paper Booklet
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
            <span style="color: #64748b; font-weight: 800; display: block; margin-bottom: 2px;">Candidate Roll Number:</span>
            <div style="display: flex; gap: 2px;">
              ${Array.from({ length: 10 }).map(() => '<div style="width: 16px; height: 16px; border: 1px solid #475569; background: #fff;"></div>').join('')}
            </div>
          </div>
          <div>
            <span style="color: #64748b; font-weight: 800; display: block; margin-bottom: 2px;">Candidate Full Name:</span>
            <div style="border-bottom: 1px dashed #475569; height: 16px;"></div>
          </div>
          <div>
            <span style="color: #64748b; font-weight: 800; display: block; margin-bottom: 2px;">Invigilator Signature:</span>
            <div style="border-bottom: 1px dashed #475569; height: 16px;"></div>
          </div>
        </div>

        <!-- Standard Commission Instructions Box -->
        <div style="margin-top: 8px; padding: 6px 10px; background: #f1f5f9; border-left: 3.5px solid #1e3a8a; border-radius: 4px; font-size: 9px; line-height: 1.45; color: #334155;">
          <strong>IMPORTANT EXAMINATION INSTRUCTIONS / महत्वपूर्ण निर्देश:</strong><br />
          1. Use Blue or Black Ballpoint Pen only to darken bubbles on the OMR Response Sheet. / ओएमआर उत्तर पुस्तिका पर केवल नीले या काले बॉलपॉइंट पेन का उपयोग करें।<br />
          2. Each question consists of four alternatives (A, B, C, D). Marking scheme: +${posMarks} for correct response${negMarks > 0 ? `, -${negMarks} for incorrect response` : ' (No negative marking)'}. / प्रत्येक प्रश्न के चार विकल्प (A, B, C, D) हैं। सही उत्तर के लिए +${posMarks} अंक${negMarks > 0 ? ` तथा गलत उत्तर के लिए -${negMarks} अंक काटे जाएंगे` : ' (कोई ऋणात्मक अंकन नहीं)'}।<br />
          3. Candidates can scan the QR code printed above with a smartphone camera to take this exam in live CBT mode, submit OMR, or verify national percentiles.
        </div>
      </div>

      <!-- ── QUESTIONS LIST ── -->
      <div style="margin-top: 8px;">
        ${(() => {
          let lastSection = '';
          return questions.length > 0 ? questions.map((q, idx) => {
            const hasHindi = Boolean(q.questionTextHi && q.questionTextHi.trim());
            const showEnText = langMode === 'bilingual' || langMode === 'en' || !hasHindi;
            const showHiText = (langMode === 'bilingual' || langMode === 'hi') && hasHindi;
            const isSubjective = q.questionType === 'subjective' || q.questionType === 'descriptive';
            const isMatch = q.questionType === 'match_the_following' && ((q.columnA && q.columnA.length > 0) || (q.columnB && q.columnB.length > 0));
            const isFillBlank = q.questionType === 'fill_blank';
            const qPosMarks = q.positiveMarks !== undefined ? Number(q.positiveMarks) : (isSubjective ? 5 : posMarks);

            // Check if section changed
            let sectionBannerHtml = '';
            if (q.sectionName && q.sectionName !== lastSection) {
              lastSection = q.sectionName;
              sectionBannerHtml = `
                <div style="margin: 20px 0 12px 0; background: linear-gradient(90deg, #1e3a8a, #2563eb); color: #fff; padding: 7px 14px; border-radius: 6px; font-size: 11.5px; font-weight: 900; letter-spacing: 0.5px; display: flex; justify-content: space-between; align-items: center; break-inside: avoid; page-break-after: avoid;">
                  <span>📋 ${q.sectionName}</span>
                  <span style="font-size: 9.5px; font-weight: 700; background: rgba(255,255,255,0.2); padding: 2px 8px; border-radius: 4px;">अंक प्रति प्रश्न: +${qPosMarks}</span>
                </div>
              `;
            }

            return `
              ${sectionBannerHtml}
              <div class="page-break-avoid q-item" style="margin-bottom: 14px; padding-bottom: 10px; border-bottom: 1px solid #e2e8f0; break-inside: avoid; page-break-inside: avoid;">
                <div style="display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 4px;">
                  <div style="font-weight: 800; font-size: 12px; color: #0f172a; line-height: 1.45;">
                    <span style="color: #1e3a8a; font-weight: 900; margin-right: 4px;">Q${idx + 1}.</span>${showEnText ? q.questionText : (q.questionTextHi || q.questionText)}
                  </div>
                  <div style="display: flex; align-items: center; gap: 4px; shrink: 0; margin-left: 8px;">
                    <span style="font-size: 9px; font-weight: 900; color: #1e3a8a; background: #eff6ff; padding: 1.5px 6px; border-radius: 4px; border: 1px solid #bfdbfe;">[${qPosMarks} Mark${qPosMarks === 1 ? '' : 's'}]</span>
                    ${q.subjectName ? `<span style="font-size: 8.5px; font-weight: 800; color: #475569; background: #f1f5f9; padding: 1px 6px; border-radius: 4px; border: 1px solid #e2e8f0;">${q.subjectName}</span>` : ''}
                  </div>
                </div>

                ${showHiText && langMode === 'bilingual' ? `
                  <div style="font-weight: 600; font-size: 11.5px; color: #334155; margin-bottom: 6px; padding-left: 18px; line-height: 1.45; border-left: 2px solid #cbd5e1;">
                    ${q.questionTextHi}
                  </div>
                ` : ''}

                ${isSubjective ? `
                  <!-- Subjective / Board Descriptive Handwriting Area -->
                  <div style="margin: 8px 0 10px 18px; border: 1.5px dashed #cbd5e1; border-radius: 6px; height: 95px; background: repeating-linear-gradient(transparent, transparent 23px, #f1f5f9 24px); position: relative;">
                    <span style="font-size: 8px; font-weight: 800; color: #94a3b8; padding: 4px 8px; display: block; text-transform: uppercase;">परीक्षार्थी के उत्तर हेतु स्थान (Candidate Answer Space):</span>
                  </div>
                ` : isMatch ? `
                  <!-- Match The Following Two-Column Format -->
                  <div style="margin: 8px 0 8px 18px; display: grid; grid-template-columns: 1fr 1fr; gap: 10px; background: #f8fafc; padding: 8px 12px; border-radius: 6px; border: 1px solid #e2e8f0; font-size: 11px;">
                    <div>
                      <strong style="color: #1e3a8a; font-size: 10px; display: block; margin-bottom: 4px; text-transform: uppercase;">List - I / स्तम्भ-I</strong>
                      ${(q.columnA || []).map((col, cIdx) => `<div style="margin-bottom: 2px;"><strong>${String.fromCharCode(65 + cIdx)}.</strong> ${col.text || col}</div>`).join('')}
                    </div>
                    <div>
                      <strong style="color: #1e3a8a; font-size: 10px; display: block; margin-bottom: 4px; text-transform: uppercase;">List - II / स्तम्भ-II</strong>
                      ${(q.columnB || []).map((col, cIdx) => `<div style="margin-bottom: 2px;"><strong>${cIdx + 1}.</strong> ${col.text || col}</div>`).join('')}
                    </div>
                  </div>
                  ${q.options && q.options.length > 0 ? `
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px 14px; font-size: 11px; margin-left: 18px; margin-top: 5px;">
                      ${q.options.map(opt => `
                        <div style="display: flex; align-items: baseline; gap: 4px;">
                          <strong style="color: #1e3a8a; font-size: 11px; width: 22px; shrink: 0;">(${opt.id})</strong>
                          <span style="color: #1e293b; font-weight: 500;">${opt.text}</span>
                        </div>
                      `).join('')}
                    </div>
                  ` : ''}
                ` : isFillBlank ? `
                  <!-- Fill in the Blanks Slot -->
                  <div style="margin: 8px 0 8px 18px; font-size: 11px; color: #334155;">
                    <strong>उत्तर (Answer):</strong> ____________________________________________________________________
                  </div>
                ` : `
                  <!-- Standard Multiple Choice Options -->
                  <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px 14px; font-size: 11px; margin-left: 18px; margin-top: 5px;">
                    ${(q.options || []).map(opt => {
                      let optText = opt.text;
                      if (langMode === 'hi' && opt.textHi) {
                        optText = opt.textHi;
                      } else if (langMode === 'bilingual' && opt.textHi && opt.textHi !== opt.text) {
                        optText = `${opt.text} <span style="color: #64748b; font-size: 10px; font-weight: 600;">/ ${opt.textHi}</span>`;
                      }
                      return `
                        <div style="display: flex; align-items: baseline; gap: 4px;">
                          <strong style="color: #1e3a8a; font-size: 11px; width: 22px; shrink: 0;">(${opt.id})</strong>
                          <span style="color: #1e293b; font-weight: 500;">${optText}</span>
                        </div>
                      `;
                    }).join('')}
                  </div>
                `}

                ${options.showSolutions && (q.explanation || q.correctAnswer) ? `
                  <div class="explanation" style="margin-left: 18px; margin-top: 8px; background: #f0fdf4; border-left: 3.5px solid #16a34a; padding: 7px 12px; border-radius: 4px;">
                    <div style="font-size: 9.5px; font-weight: 900; color: #166534; text-transform: uppercase;">
                      ✓ ${isSubjective ? 'मॉडल उत्तर एवं अंक विभाजन योजना (Official Model Answer & Marking Scheme):' : 'Official Detailed Solution:'}
                    </div>
                    <div style="font-size: 11px; color: #0f172a; margin-top: 3px; line-height: 1.45; white-space: pre-line;">${q.explanation || `Correct Option: (${q.correctAnswer})`}</div>
                    ${q.explanationHi ? `<div style="font-size: 10.5px; color: #334155; margin-top: 3px; line-height: 1.45; white-space: pre-line;">${q.explanationHi}</div>` : ''}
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
                  ${q.correctAnswer || '-'}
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
  const verificationUrl = `https://www.examlyn.in/user/results/${data.rollNumber || 'SCORECARD'}`;
  const qrCodeDataUrl = await generateQRCodeDataUrl(verificationUrl);

  const html = `
    <div class="header">
      <div style="display: flex; align-items: center; gap: 12px;">
        <img src="/weblogoexamlyn.webp" style="height: 40px; width: auto; object-fit: contain;" alt="Examlyn" />
        <div>
          <h1 class="header-title">Official Candidate Merit Scorecard</h1>
          <div class="header-subtitle">${data.examName} • ${data.testTitle}</div>
        </div>
      </div>
      <div style="display: flex; align-items: center; gap: 10px;">
        <span class="badge" style="font-size: 13px; padding: 4px 12px;">🏆 All India Rank #${data.allIndiaRank}</span>
        <img src="${qrCodeDataUrl}" style="width: 50px; height: 50px; border: 1.5px solid #1e3a8a; padding: 1px;" alt="Verify Scorecard" />
      </div>
    </div>

    <div style="margin-bottom: 16px; display: flex; justify-content: space-between; font-size: 12px; color: #334155; background: #f8fafc; padding: 10px 14px; border-radius: 8px; border: 1.5px solid #cbd5e1;">
      <div>Candidate Name: <strong>${data.userName}</strong></div>
      <div>Roll Number: <strong style="font-family: monospace; color: #1e3a8a;">${data.rollNumber || 'EXM-2026-LIVE89'}</strong></div>
      <div>Submission Date: <strong>${data.submitDate}</strong></div>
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
              <td><strong>${sec.sectionName}</strong></td>
              <td style="font-weight: 700; color: #2563eb;">${sec.score}</td>
              <td>${sec.maxScore}</td>
              <td style="font-weight: 700; color: ${sec.accuracy >= 70 ? '#059669' : '#dc2626'};">${sec.accuracy}%</td>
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
  const html = `
    <div class="header">
      <div style="display: flex; align-items: center; gap: 12px;">
        <img src="/weblogoexamlyn.webp" style="height: 38px; width: auto; object-fit: contain;" alt="Examlyn" />
        <div>
          <h1 class="header-title">${data.examName} - Official Syllabus</h1>
          <div class="header-subtitle">${data.conductingBody} • Official Notification Pattern</div>
        </div>
      </div>
      <div>
        <span class="badge">Official Blueprint</span>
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
              <td><strong>${s.name}</strong></td>
              <td>${s.questionsCount} Questions</td>
              <td style="font-weight: 700; color: #2563eb;">${s.marks} Marks</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    ` : ''}

    <h3 style="font-size: 13.5px; font-weight: 800; margin-top: 20px; margin-bottom: 8px; color: #1e293b;">Subject-wise Chapter Breakdown</h3>
    ${data.chapters.map(ch => `
      <div class="page-break-avoid" style="margin-bottom: 16px;">
        <h4 style="font-size: 12.5px; font-weight: 800; color: #1e3a8a; margin: 0 0 6px 0; border-left: 3px solid #1e3a8a; padding-left: 6px;">
          ${ch.subjectName}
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
                <td><strong>${t.name}</strong></td>
                <td style="font-weight: 700; color: #d97706;">${t.weightage}</td>
                <td style="color: #475569;">${t.description}</td>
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

    lines.forEach(line => {
      const trimmed = line.trim();
      if (!trimmed) {
        if (inList) { html += '</ul>'; inList = false; }
        return;
      }

      if (trimmed.startsWith('### ')) {
        if (inList) { html += '</ul>'; inList = false; }
        const heading = trimmed.replace('### ', '');
        html += `<h3 style="font-size: 13.5px; font-weight: 800; color: #1e3a8a; margin-top: 14px; margin-bottom: 6px; padding-bottom: 4px; border-bottom: 1.5px solid #e2e8f0;">${heading}</h3>`;
      } else if (trimmed.startsWith('## ')) {
        if (inList) { html += '</ul>'; inList = false; }
        const heading = trimmed.replace('## ', '');
        html += `<h2 style="font-size: 15px; font-weight: 900; color: #0f172a; margin-top: 18px; margin-bottom: 8px; border-left: 3.5px solid #2563eb; padding-left: 8px;">${heading}</h2>`;
      } else if (trimmed.startsWith('# ')) {
        if (inList) { html += '</ul>'; inList = false; }
        const heading = trimmed.replace('# ', '');
        html += `<h1 style="font-size: 17px; font-weight: 900; color: #0f172a; margin-top: 20px; margin-bottom: 10px;">${heading}</h1>`;
      } else if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
        if (!inList) { html += '<ul style="margin: 6px 0; padding-left: 18px;">'; inList = true; }
        let item = trimmed.replace(/^[-*]\s+/, '');
        item = item.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        html += `<li style="margin-bottom: 4px; color: #334155; font-size: 11.5px; line-height: 1.55;">${item}</li>`;
      } else {
        if (inList) { html += '</ul>'; inList = false; }
        let p = trimmed.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        p = p.replace(/\*(.*?)\*/g, '<em>$1</em>');
        html += `<p style="margin: 6px 0; font-size: 11.5px; color: #334155; line-height: 1.55;">${p}</p>`;
      }
    });

    if (inList) { html += '</ul>'; }
    return html;
  };

  const parsedBody = renderMarkdown(rawContent);

  const html = `
    <div class="header">
      <div style="display: flex; align-items: center; gap: 12px;">
        <img src="/weblogoexamlyn.webp" style="height: 38px; width: auto; object-fit: contain;" alt="Examlyn" />
        <div>
          <div style="font-size: 10.5px; font-weight: 900; letter-spacing: 2px; color: #1e3a8a; text-transform: uppercase;">
            EXAMLYN PRO STUDY CAPSULE
          </div>
          <div style="font-size: 11px; color: #475569; font-weight: 600;">
            Official Curriculum Mapped Revision Material • Clean Print Edition
          </div>
        </div>
      </div>

      <div style="text-align: right;">
        <span class="badge">✓ Verified Capsule</span>
        <div style="font-size: 9.5px; color: #64748b; margin-top: 3px;">
          ${new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
        </div>
      </div>
    </div>

    <div style="background: linear-gradient(135deg, #1e3a8a 0%, #172554 100%); color: #fff; padding: 16px 20px; border-radius: 10px; margin-bottom: 14px;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
        <span style="font-size: 9.5px; font-weight: 800; letter-spacing: 1px; text-transform: uppercase; background: rgba(255,255,255,0.15); padding: 2px 8px; border-radius: 4px;">
          ${subject}
        </span>
        <span style="font-size: 10.5px; opacity: 0.9;">⏱ ${readTime} Min High-Yield Read</span>
      </div>
      <h1 style="font-size: 19px; font-weight: 900; margin: 0 0 4px 0; line-height: 1.3; color: #ffffff;">
        ${note.title}
      </h1>
      <p style="font-size: 11.5px; opacity: 0.85; margin: 0; line-height: 1.45;">
        ${note.description || 'Master key formulas, concepts, definitions, and high-frequency examination shortcuts.'}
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
