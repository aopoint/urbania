// Urbania API: one Vercel function, every route in `routes` (same shape as Bianco's api/main.js).
// No environment variables to enter: DATABASE_URL and BLOB_READ_WRITE_TOKEN come from the Neon and Blob integrations;
// the signing secret, the staff PIN and the WhatsApp number live in the settings table.
import crypto from 'node:crypto';
import { db, isoDay } from './_lib/db.js';
import { stdUnit } from './_lib/units.js';

const ENV = () => process.env.VERCEL_ENV || (process.env.DATABASE_URL ? 'unknown' : 'local'); // production | preview | development | local

class HttpError extends Error { constructor(code, msg) { super(msg); this.code = code; } }
const bad = (m) => { throw new HttpError(400, m); };

// ---------- settings ----------
async function settings(q) {
  const rows = await q('SELECT key, value FROM settings');
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}
const setSetting = (q, key, value) => q(`INSERT INTO settings(key,value) VALUES($1,$2) ON CONFLICT (key) DO UPDATE SET value=$2`, [key, value ?? '']);
// The signing secret is made once per database and kept there (live and test each have their own).
let _secret = null;
async function appSecret(q) {
  if (_secret) return _secret;
  await q(`INSERT INTO settings(key,value) VALUES('app_secret',$1) ON CONFLICT (key) DO NOTHING`, [crypto.randomBytes(32).toString('hex')]);
  const [r] = await q(`SELECT value FROM settings WHERE key='app_secret'`);
  return (_secret = r.value);
}

// ---------- sign-in (Bianco's token: role.exp.mac, 30 days) ----------
function sign(secret, role = 'admin') {
  const exp = Date.now() + 1000 * 60 * 60 * 24 * 30;
  return `${role}.${exp}.${crypto.createHmac('sha256', secret).update(`${role}.${exp}`).digest('base64url')}`;
}
function verify(secret, token) {
  const [role, exp, mac] = String(token || '').split('.');
  if (!role || !exp || !mac) return null;
  const good = crypto.createHmac('sha256', secret).update(`${role}.${exp}`).digest('base64url');
  if (mac.length !== good.length || !crypto.timingSafeEqual(Buffer.from(mac), Buffer.from(good))) return null;
  return Date.now() > +exp ? null : role;
}
const need = (role) => { if (role !== 'admin') throw new HttpError(401, 'Please sign in'); };
const PIN_RE = /^\d{4,8}$/;
const hashPin = (pin, salt = crypto.randomBytes(16).toString('hex')) => `${salt}:${crypto.scryptSync(String(pin), salt, 32).toString('hex')}`;
const pinOk = (pin, stored) => { const [salt, h] = String(stored || '').split(':'); if (!salt || !h) return false; const a = Buffer.from(hashPin(pin, salt).split(':')[1], 'hex'), b = Buffer.from(h, 'hex'); return a.length === b.length && crypto.timingSafeEqual(a, b); };

// ---------- helpers (from Bianco) ----------
const clean = (s, max = 300) => (s == null ? null : String(s).trim().slice(0, max) || null);
const latinDigits = (s) => String(s ?? '').replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x660)).replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 0x6F0));
function normPhone(p) {
  let d = latinDigits(p).replace(/\D/g, '');
  if (d.startsWith('0020')) d = d.slice(2);
  if (/^01\d{9}$/.test(d)) return d;
  if (/^201\d{9}$/.test(d)) return '0' + d.slice(2);
  if (/^1\d{9}$/.test(d)) return '0' + d;
  return null; // Egyptian mobiles only for now (District 5)
}
const waDigits = (p) => { const d = latinDigits(p).replace(/\D/g, ''); return /^01\d{9}$/.test(d) ? '2' + d : d; }; // 010… → 2010… for wa.me

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') { try { return JSON.parse(req.body); } catch { return {}; } }
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const raw = Buffer.concat(chunks).toString('utf8');
  try { return raw ? JSON.parse(raw) : {}; } catch { return {}; }
}
function send(res, code, data, cache = 'no-store') {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', cache);
  res.end(JSON.stringify(data));
}
const logEvent = (q, { booking_id = null, kind, value = null, role = 'customer' }) =>
  q('INSERT INTO events(booking_id,kind,value,by_role) VALUES($1,$2,$3,$4)', [booking_id, kind, value, role]);
const ipOf = (req) => String(req?.headers?.['x-forwarded-for'] || req?.socket?.remoteAddress || 'local').split(',')[0].trim();

// Booking photos: Vercel Blob when connected; local dev keeps the data URL in the row (Bianco's savePhoto).
async function savePhoto(dataUrl, name) {
  const local = !process.env.DATABASE_URL;
  if (!process.env.BLOB_READ_WRITE_TOKEN && !local) bad('Photo storage is not set up yet');
  const m = /^data:image\/(jpeg|png|webp);base64,(.+)$/.exec(dataUrl || '');
  if (!m) bad('Send a JPEG, PNG or WebP image');
  const buf = Buffer.from(m[2], 'base64');
  if (buf.length > 3_000_000) bad('Photo is too large');
  if (!process.env.BLOB_READ_WRITE_TOKEN) return dataUrl;
  const { put } = await import('@vercel/blob');
  const blob = await put(`bookings/${name}.${m[1] === 'jpeg' ? 'jpg' : m[1]}`, buf, { access: 'public', contentType: `image/${m[1]}`, addRandomSuffix: true });
  return blob.url;
}

