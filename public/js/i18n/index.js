import uz from './uz.js';
import ru from './ru.js';
import en from './en.js';

export const LANGS = ['uz', 'ru', 'en'];
export const DICTS = { uz, ru, en };

export function getDict(lang) {
  return DICTS[lang] || DICTS.uz;
}

export function pickLocalized(obj, lang) {
  if (!obj) return '';
  if (typeof obj === 'string') return obj;
  return obj[lang] || obj.uz || obj.en || obj.ru || '';
}

export function formatDate(isoString, lang) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const localeMap = { uz: 'uz-Latn-UZ', ru: 'ru-RU', en: 'en-US' };
  try {
    return new Intl.DateTimeFormat(localeMap[lang] || 'uz-Latn-UZ', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function sanitizeUrl(url) {
  const val = String(url ?? '').trim();
  if (!val) return '';
  if (val.startsWith('/') && !val.startsWith('//')) return val;
  try {
    const parsed = new URL(val);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:' || parsed.protocol === 'mailto:') {
      return parsed.href;
    }
  } catch {
    return '';
  }
  return '';
}
