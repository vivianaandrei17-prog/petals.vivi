/* Randează paginile site-ului. mode 'server' → linkuri /catalog ; mode 'static' → catalog.html (previzualizare) */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

module.exports = function makeRenderer({ config, colors, celofan = [], mode = 'server', preview = false, scripts = '' }) {
  const B = mode === 'server' ? '/' : '';
  const L = (page, id) => {
    if (mode === 'server') return page === 'acasa' ? '/' : page === 'produs' ? `/produs/${id}` : `/${page}`;
    return page === 'acasa' ? 'index.html' : page === 'produs' ? `produs-${id}.html` : `${page}.html`;
  };
  const abs = path => config.url.replace(/\/$/, '') + (mode === 'server' ? path : '/' + path.replace(/\.html$/, '').replace(/^index$/, ''));
  const img = src => B + src;
  const NAV = [['acasa', 'Acasă'], ['catalog', 'Catalog'], ['culori', 'Culori'], ['cadouri', 'Ghid cadouri'], ['despre', 'Despre'], ['recenzii', 'Recenzii'], ['contact', 'Contact']];
  const ICON = {
    ig: '<svg viewBox="0 0 24 24"><path d="M12 2.2c3.2 0 3.6 0 4.8.1 1.2.1 1.8.2 2.2.4.6.2 1 .5 1.4.9.4.4.7.8.9 1.4.2.4.4 1 .4 2.2.1 1.3.1 1.6.1 4.8s0 3.6-.1 4.8c-.1 1.2-.2 1.8-.4 2.2-.2.6-.5 1-.9 1.4-.4.4-.8.7-1.4.9-.4.2-1 .4-2.2.4-1.3.1-1.6.1-4.8.1s-3.6 0-4.8-.1c-1.2-.1-1.8-.2-2.2-.4-.6-.2-1-.5-1.4-.9-.4-.4-.7-.8-.9-1.4-.2-.4-.4-1-.4-2.2C2.2 15.6 2.2 15.2 2.2 12s0-3.6.1-4.8c.1-1.2.2-1.8.4-2.2.2-.6.5-1 .9-1.4.4-.4.8-.7 1.4-.9.4-.2 1-.4 2.2-.4C8.4 2.2 8.8 2.2 12 2.2zm0 4.9a4.9 4.9 0 100 9.8 4.9 4.9 0 000-9.8zm0 8.1a3.2 3.2 0 110-6.4 3.2 3.2 0 010 6.4zm5.1-9.4a1.1 1.1 0 100 2.3 1.1 1.1 0 000-2.3z"/></svg>',
    tt: '<svg viewBox="0 0 24 24"><path d="M16.6 2h-3.3v13.4a2.9 2.9 0 11-2.9-2.9c.3 0 .6 0 .8.1V9.2a6.3 6.3 0 105.4 6.2V8.6a7.9 7.9 0 004.6 1.5V6.8A4.6 4.6 0 0116.6 2z"/></svg>',
    fb: '<svg viewBox="0 0 24 24"><path d="M22 12a10 10 0 10-11.6 9.9v-7H7.9V12h2.5V9.8c0-2.5 1.5-3.9 3.8-3.9 1.1 0 2.2.2 2.2.2v2.5h-1.3c-1.2 0-1.6.8-1.6 1.6V12h2.8l-.4 2.9h-2.3v7A10 10 0 0022 12z"/></svg>',
    heart: '<svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.8 4.5c2.1 0 3.6 1.2 5.2 3 1.6-1.8 3.1-3 5.2-3 3.8 0 5.9 3.9 4.4 7.3C19.5 16.4 12 21 12 21z"/></svg>',
    search: '<svg viewBox="0 0 24 24"><path d="M10.5 3a7.5 7.5 0 015.9 12.1l4.8 4.8-1.4 1.4-4.8-4.8A7.5 7.5 0 1110.5 3zm0 2a5.5 5.5 0 100 11 5.5 5.5 0 000-11z"/></svg>',
    moon: '<svg viewBox="0 0 24 24"><path d="M20 15.3A8.5 8.5 0 018.7 4a8.5 8.5 0 1011.3 11.3z"/></svg>',
    home: '<svg viewBox="0 0 24 24"><path d="M12 3l9 8h-3v9h-5v-6h-2v6H6v-9H3z"/></svg>',
    grid: '<svg viewBox="0 0 24 24"><path d="M4 4h7v7H4zm9 0h7v7h-7zM4 13h7v7H4zm9 0h7v7h-7z"/></svg>',
    gift: '<svg viewBox="0 0 24 24"><path d="M20 7h-2.2A3 3 0 0012 3.8 3 3 0 006.2 7H4v5h1v8h14v-8h1zM15 5a1 1 0 010 2h-2a2 2 0 012-2zM9 5a2 2 0 012 2H9a1 1 0 010-2zm2 13H7v-6h4zm0-8H6V9h5zm2 8v-6h4v6zm5-8h-5V9h5z"/></svg>',
    note: '<svg viewBox="0 0 24 24"><path d="M5 3h10l4 4v14H5zm9 1.5V8h3.5zM8 12h8v1.5H8zm0 3h8v1.5H8zm0-6h4v1.5H8z"/></svg>',
    wa: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 00-8.6 15.1L2 22l5-1.3A10 10 0 1012 2zm5.3 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2.1 1-2.4c.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.6 2.1 1.1 1 2 1.3 2.3 1.4.3.2.5.1.6 0l.9-1c.2-.3.4-.2.6-.1l2 1c.3.1.5.2.5.3.1.2.1.7-.1 1.3z"/></svg>',
    phone: '<svg viewBox="0 0 24 24"><path d="M6.6 10.8a15.1 15.1 0 006.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 013 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z"/></svg>',
  };

  function layout(page, { title, description, body, jsonld = [], canonical, ogImage, product }) {
    const full = page === 'acasa' ? `${config.name} – ${config.tagline}` : `${title} | ${config.name}`;
    const canon = abs(canonical || L(page));
    const org = { '@context': 'https://schema.org', '@type': 'Store', name: config.name, alternateName: config.brand, url: config.url, image: config.url + '/img/logo.jpg', address: { '@type': 'PostalAddress', addressLocality: config.city, addressCountry: 'RO' }, sameAs: Object.values(config.socials) };
    return `<!DOCTYPE html>
<html lang="ro" data-theme="dark">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(full)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(canon)}">
<meta property="og:type" content="${product ? 'product' : 'website'}">
<meta property="og:title" content="${esc(full)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${esc(config.url + '/' + (ogImage || 'img/b/royal-love.jpg'))}">
<meta property="og:locale" content="ro_RO">
<meta name="theme-color" content="#0a070a">
<link rel="icon" href="${img('img/favicon.png')}">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Great+Vibes&family=Playfair+Display:ital,wght@0,500;0,700;1,500;1,700&family=Poppins:wght@300;400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${img('css/style.css')}">
<script>try{var t=localStorage.getItem('pv_theme');if(t)document.documentElement.dataset.theme=t}catch(e){}</script>
${[org, ...jsonld].map(j => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, '\\u003c')}</script>`).join('\n')}
</head>
<body data-page="${page}"${product ? ` data-product="${esc(product)}"` : ''}>
<a class="skip" href="#main">Sari la conținut</a>
${preview ? `<div class="preview-bar">Previzualizare · datele rămân doar în browserul tău · <a href="admin.html">Deschide panoul admin</a> (parola: admin)</div>` : ''}
<div class="promo-bar" id="promoBar" hidden></div>
<header class="nav" id="nav">
  <a href="${L('acasa')}" class="brand"><img src="${img('img/logo.jpg')}" alt="${esc(config.name)}" width="48" height="48"><span>${esc(config.name)}</span></a>
  <nav class="links" aria-label="Meniu principal">
    ${NAV.map(([k, t]) => `<a href="${L(k)}"${k === page ? ' aria-current="page"' : ''}>${t}</a>`).join('')}
  </nav>
  <div class="nav-tools">
    <button class="icon-btn" id="searchOpen" aria-label="Caută">${ICON.search}</button>
    <a class="icon-btn fav-link" href="${L('favorite')}" aria-label="Favorite">${ICON.heart}<span class="count" id="favCount" hidden>0</span></a>
    <button class="icon-btn" id="themeToggle" aria-label="Schimbă tema">${ICON.moon}</button>
    <a href="${L('oferta')}" class="btn btn-sm nav-cta">Cere ofertă</a>
    <button class="burger" aria-label="Meniu" aria-expanded="false"><span></span><span></span><span></span></button>
  </div>
