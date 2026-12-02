// Construiește site-ul pentru Netlify (gratuit), cu datele în Supabase.
// Netlify rulează automat: node build-static.js   (folderul publicat: dist)
// Variabile (Netlify → Site configuration → Environment variables):
//   SUPABASE_URL, SUPABASE_ANON_KEY, SITE_URL (opțional)
const fs = require('fs'), path = require('path');
const out = path.resolve(__dirname, process.argv[2] || 'dist');
const read = f => JSON.parse(fs.readFileSync(path.join(__dirname, f), 'utf8'));
const config = read('site.config.json');
if (process.env.SITE_URL) config.url = process.env.SITE_URL.replace(/\/$/, '');
const local = fs.existsSync(path.join(__dirname, 'supabase/config.json')) ? read('supabase/config.json') : {};
const supabaseUrl = process.env.SUPABASE_URL || local.url, supabaseKey = process.env.SUPABASE_ANON_KEY || local.anonKey;
if (!supabaseUrl || !supabaseKey) { console.error('\n❌ Lipsesc SUPABASE_URL și SUPABASE_ANON_KEY (pune-le în Netlify → Environment variables).\n'); process.exit(1); }
const colors = read('colors.json'), products = read('products.json');
const pv = products.map(p => ({ ...p, rating: null, reviewCount: 0, views: 0 }));
const DATA = `<script>window.SITE_DATA=${JSON.stringify({ config, colors, products, supabaseUrl, supabaseKey }).replace(/</g, '\\u003c')};</script>`;
const LIBS = `${DATA}<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js"></script><script src="api-core.js"></script><script src="js/supa-api.js"></script>`;
const R = require('./render')({ config, colors, celofan: JSON.parse(require('fs').readFileSync(require('path').join(__dirname, 'celofan.json'), 'utf8')), mode: 'static', scripts: LIBS });

fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
for (const d of ['img', 'css', 'js']) fs.cpSync(path.join(__dirname, 'public', d), path.join(out, d), { recursive: true });
fs.copyFileSync(path.join(__dirname, 'api-core.js'), path.join(out, 'api-core.js'));
fs.copyFileSync(path.join(__dirname, 'static-src/supa-api.js'), path.join(out, 'js/supa-api.js'));
const pages = { 'index.html': R.pages.acasa(pv) };
for (const k of ['catalog', 'culori', 'cadouri', 'despre', 'recenzii', 'oferta', 'contact', 'favorite']) pages[k + '.html'] = R.pages[k](pv);
for (const p of pv) pages[`produs-${p.id}.html`] = R.pages.produs(p, pv);
pages['404.html'] = R.pages[404]();
const issues = [];
for (const [f, html] of Object.entries(pages)) {
  fs.writeFileSync(path.join(out, f), html);
  if (f === '404.html' || f === 'favorite.html') continue;
  const title = (html.match(/<title>(.*?)<\/title>/) || [])[1] || '', desc = (html.match(/name="description" content="(.*?)"/) || [])[1] || '';
  if ((html.match(/<h1/g) || []).length !== 1) issues.push(`${f}: număr H1 ≠ 1`);
  if (title.length > 70) issues.push(`${f}: titlu lung (${title.length})`);
  if (desc.length < 50 || desc.length > 170) issues.push(`${f}: descriere ${desc.length} caractere`);
  for (const m of html.matchAll(/src="(img\/[^"]+)"/g)) if (!fs.existsSync(path.join(out, m[1]))) issues.push(`${f}: lipsește ${m[1]}`);
}
let admin = fs.readFileSync(path.join(__dirname, 'public/admin/index.html'), 'utf8');
admin = admin.replace('<script>\nconst $ =', `${LIBS}<script>window.ADMIN_BASE='';window.ADMIN_NEED_EMAIL=true;window.ADMIN_SITE_LINK=p=>p==='acasa'?'index.html':p.startsWith('produs/')?'produs-'+p.slice(7)+'.html':p+'.html';</script>\n<script>\nconst $ =`);
fs.writeFileSync(path.join(out, 'admin.html'), admin);
const urls = ['', 'catalog', 'culori', 'cadouri', 'despre', 'recenzii', 'oferta', 'contact', ...pv.map(p => 'produs-' + p.id)];
fs.writeFileSync(path.join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(u => `<url><loc>${config.url}/${u}</loc></url>`).join('')}</urlset>`);
fs.writeFileSync(path.join(out, 'robots.txt'), `User-agent: *\nDisallow: /admin\nSitemap: ${config.url}/sitemap.xml\n`);
console.log(`✅ Site construit în ${out} – ${Object.keys(pages).length} pagini.`);
console.log(issues.length ? '⚠️  Audit SEO:\n - ' + issues.join('\n - ') : '✅ Audit SEO: fără probleme.');
