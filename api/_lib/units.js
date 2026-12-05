// Copied from Bianco (bianco-app/api/_lib/units.js). Keep the two in step.
// 16 Nov (DECIDED, Abdelrahman): one standard unit code, whatever the customer types (spec 04, last section).
//   Apartment: {zone}{building}-{unit} → D9A-31 (zones A B C D F G M N, "NH" dropped). Villa (NHA only): {number}{letter} → 80C.
//   A20 / A21 / A60 / A61 are apartment blocks → A20-5. The building directory (d5.js) splits building from unit: D9A31 → D9A-31.
//   Never blocks: anything we can't match is kept as typed (uppercase) and flagged "check unit" for Amr/admin.
import { D5_RAW } from './d5.js';

export const ZONES = 'ABCDFGMN';
export const DIR = {}; // 'D9A' → {zone, b, kind, lat, lon}
for (const e of D5_RAW.split(' ')) {
  const [code, k, lat, lon] = e.split(':');
  DIR[code] = { zone: code[0], b: code.slice(1), kind: k === 'v' ? 'villa' : 'apartment', lat: +lat, lon: +lon };
}
const AR_DIGITS = /[٠-٩۰-۹]/g;
const latin = (s) => String(s || '').replace(AR_DIGITS, (d) => { const i = '٠١٢٣٤٥٦٧٨٩'.indexOf(d); return i >= 0 ? i : '۰۱۲۳۴۵۶۷۸۹'.indexOf(d); });
const UNIT_PART = /^G?\d{1,4}$/; // 31, G2 (ground floor)
// Words people add around the code. Removed before parsing (Arabic and English).
const WORDS = /(NEIGHBOU?RHOOD|NEIGHBOR|BUILDING|BLDG|BLOCK|APARTMENT|APT|FLAT|UNIT|HOUSE|عمارة|عماره|مبنى|مبني|بلوك|شقة|شقه|وحدة|وحده|منطقة|منطقه|الحي|حي|فيلا|ڤيلا|الدور|دور|رقم|NO\.?)/g;
const VILLA_WORD = /(VILLA|فيلا|ڤيلا)/;

// → { unit, known, zone, building, kind } · unit is null when nothing was typed.
export function stdUnit(v) {
  const typed = latin(v).trim();
  if (!typed) return { unit: null, known: false };
  let s = typed.toUpperCase();
  const villaWord = VILLA_WORD.test(s);
  s = s.replace(VILLA_WORD, ' ').replace(WORDS, ' ').replace(/\bN\.?\s?H\.?(?=\s*[A-Z]\b|[A-Z]\d|[A-Z][\s\-/])/g, ' ').replace(/[#:]/g, ' ');
  const asTyped = { unit: typed.replace(/\s+/g, ' ').toUpperCase().slice(0, 24), known: false };
  let toks = s.split(/[\s\-–—_/.,،\\|]+/).filter(Boolean);
  if (!toks.length) return asTyped;
  // Zone: a leading letter ("D9A31", "D 9A 31", "NHD-9A") or a lone zone letter anywhere ("عمارة 9A شقة 31 D").
  let zone = null;
  const lead = toks[0].match(/^([A-Z])(.*)$/);
  if (lead && ZONES.includes(lead[1]) && (lead[2] === '' || /^\d/.test(lead[2]))) { zone = lead[1]; toks[0] = lead[2]; toks = toks.filter(Boolean); }
  else if (/^\d{1,3}[A-Z]?$/.test(toks.join('')) && DIR[`A${parseInt(toks.join(''), 10)}`]?.kind === 'villa') zone = null; // "80 C" is villa 80C, not zone C
  else { const i = toks.findIndex((t) => t.length === 1 && ZONES.includes(t) && toks.length > 1); if (i > 0) { zone = toks[i]; toks.splice(i, 1); } }
  // Villas (NHA): a bare "12" (no letter, no zone, no "villa") is saved as villa 12 but flagged.
  // Villas (NHA): "VILLA 80C", "80C", "80 C", "NHA 13 B", "A80C".
  const vm = toks.join('').match(/^(\d{1,3})([A-Z]?)$/);
  if (vm && (zone === 'A' || (!zone && (villaWord || toks.length <= 2)))) {
    const d = DIR[`A${+vm[1]}`];
    if (d && d.kind === 'villa') return { unit: `${+vm[1]}${vm[2]}`, known: !!(zone || villaWord || vm[2]), zone: 'A', building: `A${+vm[1]}`, kind: 'villa' };
    if (!zone) return asTyped;
  }
  if (!zone) return asTyped;
  const fits = (b, u) => DIR[zone + b] && DIR[zone + b].kind === 'apartment' && UNIT_PART.test(u);
  const done = (b, u) => ({ unit: `${zone}${b}-${u.replace(/^0+(?=\d)/, '')}`, known: true, zone, building: zone + b, kind: 'apartment' });
  // 1) Keep the customer's own separators: building = first k pieces, unit = the rest ("C1-B 21" → C1B-21, "B-4A G2" → B4A-G2).
  for (let k = toks.length - 1; k >= 1; k--) { const b = toks.slice(0, k).join(''), u = toks.slice(k).join(''); if (fits(b, u)) return done(b, u); }
  if (toks.length === 2 && fits(toks[1], toks[0])) return done(toks[1], toks[0]); // "apt 31 bldg 9A D"
  // 2) No separator at all ("D9A31"): the longest building code from the directory that leaves a valid unit.
  const all = toks.join('');
  if (toks.length === 1) for (let n = Math.min(3, all.length - 1); n >= 1; n--) { const b = all.slice(0, n), u = all.slice(n); if (fits(b, u)) return done(b, u); }
  // 3) Looks like a unit but the building isn't in the directory: keep the standard shape, flagged.
  const m = all.match(/^(\d{1,2}[A-Z]?)(G?\d{1,4})$/);
  if (m && toks.length >= 2) return { unit: `${zone}${toks.slice(0, -1).join('')}-${toks[toks.length - 1]}`.slice(0, 24), known: false, zone };
  return asTyped;
}
// Where the building is (for the run order and the map). null if the unit isn't in the directory.
export function unitPlace(unit) {
  const u = String(unit || '').toUpperCase().trim();
  const v = u.match(/^(\d{1,3})[A-Z]?$/);
  const code = v ? `A${+v[1]}` : (u.match(/^([A-Z]\d{1,2}[A-Z]?)-/) || [])[1];
  const d = code && DIR[code];
  return d && d.kind === (v ? 'villa' : 'apartment') ? { code, ...d } : null;
}
