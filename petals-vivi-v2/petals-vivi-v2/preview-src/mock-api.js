// PREVIZUALIZARE: înlocuiește serverul. Datele se țin în browserul tău (localStorage).
(() => {
  const KEY = 'pv_preview_db2'; let mem = null;
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || mem; } catch { return mem; } };
  const save = db => { mem = db; try { localStorage.setItem(KEY, JSON.stringify(db)); } catch {} };
  const D = window.PREVIEW_DATA;
  const core = PetalsCore.create({ products: D.products, colors: D.colors, config: D.config, load, save, ai: null });
  const TOKEN = 'preview-token';
  const realFetch = window.fetch.bind(window);
  const res = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
  window.fetch = async (url, opts = {}) => {
    const u = String(url); const i = u.indexOf('api/');
    if (i < 0 || /^https?:/.test(u) && !u.startsWith(location.origin)) return realFetch(url, opts);
    const [path, q] = u.slice(i + 4).split('?');
    const body = opts.body ? JSON.parse(opts.body) : {};
    await new Promise(r => setTimeout(r, path === 'chat' || path === 'finder' ? 600 : 40));
    if (path === 'admin/login') return body.password === 'admin' ? res({ token: TOKEN }) : res({ error: 'Parolă greșită (în previzualizare parola e: admin)' }, 401);
    if (path === 'admin/seo-audit') return res({ error: 'doar pe server' }, 400);
    const auth = opts.headers && String(opts.headers.Authorization || '').includes(TOKEN);
    const ua = navigator.userAgent;
    const r = await core.handle(opts.method || 'GET', path, { query: Object.fromEntries(new URLSearchParams(q || '')), body, admin: auth,
      device: /ipad|tablet/i.test(ua) ? 'Tabletă' : /mobile|android|iphone/i.test(ua) ? 'Mobil' : 'Desktop' });
    return res(r.data, r.status);
  };
})();
