/**
 * Enterprise Automatic English-to-Hindi Question Translator
 * Automatically translates question prompt, options, and explanations into Hindi
 * if Hindi fields are not supplied during question creation, upload, or test publishing.
 */

// In-memory LRU translation cache to prevent repeated API calls
const translationCache = new Map();

// Standard educational dictionary for rapid, reliable fallback translation
const ACADEMIC_DICTIONARY = {
  'Which of the following': 'निम्नलिखित में से कौन सा',
  'What is the value of': 'का मान क्या है',
  'Find the value of': 'मान ज्ञात कीजिए',
  'What is the SI unit of': 'का SI मात्रक क्या है',
  'Which Article of the Indian Constitution': 'भारतीय संविधान का कौन सा अनुच्छेद',
  'Under which Article': 'किस अनुच्छेद के तहत',
  'Who among the following': 'निम्नलिखित में से कौन',
  'Where was the first': 'पहला कहाँ आयोजित किया गया था',
  'Select the correct option': 'सही विकल्प का चयन करें',
  'Identify the correct': 'सही की पहचान करें',
  'Find the odd one out': 'विषम का चयन करें',
  'In how many days': 'कितने दिनों में',
  'If the price of': 'यदि मूल्य में',
  'What is the formula of': 'का सूत्र क्या है',
  'Which country is': 'कौन सा देश',
  'Correct': 'सही',
  'Incorrect': 'गलत',
  'None of the above': 'उपरोक्त में से कोई नहीं',
  'All of the above': 'उपरोक्त सभी',
  'Both A and B': 'A और B दोनों',
  'Neither A nor B': 'न तो A और न ही B'
};

/**
 * Checks if a string already contains substantial Hindi (Devanagari) characters.
 */
export const hasHindiScript = (text) => {
  if (!text || typeof text !== 'string') return false;
  return /[\u0900-\u097F]/.test(text);
};

/**
 * Translates a single text string from English to Hindi.
 */
export const autoTranslateToHindi = async (text, targetLang = 'hi') => {
  if (!text || typeof text !== 'string' || !text.trim()) return '';
  const clean = text.trim();

  // If already in Devanagari script, return as-is
  if (hasHindiScript(clean)) return clean;

  // Check in-memory cache
  const cacheKey = `${targetLang}:${clean}`;
  if (translationCache.has(cacheKey)) {
    return translationCache.get(cacheKey);
  }

  // 1. Try Google Translate Free API endpoint
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${targetLang}&dt=t&q=${encodeURIComponent(clean)}`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);

    const resp = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);

    if (resp.ok) {
      const data = await resp.json();
      if (data && Array.isArray(data[0])) {
        const translated = data[0].map(item => item[0]).join('');
        if (translated && translated.trim()) {
          translationCache.set(cacheKey, translated.trim());
          if (translationCache.size > 5000) {
            const firstKey = translationCache.keys().next().value;
            translationCache.delete(firstKey);
          }
          return translated.trim();
        }
      }
    }
  } catch (err) {
    // Network or timeout warning - gracefully proceed to dictionary fallback
  }

  // 2. Groq / Gemini LLM translation fallback (high accuracy for Indian exam terms)
  if (targetLang === 'hi' && process.env.GROQ_API_KEY) {
    try {
      const resp = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${String(process.env.GROQ_API_KEY).trim()}`
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          temperature: 0,
          max_tokens: 400,
          messages: [
            { role: 'system', content: 'Translate to natural accurate Hindi (Devanagari). Keep formulas, numbers, and symbols intact. Return ONLY the Hindi translation.' },
            { role: 'user', content: clean }
          ]
        }),
        signal: AbortSignal.timeout(7000)
      });
      if (resp.ok) {
        const data = await resp.json();
        const out = String(data?.choices?.[0]?.message?.content || '').trim();
        if (out && hasHindiScript(out)) {
          translationCache.set(cacheKey, out);
          return out;
        }
      }
    } catch (_) {}
  }

  // 3. Dictionary-based substitution fallback (only return if it actually produced Devanagari!)
  let fallback = clean;
  for (const [enKey, hiVal] of Object.entries(ACADEMIC_DICTIONARY)) {
    if (fallback.includes(enKey)) {
      fallback = fallback.replace(new RegExp(enKey, 'g'), hiVal);
    }
  }

  return hasHindiScript(fallback) ? fallback : '';
};

