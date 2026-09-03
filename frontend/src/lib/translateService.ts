// ─────────────────────────────────────────────────────────────────────────────
// CLIENT-SIDE REAL-TIME BILINGUAL TRANSLATION SERVICE
// Instant transparent fallback translator that caches question & option translations
// ─────────────────────────────────────────────────────────────────────────────

import { API_BASE_URL } from './api';
import { SupportedLanguage } from './i18n/translations';

const translationCache = new Map<string, string>();

export async function translateText(text: string, targetLang: SupportedLanguage = 'hi'): Promise<string> {
  if (!text || targetLang === 'en') return text;

  const cacheKey = `${targetLang}:${text}`;
  if (translationCache.has(cacheKey)) {
    return translationCache.get(cacheKey)!;
  }

  try {
    const res = await fetch(`${API_BASE_URL}/translate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, targetLang })
    });
    const data = await res.json();
    if (data.success && data.translatedText) {
      translationCache.set(cacheKey, data.translatedText);
      return data.translatedText;
    }
  } catch (e) {
    console.warn('Translation service fallback note:', e);
  }

  return text;
}
