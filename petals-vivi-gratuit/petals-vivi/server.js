// Petals.vivi – server (Express). Datele stau în data/db.json.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const express = require('express');

const envFile = path.join(__dirname, '.env');
if (fs.existsSync(envFile)) for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
}
process.env.TZ = process.env.TZ || 'Europe/Bucharest';
const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'schimba-parola';
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY || '';
const CLAUDE_MODEL = process.env.CLAUDE_MODEL || 'claude-haiku-5-5';

const read = f => JSON.parse(fs.readFileSync(path.join(__dirname, f), 'utf8'));
const config = read('site.config.json');
if (process.env.SITE_URL) config.url = process.env.SITE_URL;
const products = read('products.json');
const colors = read('colors.json');

// ---------- stocare ----------
const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
fs.mkdirSync(DATA_DIR, { recursive: true });
let db = null;
try { db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); } catch { db = {}; }
let saveTimer = null;
const save = d => {
  db = d; clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { fs.writeFileSync(DB_FILE + '.tmp', JSON.stringify(db)); fs.renameSync(DB_FILE + '.tmp', DB_FILE); }, 300);
};

// ---------- Claude ----------
async function ai(system, messages, max_tokens = 400) {
  if (!ANTHROPIC_API_KEY) return null;
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: CLAUDE_MODEL, max_tokens, system, messages }),
    });
    const data = await r.json();
    const t = data?.content?.find(c => c.type === 'text')?.text;
    if (!t) console.error('Claude API:', JSON.stringify(data).slice(0, 300));
    return t || null;
  } catch (e) { console.error('Claude API error', e.message); return null; }
}

const core = require('./api-core').create({ products, colors, config, load: () => db, save, ai: ANTHROPIC_API_KEY ? ai : null });
const R = require('./render')({ config, colors, celofan: JSON.parse(require('fs').readFileSync(require('path').join(__dirname, 'celofan.json'), 'utf8')), mode: 'server' });

// ---------- anti-spam ----------
const hits = new Map();
const LIMITS = { offers: 5, reviews: 3, questions: 5, subscribe: 5, chat: 20, finder: 15, recommend: 15, error: 30, 'admin/login': 8 };
function limited(req, key) {
  const max = LIMITS[key]; if (!max) return false;
  const k = req.ip + key, now = Date.now();
  const arr = (hits.get(k) || []).filter(t => now - t < 60000);
  arr.push(now); hits.set(k, arr);
  return arr.length > max;
}
setInterval(() => hits.clear(), 10 * 60000);

const app = express();
app.set('trust proxy', true);
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'X-Frame-Options': 'SAMEORIGIN', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=()' });
  next();
});
app.use(express.json({ limit: '1.2mb' }));

// ---------- admin auth ----------
const tokens = new Map();
app.post('/api/admin/login', (req, res) => {
  if (limited(req, 'admin/login')) return res.status(429).json({ error: 'Prea multe încercări.' });
  const pw = String(req.body.password || '');
  const okPw = pw.length === ADMIN_PASSWORD.length && crypto.timingSafeEqual(Buffer.from(pw), Buffer.from(ADMIN_PASSWORD));
  if (!okPw) return res.status(401).json({ error: 'Parolă greșită' });
  const t = crypto.randomBytes(24).toString('hex');
  tokens.set(t, Date.now() + 7 * 864e5);
  res.json({ token: t });
});

