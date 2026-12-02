{
/* ================= utilitare ================= */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const S = window.SITE;
const PAGE = document.body.dataset.page;
const PRODUCT = document.body.dataset.product || '';
const asset = p => S.base + p;
const plink = id => S.productLink.replace('{id}', id);
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
async function api(path, body, method) {
  const r = await fetch(S.base + 'api/' + path, body ? { method: method || 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {});
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || 'A apărut o eroare.');
  return d;
}
const toast = (msg) => { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('on'), 2600); };
const stars = n => '★'.repeat(Math.round(n)) + '☆'.repeat(5 - Math.round(n));
const fmtDate = t => new Date(t).toLocaleDateString('ro-RO', { day: 'numeric', month: 'long', year: 'numeric' });
const qs = new URLSearchParams(location.search);

/* ================= tracking ================= */
let vid = store.get('pv_vid');
if (!vid) { vid = Math.random().toString(36).slice(2) + Date.now().toString(36); store.set('pv_vid', vid); }
const track = (type, extra = {}) => api('track', { vid, type, page: PAGE, product: PRODUCT, ref: document.referrer, ...extra }).catch(() => {});
track('pageview');
if (PRODUCT) track('product');
setInterval(() => { if (!document.hidden) track('heartbeat'); }, 15000);
document.addEventListener('click', e => {
  const h = document.documentElement.scrollHeight;
  track('click', { x: (e.pageX / document.documentElement.clientWidth) * 100, y: e.pageY, h });
}, { capture: true, passive: true });
window.addEventListener('error', e => api('error', { msg: e.message, src: e.filename, line: e.lineno, page: PAGE }).catch(() => {}));

/* ================= date ================= */
const productsP = api('products');
const configP = api('config');
let PRODUCTS = [];

/* ================= header, temă, meniu ================= */
$('#year').textContent = new Date().getFullYear();
const burger = $('.burger');
burger.onclick = () => { const o = document.body.classList.toggle('menu-open'); burger.setAttribute('aria-expanded', o); };
$('#themeToggle').onclick = () => {
  const t = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
  document.documentElement.dataset.theme = t; store.set('pv_theme', t); try { localStorage.setItem('pv_theme', t); } catch {}
};
const nav = $('#nav');
let lastY = 0;
window.addEventListener('scroll', () => {
  const y = scrollY;
  nav.classList.toggle('scrolled', y > 10);
  $('#toTop').classList.toggle('on', y > 700);
  lastY = y;
}, { passive: true });
$('#toTop').onclick = () => scrollTo({ top: 0, behavior: 'smooth' });

/* ================= favorite & recente & comparare ================= */
let favs = store.get('pv_favs', []);
const paintFavs = () => {
  const c = $('#favCount'); c.textContent = favs.length; c.hidden = !favs.length;
  $$('[data-fav]').forEach(b => { const on = favs.includes(b.dataset.fav); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
};
function toggleFav(id) {
  const on = !favs.includes(id);
  favs = on ? [...favs, id] : favs.filter(x => x !== id);
  store.set('pv_favs', favs); paintFavs();
  if (on) { track('wishlist', { product: id }); toast('Adăugat la favorite ♥'); } else toast('Scos din favorite');
  if (PAGE === 'favorite') initFavorite();
}
let compare = store.get('pv_compare', []);
const paintCompare = () => {
  $('#compareBar').hidden = compare.length < 1;
  $('#compareN').textContent = compare.length;
  $$('[data-compare]').forEach(b => b.classList.toggle('on', compare.includes(b.dataset.compare)));
};
function toggleCompare(id) {
  if (compare.includes(id)) compare = compare.filter(x => x !== id);
  else { if (compare.length >= 4) return toast('Poți compara maxim 4 buchete'); compare.push(id); track('compare', { product: id }); }
  store.set('pv_compare', compare); paintCompare();
}
$('#compareClear').onclick = () => { compare = []; store.set('pv_compare', compare); paintCompare(); };
$('#compareGo').onclick = () => openCompare(compare);
function openCompare(ids) {
  const ps = ids.map(id => PRODUCTS.find(p => p.id === id)).filter(Boolean);
  if (ps.length < 2) return toast('Alege cel puțin 2 buchete de comparat');
  const rows = [['', p => `<a href="${plink(p.id)}"><img src="${asset(p.images[0])}" alt=""><b>${esc(p.name)}</b></a>`], ['Mărime', p => esc(p.size)], ['Culori', p => esc(p.colors.join(', '))],
    ['Ambalaj', p => esc(p.wrap)], ['Decorațiuni', p => esc(p.accessories.join(', '))], ['Stil', p => esc(p.style.join(', '))], ['Ocazii', p => esc(p.occasions.join(', '))],
    ['Nota clienților', p => p.rating ? `${stars(p.rating)} ${p.rating}` : '—'], ['Preț', p => esc(p.price || 'La cerere')], ['', p => `<a class="btn btn-sm" href="${S.links.oferta}?produs=${p.id}">Cere ofertă</a>`]];
  $('#compareModal .compare-table').innerHTML = `<div class="ct" style="--n:${ps.length}">${rows.map(([l, f]) => `<div class="ct-l">${l}</div>${ps.map(p => `<div>${f(p)}</div>`).join('')}`).join('')}</div>`;
  openModal('#compareModal');
}
const recentAdd = id => { let r = store.get('pv_recent', []).filter(x => x !== id); r.unshift(id); store.set('pv_recent', r.slice(0, 8)); };

/* ================= modale, lightbox ================= */
function openModal(sel) { const m = $(sel); m.hidden = false; document.body.classList.add('noscroll'); $('.modal-x', m).focus(); }
function closeModal(m) { m.hidden = true; if (!$$('.modal:not([hidden])').length) document.body.classList.remove('noscroll'); }
$$('.modal').forEach(m => { m.onclick = e => { if (e.target === m || e.target.closest('.modal-x')) closeModal(m); }; });
const lb = $('#lightbox'); let lbList = [], lbI = 0;
function openLb(list, i) { lbList = list; lbI = i; $('img', lb).src = list[i]; lb.hidden = false; document.body.classList.add('noscroll'); }
const closeLb = () => { lb.hidden = true; document.body.classList.remove('noscroll'); };
const lbStep = d => { lbI = (lbI + d + lbList.length) % lbList.length; $('img', lb).src = lbList[lbI]; };
$('.lb-close', lb).onclick = closeLb; $('.lb-prev', lb).onclick = () => lbStep(-1); $('.lb-next', lb).onclick = () => lbStep(1);
lb.onclick = e => { if (e.target === lb) closeLb(); };
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (!lb.hidden) closeLb(); $$('.modal:not([hidden])').forEach(closeModal); closeSearch(); }
  if (!lb.hidden && e.key === 'ArrowLeft') lbStep(-1);
  if (!lb.hidden && e.key === 'ArrowRight') lbStep(1);
});

