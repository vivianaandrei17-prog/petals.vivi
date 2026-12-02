/* Petals.vivi – logica API comună.
   Rulează pe server (Node) și în previzualizare (browser), ca să se comporte identic. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PetalsCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const DAY = 864e5;
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const clean = (v, n = 1000) => String(v ?? '').trim().slice(0, n);
  const rid = () => Math.random().toString(16).slice(2, 10) + Date.now().toString(16).slice(-6);
  const ok = data => ({ status: 200, data });
  const bad = (error, status = 400) => ({ status, data: { error } });
  const SYNONYMS = {
    iubita: 'partenera romantic valentine', sotie: 'partenera romantic aniversare', sotia: 'partenera romantic aniversare',
    prietena: 'prietena zi nastere', mama: 'mama ziua mamei', mamei: 'mama ziua mamei', soacra: 'mama', bunica: 'mama',
    fiica: 'fiica tanara', sora: 'sora prietena', colega: 'multumire', profesoara: 'multumire',
    ursulet: 'ursulet croșetat', urs: 'ursulet', mesaj: 'panglica mesaj personalizat', nume: 'panglica mesaj personalizat',
    rosu: 'rosu romantic', rosii: 'rosu', roz: 'roz fucsia roz pal', alb: 'alb ivoire', albi: 'alb', mare: 'mare', mic: 'mediu',
    valentine: "valentine's", dragobete: "valentine's romantic", martie: '8 martie', cerere: 'cerere casatorie',
    casatorie: 'cerere casatorie', majorat: 'zi nastere', aniversare: 'aniversare', ziua: 'zi nastere', elegant: 'elegant',
    fluture: 'fluture', fluturi: 'fluture', auriu: 'auriu', negru: 'negru', bebelus: 'bebelusului',
  };

  function create({ products, colors, config, load, save, ai }) {
    const getDb = () => {
      const db = load() || {};
      for (const [k, v] of Object.entries({ offers: [], reviews: [], questions: [], chats: {}, events: [], clicks: {}, subscribers: [], errors: [], settings: {}, overrides: {}, live: {} }))
        if (db[k] === undefined) db[k] = v;
      return db;
    };
    const defaults = {
      promoText: '', promoEnd: '', popupEnabled: true,
      popupTitle: 'Primești idei de cadouri? 🌸', popupText: 'Lasă-ne numărul sau emailul și te anunțăm când apar modele noi și oferte speciale.',
      exitIntent: true, phone: config.phone || '', whatsapp: config.whatsapp || '',
    };
    const settings = db => ({ ...defaults, ...db.settings });

    const productList = (db, all) => products.map(p => {
      const o = db.overrides[p.id] || {};
      const revs = db.reviews.filter(r => r.status === 'aprobat' && r.product === p.id);
      const views = db.events.filter(e => e.type === 'product' && e.product === p.id).length;
      return {
        ...p, badges: o.badges ?? p.badges, featured: o.featured ?? p.featured, hidden: !!o.hidden,
        price: o.price ?? p.price, description: o.description || p.description,
        rating: revs.length ? +(revs.reduce((s, r) => s + r.rating, 0) / revs.length).toFixed(1) : null, reviewCount: revs.length, views,
      };
    }).filter(p => all || !p.hidden);

    const haystack = p => norm([p.name, p.short, p.description, p.size, p.wrap, ...p.colors, ...p.occasions, ...p.style, ...p.forWho, ...p.accessories, ...p.badges].join(' '));
    function keywordFind(db, q) {
      let words = norm(q).split(/[^a-z0-9']+/).filter(w => w.length > 2);
      words = words.flatMap(w => [w, ...(SYNONYMS[w] ? norm(SYNONYMS[w]).split(' ') : [])]);
      const stop = new Set(['pentru', 'vreau', 'caut', 'care', 'este', 'sunt', 'ceva', 'unei', 'unui', 'cadou', 'buchet', 'trandafiri', 'doresc', 'imi', 'are', 'din', 'cel', 'cea', 'mai']);
      words = [...new Set(words.filter(w => !stop.has(w)))];
      const list = productList(db).map(p => {
        const h = haystack(p);
        let score = 0;
        for (const w of words) if (h.includes(w)) score += h.split(w).length - 1 > 1 ? 2 : 1;
        if (norm(p.name).includes(norm(q).trim()) && q.trim().length > 2) score += 5;
        return { p, score };
      }).filter(x => x.score > 0).sort((a, b) => b.score - a.score);
      const colorHits = colors.filter(c => words.some(w => norm(c.name).includes(w)));
      return { ids: list.map(x => x.p.id), colorHits: colorHits.map(c => c.name) };
    }

    function scoreRecommend(db, b) {
      const want = norm([b.who, b.occasion, b.style, b.color, b.extra].join(' '));
      const words = want.split(/[^a-z0-9']+/).filter(w => w.length > 2).flatMap(w => [w, ...(SYNONYMS[w] ? norm(SYNONYMS[w]).split(' ') : [])]);
      return productList(db).map(p => {
        const h = haystack(p);
        let s = 0;
        for (const w of words) if (h.includes(w)) s++;
        if (b.occasion && p.occasions.some(o => norm(o) === norm(b.occasion))) s += 3;
        if (b.style && p.style.some(o => norm(o) === norm(b.style))) s += 3;
        if (b.color && p.colors.some(c => norm(c).includes(norm(b.color).split(' ')[0]))) s += 3;
        if (b.size && norm(p.size) === norm(b.size)) s += 2;
        return { id: p.id, score: s + (p.featured ? 0.5 : 0) };
      }).sort((a, b) => b.score - a.score);
    }

    const HANDOFF_RE = /(vorb|discut|contact|vreau|pot|leg|da[tț]i|transfer|scri)[a-z]*\b.{0,30}\b(om|oameni|operator|persoan|uman|cineva|real|proprietar|vivi|patroan|reprezentant|agent|voi|tine|dumneavoastr)|\b(operator|om real|persoan[aă] real|nu (vreau|vrei).{0,10}robot|esti (un )?robot|cu un om)\b/i;
    const handoffInfo = (s) => ({
      text: 'Sigur! 🌸 Ca să vorbești direct cu noi, scrie-ne un mesaj privat pe una dintre rețelele de mai jos – îți răspundem personal cât de repede putem.' + (s.whatsapp ? ' Ne găsești și pe WhatsApp.' : '') + (s.phone ? ` Sau sună-ne la ${s.phone}.` : ''),
      links: [
        { label: 'Instagram', url: config.socials.instagram, icon: 'ig' },
        { label: 'TikTok', url: config.socials.tiktok, icon: 'tt' },
        { label: 'Facebook', url: config.socials.facebook, icon: 'fb' },
        ...(s.whatsapp ? [{ label: 'WhatsApp', url: 'https://wa.me/' + s.whatsapp.replace(/\D/g, ''), icon: 'wa' }] : []),
      ],
    });

    function systemPrompt(db, page, productId) {
      const ps = productList(db);
      const cur = ps.find(p => p.id === productId);
      return `Ești asistentul virtual al magazinului ${config.name} (${config.brand}) din ${config.city}, care vinde buchete decorative handmade din trandafiri de săpun și satin.
Răspunzi mereu în limba română, cald, politicos și scurt (2-4 propoziții), ca o florăreasă prietenoasă. Poți folosi rar un emoji 🌸🌹.
Livrare: ${config.delivery.join('; ')}.
Personalizare: culori, număr de trandafiri, ambalaj, fluturi, ursuleț croșetat, panglică cu mesaj, strasuri.
Modele: ${ps.map(p => `${p.name} – ${p.short} (mărime ${p.size}; ocazii: ${p.occasions.join(', ')})`).join(' | ')}.
Pagina „Culori” are o paletă cu ${colors.filter(c => c.type !== 'bicolor').length} culori de trandafiri de săpun (familii: ${[...new Set(colors.filter(c => c.type !== 'bicolor').map(c => c.family))].join(', ')}), ${colors.filter(c => c.type === 'bicolor').length} trandafiri bicolori (în două nuanțe) și o paletă de modele de celofan (ambalaj). Clientul alege cu + și ele intră automat în cererea de ofertă. Alte nuanțe la cerere, în funcție de disponibilitate.
${cur ? `Clientul se uită acum la produsul „${cur.name}”: ${cur.description} Pentru cine e: ${cur.forWho.join(', ')}.` : ''}
Paginile site-ului: Catalog, Culori, Ghid cadouri (quiz), Recenzii, Cere ofertă, Contact.
Prețul depinde de mărime și personalizare. NU inventa prețuri, termene sau reduceri. Pentru preț exact, clientul completează „Cere ofertă” (nume, telefon, ce dorește) și e sunat.
Trandafirii de săpun sunt decorativi; se păstrează ferit de umezeală și soare direct.
Dacă clientul vrea să vorbească cu un om/o persoană reală, începe răspunsul cu [HANDOFF] și spune-i că îi poate scrie direct pe Instagram, TikTok sau Facebook (butoanele apar automat).
Nu discuta subiecte fără legătură cu magazinul. Dacă nu știi ceva, spune sincer.`;
    }

    function fallbackReply(m) {
      m = norm(m);
      if (/pret|cost|cat e|lei|bani/.test(m)) return 'Prețul depinde de mărimea buchetului și de personalizare 🌸 Completează „Cere ofertă” cu numărul tău de telefon și te sunăm cu o ofertă exactă.';
      if (/livr|curier|trimite|ploiesti/.test(m)) return `${config.delivery.join('. ')}. Pentru detalii, lasă-ne o cerere de ofertă cu numărul de telefon.`;
      if (/culo|nuant/.test(m)) return `Avem peste ${colors.length} nuanțe de trandafiri de săpun – roșu, roz, mov, albastru, verde, galben, alb și chiar bicolori – plus zeci de modele de celofan 🌸 Le vezi pe toate pe pagina „Culori” și le poți adăuga direct la cererea de ofertă.`;
      if (/sapun|satin|material|ofil|facut|tine|rezist/.test(m)) return 'Trandafirii sunt din săpun și satin, lucrați manual. Nu se ofilesc, deci buchetul păstrează emoția mult timp 🌹 Păstrează-l ferit de umezeală și soare direct.';
      if (/cadou|recomand|ce sa|idee|potriv/.test(m)) return 'Te ajut cu drag! Încearcă „Ghidul de cadouri” – răspunzi la 4 întrebări și îți recomandăm buchetul potrivit 🎁 Sau spune-mi pentru cine e cadoul și cu ce ocazie.';
      if (/personaliz|mesaj|nume|urs|fluture/.test(m)) return 'Da, personalizăm! Alegi culorile, numărul de trandafiri, ambalajul, un fluture sau un ursuleț și chiar o panglică cu mesajul tău. Scrie-ne ideea în „Cere ofertă”.';
      if (/salut|buna|hei|hello|neata/.test(m)) return 'Bună! 🌸 Sunt asistentul Petals.vivi. Te pot ajuta cu buchete, culori, personalizare sau comenzi.';
      return 'Mulțumim pentru mesaj! 🌸 Pentru o comandă sau o întrebare detaliată, completează „Cere ofertă” cu numărul de telefon și te contactăm noi. Dacă vrei să vorbești cu un om, scrie „vreau să vorbesc cu cineva”.';
    }

    function stats(db, now) {
      const ev = db.events;
      const pv = ev.filter(e => e.type === 'pageview');
      const days = [];
      for (let i = 13; i >= 0; i--) {
        const d = new Date(now - i * DAY); d.setHours(0, 0, 0, 0);
        const s = d.getTime(), e = s + DAY;
        const x = pv.filter(p => p.t >= s && p.t < e);
        days.push({ date: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, views: x.length, visitors: new Set(x.map(p => p.vid)).size });
      }
      const count = (arr, f) => arr.reduce((o, x) => { const k = f(x); if (k) o[k] = (o[k] || 0) + 1; return o; }, {});
      const refName = r => { try { return r ? new URL(r).hostname.replace('www.', '') : 'Direct'; } catch { return 'Direct'; } };
      const visitors = new Set(pv.map(p => p.vid));
      const productViewers = new Set(ev.filter(e => e.type === 'product').map(e => e.vid));
      const offerVids = new Set(db.offers.map(o => o.vid).filter(Boolean));
      const ps = productList(db, true);
      const prodRows = ps.map(p => ({
        id: p.id, name: p.name, views: ev.filter(e => e.type === 'product' && e.product === p.id).length,
        wishlist: ev.filter(e => e.type === 'wishlist' && e.product === p.id).length,
        offers: db.offers.filter(o => o.products.includes(p.name)).length, rating: p.rating, reviews: p.reviewCount,
      })).sort((a, b) => b.views - a.views);
      const searches = ev.filter(e => e.type === 'search');
      const live = Object.values(db.live).filter(v => now - v.lastSeen < 35000).length;
      return {
        live, today: days[13], days,
        pages: count(pv, e => e.page), devices: count(pv, e => e.device), referrers: count(pv, e => refName(e.ref)),
        products: prodRows,
        searches: count(searches, e => norm(e.q)), zeroSearches: count(searches.filter(e => !e.n), e => norm(e.q)),
        colorsPicked: count(ev.filter(e => e.type === 'color'), e => e.q),
        funnel: [
          { step: 'Vizitatori', n: visitors.size },
          { step: 'Au văzut un produs', n: productViewers.size },
          { step: 'Au deschis „Cere ofertă”', n: new Set(pv.filter(e => e.page === 'oferta').map(e => e.vid)).size },
          { step: 'Au trimis cererea', n: offerVids.size || db.offers.length },
        ],
        heatmapPages: Object.fromEntries(Object.entries(db.clicks).map(([k, v]) => [k, v.length])),
        totals: {
          views: pv.length, visitors: visitors.size, offers: db.offers.length, newOffers: db.offers.filter(o => o.status === 'nou').length,
          chats: Object.keys(db.chats).length, handoffs: Object.values(db.chats).filter(c => c.handoff && !c.handoffSeen).length,
          pendingReviews: db.reviews.filter(r => r.status === 'în așteptare').length,
          pendingQuestions: db.questions.filter(q => !q.answer && q.status !== 'ascuns').length,
          subscribers: db.subscribers.length, errors: db.errors.length,
        },
      };
    }

    async function handle(method, path, { query = {}, body = {}, admin = false, device = 'Desktop', now = Date.now() } = {}) {
      const db = getDb();
      const S = settings(db);
      const commit = () => save(db);
      const M = method.toUpperCase();

      // ---------- public ----------
      if (path === 'products' && M === 'GET') return ok(productList(db));
      if (path === 'colors') return ok(colors);
      if (path === 'config') {
        const promoActive = S.promoText && (!S.promoEnd || new Date(S.promoEnd).getTime() > now);
        return ok({ ...config, phone: S.phone, whatsapp: S.whatsapp, promo: promoActive ? { text: S.promoText, end: S.promoEnd } : null,
          popup: S.popupEnabled ? { title: S.popupTitle, text: S.popupText, exitIntent: S.exitIntent } : null });
      }
      if (path === 'track' && M === 'POST') {
        const vid = clean(body.vid, 40); if (!vid) return ok({});
        const page = clean(body.page, 40);
        const prev = db.live[vid];
        db.live[vid] = { page, product: clean(body.product, 40), device, ref: prev?.ref ?? clean(body.ref, 200), firstSeen: prev?.firstSeen ?? now, lastSeen: now };
        for (const [k, v] of Object.entries(db.live)) if (now - v.lastSeen > 120000) delete db.live[k];
        const type = body.type;
        if (['pageview', 'product', 'search', 'wishlist', 'compare', 'color', 'quiz', 'finder', 'popup'].includes(type))
          db.events.push({ t: now, vid, type, page, product: clean(body.product, 40) || undefined, q: clean(body.q, 80) || undefined, n: body.n, device, ref: type === 'pageview' ? clean(body.ref, 200) : undefined });
        if (type === 'click') {
          const arr = db.clicks[page] || (db.clicks[page] = []);
          arr.push([Math.round(+body.x * 10) / 10, Math.round(+body.y), Math.round(+body.h)]);
          if (arr.length > 3000) arr.splice(0, arr.length - 3000);
        }
        if (db.events.length > 60000 || (db.events[0] && db.events[0].t < now - 120 * DAY)) db.events = db.events.filter(e => e.t > now - 120 * DAY).slice(-50000);
        commit(); return ok({});
      }
      if (path === 'offers' && M === 'POST') {
        const name = clean(body.name, 80), phone = clean(body.phone, 30), details = clean(body.details, 1500);
        const prods = Array.isArray(body.products) ? body.products.map(p => clean(p, 80)).slice(0, 20) : [];
        const cols = Array.isArray(body.colors) ? body.colors.map(p => clean(p, 40)).slice(0, 20) : [];
        const extras = Array.isArray(body.extras) ? body.extras.map(p => clean(p, 40)).slice(0, 20) : [];
        if (!name || !/^[+0-9 ().-]{8,20}$/.test(phone)) return bad('Completează numele și un număr de telefon valid.');
        if (!prods.length && !details && !cols.length) return bad('Spune-ne ce ți-ar plăcea să comanzi.');
        db.offers.unshift({ id: rid(), name, phone, products: prods, colors: cols, extras, occasion: clean(body.occasion, 60), date: clean(body.date, 20), details, vid: clean(body.vid, 40), status: 'nou', createdAt: now });
        commit(); return ok({ ok: true });
      }
      if (path === 'reviews' && M === 'GET') {
        let r = db.reviews.filter(x => x.status === 'aprobat');
        if (query.product) r = r.filter(x => x.product === query.product);
        return ok(r.map(({ id, name, rating, text, product, ratings, photo, verified, createdAt }) => ({ id, name, rating, text, product, ratings, photo, verified, createdAt })));
      }
      if (path === 'reviews' && M === 'POST') {
        const name = clean(body.name, 60), text = clean(body.text, 800);
        if (!name || text.length < 5) return bad('Completează numele și câteva cuvinte despre experiența ta.');
        let photo = typeof body.photo === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(body.photo) && body.photo.length < 900000 ? body.photo : null;
        const ratings = {};
        for (const k of ['aspect', 'calitate', 'ambalare']) { const v = +body.ratings?.[k]; if (v >= 1 && v <= 5) ratings[k] = v; }
        db.reviews.unshift({ id: rid(), name, text, rating: Math.min(5, Math.max(1, +body.rating || 5)), product: clean(body.product, 40) || null, ratings, photo, verified: false, status: 'în așteptare', createdAt: now });
        commit(); return ok({ ok: true });
      }
      if (path === 'questions' && M === 'GET') {
        return ok(db.questions.filter(q => q.answer && q.status !== 'ascuns' && (!query.product || q.product === query.product))
          .map(({ id, name, question, answer, product, createdAt }) => ({ id, name, question, answer, product, createdAt })));
      }
      if (path === 'questions' && M === 'POST') {
        const question = clean(body.question, 500);
        if (question.length < 5) return bad('Scrie întrebarea ta.');
        db.questions.unshift({ id: rid(), product: clean(body.product, 40), name: clean(body.name, 60) || 'Client', question, answer: '', status: 'nou', createdAt: now });
        commit(); return ok({ ok: true });
      }
      if (path === 'subscribe' && M === 'POST') {
        const contact = clean(body.contact, 80);
        if (!/^[+0-9 ().-]{8,20}$/.test(contact) && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(contact)) return bad('Scrie un număr de telefon sau un email valid.');
        if (!db.subscribers.some(s => s.contact === contact)) db.subscribers.unshift({ id: rid(), name: clean(body.name, 60), contact, source: clean(body.source, 30), createdAt: now });
        commit(); return ok({ ok: true });
      }
      if (path === 'error' && M === 'POST') {
        db.errors.unshift({ t: now, msg: clean(body.msg, 300), src: clean(body.src, 200), line: body.line, page: clean(body.page, 40) });
        db.errors = db.errors.slice(0, 200); commit(); return ok({});
      }
      if (path === 'finder' && M === 'POST') {
        const q = clean(body.q, 300); if (!q) return bad('Scrie ce cauți.');
        const kw = keywordFind(db, q);
        let ids = kw.ids, note = '';
        if (ai) {
          const ps = productList(db);
          const txt = await ai(`Ești un motor de recomandare pentru un magazin de buchete din trandafiri de săpun. Primești cererea clientului și lista de produse. Răspunde DOAR cu JSON: {"ids":["id",...],"note":"o propoziție în română care explică alegerea"}. Include doar produsele potrivite, cele mai potrivite primele (maxim 4).
Produse: ${JSON.stringify(ps.map(p => ({ id: p.id, name: p.name, short: p.short, size: p.size, colors: p.colors, occasions: p.occasions, style: p.style, forWho: p.forWho })))}`, [{ role: 'user', content: q }], 300);
          try { const j = JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1)); if (Array.isArray(j.ids)) { ids = j.ids.filter(i => ps.some(p => p.id === i)); note = clean(j.note, 300); } } catch { }
        }
        if (!note) note = ids.length ? 'Iată buchetele care se potrivesc cel mai bine cu ce ai descris.' : 'Nu am găsit un model exact – dar îl putem face personalizat! Descrie-ne ideea în „Cere ofertă”.';
        return ok({ ids, note, colors: kw.colorHits });
      }
      if (path === 'recommend' && M === 'POST') {
        const ranked = scoreRecommend(db, body);
        const top = ranked.slice(0, 3).map(r => r.id);
        const p0 = productList(db).find(p => p.id === top[0]);
        let note = p0 ? `Pentru ${body.who ? body.who.toLowerCase() : 'persoana dragă'}${body.occasion ? ', de ' + body.occasion : ''}, îți recomandăm „${p0.name}”: ${p0.short}` : '';
        if (ai && p0) {
          const t = await ai(`Ești o florăreasă care recomandă buchete din trandafiri de săpun. Scrie 2 propoziții calde, în română, de ce buchetul „${p0.name}” (${p0.description}) se potrivește. Nu inventa prețuri.`, [{ role: 'user', content: JSON.stringify(body) }], 200);
          if (t) note = t;
        }
        return ok({ ids: top, note });
      }
      if (path === 'chat' && M === 'POST') {
        const sid = clean(body.sid, 40) || rid(); const message = clean(body.message, 600);
        if (!message) return bad('Mesaj gol.');
        const chat = db.chats[sid] || (db.chats[sid] = { id: sid, startedAt: now, messages: [], page: clean(body.page, 40) });
        chat.messages.push({ role: 'user', content: message, t: now }); chat.updatedAt = now;
        let reply = null, handoff = HANDOFF_RE.test(message);
        if (!handoff && ai) reply = await ai(systemPrompt(db, body.page, body.product), chat.messages.slice(-12).map(({ role, content }) => ({ role, content })), 400);
        if (reply && reply.includes('[HANDOFF]')) { handoff = true; reply = null; }
        let links;
        if (handoff) { const h = handoffInfo(S); reply = h.text; links = h.links; chat.handoff = true; chat.handoffSeen = false; }
        if (!reply) reply = fallbackReply(message);
        chat.messages.push({ role: 'assistant', content: reply, t: now, links }); commit();
        return ok({ sid, reply, links });
      }

      // ---------- admin ----------
      if (!path.startsWith('admin/')) return bad('Nu există', 404);
      if (!admin) return bad('Neautorizat', 401);
      const p = path.slice(6);
      if (p === 'live') return ok(Object.entries(db.live).filter(([, v]) => now - v.lastSeen < 35000).map(([vid, v]) => ({ vid: vid.slice(0, 6), ...v, onSiteSec: Math.round((now - v.firstSeen) / 1000) })));
      if (p === 'stats') return ok(stats(db, now));
      if (p === 'heatmap') return ok(db.clicks[query.page] || []);
      if (p === 'offers') return ok(db.offers);
      if (p === 'chats') return ok(Object.values(db.chats).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)));
      if (p === 'reviews') return ok(db.reviews);
      if (p === 'questions') return ok(db.questions);
      if (p === 'subscribers') return ok(db.subscribers);
      if (p === 'errors') { if (M === 'DELETE') { db.errors = []; commit(); } return ok(db.errors); }
      if (p === 'settings') { if (M === 'PUT') { for (const k of Object.keys(defaults)) if (k in body) db.settings[k] = typeof defaults[k] === 'boolean' ? !!body[k] : clean(body[k], 300); commit(); } return ok(settings(db)); }
      if (p === 'products') {
        if (M === 'PUT') {
          const o = db.overrides[body.id] || (db.overrides[body.id] = {});
          if (Array.isArray(body.badges)) o.badges = body.badges.map(b => clean(b, 20)).slice(0, 4);
          if ('featured' in body) o.featured = !!body.featured;
          if ('hidden' in body) o.hidden = !!body.hidden;
          if ('description' in body) o.description = clean(body.description, 1200);
          if ('price' in body) o.price = body.price === '' || body.price == null ? null : clean(body.price, 30);
          commit();
        }
        return ok(productList(db, true));
      }
      const m = p.match(/^(offers|reviews|questions|chats|subscribers)\/(.+)$/);
      if (m) {
        const [, coll, id] = m;
        if (coll === 'chats') { const c = db.chats[id]; if (c && M === 'PATCH') c.handoffSeen = true; if (M === 'DELETE') delete db.chats[id]; commit(); return ok({ ok: true }); }
        if (M === 'DELETE') db[coll] = db[coll].filter(x => x.id !== id);
        else { const x = db[coll].find(x => x.id === id); if (x) for (const k of ['status', 'verified', 'answer']) if (k in body) x[k] = k === 'verified' ? !!body[k] : clean(body[k], 1000); }
        commit(); return ok({ ok: true });
      }
      if (p === 'ai/insights' || p === 'ai/faq' || p === 'ai/description' || p === 'ai/review-summary') {
        const st = stats(db, now);
        if (p === 'ai/insights') {
          const fb = [];
          const best = st.products[0]; if (best && best.views) fb.push(`„${best.name}” e cel mai vizualizat produs (${best.views} vizualizări) – pune-l în față pe Instagram.`);
          const noOffer = st.products.find(x => x.views >= 5 && !x.offers); if (noOffer) fb.push(`„${noOffer.name}” e văzut des dar nu primește cereri – poate merită poze noi sau o descriere mai clară.`);
          const z = Object.keys(st.zeroSearches); if (z.length) fb.push(`Clienții caută lucruri pe care nu le găsesc: ${z.slice(0, 5).join(', ')}. Ar putea fi modele noi.`);
          const conv = st.totals.visitors ? (st.totals.offers / st.totals.visitors * 100).toFixed(1) : 0; fb.push(`Rata de conversie (vizitator → cerere ofertă): ${conv}%.`);
          const topColor = Object.entries(st.colorsPicked).sort((a, b) => b[1] - a[1])[0]; if (topColor) fb.push(`Culoarea cea mai aleasă: ${topColor[0]}.`);
          if (st.totals.handoffs) fb.push(`${st.totals.handoffs} clienți au cerut să vorbească cu un om – verifică mesajele pe Instagram.`);
          let text = fb.join('\n');
          if (ai) { const t = await ai('Ești consultant de vânzări pentru un mic magazin online de buchete handmade din trandafiri de săpun. Pe baza statisticilor (JSON), dă 4-6 observații și acțiuni concrete, scurte, în română, ca listă cu liniuțe. Nu inventa cifre.', [{ role: 'user', content: JSON.stringify({ ...st, days: undefined }) }], 600); if (t) text = t; }
          return ok({ text });
        }
        if (p === 'ai/faq') {
          const qs = Object.values(db.chats).flatMap(c => c.messages.filter(x => x.role === 'user').map(x => x.content)).slice(-200);
          if (!qs.length) return ok({ text: 'Încă nu sunt conversații din care să construiesc întrebări frecvente.' });
          if (!ai) return ok({ text: 'Cele mai recente întrebări ale clienților:\n' + qs.slice(-15).map(q => '- ' + q).join('\n') + '\n\n(Cu cheia Claude configurată, aici primești FAQ-ul generat automat.)' });
          return ok({ text: await ai('Din întrebările reale ale clienților unui magazin de buchete din trandafiri de săpun, creează 6-8 întrebări frecvente cu răspunsuri scurte, în română. Fără prețuri inventate. Format: Î: ... / R: ...', [{ role: 'user', content: qs.join('\n') }], 900) || 'Nu am putut genera acum.' });
        }
        if (p === 'ai/description') {
          const pr = productList(db, true).find(x => x.id === body.id); if (!pr) return bad('Produs inexistent');
          if (!ai) return ok({ text: `${pr.name} – ${pr.short} Realizat manual din trandafiri de săpun, cu ${pr.accessories.join(', ').toLowerCase()}. Ambalaj ${pr.wrap.toLowerCase()}. Perfect pentru: ${pr.occasions.join(', ')}.` });
          return ok({ text: await ai('Scrie o descriere de produs (3-4 propoziții, caldă și elegantă, în română) pentru un buchet handmade din trandafiri de săpun. Fără prețuri sau cifre inventate.', [{ role: 'user', content: JSON.stringify(pr) }], 400) || '' });
        }
        if (p === 'ai/review-summary') {
          const rs = db.reviews.filter(r => r.status === 'aprobat');
          if (!rs.length) return ok({ text: 'Nu sunt încă recenzii aprobate.' });
          const avg = (rs.reduce((s, r) => s + r.rating, 0) / rs.length).toFixed(1);
          if (!ai) return ok({ text: `${rs.length} recenzii aprobate, nota medie ${avg}/5.` });
          return ok({ text: await ai('Rezumă recenziile clienților în română: 2-3 puncte forte și 1-2 lucruri de îmbunătățit (doar dacă apar). Scurt, cu liniuțe.', [{ role: 'user', content: rs.map(r => `${r.rating}/5: ${r.text}`).join('\n') }], 500) || '' });
        }
      }
      return bad('Nu există', 404);
    }
    return { handle, productList: () => productList(getDb()) };
  }
  return { create, norm };
});
