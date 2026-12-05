// Urbania API: one Vercel function, every route in `routes` (same shape as Bianco's api/main.js).
// No database: a booking is checked here, then emailed to the team (FormSubmit) and sent on WhatsApp by the customer.
// The address bookings go to is the BOOKING_EMAIL setting on the Vercel project. It never goes in this repo (it's public)
// and never reaches the browser.
import crypto from 'node:crypto';
import { stdUnit } from './_lib/units.js';

// The team's WhatsApp number, e.g. '01012345678'. Empty = the site confirms the booking without opening WhatsApp.
export const WHATSAPP = '';

const ENV = () => process.env.VERCEL_ENV || 'local'; // production | preview | development | local

class HttpError extends Error { constructor(code, msg) { super(msg); this.code = code; } }
const bad = (m) => { throw new HttpError(400, m); };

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
function send(res, code, data) {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}
const ipOf = (req) => String(req?.headers?.['x-forwarded-for'] || req?.socket?.remoteAddress || 'local').split(',')[0].trim();

// Dates as YYYY-MM-DD in Cairo time.
const cairoDay = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
const longDay = (iso) => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(iso + 'T12:00:00Z'));

// ---------- the business ----------
export const SERVICES = ['carpentry', 'finishing', 'landscaping', 'pools'];
const SERVICE_NAMES = { carpentry: 'Carpentry', finishing: 'Renovation & finishing', landscaping: 'Landscaping', pools: 'Pools & fountains' };

// Visit days: tomorrow and the 13 days after it, never a Friday (Cairo dates).
export function visitDays(now = new Date()) {
  const out = [], t0 = cairoDay(now);
  for (let i = 1; i <= 14; i++) {
    const d = new Date(t0 + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + i);
    if (d.getUTCDay() !== 5) out.push(d.toISOString().slice(0, 10));
  }
  return out;
}

// A short code the customer and the team can both quote, e.g. U4827.
const newCode = () => 'U' + crypto.randomInt(1000, 10000);

// At most 5 bookings an hour from one connection. Kept in memory, so it is per server instance: enough to stop a
// stuck button or a casual flood. The honeypot field catches most bots.
const recent = new Map();
function rateLimit(req) {
  const ip = ipOf(req), now = Date.now(), hour = 3600_000;
  const list = (recent.get(ip) || []).filter((t) => now - t < hour);
  if (list.length >= 5) throw new HttpError(429, 'Too many bookings from this phone. Please message us on WhatsApp.');
  list.push(now); recent.set(ip, list);
  if (recent.size > 5000) recent.clear();
}

// Email the booking to the team through FormSubmit (free, no account). The first booking sends an "activate" email to
// BOOKING_EMAIL; after one click, every booking arrives. The Referer is fixed so one activation covers previews and live.
async function emailBooking(b) {
  const to = process.env.BOOKING_EMAIL;
  const test = ENV() !== 'production';
  const fields = {
    _subject: `${test ? '[Test] ' : ''}Urbania booking ${b.code}: ${SERVICE_NAMES[b.service]}, ${longDay(b.day)}`,
    _template: 'table', _captcha: 'false',
    Code: b.code, Name: b.name, Mobile: b.phone, WhatsApp: `https://wa.me/${waDigits(b.phone)}`,
    Unit: b.unit + (b.unit_known ? '' : ' (not in our unit list, check it)'),
    Service: SERVICE_NAMES[b.service], 'Preferred day': longDay(b.day),
    Language: b.lang === 'ar' ? 'Arabic' : 'English',
    ...(test ? { Note: 'Sent from a test preview, not the live site.' } : {}),
  };
  if (!to) { console.log('[booking, no BOOKING_EMAIL set]', fields); return ENV() === 'local'; }
  try {
    const r = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(to)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', Origin: 'https://geturbania.com', Referer: 'https://geturbania.com/' },
      body: JSON.stringify(fields),
      signal: AbortSignal.timeout(10_000),
    });
    const data = await r.json().catch(() => ({}));
    if (r.ok && String(data.success) === 'true') return true;
    console.error('Booking email not sent', r.status, data.message || '');
  } catch (e) { console.error('Booking email failed', e.message); }
  return false;
}

const routes = {
  'GET config': async () => ({ whatsapp: waDigits(WHATSAPP) || null, env: ENV(), days: visitDays(), services: SERVICES }),
  'GET unit_preview': async ({ query }) => { const r = stdUnit(String(query.u || '').slice(0, 40)); return { unit: r.unit, known: !!r.known }; },

  'POST bookings': async ({ body, req }) => {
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
    rateLimit(req);
    const b = { code: newCode(), name, phone, unit: u.unit, unit_known: !!u.known, service, day, lang };
    const emailed = await emailBooking(b);
    const whatsapp = waDigits(WHATSAPP) || null;
    // Without the email and without WhatsApp the booking would reach nobody, so say so and let them try again.
    if (!emailed && !whatsapp) throw new HttpError(502, 'We couldn\'t send your booking. Please try again in a minute.');
    return { ok: true, code: b.code, unit_number: u.unit, day, whatsapp };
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
    const body = req.method === 'POST' ? await readBody(req) : {};
    send(res, 200, await fn({ body, query, req, res }));
  } catch (e) {
    const code = e.code && Number.isInteger(e.code) ? e.code : 500;
    if (code === 500) console.error(e);
    send(res, code, { error: code === 500 ? 'Something went wrong. Please try again.' : e.message });
  }
}