</header>

<main id="main">
${body}
</main>

<section class="trust">
  <div><b>✿ Lucrate manual</b><span>Fiecare buchet e făcut cu grijă, bucată cu bucată</span></div>
  <div><b>✿ Nu se ofilesc</b><span>Trandafiri din săpun și satin care rămân frumoși</span></div>
  <div><b>✿ ${esc(config.delivery[0])}</b><span>${esc(config.delivery[1] || '')}</span></div>
  <div><b>✿ Personalizabile</b><span>Culori, mesaj, ursuleț, fluturi – cum îți dorești</span></div>
</section>

<footer class="footer">
  <div class="f-brand"><img src="${img('img/logo.jpg')}" alt="" width="90" height="90" loading="lazy"><p>${esc(config.brand)} – flori care nu spun doar o poveste, ci păstrează emoția pentru mai mult timp.</p></div>
  <div><h4>Pagini</h4>${NAV.map(([k, t]) => `<a href="${L(k)}">${t}</a>`).join('')}<a href="${L('favorite')}">Favorite</a><a href="${L('oferta')}">Cere ofertă</a></div>
  <div><h4>Livrare</h4>${config.delivery.map(d => `<span>${esc(d)}</span>`).join('')}</div>
  <div><h4>Urmărește-ne</h4><div class="f-social">
    <a href="${config.socials.instagram}" target="_blank" rel="noopener" aria-label="Instagram">${ICON.ig}</a>
    <a href="${config.socials.tiktok}" target="_blank" rel="noopener" aria-label="TikTok">${ICON.tt}</a>
    <a href="${config.socials.facebook}" target="_blank" rel="noopener" aria-label="Facebook">${ICON.fb}</a></div>
    <span>@petals.vivi</span></div>
  <p class="copy">© <span id="year"></span> ${esc(config.name)} · ${esc(config.brand)}</p>
</footer>

<nav class="bottom-nav" aria-label="Navigare rapidă">
  <a href="${L('acasa')}"${page === 'acasa' ? ' class="on"' : ''}>${ICON.home}<span>Acasă</span></a>
  <a href="${L('catalog')}"${page === 'catalog' ? ' class="on"' : ''}>${ICON.grid}<span>Catalog</span></a>
  <a href="${L('cadouri')}"${page === 'cadouri' ? ' class="on"' : ''}>${ICON.gift}<span>Cadouri</span></a>
  <a href="${L('favorite')}"${page === 'favorite' ? ' class="on"' : ''}>${ICON.heart}<span>Favorite</span></a>
  <a href="${L('oferta')}"${page === 'oferta' ? ' class="on"' : ''}>${ICON.note}<span>Ofertă</span></a>
</nav>

<div class="quick-contact" id="quickContact"></div>
<button class="to-top" id="toTop" aria-label="Înapoi sus">↑</button>