/* ================= carduri produs ================= */
const HEART = '<svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.8 4.5c2.1 0 3.6 1.2 5.2 3 1.6-1.8 3.1-3 5.2-3 3.8 0 5.9 3.9 4.4 7.3C19.5 16.4 12 21 12 21z"/></svg>';
function card(p) {
  return `<article class="product reveal">
    <div class="p-img"><a href="${plink(p.id)}" aria-label="${esc(p.name)}"><img src="${asset(p.images[0])}" alt="${esc(p.name)} – buchet trandafiri de săpun" loading="lazy" width="400" height="500"></a>
      <div class="p-tags">${p.badges.map(b => `<span>${esc(b)}</span>`).join('')}</div>
      <button class="p-fav" data-fav="${p.id}" aria-label="Favorite">${HEART}</button>
      <button class="p-qv" data-qv="${p.id}">Vezi rapid</button>
    </div>
    <div class="p-body">
      <h3><a href="${plink(p.id)}">${esc(p.name)}</a></h3>
      ${p.rating ? `<div class="p-rating"><span>${stars(p.rating)}</span> ${p.rating} (${p.reviewCount})</div>` : ''}
      <p>${esc(p.short)}</p>
      <div class="p-meta"><span>${esc(p.size)}</span>${p.colors.map(c => `<span>${esc(c)}</span>`).join('')}</div>
      <div class="p-actions"><a class="btn btn-sm" href="${S.links.oferta}?produs=${p.id}">Cere ofertă</a><button class="link" data-compare="${p.id}">⇄ Compară</button></div>
    </div></article>`;
}
function renderGrid(el, list) {
  el.innerHTML = list.map(card).join('');
  paintFavs(); paintCompare(); observeReveal();
}
document.addEventListener('click', e => {
  const f = e.target.closest('[data-fav]'); if (f) { e.preventDefault(); toggleFav(f.dataset.fav); return; }
  const c = e.target.closest('[data-compare]'); if (c) { e.preventDefault(); toggleCompare(c.dataset.compare); return; }
  const q = e.target.closest('[data-qv]'); if (q) { e.preventDefault(); quickView(q.dataset.qv); }
});
function quickView(id) {
  const p = PRODUCTS.find(x => x.id === id); if (!p) return;
  $('#quickView .qv-body').innerHTML = `<div class="qv-img"><img src="${asset(p.images[0])}" alt="${esc(p.name)}"></div>
    <div class="qv-info"><p class="eyebrow">${esc(p.style.join(' · '))}</p><h3>${esc(p.name)}</h3>${p.rating ? `<div class="p-rating"><span>${stars(p.rating)}</span> ${p.rating}</div>` : ''}
    <p>${esc(p.description)}</p><ul class="benefits">${p.benefits.map(b => `<li>${esc(b)}</li>`).join('')}</ul>
    <div class="pp-actions"><a class="btn btn-sm" href="${S.links.oferta}?produs=${p.id}">Cere ofertă</a><a class="btn btn-sm btn-ghost" href="${plink(p.id)}">Toate detaliile →</a><button class="btn btn-sm btn-ghost fav-btn" data-fav="${p.id}">${HEART}</button></div></div>`;
  $('#quickView .qv-img img').onclick = () => openLb(p.images.map(asset), 0);
  paintFavs(); openModal('#quickView');
}
function renderRecent() {
  const wrap = $('#recentWrap'); if (!wrap) return;
  const ids = store.get('pv_recent', []).filter(id => id !== PRODUCT);
  const list = ids.map(id => PRODUCTS.find(p => p.id === id)).filter(Boolean).slice(0, 4);
  if (!list.length) return;
  wrap.hidden = false; renderGrid($('#recentGrid'), list);
}

