import * as XLSX from 'xlsx';
import { parseJsonQuestions, ParsedQuestion } from './paperParser';

export interface ModelPaperParseResult {
  questions: ParsedQuestion[];
  sections: Array<{
    id: string;
    name: string;
    questions: ParsedQuestion[];
  }>;
  sourceFormat: 'xlsx' | 'csv' | 'json';
  fileName: string;
  warnings: string[];
  validCount: number;
  invalidCount: number;
}

const normalizeHeader = (key: string): string =>
  String(key || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_');

const pickField = (row: Record<string, any>, aliases: string[]): string => {
  for (const alias of aliases) {
    const val = row[alias];
    if (val !== undefined && val !== null && String(val).trim() !== '') {
      return String(val).trim();
    }
  }
  return '';
};

const normalizeAnswerLetter = (raw: string, options: Array<{ id: string; text: string }>): string => {
  const clean = String(raw || '').trim();
  if (!clean) return '';

  // Direct letter A-E or "Option B" or "(C)"
  const letterMatch = clean.toUpperCase().match(/^(?:OPTION\s*|ANS(?:WER)?\s*[:=-]?\s*)?\(?([A-E])\)?\.?$/);
  if (letterMatch) return letterMatch[1];

  // Numeric index 1-5 -> A-E
  if (/^[1-5]$/.test(clean)) {
    return String.fromCharCode(64 + Number(clean));
  }

  // Match option text verbatim
  const lower = clean.toLowerCase();
  const found = options.find(o => o.text.trim().toLowerCase() === lower);
  if (found) return found.id;

  return clean.toUpperCase().charAt(0);
};

const mapRowToQuestion = (rawRow: Record<string, any>, idx: number): { question: ParsedQuestion; sectionName: string; warning?: string } => {
  const row: Record<string, any> = {};
  Object.keys(rawRow || {}).forEach(k => {
    row[normalizeHeader(k)] = rawRow[k];
  });

  const sectionName = pickField(row, ['section', 'section_name', 'part', 'subject', 'subject_name']) || 'General Section';
  const subjectName = pickField(row, ['subject', 'subject_name', 'section', 'section_name']) || sectionName;
  const questionText = pickField(row, ['question', 'question_en', 'question_text', 'questiontext', 'prompt', 'q']);
  const questionTextHi = pickField(row, ['question_hi', 'question_hindi', 'hindi_question', 'questiontexthi']);

  const optA = pickField(row, ['option_a', 'opt_a', 'a', 'option1', 'option_1', 'option_a_en']);
  const optB = pickField(row, ['option_b', 'opt_b', 'b', 'option2', 'option_2', 'option_b_en']);
  const optC = pickField(row, ['option_c', 'opt_c', 'c', 'option3', 'option_3', 'option_c_en']);
  const optD = pickField(row, ['option_d', 'opt_d', 'd', 'option4', 'option_4', 'option_d_en']);
  const optE = pickField(row, ['option_e', 'opt_e', 'e', 'option5', 'option_5', 'option_e_en']);

  const optAHi = pickField(row, ['option_a_hi', 'opt_a_hi', 'a_hi', 'option1_hi']);
  const optBHi = pickField(row, ['option_b_hi', 'opt_b_hi', 'b_hi', 'option2_hi']);
  const optCHi = pickField(row, ['option_c_hi', 'opt_c_hi', 'c_hi', 'option3_hi']);
  const optDHi = pickField(row, ['option_d_hi', 'opt_d_hi', 'd_hi', 'option4_hi']);
  const optEHi = pickField(row, ['option_e_hi', 'opt_e_hi', 'e_hi', 'option5_hi']);

  const options: Array<{ id: string; text: string; textHi?: string }> = [];
  if (optA || optAHi) options.push({ id: 'A', text: optA || optAHi, ...(optAHi ? { textHi: optAHi } : {}) });
  if (optB || optBHi) options.push({ id: 'B', text: optB || optBHi, ...(optBHi ? { textHi: optBHi } : {}) });
  if (optC || optCHi) options.push({ id: 'C', text: optC || optCHi, ...(optCHi ? { textHi: optCHi } : {}) });
  if (optD || optDHi) options.push({ id: 'D', text: optD || optDHi, ...(optDHi ? { textHi: optDHi } : {}) });
  if (optE || optEHi) options.push({ id: 'E', text: optE || optEHi, ...(optEHi ? { textHi: optEHi } : {}) });

  const rawAnswer = pickField(row, ['answer', 'correct_answer', 'correctanswer', 'correct_option', 'ans', 'key']);
  const correctAnswer = normalizeAnswerLetter(rawAnswer, options);
  const explanation = pickField(row, ['explanation', 'explanation_en', 'solution', 'solution_en', 'hint']);
  const explanationHi = pickField(row, ['explanation_hi', 'solution_hi', 'hindi_explanation']);
  const rawDiff = pickField(row, ['difficulty', 'level']).toLowerCase();
  const difficulty: 'easy' | 'medium' | 'hard' =
    rawDiff === 'easy' ? 'easy' : rawDiff === 'hard' ? 'hard' : 'medium';
  const imageUrl = pickField(row, ['image', 'image_url', 'imageurl', 'diagram_url', 'diagramurl']);

  const errors: string[] = [];
  if (!questionText && !questionTextHi) errors.push('Missing question text');
  if (options.length < 2) errors.push('Fewer than 2 options');
  if (!correctAnswer || !options.some(o => o.id === correctAnswer)) {
    errors.push(`Invalid answer key "${rawAnswer || 'empty'}"`);
  }

  const question: ParsedQuestion = {
    questionNumber: idx + 1,
    questionText: questionText || questionTextHi,
    ...(questionTextHi ? { questionTextHi } : {}),
    questionType: 'single_choice',
    ...(imageUrl ? { imageUrl, diagramUrl: imageUrl } : {}),
    options,
    correctAnswer,
    explanation: explanation || explanationHi || '',
    ...(explanationHi ? { explanationHi } : {}),
    subjectName,
    difficulty,
    isValid: errors.length === 0,
    ...(errors.length > 0 ? { error: errors.join('; ') } : {})
  };

  return {
    question,
    sectionName,
    warning: errors.length > 0 ? `Row ${idx + 2}: ${errors.join('; ')}` : undefined
  };
};

const groupBySection = (items: Array<{ question: ParsedQuestion; sectionName: string }>) => {
  const map = new Map<string, ParsedQuestion[]>();
  items.forEach(({ question, sectionName }) => {
    const key = sectionName || 'General Section';
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(question);
  });
  return Array.from(map.entries()).map(([name, questions], idx) => ({
    id: `sec_${idx + 1}`,
    name,
    questions
  }));
};

export async function parseModelPaperFile(file: File): Promise<ModelPaperParseResult> {
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  const warnings: string[] = [];

  if (ext === 'json') {
    const text = await file.text();
    const json = JSON.parse(text);

    // Preserve multi-section structure if JSON provides sections[]
    if (json && typeof json === 'object' && Array.isArray(json.sections) && json.sections.length > 0) {
      const sections: ModelPaperParseResult['sections'] = [];
      const allQuestions: ParsedQuestion[] = [];

      json.sections.forEach((sec: any, sIdx: number) => {
        const secName = String(sec.name || sec.section_name || `Section ${sIdx + 1}`).trim();
        const qs = parseJsonQuestions(sec.questions || [], secName);
        qs.forEach((q, qIdx) => {
          if (!q.isValid) {
            warnings.push(`${secName} Q${qIdx + 1}: ${q.error || 'Validation issue'}`);
          }
        });
        sections.push({ id: `sec_${sIdx + 1}`, name: secName, questions: qs });
        allQuestions.push(...qs);
      });

      const validCount = allQuestions.filter(q => q.isValid).length;
      return {
        questions: allQuestions,
        sections,
        sourceFormat: 'json',
        fileName: file.name,
        warnings,
        validCount,
        invalidCount: allQuestions.length - validCount
      };
    }

    const parsed = parseJsonQuestions(json, 'General Section');
    const grouped = groupBySection(parsed.map((q, idx) => {
      if (!q.isValid) warnings.push(`Q${idx + 1}: ${q.error || 'Validation issue'}`);
      return { question: q, sectionName: q.subjectName || 'General Section' };
    }));
    const validCount = parsed.filter(q => q.isValid).length;
    return {
      questions: parsed,
      sections: grouped,
      sourceFormat: 'json',
      fileName: file.name,
      warnings,
      validCount,
      invalidCount: parsed.length - validCount
    };
  }

  // Excel (.xlsx / .xls) or CSV (.csv)
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    throw new Error('The uploaded spreadsheet has no worksheets.');
  }
  const sheet = workbook.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json<Record<string, any>>(sheet, { defval: '' });

  if (!rows || rows.length === 0) {
    throw new Error('The uploaded spreadsheet is empty. Add rows below the header row.');
  }

  const mapped = rows
    .filter(r => Object.values(r).some(v => String(v ?? '').trim() !== ''))
    .map((r, idx) => mapRowToQuestion(r, idx));

  mapped.forEach(m => {
    if (m.warning) warnings.push(m.warning);
  });

  const questions = mapped.map(m => m.question);
  const validCount = questions.filter(q => q.isValid).length;

  return {
    questions,
    sections: groupBySection(mapped),
    sourceFormat: ext === 'csv' ? 'csv' : 'xlsx',
    fileName: file.name,
    warnings,
    validCount,
    invalidCount: questions.length - validCount
  };
}

