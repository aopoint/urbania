// geturbania.com landing + booking. The HTML holds the English copy; Arabic (MSA) swaps in by data-t key (Bianco's landing pattern).
// Config (WhatsApp number, visit days) comes from GET /api/config. Gallery photos are files in assets/gallery, listed in GALLERY below.
const API = '/api/';
const AR = {
  nServices: 'الخدمات', nHow: 'كيف نعمل', nArch: 'المهندس', nPrice: 'الأسعار', nFaq: 'الأسئلة', navCta: 'احجزوا زيارة',
  hE: 'استوديو منزلي · دستركت فايف، القاهرة الجديدة',
  h1: 'كل ما يحتاجه بيتكم، بتصميم مهندس معماري.',
  lead: 'نجارة وتشطيبات وحدائق وحمامات سباحة لبيوت دستركت فايف. يزوركم مهندس معماري خبير، ويرسم العمل، ويراجعه قبل أن تدفعوا.',
  cta: 'احجزوا زيارة مجانية من المهندس', fine: 'الزيارة مجانية، ولا توقيع قبل أن تروا الرسم.',
  sE: 'ما نقوم به', sH: 'أربعة أنواع من العمل، ومهندس واحد عليها كلها.',
  s1: 'النجارة', s1d: 'مطابخ ودواليب وغرف ملابس مصمَّمة لمساحتكم. والإصلاحات الصغيرة أيضًا، مثل مفصّلة أو درج أو باب لا يُغلق جيدًا.',
  s2: 'التجديد والتشطيبات', s2d: 'تجديد كامل وتشطيبات: دهانات وجبس وبلاط ولمسات أخيرة. حائط واحد أو الشقة كلها.',
  s3: 'تنسيق الحدائق', s3d: 'تصميم حديقة يناسب مساحتكم، ثم عناية منتظمة بها إن أردتم.',
  s4: 'حمامات السباحة والنوافير', s4d: 'حمام سباحة أو نافورة، بتصميم يناسب حديقتكم، وتنفّذه فرقه.',
  sBook: 'احجزوا زيارة لهذا',
  hwE: 'كيف نعمل', hwH: 'من الزيارة الأولى حتى المراجعة الأخيرة.',
  st1: 'زيارة مجانية من المهندس', st1d: 'يأتي إلى بيتكم، ويرى المساحة، ويستمع إلى ما تريدونه.',
  st2: 'الرسم', st2d: 'تحصلون على رسم للعمل، مع الخامات والسعر.',
  st3: 'التوقيع والعربون', st3d: 'توقّعون على المواصفات، والعربون يحجز فريق العمل.',
  st4: 'الفريق ينفّذ', st4d: 'فريقه ينفّذ العمل، ونصوّره قبل وبعد.',
  st5: 'المهندس يعتمد العمل', st5d: 'يراجع العمل المنتهي مقارنةً بالرسم، ثم تدفعون الباقي.',
  aE: 'تعرّفوا على المهندس', aH: 'كل عمل يمرّ عليه.', aTitle: 'مهندس معماري خبير',
  aBio: 'يصمّم كل أعمال أوربانيا بنفسه، ويتابع الفريق في الموقع. لا نسلّم أي عمل قبل أن يراجعه مقارنةً بالرسم.',
  aP1: 'يصمّم كل عمل', aP2: 'يزور الموقع أثناء العمل', aP3: 'يعتمد العمل قبل أن تدفعوا',
  gE: 'قبل وبعد', gH: 'من أعمال فرقنا.', gEmpty: 'هنا ستظهر صور الأعمال المنتهية.', before: 'قبل', after: 'بعد',
  pE: 'كيف نسعّر', pH: 'تعرفون السعر قبل بدء أي عمل.',
  p1: 'زيارة المهندس مجانية.', p2: 'حيثما أمكن، تحصلون على سعر ثابت واحد للعمل، مكتوب مع الرسم.',
  p3: 'تدفعون عربونًا عند التوقيع، والباقي بعد أن يعتمد المهندس العمل.', p4: 'الإصلاحات الصغيرة والعناية بالحديقة بسعر لكل زيارة، بدون اشتراك.',
  fE: 'أسئلة', fH: 'من المفيد أن تعرفوا.',
  q1: 'أين تعملون؟', a1: 'في دستركت فايف بالقاهرة الجديدة حاليًا.',
  q2: 'هل الزيارة مجانية فعلًا؟', a2: 'نعم. لا تدفعون شيئًا ولا توقّعون على شيء في الزيارة.',
  q3: 'من ينفّذ العمل؟', a3: 'فرق المهندس نفسه. يصمّم العمل، ويزور الموقع أثناء التنفيذ، ويراجعه في النهاية.',
  q4: 'ماذا لو لم يكن شيء على ما يرام في النهاية؟', a4: 'يراجع المهندس العمل مقارنةً بالرسم قبل أن تدفعوا الباقي، وما لا يطابق الرسم يُصلَح أولًا.',
  q5: 'هل يمكنني حجز عمل صغير؟', a5: 'نعم. مفصّلة مفكوكة أو شرخ في الدهان، لا مشكلة. أخبرونا بما تحتاجونه عند الحجز.',
  q6: 'كيف أتواصل معكم؟', a6: 'عبر واتساب. احجزوا زيارة، أو راسلونا مباشرة.', waUs: 'راسلونا على واتساب',
  bE: 'احجزوا زيارة', bH: 'احجزوا زيارة مجانية من المهندس.', bS: 'أخبرونا بالقليل، وسنردّ عليكم عبر واتساب لنتفق على موعد.',
  fName: 'الاسم', fPhone: 'رقم الموبايل', fPhoneH: 'سنراسلكم على واتساب.', fUnit: 'كود الوحدة', fUnitH: 'مثل \u2066D9A-31\u2069. للفيلات: مثل \u206680C\u2069.',
  fService: 'ما الذي تحتاجونه؟', fDay: 'اليوم المفضّل', fDayH: 'نتفق معكم على الساعة.',
  send: 'أرسلوا الحجز',
  fWa: 'راسلونا على واتساب', fTag: 'استوديو منزلي بقيادة مهندس معماري · دستركت فايف، القاهرة الجديدة',
  copy: '© 2026 أوربانيا', fSister: 'علامة شقيقة لبيانكو',
};
// Strings built in code
const T = {
  en: {
    title: 'Urbania | Home studio, District 5', sending: 'Sending…',
    unitAs: (u) => `We'll save it as ${u}.`, unitCheck: (u) => `We'll save it as ${u}. We'll check it with you.`,
    dH: (c) => `Booked. Your code is <bdi>${c}</bdi>.`,
    dS: 'WhatsApp should open with your details. Send the message, add a photo of the space if you have one, and we\'ll reply there.',
    dSnoWa: 'We have your details. We\'ll message you on WhatsApp to agree a time. You can send us a photo of the space there.',
    dWa: 'Open WhatsApp', dAgain: 'Book another visit',
    svc: { carpentry: 'Carpentry', finishing: 'Renovation & finishing', landscaping: 'Landscaping', pools: 'Pools & fountains' },
    waHello: 'Hello Urbania',
    wa: (b) => [`Hello Urbania. I booked a free architect visit.`, '', `Code: ${b.code}`, `Name: ${b.name}`, `Unit: ${b.unit}`, `Service: ${b.service}`, `Preferred day: ${b.day}`].join('\n'),
    needName: 'Please add your name', needPhone: 'Please add a mobile number, like 010 1234 5678', needUnit: 'Please add your unit code, like D9A-31',
    needSvc: 'Please pick what you need', needDay: 'Please pick a day',
    netErr: 'We couldn\'t send it. Check your connection and try again.',
  },
  ar: {
    title: 'أوربانيا | استوديو منزلي، دستركت فايف', sending: 'جارٍ الإرسال…',
    unitAs: (u) => `سنحفظها هكذا: \u2066${u}\u2069`, unitCheck: (u) => `سنحفظها هكذا: \u2066${u}\u2069، وسنتأكد منها معكم.`,
    dH: (c) => `تم الحجز. كود الحجز <bdi>${c}</bdi>.`,
    dS: 'سيفتح واتساب ببياناتكم. أرسلوا الرسالة، وأضيفوا صورة للمكان إن وُجدت، وسنردّ عليكم هناك.',
    dSnoWa: 'وصلتنا بياناتكم، وسنراسلكم على واتساب لنتفق على موعد. يمكنكم إرسال صورة للمكان هناك.',
    dWa: 'افتحوا واتساب', dAgain: 'احجزوا زيارة أخرى',
    svc: { carpentry: 'النجارة', finishing: 'التجديد والتشطيبات', landscaping: 'تنسيق الحدائق', pools: 'حمامات السباحة والنوافير' },
    waHello: 'مرحبًا أوربانيا',
    wa: (b) => ['مرحبًا أوربانيا. حجزت زيارة مجانية من المهندس.', '', `كود الحجز: ${b.code}`, `الاسم: ${b.name}`, `الوحدة: ${b.unit}`, `الخدمة: ${b.service}`, `اليوم المفضّل: ${b.day}`].join('\n'),
    needName: 'من فضلكم اكتبوا الاسم', needPhone: 'من فضلكم اكتبوا رقم موبايل، مثل \u2066010 1234 5678\u2069', needUnit: 'من فضلكم اكتبوا كود الوحدة، مثل \u2066D9A-31\u2069',
    needSvc: 'من فضلكم اختاروا ما تحتاجونه', needDay: 'من فضلكم اختاروا يومًا',
    netErr: 'لم نتمكن من الإرسال. تأكدوا من الاتصال وحاولوا مرة أخرى.',
  },
};
// Server messages → the visitor's language
const ERR = {
  'Please add your name': 'needName', 'Please add a mobile number, like 010 1234 5678': 'needPhone', 'Please add your unit code, like D9A-31': 'needUnit',
  'Please pick what you need': 'needSvc', 'Please pick a day': 'needDay',
};
const ERR_AR = { 'Too many bookings from this phone. Please message us on WhatsApp.': 'حجوزات كثيرة من هذا الهاتف. راسلونا على واتساب من فضلكم.', 'Something went wrong. Please try again.': 'حدث خطأ. حاولوا مرة أخرى من فضلكم.',
  'We couldn\'t send your booking. Please try again in a minute.': 'لم نتمكن من إرسال الحجز. حاولوا مرة أخرى بعد دقيقة من فضلكم.' };

