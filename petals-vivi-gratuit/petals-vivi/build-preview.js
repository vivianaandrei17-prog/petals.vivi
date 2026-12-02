// Construiește o versiune statică (fără server) pentru previzualizare: node build-preview.js <folder>
const fs = require('fs'), path = require('path');
const out = process.argv[2] || 'dist-preview';
const read = f => JSON.parse(fs.readFileSync(path.join(__dirname, f), 'utf8'));
const config = read('site.config.json'), colors = read('colors.json'), products = read('products.json').map(p => ({ ...p, rating: null, reviewCount: 0, views: 0 }));
const R = require('./render')({ config, colors, celofan: JSON.parse(require('fs').readFileSync(require('path').join(__dirname, 'celofan.json'), 'utf8')), mode: 'static', preview: true });
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
fs.cpSync(path.join(__dirname, 'public/img'), path.join(out, 'img'), { recursive: true });
fs.cpSync(path.join(__dirname, 'public/css'), path.join(out, 'css'), { recursive: true });
fs.cpSync(path.join(__dirname, 'public/js'), path.join(out, 'js'), { recursive: true });
fs.copyFileSync(path.join(__dirname, 'api-core.js'), path.join(out, 'api-core.js'));
const data = `<script>window.PREVIEW_DATA=${JSON.stringify({ config, colors, products: read('products.json') })};</script>`;
fs.copyFileSync(path.join(__dirname, 'preview-src/mock-api.js'), path.join(out, 'js/mock-api.js'));
const inject = html => html.replace('<script src="api-core.js">', data + '<script src="api-core.js">');
const write = (f, html) => fs.writeFileSync(path.join(out, f), inject(html));
write('index.html', R.pages.acasa(products));
for (const k of ['catalog', 'culori', 'cadouri', 'despre', 'recenzii', 'oferta', 'contact', 'favorite']) write(k + '.html', R.pages[k](products));
for (const p of products) write(`produs-${p.id}.html`, R.pages.produs(p, products));
let admin = fs.readFileSync(path.join(__dirname, 'public/admin/index.html'), 'utf8');
admin = admin.replace('<script>\nconst $ =', `${data}<script src="api-core.js"></script><script src="js/mock-api.js"></script>
<script>window.ADMIN_BASE='';window.ADMIN_SITE_LINK=p=>p==='acasa'?'index.html':p.startsWith('produs/')?'produs-'+p.slice(7)+'.html':p+'.html';window.ADMIN_HINT='<small style="color:#8a6f79">Previzualizare – parola: <b>admin</b></small>';</script>
<script>\nconst $ =`);
fs.writeFileSync(path.join(out, 'admin.html'), admin);
console.log('Previzualizare construită în', out, '–', fs.readdirSync(out).length, 'fișiere/foldere');