export function downloadSampleExcelTemplate() {
  const sampleRows = [
    {
      Section: 'General Awareness',
      Subject: 'Polity',
      Question_EN: 'Which Article of the Indian Constitution guarantees Equality before Law?',
      Question_HI: 'भारतीय संविधान का कौन सा अनुच्छेद कानून के समक्ष समानता की गारंटी देता है?',
      Option_A: 'Article 14',
      Option_B: 'Article 17',
      Option_C: 'Article 19',
      Option_D: 'Article 21',
      Option_A_HI: 'अनुच्छेद 14',
      Option_B_HI: 'अनुच्छेद 17',
      Option_C_HI: 'अनुच्छेद 19',
      Option_D_HI: 'अनुच्छेद 21',
      Answer: 'A',
      Explanation_EN: 'Article 14 guarantees equality before the law and equal protection of laws.',
      Explanation_HI: 'अनुच्छेद 14 कानून के समक्ष समानता प्रदान करता है।',
      Difficulty: 'easy',
      ImageURL: ''
    },
    {
      Section: 'Mathematics',
      Subject: 'Percentage',
      Question_EN: 'If 20% of a number is 48, what is 50% of that number?',
      Question_HI: 'यदि किसी संख्या का 20% मान 48 है, तो उस संख्या का 50% क्या होगा?',
      Option_A: '100',
      Option_B: '120',
      Option_C: '140',
      Option_D: '160',
      Option_A_HI: '100',
      Option_B_HI: '120',
      Option_C_HI: '140',
      Option_D_HI: '160',
      Answer: 'B',
      Explanation_EN: 'Number = 48 / 0.20 = 240. Therefore 50% of 240 = 120.',
      Explanation_HI: 'संख्या = 48 / 0.20 = 240, अतः 50% = 120।',
      Difficulty: 'easy',
      ImageURL: ''
    }
  ];

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(sampleRows);
  XLSX.utils.book_append_sheet(wb, ws, 'Questions');
  XLSX.writeFile(wb, 'examlyn_model_paper_template.xlsx');
}