// Before/after photos: put the files in assets/gallery and add a line per job, newest first, e.g.
// { before: 'kitchen-d9a-before.jpg', after: 'kitchen-d9a-after.jpg' },
const GALLERY = [];

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const EN = {}; document.querySelectorAll('[data-t]').forEach((el) => { if (!(el.dataset.t in EN)) EN[el.dataset.t] = el.textContent; });
let lang = document.documentElement.lang === 'ar' ? 'ar' : 'en';
let cfg = { whatsapp: null, days: [] };
let day = null;
const loc = () => (lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB'); // Latin digits in Arabic too
const dayDate = (iso) => new Date(iso + 'T12:00:00Z');
const fmt = (iso, o) => new Intl.DateTimeFormat(loc(), { timeZone: 'UTC', ...o }).format(dayDate(iso));
const longDay = (iso) => fmt(iso, { weekday: 'long', day: 'numeric', month: 'long' });
const waLink = (text) => `https://wa.me/${cfg.whatsapp}?text=${encodeURIComponent(text)}`;

function applyLang() {
  const d = document.documentElement; d.lang = lang; d.dir = lang === 'ar' ? 'rtl' : 'ltr';
  try { localStorage.setItem('urbania_lang', lang); } catch {}
  document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = (lang === 'ar' ? AR : EN)[el.dataset.t] ?? EN[el.dataset.t]; });
  document.title = T[lang].title;
  const b = $('lng'); b.classList.toggle('en', lang === 'ar'); b.firstElementChild.textContent = lang === 'ar' ? 'EN' : 'ع'; b.setAttribute('aria-label', lang === 'ar' ? 'English' : 'العربية');
  renderGallery(); renderDays(); renderWa(); unitPreview(true);
  if (done) renderDone(done);
}
$('lng').onclick = () => { lang = lang === 'ar' ? 'en' : 'ar'; applyLang(); };