<div class="search-overlay" id="searchOverlay" hidden>
  <div class="search-box">
    <div class="search-input">${ICON.search}<input id="searchInput" placeholder="Caută: roșu, ursuleț, cadou pentru mama..." autocomplete="off" aria-label="Caută"><button class="x" id="searchClose" aria-label="Închide">×</button></div>
    <div class="search-results" id="searchResults"></div>
    <button class="btn btn-sm btn-ghost ai-find" id="aiFind">✨ Descrie ce cauți și te ajută AI-ul</button>
  </div>
</div>

<div class="modal" id="quickView" hidden><div class="modal-card qv"><button class="modal-x" aria-label="Închide">×</button><div class="qv-body"></div></div></div>
<div class="modal" id="compareModal" hidden><div class="modal-card wide"><button class="modal-x" aria-label="Închide">×</button><h3>Compară buchete</h3><div class="compare-table"></div></div></div>
<div class="compare-bar" id="compareBar" hidden><span><b id="compareN">0</b> buchete de comparat</span><button class="btn btn-sm" id="compareGo">Compară</button><button class="link" id="compareClear">Golește</button></div>
<div class="modal" id="popup" hidden><div class="modal-card popup"><button class="modal-x" aria-label="Închide">×</button><img src="${img('img/logo.jpg')}" alt="" width="80" height="80"><h3 id="popupTitle"></h3><p id="popupText"></p>
  <form id="popupForm"><input name="contact" placeholder="Telefon sau email" required><button class="btn btn-wide">Vreau să fiu anunțat</button><p class="form-msg"></p></form>
  <a class="popup-ig" href="${config.socials.instagram}" target="_blank" rel="noopener">sau urmărește-ne pe Instagram @petals.vivi</a></div></div>

<div class="lightbox" id="lightbox" hidden><button class="lb-close" aria-label="Închide">×</button><button class="lb-prev" aria-label="Anterior">‹</button><img alt=""><button class="lb-next" aria-label="Următor">›</button></div>
<div class="toast" id="toast" role="status"></div>

<button class="chat-fab" id="chatFab" aria-label="Deschide chat"><svg viewBox="0 0 24 24"><path d="M4 4h16a2 2 0 012 2v10a2 2 0 01-2 2H8l-4 4V6a2 2 0 012-2z"/></svg></button>
<div class="chat" id="chat" hidden>
  <div class="chat-head"><img src="${img('img/logo.jpg')}" alt=""><div><b>Asistent Petals.vivi</b><small>Răspunde imediat · scrie „vreau un om” pentru noi</small></div><button class="chat-x" aria-label="Închide">×</button></div>
  <div class="chat-body" id="chatBody"></div>
  <div class="chat-quick" id="chatQuick"><button>Cât costă un buchet?</button><button>Ce culori aveți?</button><button>Vreau să vorbesc cu un om</button></div>
  <form class="chat-input" id="chatForm"><input placeholder="Scrie un mesaj..." maxlength="600" autocomplete="off" aria-label="Mesaj"><button aria-label="Trimite"><svg viewBox="0 0 24 24"><path d="M2 21l21-9L2 3v7l15 2-15 2z"/></svg></button></form>
</div>

<script>window.SITE=${JSON.stringify({ mode, base: B, links: Object.fromEntries([...NAV.map(([k]) => [k, L(k)]), ['favorite', L('favorite')], ['oferta', L('oferta')]]), productLink: mode === 'server' ? '/produs/{id}' : 'produs-{id}.html', socials: config.socials })};</script>
${preview ? `<script src="api-core.js"></script><script src="js/mock-api.js"></script>` : ''}${scripts}
<script src="${img('js/app.js')}" defer></script>
</body>
</html>`;
  }

  const crumbs = (items) => `<nav class="crumbs" aria-label="Breadcrumb">${items.map(([t, h], i) => i < items.length - 1 ? `<a href="${h}">${esc(t)}</a><span>›</span>` : `<span aria-current="page">${esc(t)}</span>`).join('')}</nav>`;
  const crumbLd = items => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map(([t, h], i) => ({ '@type': 'ListItem', position: i + 1, name: t, item: abs(h) })) });
  const head = (eyebrow, title, sub, tag = 'h2') => `<div class="head"><p class="eyebrow">${eyebrow}</p><${tag} class="h-title">${title}</${tag}>${sub ? `<p class="sub">${sub}</p>` : ''}</div>`;
  const ABOUT = ['La Petalchemy, transformăm florile în mici opere de artă, create pentru a transmite emoții și pentru a păstra amintiri frumoase.',
    'Suntem pasionați de frumusețea detaliilor și realizăm cu grijă buchete decorative din trandafiri de săpun și satin, fiecare aranjament fiind conceput cu atenție, creativitate și multă dragoste.',
    'Fie că îți dorești un cadou special pentru o persoană dragă, o surpriză romantică sau un buchet care să marcheze un moment important, la noi găsești aranjamente elegante și deosebite, pregătite să aducă zâmbete.',
    'Punem accent pe originalitate, calitate și atenția acordată fiecărui detaliu, pentru ca fiecare comandă să fie la fel de specială precum persoana care o primește.'];
  const SKEL = n => Array.from({ length: n }, () => '<div class="card-skel"><i></i><b></b><b></b></div>').join('');

  const pages = {
    acasa: (products) => layout('acasa', {
      description: `Buchete handmade din trandafiri de săpun și satin, personalizate cu mesaj, ursuleț și fluturi. ${config.delivery.join('. ')}.`,
      body: `
