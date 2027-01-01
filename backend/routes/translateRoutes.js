import express from 'express';

const router = express.Router();

// Real-time dictionary & intelligent translation cache
const DICTIONARY_MAP = {
  'A student scored': 'एक छात्र ने अंक प्राप्त किए',
  'What is the maximum marks': 'अधिकतम अंक क्या हैं',
  'Find the value of': 'मान ज्ञात कीजिए',
  'If the price of': 'यदि मूल्य में',
  'In how many days': 'कितने दिनों में',
  'Select the related word': 'संबंधित शब्द का चयन करें',
  'Find the odd one out': 'विषम विकल्प का चयन करें',
  'Which Article of the Indian Constitution': 'भारतीय संविधान का कौन सा अनुच्छेद',
  'Under which Article': 'किस अनुच्छेद के तहत',
  'Who among the following': 'निम्नलिखित में से कौन',
  'What is the SI unit of': 'का SI मात्रक क्या है',
  'Which vitamin is essential': 'कौन सा विटामिन आवश्यक है',
  'Where was the first': 'कहाँ आयोजित किया गया था',
  'Identify the compound': 'समास की पहचान करें',
  'What is the correct Sandhi': 'सही संधि विच्छेद क्या है',
  'What is the meaning of': 'का सही अर्थ क्या है',
  'Select the option': 'सही विकल्प का चयन करें'
};

// Bounded in-memory translation cache (protects upstream & scales to 10k concurrent exam users)
const TRANSLATION_CACHE = new Map();
const MAX_CACHE_SIZE = 10000;

const cacheSet = (key, val) => {
  if (TRANSLATION_CACHE.size >= MAX_CACHE_SIZE) {
    const firstKey = TRANSLATION_CACHE.keys().next().value;
    if (firstKey) TRANSLATION_CACHE.delete(firstKey);
  }
  TRANSLATION_CACHE.set(key, val);
};

async function translateSingleText(text, targetLang = 'hi') {
  const clean = String(text || '');
  if (!clean.trim() || targetLang === 'en') return clean;

  const cacheKey = `${targetLang}:${clean}`;
  if (TRANSLATION_CACHE.has(cacheKey)) {
    return TRANSLATION_CACHE.get(cacheKey);
  }

  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(targetLang)}&dt=t&q=${encodeURIComponent(clean)}`;
    const resp = await fetch(url, { signal: AbortSignal.timeout(4500) });
    if (resp.ok) {
      const data = await resp.json();
      if (data && data[0] && Array.isArray(data[0])) {
        const translated = data[0].map(item => item[0]).join('');
        if (translated) {
          cacheSet(cacheKey, translated);
          return translated;
        }
      }
    }
  } catch (apiErr) {
    console.warn('Google Translate Proxy Note:', apiErr.message);
  }

  // 2. Groq LLM translation fallback (fast & accurate for Hindi/regional exams)
  const langNames = { hi: 'Hindi (Devanagari)', mr: 'Marathi (Devanagari)', gu: 'Gujarati', te: 'Telugu', bn: 'Bengali' };
  if (process.env.GROQ_API_KEY && langNames[targetLang]) {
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
            { role: 'system', content: `Translate cleanly into ${langNames[targetLang]}. Preserve math expressions, formulas, and numbers exactly. Return ONLY the translated text.` },
            { role: 'user', content: clean }
          ]
        }),
        signal: AbortSignal.timeout(7000)
      });
      if (resp.ok) {
        const data = await resp.json();
        const translated = String(data?.choices?.[0]?.message?.content || '').trim();
        if (translated && translated !== clean) {
          cacheSet(cacheKey, translated);
          return translated;
        }
      }
    } catch (_) {}
  }

  // 3. Fallback: rule-based dictionary substitution (Hindi only)
  let fallbackText = clean;
  if (targetLang === 'hi') {
    for (const [enKey, hiVal] of Object.entries(DICTIONARY_MAP)) {
      if (fallbackText.includes(enKey)) {
        fallbackText = fallbackText.replace(new RegExp(enKey, 'g'), hiVal);
      }
    }
  }
  return fallbackText;
}

// Single-string translation endpoint
router.post('/', async (req, res) => {
  try {
    const { text, targetLang = 'hi' } = req.body;
    if (!text) return res.json({ success: true, translatedText: '' });
    const allowedLangs = ['en', 'hi', 'mr', 'gu', 'te', 'bn'];
    const safeLang = allowedLangs.includes(String(targetLang).toLowerCase()) ? String(targetLang).toLowerCase() : 'hi';
    const translatedText = await translateSingleText(text, safeLang);
    res.json({ success: true, translatedText });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message, translatedText: req.body.text || '' });
  }
});

// High-speed batch translation endpoint (translates a full question + options + passage in 1 round-trip)
router.post('/batch', async (req, res) => {
  try {
    const { texts, targetLang = 'hi' } = req.body;
    if (!Array.isArray(texts) || texts.length === 0) {
      return res.json({ success: true, translations: {} });
    }
    const allowedLangs = ['en', 'hi', 'mr', 'gu', 'te', 'bn'];
    const safeLang = allowedLangs.includes(String(targetLang).toLowerCase()) ? String(targetLang).toLowerCase() : 'hi';
    const unique = Array.from(new Set(texts.map(t => String(t || '').trim()).filter(Boolean))).slice(0, 25);

    const results = await Promise.all(unique.map(async (t) => [t, await translateSingleText(t, safeLang)]));
    res.json({ success: true, translations: Object.fromEntries(results) });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message, translations: {} });
  }
});

export default router;
