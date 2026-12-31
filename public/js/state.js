// Lightweight reactive application state & API wrapper

import { LANGS } from './i18n/index.js';

const STORAGE_LANG = 'aiy_lang';
const STORAGE_THEME = 'aiy_theme';

function detectInitialLang() {
  try {
    const saved = localStorage.getItem(STORAGE_LANG);
    if (LANGS.includes(saved)) return saved;
  } catch {}
  return 'uz';
}

function detectInitialTheme() {
  try {
    const saved = localStorage.getItem(STORAGE_THEME);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {}
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

export const DEFAULT_CONFIG = {
  botHandle: '@AiYordamci_bot',
  botUrl: 'https://t.me/AiYordamci_bot',
  features: {
    videoGenerationAvailable: false,
  },
  contact: {
    supportTelegram: '',
    supportEmail: '',
    supportHours: { uz: '', ru: '', en: '' },
  },
  plans: [],
  pricingUpdatedAt: null,
};

export const state = {
  lang: detectInitialLang(),
  theme: detectInitialTheme(),
  config: structuredClone(DEFAULT_CONFIG),
  news: [],
  newsLoaded: false,
  newsError: null,
  configLoaded: false,
  route: '/',
  activeShowcaseTab: 'text',
  newsFilterCategory: 'all',
  newsSearch: '',
  faqFilterCategory: 'all',
  faqSearch: '',
};

const listeners = new Set();

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function notify(reason = 'state') {
  for (const fn of listeners) fn(reason);
}

export function setTheme(theme) {
  state.theme = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', state.theme);
  try {
    localStorage.setItem(STORAGE_THEME, state.theme);
  } catch {}
  notify('theme');
}

export function toggleTheme() {
  setTheme(state.theme === 'dark' ? 'light' : 'dark');
}

export function setLang(lang) {
  if (!LANGS.includes(lang) || lang === state.lang) return;
  state.lang = lang;
  document.documentElement.setAttribute('lang', lang);
  try {
    localStorage.setItem(STORAGE_LANG, lang);
  } catch {}
  notify('lang');
}

export function applyInitialAttributes() {
  document.documentElement.setAttribute('data-theme', state.theme);
  document.documentElement.setAttribute('lang', state.lang);
}

export async function apiFetch(path, options = {}) {
  const res = await fetch(path, {
    credentials: 'same-origin',
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {}),
    },
    ...options,
  });
  let data = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { error: text };
    }
  }
  if (!res.ok) {
    const err = new Error(data?.error || `HTTP ${res.status}`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export async function loadConfig() {
  try {
    const data = await apiFetch('/api/config');
    if (data && typeof data === 'object') {
      state.config = {
        ...DEFAULT_CONFIG,
        ...data,
        features: { ...DEFAULT_CONFIG.features, ...(data.features || {}) },
        contact: { ...DEFAULT_CONFIG.contact, ...(data.contact || {}) },
        plans: Array.isArray(data.plans) ? data.plans : [],
      };
    }
  } catch {
    // Keep honest defaults when API is unreachable
  } finally {
    state.configLoaded = true;
  }
}

export async function loadNews({ force = false } = {}) {
  if (state.newsLoaded && !force) return state.news;
  state.newsError = null;
  try {
    const data = await apiFetch('/api/news');
    state.news = Array.isArray(data?.items) ? data.items : [];
    state.newsLoaded = true;
  } catch (err) {
    state.newsError = err.message || 'error';
  }
  return state.news;
}

export function showToast(message, variant = 'default') {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const el = document.createElement('div');
  el.className = `toast${variant === 'danger' ? ' toast--danger' : ''}`;
  el.setAttribute('role', 'status');
  el.textContent = message;
  root.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(8px)';
    el.style.transition = 'opacity 180ms ease, transform 180ms ease';
    setTimeout(() => el.remove(), 200);
  }, 3200);
}