/* ================= reveal / skeleton ================= */
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const revealObs = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); revealObs.unobserve(e.target); } }), { threshold: 0.08 });
function observeReveal() { $$('.reveal:not(.in)').forEach(el => reduce ? el.classList.add('in') : revealObs.observe(el)); }
$$('.head, .card, .about-text, .about-img, .social, .split > *').forEach(el => el.classList.add('reveal'));
observeReveal();

/* ================= căutare cu autocomplete ================= */
const so = $('#searchOverlay'), si = $('#searchInput'), sr = $('#searchResults');
const PAGES = [['Catalog de culori', S.links.culori, 'culori nuante rosu roz alb mov albastru'], ['Ghid de cadouri (quiz)', S.links.cadouri, 'cadou idee quiz recomandare'], ['Recenzii', S.links.recenzii, 'pareri recenzii review'], ['Cere ofertă', S.links.oferta, 'pret comanda oferta cost'], ['Contact', S.links.contact, 'contact instagram tiktok facebook telefon'], ['Despre noi', S.links.despre, 'despre petalchemy']];
let COLORS = [];
function openSearch() { so.hidden = false; document.body.classList.add('noscroll'); si.focus(); doSearch(); }
function closeSearch() { if (so.hidden) return; so.hidden = true; document.body.classList.remove('noscroll'); }
$('#searchOpen').onclick = openSearch;
$('#searchClose').onclick = closeSearch;
so.onclick = e => { if (e.target === so) closeSearch(); };
document.addEventListener('keydown', e => { if (e.key === '/' && !/input|textarea|select/i.test(document.activeElement.tagName)) { e.preventDefault(); openSearch(); } });
const N = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
let searchT;
function doSearch() {
  const q = N(si.value.trim());
  if (!q) { sr.innerHTML = `<p class="muted">Populare: ${['roșu', 'ursuleț', 'mesaj personalizat', 'roz', 'cadou mama'].map(t => `<button class="chip sm" data-q="${t}">${t}</button>`).join(' ')}</p>`; return; }
  const words = q.split(/\s+/);
  const match = h => words.every(w => N(h).includes(w));
  const ps = PRODUCTS.filter(p => match([p.name, p.short, p.colors, p.occasions, p.style, p.accessories, p.forWho, p.wrap].flat().join(' ')));
  const cs = COLORS.filter(c => match(c.name + ' ' + (c.family || '') + (c.type === 'bicolor' ? ' bicolor doua culori' : ''))).slice(0, 12);
  const pg = PAGES.filter(([t, , k]) => match(t + ' ' + k));
  sr.innerHTML = (ps.length ? `<h4>Buchete</h4>${ps.map(p => `<a class="sr-item" href="${plink(p.id)}"><img src="${asset(p.images[0])}" alt=""><span><b>${esc(p.name)}</b><small>${esc(p.short)}</small></span></a>`).join('')}` : '')
    + (cs.length ? `<h4>Culori</h4><div class="sr-colors">${cs.map(c => `<a href="${S.links.culori}#${encodeURIComponent(c.name)}"><i style="background:${c.hex}"></i>${esc(c.name)}</a>`).join('')}</div>` : '')
    + (pg.length ? `<h4>Pagini</h4>${pg.map(([t, h]) => `<a class="sr-page" href="${h}">${t} →</a>`).join('')}` : '')
    || `<p class="muted">Nu am găsit „${esc(si.value)}”. Încearcă butonul de mai jos – AI-ul înțelege și descrieri.</p>`;
  clearTimeout(searchT); searchT = setTimeout(() => track('search', { q: si.value.trim(), n: ps.length + cs.length }), 900);
}
si.oninput = doSearch;
sr.onclick = e => { const b = e.target.closest('[data-q]'); if (b) { si.value = b.dataset.q; doSearch(); } };
$('#aiFind').onclick = async () => {
  if (!si.value.trim()) { si.focus(); si.placeholder = 'ex: ceva delicat pentru mama, în roz'; return; }
  sr.innerHTML = '<p class="muted">✨ Caut...</p>';
  try {
    const d = await api('finder', { q: si.value }); track('finder', { q: si.value, n: d.ids.length });
    sr.innerHTML = `<p class="ai-note">${esc(d.note)}</p>` + d.ids.map(id => PRODUCTS.find(p => p.id === id)).filter(Boolean).map(p => `<a class="sr-item" href="${plink(p.id)}"><img src="${asset(p.images[0])}" alt=""><span><b>${esc(p.name)}</b><small>${esc(p.short)}</small></span></a>`).join('');
  } catch (err) { sr.innerHTML = `<p class="muted">${esc(err.message)}</p>`; }
};

