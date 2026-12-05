// Urbania API: one Vercel function, every route in `routes` (same shape as Bianco's api/main.js).
import crypto from 'node:crypto';
import { db, isoDay } from './_lib/db.js';
import { stdUnit } from './_lib/units.js';

// ---------- helpers (from Bianco) ----------
const SECRET = () => process.env.APP_SECRET || 'dev-secret-change-me';
const ADMIN_PIN = () => process.env.ADMIN_PIN || (process.env.DATABASE_URL ? '' : '1111'); // local dev PIN 1111; no default once on Neon
const ENV = () => process.env.VERCEL_ENV || (process.env.DATABASE_URL ? 'unknown' : 'local'); // production | preview | development | local

class HttpError extends Error { constructor(code, msg) { super(msg); this.code = code; } }
const bad = (m) => { throw new HttpError(400, m); };

// Token: role.exp.mac (HMAC with APP_SECRET), 30 days.
function sign(role) {
  const exp = Date.now() + 1000 * 60 * 60 * 24 * 30;
  const mac = crypto.createHmac('sha256', SECRET()).update(`${role}.${exp}`).digest('base64url');
  return `${role}.${exp}.${mac}`;
}
function verify(token) {
  const [role, exp, mac] = String(token || '').split('.');
  if (!role || !exp || !mac) return null;
  const good = crypto.createHmac('sha256', SECRET()).update(`${role}.${exp}`).digest('base64url');
  if (mac.length !== good.length || !crypto.timingSafeEqual(Buffer.from(mac), Buffer.from(good))) return null;
  if (Date.now() > +exp) return null;
  return role;
}
function need(role) { if (role !== 'admin') throw new HttpError(401, 'Please sign in'); }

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
function send(res, code, data) {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}
async function settings(q) {
  const rows = await q('SELECT key, value FROM settings');
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}
async function setSetting(q, key, value) {
  await q(`INSERT INTO settings(key,value) VALUES($1,$2) ON CONFLICT (key) DO UPDATE SET value=$2`, [key, value ?? '']);
}
async function logEvent(q, { booking_id = null, kind, value = null, role = 'customer' }) {
  await q('INSERT INTO events(booking_id,kind,value,by_role) VALUES($1,$2,$3,$4)', [booking_id, kind, value, role]);
}
const ipOf = (req) => String(req?.headers?.['x-forwarded-for'] || req?.socket?.remoteAddress || 'local').split(',')[0].trim();
const ipHash = (req) => crypto.createHmac('sha256', SECRET()).update('ip:' + ipOf(req)).digest('base64url').slice(0, 16);

