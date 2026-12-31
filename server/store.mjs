import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { initDb, isDbReady, getPool, getDbStatus } from './db.mjs';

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

export { getDbStatus };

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

function normalizeConfig(loaded) {
  const src = loaded && typeof loaded === 'object' ? loaded : {};
  return {
    ...DEFAULT_CONFIG,
    ...src,
    features: { ...DEFAULT_CONFIG.features, ...(src.features || {}) },
    contact: { ...DEFAULT_CONFIG.contact, ...(src.contact || {}) },
    plans: Array.isArray(src.plans) ? src.plans : [],
  };
}

function rowToNews(row) {
  return {
    id: row.id,
    slug: row.slug,
    category: row.category,
    status: row.status,
    featured: Boolean(row.featured),
    publishAt: row.publish_at ? new Date(row.publish_at).toISOString() : new Date().toISOString(),
    coverImage: row.cover_image || '',
    title: row.title || { uz: '', ru: '', en: '' },
    excerpt: row.excerpt || { uz: '', ru: '', en: '' },
    body: row.body || { uz: '', ru: '', en: '' },
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString(),
  };
}

function rowToInquiry(row) {
  return {
    id: row.id,
    name: row.name,
    contact: row.contact,
    type: row.type,
    message: row.message,
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
  };
}

/**
 * Initialize storage and run idempotent migration from local JSON files to PostgreSQL.
 */
export async function initStore() {
  const connected = await initDb();
  if (!connected) return;

  const pool = getPool();
  try {
    // 1. Migrate config if absent
    const cfgRes = await pool.query('SELECT key FROM app_config WHERE key = $1', ['main']);
    if (cfgRes.rowCount === 0) {
      const fileCfg = normalizeConfig(readJsonSafe(CONFIG_FILE, DEFAULT_CONFIG));
      await pool.query(
        'INSERT INTO app_config (key, value, updated_at) VALUES ($1, $2::jsonb, NOW()) ON CONFLICT (key) DO NOTHING',
        ['main', JSON.stringify(fileCfg)]
      );
      console.log('[migrate] Seeded app_config from data/config.json');
    }

    // 2. Migrate news articles if table is empty
    const newsCount = await pool.query('SELECT COUNT(*)::int AS cnt FROM news_articles');
    if ((newsCount.rows[0]?.cnt || 0) === 0) {
      const fileNews = readJsonSafe(NEWS_FILE, []);
      if (Array.isArray(fileNews) && fileNews.length > 0) {
        let migrated = 0;
        for (const item of fileNews) {
          const id = isUuid(item.id) ? item.id : crypto.randomUUID();
          const slug = String(item.slug || slugify(item.title?.en || item.title?.uz || item.title?.ru || id));
          await pool.query(
            `INSERT INTO news_articles
              (id, slug, category, status, featured, publish_at, cover_image, title, excerpt, body, created_at, updated_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9::jsonb, $10::jsonb, $11, $12)
             ON CONFLICT (slug) DO NOTHING`,
            [
              id,
              slug,
              VALID_CATEGORIES.has(item.category) ? item.category : 'updates',
              VALID_STATUSES.has(item.status) ? item.status : 'draft',
              Boolean(item.featured),
              safeIsoDate(item.publishAt),
              String(item.coverImage || ''),
              JSON.stringify(sanitizeLocalized(item.title, 200)),
              JSON.stringify(sanitizeLocalized(item.excerpt, 500)),
              JSON.stringify(sanitizeLocalized(item.body, 20000)),
              safeIsoDate(item.createdAt),
              safeIsoDate(item.updatedAt),
            ]
          );
          migrated++;
        }
        console.log(`[migrate] Migrated ${migrated} news article(s) from data/news.json`);
      }
    }

    // 3. Migrate inquiries if table is empty
    const inqCount = await pool.query('SELECT COUNT(*)::int AS cnt FROM inquiries');
    if ((inqCount.rows[0]?.cnt || 0) === 0) {
      const fileInq = readJsonSafe(INQUIRIES_FILE, []);
      if (Array.isArray(fileInq) && fileInq.length > 0) {
        let migrated = 0;
        for (const item of fileInq) {
          const id = isUuid(item.id) ? item.id : crypto.randomUUID();
          await pool.query(
            `INSERT INTO inquiries (id, name, contact, type, message, created_at)
             VALUES ($1, $2, $3, $4, $5, $6)
             ON CONFLICT (id) DO NOTHING`,
            [
              id,
              String(item.name || '').slice(0, 120),
              String(item.contact || '').slice(0, 160),
              VALID_INQUIRY_TYPES.has(item.type) ? item.type : 'support',
              String(item.message || '').slice(0, 3000),
              safeIsoDate(item.createdAt),
            ]
          );
          migrated++;
        }
        console.log(`[migrate] Migrated ${migrated} inquiry record(s) from data/inquiries.json`);
      }
    }
  } catch (err) {
    console.error('[migrate] Non-fatal migration error:', err.message);
  }
}