export function downloadSampleJsonTemplate() {
  const payload = {
    title: 'Sample Government Model Question Paper - Set A',
    duration: 60,
    positiveMarks: 2,
    negativeMarks: 0.5,
    sections: [
      {
        name: 'General Awareness',
        questions: [
          {
            questionText: 'Which Article guarantees Equality before Law?',
            questionTextHi: 'कौन सा अनुच्छेद कानून के समक्ष समानता की गारंटी देता है?',
            options: [
              { id: 'A', text: 'Article 14', textHi: 'अनुच्छेद 14' },
              { id: 'B', text: 'Article 17', textHi: 'अनुच्छेद 17' },
              { id: 'C', text: 'Article 19', textHi: 'अनुच्छेद 19' },
              { id: 'D', text: 'Article 21', textHi: 'अनुच्छेद 21' }
            ],
            correctAnswer: 'A',
            explanation: 'Article 14 provides equality before the law.',
            difficulty: 'easy'
          }
        ]
      }
    ]
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'examlyn_model_paper_template.json';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

const escapeHtml = (value: unknown): string =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export function openPrintableModelPaper(opts: {
  title: string;
  examName: string;
  paperCode?: string;
  duration: number;
  positiveMarks: number;
  negativeMarks: number;
  sections: Array<{ name: string; questions: ParsedQuestion[] }>;
  includeAnswerKey?: boolean;
}) {
  const totalQ = opts.sections.reduce((acc, s) => acc + s.questions.length, 0);
  const totalMarks = totalQ * opts.positiveMarks;
  const studentOrigin = 'https://www.examlyn.in';
  const qrPayload = opts.paperCode
    ? `${studentOrigin}/user/omr-portal?view=answer-key&code=${encodeURIComponent(opts.paperCode)}`
    : `${studentOrigin}/user/omr-portal`;

  let qIndex = 0;
  const sectionsHtml = opts.sections.map((sec) => {
    const qHtml = sec.questions.map((q) => {
      qIndex += 1;
      const optHtml = (q.options || []).map((o) => `
        <div style="margin: 2px 0; font-size: 11px;">
          <strong>(${escapeHtml(o.id)})</strong> ${escapeHtml(o.text)}${o.textHi && o.textHi !== o.text ? ` / ${escapeHtml(o.textHi)}` : ''}
        </div>
      `).join('');
      return `
        <div style="break-inside: avoid; margin-bottom: 10px; padding-bottom: 8px; border-bottom: 1px dashed #cbd5e1;">
          <div style="font-size: 12px; font-weight: 700; color: #0f172a;">
            Q${qIndex}. ${escapeHtml(q.questionText)}
          </div>
          ${q.questionTextHi && q.questionTextHi !== q.questionText ? `<div style="font-size: 11.5px; color: #334155; margin-top: 2px;">${escapeHtml(q.questionTextHi)}</div>` : ''}
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 4px 12px; margin-top: 5px;">${optHtml}</div>
        </div>
      `;
    }).join('');
    return `
      <div style="margin-top: 14px;">
        <div style="background: #0F766E; color: #fff; padding: 5px 10px; font-size: 11px; font-weight: 800; text-transform: uppercase; border-radius: 4px; margin-bottom: 8px;">
          ${escapeHtml(sec.name)} (${sec.questions.length} Questions)
        </div>
        ${qHtml}
      </div>
    `;
  }).join('');

  let keyIndex = 0;
  const answerKeyRows = opts.includeAnswerKey ? opts.sections.flatMap(s => s.questions).map(q => {
    keyIndex += 1;
    return `<div style="border: 1px solid #cbd5e1; padding: 4px 6px; font-size: 10.5px; font-family: monospace; text-align: center;"><strong>Q${keyIndex}:</strong> ${escapeHtml(q.correctAnswer || '-')}</div>`;
  }).join('') : '';

  const html = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>${escapeHtml(opts.title)}</title>
<style>
  @page { size: A4; margin: 12mm; }
  body { font-family: Inter, 'Noto Sans Devanagari', sans-serif; color: #0f172a; margin: 0; padding: 12px; }
</style></head>
<body>
  <div style="border-bottom: 2.5px solid #0F766E; padding-bottom: 10px; margin-bottom: 12px; display: flex; justify-content: space-between; align-items: center;">
    <div>
      <div style="font-size: 10px; font-weight: 800; color: #0F766E; letter-spacing: 1px; text-transform: uppercase;">${escapeHtml(opts.examName)} • MODEL QUESTION PAPER</div>
      <h1 style="margin: 3px 0; font-size: 18px; font-weight: 900;">${escapeHtml(opts.title)}</h1>
      <div style="font-size: 11px; color: #475569; font-weight: 600;">
        Questions: ${totalQ} • Max Marks: ${totalMarks} • Time: ${opts.duration} Min • Marking: +${opts.positiveMarks} / ${opts.negativeMarks > 0 ? `-${opts.negativeMarks}` : '0'}
        ${opts.paperCode ? ` • Paper Code: <strong>${escapeHtml(opts.paperCode)}</strong>` : ''}
      </div>
    </div>
    <div style="text-align: center; font-size: 8px; color: #475569;">
      <div style="border: 1px solid #0f172a; padding: 4px 8px; font-family: monospace; font-weight: 900;">CODE<br/>${escapeHtml(opts.paperCode || 'PREVIEW')}</div>
      <div style="margin-top: 2px;">Answer Key Link:<br/>${escapeHtml(qrPayload)}</div>
    </div>
  </div>
  ${sectionsHtml}
  ${opts.includeAnswerKey ? `
    <div style="page-break-before: always; margin-top: 20px;">
      <h2 style="font-size: 14px; font-weight: 900; border-bottom: 2px solid #0F766E; padding-bottom: 4px; color: #0F766E;">Official Master Answer Key</h2>
      <div style="display: grid; grid-template-columns: repeat(5, 1fr); gap: 6px; margin-top: 10px;">${answerKeyRows}</div>
    </div>` : ''}
  <div style="margin-top: 20px; border-top: 1px solid #e2e8f0; padding-top: 6px; font-size: 9px; color: #64748b; text-align: center;">
    <strong>Examlyn</strong> • Developed by SumioTech • Official Printable Model Paper
  </div>
</body></html>`;

  const win = window.open('', '_blank', 'width=960,height=760');
  if (win) {
    win.document.open();
    win.document.write(html);
    win.document.close();
    setTimeout(() => win.print(), 350);
  }
}