// Photos: Vercel Blob when BLOB_READ_WRITE_TOKEN is set; local dev keeps the data URL in the row (Bianco's savePhoto).
async function savePhoto(dataUrl, name) {
  const local = !process.env.DATABASE_URL;
  if (!process.env.BLOB_READ_WRITE_TOKEN && !local) bad('Photo storage is not set up yet');
  const m = /^data:image\/(jpeg|png|webp);base64,(.+)$/.exec(dataUrl || '');
  if (!m) bad('Send a JPEG, PNG or WebP image');
  const buf = Buffer.from(m[2], 'base64');
  if (buf.length > 3_000_000) bad('Photo is too large');
  if (!process.env.BLOB_READ_WRITE_TOKEN) return dataUrl;
  const { put } = await import('@vercel/blob');
  const blob = await put(`${name}-${Date.now()}.${m[1] === 'jpeg' ? 'jpg' : m[1]}`, buf, { access: 'public', contentType: `image/${m[1]}`, addRandomSuffix: true });
  return blob.url;
}
async function dropPhoto(url) {
  if (!url || !process.env.BLOB_READ_WRITE_TOKEN || !/^https:\/\//.test(url)) return;
  try { const { del } = await import('@vercel/blob'); await del(url); } catch (e) { console.error('blob del', e?.message || e); }
}

// ---------- the business ----------
export const SERVICES = ['carpentry', 'finishing', 'landscaping'];
export const STATUSES = ['new', 'visit_set', 'quoted', 'building', 'done', 'cancelled'];

// The days a visit can be asked for: tomorrow and the 13 days after it, never a Friday (Cairo dates).
function visitDays(now = new Date()) {
  const out = [], t0 = isoDay(now);
  for (let i = 1; i <= 14; i++) {
    const d = new Date(t0 + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + i);
    if (d.getUTCDay() !== 5) out.push(d.toISOString().slice(0, 10));
  }
  return out;
}

const ARCH_KEYS = ['arch_name_en', 'arch_name_ar', 'arch_title_en', 'arch_title_ar', 'arch_bio_en', 'arch_bio_ar', 'arch_photo_url'];
const architect = (s) => Object.fromEntries(ARCH_KEYS.map((k) => [k.slice(5), s[k] || null]));
const galleryRows = (q, all = false) => q(`SELECT id, service, caption_en, caption_ar, before_url, after_url, sort, visible FROM gallery ${all ? '' : 'WHERE visible'} ORDER BY sort, id DESC`);
const bookingCols = `id, code, name, phone, unit_number, unit_known, service, preferred_day::text AS preferred_day, photo_url, lang, status, staff_note, created_at, updated_at`;

const routes = {
  // Everything the landing page needs in one call.
  'GET config': async ({ q }) => {
    const s = await settings(q);
    return {
      whatsapp: waDigits(process.env.WHATSAPP_NUMBER || '') || null,
      env: ENV(),
      days: visitDays(),
      services: SERVICES,
      architect: architect(s),
      gallery: await galleryRows(q),
    };
  },
  // Live hint under the unit field: "We'll save it as D9A-31".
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
    const ih = ipHash(req);
    const [{ n }] = await q(`SELECT count(*)::int AS n FROM bookings WHERE ip_hash=$1 AND created_at > now() - interval '1 hour'`, [ih]);
    if (n >= 5) throw new HttpError(429, 'Too many bookings from this phone. Please message us on WhatsApp.');
    const photo = body.photo ? await savePhoto(body.photo, 'booking') : null;
    const [{ seq }] = await q(`SELECT nextval('booking_code_seq')::int AS seq`);
    const code = 'U' + seq;
    const [b] = await q(`INSERT INTO bookings(code,name,phone,unit_number,unit_known,service,preferred_day,photo_url,lang,ip_hash)
      VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`, [code, name, phone, u.unit, !!u.known, service, day, photo, lang, ih]);
    await logEvent(q, { booking_id: b.id, kind: 'booked', value: `${service} · ${day}` });
    return { ok: true, code, unit_number: u.unit, day, has_photo: !!photo, whatsapp: waDigits(process.env.WHATSAPP_NUMBER || '') || null };
  },

  // ---------- staff ----------
  'POST login': async ({ q, body, req }) => {
    const pin = String(body.pin || '').trim(), ip = ipOf(req);
    const [la] = await q('SELECT * FROM login_attempts WHERE ip=$1', [ip]);
    if (la?.locked_until && new Date(la.locked_until).getTime() > Date.now()) throw new HttpError(429, 'Too many tries. Wait 15 minutes.');
    const good = ADMIN_PIN();
    const okPin = !!pin && !!good && pin.length === good.length && crypto.timingSafeEqual(Buffer.from(pin), Buffer.from(good));
    if (!okPin) {
      const recent = la && Date.now() - new Date(la.last).getTime() < 15 * 60000 ? (la.fails || 0) : 0, fails = recent + 1;
      await q(`INSERT INTO login_attempts(ip,fails,last,locked_until) VALUES($1,$2,now(),$3) ON CONFLICT (ip) DO UPDATE SET fails=$2, last=now(), locked_until=$3`,
        [ip, fails, fails >= 5 ? new Date(Date.now() + 15 * 60000).toISOString() : null]);
      await new Promise((r) => setTimeout(r, 600));
      throw new HttpError(401, !good ? 'Sign-in is not set up yet (ADMIN_PIN)' : fails >= 5 ? 'Too many tries. Wait 15 minutes.' : 'Wrong PIN');
    }
    await q('DELETE FROM login_attempts WHERE ip=$1', [ip]);
    return { token: sign('admin'), role: 'admin' };
  },
  'GET bookings': async ({ q, role, query }) => {
    need(role);
    const st = String(query.status || 'open');
    const where = st === 'all' ? '' : st === 'open' ? `WHERE status NOT IN ('done','cancelled')` : STATUSES.includes(st) ? 'WHERE status=$1' : bad('Unknown status');
    const rows = await q(`SELECT ${bookingCols} FROM bookings ${where} ORDER BY created_at DESC LIMIT 500`, STATUSES.includes(st) ? [st] : []);
    const counts = Object.fromEntries((await q(`SELECT status, count(*)::int AS n FROM bookings GROUP BY status`)).map((r) => [r.status, r.n]));
    return { bookings: rows, counts, env: ENV() };
  },
  'PATCH booking': async ({ q, role, body }) => {
    need(role);
    const [b] = await q(`SELECT ${bookingCols} FROM bookings WHERE id=$1`, [+body.id || 0]);
    if (!b) throw new HttpError(404, 'Booking not found');
    if (body.status !== undefined) {
      if (!STATUSES.includes(body.status)) bad('Unknown status');
      if (body.status !== b.status) { await q('UPDATE bookings SET status=$1, updated_at=now() WHERE id=$2', [body.status, b.id]); await logEvent(q, { booking_id: b.id, kind: 'status', value: body.status, role }); }
    }
    if (body.staff_note !== undefined) await q('UPDATE bookings SET staff_note=$1, updated_at=now() WHERE id=$2', [clean(body.staff_note, 2000), b.id]);
    const [out] = await q(`SELECT ${bookingCols} FROM bookings WHERE id=$1`, [b.id]);
    return out;
  },

  // Before/after pairs for the landing gallery.
  'GET gallery': async ({ q, role }) => { need(role); return galleryRows(q, true); },
  'POST gallery': async ({ q, role, body }) => {
    need(role);
    const service = SERVICES.includes(body.service) ? body.service : null;
    if (!body.before || !body.after) bad('Add a before and an after photo');
    const before_url = await savePhoto(body.before, 'gallery-before'), after_url = await savePhoto(body.after, 'gallery-after');
    const [{ m }] = await q('SELECT COALESCE(min(sort),0)::int AS m FROM gallery');
    const [g] = await q(`INSERT INTO gallery(service,caption_en,caption_ar,before_url,after_url,sort) VALUES($1,$2,$3,$4,$5,$6) RETURNING id`,
      [service, clean(body.caption_en, 140), clean(body.caption_ar, 140), before_url, after_url, m - 1]);
    await logEvent(q, { kind: 'gallery_add', value: String(g.id), role });
    return galleryRows(q, true);
  },
  'PATCH gallery': async ({ q, role, body }) => {
    need(role);
    const [g] = await q('SELECT * FROM gallery WHERE id=$1', [+body.id || 0]);
    if (!g) throw new HttpError(404, 'Photo pair not found');
    if (body.remove) {
      await q('DELETE FROM gallery WHERE id=$1', [g.id]);
      await Promise.all([dropPhoto(g.before_url), dropPhoto(g.after_url)]);
      return galleryRows(q, true);
    }
    if (body.visible !== undefined) await q('UPDATE gallery SET visible=$1 WHERE id=$2', [!!body.visible, g.id]);
    if (body.caption_en !== undefined) await q('UPDATE gallery SET caption_en=$1 WHERE id=$2', [clean(body.caption_en, 140), g.id]);
    if (body.caption_ar !== undefined) await q('UPDATE gallery SET caption_ar=$1 WHERE id=$2', [clean(body.caption_ar, 140), g.id]);
    if (body.service !== undefined) await q('UPDATE gallery SET service=$1 WHERE id=$2', [SERVICES.includes(body.service) ? body.service : null, g.id]);
    if (body.move === 'up' || body.move === 'down') { // swap with the neighbour in the shown order
      const list = await galleryRows(q, true), i = list.findIndex((x) => x.id === g.id), j = body.move === 'up' ? i - 1 : i + 1;
      if (j >= 0 && j < list.length) { list.forEach((x, k) => { x.sort = k; }); [list[i].sort, list[j].sort] = [list[j].sort, list[i].sort]; for (const x of list) await q('UPDATE gallery SET sort=$1 WHERE id=$2', [x.sort, x.id]); }
    }
    return galleryRows(q, true);
  },

  // Meet the architect: name, title, bio (EN + AR) and photo, edited on the staff page.
  'GET architect': async ({ q, role }) => { need(role); return architect(await settings(q)); },
  'POST architect': async ({ q, role, body }) => {
    need(role);
    for (const k of ['name_en', 'name_ar', 'title_en', 'title_ar']) if (body[k] !== undefined) await setSetting(q, 'arch_' + k, clean(body[k], 120));
    for (const k of ['bio_en', 'bio_ar']) if (body[k] !== undefined) await setSetting(q, 'arch_' + k, clean(body[k], 1500));
    if (body.photo) { const old = (await settings(q)).arch_photo_url; await setSetting(q, 'arch_photo_url', await savePhoto(body.photo, 'architect')); await dropPhoto(old); }
    if (body.remove_photo) { const old = (await settings(q)).arch_photo_url; await setSetting(q, 'arch_photo_url', ''); await dropPhoto(old); }
    return architect(await settings(q));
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
    const role = verify(String(req.headers.authorization || '').replace(/^Bearer\s+/i, ''));
    const q = await db();
    send(res, 200, await fn({ q, role, body, query, req, res }));
  } catch (e) {
    const code = e.code && Number.isInteger(e.code) ? e.code : 500;
    if (code === 500) console.error(e);
    send(res, code, { error: code === 500 ? 'Something went wrong. Please try again.' : e.message });
  }
}