/**
 * Automatically enriches a question object with Hindi translations if missing.
 * Leaves Hindi blank (never copies raw English) if upstream translation fails,
 * so the frontend knows to live-translate cleanly instead of displaying fake Hindi.
 */
export const autoTranslateQuestion = async (q) => {
  if (!q) return q;

  const enriched = { ...q };

  // 1. Translate questionText if questionTextHi is missing or lacks Devanagari
  if ((!enriched.questionTextHi || !hasHindiScript(enriched.questionTextHi)) && enriched.questionText && enriched.questionText.trim()) {
    try {
      const tr = await autoTranslateToHindi(enriched.questionText, 'hi');
      if (tr && hasHindiScript(tr)) enriched.questionTextHi = tr;
      else if (!hasHindiScript(enriched.questionTextHi)) enriched.questionTextHi = '';
    } catch (e) {
      if (!hasHindiScript(enriched.questionTextHi)) enriched.questionTextHi = '';
    }
  }

  // 2. Translate options
  if (Array.isArray(enriched.options) && enriched.options.length > 0) {
    enriched.options = await Promise.all(
      enriched.options.map(async (opt, idx) => {
        if (typeof opt === 'string') {
          const optHi = await autoTranslateToHindi(opt, 'hi');
          return {
            id: ['A', 'B', 'C', 'D', 'E', 'F'][idx] || String.fromCharCode(65 + idx),
            text: opt,
            textHi: hasHindiScript(optHi) ? optHi : ''
          };
        }

        const optText = opt?.text || '';
        let optTextHi = opt?.textHi || '';
        if ((!optTextHi || !optTextHi.trim() || optTextHi.trim() === optText.trim()) && optText && optText.trim() && /[a-zA-Z]/.test(optText)) {
          try {
            const tr = await autoTranslateToHindi(optText, 'hi');
            optTextHi = hasHindiScript(tr) ? tr : '';
          } catch (e) {
            optTextHi = '';
          }
        }

        return {
          ...opt,
          id: opt?.id || ['A', 'B', 'C', 'D', 'E', 'F'][idx] || String.fromCharCode(65 + idx),
          text: optText,
          textHi: optTextHi
        };
      })
    );
  }

  // 3. Translate explanation if explanationHi is missing or lacks Devanagari
  if ((!enriched.explanationHi || !hasHindiScript(enriched.explanationHi)) && enriched.explanation && enriched.explanation.trim()) {
    try {
      const tr = await autoTranslateToHindi(enriched.explanation, 'hi');
      if (tr && hasHindiScript(tr)) enriched.explanationHi = tr;
      else if (!hasHindiScript(enriched.explanationHi)) enriched.explanationHi = '';
    } catch (e) {
      if (!hasHindiScript(enriched.explanationHi)) enriched.explanationHi = '';
    }
  }

  return enriched;
};

/**
 * Batch translate an array of questions with concurrency control.
 */
export const autoTranslateQuestionsBatch = async (questions, concurrency = 5) => {
  if (!Array.isArray(questions)) return [];

  const results = [];
  for (let i = 0; i < questions.length; i += concurrency) {
    const chunk = questions.slice(i, i + concurrency);
    const translatedChunk = await Promise.all(chunk.map(q => autoTranslateQuestion(q)));
    results.push(...translatedChunk);
  }
  return results;
};

export default {
  hasHindiScript,
  autoTranslateToHindi,
  autoTranslateQuestion,
  autoTranslateQuestionsBatch
};