// Gallery = files uploaded to the Blob store in the Vercel dashboard, named before-<name> and after-<name>
// (e.g. before-kitchen-d9a.jpg + after-kitchen-d9a.jpg). Pairs are matched by <name>, newest first.
export function pairGallery(blobs) {
  const by = {};
  for (const b of blobs) {
    const m = /(?:^|\/)(before|after)[-_ ]?(.+?)\.(jpe?g|png|webp|avif)$/i.exec(b.pathname || '');
    if (!m) continue;
    const key = m[2].toLowerCase().replace(/-[A-Za-z0-9]{20,}$/, ''); // drop Blob's random suffix if one was added
    (by[key] ||= { key })[m[1].toLowerCase()] = { url: b.url, at: new Date(b.uploadedAt || 0).getTime() };
  }
  return Object.values(by).filter((p) => p.before && p.after)
    .sort((a, b) => Math.max(b.before.at, b.after.at) - Math.max(a.before.at, a.after.at))
    .map((p) => ({ key: p.key, before_url: p.before.url, after_url: p.after.url }));
}
async function galleryFromBlob() {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return [];
  const { list } = await import('@vercel/blob');
  const all = [];
  for (const prefix of ['before', 'after', 'gallery/']) { let cursor; do { const r = await list({ prefix, cursor, limit: 1000 }); all.push(...r.blobs); cursor = r.hasMore ? r.cursor : null; } while (cursor); }
  return pairGallery(all);
}

// ---------- the business ----------
export const SERVICES = ['carpentry', 'finishing', 'landscaping'];
export const STATUSES = ['new', 'done', 'cancelled']; // booked → done (the visit or job happened) or cancelled

// Visit days: tomorrow and the 13 days after it, never a Friday (Cairo dates).
function visitDays(now = new Date()) {
  const out = [], t0 = isoDay(now);
  for (let i = 1; i <= 14; i++) {
    const d = new Date(t0 + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + i);
    if (d.getUTCDay() !== 5) out.push(d.toISOString().slice(0, 10));
  }
  return out;
}
const bookingCols = `id, code, name, phone, unit_number, unit_known, service, preferred_day::text AS preferred_day, photo_url, lang, status, created_at, updated_at`;

