require('dotenv').config({ quiet: true });
const pg = require('pg');

/**
 * Pilih connection string PostgreSQL dari variabel environment:
 * - Mendukung `DATABASE_URL` standar maupun `POSTGRES_URL` / `POSTGRES_URL_NON_POOLING`
 *   yang otomatis disuntikkan oleh Integrasi Vercel x Supabase.
 */
function pickRawDatabaseUrl() {
  const candidates = [
    process.env.DATABASE_URL,
    process.env.POSTGRES_URL,
    process.env.POSTGRES_URL_NON_POOLING,
  ];

  for (const candidate of candidates) {
    if (
      typeof candidate === 'string' &&
      candidate.trim() !== '' &&
      !candidate.includes('PROJECT_REF')
    ) {
      return candidate.trim();
    }
  }

  return (
    process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/bimaputra_pws'
  ).trim();
}

/**
 * Hapus query param `sslmode` dari URI bila SSL dikelola lewat `dialectOptions.ssl`,
 * agar `pg-connection-string` tidak menimpa `{ rejectUnauthorized: false }` di Vercel.
 */
function sanitizeDatabaseUrl(rawUrl, enableSsl) {
  if (!enableSsl || !rawUrl) return rawUrl;

  try {
    const parsed = new URL(rawUrl);
    parsed.searchParams.delete('sslmode');
    parsed.searchParams.delete('uselibpqcompat');
    return parsed.toString();
  } catch (_) {
    return rawUrl
      .replace(/([?&])sslmode=[^&]*&?/gi, '$1')
      .replace(/[?&]$/, '');
  }
}

const rawDatabaseUrl = pickRawDatabaseUrl();

const useSsl =
  process.env.DB_SSL === 'true' ||
  process.env.NODE_ENV === 'production' ||
  process.env.VERCEL === '1' ||
  /supabase\.(co|com)/i.test(rawDatabaseUrl) ||
  /[?&]sslmode=(?!disable)/i.test(rawDatabaseUrl);

const databaseUrl = sanitizeDatabaseUrl(rawDatabaseUrl, useSsl);

const sslDialectOptions = {
  ssl: {
    require: true,
    rejectUnauthorized: false,
  },
};

const baseConfig = {
  url: databaseUrl,
  dialect: 'postgres',
  dialectModule: pg,
  logging: false,
  timezone: '+07:00',
  pool: {
    max: 5,
    min: 0,
    acquire: 30000,
    idle: 10000,
  },
  dialectOptions: useSsl ? sslDialectOptions : {},
};

module.exports = {
  development: { ...baseConfig },
  test: { ...baseConfig },
  production: {
    ...baseConfig,
    url: sanitizeDatabaseUrl(rawDatabaseUrl, true),
    dialectOptions: sslDialectOptions,
  },
};