<section class="hero">
  <div class="hero-text">
    <p class="eyebrow">Handmade cu dragoste</p>
    <h1>Flori care păstrează emoția</h1>
    <p class="lead">Buchete decorative din trandafiri de săpun și satin, lucrate manual și personalizate pentru persoana ta dragă.</p>
    <div class="hero-cta"><a href="${L('catalog')}" class="btn">Vezi catalogul</a><a href="${L('cadouri')}" class="btn btn-ghost">🎁 Ghid de cadouri</a></div>
    <ul class="hero-points"><li>🌹 Nu se ofilesc</li><li>🎀 Personalizabile</li><li>📍 ${esc(config.delivery[0])}</li></ul>
  </div>
  <div class="hero-slider" id="heroSlider">
    ${['royal-love', 'curcubeu', 'teddy-love', 'la-multi-ani-mami', 'tiffany', 'duo-plusuri-mov'].map((s, i) => `<img src="${img('img/b/' + s + '.jpg')}" alt="Buchet de trandafiri de săpun Petals.vivi" ${i ? 'loading="lazy"' : 'fetchpriority="high"'} class="${i ? '' : 'active'}">`).join('')}
    <div class="dots"></div>
  </div>
</section>
<div class="marquee" aria-hidden="true"><div class="track">${(() => { const a = [...products.flatMap(p => p.images), ...colors.slice(0, 8).map(c => c.image)]; return [...a, ...a].map(s => `<img src="${img(s)}" alt="" loading="lazy">`).join(''); })()}</div></div>
<section class="section">
  ${head('Preferatele clienților', 'Buchete recomandate', 'Cele mai iubite modele – fiecare poate fi adaptat după gustul tău.')}
  <div class="grid" id="featuredGrid" data-filter="featured">${SKEL(3)}</div>
  <div class="center"><a href="${L('catalog')}" class="btn btn-ghost">Toate buchetele →</a></div>
</section>
<section class="section split">
  <div class="split-img"><img src="${img('img/culori/r09.jpg')}" alt="Trandafiri de săpun roz" loading="lazy"><img src="${img('img/culori/r08.jpg')}" alt="Trandafiri de săpun turcoaz" loading="lazy"><img src="${img('img/culori/r16.jpg')}" alt="Trandafiri de săpun mov" loading="lazy"><img src="${img('img/culori/r06.jpg')}" alt="Trandafiri de săpun portocalii" loading="lazy"></div>
  <div><p class="eyebrow">${colors.length}+ nuanțe</p><h2>Alege-ți culorile</h2><p class="sub left">Peste 90 de nuanțe de trandafiri, inclusiv bicolori, plus zeci de modele de celofan – combină-le cum îți place.</p><a href="${L('culori')}" class="btn">Vezi catalogul de culori</a></div>
</section>
<section class="section quiz-teaser">
  <div class="card center-card"><p class="eyebrow">Nu știi ce să alegi?</p><h2>Ghidul de cadouri</h2><p class="sub">Răspunde la 4 întrebări rapide și îți recomandăm buchetul potrivit pentru persoana și ocazia ta.</p><a href="${L('cadouri')}" class="btn">Începe quiz-ul 🎁</a></div>
</section>
<section class="section">
  ${head('Ce spun clienții', 'Recenzii')}
  <div class="review-list" id="homeReviews" data-limit="3"></div>
  <div class="center"><a href="${L('recenzii')}" class="btn btn-ghost">Toate recenziile →</a></div>
</section>
<section class="section recent-wrap" id="recentWrap" hidden>${head('Ai văzut recent', 'Vizualizate recent')}<div class="grid small" id="recentGrid"></div></section>`,
    }),

    catalog: (products) => layout('catalog', {
      title: 'Catalog buchete', description: 'Exemple de buchete handmade din trandafiri de săpun și satin realizate pe comandă: romantice, delicate, cu ursuleț sau cu mesaj personalizat.',
      jsonld: [crumbLd([['Acasă', L('acasa')], ['Catalog', L('catalog')]]), { '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: products.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(L('produs', p.id)), name: p.name })) }],
      body: `
<section class="section">
  ${crumbs([['Acasă', L('acasa')], ['Catalog', '']])}
  ${head('Lucrări realizate', 'Catalog', 'Acestea sunt exemple din buchetele făcute până acum. Fiecare buchet este unic și se realizează pe comandă – alegi culorile, mărimea, ambalajul și detaliile, iar noi îl creăm special pentru tine.', 'h1')}
  <div class="pal-links">
    <a class="pal-link card" href="${L('culori')}"><span>🌹</span><b>Paleta de culori trandafiri</b><small>${colors.length} culori, inclusiv bicolori</small></a>
    <a class="pal-link card" href="${L('culori')}#celofan"><span>🎀</span><b>Paleta de culori celofan</b><small>${celofan.length} modele de ambalaj</small></a>
  </div>
  <div class="grid" id="catalogGrid">${SKEL(6)}</div>
  <div class="card center-card catalog-cta"><h2 class="h2-sm">Vrei ceva doar al tău?</h2><p class="sub">Inspiră-te din modelele de mai sus și din <a href="${L('culori')}">catalogul de culori</a>, apoi spune-ne cum îți imaginezi buchetul.</p><a class="btn" href="${L('oferta')}">Cere un buchet personalizat</a></div>