const routes = {
  'GET config': async ({ q }) => {
    const s = await settings(q);
    return { whatsapp: waDigits(s.whatsapp || '') || null, env: ENV(), days: visitDays(), services: SERVICES };
  },
  // Cached at Vercel's edge for 10 minutes, so page views don't each list the Blob store.
  'GET gallery': async ({ res }) => { res._cache = 'public, s-maxage=600, stale-while-revalidate=86400'; return galleryFromBlob(); },
  'GET unit_preview': async ({ query }) => { const r = stdUnit(String(query.u || '').slice(0, 40)); return { unit: r.unit, known: !!r.known }; },

  'POST bookings': async ({ q, body, req }) => {
    if (clean(body.website)) return { ok: true, code: 'U0000' }; // honeypot: bots fill every field
    const name = clean(body.name, 80), phone = normPhone(body.phone), service = String(body.service || '');
    const lang = body.lang === 'ar' ? 'ar' : 'en';
    if (!name) bad('Please add your name');
    if (!phone) bad('Please add a mobile number, like 010 1234 5678');
    const u = stdUnit(latinDigits(String(body.unit_number || '')).slice(0, 40));
    if (!u.unit) bad('Please add your unit code, like D9A-31');
    if (!SERVICES.includes(service)) bad('Please pick what you need');
    const day = String(body.day || '');
    if (!visitDays().includes(day)) bad('Please pick a day');
    const ih = crypto.createHmac('sha256', await appSecret(q)).update('ip:' + ipOf(req)).digest('base64url').slice(0, 16);
    const [{ n }] = await q(`SELECT count(*)::int AS n FROM bookings WHERE ip_hash=$1 AND created_at > now() - interval '1 hour'`, [ih]);
    if (n >= 5) throw new HttpError(429, 'Too many bookings from this phone. Please message us on WhatsApp.');
    const [{ seq }] = await q(`SELECT nextval('booking_code_seq')::int AS seq`);
    const code = 'U' + seq;
    const photo = body.photo ? await savePhoto(body.photo, code) : null;
    const [b] = await q(`INSERT INTO bookings(code,name,phone,unit_number,unit_known,service,preferred_day,photo_url,lang,ip_hash)
      VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`, [code, name, phone, u.unit, !!u.known, service, day, photo, lang, ih]);
    await logEvent(q, { booking_id: b.id, kind: 'booked', value: `${service} · ${day}` });
    const s = await settings(q);
    return { ok: true, code, unit_number: u.unit, day, has_photo: !!photo, whatsapp: waDigits(s.whatsapp || '') || null };
  },

  // ---------- mini admin ----------
  // First visit to /staff: no PIN yet, so the first person there chooses it. Only works while none is set.
  'GET auth': async ({ q }) => ({ has_pin: !!(await settings(q)).pin_hash, env: ENV() }),
  'POST setup': async ({ q, body, secret }) => {
    const pin = String(body.pin || '').trim();
    if (!PIN_RE.test(pin)) bad('Choose a PIN of 4 to 8 digits');
    const r = await q(`INSERT INTO settings(key,value) VALUES('pin_hash',$1) ON CONFLICT (key) DO NOTHING RETURNING key`, [hashPin(pin)]);
    if (!r.length) throw new HttpError(409, 'A PIN is already set. Sign in instead.');
    await logEvent(q, { kind: 'pin_set', role: 'admin' });
    return { token: sign(secret) };
  },
  'POST login': async ({ q, body, req, secret }) => {
    const pin = String(body.pin || '').trim(), ip = ipOf(req);
    const [la] = await q('SELECT * FROM login_attempts WHERE ip=$1', [ip]);
    if (la?.locked_until && new Date(la.locked_until).getTime() > Date.now()) throw new HttpError(429, 'Too many tries. Wait 15 minutes.');
    const stored = (await settings(q)).pin_hash;
    if (!stored) throw new HttpError(409, 'No PIN yet. Choose one first.');
    if (!pinOk(pin, stored)) {
      const recent = la && Date.now() - new Date(la.last).getTime() < 15 * 60000 ? (la.fails || 0) : 0, fails = recent + 1;
      await q(`INSERT INTO login_attempts(ip,fails,last,locked_until) VALUES($1,$2,now(),$3) ON CONFLICT (ip) DO UPDATE SET fails=$2, last=now(), locked_until=$3`,
        [ip, fails, fails >= 5 ? new Date(Date.now() + 15 * 60000).toISOString() : null]);
      await new Promise((r) => setTimeout(r, 600));
      throw new HttpError(401, fails >= 5 ? 'Too many tries. Wait 15 minutes.' : 'Wrong PIN');
    }
    await q('DELETE FROM login_attempts WHERE ip=$1', [ip]);
    return { token: sign(secret) };
  },
  'GET bookings': async ({ q, role }) => {
    need(role);
    const rows = await q(`SELECT ${bookingCols} FROM bookings ORDER BY preferred_day, created_at LIMIT 1000`);
    return { bookings: rows, env: ENV(), today: isoDay(new Date()) };
  },
  'PATCH booking': async ({ q, role, body }) => {
    need(role);
    if (!STATUSES.includes(body.status)) bad('Unknown status');
    const [b] = await q(`UPDATE bookings SET status=$1, updated_at=now() WHERE id=$2 RETURNING ${bookingCols}`, [body.status, +body.id || 0]);
    if (!b) throw new HttpError(404, 'Booking not found');
    await logEvent(q, { booking_id: b.id, kind: 'status', value: body.status, role });
    return b;
  },
  'GET settings': async ({ q, role }) => { need(role); const s = await settings(q); return { whatsapp: s.whatsapp || '' }; },
  'POST settings': async ({ q, role, body }) => {
    need(role);
    if (body.whatsapp !== undefined) {
      const w = String(body.whatsapp || '').trim();
      if (w && !normPhone(w)) bad('Enter an Egyptian mobile number, like 010 1234 5678');
      await setSetting(q, 'whatsapp', w ? normPhone(w) : '');
    }
    if (body.pin !== undefined) {
      if (!PIN_RE.test(String(body.pin))) bad('Choose a PIN of 4 to 8 digits');
      await setSetting(q, 'pin_hash', hashPin(body.pin));
      await logEvent(q, { kind: 'pin_changed', role });
    }
    const s = await settings(q);
    return { whatsapp: s.whatsapp || '' };
  },
};

export default async function handler(req, res) {
  try {
    const url = new URL(req.url, 'http://x');
    let path = (req.query && req.query.path) || url.searchParams.get('path') || url.pathname.replace(/^\/api\/?/, '');
    if (Array.isArray(path)) path = path.join('/');
    path = String(path).replace(/^\/+|\/+$/g, '');
    const query = { ...(req.query || {}), ...Object.fromEntries(url.searchParams.entries()) };
    const fn = routes[`${req.method} ${path}`];
    if (!fn) return send(res, 404, { error: 'Not found' });
    const body = ['POST', 'PATCH', 'PUT'].includes(req.method) ? await readBody(req) : {};
    const q = await db();
    const secret = await appSecret(q);
    const role = verify(secret, String(req.headers.authorization || '').replace(/^Bearer\s+/i, ''));
    const data = await fn({ q, role, body, query, req, res, secret });
    send(res, 200, data, res._cache || 'no-store');
  } catch (e) {
    const code = e.code && Number.isInteger(e.code) ? e.code : 500;
    if (code === 500) console.error(e);
    send(res, code, { error: code === 500 ? 'Something went wrong. Please try again.' : e.message });
  }
}
