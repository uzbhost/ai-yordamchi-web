import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = path.resolve(__dirname, '..');
export const DATA_DIR = path.join(ROOT_DIR, 'data');
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');

const CONFIG_FILE = path.join(DATA_DIR, 'config.json');
const NEWS_FILE = path.join(DATA_DIR, 'news.json');
const INQUIRIES_FILE = path.join(DATA_DIR, 'inquiries.json');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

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

function readJsonSafe(filePath, fallback) {
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw);
  } catch {
    return structuredClone(fallback);
  }
}

function writeJsonAtomic(filePath, data) {
  const tmp = `${filePath}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, filePath);
}

export function getConfig() {
  const loaded = readJsonSafe(CONFIG_FILE, DEFAULT_CONFIG);
  return {
    ...DEFAULT_CONFIG,
    ...loaded,
    features: { ...DEFAULT_CONFIG.features, ...(loaded.features || {}) },
    contact: { ...DEFAULT_CONFIG.contact, ...(loaded.contact || {}) },
    plans: Array.isArray(loaded.plans) ? loaded.plans : [],
  };
}

export function saveConfig(patch) {
  const current = getConfig();
  const next = {
    ...current,
    features: {
      videoGenerationAvailable: Boolean(patch?.features?.videoGenerationAvailable),
    },
    contact: {
      supportTelegram: sanitizeExternalUrl(patch?.contact?.supportTelegram),
      supportEmail: sanitizeEmail(patch?.contact?.supportEmail),
      supportHours: sanitizeLocalized(patch?.contact?.supportHours, 120),
    },
    plans: Array.isArray(patch?.plans) ? patch.plans.slice(0, 6).map(sanitizePlan) : current.plans,
    pricingUpdatedAt: new Date().toISOString(),
  };
  writeJsonAtomic(CONFIG_FILE, next);
  return next;
}

function sanitizeExternalUrl(raw) {
  const val = String(raw || '').trim();
  if (!val) return '';
  try {
    const parsed = new URL(val);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return parsed.href;
  } catch {}
  return '';
}

function sanitizeEmail(raw) {
  const val = String(raw || '').trim().slice(0, 160);
  if (!val) return '';
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val) ? val : '';
}

function sanitizeLocalized(obj, maxLen = 500) {
  const clean = (s) => String(s || '').trim().slice(0, maxLen);
  if (typeof obj === 'string') {
    const v = clean(obj);
    return { uz: v, ru: v, en: v };
  }
  return {
    uz: clean(obj?.uz),
    ru: clean(obj?.ru),
    en: clean(obj?.en),
  };
}

function sanitizeOptionalLocalized(obj, maxLen = 120) {
  if (!obj) return null;
  const loc = sanitizeLocalized(obj, maxLen);
  if (!loc.uz && !loc.ru && !loc.en) return null;
  return loc;
}

function sanitizePlan(p, idx) {
  return {
    id: String(p?.id || `plan-${idx + 1}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) || `plan-${idx + 1}`,
    highlighted: Boolean(p?.highlighted),
    name: sanitizeLocalized(p?.name, 80),
    summary: sanitizeOptionalLocalized(p?.summary, 280),
    price: sanitizeOptionalLocalized(p?.price, 80),
    duration: sanitizeOptionalLocalized(p?.duration, 80),
    limits: {
      text: sanitizeOptionalLocalized(p?.limits?.text, 80),
      image: sanitizeOptionalLocalized(p?.limits?.image, 80),
      stt: sanitizeOptionalLocalized(p?.limits?.stt, 80),
      tts: sanitizeOptionalLocalized(p?.limits?.tts, 80),
    },
    extras: Array.isArray(p?.extras)
      ? p.extras.slice(0, 8).map((ex) => (typeof ex === 'object' ? sanitizeLocalized(ex, 160) : String(ex || '').trim().slice(0, 160))).filter(Boolean)
      : [],
  };
}

export function getAllNews() {
  const items = readJsonSafe(NEWS_FILE, []);
  return Array.isArray(items)
    ? items.sort((a, b) => new Date(b.publishAt || 0) - new Date(a.publishAt || 0))
    : [];
}

export function getPublicNews() {
  const now = Date.now();
  return getAllNews().filter((item) => {
    if (item.status === 'published') return true;
    if (item.status === 'scheduled') {
      const ts = new Date(item.publishAt || 0).getTime();
      return Number.isFinite(ts) && ts <= now;
    }
    return false;
  });
}

export function slugify(text) {
  const base = String(text || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 64);
  return base || `article-${crypto.randomBytes(3).toString('hex')}`;
}

