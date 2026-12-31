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

export async function translateBatch(texts: string[], targetLang: SupportedLanguage = 'hi'): Promise<Record<string, string>> {
  const unique = Array.from(new Set(texts.map(t => String(t || '').trim()).filter(Boolean)));
  if (unique.length === 0 || targetLang === 'en') return {};

  const result: Record<string, string> = {};
  const missing: string[] = [];

  for (const t of unique) {
    const key = `${targetLang}:${t}`;
    if (translationCache.has(key)) {
      result[t] = translationCache.get(key)!;
    } else {
      missing.push(t);
    }
  }

  if (missing.length === 0) return result;

  try {
    const res = await fetch(`${API_BASE_URL}/translate/batch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ texts: missing, targetLang })
    });
    const data = await res.json();
    if (data?.success && data?.translations) {
      for (const [src, dst] of Object.entries(data.translations)) {
        if (typeof dst === 'string' && dst.trim()) {
          translationCache.set(`${targetLang}:${src}`, dst);
          result[src] = dst;
        }
      }
    }
  } catch (e) {
    console.warn('Batch translation fallback note:', e);
  }

  return result;
}