// ---------- config-driven parts ----------
function renderWa() {
  document.querySelectorAll('[data-wa]').forEach((a) => { a.hidden = !cfg.whatsapp; if (cfg.whatsapp) a.href = waLink(T[lang].waHello); });
}
function renderGallery() {
  const g = GALLERY.map((p) => ({ before_url: 'assets/gallery/' + p.before, after_url: 'assets/gallery/' + p.after }));
  if (!g.length) return;
  const L = lang === 'ar' ? AR : EN;
  $('pairs').innerHTML = g.map((p) => `<figure class="pair"><div class="ba"><span class="im"><img src="${esc(p.before_url)}" alt="${esc(L.before)}" loading="lazy"><i>${esc(L.before)}</i></span><span class="im"><img src="${esc(p.after_url)}" alt="${esc(L.after)}" loading="lazy"><i>${esc(L.after)}</i></span></div></figure>`).join('');
  $('gnote').hidden = true;
}
function renderDays() {
  const box = $('days'); if (!cfg.days.length) return;
  box.innerHTML = cfg.days.map((d) => `<button type="button" class="day" role="radio" aria-checked="${d === day}" data-day="${d}" aria-label="${esc(longDay(d))}"><span>${esc(fmt(d, { weekday: 'short' }))}</span><b>${esc(fmt(d, { day: 'numeric' }))}</b><span>${esc(fmt(d, { month: 'short' }))}</span></button>`).join('');
  box.querySelectorAll('.day').forEach((b) => { b.onclick = () => { day = b.dataset.day; box.querySelectorAll('.day').forEach((x) => x.setAttribute('aria-checked', String(x === b))); }; });
}