</section>
<section class="section recent-wrap" id="recentWrap" hidden>${head('Ai văzut recent', 'Vizualizate recent')}<div class="grid small" id="recentGrid"></div></section>
<noscript><ul>${products.map(p => `<li><a href="${L('produs', p.id)}">${esc(p.name)}</a></li>`).join('')}</ul></noscript>`,
    }),

    produs: (p, products) => {
      const items = [['Acasă', L('acasa')], ['Catalog', L('catalog')], [p.name, L('produs', p.id)]];
      const faq = [
        ['Din ce sunt făcuți trandafirii?', 'Trandafirii sunt din săpun decorativ și satin, lucrați manual. Nu se ofilesc și își păstrează forma.'],
        ['Pot schimba culorile?', 'Da. Poți alege orice combinație din pagina Culori sau ne poți descrie nuanța dorită.'],
        ['Pot adăuga un mesaj?', 'Da, scriem mesajul tău pe o panglică de satin.'],
        ['Cum se livrează?', config.delivery.join('. ') + '.'],
        ['Cum îl întrețin?', 'Păstrează buchetul ferit de umezeală și de soare direct. Praful se poate îndepărta ușor cu un uscător de păr pe aer rece.'],
      ];
      return layout('produs', {
        title: p.name.length > 20 ? p.name : p.name + ' – buchet trandafiri de săpun', description: p.description.length > 160 ? p.description.slice(0, p.description.lastIndexOf(' ', 155)) + '…' : p.description, product: p.id, canonical: L('produs', p.id), ogImage: p.images[0],
        jsonld: [crumbLd(items),
          { '@context': 'https://schema.org', '@type': 'Product', name: p.name, description: p.description, image: p.images.map(i => config.url + '/' + i), brand: { '@type': 'Brand', name: config.name }, material: 'Săpun decorativ și satin', color: p.colors.join(', '),
            ...(p.price ? { offers: { '@type': 'Offer', priceCurrency: 'RON', price: String(p.price).replace(/[^\d.]/g, ''), availability: 'https://schema.org/InStock' } } : {}),
            ...(p.rating ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: p.rating, reviewCount: p.reviewCount } } : {}) },
          { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }],
        body: `
<section class="section product-page">
  ${crumbs(items.map(([t, h], i) => [t, i === 2 ? '' : h]))}
  <div class="pp">
    <div class="pp-gallery">
      <div class="pp-main"><img id="ppMain" src="${img(p.images[0])}" alt="${esc(p.name)} – buchet trandafiri de săpun" width="800" height="1000"><div class="p-tags">${p.badges.map(b => `<span>${esc(b)}</span>`).join('')}</div></div>
      ${p.images.length > 1 ? `<div class="pp-thumbs">${p.images.map((s, i) => `<button class="${i ? '' : 'on'}" data-src="${img(s)}" aria-label="Poza ${i + 1}"><img src="${img(s)}" alt="" loading="lazy"></button>`).join('')}</div>` : ''}
    </div>
    <div class="pp-info">
      <p class="eyebrow">${esc(p.style.join(' · '))}</p>
      <h1 class="pp-title">${esc(p.name)}</h1>
      <div class="pp-rating" id="ppRating"></div>
      <p class="pp-price">${p.price ? esc(p.price) : 'Preț la cerere – depinde de mărime și personalizare'}</p>
      <p class="pp-desc">${esc(p.description)}</p>
      <ul class="benefits">${p.benefits.map(b => `<li>${esc(b)}</li>`).join('')}</ul>
      <div class="pp-addons"><span class="lbl">Completează cadoul</span><div class="chips" id="addons">${['Ursuleț croșetat', 'Panglică cu mesaj', 'Fluturi aurii', 'Strasuri', 'Mai mulți trandafiri'].map(a => `<button type="button" class="chip" data-addon="${a}">+ ${a}</button>`).join('')}</div></div>
      <div class="pp-actions">
        <a class="btn" id="ppOrder" href="${L('oferta')}?produs=${encodeURIComponent(p.id)}">Cere ofertă pentru acest buchet</a>
        <button class="btn btn-ghost fav-btn" data-fav="${p.id}" aria-label="Adaugă la favorite">${ICON.heart}<span>Favorite</span></button>
        <button class="btn btn-ghost" data-compare="${p.id}">⇄ Compară</button>
      </div>
      <p class="pp-delivery">📍 ${esc(config.delivery.join(' · '))}</p>
      <button class="link ask-ai" id="askAi">💬 Întreabă asistentul despre acest buchet</button>
    </div>
  </div>

  <div class="pp-who">
    <div class="card"><h3>Pentru cine este?</h3><ul>${p.forWho.map(x => `<li>✓ ${esc(x)}</li>`).join('')}</ul></div>
    <div class="card"><h3>Pentru cine NU este?</h3><ul>${p.notFor.map(x => `<li>– ${esc(x)}</li>`).join('')}</ul></div>
    <div class="card"><h3>Ocazii potrivite</h3><div class="tags">${p.occasions.map(o => `<span>${esc(o)}</span>`).join('')}</div></div>
  </div>

  <details class="specs card" open><summary>Detalii buchet</summary>
    <table><tbody>
      <tr><th>Material</th><td>Trandafiri din săpun decorativ și satin</td></tr>
      <tr><th>Mărime</th><td>${esc(p.size)}</td></tr>
      <tr><th>Culori</th><td>${esc(p.colors.join(', '))} <a href="${L('culori')}">· alege alte culori</a></td></tr>
      <tr><th>Ambalaj</th><td>${esc(p.wrap)}</td></tr>
      <tr><th>Decorațiuni</th><td>${esc(p.accessories.join(', '))}</td></tr>
      <tr><th>Personalizare</th><td>Da – culori, mesaj, ursuleț, fluturi, număr de trandafiri</td></tr>
      <tr><th>Livrare</th><td>${esc(config.delivery.join('; '))}</td></tr>
    </tbody></table>
  </details>

  <details class="specs card"><summary>Întrebări frecvente</summary>
    ${faq.map(([q, a]) => `<div class="faq"><b>${esc(q)}</b><p>${esc(a)}</p></div>`).join('')}
  </details>

  <div class="pp-split">
    <div><h2 class="h2-sm">Recenzii</h2><div id="ppReviews" class="review-list single"></div>
      <a class="btn btn-ghost btn-sm" href="${L('recenzii')}?produs=${p.id}#scrie">Scrie o recenzie</a></div>
    <div><h2 class="h2-sm">Întrebări și răspunsuri</h2><div id="ppQa"></div>
      <form class="qa-form" id="qaForm"><input name="name" placeholder="Numele tău (opțional)" maxlength="60"><textarea name="question" rows="2" placeholder="Ai o întrebare despre acest buchet?" required maxlength="500"></textarea><button class="btn btn-sm">Trimite întrebarea</button><p class="form-msg"></p></form></div>
  </div>