/* ================= promo, popup, contact rapid ================= */
configP.then(cfg => {
  if (cfg.promo) {
    const bar = $('#promoBar'); bar.hidden = false;
    const tick = () => {
      let t = esc(cfg.promo.text);
      if (cfg.promo.end) { const ms = new Date(cfg.promo.end) - Date.now(); if (ms <= 0) { bar.hidden = true; return; } const d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60; t += ` <b>· mai sunt ${d ? d + 'z ' : ''}${h}h ${m}m</b>`; }
      bar.innerHTML = t + ` <a href="${S.links.oferta}">Cere ofertă →</a>`;
    };
    tick(); setInterval(tick, 30000);
  }
  const qc = $('#quickContact');
  if (cfg.whatsapp) qc.innerHTML += `<a class="qc wa" href="https://wa.me/${cfg.whatsapp.replace(/\D/g, '')}" target="_blank" rel="noopener" aria-label="WhatsApp"><svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 00-8.6 15.1L2 22l5-1.3A10 10 0 1012 2z"/></svg></a>`;
  if (cfg.phone) qc.innerHTML += `<a class="qc ph" href="tel:${cfg.phone.replace(/\s/g, '')}" aria-label="Sună-ne"><svg viewBox="0 0 24 24"><path d="M6.6 10.8a15.1 15.1 0 006.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 013 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z"/></svg></a>`;
  const ce = $('#contactExtra');
  if (ce && cfg.phone) ce.outerHTML = `<a class="social ph" href="tel:${cfg.phone.replace(/\s/g, '')}"><svg viewBox="0 0 24 24"><path d="M6.6 10.8a15.1 15.1 0 006.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 013 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z"/></svg><span><b>Telefon</b>${esc(cfg.phone)}</span></a>`;
  if (cfg.popup && !['oferta', 'favorite'].includes(PAGE) && !(store.get('pv_popup', 0) > Date.now())) {
    $('#popupTitle').textContent = cfg.popup.title; $('#popupText').textContent = cfg.popup.text;
    let shown = false;
    const show = () => { if (shown || !$$('.modal:not([hidden])').length === false) return; shown = true; store.set('pv_popup', Date.now() + 7 * 864e5); openModal('#popup'); track('popup'); };
    setTimeout(show, 40000);
    if (cfg.popup.exitIntent) document.addEventListener('mouseout', e => { if (!e.relatedTarget && e.clientY < 5) show(); });
  }
});
$('#popupForm').onsubmit = async e => {
  e.preventDefault(); const f = e.target, msg = $('.form-msg', f);
  try { await api('subscribe', { contact: f.contact.value, source: 'popup' }); msg.className = 'form-msg ok'; msg.textContent = 'Mulțumim! 🌸 Te anunțăm de noutăți.'; setTimeout(() => closeModal($('#popup')), 1800); }
  catch (err) { msg.className = 'form-msg err'; msg.textContent = err.message; }
};

/* ================= chatbot (cu predare la om) ================= */
const chat = $('#chat'), body = $('#chatBody');
let sid = store.get('pv_chat');
const SOC_ICON = { ig: 'Instagram', tt: 'TikTok', fb: 'Facebook', wa: 'WhatsApp' };
function addMsg(text, who, links) {
  const d = document.createElement('div'); d.className = 'msg ' + who; d.textContent = text;
  if (links && links.length) {
    const box = document.createElement('div'); box.className = 'msg-links';
    box.innerHTML = links.map(l => `<a class="ml ${esc(l.icon)}" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(SOC_ICON[l.icon] || l.label)} →</a>`).join('');
    d.appendChild(box);
  }
  body.appendChild(d); body.scrollTop = body.scrollHeight; return d;
}
function openChat() {
  chat.hidden = false;
  if (!body.children.length) addMsg('Bună! 🌸 Sunt asistentul Petals.vivi. Te ajut cu buchete, culori, personalizare sau comenzi. Dacă vrei să vorbești cu un om, spune-mi.', 'bot');
  $('#chatForm input').focus();
}
$('#chatFab').onclick = () => chat.hidden ? openChat() : (chat.hidden = true);
$('.chat-x').onclick = () => chat.hidden = true;
async function send(text, ctx) {
  text = text.trim(); if (!text) return;
  addMsg(text, 'me'); $('#chatQuick').style.display = 'none';
  const t = addMsg('', 'bot'); t.innerHTML = '<span class="typing"><span></span><span></span><span></span></span>';
  try {
    const d = await api('chat', { sid, message: text, page: PAGE, product: PRODUCT });
    sid = d.sid; store.set('pv_chat', sid); t.remove(); addMsg(d.reply, 'bot', d.links);
  } catch (err) { t.textContent = err.message; }
}
$('#chatForm').onsubmit = e => { e.preventDefault(); const i = $('input', e.target); send(i.value); i.value = ''; };
$$('#chatQuick button').forEach(b => b.onclick = () => send(b.textContent));

