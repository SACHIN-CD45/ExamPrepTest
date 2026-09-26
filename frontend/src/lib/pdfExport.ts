/**
 * PDF & Printable Document Exporter for Examlyn
 * Generates print-ready styled documents for Syllabus, Question Papers, and Scorecards.
 */

export interface QuestionExportItem {
  id: string;
  questionText: string;
  questionTextHi?: string;
  options: { id: string; text: string; textHi?: string }[];
  correctAnswer: string;
  explanation?: string;
  explanationHi?: string;
  subjectName?: string;
  positiveMarks?: number;
  negativeMarks?: number;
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

export const printDocument = (htmlContent: string, title: string) => {
  const printWindow = window.open('', '_blank', 'width=900,height=750');
  if (!printWindow) {
    alert('Please allow popups to download/print the PDF document.');
    return;
  }

  printWindow.document.open();
  printWindow.document.write(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <title>${title}</title>
      <style>
        @page {
          size: A4;
          margin: 15mm 15mm 15mm 15mm;
        }
        * {
          box-sizing: border-box;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
        }
        body {
          margin: 0;
          padding: 20px;
          color: #0f172a;
          background: #fff;
          font-size: 13px;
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
          opacity: 0.055;
        }
        .watermark-img {
          width: 420px;
          filter: grayscale(100%) contrast(150%);
          transform: rotate(-18deg);
        }
        .watermark-sub {
          font-size: 13px;
          font-weight: 900;
          letter-spacing: 4px;
          color: #000;
          transform: rotate(-18deg);
          margin-top: 14px;
          text-transform: uppercase;
        }
        .content-wrap {
          position: relative;
          z-index: 1;
        }
        .header {
          border-bottom: 2px solid #2563eb;
          padding-bottom: 12px;
          margin-bottom: 18px;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .header-title {
          font-size: 20px;
          font-weight: 800;
          color: #1e3a8a;
          margin: 0;
        }
        .header-subtitle {
          font-size: 12px;
          color: #64748b;
          margin-top: 2px;
        }
        .badge {
          display: inline-block;
          padding: 3px 8px;
          border-radius: 6px;
          font-size: 11px;
          font-weight: 700;
          background: #eff6ff;
          color: #2563eb;
          border: 1px solid #bfdbfe;
        }
        .grid-stats {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 10px;
          margin-bottom: 20px;
          padding: 12px;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
        }
        .stat-box {
          text-align: center;
        }
        .stat-label {
          font-size: 10px;
          text-transform: uppercase;
          color: #64748b;
          font-weight: 700;
        }
        .stat-value {
          font-size: 16px;
          font-weight: 800;
          color: #0f172a;
          margin-top: 2px;
        }
        .q-item {
          margin-bottom: 16px;
          padding-bottom: 14px;
          border-bottom: 1px solid #e2e8f0;
          page-break-inside: avoid;
        }
        .q-header {
          display: flex;
          justify-content: space-between;
          font-weight: 700;
          margin-bottom: 6px;
          color: #334155;
        }
        .q-text {
          font-size: 13px;
          font-weight: 600;
          color: #0f172a;
          margin-bottom: 8px;
        }
        .q-options {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 6px;
          margin-bottom: 8px;
        }
        .opt-item {
          padding: 6px 10px;
          border-radius: 6px;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          font-size: 12px;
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
          border-left: 3px solid #2563eb;
          font-size: 12px;
          color: #334155;
          margin-top: 6px;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 16px;
        }
        th, td {
          padding: 8px 12px;
          border: 1px solid #e2e8f0;
          text-align: left;
          font-size: 12px;
        }
        th {
          background: #f1f5f9;
          font-weight: 700;
          color: #475569;
        }
        .footer {
          margin-top: 30px;
          border-top: 1px solid #cbd5e1;
          padding-top: 10px;
          text-align: center;
          font-size: 10px;
          color: #94a3b8;
        }
        @media print {
          body { 
            padding: 0; 
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .no-print { display: none !important; }
          .watermark-overlay {
            position: fixed !important;
            top: 0 !important;
            left: 0 !important;
            width: 100% !important;
            height: 100% !important;
            opacity: 0.045 !important;
            z-index: 0 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .q-item, .page-break-avoid {
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }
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
          Generated via Examlyn National CBT Platform • Official Examination Blueprint & Verified Solutions • ${new Date().toLocaleDateString('en-IN')}
        </div>
      </div>
      <script>
        window.onload = function() {
          setTimeout(function() {
            window.print();
          }, 300);
        };
      </script>
    </body>
    </html>
  `);
  printWindow.document.close();
};

/**
 * Export Candidate Scorecard Report
 */
export const downloadScorecardPDF = (data: ScorecardExportData) => {
  const html = `
    <div class="header">
      <div style="display: flex; align-items: center; gap: 12px;">
        <img src="/weblogoexamlyn.webp" style="height: 38px; width: auto; object-fit: contain;" alt="Examlyn" />
        <div>
          <h1 class="header-title">Official Candidate Scorecard</h1>
          <div class="header-subtitle">${data.examName} • ${data.testTitle}</div>
        </div>
      </div>
      <div>
        <span class="badge">AIR #${data.allIndiaRank}</span>
      </div>
    </div>

    <div style="margin-bottom: 16px; display: flex; justify-content: space-between; font-size: 12px; color: #475569; background: #f8fafc; padding: 10px 14px; border-radius: 8px; border: 1px solid #e2e8f0;">
      <div>Candidate Name: <strong>${data.userName}</strong></div>
      <div>Roll Number: <strong style="font-family: monospace; color: #2563eb;">${data.rollNumber || 'EXM-2026-LIVE89'}</strong></div>
      <div>Exam Submitted: <strong>${data.submitDate}</strong></div>
    </div>

    <div class="grid-stats">
      <div class="stat-box">
        <div class="stat-label">Total Score</div>
        <div class="stat-value" style="color: #2563eb;">${data.score} / ${data.totalMarks}</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">All India Rank</div>
        <div class="stat-value" style="color: #d97706;">#${data.allIndiaRank} <span style="font-size: 11px; font-weight: normal;">/ ${data.totalParticipants}</span></div>
      </div>
      <div class="stat-box">
        <div class="stat-label">Accuracy</div>
        <div class="stat-value" style="color: #059669;">${data.accuracy}%</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">Percentile</div>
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
      <h3 style="font-size: 14px; font-weight: 800; margin-bottom: 8px; color: #1e293b;">Section-wise Performance Breakdown</h3>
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

/**
 * Export Question Paper with Detailed Solutions
 */
export const downloadQuestionPaperPDF = (testTitle: string, examName: string, questions: QuestionExportItem[], coachingName?: string) => {
  const html = `
    <div class="header">
      <div style="display: flex; align-items: center; gap: 12px;">
        <img src="/weblogoexamlyn.webp" style="height: 38px; width: auto; object-fit: contain;" alt="Examlyn" />
        <div>
          ${coachingName ? `<div style="font-size: 13px; font-weight: 900; color: #2563eb; text-transform: uppercase;">${coachingName}</div>` : ''}
          <h1 class="header-title">${testTitle}</h1>
          <div class="header-subtitle">${examName} • Official Question Paper with Step Solutions & Master Key</div>
        </div>
      </div>
      <div>
        <span class="badge">${questions.length} Questions</span>
      </div>
    </div>

    <div>
      ${questions.map((q, idx) => `
        <div class="q-item">
          <div class="q-header">
            <span>Question ${idx + 1} ${q.subjectName ? `• ${q.subjectName}` : ''}</span>
            <span style="color: #059669; font-size: 11px;">+${q.positiveMarks || 2} / -${q.negativeMarks || 0.50} Marks</span>
          </div>
          
          <div class="q-text">${q.questionText}</div>
          ${q.questionTextHi ? `<div class="q-text" style="color: #475569; font-weight: normal; margin-top: -4px;">${q.questionTextHi}</div>` : ''}

          <div class="q-options">
            ${(q.options || []).map(opt => {
              const isCorrect = opt.id === q.correctAnswer;
              return `
                <div class="opt-item ${isCorrect ? 'opt-correct' : ''}">
                  <strong>(${opt.id})</strong> ${opt.text}
                  ${isCorrect ? '<span style="float: right;">✓ Correct</span>' : ''}
                </div>
              `;
            }).join('')}
          </div>

          ${q.explanation ? `
            <div class="explanation">
              <strong>Official Explanation:</strong><br />
              ${q.explanation}
              ${q.explanationHi ? `<br /><span style="color: #64748b; font-size: 11px;">${q.explanationHi}</span>` : ''}
            </div>
          ` : ''}
        </div>
      `).join('')}
    </div>
  `;

  printDocument(html, `${testTitle}_QuestionPaper_Solutions.pdf`);
};

/**
 * Export Official Exam Syllabus Sheet
 */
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
        <div class="stat-label">Total Duration</div>
        <div class="stat-value">${data.durationMinutes} Mins</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">Total Marks</div>
        <div class="stat-value">${data.totalMarks} Marks</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">Correct Marking</div>
        <div class="stat-value" style="color: #059669;">+${data.positiveMarks} Marks</div>
      </div>
      <div class="stat-box">
        <div class="stat-label">Negative Marking</div>
        <div class="stat-value" style="color: #dc2626;">-${data.negativeMarks} Marks</div>
      </div>
    </div>

    <h3 style="font-size: 14px; font-weight: 800; margin-bottom: 8px; color: #1e293b;">Computer Based Test (CBT) Sectional Scheme</h3>
    <table>
      <thead>
        <tr>
          <th>Section / Subject</th>
          <th>Total Questions</th>
          <th>Maximum Marks</th>
        </tr>
      </thead>
      <tbody>
        ${data.sections.map(sec => `
          <tr>
            <td><strong>${sec.name}</strong></td>
            <td>${sec.questionsCount} MCQs</td>
            <td style="font-weight: 700; color: #2563eb;">${sec.marks} Marks</td>
          </tr>
        `).join('')}
      </tbody>
    </table>

    <h3 style="font-size: 14px; font-weight: 800; margin-top: 20px; margin-bottom: 8px; color: #1e293b;">Subject-wise Chapters & Topic Weightage</h3>
    ${data.chapters.map(ch => `
      <div style="margin-bottom: 16px;">
        <h4 style="font-size: 13px; font-weight: 800; color: #1e3a8a; margin-bottom: 6px;">${ch.subjectName}</h4>
        <table>
          <thead>
            <tr>
              <th style="width: 35%;">Chapter / Topic</th>
              <th style="width: 20%;">Expected Weightage</th>
              <th style="width: 45%;">Subtopics & Core Focus</th>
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

/**
 * ─────────────────────────────────────────────────────────────────────────────
 * 4. DOWNLOAD OFFICIAL 1-CLICK PRINTABLE OMR SHEET + QUESTION BOOKLET KIT
 * For Offline State Police, State PSC, TET & SSC pen-paper simulation.
 * ─────────────────────────────────────────────────────────────────────────────
 */
export interface OMRKitOptions {
  coachingName?: string;
  tagline?: string;
  bookletSet?: 'A' | 'B' | 'C' | 'D' | string;
  examDate?: string;
  watermark?: string;
  testId?: string;
}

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

// ── BUILD 1-PAGE OFFICIAL OMR SHEET HTML ──
export const buildOMRSheetHtml = (
  testTitle: string,
  examName: string,
  totalQuestions: number = 100,
  options: OMRKitOptions = {},
  isMultiPage: boolean = false
): string => {
  const coachingName = options.coachingName || '';
  const tagline = options.tagline || '';
  const bookletSet = options.bookletSet || 'A';
  const examDate = options.examDate || new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  const testId = options.testId || 'EXAM-CBT-101';
  const barcodeNumber = `EX-${(testId || 'TEST').slice(-8).toUpperCase()}-${bookletSet}`;

  const qCount = Math.min(180, Math.max(10, totalQuestions || 100));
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
    <div style="${isMultiPage ? 'page-break-after: always;' : ''} position: relative; padding: 4px; font-family: system-ui, -apple-system, sans-serif;">
      
      <!-- ── 4 FIDUCIAL CORNER ALIGNMENT MARKERS (FOR AI & CAMERA SCANNER) ── -->
      <div style="position: absolute; top: 0; left: 0; width: 18px; height: 18px; background: #000;"></div>
      <div style="position: absolute; top: 0; right: 0; width: 18px; height: 18px; background: #000;"></div>
      <div style="position: absolute; bottom: 0; left: 0; width: 18px; height: 18px; background: #000;"></div>
      <div style="position: absolute; bottom: 0; right: 0; width: 18px; height: 18px; background: #000;"></div>

      <div style="margin: 4px 14px;">
        <!-- Header Strip -->
        <div style="text-align: center; border-bottom: 2px solid #0f172a; padding-bottom: 6px; margin-bottom: 8px;">
          <div style="display: flex; align-items: center; justify-content: space-between;">
            <img src="/weblogoexamlyn.webp" style="height: 36px;" alt="Examlyn" />
            <div style="text-align: center;">
              ${coachingName ? `
                <div style="font-size: 15px; font-weight: 900; color: #1e3a8a; text-transform: uppercase; letter-spacing: 0.5px;">${coachingName}</div>
                ${tagline ? `<div style="font-size: 9.5px; color: #475569; font-weight: 600;">${tagline}</div>` : ''}
                <div style="font-size: 8.5px; color: #64748b; font-weight: 600;">Academic Partner: EXAMLYN CBT NATIONAL PORTAL</div>
              ` : `
                <div style="font-size: 15px; font-weight: 900; color: #1e3a8a; text-transform: uppercase;">EXAMLYN NATIONAL TESTING COUNCIL</div>
              `}
              <h2 style="margin: 2px 0 0 0; font-size: 14px; font-weight: 900; text-transform: uppercase; color: #0f172a; letter-spacing: 0.5px;">
                OFFICIAL OMR ANSWER RESPONSE SHEET
              </h2>
              <div style="font-size: 9.5px; font-weight: 700; color: #334155;">
                ${examName} • ${testTitle} (${qCount} Questions)
              </div>
            </div>

            <!-- Booklet Set & Official Barcode Block -->
            <div style="display: flex; flex-direction: column; align-items: center; gap: 2px;">
              <div style="border: 2px solid #000; padding: 2px 8px; font-family: monospace; font-size: 9px; font-weight: 900; text-align: center; background: #f8fafc;">
                BOOKLET SET<br/><strong style="font-size: 15px; color: #1e3a8a;">${bookletSet}</strong>
              </div>
              <div style="margin-top: 1px;">
                ${generateBarcodeSvg(barcodeNumber)}
              </div>
              <span style="font-family: monospace; font-size: 8px; font-weight: 800; color: #0f172a;">${barcodeNumber}</span>
            </div>
          </div>
        </div>

        <!-- Candidate Metadata Grid -->
        <div style="display: grid; grid-template-columns: 2fr 1fr 1fr; gap: 6px; margin-bottom: 8px; font-size: 9.5px;">
          <div style="border: 1.5px solid #0f172a; padding: 4px 6px; border-radius: 4px; background: #fff;">
            <strong style="display: block; margin-bottom: 1px; color: #0f172a; font-size: 8.5px;">
              CANDIDATE FULL NAME (IN CAPITAL LETTERS ONLY):
            </strong>
            <div style="border-bottom: 1px solid #94a3b8; height: 14px;"></div>
          </div>

          <div style="border: 1.5px solid #0f172a; padding: 4px 6px; border-radius: 4px; background: #fff;">
            <strong style="display: block; margin-bottom: 1px; color: #0f172a; font-size: 8.5px;">ROLL NUMBER:</strong>
            <div style="display: flex; gap: 2px;">
              ${[1,2,3,4,5,6,7,8].map(() => `<span style="flex: 1; border: 1px solid #0f172a; height: 14px; display: inline-block;"></span>`).join('')}
            </div>
          </div>

          <div style="border: 1.5px solid #0f172a; padding: 4px 6px; border-radius: 4px; background: #fff;">
            <strong style="display: block; margin-bottom: 1px; color: #0f172a; font-size: 8.5px;">EXAM DATE:</strong>
            <div style="font-size: 9.5px; font-weight: 700; color: #0f172a; margin-top: 1px;">${examDate}</div>
          </div>
        </div>

        <!-- Anti-Mistake Instructions Bar -->
        <div style="background: #f8fafc; border: 1.5px solid #0f172a; padding: 5px 8px; border-radius: 5px; font-size: 8px; line-height: 1.3; margin-bottom: 8px; color: #0f172a;">
          <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #cbd5e1; padding-bottom: 2px; margin-bottom: 3px;">
            <strong style="color: #b91c1c; font-size: 9px;">⚠️ MANDATORY INSTRUCTIONS / उम्मीदवारों के लिए निर्देश:</strong>
            <span style="font-weight: 800; color: #1e3a8a; font-family: monospace; font-size: 8.5px;">FIDUCIAL CORNER SCAN ENABLED 📷</span>
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 4px;">
            <div>
              • <strong>NAME:</strong> Use <u>CAPITAL (BLOCK) LETTERS</u> only.<br/>
              • <strong>PEN:</strong> Use <u>Blue or Black Ballpoint Pen</u> only. Gel pen/pencil prohibited.
            </div>
            <div>
              • <strong>DARKENING:</strong> Darken circle completely <span style="display: inline-block; width: 7px; height: 7px; background: #000; border-radius: 50%; vertical-align: middle;"></span>. Do NOT tick (✔) or cross (✖).<br/>
              • <strong>BOOKLET SET:</strong> Booklet Set (${bookletSet}) must match your question paper.
            </div>
          </div>
        </div>

        <!-- OMR Bubble Matrix -->
        <div style="border: 1.5px solid #0f172a; padding: 4px; border-radius: 5px; display: flex; justify-content: space-between; background: #fff;">
          ${omrGridHtml}
        </div>

        <!-- Callout Banner -->
        <div style="margin-top: 6px; padding: 4px 8px; background: #eef2ff; border: 1.5px solid #6366f1; border-radius: 5px; text-align: center; font-size: 9px; color: #1e1b4b;">
          <strong style="color: #4338ca; font-size: 10px;">🚀 SCAN OMR WITH MOBILE CAMERA FOR NATIONAL RANK:</strong><br/>
          Scan this sheet using mobile camera or enter marks at <strong>https://www.examlyn.in/user/omr-portal</strong> to get your All-India Rank & AI Explanations!
        </div>

        <!-- Signatures Footer -->
        <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px; margin-top: 6px; font-size: 8.5px;">
          <div style="border: 1px solid #94a3b8; padding: 4px; text-align: center; border-radius: 4px; height: 36px;">
            <span style="color: #64748b; display: block;">Candidate Left Thumb</span>
          </div>
          <div style="border: 1px solid #94a3b8; padding: 4px; text-align: center; border-radius: 4px; height: 36px;">
            <span style="color: #64748b; display: block;">Candidate Signature</span>
          </div>
          <div style="border: 1px solid #94a3b8; padding: 4px; text-align: center; border-radius: 4px; height: 36px;">
            <span style="color: #64748b; display: block;">Invigilator Signature</span>
          </div>
        </div>
      </div>
    </div>
  `;
};

// ── BUILD BILINGUAL QUESTION BOOKLET HTML ──
export const buildQuestionBookletHtml = (
  testTitle: string,
  examName: string,
  totalQuestions: number = 100,
  questions: QuestionExportItem[] = [],
  options: OMRKitOptions = {}
): string => {
  const coachingName = options.coachingName || '';
  const bookletSet = options.bookletSet || 'A';
  const effectiveTotal = questions.length || totalQuestions || 100;
  const posMarks = questions[0]?.positiveMarks || 1;
  const negMarks = questions[0]?.negativeMarks !== undefined ? questions[0].negativeMarks : 0.25;

  return `
    <div style="font-family: system-ui, -apple-system, sans-serif; padding: 4px 8px; color: #0f172a;">
      <!-- ── OFFICIAL BOOKLET COVER & HEADER STRIP ── -->
      <div style="border-bottom: 2.5px solid #1e3a8a; padding-bottom: 10px; margin-bottom: 14px;">
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <div style="display: flex; align-items: center; gap: 10px;">
            <img src="/weblogoexamlyn.webp" style="height: 38px; width: auto;" alt="Examlyn" />
            <div>
              <div style="font-size: 11px; font-weight: 800; color: #1e3a8a; text-transform: uppercase; letter-spacing: 0.5px;">
                ${coachingName ? `${coachingName} • ` : ''}EXAMLYN NATIONAL ASSESSMENT SUITE
              </div>
              <h2 style="margin: 2px 0 0 0; font-size: 17px; font-weight: 900; color: #0f172a;">
                ${testTitle}
              </h2>
              <div style="font-size: 11px; color: #475569; font-weight: 600;">
                ${examName} • Official Bilingual Question Paper Booklet
              </div>
            </div>
          </div>

          <div style="text-align: right; display: flex; flex-direction: column; align-items: flex-end; gap: 2px;">
            <div style="border: 2px solid #1e3a8a; padding: 2px 10px; font-family: monospace; font-size: 9px; font-weight: 900; background: #eff6ff; border-radius: 4px;">
              BOOKLET SET: <strong style="font-size: 15px; color: #1e3a8a;">${bookletSet}</strong>
            </div>
            <div style="font-size: 10px; font-weight: 800; color: #0f172a; margin-top: 2px;">
              Questions: ${effectiveTotal} • Max Marks: ${effectiveTotal * posMarks}
            </div>
            <div style="font-size: 9.5px; font-weight: 600; color: #dc2626;">
              Marking: +${posMarks} / -${negMarks}
            </div>
          </div>
        </div>

        <!-- Candidate Identification Strip -->
        <div style="margin-top: 10px; display: grid; grid-template-columns: 2fr 1fr 1fr; gap: 6px; font-size: 9.5px; background: #f8fafc; padding: 6px; border: 1px solid #cbd5e1; border-radius: 6px;">
          <div>
            <span style="color: #64748b; font-weight: 700; display: block; margin-bottom: 2px;">Candidate Roll Number:</span>
            <div style="display: flex; gap: 2px;">
              ${Array.from({ length: 10 }).map(() => '<div style="width: 16px; height: 16px; border: 1px solid #64748b; background: #fff;"></div>').join('')}
            </div>
          </div>
          <div>
            <span style="color: #64748b; font-weight: 700; display: block; margin-bottom: 2px;">Candidate Name:</span>
            <div style="border-bottom: 1px dashed #64748b; height: 16px;"></div>
          </div>
          <div>
            <span style="color: #64748b; font-weight: 700; display: block; margin-bottom: 2px;">Invigilator Sign:</span>
            <div style="border-bottom: 1px dashed #64748b; height: 16px;"></div>
          </div>
        </div>

        <!-- Bilingual Instructions Notice -->
        <div style="margin-top: 8px; padding: 6px 10px; background: #f1f5f9; border-left: 3px solid #1e3a8a; border-radius: 4px; font-size: 9px; line-height: 1.4; color: #334155;">
          <strong>IMPORTANT INSTRUCTIONS / महत्वपूर्ण निर्देश:</strong><br />
          1. Use Blue or Black Ballpoint Pen only to darken circles on the OMR Response Sheet. / ओएमआर उत्तर पुस्तिका पर केवल नीले या काले बॉलपॉइंट पेन का उपयोग करें।<br />
          2. Each question has four alternative options (A, B, C, D). There is negative marking of ${negMarks} marks for each incorrect response.<br />
          3. In case of any linguistic ambiguity in the Hindi version, the English formulation shall be deemed authentic and final.
        </div>
      </div>

      <!-- ── QUESTIONS LIST ── -->
      <div style="margin-top: 8px;">
        ${questions.length > 0 ? questions.map((q, idx) => `
          <div class="page-break-avoid" style="margin-bottom: 12px; padding-bottom: 8px; border-bottom: 1px solid #e2e8f0; break-inside: avoid; page-break-inside: avoid;">
            <div style="display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 3px;">
              <div style="font-weight: 800; font-size: 11.5px; color: #0f172a;">
                <span style="color: #2563eb; font-weight: 900; margin-right: 4px;">Q${idx + 1}.</span>${q.questionText}
              </div>
              ${q.subjectName ? `<span style="font-size: 9px; font-weight: 700; color: #64748b; background: #f1f5f9; padding: 1px 5px; border-radius: 4px; white-space: nowrap; margin-left: 6px;">${q.subjectName}</span>` : ''}
            </div>

            ${q.questionTextHi ? `
              <div style="font-weight: 600; font-size: 11px; color: #475569; margin-bottom: 6px; padding-left: 18px; line-height: 1.4;">
                ${q.questionTextHi}
              </div>
            ` : ''}

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px 14px; font-size: 10.5px; margin-left: 18px; margin-top: 4px;">
              ${(q.options || []).map(opt => `
                <div style="display: flex; align-items: baseline; gap: 4px;">
                  <strong style="color: #1e3a8a; font-size: 10.5px; width: 20px; shrink: 0;">(${opt.id})</strong>
                  <span style="color: #1e293b; font-weight: 500;">${opt.text}</span>
                  ${opt.textHi && opt.textHi !== opt.text ? `<span style="color: #64748b; font-size: 9.5px; margin-left: 3px;">/ ${opt.textHi}</span>` : ''}
                </div>
              `).join('')}
            </div>
          </div>
        `).join('') : `
          <p style="text-align: center; color: #64748b; padding: 40px; font-size: 12px;">
            Question booklet generated. Complete questions are mapped with official commission curriculum.
          </p>
        `}
      </div>

      <!-- ── OFFICIAL MASTER ANSWER KEY / EVALUATION MATRIX ── -->
      ${questions.some(q => q.correctAnswer) ? `
        <div class="page-break-avoid" style="margin-top: 24px; padding-top: 14px; border-top: 2px dashed #0f172a; break-inside: avoid; page-break-inside: avoid;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
            <div style="font-size: 12px; font-weight: 900; color: #1e3a8a; text-transform: uppercase;">
              OFFICIAL MASTER ANSWER KEY & EVALUATION MATRIX (SET ${bookletSet})
            </div>
            <div style="font-size: 9.5px; color: #64748b; font-weight: 600;">
              Self-Evaluation & OMR Verification Guide
            </div>
          </div>

          <div style="display: grid; grid-template-columns: repeat(5, 1fr); gap: 4px; font-family: monospace; font-size: 9.5px;">
            ${questions.map((q, idx) => `
              <div style="display: flex; justify-content: space-between; padding: 2px 6px; border: 1px solid #e2e8f0; background: #f8fafc; border-radius: 3px;">
                <span style="font-weight: 700; color: #64748b;">Q${idx + 1 < 10 ? '0' + (idx + 1) : idx + 1}</span>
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

// ── 1. PRINT ONLY 1-PAGE OMR ANSWER SHEET ──
export const downloadOMRSheetOnlyPDF = (
  testTitle: string,
  examName: string,
  totalQuestions: number = 100,
  coachingNameOrOptions?: string | OMRKitOptions
) => {
  const options: OMRKitOptions = typeof coachingNameOrOptions === 'string'
    ? { coachingName: coachingNameOrOptions }
    : (coachingNameOrOptions || {});

  const html = buildOMRSheetHtml(testTitle, examName, totalQuestions, options, false);
  const cleanName = (options.coachingName || examName).replace(/\s+/g, '_');
  printDocument(html, `${cleanName}_OMR_Sheet_Set_${options.bookletSet || 'A'}.pdf`);
};

// ── 2. PRINT ONLY QUESTION BOOKLET ──
export const downloadQuestionPaperOnlyPDF = (
  testTitle: string,
  examName: string,
  totalQuestions: number = 100,
  questions: QuestionExportItem[] = [],
  coachingNameOrOptions?: string | OMRKitOptions
) => {
  const options: OMRKitOptions = typeof coachingNameOrOptions === 'string'
    ? { coachingName: coachingNameOrOptions }
    : (coachingNameOrOptions || {});

  const html = buildQuestionBookletHtml(testTitle, examName, totalQuestions, questions, options);
  const cleanName = (options.coachingName || examName).replace(/\s+/g, '_');
  printDocument(html, `${cleanName}_Question_Booklet_Set_${options.bookletSet || 'A'}.pdf`);
};

// ── 3. PRINT COMPLETE TEACHER MASTER PACK (OMR + QUESTION BOOKLET) ──
export const downloadOMRKitPDF = (
  testTitle: string,
  examName: string,
  totalQuestions: number = 100,
  questions: QuestionExportItem[] = [],
  coachingNameOrOptions?: string | OMRKitOptions
) => {
  const options: OMRKitOptions = typeof coachingNameOrOptions === 'string'
    ? { coachingName: coachingNameOrOptions }
    : (coachingNameOrOptions || {});

  const omrPage = buildOMRSheetHtml(testTitle, examName, totalQuestions, options, true);
  const bookletPage = buildQuestionBookletHtml(testTitle, examName, totalQuestions, questions, options);
  const cleanName = (options.coachingName || examName).replace(/\s+/g, '_');
  printDocument(omrPage + bookletPage, `${cleanName}_Complete_Teacher_Pack.pdf`);
};

// ── 4. PRINT OFFICIAL STUDY CAPSULE / NOTES WITH BRAND WATERMARK ──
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

  // Clean, fast markdown-to-HTML parser
  const renderMarkdown = (text: string) => {
    const lines = text.split('\n');
    let html = '';
    let inList = false;

    lines.forEach(line => {
      const trimmed = line.trim();
      if (!trimmed) {
        if (inList) {
          html += '</ul>';
          inList = false;
        }
        return;
      }

      if (trimmed.startsWith('### ')) {
        if (inList) { html += '</ul>'; inList = false; }
        const heading = trimmed.replace('### ', '');
        html += `<h3 style="font-size: 14px; font-weight: 800; color: #1e3a8a; margin-top: 16px; margin-bottom: 8px; padding-bottom: 4px; border-bottom: 1.5px solid #e2e8f0; display: flex; align-items: center; gap: 6px;"><span style="color: #2563eb;">§</span> ${heading}</h3>`;
      } else if (trimmed.startsWith('## ')) {
        if (inList) { html += '</ul>'; inList = false; }
        const heading = trimmed.replace('## ', '');
        html += `<h2 style="font-size: 16px; font-weight: 900; color: #0f172a; margin-top: 20px; margin-bottom: 10px; border-left: 4px solid #2563eb; padding-left: 8px;">${heading}</h2>`;
      } else if (trimmed.startsWith('# ')) {
        if (inList) { html += '</ul>'; inList = false; }
        const heading = trimmed.replace('# ', '');
        html += `<h1 style="font-size: 18px; font-weight: 900; color: #0f172a; margin-top: 22px; margin-bottom: 12px;">${heading}</h1>`;
      } else if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
        if (!inList) { html += '<ul style="margin: 6px 0; padding-left: 20px;">'; inList = true; }
        let item = trimmed.replace(/^[-*]\s+/, '');
        item = item.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        html += `<li style="margin-bottom: 5px; color: #334155; font-size: 12px; line-height: 1.6;">${item}</li>`;
      } else if (/^\d+\.\s+/.test(trimmed)) {
        if (inList) { html += '</ul>'; inList = false; }
        let item = trimmed.replace(/^\d+\.\s+/, '');
        const num = trimmed.match(/^(\d+)\./)?.[1] || '•';
        item = item.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        html += `<div style="display: flex; gap: 8px; margin-bottom: 6px; font-size: 12px; line-height: 1.6;"><strong style="color: #2563eb; min-width: 18px;">${num}.</strong><div style="color: #334155;">${item}</div></div>`;
      } else if (trimmed.startsWith('✓') || trimmed.startsWith('✔')) {
        if (inList) { html += '</ul>'; inList = false; }
        let item = trimmed.replace(/^[✓✔]\s*/, '');
        item = item.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        html += `<div style="display: flex; gap: 8px; margin-bottom: 6px; font-size: 12px; line-height: 1.6; color: #047857; font-weight: 600;"><span style="color: #10b981;">✓</span><div>${item}</div></div>`;
      } else {
        if (inList) { html += '</ul>'; inList = false; }
        let p = trimmed.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        p = p.replace(/\*(.*?)\*/g, '<em>$1</em>');
        html += `<p style="margin: 8px 0; font-size: 12px; color: #334155; line-height: 1.65;">${p}</p>`;
      }
    });

    if (inList) { html += '</ul>'; }
    return html;
  };

  const parsedBody = renderMarkdown(rawContent);

  const html = `
    <!-- Top Header Strip -->
    <div class="header">
      <div style="display: flex; align-items: center; gap: 12px;">
        <img src="/weblogoexamlyn.webp" style="height: 38px; width: auto; object-fit: contain;" alt="Examlyn" />
        <div>
          <div style="font-size: 11px; font-weight: 900; letter-spacing: 2px; color: #2563eb; text-transform: uppercase;">
            EXAMLYN PRO STUDY CAPSULE
          </div>
          <div style="font-size: 11px; color: #64748b; font-weight: 600;">
            Official Curriculum Mapped Revision Material • Clean Print Edition
          </div>
        </div>
      </div>

      <div style="text-align: right;">
        <span class="badge" style="background: #ecfdf5; color: #047857; border-color: #a7f3d0;">
          ✓ Verified Study Capsule
        </span>
        <div style="font-size: 10px; color: #94a3b8; margin-top: 3px;">
          Date: ${new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
        </div>
      </div>
    </div>

    <!-- Title & Subject Metadata Card -->
    <div style="background: linear-gradient(135deg, #1e3a8a 0%, #172554 100%); color: #fff; padding: 18px 22px; border-radius: 12px; margin-bottom: 16px;">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
        <span style="font-size: 10px; font-weight: 800; letter-spacing: 1px; text-transform: uppercase; background: rgba(255,255,255,0.15); padding: 2px 8px; border-radius: 6px; border: 1px solid rgba(255,255,255,0.2);">
          ${subject}
        </span>
        <span style="font-size: 11px; opacity: 0.9;">⏱ ${readTime} Min High-Yield Read</span>
      </div>
      <h1 style="font-size: 20px; font-weight: 900; margin: 0 0 6px 0; line-height: 1.3; color: #ffffff;">
        ${note.title}
      </h1>
      <p style="font-size: 12px; opacity: 0.85; margin: 0; line-height: 1.5;">
        ${note.description || 'Master key formulas, concepts, definitions, and high-frequency examination shortcuts.'}
      </p>
    </div>

    <!-- Key Exam Takeaways Callout Box -->
    <div style="background: #fffbeb; border: 1px solid #fde68a; border-left: 4px solid #f59e0b; padding: 12px 16px; border-radius: 8px; margin-bottom: 18px;">
      <div style="font-size: 11px; font-weight: 900; color: #b45309; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 6px;">
        ⚡ Key Exam Takeaways & Revision Protocol
      </div>
      <div style="font-size: 11.5px; color: #78350f; line-height: 1.5;">
        • High-frequency questions from this section appear consistently in SSC, State Police, Railway & State PCS exams.<br/>
        • Memorize the core definitions and formulas below before attempting topic practice drill.
      </div>
    </div>

    <!-- Article Content Body -->
    <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 20px; margin-bottom: 20px; line-height: 1.6;">
      ${parsedBody}
    </div>

    <!-- Official Study Footnote -->
    <div style="border-top: 1.5px dashed #cbd5e1; padding-top: 12px; display: flex; justify-content: space-between; align-items: center; font-size: 10px; color: #64748b;">
      <div>
        <strong>Examlyn Verified Study Material</strong> • Copyright © ${new Date().getFullYear()} Examlyn
      </div>
      <div style="font-weight: 700; color: #2563eb;">
        examlyn.in • National Online Examination Arena
      </div>
    </div>
  `;

  const cleanTitle = (note.title || 'Examlyn_Study_Capsule').replace(/[^a-zA-Z0-9_\u0900-\u097F]/g, '_').substring(0, 50);
  printDocument(html, `${cleanTitle}_StudyCapsule.pdf`);
};


