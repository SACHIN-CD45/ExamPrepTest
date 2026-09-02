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
          body { padding: 0; }
          .no-print { display: none; }
        }
      </style>
    </head>
    <body>
      <div class="watermark-overlay">
        <img src="/weblogoexamlyn.webp" class="watermark-img" alt="Examlyn" />
        <div class="watermark-sub">EXAMLYN OFFICIAL CERTIFIED REPORT</div>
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
export const downloadQuestionPaperPDF = (testTitle: string, examName: string, questions: QuestionExportItem[]) => {
  const html = `
    <div class="header">
      <div style="display: flex; align-items: center; gap: 12px;">
        <img src="/weblogoexamlyn.webp" style="height: 38px; width: auto; object-fit: contain;" alt="Examlyn" />
        <div>
          <h1 class="header-title">${testTitle}</h1>
          <div class="header-subtitle">${examName} • Official Question Paper with Step Solutions</div>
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
export const downloadOMRKitPDF = (
  testTitle: string,
  examName: string,
  totalQuestions: number = 100,
  questions: QuestionExportItem[] = []
) => {
  const qCount = Math.min(150, Math.max(10, totalQuestions || questions.length || 100));
  const columns = qCount > 100 ? 5 : 4;
  const rowsPerCol = Math.ceil(qCount / columns);

  // Build OMR Bubble Columns
  let omrGridHtml = '';
  for (let c = 0; c < columns; c++) {
    omrGridHtml += `<div style="flex: 1; margin: 0 4px;">`;
    for (let r = 1; r <= rowsPerCol; r++) {
      const qNum = c * rowsPerCol + r;
      if (qNum <= qCount) {
        omrGridHtml += `
          <div style="display: flex; align-items: center; justify-content: space-between; padding: 2px 4px; border-bottom: 1px dashed #e2e8f0; font-size: 10px; font-family: monospace;">
            <span style="font-weight: 800; width: 24px; color: #1e293b;">${qNum < 10 ? '0' + qNum : qNum}</span>
            <div style="display: flex; gap: 4px;">
              <span style="display: inline-block; width: 14px; height: 14px; border: 1.5px solid #0f172a; border-radius: 50%; text-align: center; line-height: 12px; font-size: 8px; font-weight: bold;">A</span>
              <span style="display: inline-block; width: 14px; height: 14px; border: 1.5px solid #0f172a; border-radius: 50%; text-align: center; line-height: 12px; font-size: 8px; font-weight: bold;">B</span>
              <span style="display: inline-block; width: 14px; height: 14px; border: 1.5px solid #0f172a; border-radius: 50%; text-align: center; line-height: 12px; font-size: 8px; font-weight: bold;">C</span>
              <span style="display: inline-block; width: 14px; height: 14px; border: 1.5px solid #0f172a; border-radius: 50%; text-align: center; line-height: 12px; font-size: 8px; font-weight: bold;">D</span>
            </div>
          </div>
        `;
      }
    }
    omrGridHtml += `</div>`;
  }

  const html = `
    <!-- ════════════════ PAGE 1: OFFICIAL OMR BUBBLE SHEET ════════════════ -->
    <div style="page-break-after: always;">
      <div style="text-align: center; border-bottom: 2px solid #0f172a; padding-bottom: 8px; margin-bottom: 12px;">
        <div style="display: flex; align-items: center; justify-content: space-between;">
          <img src="/weblogoexamlyn.webp" style="height: 38px;" alt="Examlyn" />
          <div>
            <h2 style="margin: 0; font-size: 16px; font-weight: 900; text-transform: uppercase; color: #0f172a; letter-spacing: 0.5px;">
              OFFICIAL OMR ANSWER RESPONSE SHEET
            </h2>
            <div style="font-size: 10px; font-weight: 700; color: #475569;">
              ${examName} • ${testTitle}
            </div>
          </div>
          <div style="border: 1.5px solid #000; padding: 4px 8px; font-family: monospace; font-size: 10px; font-weight: 900; text-align: center;">
            BOOKLET SET<br/><strong style="font-size: 14px;">A</strong>
          </div>
        </div>
      </div>

      <!-- Candidate Metadata Grid -->
      <div style="display: grid; grid-template-columns: 2fr 1fr 1fr; gap: 8px; margin-bottom: 12px; font-size: 10px;">
        <div style="border: 1px solid #0f172a; padding: 6px; border-radius: 4px;">
          <strong style="display: block; margin-bottom: 4px;">CANDIDATE NAME (IN CAPITAL LETTERS):</strong>
          <div style="border-bottom: 1px solid #94a3b8; height: 16px;"></div>
        </div>

        <div style="border: 1px solid #0f172a; padding: 6px; border-radius: 4px;">
          <strong style="display: block; margin-bottom: 4px;">ROLL NUMBER:</strong>
          <div style="display: flex; gap: 2px;">
            ${[1,2,3,4,5,6,7,8].map(() => `<span style="flex: 1; border: 1px solid #0f172a; height: 16px; display: inline-block;"></span>`).join('')}
          </div>
        </div>

        <div style="border: 1px solid #0f172a; padding: 6px; border-radius: 4px;">
          <strong style="display: block; margin-bottom: 4px;">EXAM DATE:</strong>
          <div style="border-bottom: 1px solid #94a3b8; height: 16px;"></div>
        </div>
      </div>

      <!-- OMR Instructions Bar -->
      <div style="background: #f8fafc; border: 1px solid #cbd5e1; padding: 6px 10px; border-radius: 4px; font-size: 9px; line-height: 1.4; margin-bottom: 12px;">
        <strong>INSTRUCTIONS FOR FILLING OMR:</strong>
        Use Blue or Black Ballpoint Pen only. Darken the circle completely like <span style="display: inline-block; width: 10px; height: 10px; background: #000; border-radius: 50%; vertical-align: middle;"></span>. Do not make any stray marks or use white correction fluid.
      </div>

      <!-- OMR 100/150 Question Bubble Matrix -->
      <div style="border: 1.5px solid #0f172a; padding: 8px; border-radius: 6px; display: flex; justify-content: space-between;">
        ${omrGridHtml}
      </div>

      <!-- Signatures Footer -->
      <div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 12px; margin-top: 14px; font-size: 10px;">
        <div style="border: 1px solid #94a3b8; padding: 8px; text-align: center; border-radius: 4px; height: 50px;">
          <span style="color: #64748b; font-size: 9px; display: block;">Candidate Left Thumb Impression</span>
        </div>
        <div style="border: 1px solid #94a3b8; padding: 8px; text-align: center; border-radius: 4px; height: 50px;">
          <span style="color: #64748b; font-size: 9px; display: block;">Candidate Signature</span>
        </div>
        <div style="border: 1px solid #94a3b8; padding: 8px; text-align: center; border-radius: 4px; height: 50px;">
          <span style="color: #64748b; font-size: 9px; display: block;">Room Invigilator Signature</span>
        </div>
      </div>
    </div>

    <!-- ════════════════ PAGE 2+: QUESTION BOOKLET ════════════════ -->
    <div>
      <div style="border-bottom: 2px solid #1e3a8a; padding-bottom: 6px; margin-bottom: 14px; display: flex; justify-content: space-between; align-items: center;">
        <h3 style="margin: 0; font-size: 14px; font-weight: 800; color: #1e3a8a;">
          ${testTitle} • Question Paper Booklet
        </h3>
        <span style="font-size: 11px; font-weight: 700; color: #64748b;">
          Total Questions: ${questions.length || totalQuestions}
        </span>
      </div>

      ${questions.length > 0 ? questions.map((q, idx) => `
        <div style="margin-bottom: 14px; padding-bottom: 10px; border-bottom: 1px solid #e2e8f0;">
          <div style="font-weight: 800; font-size: 12px; margin-bottom: 4px;">
            <span style="color: #2563eb;">Q${idx + 1}.</span> ${q.questionText}
          </div>
          ${q.questionTextHi ? `<div style="font-weight: 600; font-size: 11px; color: #475569; margin-bottom: 6px;">${q.questionTextHi}</div>` : ''}

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 4px; font-size: 11px; margin-left: 14px;">
            ${(q.options || []).map(opt => `
              <div>
                <strong>(${opt.id})</strong> ${opt.text}
                ${opt.textHi && opt.textHi !== opt.text ? `<span style="color: #64748b; font-size: 10px;"> / ${opt.textHi}</span>` : ''}
              </div>
            `).join('')}
          </div>
        </div>
      `).join('') : `
        <p style="text-align: center; color: #64748b; padding: 40px;">
          Question booklet generated. Complete questions are mapped with standard national curriculum.
        </p>
      `}
    </div>
  `;

  printDocument(html, `${examName.replace(/\s+/g, '_')}_OMR_Mock_Kit.pdf`);
};

