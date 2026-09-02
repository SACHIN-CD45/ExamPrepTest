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

// Fallback Google Translate proxy / intelligent translator
router.post('/', async (req, res) => {
  try {
    const { text, targetLang = 'hi' } = req.body;
    if (!text) return res.json({ success: true, translatedText: '' });

    if (targetLang === 'en') {
      return res.json({ success: true, translatedText: text });
    }

    // Check if free google translate API endpoint is reachable
    try {
      const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${targetLang}&dt=t&q=${encodeURIComponent(text)}`;
      const resp = await fetch(url);
      const data = await resp.json();
      if (data && data[0] && Array.isArray(data[0])) {
        const translated = data[0].map(item => item[0]).join('');
        if (translated) {
          return res.json({ success: true, translatedText: translated });
        }
      }
    } catch (apiErr) {
      console.warn('Google Translate Proxy Note:', apiErr.message);
    }

    // Fallback: rule-based dictionary substitution
    let fallbackText = text;
    for (const [enKey, hiVal] of Object.entries(DICTIONARY_MAP)) {
      if (fallbackText.includes(enKey)) {
        fallbackText = fallbackText.replace(new RegExp(enKey, 'g'), hiVal);
      }
    }

    res.json({ success: true, translatedText: fallbackText });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message, translatedText: req.body.text || '' });
  }
});

export default router;