</section>
<section class="section">${head('Poate îți place și', 'Buchete similare')}<div class="grid small" id="similarGrid" data-similar="${p.id}"></div>
  <div class="alt-row" id="altRow"></div></section>
<section class="section recent-wrap" id="recentWrap" hidden>${head('Ai văzut recent', 'Vizualizate recent')}<div class="grid small" id="recentGrid"></div></section>`,
      });
    },

    culori: () => {
      const simple = colors.filter(c => c.type !== 'bicolor'), bi = colors.filter(c => c.type === 'bicolor');
      const card = (c, k, grid) => `
      <div class="color-card" data-name="${esc(c.name)}" data-family="${esc(c.family || '')}">
        <div class="c-img" data-k="${k}"><img src="${img(c.image)}" alt="Trandafiri de săpun ${esc(c.name)}" loading="lazy"></div>
        <div class="c-body"><span class="c-dot" style="background:${esc(c.hex)}"></span><b>${esc(c.name)}</b><button class="c-add" type="button" aria-label="Alege ${esc(c.name)}">+</button></div>
      </div>`;
      return layout('culori', {
      title: 'Paleta de culori – trandafiri și celofan', description: `${simple.length} culori de trandafiri din săpun, ${bi.length} trandafiri bicolori și ${celofan.length} modele de celofan pentru buchetul tău.`,
      jsonld: [crumbLd([['Acasă', L('acasa')], ['Culori', L('culori')]])],
      body: `
<section class="section">
  ${crumbs([['Acasă', L('acasa')], ['Culori', '']])}
  ${head('Alege-ți combinația', 'Paleta de culori', 'Alege culoarea trandafirilor și modelul de celofan, iar noi creăm buchetul exact cum ți-l dorești.', 'h1')}
  <div class="pal-tabs" role="tablist">
    <button class="pal-tab on" role="tab" data-tab="trandafiri" aria-selected="true">🌹 Trandafiri</button>
    <button class="pal-tab" role="tab" data-tab="bicolori" aria-selected="false">🌷 Trandafiri bicolori</button>
    <button class="pal-tab" role="tab" data-tab="celofan" aria-selected="false">🎀 Celofan</button>
  </div>
  <div class="pal-panel" data-panel="trandafiri">
    <p class="sub pal-note">Acestea sunt doar o parte dintre culorile disponibile. Dacă îți dorești o altă nuanță, o combinație specială sau un buchet personalizat, scrie-mi în privat. Îl voi realiza cu drag, în funcție de preferințele tale și de disponibilitatea florilor.</p>
    <div class="color-filter chips" id="colorFamily"></div>
    <div class="color-grid" id="colorGrid">${simple.map((c, k) => card(c, k)).join('')}</div>
  </div>
  <div class="pal-panel" data-panel="bicolori" hidden>
    <p class="sub pal-note">Trandafiri în două nuanțe, pentru un buchet și mai deosebit. Apasă pe + ca să-i adaugi la cererea ta de ofertă.</p>
    <div class="color-grid" id="biGrid">${bi.map((c, k) => card(c, k)).join('')}</div>
  </div>
  <div class="pal-panel" data-panel="celofan" hidden>
    <p class="sub pal-note">Alege modelul de celofan (ambalaj) preferat – apasă pe + și îl adăugăm automat în cererea ta de ofertă.</p>
    <div class="color-grid cel-grid" id="celGrid">${celofan.map((c, k) => `
      <div class="color-card cel-card" data-name="${esc(c.name)}">
        <div class="c-img" data-k="${k}"><img src="${img(c.image)}" alt="${esc(c.name)} – ambalaj buchet" loading="lazy"></div>
        <div class="c-body"><span class="cel-nr">${c.id}</span><b>${esc(c.name)}</b><button class="c-add" type="button" aria-label="Alege ${esc(c.name)}">+</button></div>
      </div>`).join('')}</div>
  </div>
  <div class="color-bar" id="colorBar" hidden><span>Ai ales: <b id="colorChosen"></b></span><a class="btn btn-sm" href="${L('oferta')}">Cere ofertă</a></div>
</section>`,
      });
    },

    cadouri: () => layout('cadouri', {
      title: 'Ghid de cadouri – quiz', description: 'Răspunde la 4 întrebări și află ce buchet din trandafiri de săpun se potrivește persoanei și ocaziei tale.',
      jsonld: [crumbLd([['Acasă', L('acasa')], ['Ghid cadouri', L('cadouri')]])],
      body: `
