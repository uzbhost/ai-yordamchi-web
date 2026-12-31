import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {
  ROOT_DIR,
  UPLOADS_DIR,
  initStore,
  getDbStatus,
  getConfig,
  saveConfig,
  getAllNews,
  getPublicNews,
  createNewsArticle,
  updateNewsArticle,
  deleteNewsArticle,
  getInquiries,
  addInquiry,
  getUploadedFile,
} from './store.mjs';
import {
  isAuthConfigured,
  verifyAdminCredentials,
  createSessionToken,
  getSessionFromRequest,
  buildSessionCookie,
  buildClearSessionCookie,
  checkRateLimit,
} from './auth.mjs';

const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const INDEX_HTML_PATH = path.join(PUBLIC_DIR, 'index.html');
const PORT = Number(process.env.PORT || 4173);
const HOST = process.env.HOST || '0.0.0.0';
const SITE_URL = (process.env.SITE_URL || `http://localhost:${PORT}`).replace(/\/+$/, '');
const TRUST_PROXY = process.env.TRUST_PROXY === 'true';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};

const ROUTE_META = {
  '/': {
    title: 'AI Yordamchi — barcha sun’iy intellekt imkoniyatlari bir joyda!',
    desc: 'Matn, rasm va ovoz bilan ishlash, kundalik vazifalarni bajarish va eslatmalarni boshqarish uchun yagona Telegram AI yordamchisi.',
  },
  '/features': {
    title: 'Imkoniyatlar — AI Yordamchi',
    desc: 'Matn, rasm yaratish va tahlil qilish, ovozdan matnga va matndan ovozga (MP3), video rejasi hamda eslatmalar.',
  },
  '/how-it-works': {
    title: 'Qanday foydalaniladi? — AI Yordamchi',
    desc: 'AI Yordamchi Telegram botidan foydalanish bo‘yicha 6 bosqichli oddiy va tushunarli qo‘llanma.',
  },
  '/pricing': {
    title: 'Tariflar va limitlar — AI Yordamchi',
    desc: 'AI Yordamchi tariflari, amal qilish muddati va matn, rasm, ovoz limitlari haqida rasmiy ma’lumot.',
  },
  '/news': {
    title: 'Yangiliklar — AI Yordamchi',
    desc: 'AI Yordamchi platformasi va Telegram botidagi rasmiy yangiliklar hamda e’lonlar.',
  },
  '/faq': {
    title: 'Ko‘p beriladigan savollar (FAQ) — AI Yordamchi',
    desc: 'Botdan foydalanish, matn, rasm, ovoz, eslatmalar, tariflar va texnik savollarga batafsil javoblar.',
  },
  '/privacy': {
    title: 'Maxfiylik siyosati — AI Yordamchi',
    desc: 'AI Yordamchi platformasida ma’lumotlarni yig‘ish, qayta ishlash, saqlash va o‘chirish qoidalari.',
  },
  '/security': {
    title: 'Xavfsizlik — AI Yordamchi',
    desc: 'AI Yordamchi xavfsizlik amaliyotlari, webhook tekshiruvi, kalitlarni himoyalash va muammolar haqida xabar berish.',
  },
  '/terms': {
    title: 'Foydalanish shartlari — AI Yordamchi',
    desc: 'AI Yordamchi platformasi va @AiYordamci_bot xizmatidan foydalanish qoidalari va javobgarlik.',
  },
  '/contact': {
    title: 'Aloqa va yordam — AI Yordamchi',
    desc: 'Telegram bot, qo‘llab-quvvatlash xizmati, muammolar haqida xabar berish va takliflar yuborish.',
  },
  '/admin': {
    title: 'Admin paneli — AI Yordamchi',
    desc: 'Yangiliklar, tariflar va platforma ma’lumotlarini server orqali boshqarish paneli.',
  },
};