/* ================= recenzii (comune) ================= */
function reviewHtml(r) {
  const p = PRODUCTS.find(x => x.id === r.product);
  return `<div class="review reveal"><div class="stars">${stars(r.rating)}</div>
    ${r.photo ? `<img class="rv-photo" src="${r.photo}" alt="Poză de la ${esc(r.name)}" loading="lazy">` : ''}
    <p>„${esc(r.text)}”</p>
    ${r.ratings && Object.keys(r.ratings).length ? `<div class="rv-sub">${Object.entries(r.ratings).map(([k, v]) => `<span>${k}: ${'★'.repeat(v)}</span>`).join('')}</div>` : ''}
    <b>${esc(r.name)}</b>${r.verified ? ' <span class="verified">✓ Client verificat</span>' : ''}<small>${p ? `<a href="${plink(p.id)}">${esc(p.name)}</a> · ` : ''}${fmtDate(r.createdAt)}</small></div>`;
}
document.addEventListener('click', e => { const im = e.target.closest('.rv-photo'); if (im) openLb([im.src], 0); });

/* ================= pagini ================= */
const inits = {
  acasa() {
    const imgs = $$('#heroSlider img'), dots = $('#heroSlider .dots'); let i = 0;
    imgs.forEach((_, k) => { const b = document.createElement('button'); b.setAttribute('aria-label', 'Slide ' + (k + 1)); b.onclick = () => go(k); dots.appendChild(b); });
    const go = k => { imgs[i].classList.remove('active'); dots.children[i].classList.remove('on'); i = k; imgs[i].classList.add('active'); dots.children[i].classList.add('on'); };
    go(0); if (!reduce) setInterval(() => go((i + 1) % imgs.length), 4500);
    $$('.marquee img').forEach((im, k, all) => im.onclick = () => openLb(all.slice(0, all.length / 2).map(x => x.src), k % (all.length / 2)));
    renderGrid($('#featuredGrid'), PRODUCTS.filter(p => p.featured).slice(0, 3).concat(PRODUCTS.filter(p => !p.featured)).slice(0, 3));
    api('reviews').then(list => { $('#homeReviews').innerHTML = list.length ? list.slice(0, 3).map(reviewHtml).join('') : '<p class="empty">Fii primul care lasă o recenzie! 🌸</p>'; observeReveal(); });
    renderRecent();
  },

  catalog() {
    renderGrid($('#catalogGrid'), [...PRODUCTS].sort((a, b) => b.featured - a.featured));
    renderRecent();
  },

  produs() {
    const p = PRODUCTS.find(x => x.id === PRODUCT); if (!p) return;
    recentAdd(p.id);
    const imgs = p.images.map(asset);
    $('#ppMain').onclick = () => openLb(imgs, Math.max(0, imgs.indexOf($('#ppMain').getAttribute('src'))));
    $$('.pp-thumbs button').forEach(b => b.onclick = () => { $('#ppMain').src = b.dataset.src; $$('.pp-thumbs button').forEach(x => x.classList.toggle('on', x === b)); });
    $('#ppRating').innerHTML = p.rating ? `<span class="stars">${stars(p.rating)}</span> ${p.rating} · <a href="#ppReviews">${p.reviewCount} recenzii</a>` : '<span class="muted">Încă nu are recenzii</span>';
    const addons = new Set();
    $$('#addons .chip').forEach(c => c.onclick = () => { const a = c.dataset.addon; addons.has(a) ? addons.delete(a) : addons.add(a); c.classList.toggle('on');
      $('#ppOrder').href = `${S.links.oferta}?produs=${p.id}${addons.size ? '&extra=' + encodeURIComponent([...addons].join('|')) : ''}`; });
    $('#askAi').onclick = () => { openChat(); send(`Spune-mi mai multe despre buchetul ${p.name}`); };
    api('reviews?product=' + p.id).then(list => { $('#ppReviews').innerHTML = list.length ? list.map(reviewHtml).join('') : '<p class="muted">Fii primul care lasă o recenzie pentru acest buchet.</p>'; observeReveal(); });
    const loadQa = () => api('questions?product=' + p.id).then(list => { $('#ppQa').innerHTML = list.length ? list.map(q => `<div class="qa"><b>Î: ${esc(q.question)}</b><p>R: ${esc(q.answer)}</p><small>${esc(q.name)} · ${fmtDate(q.createdAt)}</small></div>`).join('') : '<p class="muted">Nicio întrebare încă.</p>'; });
    loadQa();
    $('#qaForm').onsubmit = async e => {
      e.preventDefault(); const f = e.target, msg = $('.form-msg', f);
      try { await api('questions', { product: p.id, name: f.name.value, question: f.question.value }); f.reset(); msg.className = 'form-msg ok'; msg.textContent = 'Mulțumim! Răspundem în curând aici.'; }
      catch (err) { msg.className = 'form-msg err'; msg.textContent = err.message; }
    };
    const sim = PRODUCTS.filter(x => x.id !== p.id).map(x => ({ x, s: x.style.filter(s => p.style.includes(s)).length * 2 + x.colors.filter(c => p.colors.includes(c)).length + x.occasions.filter(o => p.occasions.includes(o)).length * 0.5 }))
      .sort((a, b) => b.s - a.s).map(o => o.x);
    renderGrid($('#similarGrid'), sim.slice(0, 3));
    const order = { Mic: 1, Mediu: 2, Mare: 3 };
    const bigger = sim.find(x => order[x.size] > order[p.size] && x.style.some(s => p.style.includes(s)));
    const smaller = sim.find(x => order[x.size] < order[p.size] && x.style.some(s => p.style.includes(s)));
    $('#altRow').innerHTML = [bigger && `<a class="alt card" href="${plink(bigger.id)}"><span class="eyebrow">⬆ Upgrade recomandat</span><b>${esc(bigger.name)}</b><small>Variantă mai mare, în același stil</small></a>`,
      smaller && `<a class="alt card" href="${plink(smaller.id)}"><span class="eyebrow">⬇ Variantă mai mică</span><b>${esc(smaller.name)}</b><small>Același stil, mai compact</small></a>`].filter(Boolean).join('');
    paintFavs(); paintCompare(); renderRecent();
  },

  culori() {
    const tabs = $$('.pal-tab'), panels = $$('.pal-panel');
    const showTab = t => { tabs.forEach(b => { const on = b.dataset.tab === t; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); }); panels.forEach(p => p.hidden = p.dataset.panel !== t); };
    tabs.forEach(b => b.onclick = () => { showTab(b.dataset.tab); history.replaceState(null, '', b.dataset.tab === 'trandafiri' ? location.pathname + location.search : '#' + b.dataset.tab); });
    if (['#celofan', '#bicolori'].includes(location.hash)) showTab(location.hash.slice(1));
    const fams = ['Toate', ...new Set($$('#colorGrid .color-card').map(c => c.dataset.family).filter(Boolean))];
    $('#colorFamily').innerHTML = fams.map((f, i) => `<button class="chip sm${i ? '' : ' on'}" data-f="${esc(f)}">${esc(f)}</button>`).join('');
    $$('#colorFamily .chip').forEach(c => c.onclick = () => { $$('#colorFamily .chip').forEach(x => x.classList.toggle('on', x === c)); $$('#colorGrid .color-card').forEach(card => card.hidden = c.dataset.f !== 'Toate' && card.dataset.family !== c.dataset.f); });
    for (const g of ['#colorGrid', '#biGrid', '#celGrid']) { const imgs = $$(g + ' .c-img img').map(i => i.src); $$(g + ' .c-img').forEach(el => el.onclick = () => openLb(imgs, +el.dataset.k)); }
    let picked = new Set(store.get('pv_colors', [])), cel = new Set(store.get('pv_celofan', []));
    const paint = () => {
      $$('#colorGrid .color-card, #biGrid .color-card').forEach(c => { const on = picked.has(c.dataset.name); c.classList.toggle('on', on); $('.c-add', c).textContent = on ? '✓' : '+'; });
      $$('#celGrid .color-card').forEach(c => { const on = cel.has(c.dataset.name); c.classList.toggle('on', on); $('.c-add', c).textContent = on ? '✓' : '+'; });
      const all = [...picked, ...cel];
      $('#colorBar').hidden = !all.length; $('#colorChosen').textContent = all.join(', ');
      store.set('pv_colors', [...picked]); store.set('pv_celofan', [...cel]);
    };
    $$('#colorGrid .c-add, #biGrid .c-add').forEach(b => b.onclick = () => { const n = b.closest('.color-card').dataset.name; if (picked.has(n)) picked.delete(n); else { if (picked.size >= 10) return toast('Poți alege maxim 10 culori'); picked.add(n); track('color', { q: n }); } paint(); });
    $$('#celGrid .c-add').forEach(b => b.onclick = () => { const n = b.closest('.color-card').dataset.name; if (cel.has(n)) cel.delete(n); else { if (cel.size >= 5) return toast('Poți alege maxim 5 modele'); cel.add(n); track('color', { q: n }); } paint(); });
    paint();
    if (location.hash && !['#celofan', '#bicolori'].includes(location.hash)) {
      const c = $(`.color-card[data-name="${CSS.escape(decodeURIComponent(location.hash.slice(1)))}"]`);
      if (c) { const p = c.closest('.pal-panel'); if (p) showTab(p.dataset.panel); c.scrollIntoView({ block: 'center' }); c.classList.add('flash'); }
    }
  },

  cadouri() {
    const steps = $$('.q-step'), ans = {}; let at = 0;
    const show = () => { steps.forEach((s, i) => s.classList.toggle('on', i === at)); $('#quizBar').style.width = (at / steps.length * 100) + '%'; $('#quizStep').textContent = `Pasul ${at + 1} din ${steps.length}`; $('#quizBack').hidden = !at; };
    steps.forEach((s, i) => $$('button', s).forEach(b => b.onclick = async () => {
      $$('button', s).forEach(x => x.classList.toggle('on', x === b));
      ans[s.dataset.key] = /surprinde/.test(b.textContent) ? '' : b.textContent.replace(' / ', ' ');
      if (i < steps.length - 1) { at++; show(); return; }
      $('#quizBar').style.width = '100%';
      const d = await api('recommend', ans).catch(() => null); if (!d) return;
      track('quiz', { q: Object.values(ans).join(' | '), n: d.ids.length });
      $('#quiz').hidden = true; $('#quizResult').hidden = false;
      $('#quizNote').textContent = d.note;
      renderGrid($('#quizGrid'), d.ids.map(id => PRODUCTS.find(p => p.id === id)).filter(Boolean));
      $('#quizOffer').href = `${S.links.oferta}?produs=${d.ids[0]}&ocazie=${encodeURIComponent(ans.occasion || '')}`;
      $('#quizResult').scrollIntoView({ behavior: 'smooth' });
    }));
    $('#quizBack').onclick = () => { if (at) { at--; show(); } };
    $('#quizRestart').onclick = () => { at = 0; $('#quiz').hidden = false; $('#quizResult').hidden = true; $$('.q-opts .on').forEach(b => b.classList.remove('on')); show(); };
    show();
    $('#finderForm').onsubmit = async e => {
      e.preventDefault(); const q = $('#finderQ').value.trim(); if (!q) return; $('#finderNote').textContent = '✨ Caut...';
      const d = await api('finder', { q }).catch(err => ({ ids: [], note: err.message })); track('finder', { q, n: d.ids.length });
      $('#finderNote').textContent = d.note; renderGrid($('#finderGrid'), d.ids.map(id => PRODUCTS.find(p => p.id === id)).filter(Boolean));
    };
  },

  recenzii() {
    let all = [], filter = 'toate';
    const paint = () => {
      let list = all;
      if (filter === 'poze') list = list.filter(r => r.photo);
      else if (/^\d$/.test(filter)) list = list.filter(r => r.rating === +filter);
      else if (filter !== 'toate') list = list.filter(r => r.product === filter);
      $('#reviewList').innerHTML = list.length ? list.map(reviewHtml).join('') : '<p class="empty">Nicio recenzie aici încă. 🌸</p>';
      observeReveal();
    };
    api('reviews').then(list => {
      all = list;
      if (list.length) {
        const avg = list.reduce((s, r) => s + r.rating, 0) / list.length;
        const sub = k => { const v = list.map(r => r.ratings?.[k]).filter(Boolean); return v.length ? (v.reduce((a, b) => a + b, 0) / v.length).toFixed(1) : null; };
        $('#revSummary').innerHTML = `<div class="rs-big"><b>${avg.toFixed(1)}</b><span class="stars">${stars(avg)}</span><small>${list.length} recenzii</small></div>
          <div class="rs-bars">${[5, 4, 3, 2, 1].map(n => { const c = list.filter(r => r.rating === n).length; return `<div class="hb"><span>${n}★</span><i><b style="width:${c / list.length * 100}%"></b></i><span>${c}</span></div>`; }).join('')}</div>
          <div class="rs-sub">${[['aspect', 'Aspect'], ['calitate', 'Calitate'], ['ambalare', 'Ambalare']].map(([k, t]) => sub(k) ? `<div><span>${t}</span><b>${sub(k)}</b></div>` : '').join('')}</div>`;
      } else $('#revSummary').hidden = true;
      const prods = [...new Set(list.map(r => r.product).filter(Boolean))];
      $('#revFilter').innerHTML = [['toate', 'Toate'], ['poze', '📷 Cu poze'], ['5', '5★'], ['4', '4★'], ...prods.map(id => [id, PRODUCTS.find(p => p.id === id)?.name || id])]
        .map(([v, t], i) => `<button class="chip sm${i ? '' : ' on'}" data-v="${esc(v)}">${esc(t)}</button>`).join('');
      $$('#revFilter .chip').forEach(c => c.onclick = () => { filter = c.dataset.v; $$('#revFilter .chip').forEach(x => x.classList.toggle('on', x === c)); paint(); });
      paint();
    });
    const R = { rating: 5, aspect: 0, calitate: 0, ambalare: 0 };
    const paintStars = () => $$('.stars-input').forEach(g => $$('button', g).forEach((b, i) => b.classList.toggle('on', i < R[g.dataset.k])));
    $$('.stars-input').forEach(g => $$('button', g).forEach((b, i) => b.onclick = () => { R[g.dataset.k] = i + 1; paintStars(); }));
    paintStars();
    const f = $('#reviewForm');
    if (qs.get('produs')) f.product.value = qs.get('produs');
    let photo = null;
    f.photo.onchange = () => {
      const file = f.photo.files[0]; if (!file) { photo = null; $('#photoPrev').hidden = true; return; }
      const img = new Image(); img.onload = () => {
        const sc = Math.min(1, 900 / Math.max(img.width, img.height)); const c = document.createElement('canvas');
        c.width = img.width * sc; c.height = img.height * sc; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        photo = c.toDataURL('image/jpeg', 0.78); $('#photoPrev').src = photo; $('#photoPrev').hidden = false; URL.revokeObjectURL(img.src);
      }; img.src = URL.createObjectURL(file);
    };
    f.onsubmit = async e => {
      e.preventDefault(); const msg = $('.form-msg', f), btn = $('button[type=submit]', f); btn.disabled = true; msg.className = 'form-msg';
      try {
        await api('reviews', { name: f.name.value, text: f.text.value, rating: R.rating, product: f.product.value, ratings: { aspect: R.aspect, calitate: R.calitate, ambalare: R.ambalare }, photo });
        f.reset(); photo = null; $('#photoPrev').hidden = true; Object.assign(R, { rating: 5, aspect: 0, calitate: 0, ambalare: 0 }); paintStars();
        msg.textContent = 'Mulțumim! Recenzia ta va apărea după ce este verificată. 💕'; msg.classList.add('ok');
      } catch (err) { msg.textContent = err.message; msg.classList.add('err'); }
      btn.disabled = false;
    };
  },

  oferta() {
    const pre = new Set();
    if (qs.get('produs')) { const p = PRODUCTS.find(x => x.id === qs.get('produs')); if (p) pre.add(p.name); }
    if (qs.get('favorite')) favs.forEach(id => { const p = PRODUCTS.find(x => x.id === id); if (p) pre.add(p.name); });
    const chipsSet = (box, initial) => { const set = new Set(initial); $$('.chip', box).forEach(c => { if (set.has(c.dataset.n)) c.classList.add('on'); c.onclick = () => { const n = c.dataset.n; set.has(n) ? set.delete(n) : set.add(n); c.classList.toggle('on'); if (box.id === 'colorChips') store.set('pv_colors', [...set]); }; }); return set; };
    const prods = chipsSet($('#productChips'), pre);
    let colsArr = store.get('pv_colors', []);
    const cols = { clear() { colsArr = []; }, [Symbol.iterator]() { return colsArr[Symbol.iterator](); } };
    if (colsArr.length) {
      $('#colorChips').innerHTML = colsArr.map(n => `<button type="button" class="chip on" data-n="${esc(n)}">${esc(n)} ×</button>`).join('');
      $$('#colorChips .chip').forEach(c => c.onclick = () => { colsArr = colsArr.filter(x => x !== c.dataset.n); store.set('pv_colors', colsArr); c.remove(); if (!colsArr.length) $('#colorChips').innerHTML = '<span class="muted">Nicio culoare aleasă.</span>'; });
    }
    const extras = chipsSet($('#extraChips'), (qs.get('extra') || '').split('|').filter(Boolean));
    let cel = store.get('pv_celofan', []);
    const paintCel = () => {
      if (!cel.length) return;
      $('#celChips').innerHTML = cel.map(n => `<button type="button" class="chip on" data-n="${esc(n)}">${esc(n)} ×</button>`).join('');
      $$('#celChips .chip').forEach(c => c.onclick = () => { cel = cel.filter(x => x !== c.dataset.n); store.set('pv_celofan', cel); c.remove(); if (!cel.length) $('#celChips').innerHTML = '<span class="muted">Niciun model ales.</span>'; });
    };
    paintCel();
    const f = $('#offerForm');
    if (qs.get('ocazie')) f.occasion.value = qs.get('ocazie');
    f.date.min = new Date().toISOString().slice(0, 10);
    f.onsubmit = async e => {
      e.preventDefault(); const msg = $('.form-msg', f), btn = $('button[type=submit]', f); msg.className = 'form-msg'; btn.disabled = true;
      try {
        await api('offers', { name: f.name.value, phone: f.phone.value, details: f.details.value, occasion: f.occasion.value, date: f.date.value, products: [...prods], colors: [...cols], extras: [...extras, ...cel], vid });
        f.reset(); [prods, cols, extras].forEach(s => s.clear()); $$('#offerForm .chip.on').forEach(c => c.classList.remove('on')); store.set('pv_colors', []); store.set('pv_celofan', []); cel = []; $('#celChips').innerHTML = ''; $('#colorChips').innerHTML = '';
        msg.textContent = 'Mulțumim! 🌸 Te sunăm în cel mai scurt timp.'; msg.classList.add('ok');
      } catch (err) { msg.textContent = err.message; msg.classList.add('err'); }
      btn.disabled = false;
    };
  },

  contact() {
    $('#quickForm').onsubmit = async e => {
      e.preventDefault(); const f = e.target, msg = $('.form-msg', f);
      try { await api('offers', { name: f.name.value, phone: f.phone.value, details: 'Întrebare (Contact): ' + f.details.value, vid }); f.reset(); msg.className = 'form-msg ok'; msg.textContent = 'Mulțumim! Te contactăm curând.'; }
      catch (err) { msg.className = 'form-msg err'; msg.textContent = err.message; }
    };
  },

  favorite: initFavorite,
};
function initFavorite() {
  const list = favs.map(id => PRODUCTS.find(p => p.id === id)).filter(Boolean);
  renderGrid($('#favGrid'), list);
  $('#favEmpty').hidden = !!list.length; $('#favActions').hidden = !list.length;
  $('#favCompare').onclick = () => openCompare(favs);
}

productsP.then(list => {
  PRODUCTS = list; paintFavs(); paintCompare();
  (inits[PAGE] || (() => {}))();
}).catch(() => {});
api('colors').then(c => COLORS = c).catch(() => {});
}