// audit SEO / linkuri – doar pe server (citește fișierele)
app.get('/api/admin/seo-audit', (req, res) => {
  const t = (req.headers.authorization || '').replace('Bearer ', '');
  if (!(tokens.get(t) > Date.now())) return res.status(401).json({ error: 'Neautorizat' });
  const list = core.productList();
  const pagesToCheck = ['acasa', 'catalog', 'culori', 'cadouri', 'despre', 'recenzii', 'oferta', 'contact'].map(k => [k, R.pages[k](list)]).concat(list.map(p => ['produs/' + p.id, R.pages.produs(p, list)]));
  const issues = []; let checked = 0;
  for (const [name, html] of pagesToCheck) {
    checked++;
    const title = (html.match(/<title>(.*?)<\/title>/) || [])[1] || '';
    const desc = (html.match(/name="description" content="(.*?)"/) || [])[1] || '';
    if (title.length < 10 || title.length > 70) issues.push(`${name}: titlul are ${title.length} caractere (ideal 10–70)`);
    if (desc.length < 50 || desc.length > 170) issues.push(`${name}: descrierea are ${desc.length} caractere (ideal 50–170)`);
    if ((html.match(/<h1/g) || []).length !== 1) issues.push(`${name}: are ${(html.match(/<h1/g) || []).length} titluri H1 (ideal 1)`);
    for (const m of html.matchAll(/<img [^>]*src="\/([^"]+)"[^>]*>/g)) {
      if (!fs.existsSync(path.join(__dirname, 'public', m[1]))) issues.push(`${name}: imagine lipsă ${m[1]}`);
      if (/alt=""/.test(m[0]) === false && !/alt="/.test(m[0])) issues.push(`${name}: imagine fără alt ${m[1]}`);
    }
  }
  for (const p of list) for (const i of p.images) if (!fs.existsSync(path.join(__dirname, 'public', i))) issues.push(`Produs ${p.name}: poză lipsă ${i}`);
  res.json({ checked, issues });
});

// ---------- API ----------
app.all('/api/*', async (req, res) => {
  const p = req.path.slice(5);
  if (req.method === 'POST' && limited(req, p)) return res.status(429).json({ error: 'Prea multe cereri. Încearcă din nou peste un minut.' });
  const t = (req.headers.authorization || '').replace('Bearer ', '');
  const ua = req.headers['user-agent'] || '';
  try {
    const r = await core.handle(req.method, p, {
      query: req.query, body: req.body || {}, admin: tokens.get(t) > Date.now(),
      device: /ipad|tablet/i.test(ua) ? 'Tabletă' : /mobile|android|iphone/i.test(ua) ? 'Mobil' : 'Desktop',
    });
    res.status(r.status).json(r.data);
  } catch (e) { console.error(e); res.status(500).json({ error: 'Eroare de server' }); }
});

// ---------- pagini ----------
const html = (res, s, code = 200) => res.status(code).type('html').set('Cache-Control', 'no-cache').send(s);
const list = () => core.productList();
app.get('/', (req, res) => html(res, R.pages.acasa(list())));
for (const k of ['catalog', 'culori', 'cadouri', 'despre', 'recenzii', 'oferta', 'contact', 'favorite']) app.get('/' + k, (req, res) => html(res, R.pages[k](list())));
app.get('/produs/:id', (req, res) => {
  const p = list().find(x => x.id === req.params.id);
  return p ? html(res, R.pages.produs(p, list())) : html(res, R.pages[404](), 404);
});
app.get('/robots.txt', (req, res) => res.type('text').send(`User-agent: *\nDisallow: /admin\nDisallow: /api/\nSitemap: ${config.url}/sitemap.xml\n`));
app.get('/sitemap.xml', (req, res) => {
  const urls = ['/', '/catalog', '/culori', '/cadouri', '/despre', '/recenzii', '/oferta', '/contact', ...list().map(p => '/produs/' + p.id)];
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(u => `<url><loc>${config.url}${u}</loc></url>`).join('')}</urlset>`);
});
app.use('/admin', express.static(path.join(__dirname, 'public/admin'), { extensions: ['html'] }));
app.use(express.static(path.join(__dirname, 'public'), { maxAge: '1h', index: false }));
app.use((req, res) => html(res, R.pages[404](), 404));

app.listen(PORT, () => {
  console.log(`🌸 Petals.vivi rulează pe http://localhost:${PORT}  (admin: /admin)`);
  if (!ANTHROPIC_API_KEY) console.log('ℹ️  ANTHROPIC_API_KEY lipsește – funcțiile AI folosesc răspunsuri automate de bază.');
  if (ADMIN_PASSWORD === 'schimba-parola') console.log('⚠️  Setează ADMIN_PASSWORD în .env!');
});
