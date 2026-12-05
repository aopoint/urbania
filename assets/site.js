// geturbania.com: one landing page. The HTML holds the English copy; Arabic (MSA) swaps in by data-t key (Bianco's landing pattern).
// Booking is a tap: WhatsApp (message written in the visitor's language) or a phone call, both straight to the architect.

// The architect's mobile, e.g. '01012345678'. Used for WhatsApp and calls.
const PHONE = '01111486664';

const AR = {
  nServices: 'الخدمات', nHow: 'كيف نعمل', nArch: 'المهندس', nPrice: 'الأسعار', nFaq: 'الأسئلة', navCta: 'احجزوا زيارة',
  hE: 'استوديو منزلي · دستركت فايف، القاهرة الجديدة',
  h1: 'كل ما يحتاجه بيتكم، بتصميم مهندس معماري.',
  lead: 'تجديد وتشطيبات ونجارة وحدائق وحمامات سباحة لبيوت دستركت فايف. يزوركم مهندس معماري خبير، ويرسم العمل، ويراجعه قبل أن تدفعوا.',
  ctaWa: 'احجزوا زيارة مجانية عبر واتساب', ctaCall: 'اتصلوا بالمهندس', d5only: 'لبيوت دستركت فايف فقط.', fine: 'الزيارة مجانية، ولا توقيع قبل أن تروا الرسم.',
  sE: 'ما نقوم به', sH: 'التجديد أولًا، ومهندس واحد على كل عمل.',
  s1: 'النجارة', s1d: 'مطابخ ودواليب وغرف ملابس مصمَّمة لمساحتكم. والإصلاحات الصغيرة أيضًا، مثل مفصّلة أو درج أو باب لا يُغلق جيدًا.',
  s2: 'التجديد والتشطيبات', s2d: 'تجديد كامل وتشطيبات، من حائط واحد حتى الشقة أو الفيلا كلها. يرسمه المهندس أولًا، وتنفّذه فرقه، ويراجعه قبل أن تدفعوا.',
  sMain: 'عملنا الأساسي', c1: 'دهانات', c2: 'جبس', c3: 'بلاط', c4: 'لمسات أخيرة', sBookRen: 'احجزوا زيارة للتجديد',
  s3: 'تنسيق الحدائق', s3d: 'تصميم حديقة يناسب مساحتكم، ثم عناية منتظمة بها إن أردتم.',
  s4: 'حمامات السباحة والنوافير', s4d: 'حمام سباحة أو نافورة، بتصميم يناسب حديقتكم، وتنفّذه فرقه.',
  sBook: 'احجزوا زيارة لهذا',
  hwE: 'كيف نعمل', hwH: 'من الزيارة الأولى حتى المراجعة الأخيرة.',
  st1: 'زيارة مجانية من المهندس', st1d: 'يأتي إلى بيتكم، ويرى المساحة، ويستمع إلى ما تريدونه.',
  st2: 'الرسم', st2d: 'تحصلون على رسم للعمل، مع الخامات والسعر.',
  st3: 'التوقيع والعربون', st3d: 'توقّعون على المواصفات، والعربون يحجز فريق العمل.',
  st4: 'الفريق ينفّذ', st4d: 'فريقه ينفّذ العمل، ونصوّره قبل وبعد.',
  st5: 'المهندس يعتمد العمل', st5d: 'يراجع العمل المنتهي مقارنةً بالرسم، ثم تدفعون الباقي.',
  aE: 'تعرّفوا على المهندس', aImg: 'المهندس أسامة عبد الوهاب', aName: 'أسامة عبد الوهاب', aH: 'كل عمل يمرّ عليه.', aTitle: 'مهندس معماري · خبرة تزيد على 50 عامًا', aGrad: 'خريج جامعة القاهرة 1970',
  aBio: 'يصمّم كل أعمال أوربانيا بنفسه، ويتابع الفريق في الموقع. لا نسلّم أي عمل قبل أن يراجعه مقارنةً بالرسم.',
  aP1: 'يصمّم كل عمل', aP2: 'يزور الموقع أثناء العمل', aP3: 'يعتمد العمل قبل أن تدفعوا',
  gE: 'قبل وبعد', gH: 'من أعمال فرقنا.', gEmpty: 'هنا ستظهر صور الأعمال المنتهية.', before: 'قبل', after: 'بعد',
  pE: 'كيف نسعّر', pH: 'تعرفون السعر قبل بدء أي عمل.',
  p1: 'زيارة المهندس مجانية.', p2: 'حيثما أمكن، تحصلون على سعر ثابت واحد للعمل، مكتوب مع الرسم.',
  p3: 'تدفعون عربونًا عند التوقيع، والباقي بعد أن يعتمد المهندس العمل.', p4: 'الإصلاحات الصغيرة والعناية بالحديقة بسعر لكل زيارة، بدون اشتراك.',
  fE: 'أسئلة', fH: 'من المفيد أن تعرفوا.',
  q1: 'أين تعملون؟', a1: 'في دستركت فايف بالقاهرة الجديدة فقط حاليًا. إن كان بيتكم في مكان آخر، لا نستطيع تنفيذ العمل حاليًا.',
  q2: 'هل الزيارة مجانية فعلًا؟', a2: 'نعم. لا تدفعون شيئًا ولا توقّعون على شيء في الزيارة.',
  q3: 'من ينفّذ العمل؟', a3: 'فرق المهندس نفسه. يصمّم العمل، ويزور الموقع أثناء التنفيذ، ويراجعه في النهاية.',
  q4: 'ماذا لو لم يكن شيء على ما يرام في النهاية؟', a4: 'يراجع المهندس العمل مقارنةً بالرسم قبل أن تدفعوا الباقي، وما لا يطابق الرسم يُصلَح أولًا.',
  q5: 'هل يمكنني حجز عمل صغير؟', a5: 'نعم. مفصّلة مفكوكة أو شرخ في الدهان، لا مشكلة. أخبرونا بما تحتاجونه عند الحجز.',
  q6: 'كيف أتواصل معكم؟', a6: 'عبر واتساب أو بالهاتف، وكلاهما يصل إلى المهندس مباشرة.',
  bE: 'احجزوا زيارة', bH: 'احجزوا زيارة مجانية من المهندس.', bS: 'راسلوا المهندس أو اتصلوا به مباشرة. أخبروه بما تحتاجونه، وكود الوحدة، واليوم المناسب لكم.',
  d5H: 'دستركت فايف فقط', d5P: 'نعمل حاليًا في دستركت فايف بالقاهرة الجديدة فقط. إن كان بيتكم في مكان آخر، لا نستطيع تنفيذ العمل حاليًا.',
  bWa: 'واتساب', bCall: 'اتصال', bNote: 'رسالة واتساب مكتوبة لكم. أضيفوا كود الوحدة واليوم، ثم أرسلوها.', fabWa: 'راسلوا المهندس على واتساب', fabCall: 'اتصلوا بالمهندس',
  fTag: 'استوديو منزلي بقيادة مهندس معماري · دستركت فايف، القاهرة الجديدة',
  copy: '© 2026 أوربانيا', fSister: 'علامة شقيقة لبيانكو',
};
// The WhatsApp message, in the visitor's language. `svc` is the service they tapped, if any.
const MSG = {
  en: (svc) => ['Hello, I\'d like to book a free architect visit for my home in District 5.', '', `What I need: ${svc || ''}`, 'My unit code: ', 'A day that suits me: '].join('\n'),
  ar: (svc) => ['مرحبًا، أودّ حجز زيارة مجانية من المهندس لبيتي في دستركت فايف.', '', `ما أحتاجه: ${svc || ''}`, 'كود الوحدة: ', 'يوم يناسبني: '].join('\n'),
};
const SVC = {
  en: { carpentry: 'Carpentry', finishing: 'Renovation & finishing', landscaping: 'Landscaping', pools: 'Pools & fountains' },
  ar: { carpentry: 'النجارة', finishing: 'التجديد والتشطيبات', landscaping: 'تنسيق الحدائق', pools: 'حمامات السباحة والنوافير' },
};
const TITLE = { en: 'Urbania | Home studio, District 5', ar: 'أوربانيا | استوديو منزلي، دستركت فايف' };