function isUuid(val) {
  return typeof val === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);
}

function safeIsoDate(val) {
  if (!val) return new Date().toISOString();
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

export async function getConfig() {
  if (isDbReady()) {
    try {
      const res = await getPool().query('SELECT value FROM app_config WHERE key = $1', ['main']);
      if (res.rowCount > 0) {
        return normalizeConfig(res.rows[0].value);
      }
    } catch (err) {
      console.error('[store] getConfig db error, using file fallback:', err.message);
    }
  }
  return normalizeConfig(readJsonSafe(CONFIG_FILE, DEFAULT_CONFIG));
}

export async function saveConfig(patch) {
  const current = await getConfig();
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

  if (isDbReady()) {
    await getPool().query(
      `INSERT INTO app_config (key, value, updated_at)
       VALUES ($1, $2::jsonb, NOW())
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
      ['main', JSON.stringify(next)]
    );
    return next;
  }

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

export async function getAllNews() {
  if (isDbReady()) {
    try {
      const res = await getPool().query('SELECT * FROM news_articles ORDER BY publish_at DESC');
      return res.rows.map(rowToNews);
    } catch (err) {
      console.error('[store] getAllNews db error, using file fallback:', err.message);
    }
  }
  const items = readJsonSafe(NEWS_FILE, []);
  return Array.isArray(items)
    ? items.sort((a, b) => new Date(b.publishAt || 0) - new Date(a.publishAt || 0))
    : [];
}

export async function getPublicNews() {
  const now = Date.now();
  const all = await getAllNews();
  return all.filter((item) => {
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

export async function saveUploadedCover(dataUrl) {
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

  if (isDbReady()) {
    await getPool().query(
      'INSERT INTO uploads (filename, mime_type, data) VALUES ($1, $2, $3)',
      [filename, mime, buf]
    );
  }
  try {
    fs.writeFileSync(path.join(UPLOADS_DIR, filename), buf);
  } catch {}
  return `/uploads/${filename}`;
}

export async function getUploadedFile(filename) {
  const safe = path.basename(String(filename || ''));
  if (!safe || !/^[a-zA-Z0-9._-]+$/.test(safe)) return null;

  if (isDbReady()) {
    try {
      const res = await getPool().query(
        'SELECT mime_type, data FROM uploads WHERE filename = $1',
        [safe]
      );
      if (res.rowCount > 0) {
        return { mime: res.rows[0].mime_type, data: res.rows[0].data };
      }
    } catch (err) {
      console.error('[store] getUploadedFile db error:', err.message);
    }
  }
  return null;
}

export async function createNewsArticle(input) {
  const list = await getAllNews();
  const title = sanitizeLocalized(input.title, 200);
  if (!title.uz && !title.ru && !title.en) {
    throw new Error('At least one language title is required');
  }
  const id = crypto.randomUUID();
  let slug = slugify(title.en || title.uz || title.ru);
  if (list.some((x) => x.slug === slug)) {
    slug = `${slug}-${id.slice(0, 6)}`;
  }
  const coverImage = input.coverImageData !== undefined ? await saveUploadedCover(input.coverImageData) : '';
  const now = new Date().toISOString();
  const article = {
    id,
    slug,
    category: VALID_CATEGORIES.has(input.category) ? input.category : 'updates',
    status: VALID_STATUSES.has(input.status) ? input.status : 'draft',
    featured: Boolean(input.featured),
    publishAt: safeIsoDate(input.publishAt),
    coverImage,
    title,
    excerpt: sanitizeLocalized(input.excerpt, 500),
    body: sanitizeLocalized(input.body, 20000),
    createdAt: now,
    updatedAt: now,
  };

  if (isDbReady()) {
    const res = await getPool().query(
      `INSERT INTO news_articles
        (id, slug, category, status, featured, publish_at, cover_image, title, excerpt, body, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9::jsonb, $10::jsonb, $11, $12)
       RETURNING *`,
      [
        article.id,
        article.slug,
        article.category,
        article.status,
        article.featured,
        article.publishAt,
        article.coverImage,
        JSON.stringify(article.title),
        JSON.stringify(article.excerpt),
        JSON.stringify(article.body),
        article.createdAt,
        article.updatedAt,
      ]
    );
    return rowToNews(res.rows[0]);
  }

  list.unshift(article);
  writeJsonAtomic(NEWS_FILE, list);
  return article;
}

export async function updateNewsArticle(id, input) {
  const list = await getAllNews();
  const existing = list.find((x) => x.id === id);
  if (!existing) return null;

  const title = input.title ? sanitizeLocalized(input.title, 200) : existing.title;
  const coverImage = input.coverImageData !== undefined ? await saveUploadedCover(input.coverImageData) : existing.coverImage;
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

  if (isDbReady()) {
    const res = await getPool().query(
      `UPDATE news_articles
       SET category = $2, status = $3, featured = $4, publish_at = $5,
           cover_image = $6, title = $7::jsonb, excerpt = $8::jsonb, body = $9::jsonb, updated_at = $10
       WHERE id = $1
       RETURNING *`,
      [
        id,
        updated.category,
        updated.status,
        updated.featured,
        updated.publishAt,
        updated.coverImage,
        JSON.stringify(updated.title),
        JSON.stringify(updated.excerpt),
        JSON.stringify(updated.body),
        updated.updatedAt,
      ]
    );
    return res.rowCount > 0 ? rowToNews(res.rows[0]) : null;
  }

  const idx = list.findIndex((x) => x.id === id);
  list[idx] = updated;
  writeJsonAtomic(NEWS_FILE, list);
  return updated;
}

export async function deleteNewsArticle(id) {
  if (isDbReady()) {
    const res = await getPool().query('DELETE FROM news_articles WHERE id = $1', [id]);
    return res.rowCount > 0;
  }
  const list = await getAllNews();
  const idx = list.findIndex((x) => x.id === id);
  if (idx === -1) return false;
  list.splice(idx, 1);
  writeJsonAtomic(NEWS_FILE, list);
  return true;
}

export async function getInquiries() {
  if (isDbReady()) {
    try {
      const res = await getPool().query('SELECT * FROM inquiries ORDER BY created_at DESC LIMIT 500');
      return res.rows.map(rowToInquiry);
    } catch (err) {
      console.error('[store] getInquiries db error, using file fallback:', err.message);
    }
  }
  const items = readJsonSafe(INQUIRIES_FILE, []);
  return Array.isArray(items) ? items : [];
}

const VALID_INQUIRY_TYPES = new Set(['support', 'bug', 'suggestion', 'security']);

export async function addInquiry(input) {
  const record = {
    id: crypto.randomUUID(),
    name: String(input.name || '').trim().slice(0, 120),
    contact: String(input.contact || '').trim().slice(0, 160),
    type: VALID_INQUIRY_TYPES.has(input.type) ? input.type : 'support',
    message: String(input.message || '').trim().slice(0, 3000),
    createdAt: new Date().toISOString(),
  };

  if (isDbReady()) {
    const res = await getPool().query(
      `INSERT INTO inquiries (id, name, contact, type, message, created_at)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [record.id, record.name, record.contact, record.type, record.message, record.createdAt]
    );
    return rowToInquiry(res.rows[0]);
  }

  const list = await getInquiries();
  list.unshift(record);
  writeJsonAtomic(INQUIRIES_FILE, list.slice(0, 500));
  return record;
}
