// Urbania team page (/staff): PIN sign-in, bookings, the before/after gallery and the architect's profile.
// Same pattern as Bianco's staff app: hash routes, one API, token in localStorage. English only for now.
import { LOCKUP } from './brand/lockup.js';

const API = '/api/';
const app = document.getElementById('app');
const S = { token: localStorage.getItem('urbania_staff_token') || '', env: '', filter: 'open' };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SVC = { carpentry: 'Carpentry', finishing: 'Finishing & decor', landscaping: 'Landscaping' };
const ST = { new: 'New', visit_set: 'Visit set', quoted: 'Quoted', building: 'Building', done: 'Done', cancelled: 'Cancelled' };

async function api(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (S.token) headers.Authorization = 'Bearer ' + S.token;
  const r = await fetch(API + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const data = await r.json().catch(() => ({}));
  if (r.status === 401 && path !== 'login') { signOut(); throw new Error('Please sign in'); }
  if (!r.ok) throw new Error(data.error || 'Something went wrong');
  return data;
}
function signOut() { S.token = ''; localStorage.removeItem('urbania_staff_token'); if (location.hash !== '#/login') location.hash = '#/login'; else route(); }
function toast(m) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = m; document.body.appendChild(t); setTimeout(() => t.remove(), 1800); }

// Dates
const dayLabel = (iso) => (iso ? new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(iso + 'T12:00:00Z')) : '—');
const when = (ts) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(ts));
const wa = (phone) => String(phone || '').replace(/\D/g, '').replace(/^0(?=1\d{9}$)/, '20');
const hello = (b) => { const first = String(b.name || '').trim().split(/\s+/)[0];
  return b.lang === 'ar' ? `مرحبًا ${first}، معكم أوربانيا بخصوص حجزكم ${b.code}.` : `Hello ${first}, this is Urbania about your booking ${b.code}.`; };

// Photos: shrink on the phone before upload (≤ 1600 px JPEG), like the booking form.
async function shrink(file, max = 1600) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.82);
  } finally { URL.revokeObjectURL(url); }
}

function shell(active, inner) {
  const tab = (k, label) => `<a href="#/${k}" class="${active === k ? 'on' : ''}">${label}</a>`;
  app.innerHTML = `<header class="top"><div class="wrap">
      <div class="row"><a class="logo" href="/" aria-label="Urbania" target="_blank" rel="noopener">${LOCKUP}</a><span class="team">Team</span>
        ${S.env && S.env !== 'production' ? `<span class="env" title="This page uses the test database">${esc(S.env === 'local' ? 'Local' : 'Test data')}</span>` : ''}
        <span class="sp"></span><button class="lnk" id="out">Sign out</button></div>
      <nav class="tabs">${tab('bookings', 'Bookings')}${tab('gallery', 'Gallery')}${tab('architect', 'Architect')}</nav>
    </div></header><main class="wrap" id="main">${inner}</main>`;
  document.getElementById('out').onclick = signOut;
}

// ---------- sign in ----------
function pageLogin() {
  app.innerHTML = `<div class="login"><span class="logo">${LOCKUP}</span>
    <form class="card" id="f"><label class="f">PIN<input name="pin" type="password" inputmode="numeric" autocomplete="current-password" autofocus></label>
      <p class="err" id="err"></p><button class="btn primary block">Sign in</button></form></div>`;
  document.getElementById('f').onsubmit = async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button'); btn.disabled = true;
    try { const r = await api('login', { method: 'POST', body: { pin: new FormData(e.target).get('pin') } }); S.token = r.token; localStorage.setItem('urbania_staff_token', r.token); location.hash = '#/bookings'; }
    catch (err) { document.getElementById('err').textContent = err.message; btn.disabled = false; }
  };
}