// ---------- unit preview: "We'll save it as D9A-31" ----------
let ut = 0, lastU = { typed: '', r: null };
function unitPreview(now) {
  const v = $('fUnit').value.trim(), h = $('unitHint');
  const show = (r) => { if (!r || !r.unit) { h.textContent = (lang === 'ar' ? AR : EN).fUnitH; h.className = ''; return; } h.textContent = r.known ? T[lang].unitAs(r.unit) : T[lang].unitCheck(r.unit); h.className = r.known ? 'ok' : ''; };
  if (!v) return show(null);
  if (now && lastU.typed === v) return show(lastU.r);
  clearTimeout(ut);
  ut = setTimeout(async () => { try { const r = await (await fetch(API + 'unit_preview?u=' + encodeURIComponent(v))).json(); lastU = { typed: v, r }; if ($('fUnit').value.trim() === v) show(r); } catch {} }, now ? 0 : 350);
}
$('fUnit').addEventListener('input', () => unitPreview(false));

// Service links in the cards pick the service in the form
document.querySelectorAll('[data-svc]').forEach((a) => a.addEventListener('click', () => { const r = document.querySelector(`input[name=service][value=${a.dataset.svc}]`); if (r) r.checked = true; }));

// ---------- send ----------
function setErr(m, field) {
  $('ferr').textContent = m || '';
  document.querySelectorAll('#bf [aria-invalid]').forEach((x) => x.removeAttribute('aria-invalid'));
  if (field) { field.setAttribute('aria-invalid', 'true'); field.focus({ preventScroll: false }); }
}
let done = null;
$('bf').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.target, t = T[lang], svc = f.service.value;
  if (!f.name.value.trim()) return setErr(t.needName, f.name);
  if (!/\d{8,}/.test(f.phone.value.replace(/[٠-٩]/g, (c) => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/[۰-۹]/g, (c) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).replace(/\D/g, ''))) return setErr(t.needPhone, f.phone);
  if (!f.unit_number.value.trim()) return setErr(t.needUnit, f.unit_number);
  if (!svc) { setErr(t.needSvc); $('svcOpts').scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
  if (!day) { setErr(t.needDay); $('days').scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
  setErr('');
  const btn = $('send'); btn.disabled = true; btn.firstElementChild.textContent = t.sending;
  try {
    const r = await fetch(API + 'bookings', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: f.name.value, phone: f.phone.value, unit_number: f.unit_number.value, service: svc, day, lang, website: f.website.value }) });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) { const k = ERR[data.error]; throw new Error(k ? T[lang][k] : (lang === 'ar' ? ERR_AR[data.error] : null) || data.error || t.netErr); }
    if (data.whatsapp) cfg.whatsapp = data.whatsapp;
    done = { code: data.code, name: f.name.value.trim(), unit: data.unit_number, service: svc, day: data.day };
    renderDone(done);
    $('book').scrollIntoView({ block: 'start' });
    if (cfg.whatsapp) location.href = waLink(T[lang].wa(waFields(done)));
  } catch (err) {
    setErr(err.message && err.message !== 'Failed to fetch' ? err.message : t.netErr);
  } finally { btn.disabled = false; btn.firstElementChild.textContent = (lang === 'ar' ? AR : EN).send; }
});
const waFields = (b) => ({ ...b, service: T[lang].svc[b.service], day: longDay(b.day) });
function renderDone(b) {
  const t = T[lang], box = $('formcard');
  box.classList.add('done'); box.classList.remove('formcard');
  box.innerHTML = `<span class="tick"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4 8-9"/></svg></span>
    <h3>${t.dH(esc(b.code))}</h3><p>${esc(cfg.whatsapp ? t.dS : t.dSnoWa)}</p>
    <div class="acts">${cfg.whatsapp ? `<a class="btn primary l" href="${esc(waLink(t.wa(waFields(b))))}">${esc(t.dWa)}</a>` : ''}<button type="button" class="tlink" id="again">${esc(t.dAgain)}</button></div>`;
  $('again').onclick = () => location.reload();
}

// ---------- mobile bottom bar ----------
(() => {
  const bar = $('bar'); if (!('IntersectionObserver' in window)) return;
  let heroVis = true, bookVis = false;
  const set = () => { bar.hidden = heroVis || bookVis; };
  new IntersectionObserver(([e]) => { heroVis = e.isIntersecting; set(); }).observe($('heroCta'));
  new IntersectionObserver(([e]) => { bookVis = e.isIntersecting; set(); }, { rootMargin: '0px 0px -30% 0px' }).observe($('book'));
})();

// ---------- start ----------
applyLang();
fetch(API + 'config').then((r) => r.json()).then((c) => { cfg = { ...cfg, ...c }; renderWa(); renderDays(); }).catch(() => {});
