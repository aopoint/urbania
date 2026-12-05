// Urbania mini admin (/staff): booked visits by day, mark them done or cancelled, and two settings (WhatsApp number, PIN).
// The first visit chooses the PIN; there are no environment variables to enter. English only.
import { LOCKUP } from './brand/lockup.js';

const API = '/api/';
const app = document.getElementById('app');
const S = { token: localStorage.getItem('urbania_staff_token') || '', env: '', tab: 'new', data: null };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SVC = { carpentry: 'Carpentry', finishing: 'Finishing & decor', landscaping: 'Landscaping' };
const TABS = { new: 'Booked', done: 'Done', cancelled: 'Cancelled' };

async function api(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (S.token) headers.Authorization = 'Bearer ' + S.token;
  const r = await fetch(API + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const data = await r.json().catch(() => ({}));
  if (r.status === 401 && !['login', 'setup'].includes(path)) { signOut(); throw new Error('Please sign in'); }
  if (!r.ok) throw new Error(data.error || 'Something went wrong');
  return data;
}
function signIn(token) { S.token = token; localStorage.setItem('urbania_staff_token', token); location.hash = '#/'; route(); }
function signOut() { S.token = ''; localStorage.removeItem('urbania_staff_token'); route(); }
function toast(m) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = m; document.body.appendChild(t); setTimeout(() => t.remove(), 1800); }

const dayLabel = (iso) => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(iso + 'T12:00:00Z'));
const addDay = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const when = (ts) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(ts));
const wa = (phone) => String(phone || '').replace(/\D/g, '').replace(/^0(?=1\d{9}$)/, '20');
const hello = (b) => { const first = String(b.name || '').trim().split(/\s+/)[0];
  return b.lang === 'ar' ? `مرحبًا ${first}، معكم أوربانيا بخصوص حجزكم ${b.code}.` : `Hello ${first}, this is Urbania about your booking ${b.code}.`; };

function bare(inner) { app.innerHTML = `<div class="login"><span class="logo">${LOCKUP}</span>${S.env && S.env !== 'production' ? `<span class="env">${S.env === 'local' ? 'Local' : 'Test data'}</span>` : ''}${inner}</div>`; }
function shell(inner, settingsOn = false) {
  app.innerHTML = `<header class="top"><div class="wrap"><div class="row">
      <a class="logo" href="#/" aria-label="Urbania team">${LOCKUP}</a><span class="team">Team</span>
      ${S.env && S.env !== 'production' ? `<span class="env" title="This page uses the test database">${S.env === 'local' ? 'Local' : 'Test data'}</span>` : ''}
      <span class="sp"></span><a class="lnk ${settingsOn ? 'on' : ''}" href="#/settings">Settings</a><button class="lnk" id="out">Sign out</button></div></div></header>
    <main class="wrap" id="main">${inner}</main>`;
  document.getElementById('out').onclick = signOut;
}

// ---------- first visit: choose the PIN ----------
function pageSetup() {
  bare(`<form class="card" id="f"><h2 class="sec" style="margin-top:0">Choose a PIN</h2><p class="muted" style="margin-bottom:14px">4 to 8 digits. You'll use it to open this page.</p>
    <label class="f">PIN<input name="pin" type="password" inputmode="numeric" autocomplete="new-password" autofocus></label>
    <label class="f">Again<input name="pin2" type="password" inputmode="numeric" autocomplete="new-password"></label>
    <p class="err" id="err"></p><button class="btn primary block">Save PIN</button></form>`);
  document.getElementById('f').onsubmit = async (e) => {
    e.preventDefault(); const f = e.target, err = document.getElementById('err');
    if (f.pin.value !== f.pin2.value) { err.textContent = 'The two PINs are different'; return; }
    try { signIn((await api('setup', { method: 'POST', body: { pin: f.pin.value } })).token); } catch (x) { err.textContent = x.message; if (/already set/.test(x.message)) setTimeout(route, 1200); }
  };
}
function pageLogin() {
  bare(`<form class="card" id="f"><label class="f">PIN<input name="pin" type="password" inputmode="numeric" autocomplete="current-password" autofocus></label>
    <p class="err" id="err"></p><button class="btn primary block">Sign in</button></form>`);
  document.getElementById('f').onsubmit = async (e) => {
    e.preventDefault(); const btn = e.target.querySelector('button'); btn.disabled = true;
    try { signIn((await api('login', { method: 'POST', body: { pin: e.target.pin.value } })).token); }
    catch (x) { document.getElementById('err').textContent = x.message; btn.disabled = false; }
  };
}