// Before/after photos: put the files in assets/gallery and add a line per job, newest first, e.g.
// { before: 'kitchen-d9a-before.jpg', after: 'kitchen-d9a-after.jpg' },
const GALLERY = [];

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const EN = {}; document.querySelectorAll('[data-t]').forEach((el) => { if (!(el.dataset.t in EN)) EN[el.dataset.t] = el.textContent; });
document.querySelectorAll('[data-tl]').forEach((el) => { EN[el.dataset.tl] = el.getAttribute('aria-label'); });
let lang = document.documentElement.lang === 'ar' ? 'ar' : 'en';

const digits = PHONE.replace(/\D/g, '');
const intl = /^0\d{10}$/.test(digits) ? '20' + digits.slice(1) : digits; // 010… → 2010…

function renderLinks() {
  document.querySelectorAll('[data-wa]').forEach((a) => {
    if (!intl) { a.removeAttribute('target'); return; } // no number yet: the buttons lead to the booking section
    a.href = `https://wa.me/${intl}?text=${encodeURIComponent(MSG[lang](SVC[lang][a.dataset.svc]))}`;
  });
  document.querySelectorAll('[data-call]').forEach((a) => { if (intl) { a.href = 'tel:+' + intl; a.removeAttribute('target'); } });
}

function applyLang() {
  const d = document.documentElement; d.lang = lang; d.dir = lang === 'ar' ? 'rtl' : 'ltr';
  try { localStorage.setItem('urbania_lang', lang); } catch {}
  document.querySelectorAll('[data-t]').forEach((el) => { el.textContent = (lang === 'ar' ? AR : EN)[el.dataset.t] ?? EN[el.dataset.t]; });
  document.querySelectorAll('[data-tl]').forEach((el) => { el.setAttribute('aria-label', (lang === 'ar' ? AR : EN)[el.dataset.tl] ?? EN[el.dataset.tl]); });
  document.title = TITLE[lang];
  const b = $('lng'); b.classList.toggle('en', lang === 'ar'); b.firstElementChild.textContent = lang === 'ar' ? 'EN' : 'ع'; b.setAttribute('aria-label', lang === 'ar' ? 'English' : 'العربية');
  renderGallery(); renderLinks();
}
$('lng').onclick = () => { lang = lang === 'ar' ? 'en' : 'ar'; applyLang(); };

function renderGallery() {
  if (!GALLERY.length) return;
  const L = lang === 'ar' ? AR : EN;
  $('pairs').innerHTML = GALLERY.map((p) => `<figure class="pair"><div class="ba"><span class="im"><img src="assets/gallery/${esc(p.before)}" alt="${esc(L.before)}" loading="lazy"><i>${esc(L.before)}</i></span><span class="im"><img src="assets/gallery/${esc(p.after)}" alt="${esc(L.after)}" loading="lazy"><i>${esc(L.after)}</i></span></div></figure>`).join('');
  $('gnote').hidden = true;
}

// ---------- phone: floating WhatsApp + Call buttons, shown once the hero buttons scroll away, hidden at the booking section ----------
(() => {
  const bar = $('bar'); if (!('IntersectionObserver' in window)) return;
  let heroVis = true, bookVis = false;
  const set = () => { bar.hidden = heroVis || bookVis; };
  new IntersectionObserver(([e]) => { heroVis = e.isIntersecting; set(); }).observe($('heroCta'));
  new IntersectionObserver(([e]) => { bookVis = e.isIntersecting; set(); }, { rootMargin: '0px 0px -30% 0px' }).observe($('book'));
})();

applyLang();
