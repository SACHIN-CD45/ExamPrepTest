/**
 * Examlyn 2-Layer Auto Answer Verification Engine
 * Layer 1 (Deterministic, 0ms, offline-safe):
 *   - Empty question / options check
 *   - Duplicate options check
 *   - Correct answer key validity (must match an option ID for MCQs)
 *   - Explanation-vs-Answer contradiction detector (EN & HI: "Answer: (C)", "उत्तर: C", etc.)
 *   - Missing Hindi Devanagari check when examLanguage is 'both' or 'hi'
 * Layer 2 (Live AI Verification via Groq or Gemini configured in backend/.env):
 *   - Independently solves MCQ and compares against stored correctAnswer
 *   - Returns structured verdict, suggestedAnswer, confidence (0-100), and concise reason
 */

const HAS_DEVANAGARI = /[\u0900-\u097F]/;

function extractAnswerMentionFromExplanation(explanation = '') {
  const txt = String(explanation || '');
  if (!txt.trim()) return null;

  const patterns = [
    /(?:correct\s+(?:answer|option|choice)\s*(?:is|:|-)\s*\(?([A-F])\)?)/i,
    /(?:^|\n|\.\s)(?:ans(?:wer)?|उत्तर)\s*[:=-]?\s*\(?([A-F])\)?(?:\b|$)/i,
    /(?:option|विकल्प)\s*\(?([A-F])\)?\s*(?:is\s+correct|सही\s+है)/i,
    /(?:सही\s+(?:उत्तर|विकल्प)\s*(?:है|:|-)\s*\(?([A-F])\)?)/i,
  ];
  for (const re of patterns) {
    const m = txt.match(re);
    if (m && m[1]) return m[1].toUpperCase();
  }
  return null;
}

export function runDeterministicChecks(q) {
  const issues = [];
  let suggestedAnswer = '';
  let status = 'verified';

  const text = String(q.questionText || '').trim();
  const options = Array.isArray(q.options) ? q.options : [];
  const ans = String(q.correctAnswer || '').trim().toUpperCase();
  const qType = String(q.questionType || 'single_choice').toLowerCase();
  const explanation = String(q.explanation || '').trim();

  if (text.length < 5) {
    issues.push('Question text is too short or empty.');
    status = 'needs_review';
  }

  if (['single_choice', 'diagram_based', 'passage', 'match_the_following'].includes(qType)) {
    if (options.length < 2) {
      issues.push(`Only ${options.length} option(s) found.`);
      status = 'needs_review';
    } else {
      const ids = options.map((o) => String(o.id || '').toUpperCase().trim());
      if (!ids.includes(ans)) {
        issues.push(`Stored answer "${ans || 'EMPTY'}" does not match any option (${ids.join(', ')}).`);
        status = 'flagged_wrong';
      }

      const normTexts = options
        .map((o) => String(o.text || '').toLowerCase().replace(/\s+/g, ' ').trim())
        .filter(Boolean);
      const uniqueTexts = new Set(normTexts);
      if (normTexts.length >= 2 && uniqueTexts.size < normTexts.length) {
        issues.push('Duplicate option texts detected.');
        if (status === 'verified') status = 'needs_review';
      }

      const mentioned = extractAnswerMentionFromExplanation(explanation);
      if (mentioned && ids.includes(mentioned) && ans && mentioned !== ans) {
        issues.push(`Explanation indicates option "${mentioned}", but answer key is "${ans}".`);
        status = 'flagged_wrong';
        suggestedAnswer = mentioned;
      }
    }
  } else if (!ans && !q.blankAnswer) {
    issues.push('Missing answer value.');
    status = 'flagged_wrong';
  }

  if (explanation.length < 8) {
    issues.push('Explanation is missing or very short.');
    if (status === 'verified') status = 'needs_review';
  }

  const lang = q.examLanguage || 'both';
  if (lang !== 'en' && !HAS_DEVANAGARI.test(String(q.questionTextHi || ''))) {
    issues.push('Hindi Devanagari translation missing for question.');
    if (status === 'verified') status = 'needs_review';
  }

  return { status, issues, suggestedAnswer };
}