function escapeAttr(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function getClientIp(req) {
  if (TRUST_PROXY) {
    const fwd = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
    if (fwd) return fwd;
  }
  return req.socket?.remoteAddress || 'unknown';
}

function setSecurityHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https:; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'"
  );
}

function sendJson(res, status, data, extraHeaders = {}) {
  setSecurityHeaders(res);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(JSON.stringify(data));
}

function readJsonBody(req, maxBytes = 4 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        req.destroy();
        reject(new Error('Payload too large'));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

function requireAdmin(req, res) {
  if (!isAuthConfigured()) {
    sendJson(res, 503, { error: 'Admin authentication is not configured on this server.' });
    return null;
  }
  const session = getSessionFromRequest(req);
  if (!session) {
    sendJson(res, 401, { error: 'Authentication required.' });
    return null;
  }
  return session;
}

async function serveHtmlRoute(res, pathname) {
  const clean = pathname.replace(/\/+$/, '') || '/';
  let status = 200;
  let meta = ROUTE_META[clean];

  if (!meta && clean.startsWith('/news/')) {
    const slug = decodeURIComponent(clean.slice('/news/'.length));
    const found = (await getPublicNews()).find((item) => item.slug === slug);
    if (found) {
      meta = {
        title: `${found.title?.uz || found.title?.en || found.title?.ru || 'Yangilik'} — AI Yordamchi`,
        desc: found.excerpt?.uz || found.excerpt?.en || found.excerpt?.ru || ROUTE_META['/news'].desc,
      };
    } else {
      status = 404;
      meta = { title: 'Yangilik topilmadi (404) — AI Yordamchi', desc: 'Ushbu yangilik mavjud emas.' };
    }
  } else if (!meta) {
    status = 404;
    meta = { title: 'Sahifa topilmadi (404) — AI Yordamchi', desc: 'Siz izlayotgan sahifa mavjud emas.' };
  }

  let html = fs.readFileSync(INDEX_HTML_PATH, 'utf8');
  html = html
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeAttr(meta.title)}</title>`)
    .replace(/(<meta\s+name="description"\s+content=")[^"]*(")/, `$1${escapeAttr(meta.desc)}$2`)
    .replace(/(<meta\s+property="og:title"\s+content=")[^"]*(")/, `$1${escapeAttr(meta.title)}$2`)
    .replace(/(<meta\s+property="og:description"\s+content=")[^"]*(")/, `$1${escapeAttr(meta.desc)}$2`);

  setSecurityHeaders(res);
  res.writeHead(status, {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-cache',
  });
  res.end(html);
}

function serveStaticFile(res, baseDir, relPath) {
  const safeName = path.normalize(relPath).replace(/^(\.\.[/\\])+/, '');
  const fullPath = path.join(baseDir, safeName);
  if (!fullPath.startsWith(baseDir + path.sep)) return false;
  if (!fs.existsSync(fullPath) || !fs.statSync(fullPath).isFile()) return false;
  const ext = path.extname(fullPath).toLowerCase();
  const mime = MIME_TYPES[ext] || 'application/octet-stream';
  setSecurityHeaders(res);
  res.writeHead(200, {
    'Content-Type': mime,
    'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=86400',
  });
  fs.createReadStream(fullPath).pipe(res);
  return true;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;
  const method = req.method || 'GET';

  try {
    // Health endpoint
    if (pathname === '/api/health' && method === 'GET') {
      return sendJson(res, 200, { ok: true, authConfigured: isAuthConfigured(), storage: getDbStatus() });
    }

    // Dynamic robots.txt
    if (pathname === '/robots.txt' && method === 'GET') {
      setSecurityHeaders(res);
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nSitemap: ${SITE_URL}/sitemap.xml\n`);
    }

    // Dynamic sitemap.xml
    if (pathname === '/sitemap.xml' && method === 'GET') {
      const staticPaths = ['/', '/features', '/how-it-works', '/pricing', '/news', '/faq', '/privacy', '/security', '/terms', '/contact'];
      const newsUrls = (await getPublicNews()).map((item) => ({
        loc: `${SITE_URL}/news/${encodeURIComponent(item.slug)}`,
        lastmod: (item.updatedAt || item.publishAt || '').slice(0, 10),
      }));
      const xmlItems = [
        ...staticPaths.map((p) => `<url><loc>${escapeAttr(SITE_URL + p)}</loc></url>`),
        ...newsUrls.map((u) => `<url><loc>${escapeAttr(u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}</url>`),
      ].join('');
      setSecurityHeaders(res);
      res.writeHead(200, { 'Content-Type': 'application/xml; charset=utf-8' });
      return res.end(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${xmlItems}</urlset>`);
    }

    // Uploaded images (PostgreSQL first, then local disk fallback)
    if (pathname.startsWith('/uploads/') && method === 'GET') {
      const file = path.basename(pathname);
      const dbFile = await getUploadedFile(file);
      if (dbFile) {
        setSecurityHeaders(res);
        res.writeHead(200, {
          'Content-Type': dbFile.mime,
          'Cache-Control': 'public, max-age=86400',
        });
        return res.end(dbFile.data);
      }
      if (serveStaticFile(res, UPLOADS_DIR, file)) return;
      return sendJson(res, 404, { error: 'Not found' });
    }

    // Public API: Config
    if (pathname === '/api/config' && method === 'GET') {
      return sendJson(res, 200, await getConfig());
    }

    // Public API: News list
    if (pathname === '/api/news' && method === 'GET') {
      const category = (url.searchParams.get('category') || '').trim();
      const q = (url.searchParams.get('q') || '').trim().toLowerCase();
      let items = await getPublicNews();
      if (category && category !== 'all') items = items.filter((x) => x.category === category);
      if (q) {
        items = items.filter((x) => {
          const hay = JSON.stringify([x.title, x.excerpt, x.body]).toLowerCase();
          return hay.includes(q);
        });
      }
      return sendJson(res, 200, { items });
    }

    // Public API: Single News article
    if (pathname.startsWith('/api/news/') && method === 'GET') {
      const slug = decodeURIComponent(pathname.slice('/api/news/'.length));
      const all = await getPublicNews();
      const idx = all.findIndex((x) => x.slug === slug);
      if (idx === -1) return sendJson(res, 404, { error: 'Article not found' });
      return sendJson(res, 200, {
        item: all[idx],
        prevSlug: all[idx + 1]?.slug || null,
        nextSlug: all[idx - 1]?.slug || null,
      });
    }

    // Public API: Contact inquiry submission (validated + rate-limited)
    if (pathname === '/api/contact' && method === 'POST') {
      const ip = getClientIp(req);
      if (!checkRateLimit(`contact:${ip}`, 8, 10 * 60 * 1000)) {
        return sendJson(res, 429, { error: 'Too many requests. Please try again later.' });
      }
      const body = await readJsonBody(req, 64 * 1024);
      if (body.website) {
        // Honeypot tripped — accept quietly without saving
        return sendJson(res, 201, { ok: true });
      }
      const name = String(body.name || '').trim();
      const contact = String(body.contact || '').trim();
      const message = String(body.message || '').trim();
      if (name.length < 2) return sendJson(res, 400, { error: 'Name is required.' });
      if (contact.length < 3) return sendJson(res, 400, { error: 'Contact is required.' });
      if (message.length < 10) return sendJson(res, 400, { error: 'Message must be at least 10 characters.' });
      const saved = await addInquiry({ name, contact, type: body.type, message });
      return sendJson(res, 201, { ok: true, id: saved.id });
    }

    // Auth API
    if (pathname === '/api/auth/me' && method === 'GET') {
      const configured = isAuthConfigured();
      const session = configured ? getSessionFromRequest(req) : null;
      return sendJson(res, 200, {
        configured,
        authenticated: Boolean(session),
        username: session?.username || null,
      });
    }

    if (pathname === '/api/auth/login' && method === 'POST') {
      if (!isAuthConfigured()) {
        return sendJson(res, 503, { error: 'Admin authentication is not configured.' });
      }
      const ip = getClientIp(req);
      if (!checkRateLimit(`login:${ip}`, 10, 15 * 60 * 1000)) {
        return sendJson(res, 429, { error: 'Too many login attempts. Try again later.' });
      }
      const body = await readJsonBody(req, 16 * 1024);
      const username = String(body.username || '').trim();
      const password = String(body.password || '');
      if (!verifyAdminCredentials(username, password)) {
        return sendJson(res, 401, { error: 'Invalid credentials.' });
      }
      const token = createSessionToken(username);
      return sendJson(res, 200, { ok: true, username }, { 'Set-Cookie': buildSessionCookie(token) });
    }

    if (pathname === '/api/auth/logout' && method === 'POST') {
      return sendJson(res, 200, { ok: true }, { 'Set-Cookie': buildClearSessionCookie() });
    }

    // Protected Admin API
    if (pathname === '/api/admin/news' && method === 'GET') {
      if (!requireAdmin(req, res)) return;
      return sendJson(res, 200, { items: await getAllNews() });
    }

    if (pathname === '/api/admin/news' && method === 'POST') {
      if (!requireAdmin(req, res)) return;
      const body = await readJsonBody(req, 4 * 1024 * 1024);
      const created = await createNewsArticle(body);
      return sendJson(res, 201, { item: created });
    }

    if (pathname.startsWith('/api/admin/news/') && method === 'PUT') {
      if (!requireAdmin(req, res)) return;
      const id = decodeURIComponent(pathname.slice('/api/admin/news/'.length));
      const body = await readJsonBody(req, 4 * 1024 * 1024);
      const updated = await updateNewsArticle(id, body);
      if (!updated) return sendJson(res, 404, { error: 'Article not found' });
      return sendJson(res, 200, { item: updated });
    }

    if (pathname.startsWith('/api/admin/news/') && method === 'DELETE') {
      if (!requireAdmin(req, res)) return;
      const id = decodeURIComponent(pathname.slice('/api/admin/news/'.length));
      const ok = await deleteNewsArticle(id);
      if (!ok) return sendJson(res, 404, { error: 'Article not found' });
      return sendJson(res, 200, { ok: true });
    }

    if (pathname === '/api/admin/config' && method === 'PUT') {
      if (!requireAdmin(req, res)) return;
      const body = await readJsonBody(req, 128 * 1024);
      return sendJson(res, 200, await saveConfig(body));
    }

    if (pathname === '/api/admin/inquiries' && method === 'GET') {
      if (!requireAdmin(req, res)) return;
      return sendJson(res, 200, { items: await getInquiries() });
    }

    // Unknown API route
    if (pathname.startsWith('/api/')) {
      return sendJson(res, 404, { error: 'API endpoint not found' });
    }

    // Static assets in /public
    if (pathname !== '/' && path.extname(pathname)) {
      if (serveStaticFile(res, PUBLIC_DIR, pathname.slice(1))) return;
      return sendJson(res, 404, { error: 'File not found' });
    }

    // SPA HTML routes with dynamic SEO meta tags
    return await serveHtmlRoute(res, pathname);
  } catch (err) {
    console.error('[server error]', err);
    return sendJson(res, 400, { error: 'Request could not be processed.' });
  }
});

initStore()
  .catch((err) => console.error('[startup] store init warning:', err.message))
  .finally(() => {
    server.listen(PORT, HOST, () => {
      console.log(`AI Yordamchi server running at http://${HOST}:${PORT}`);
      console.log(`Storage mode: ${getDbStatus().mode}`);
      if (!isAuthConfigured()) {
        console.log('Notice: Admin auth is disabled until ADMIN_USERNAME, ADMIN_PASSWORD_HASH, and SESSION_SECRET are set.');
      }
    });
  });