// ---------- bookings ----------
async function pageBookings() {
  if (!S.data) shell('<p class="empty">Loading…</p>');
  try { S.data = await api('bookings'); } catch (e) { shell(`<p class="err">${esc(e.message)}</p>`); return; }
  S.env = S.data.env || S.env;
  render();
}
function render() {
  const all = S.data.bookings, today = S.data.today, n = (k) => all.filter((b) => b.status === k).length;
  const tabs = `<div class="chips">${Object.entries(TABS).map(([k, l]) => `<button class="chip ${S.tab === k ? 'on' : ''}" data-tab="${k}">${l}<i>${n(k)}</i></button>`).join('')}</div>`;
  const list = all.filter((b) => b.status === S.tab);
  let body = '';
  if (!list.length) body = `<p class="empty">${S.tab === 'new' ? 'No visits booked yet.' : 'Nothing here yet.'}</p>`;
  else if (S.tab === 'new') { // booked: one group per preferred day, earliest first
    const days = [...new Set(list.map((b) => b.preferred_day))];
    body = days.map((d) => { const its = list.filter((b) => b.preferred_day === d), rel = d === today ? 'Today' : d === addDay(today, 1) ? 'Tomorrow' : d < today ? 'Past' : '';
      return `<h3 class="dayh ${d < today ? 'past' : ''}">${esc(dayLabel(d))}${rel ? ` · ${rel}` : ''}<i>${its.length} ${its.length === 1 ? 'visit' : 'visits'}</i></h3>${its.map(card).join('')}`; }).join('');
  } else body = [...list].sort((a, b) => String(b.updated_at).localeCompare(String(a.updated_at))).map(card).join('');
  shell(tabs + `<div class="list">${body}</div>`);
  document.querySelectorAll('[data-tab]').forEach((b) => { b.onclick = () => { S.tab = b.dataset.tab; render(); }; });
  document.querySelectorAll('[data-set]').forEach((b) => { b.onclick = () => setStatus(+b.closest('.bk').dataset.id, b.dataset.set); });
}
function card(b) {
  const acts = b.status === 'new'
    ? `<button class="btn sm primary" data-set="done">Done</button><button class="btn sm danger" data-set="cancelled">Cancel</button>`
    : `<span class="muted">${b.status === 'done' ? 'Done' : 'Cancelled'} ${esc(when(b.updated_at))}</span><span class="sp"></span><button class="btn sm" data-set="new">Back to booked</button>`;
  return `<article class="card bk" data-id="${b.id}">
    <div class="row2"><div class="grow">
      <div class="nm"><span class="name" dir="auto">${esc(b.name)}</span><span class="code">${esc(b.code)}</span></div>
      <div class="meta"><span>Unit <b><bdi>${esc(b.unit_number || '—')}</bdi></b>${b.unit_known ? '' : ' <span class="pill check">check unit</span>'}</span><span class="pill">${esc(SVC[b.service] || b.service)}</span>${b.status !== 'new' ? `<span>${esc(dayLabel(b.preferred_day))}</span>` : ''}${b.lang === 'ar' ? '<span class="muted">Arabic</span>' : ''}</div>
    </div>${b.photo_url ? `<a href="${esc(b.photo_url)}" target="_blank" rel="noopener"><img class="thumb" src="${esc(b.photo_url)}" alt="Photo from ${esc(b.name)}"></a>` : ''}</div>
    <div class="acts"><a class="btn sm" href="tel:${esc(b.phone)}">Call <bdi>${esc(b.phone)}</bdi></a><a class="btn sm" href="https://wa.me/${esc(wa(b.phone))}?text=${encodeURIComponent(hello(b))}" target="_blank" rel="noopener">WhatsApp</a>${b.status === 'new' ? '<span class="sp"></span>' : ''}${acts}</div>
  </article>`;
}
async function setStatus(id, status) {
  const b = S.data.bookings.find((x) => x.id === id);
  if (status === 'cancelled' && !confirm(`Cancel ${b.code} (${b.name})?`)) return;
  try { const nb = await api('booking', { method: 'PATCH', body: { id, status } }); Object.assign(b, nb); render(); toast(status === 'done' ? 'Marked done' : status === 'cancelled' ? 'Cancelled' : 'Back to booked'); }
  catch (e) { toast(e.message); }
}

// ---------- settings ----------
async function pageSettings() {
  shell('<p class="empty">Loading…</p>', true);
  let s; try { s = await api('settings'); } catch (e) { shell(`<p class="err">${esc(e.message)}</p>`, true); return; }
  shell(`<h2 class="sec">Settings</h2>
    <form class="card" id="fw"><label class="f">WhatsApp number<small>Bookings open a WhatsApp message to this number. Empty = the site just confirms the booking.</small>
      <input name="whatsapp" type="tel" inputmode="tel" dir="ltr" value="${esc(s.whatsapp)}" placeholder="010 1234 5678"></label>
      <p class="err" id="ew"></p><button class="btn primary">Save number</button></form>
    <form class="card" id="fp" style="margin-top:12px"><label class="f">New PIN<small>4 to 8 digits.</small><input name="pin" type="password" inputmode="numeric" autocomplete="new-password"></label>
      <label class="f">Again<input name="pin2" type="password" inputmode="numeric" autocomplete="new-password"></label>
      <p class="err" id="ep"></p><button class="btn primary">Change PIN</button></form>
    <p style="margin:18px 0 40px"><a class="lnk" href="#/">← Back to bookings</a></p>`, true);
  document.getElementById('fw').onsubmit = async (e) => {
    e.preventDefault(); const err = document.getElementById('ew'); err.textContent = '';
    try { const r = await api('settings', { method: 'POST', body: { whatsapp: e.target.whatsapp.value } }); e.target.whatsapp.value = r.whatsapp; toast('Saved'); } catch (x) { err.textContent = x.message; }
  };
  document.getElementById('fp').onsubmit = async (e) => {
    e.preventDefault(); const f = e.target, err = document.getElementById('ep'); err.textContent = '';
    if (f.pin.value !== f.pin2.value) { err.textContent = 'The two PINs are different'; return; }
    try { await api('settings', { method: 'POST', body: { pin: f.pin.value } }); f.reset(); toast('PIN changed'); } catch (x) { err.textContent = x.message; }
  };
}

// ---------- routes ----------
async function route() {
  if (!S.token) {
    let a = { has_pin: true }; try { a = await api('auth'); S.env = a.env; } catch {}
    return a.has_pin ? pageLogin() : pageSetup();
  }
  if (location.hash === '#/settings') return pageSettings();
  return pageBookings();
}
addEventListener('hashchange', route);
route();
