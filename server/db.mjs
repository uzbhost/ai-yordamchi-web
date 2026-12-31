import pg from 'pg';

const { Pool } = pg;

let pool = null;
let dbReady = false;
let lastError = null;

export function isDbConfigured() {
  return Boolean((process.env.DATABASE_URL || '').trim());
}

export function getDbStatus() {
  return {
    configured: isDbConfigured(),
    connected: dbReady,
    mode: dbReady ? 'postgres' : 'file',
    error: lastError ? 'database_unavailable' : null,
  };
}

export function getPool() {
  return pool;
}

function buildSslConfig(connectionString) {
  if (process.env.DATABASE_SSL === 'false') return false;
  if (process.env.DATABASE_SSL === 'true') return { rejectUnauthorized: false };
  try {
    const u = new URL(connectionString);
    const host = (u.hostname || '').toLowerCase();
    if (host === 'localhost' || host === '127.0.0.1' || host === '::1') {
      return false;
    }
    return { rejectUnauthorized: false };
  } catch {
    return false;
  }
}

export async function initDb() {
  const connectionString = (process.env.DATABASE_URL || '').trim();
  if (!connectionString) {
    dbReady = false;
    lastError = null;
    return false;
  }

  try {
    pool = new Pool({
      connectionString,
      ssl: buildSslConfig(connectionString),
      max: Number(process.env.DATABASE_POOL_MAX || 10),
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
    });

    pool.on('error', (err) => {
      console.error('[db] unexpected idle client error:', err.message);
      lastError = err.message;
    });

    await pool.query('SELECT 1');

    // Create persistent schema idempotently
    await pool.query(`
      CREATE TABLE IF NOT EXISTS app_config (
        key TEXT PRIMARY KEY,
        value JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS news_articles (
        id UUID PRIMARY KEY,
        slug TEXT UNIQUE NOT NULL,
        category TEXT NOT NULL DEFAULT 'updates',
        status TEXT NOT NULL DEFAULT 'draft',
        featured BOOLEAN NOT NULL DEFAULT FALSE,
        publish_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        cover_image TEXT NOT NULL DEFAULT '',
        title JSONB NOT NULL DEFAULT '{}'::jsonb,
        excerpt JSONB NOT NULL DEFAULT '{}'::jsonb,
        body JSONB NOT NULL DEFAULT '{}'::jsonb,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_news_status_publish
      ON news_articles (status, publish_at DESC);
    `);

    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_news_category
      ON news_articles (category);
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS inquiries (
        id UUID PRIMARY KEY,
        name TEXT NOT NULL,
        contact TEXT NOT NULL,
        type TEXT NOT NULL DEFAULT 'support',
        message TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_inquiries_created
      ON inquiries (created_at DESC);
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS uploads (
        filename TEXT PRIMARY KEY,
        mime_type TEXT NOT NULL,
        data BYTEA NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    dbReady = true;
    lastError = null;
    console.log('[db] PostgreSQL connected and schema verified.');
    return true;
  } catch (err) {
    dbReady = false;
    lastError = err.message;
    console.error('[db] PostgreSQL connection failed; falling back to local file store:', err.message);
    return false;
  }
}

export function isDbReady() {
  return Boolean(dbReady && pool);
}
