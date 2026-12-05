// Database adapter, same as Bianco: Neon Postgres when DATABASE_URL is set, PGlite (in-process Postgres) for local dev.
// Two databases from day 1: Vercel Production gets the live Neon branch, Preview and Development get the "test" branch
// (each environment has its own DATABASE_URL), so a preview booking never lands in the live list.
let _q = null;
let _ready = null;

async function connect() {
  if (process.env.DATABASE_URL) {
    const { neon } = await import('@neondatabase/serverless');
    const sql = neon(process.env.DATABASE_URL);
    return async (text, params = []) => await sql.query(text, params);
  }
  const { PGlite } = await import('@electric-sql/pglite');
  const db = new PGlite(process.env.PGLITE_DIR || new URL('../../.pglite', import.meta.url).pathname);
  return async (text, params = []) => (await db.query(text, params)).rows;
}

// Add to the end only. Bump SCHEMA_V when this list changes, so warm databases run it once.
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT)`,
  `CREATE SEQUENCE IF NOT EXISTS booking_code_seq START 1001`,
  `CREATE TABLE IF NOT EXISTS bookings (
     id SERIAL PRIMARY KEY, code TEXT UNIQUE NOT NULL,
     name TEXT NOT NULL, phone TEXT NOT NULL, unit_number TEXT, unit_known BOOLEAN DEFAULT false,
     service TEXT NOT NULL, preferred_day DATE, photo_url TEXT, lang TEXT DEFAULT 'en',
     status TEXT DEFAULT 'new', staff_note TEXT, ip_hash TEXT,
     created_at TIMESTAMPTZ DEFAULT now(), updated_at TIMESTAMPTZ DEFAULT now())`,
  `CREATE INDEX IF NOT EXISTS bookings_created ON bookings(created_at DESC)`,
  `CREATE TABLE IF NOT EXISTS gallery (
     id SERIAL PRIMARY KEY, service TEXT, caption_en TEXT, caption_ar TEXT,
     before_url TEXT NOT NULL, after_url TEXT NOT NULL, sort INT DEFAULT 0, visible BOOLEAN DEFAULT true,
     created_at TIMESTAMPTZ DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS events (
     id SERIAL PRIMARY KEY, booking_id INT, kind TEXT, value TEXT, by_role TEXT, at TIMESTAMPTZ DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS login_attempts (ip TEXT PRIMARY KEY, fails INT DEFAULT 0, last TIMESTAMPTZ, locked_until TIMESTAMPTZ)`,
];
const SCHEMA_V = '1';

async function ready(q) {
  let same = false;
  try { const [r] = await q(`SELECT value FROM settings WHERE key='schema_v'`); same = !!r && r.value === SCHEMA_V; } catch { /* a new database: no settings yet */ }
  if (same) return;
  for (const s of SCHEMA) await q(s);
  await q(`INSERT INTO settings(key,value) VALUES('schema_v',$1) ON CONFLICT (key) DO UPDATE SET value=$1`, [SCHEMA_V]);
}

export async function db() {
  if (!_q) _q = await connect();
  if (!_ready) _ready = ready(_q).catch((e) => { _ready = null; throw e; });
  await _ready;
  return _q;
}

// Dates as YYYY-MM-DD in Cairo time.
export const isoDay = (v) => {
  if (!v) return null;
  if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v)) return v.slice(0, 10);
  const d = v instanceof Date ? v : new Date(v);
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
};