function buildAiPrompt(q) {
  const optionsText = (Array.isArray(q.options) ? q.options : [])
    .map((o) => `${String(o.id || '').toUpperCase()}. ${o.text || ''}`)
    .join('\n');
  return [
    'You are an expert Indian competitive-exam fact-checker.',
    'Independently solve the MCQ below and verify whether the stored answer key is correct.',
    'Respond ONLY with a single compact JSON object with keys:',
    '{"verdict":"verified|flagged_wrong|needs_review","suggestedAnswer":"A|B|C|D","confidence":0-100,"reason":"max 25 words"}',
    '',
    `Question: ${String(q.questionText || '').slice(0, 800)}`,
    q.passage ? `Passage: ${String(q.passage).slice(0, 500)}` : '',
    `Options:\n${optionsText}`,
    `Stored Answer Key: ${String(q.correctAnswer || '').toUpperCase()}`,
    q.explanation ? `Stored Explanation: ${String(q.explanation).slice(0, 400)}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

function parseJsonVerdict(rawText = '') {
  const s = String(rawText || '').trim();
  const match = s.match(/\{[\s\S]*\}/);
  if (!match) return null;
  try {
    const obj = JSON.parse(match[0]);
    const v = String(obj.verdict || '').toLowerCase();
    const verdict = ['verified', 'flagged_wrong', 'needs_review'].includes(v) ? v : 'needs_review';
    const suggestedAnswer = String(obj.suggestedAnswer || '').toUpperCase().replace(/[^A-F0-9.\-]/g, '').slice(0, 12);
    const confidence = Math.max(0, Math.min(100, Number(obj.confidence) || 60));
    const reason = String(obj.reason || '').trim().slice(0, 220);
    return { verdict, suggestedAnswer, confidence, reason };
  } catch {
    return null;
  }
}

async function verifyWithGroq(prompt) {
  const apiKey = String(process.env.GROQ_API_KEY || '').trim();
  if (!apiKey) return null;
  try {
    const resp = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        temperature: 0,
        max_tokens: 180,
        messages: [
          { role: 'system', content: 'Return strict JSON only. No markdown fences.' },
          { role: 'user', content: prompt },
        ],
      }),
      signal: AbortSignal.timeout(12000),
    });
    if (!resp.ok) return null;
    const data = await resp.json();
    const content = data?.choices?.[0]?.message?.content || '';
    const parsed = parseJsonVerdict(content);
    return parsed ? { ...parsed, provider: 'groq' } : null;
  } catch {
    return null;
  }
}

async function verifyWithGemini(prompt) {
  const apiKey = String(process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) return null;
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0, maxOutputTokens: 200 },
      }),
      signal: AbortSignal.timeout(12000),
    });
    if (!resp.ok) return null;
    const data = await resp.json();
    const content = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const parsed = parseJsonVerdict(content);
    return parsed ? { ...parsed, provider: 'gemini' } : null;
  } catch {
    return null;
  }
}

/**
 * Verifies a single question using deterministic checks + optional AI fact-check (Groq -> Gemini).
 */
export async function verifySingleQuestionAnswer(q, { useAi = true } = {}) {
  const det = runDeterministicChecks(q);
  const qType = String(q.questionType || 'single_choice').toLowerCase();
  const isMcq = ['single_choice', 'diagram_based', 'passage', 'match_the_following'].includes(qType)
    && Array.isArray(q.options) && q.options.length >= 2;

  // Hard deterministic mismatch: flag immediately (still keep AI note if desired)
  if (useAi && isMcq && (process.env.GROQ_API_KEY || process.env.GEMINI_API_KEY)) {
    const prompt = buildAiPrompt(q);
    const aiResult = (await verifyWithGroq(prompt)) || (await verifyWithGemini(prompt));
    if (aiResult) {
      const validIds = q.options.map((o) => String(o.id || '').toUpperCase());
      const storedAns = String(q.correctAnswer || '').toUpperCase().trim();
      let finalStatus = aiResult.verdict;
      let suggested = validIds.includes(aiResult.suggestedAnswer) ? aiResult.suggestedAnswer : det.suggestedAnswer;

      // Never allow AI to silently mark a broken key as verified
      if (!validIds.includes(storedAns)) {
        finalStatus = 'flagged_wrong';
      } else if (aiResult.suggestedAnswer && validIds.includes(aiResult.suggestedAnswer) && aiResult.suggestedAnswer !== storedAns && aiResult.confidence >= 70) {
        finalStatus = 'flagged_wrong';
        suggested = aiResult.suggestedAnswer;
      } else if (det.status === 'flagged_wrong') {
        finalStatus = 'flagged_wrong';
        if (!suggested) suggested = det.suggestedAnswer;
      }

      const reasonParts = [];
      if (aiResult.reason) reasonParts.push(aiResult.reason);
      if (det.issues.length > 0) reasonParts.push(det.issues.join(' '));

      return {
        status: finalStatus,
        confidence: aiResult.confidence,
        suggestedAnswer: suggested || '',
        reason: reasonParts.join(' | ').slice(0, 320),
        provider: aiResult.provider,
        checkedAt: new Date(),
      };
    }
  }

  return {
    status: det.status,
    confidence: det.status === 'flagged_wrong' ? 85 : det.status === 'verified' ? 75 : 50,
    suggestedAnswer: det.suggestedAnswer || '',
    reason: det.issues.length > 0 ? det.issues.join(' | ').slice(0, 320) : 'Passed structural & consistency checks.',
    provider: 'rules',
    checkedAt: new Date(),
  };
}

export async function verifyQuestionsBatch(questions = [], { useAi = true, concurrency = 3 } = {}) {
  const results = [];
  for (let i = 0; i < questions.length; i += concurrency) {
    const chunk = questions.slice(i, i + concurrency);
    const verified = await Promise.all(chunk.map(async (q) => ({
      questionId: q._id,
      verification: await verifySingleQuestionAnswer(q, { useAi }),
    })));
    results.push(...verified);
  }
  return results;
}
