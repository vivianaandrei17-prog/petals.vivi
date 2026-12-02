/* Petals.vivi – varianta gratuită (Netlify + Supabase).
   Interceptează apelurile /api/... ale site-ului și le face direct în Supabase.
   Logica (validări, chatbot, recomandări, statistici) e aceeași din api-core.js. */
(() => {
  const D = window.SITE_DATA;
  const sb = supabase.createClient(D.supabaseUrl, D.supabaseKey, { auth: { persistSession: true, storageKey: 'pv_admin_session' } });
  const PAGE = 1000;
  // rulează logica comună pe o bază „temporară” construită din ce am citit din Supabase
  async function run(method, path, opts, db = {}) {
    let saved = null;
    const core = PetalsCore.create({ products: D.products, colors: D.colors, config: D.config, load: () => db, save: d => { saved = d; }, ai: null });
    const r = await core.handle(method, path, opts);
    return { r, db: saved || db };
  }
  const ok = (data, status = 200) => ({ status, data });
  const rows = r => (r.data || []).map(x => x.data);
  async function all(table, cols = 'data', mod = q => q) {
    let out = [];
    for (let from = 0; from < 50000; from += PAGE) {
      const { data, error } = await mod(sb.from(table).select(cols)).range(from, from + PAGE - 1);
      if (error) throw error;
      out = out.concat(data); if (data.length < PAGE) break;
    }
    return out;
  }
  const getSettings = async () => (await sb.from('settings').select('data').eq('id', 1).maybeSingle()).data?.data || {};
  const getOverrides = async () => Object.fromEntries(((await sb.from('overrides').select('id,data')).data || []).map(o => [o.id, o.data]));
  const publicReviews = async () => rows(await sb.from('reviews').select('data').order('created_at', { ascending: false }));
  const publicDb = async () => ({ settings: await getSettings(), overrides: await getOverrides(), reviews: await publicReviews() });

  async function adminDb(withEvents) {
    const [offers, reviews, questions, subscribers, errors, msgs, flags, liveRows, settings, overrides] = await Promise.all([
      all('offers', 'data', q => q.order('created_at', { ascending: false })), all('reviews', 'data', q => q.order('created_at', { ascending: false })),
      all('questions', 'data', q => q.order('created_at', { ascending: false })), all('subscribers', 'data', q => q.order('created_at', { ascending: false })),
      all('site_errors', 'data', q => q.order('id', { ascending: false }).limit(200)), all('chat_messages', '*', q => q.order('id')),
      all('chat_flags', '*'), all('live', '*', q => q.gt('last_seen', Date.now() - 120000)), getSettings(), getOverrides(),
    ]);
    const chats = {};
    for (const m of msgs) {
      const c = chats[m.sid] || (chats[m.sid] = { id: m.sid, startedAt: m.t, messages: [], page: m.page });
      c.messages.push({ role: m.role, content: m.content, t: m.t, links: m.links || undefined });
      c.updatedAt = m.t; if (m.handoff) c.handoff = true;
    }
    for (const f of flags) if (chats[f.sid]) chats[f.sid].handoffSeen = f.seen;
    const db = { offers: offers.map(x => x.data), reviews: reviews.map(x => x.data), questions: questions.map(x => x.data), subscribers: subscribers.map(x => x.data),
      errors: errors.map(x => x.data), chats, settings, overrides, live: Object.fromEntries(liveRows.map(l => [l.vid, l.data])), events: [], clicks: {} };
    if (withEvents) {
      db.events = await all('events', 't,vid,type,page,product,q,n,device,ref', q => q.gt('t', Date.now() - 120 * 864e5).order('t'));
      for (const c of await all('clicks', 'page')) db.clicks[c.page] = (db.clicks[c.page] || []).concat([[0, 0, 0]]);
    }
    return db;
  }

  async function handle(method, path, query, body) {
    method = method.toUpperCase();
    // ---------- public ----------
    if (path === 'products' || path === 'config' || path === 'finder' || path === 'recommend') return (await run(method, path, { query, body }, await publicDb())).r;
    if (path === 'colors') return ok(D.colors);
    if (path === 'reviews' && method === 'GET') return (await run('GET', 'reviews', { query }, { reviews: await publicReviews() })).r;
    if (path === 'questions' && method === 'GET') return (await run('GET', 'questions', { query }, { questions: rows(await sb.from('questions').select('data').order('created_at', { ascending: false })) })).r;
    if (path === 'track') {
      const { r, db } = await run('POST', 'track', { body, device: deviceType() }, {});
      const l = db.live?.[body.vid];
      if (l) await sb.from('live').upsert({ vid: body.vid, data: l, last_seen: l.lastSeen }, { returning: 'minimal' });
      if (db.events?.length) { const e = db.events[0]; await sb.from('events').insert({ t: e.t, vid: e.vid, type: e.type, page: e.page, product: e.product || null, q: e.q || null, n: e.n ?? null, device: e.device, ref: e.ref || null }); }
      const ck = db.clicks && Object.entries(db.clicks)[0];
      if (ck) await sb.from('clicks').insert({ page: ck[0], x: ck[1][0][0], y: ck[1][0][1], h: ck[1][0][2] });
      return r;
    }
    const inserts = { offers: 'offers', reviews: 'reviews', questions: 'questions', subscribe: 'subscribers' };
    if (inserts[path] && method === 'POST') {
      const { r, db } = await run('POST', path, { body }, {});
      if (r.status !== 200) return r;
      const coll = path === 'subscribe' ? 'subscribers' : path;
      const item = db[coll]?.[0];
      if (item) { const { error } = await sb.from(inserts[path]).insert({ id: item.id, data: item }); if (error) return ok({ error: 'Nu am putut salva. Încearcă din nou.' }, 500); }
      return r;
    }
    if (path === 'error') { const { db } = await run('POST', 'error', { body }, {}); if (db.errors?.[0]) await sb.from('site_errors').insert({ data: db.errors[0] }); return ok({}); }
    if (path === 'chat') {
      const settings = await getSettings();
      const { r, db } = await run('POST', 'chat', { body }, { settings });
      if (r.status !== 200) return r;
      const c = db.chats[r.data.sid];
      const [u, a] = c.messages.slice(-2);
      await sb.from('chat_messages').insert([
        { sid: c.id, role: 'user', content: u.content, t: u.t, page: c.page || null, handoff: !!c.handoff },
        { sid: c.id, role: 'assistant', content: a.content, t: a.t, links: a.links || null, handoff: !!c.handoff, page: c.page || null }]);
      return r;
    }

    // ---------- admin ----------
    if (path === 'admin/login') {
      const { error } = await sb.auth.signInWithPassword({ email: body.email || D.adminEmail, password: body.password });
      return error ? ok({ error: 'Email sau parolă greșită' }, 401) : ok({ token: 'supabase' });
    }
    if (!path.startsWith('admin/')) return ok({ error: 'Nu există' }, 404);
    const { data: s } = await sb.auth.getSession();
    if (!s.session) return ok({ error: 'Neautorizat' }, 401);
    const p = path.slice(6);
    if (p === 'seo-audit') return ok({ error: 'Auditul rulează automat la fiecare publicare pe Netlify.' }, 400);
    if (p === 'heatmap') return ok((await all('clicks', 'x,y,h', q => q.eq('page', query.page))).map(c => [c.x, c.y, c.h]));
    if (p === 'settings' && method === 'PUT') {
      const { db } = await run('PUT', 'admin/settings', { body, admin: true }, { settings: await getSettings() });
      await sb.from('settings').upsert({ id: 1, data: db.settings }); return ok(db.settings);
    }
    if (p === 'products' && method === 'PUT') {
      const { db } = await run('PUT', 'admin/products', { body, admin: true }, { overrides: await getOverrides() });
      await sb.from('overrides').upsert({ id: body.id, data: db.overrides[body.id] });
      return (await run('GET', 'admin/products', { admin: true }, await adminDb(false))).r;
    }
    if (p === 'errors' && method === 'DELETE') { await sb.from('site_errors').delete().gt('id', 0); return ok([]); }
    const m = p.match(/^(offers|reviews|questions|chats|subscribers)\/(.+)$/);
    if (m) {
      const [, coll, id] = m;
      if (coll === 'chats') {
        if (method === 'DELETE') { await sb.from('chat_messages').delete().eq('sid', id); await sb.from('chat_flags').delete().eq('sid', id); }
        else await sb.from('chat_flags').upsert({ sid: id, seen: true });
        return ok({ ok: true });
      }
      if (method === 'DELETE') { await sb.from(coll).delete().eq('id', id); return ok({ ok: true }); }
      const { data: row } = await sb.from(coll).select('data').eq('id', id).maybeSingle();
      if (!row) return ok({ error: 'Nu există' }, 404);
      const { db } = await run('PATCH', 'admin/' + p, { body, admin: true }, { [coll]: [row.data] });
      await sb.from(coll).update({ data: db[coll][0] }).eq('id', id);
      return ok({ ok: true });
    }
    const needEvents = ['stats', 'ai/insights'].includes(p);
    return (await run(method, path, { query, body, admin: true }, await adminDb(needEvents))).r;
  }
  const deviceType = () => { const ua = navigator.userAgent; return /ipad|tablet/i.test(ua) ? 'Tabletă' : /mobile|android|iphone/i.test(ua) ? 'Mobil' : 'Desktop'; };

  const realFetch = window.fetch.bind(window);
  window.fetch = async (url, opts = {}) => {
    const u = String(url); const i = u.indexOf('api/');
    if (i < 0 || (/^https?:/.test(u) && !u.startsWith(location.origin))) return realFetch(url, opts);
    const [path, q] = u.slice(i + 4).split('?');
    const body = opts.body ? JSON.parse(opts.body) : {};
    let r;
    try { r = await handle(opts.method || 'GET', path, Object.fromEntries(new URLSearchParams(q || '')), body); }
    catch (e) { console.warn(e); r = ok({ error: 'Conexiune eșuată. Încearcă din nou.' }, 500); }
    return new Response(JSON.stringify(r.data), { status: r.status, headers: { 'Content-Type': 'application/json' } });
  };
  window.PV_LOGOUT = () => sb.auth.signOut();
})();