<section class="section">
  ${crumbs([['Acasă', L('acasa')], ['Ghid cadouri', '']])}
  ${head('Quiz rapid', 'Ghid de cadouri', 'Răspunde la câteva întrebări și îți spunem ce buchet i-ar plăcea cel mai mult.', 'h1')}
  <div class="quiz card" id="quiz">
    <div class="quiz-progress"><i id="quizBar"></i></div>
    <div class="quiz-steps">
      <div class="q-step on" data-key="who"><h3>Pentru cine este cadoul?</h3><div class="q-opts">${['Partenera mea', 'Mama', 'O prietenă', 'Fiica / sora', 'O colegă', 'Pentru mine'].map(o => `<button type="button">${o}</button>`).join('')}</div></div>
      <div class="q-step" data-key="occasion"><h3>Care e ocazia?</h3><div class="q-opts">${['Zi de naștere', 'Aniversare', "Valentine's Day", '8 Martie', 'Ziua mamei', 'Cerere în căsătorie', 'Mulțumire', 'Doar așa'].map(o => `<button type="button">${o}</button>`).join('')}</div></div>
      <div class="q-step" data-key="style"><h3>Ce stil îi place?</h3><div class="q-opts">${['Romantic', 'Elegant', 'Delicat', 'Jucăuș', 'Modern'].map(o => `<button type="button">${o}</button>`).join('')}</div></div>
      <div class="q-step" data-key="color"><h3>Ce culoare preferă?</h3><div class="q-opts">${['Roșu', 'Roz', 'Fucsia', 'Alb', 'Portocaliu / piersică', 'Mov / lila', 'Albastru', 'Nu știu – surprinde-mă'].map(o => `<button type="button">${o}</button>`).join('')}</div></div>
    </div>
    <div class="quiz-nav"><button class="link" id="quizBack" hidden>← Înapoi</button><span class="muted" id="quizStep">Pasul 1 din 4</span></div>
  </div>
  <div class="quiz-result" id="quizResult" hidden>
    <div class="card"><p class="eyebrow">Recomandarea noastră</p><p class="quiz-note" id="quizNote"></p></div>
    <div class="grid" id="quizGrid"></div>
    <div class="center"><button class="btn btn-ghost" id="quizRestart">Reia quiz-ul</button> <a class="btn" href="${L('oferta')}" id="quizOffer">Cere ofertă</a></div>
  </div>
</section>
<section class="section"><div class="card center-card"><h2>Ai deja o idee?</h2><p class="sub">Descrie-o cu cuvintele tale și îți găsim buchetul potrivit.</p>
  <form class="finder-row" id="finderForm"><input id="finderQ" placeholder="ex: cadou delicat pentru mama, în roz"><button class="btn">Găsește</button></form><p class="finder-note" id="finderNote"></p><div class="grid small" id="finderGrid"></div></div></section>`,
    }),

    despre: () => layout('despre', {
      title: 'Despre noi – Petalchemy', description: ABOUT[0],
      jsonld: [crumbLd([['Acasă', L('acasa')], ['Despre', L('despre')]])],
      body: `
<section class="section about">
  <div class="about-img"><img src="${img('img/b/roz-prafuit.jpg')}" alt="Buchet Petalchemy" loading="lazy"><img src="${img('img/b/curcubeu-lila.jpg')}" alt="Buchet Curcubeu Lila" class="small" loading="lazy"></div>
  <div class="about-text">
    ${crumbs([['Acasă', L('acasa')], ['Despre', '']])}
    <h1 class="h-title">Despre noi – Petalchemy 🌹</h1>
    ${ABOUT.map(t => `<p>${t}</p>`).join('')}
    <p class="signature">Petalchemy – Flori care nu spun doar o poveste, ci păstrează emoția pentru mai mult timp. 🌸</p>
  </div>
</section>
<section class="section steps">
  ${head('Cum lucrăm', 'De la idee la buchet')}
  <ol class="how">
    <li><b>1. Alegi</b><span>un model din catalog sau culorile tale preferate</span></li>
    <li><b>2. Ne scrii</b><span>prin „Cere ofertă” sau pe Instagram, cu ideea ta</span></li>
    <li><b>3. Creăm</b><span>buchetul manual, cu grijă la fiecare detaliu</span></li>
    <li><b>4. Primești</b><span>${esc(config.delivery.join(' sau ').toLowerCase())}</span></li>
  </ol>
</section>`,
    }),

    recenzii: (products) => layout('recenzii', {
      title: 'Recenzii clienți', description: 'Ce spun clienții despre buchetele Petals.vivi din trandafiri de săpun și satin.',
      jsonld: [crumbLd([['Acasă', L('acasa')], ['Recenzii', L('recenzii')]])],
      body: `