// ---------- bookings ----------
async function pageBookings() {
  shell('bookings', '<p class="empty">Loading…</p>');
  let d;
  try { d = await api('bookings?status=' + S.filter); } catch (e) { document.getElementById('main').innerHTML = `<p class="err">${esc(e.message)}</p>`; return; }
  const c = d.counts || {}, open = ['new', 'visit_set', 'quoted', 'building'].reduce((a, k) => a + (c[k] || 0), 0), all = Object.values(c).reduce((a, n) => a + n, 0);
  const chip = (k, label, n) => `<button class="chip ${S.filter === k ? 'on' : ''}" data-f="${k}">${label}<i>${n}</i></button>`;
  const html = `<div class="chips">${chip('open', 'Open', open)}${Object.entries(ST).map(([k, l]) => chip(k, l, c[k] || 0)).join('')}${chip('all', 'All', all)}</div>
    <div class="list">${d.bookings.length ? d.bookings.map(card).join('') : '<p class="empty">No bookings here yet.</p>'}</div>`;
  document.getElementById('main').innerHTML = html;
  document.querySelectorAll('[data-f]').forEach((b) => { b.onclick = () => { S.filter = b.dataset.f; pageBookings(); }; });
  document.querySelectorAll('.bk').forEach(wireCard);
}
function card(b) {
  return `<article class="card bk" data-id="${b.id}">
    <div class="hd"><span class="code">${esc(b.code)}</span><span>${esc(when(b.created_at))}</span><span class="sp"></span><span class="pill ${esc(b.status)}">${esc(ST[b.status] || b.status)}</span></div>
    <div class="row2"><div class="grow">
      <div class="name" ${b.lang === 'ar' ? 'dir="auto"' : ''}>${esc(b.name)}</div>
      <div class="meta"><span>Unit <b><bdi>${esc(b.unit_number || '—')}</bdi></b>${b.unit_known ? '' : ' <span class="pill check">check unit</span>'}</span><span>${esc(SVC[b.service] || b.service)}</span><span>Prefers <b>${esc(dayLabel(b.preferred_day))}</b></span>${b.lang === 'ar' ? '<span>Arabic</span>' : ''}</div>
      <div class="meta"><bdi>${esc(b.phone)}</bdi></div>
    </div>${b.photo_url ? `<a href="${esc(b.photo_url)}" target="_blank" rel="noopener"><img class="thumb" src="${esc(b.photo_url)}" alt="Photo from ${esc(b.name)}"></a>` : ''}</div>
    <div class="acts"><a class="btn sm" href="tel:${esc(b.phone)}">Call</a><a class="btn sm" href="https://wa.me/${esc(wa(b.phone))}?text=${encodeURIComponent(hello(b))}" target="_blank" rel="noopener">WhatsApp</a>
      <span class="sp"></span><select aria-label="Status">${Object.entries(ST).map(([k, l]) => `<option value="${k}" ${k === b.status ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    <label class="f" style="margin:0">Note<textarea placeholder="Only the team sees this">${esc(b.staff_note || '')}</textarea><span class="saved" hidden>Saved</span></label>
  </article>`;
}
function wireCard(el) {
  const id = +el.dataset.id, sel = el.querySelector('select'), ta = el.querySelector('textarea'), ok = el.querySelector('.saved');
  sel.onchange = async () => { try { const b = await api('booking', { method: 'PATCH', body: { id, status: sel.value } }); el.outerHTML = card(b); wireCard(document.querySelector(`.bk[data-id="${id}"]`)); toast('Status saved'); } catch (e) { toast(e.message); } };
  let last = ta.value;
  ta.onblur = async () => { if (ta.value === last) return; try { await api('booking', { method: 'PATCH', body: { id, staff_note: ta.value } }); last = ta.value; ok.hidden = false; setTimeout(() => { ok.hidden = true; }, 1500); } catch (e) { toast(e.message); } };
}

// ---------- gallery ----------
async function pageGallery() {
  shell('gallery', `<h2 class="sec">Add a before / after</h2>
    <form class="card gform" id="gf">
      <div class="two" style="margin-bottom:14px">
        <label class="drop" id="dBefore"><input type="file" accept="image/*" data-k="before"><span>Before photo</span></label>
        <label class="drop" id="dAfter"><input type="file" accept="image/*" data-k="after"><span>After photo</span></label>
      </div>
      <label class="f">Service<select name="service"><option value="">—</option>${Object.entries(SVC).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></label>
      <div class="pair2"><label class="f">Caption (English)<input name="caption_en" maxlength="140" placeholder="Kitchen, D9A"></label>
      <label class="f">Caption (Arabic)<input name="caption_ar" maxlength="140" dir="rtl" class="ar" placeholder="مطبخ، D9A"></label></div>
      <p class="err" id="gerr"></p><button class="btn primary block" id="gsave">Add to the site</button>
    </form>
    <h2 class="sec">On the site</h2><div class="list" id="glist"><p class="empty">Loading…</p></div>`);
  const pics = {};
  document.querySelectorAll('.drop input').forEach((inp) => { inp.onchange = async () => {
    const f = inp.files[0]; if (!f) return;
    try { pics[inp.dataset.k] = await shrink(f); const lab = inp.parentElement; lab.querySelector('img')?.remove(); lab.insertAdjacentHTML('beforeend', `<img src="${pics[inp.dataset.k]}" alt="">`); }
    catch { toast('That photo did not work'); }
  }; });
  document.getElementById('gf').onsubmit = async (e) => {
    e.preventDefault(); const f = e.target, btn = document.getElementById('gsave'), err = document.getElementById('gerr');
    if (!pics.before || !pics.after) { err.textContent = 'Add a before and an after photo'; return; }
    btn.disabled = true; btn.textContent = 'Uploading…'; err.textContent = '';
    try { const list = await api('gallery', { method: 'POST', body: { before: pics.before, after: pics.after, service: f.service.value, caption_en: f.caption_en.value, caption_ar: f.caption_ar.value } }); toast('Added'); pageGallery(); renderG(list); }
    catch (x) { err.textContent = x.message; btn.disabled = false; btn.textContent = 'Add to the site'; }
  };
  try { renderG(await api('gallery')); } catch (e) { document.getElementById('glist').innerHTML = `<p class="err">${esc(e.message)}</p>`; }
}
function renderG(list) {
  const box = document.getElementById('glist'); if (!box) return;
  box.innerHTML = list.length ? list.map((g, i) => `<div class="card gi ${g.visible ? '' : 'off'}" data-id="${g.id}">
      <div class="imgs"><img src="${esc(g.before_url)}" alt="Before"><img src="${esc(g.after_url)}" alt="After"></div>
      <div><b>${esc(g.caption_en || 'No caption')}</b>${g.caption_ar ? `<div class="ar" dir="rtl">${esc(g.caption_ar)}</div>` : ''}<div class="muted">${esc(SVC[g.service] || '')}${g.visible ? '' : ' · hidden'}</div>
        <div class="acts"><button class="btn sm" data-a="up" ${i === 0 ? 'disabled' : ''}>↑</button><button class="btn sm" data-a="down" ${i === list.length - 1 ? 'disabled' : ''}>↓</button>
          <button class="btn sm" data-a="vis">${g.visible ? 'Hide' : 'Show'}</button><button class="btn sm danger" data-a="del">Delete</button></div></div></div>`).join('')
    : '<p class="empty">No photos yet. The site shows empty placeholders until you add one.</p>';
  box.querySelectorAll('.gi').forEach((el) => el.querySelectorAll('[data-a]').forEach((b) => { b.onclick = async () => {
    const id = +el.dataset.id, a = b.dataset.a, g = list.find((x) => x.id === id);
    if (a === 'del' && !confirm('Delete this before / after from the site?')) return;
    const body = a === 'del' ? { id, remove: true } : a === 'vis' ? { id, visible: !g.visible } : { id, move: a };
    try { renderG(await api('gallery', { method: 'PATCH', body })); } catch (e) { toast(e.message); }
  }; }));
}

// ---------- architect ----------
async function pageArchitect() {
  shell('architect', '<p class="empty">Loading…</p>');
  let a; try { a = await api('architect'); } catch (e) { document.getElementById('main').innerHTML = `<p class="err">${esc(e.message)}</p>`; return; }
  const v = (k) => esc(a[k] || '');
  document.getElementById('main').innerHTML = `<h2 class="sec">Meet the architect</h2>
    <p class="muted" style="margin-bottom:14px">This fills the "Meet the architect" section on the site. Empty fields show the default text.</p>
    <form class="card" id="af">
      <div class="aphoto"><div class="pic" id="apic">${a.photo_url ? `<img src="${esc(a.photo_url)}" alt="">` : ''}</div>
        <div style="display:grid;gap:8px"><label class="btn sm">${a.photo_url ? 'Change photo' : 'Add photo'}<input type="file" accept="image/*" id="aph" hidden></label>${a.photo_url ? '<button type="button" class="lnk" id="arm">Remove photo</button>' : ''}</div></div>
      <div class="pair2">
        <label class="f">Name (English)<input name="name_en" value="${v('name_en')}" maxlength="120"></label>
        <label class="f">Name (Arabic)<input name="name_ar" value="${v('name_ar')}" maxlength="120" dir="rtl" class="ar"></label>
        <label class="f">Title (English)<input name="title_en" value="${v('title_en')}" maxlength="120" placeholder="Senior architect"></label>
        <label class="f">Title (Arabic)<input name="title_ar" value="${v('title_ar')}" maxlength="120" dir="rtl" class="ar" placeholder="مهندس معماري خبير"></label>
        <label class="f">Bio (English)<small>Short sentences. Say what he does.</small><textarea name="bio_en" maxlength="1500" rows="6">${v('bio_en')}</textarea></label>
        <label class="f">Bio (Arabic)<small>&nbsp;</small><textarea name="bio_ar" maxlength="1500" rows="6" dir="rtl" class="ar">${v('bio_ar')}</textarea></label>
      </div>
      <p class="err" id="aerr"></p><button class="btn primary block" id="asave">Save</button>
    </form>`;
  let photo = null;
  document.getElementById('aph').onchange = async (e) => { const f = e.target.files[0]; if (!f) return; try { photo = await shrink(f, 1200); document.getElementById('apic').innerHTML = `<img src="${photo}" alt="">`; } catch { toast('That photo did not work'); } };
  const rm = document.getElementById('arm'); if (rm) rm.onclick = async () => { if (!confirm('Remove the photo?')) return; try { await api('architect', { method: 'POST', body: { remove_photo: true } }); pageArchitect(); } catch (e) { toast(e.message); } };
  document.getElementById('af').onsubmit = async (e) => {
    e.preventDefault(); const f = e.target, btn = document.getElementById('asave'); btn.disabled = true;
    const body = Object.fromEntries(['name_en', 'name_ar', 'title_en', 'title_ar', 'bio_en', 'bio_ar'].map((k) => [k, f[k].value]));
    if (photo) body.photo = photo;
    try { await api('architect', { method: 'POST', body }); toast('Saved'); pageArchitect(); } catch (x) { document.getElementById('aerr').textContent = x.message; btn.disabled = false; }
  };
}

// ---------- routes ----------
function route() {
  const r = location.hash.replace(/^#\/?/, '') || 'bookings';
  if (!S.token) return pageLogin();
  if (r === 'login') { location.hash = '#/bookings'; return; }
  if (!S.env) api('config').then((c) => { if (c.env !== S.env) { S.env = c.env; route(); } }).catch(() => {});
  if (r === 'gallery') return pageGallery();
  if (r === 'architect') return pageArchitect();
  return pageBookings();
}
addEventListener('hashchange', route);
route();