const VALID_CATEGORIES = new Set(['updates', 'features', 'announcements', 'guides', 'maintenance']);
const VALID_STATUSES = new Set(['draft', 'published', 'scheduled']);

export function saveUploadedCover(dataUrl) {
  if (dataUrl === '') return '';
  if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
    throw new Error('Invalid image format');
  }
  const match = dataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    throw new Error('Only JPG, PNG, and WebP images are allowed');
  }
  const mime = match[1];
  const buf = Buffer.from(match[2], 'base64');
  if (buf.length === 0 || buf.length > 2 * 1024 * 1024) {
    throw new Error('Image size must be under 2 MB');
  }
  // Magic byte verification
  const isJpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  const isPng = buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  const isWebp = buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP';
  if ((mime === 'image/jpeg' && !isJpeg) || (mime === 'image/png' && !isPng) || (mime === 'image/webp' && !isWebp)) {
    throw new Error('Image bytes do not match declared format');
  }
  const ext = mime === 'image/jpeg' ? 'jpg' : (mime === 'image/png' ? 'png' : 'webp');
  const filename = `${crypto.randomUUID()}.${ext}`;
  fs.writeFileSync(path.join(UPLOADS_DIR, filename), buf);
  return `/uploads/${filename}`;
}

export function createNewsArticle(input) {
  const list = getAllNews();
  const title = sanitizeLocalized(input.title, 200);
  if (!title.uz && !title.ru && !title.en) {
    throw new Error('At least one language title is required');
  }
  const id = crypto.randomUUID();
  let slug = slugify(title.en || title.uz || title.ru);
  if (list.some((x) => x.slug === slug)) {
    slug = `${slug}-${id.slice(0, 6)}`;
  }
  const coverImage = input.coverImageData !== undefined ? saveUploadedCover(input.coverImageData) : '';
  const article = {
    id,
    slug,
    category: VALID_CATEGORIES.has(input.category) ? input.category : 'updates',
    status: VALID_STATUSES.has(input.status) ? input.status : 'draft',
    featured: Boolean(input.featured),
    publishAt: input.publishAt && !Number.isNaN(new Date(input.publishAt).getTime())
      ? new Date(input.publishAt).toISOString()
      : new Date().toISOString(),
    coverImage,
    title,
    excerpt: sanitizeLocalized(input.excerpt, 500),
    body: sanitizeLocalized(input.body, 20000),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  list.unshift(article);
  writeJsonAtomic(NEWS_FILE, list);
  return article;
}

export function updateNewsArticle(id, input) {
  const list = getAllNews();
  const idx = list.findIndex((x) => x.id === id);
  if (idx === -1) return null;
  const existing = list[idx];
  const title = input.title ? sanitizeLocalized(input.title, 200) : existing.title;
  const coverImage = input.coverImageData !== undefined ? saveUploadedCover(input.coverImageData) : existing.coverImage;
  const updated = {
    ...existing,
    category: VALID_CATEGORIES.has(input.category) ? input.category : existing.category,
    status: VALID_STATUSES.has(input.status) ? input.status : existing.status,
    featured: input.featured !== undefined ? Boolean(input.featured) : existing.featured,
    publishAt: input.publishAt && !Number.isNaN(new Date(input.publishAt).getTime())
      ? new Date(input.publishAt).toISOString()
      : existing.publishAt,
    coverImage,
    title,
    excerpt: input.excerpt ? sanitizeLocalized(input.excerpt, 500) : existing.excerpt,
    body: input.body ? sanitizeLocalized(input.body, 20000) : existing.body,
    updatedAt: new Date().toISOString(),
  };
  list[idx] = updated;
  writeJsonAtomic(NEWS_FILE, list);
  return updated;
}

export function deleteNewsArticle(id) {
  const list = getAllNews();
  const idx = list.findIndex((x) => x.id === id);
  if (idx === -1) return false;
  list.splice(idx, 1);
  writeJsonAtomic(NEWS_FILE, list);
  return true;
}

export function getInquiries() {
  const items = readJsonSafe(INQUIRIES_FILE, []);
  return Array.isArray(items) ? items : [];
}

const VALID_INQUIRY_TYPES = new Set(['support', 'bug', 'suggestion', 'security']);

export function addInquiry(input) {
  const list = getInquiries();
  const record = {
    id: crypto.randomUUID(),
    name: String(input.name || '').trim().slice(0, 120),
    contact: String(input.contact || '').trim().slice(0, 160),
    type: VALID_INQUIRY_TYPES.has(input.type) ? input.type : 'support',
    message: String(input.message || '').trim().slice(0, 3000),
    createdAt: new Date().toISOString(),
  };
  list.unshift(record);
  writeJsonAtomic(INQUIRIES_FILE, list.slice(0, 500));
  return record;
}