<section class="section">
  ${crumbs([['Acasă', L('acasa')], ['Recenzii', '']])}
  ${head('Ce spun clienții', 'Recenzii', '', 'h1')}
  <div class="rev-summary card" id="revSummary"></div>
  <div class="rev-tools chips" id="revFilter"></div>
  <div class="review-list" id="reviewList"></div>
  <form class="card review-form" id="reviewForm">
    <h2 class="h2-sm" id="scrie">Lasă o recenzie</h2>
    <div class="stars-input" data-k="rating" role="radiogroup" aria-label="Nota generală">${'<button type="button">★</button>'.repeat(5)}</div>
    <div class="sub-ratings">${[['aspect', 'Aspect'], ['calitate', 'Calitate'], ['ambalare', 'Ambalare']].map(([k, t]) => `<div><span>${t}</span><div class="stars-input sm" data-k="${k}">${'<button type="button">★</button>'.repeat(5)}</div></div>`).join('')}</div>
    <label>Buchetul<select name="product"><option value="">— alege (opțional) —</option>${products.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select></label>
    <label>Nume<input name="name" required maxlength="60" placeholder="Numele tău"></label>
    <label>Recenzia ta<textarea name="text" required maxlength="800" rows="4" placeholder="Cum ți s-a părut buchetul?"></textarea></label>
    <label class="file-l">Adaugă o poză (opțional)<input type="file" name="photo" accept="image/*"></label>
    <img class="photo-prev" id="photoPrev" hidden alt="">
    <button class="btn" type="submit">Trimite recenzia</button>
    <p class="form-msg" aria-live="polite"></p>
  </form>
</section>`,
    }),

    oferta: (products) => layout('oferta', {
      title: 'Cere ofertă', description: 'Spune-ne ce buchet îți dorești și lasă-ne numărul de telefon – te sunăm cu prețul și toate detaliile.',
      jsonld: [crumbLd([['Acasă', L('acasa')], ['Cere ofertă', L('oferta')]])],
      body: `
<section class="section offer">
  <div class="offer-info">
    ${crumbs([['Acasă', L('acasa')], ['Cere ofertă', '']])}
    <p class="eyebrow">Comandă</p>
    <h1 class="h-title">Cere ofertă</h1>
    <p>Spune-ne ce buchet îți dorești și lasă-ne numărul de telefon – te sunăm noi cu prețul și toate detaliile.</p>
    <ul class="checks"><li>Răspundem rapid</li><li>Personalizare după dorința ta</li><li>Fără obligații</li>${config.delivery.map(d => `<li>${esc(d)}</li>`).join('')}</ul>
  </div>
  <form class="card offer-form" id="offerForm">
    <div class="row"><label>Nume<input name="name" required maxlength="80" placeholder="Numele tău" autocomplete="name"></label>
    <label>Telefon<input name="phone" type="tel" required placeholder="07xx xxx xxx" autocomplete="tel"></label></div>
    <div class="field"><span class="lbl">Ce buchet îți place?</span><div class="chips" id="productChips">${[...products.map(p => p.name), 'Buchet personalizat (altceva)'].map(n => `<button type="button" class="chip" data-n="${esc(n)}">${esc(n)}</button>`).join('')}</div></div>
    <div class="field"><span class="lbl">Culori trandafiri alese <a href="${L('culori')}">(vezi paleta)</a></span><div class="chips" id="colorChips"><span class="muted" style="text-transform:none;letter-spacing:0;font-weight:400">Nicio culoare aleasă încă – le poți alege din paleta de culori.</span></div></div>
    <div class="field"><span class="lbl">Celofan ales <a href="${L('culori')}#celofan">(vezi paleta)</a></span><div class="chips" id="celChips"><span class="muted" style="text-transform:none;letter-spacing:0;font-weight:400">Niciun model ales încă – îl poți alege din paleta de celofan.</span></div></div>
    <div class="field"><span class="lbl">Extra</span><div class="chips" id="extraChips">${['Ursuleț croșetat', 'Panglică cu mesaj', 'Fluturi aurii', 'Strasuri', 'Mai mulți trandafiri'].map(n => `<button type="button" class="chip" data-n="${n}">${n}</button>`).join('')}</div></div>
    <div class="row"><label>Ocazia<input name="occasion" maxlength="60" placeholder="ex: zi de naștere"></label><label>Când îți trebuie?<input name="date" type="date"></label></div>
    <label>Detalii<textarea name="details" rows="4" maxlength="1500" placeholder="Mesajul de pe panglică, număr de trandafiri, alte idei..."></textarea></label>
    <button class="btn btn-wide" type="submit">Trimite cererea</button>
    <p class="form-msg" aria-live="polite"></p>
  </form>
</section>`,
    }),

    contact: () => layout('contact', {
      title: 'Contact', description: `Contactează Petals.vivi pe Instagram, TikTok sau Facebook. ${config.delivery.join('. ')}.`,
      jsonld: [crumbLd([['Acasă', L('acasa')], ['Contact', L('contact')]])],
      body: `
<section class="section contact">
  ${crumbs([['Acasă', L('acasa')], ['Contact', '']])}
  ${head('Hai să vorbim', 'Contact', 'Scrie-ne un mesaj privat – îți răspundem personal.', 'h1')}
  <div class="socials">
    <a class="social ig" href="${config.socials.instagram}" target="_blank" rel="noopener">${ICON.ig}<span><b>Instagram</b>@petals.vivi</span></a>
    <a class="social tt" href="${config.socials.tiktok}" target="_blank" rel="noopener">${ICON.tt}<span><b>TikTok</b>@petals.vivi</span></a>
    <a class="social fb" href="${config.socials.facebook}" target="_blank" rel="noopener">${ICON.fb}<span><b>Facebook</b>Iuliana Viviana</span></a>
    <span id="contactExtra"></span>
  </div>
  <div class="contact-grid">
    <div class="card"><h3>📍 Livrare</h3>${config.delivery.map(d => `<p>${esc(d)}</p>`).join('')}</div>
    <div class="card"><h3>✉️ Întrebare rapidă</h3>
      <form id="quickForm" class="qa-form"><input name="name" placeholder="Numele tău" required maxlength="60"><input name="phone" type="tel" placeholder="Telefon" required><textarea name="details" rows="3" placeholder="Întrebarea ta" required maxlength="800"></textarea><button class="btn btn-sm">Trimite</button><p class="form-msg"></p></form></div>
  </div>
</section>`,
    }),

    favorite: () => layout('favorite', {
      title: 'Favorite', description: 'Buchetele tale salvate.',
      body: `
<section class="section">
  ${head('Lista ta', 'Favorite ♥', 'Buchetele salvate rămân aici – poți cere ofertă pentru toate odată.', 'h1')}
  <div class="grid" id="favGrid"></div>
  <div class="empty-state" id="favEmpty" hidden><p>Nu ai salvat încă niciun buchet. Apasă ♥ pe modelele care îți plac.</p><a class="btn" href="${L('catalog')}">Vezi catalogul</a></div>
  <div class="center" id="favActions" hidden><a class="btn" id="favOffer" href="${L('oferta')}?favorite=1">Cere ofertă pentru favorite</a> <button class="btn btn-ghost" id="favCompare">Compară favoritele</button></div>
</section>`,
    }),

    404: () => layout('404', { title: 'Pagina nu există', description: 'Pagina căutată nu există.', body: `<section class="section"><div class="card center-card"><h1 class="h-title">Ups! 🥀</h1><p class="sub">Pagina căutată nu există.</p><a class="btn" href="${L('catalog')}">Vezi catalogul</a></div></section>` }),
  };
  return { pages, L, layout };
};
