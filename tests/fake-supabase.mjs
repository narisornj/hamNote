// A small in-memory stand-in for the Supabase REST + auth endpoints the app talks to.
// It keeps tables as Maps, stamps updated_at on writes, and lets a test inject faults.
export const SUPABASE_URL = 'https://example.supabase.co';

export function fakeSupabase({ role = 'admin' } = {}) {   // role: what the signed-in user is ('admin' | 'staff')
  const t = { orders: new Map(), menu_items: new Map(), addons: new Map(), holidays: new Map(), avatars: new Map() };
  const keyOf = { orders: 'id', menu_items: 'id', addons: 'id', holidays: 'holiday_date', avatars: 'id' };
  const me = { avatarId: null };   // the signed-in user's chosen avatar (members.avatar_id)
  const reads = { menu_items: 0 };   // how many times the app pulled the menu
  const log = [];            // every write: { method, table, rows }
  const faults = { down: false, failNext: 0, reject: null }; // reject: (row, table) => true -> HTTP 400 for the whole request
  let clock = 1;
  const stamp = () => new Date(Date.UTC(2026, 11, 10, 3, 0, clock++)).toISOString().replace('Z', '+00:00');
  const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json' } });
  const inList = (v) => decodeURIComponent(v).replace(/^in\.\(|\)$/g, '').split(',');

  async function fetchImpl(url, opts = {}) {
    const u = new URL(String(url));
    if (u.origin !== SUPABASE_URL) throw new Error('unexpected request to ' + u.origin);
    if (faults.down) throw new TypeError('fetch failed');
    const method = opts.method || 'GET';
    if (u.pathname === '/functions/v1/admin-users') return json({ session: { access_token: 't', refresh_token: 'r', expires_in: 3600, user: { id: 'U0' } }, username: 'admin', role });
    if (u.pathname === '/auth/v1/token') return json({ access_token: 't', refresh_token: 'r', expires_in: 3600, user: { id: 'U0' } });
    if (!u.pathname.startsWith('/rest/v1/')) return json({}, 404);
    const table = u.pathname.split('/')[3];
    if (table === 'rpc') {   // set_my_avatar
      const { p_avatar } = JSON.parse(opts.body);
      if (p_avatar && !t.avatars.has(p_avatar)) return json({ message: 'avatar not found' }, 400);
      me.avatarId = p_avatar; log.push({ method, table: 'rpc/set_my_avatar', rows: [{ p_avatar }] });
      return new Response(null, { status: 204 });
    }
    if (table === 'avatars' && role !== 'admin' && method !== 'GET') return json({ message: 'row-level security' }, 403);
    if (table === 'members') {
      if (u.searchParams.get('select') === 'avatar_id') return json([{ avatar_id: me.avatarId }]);
      return json(u.searchParams.get('user_id') ? [{ role }] : [{ user_id: 'U0', username: 'admin', role }]);
    }
    if (!t[table]) return method === 'GET' ? json([]) : new Response('', { status: 201 });
    if (faults.failNext > 0 && method !== 'GET') { faults.failNext--; return json({ message: 'temporarily unavailable' }, 503); }
    const k = keyOf[table];
    if (method === 'GET') { if (table in reads) reads[table]++; return json([...t[table].values()]); }
    if (method === 'POST') {
      const rows = JSON.parse(opts.body);
      if (table === 'avatars') rows.forEach((r) => { r.id = r.id || 'av-' + clock; });
      if (faults.reject && rows.some((r) => faults.reject(r, table))) return json({ message: 'rejected' }, 400);
      rows.forEach((r) => t[table].set(r[k], { ...(t[table].get(r[k]) || {}), ...r, updated_at: stamp() }));
      log.push({ method, table, rows });
      return new Response('', { status: 201 });
    }
    if (method === 'PATCH') {   // soft delete: <table>?id=in.(a,b)
      const body = JSON.parse(opts.body);
      const ids = inList(u.searchParams.get(k));
      ids.forEach((id) => { const r = t[table].get(id); if (r) t[table].set(id, { ...r, ...body, updated_at: stamp() }); });
      log.push({ method, table, ids, body });
      return new Response(null, { status: 204 });
    }
    if (method === 'DELETE') {
      const ids = inList(u.searchParams.get(k));
      ids.forEach((id) => { t[table].delete(id); if (table === 'avatars' && me.avatarId === id) me.avatarId = null; });
      log.push({ method, table, ids });
      return new Response(null, { status: 204 });
    }
    return json({}, 405);
  }
  return {
    fetchImpl, tables: t, log, faults, reads, me,
    writes: (method, table) => log.filter((l) => l.method === method && l.table === table),
    // pretend another device changed a row on the server
    edit(table, id, patch) { const r = t[table].get(id); t[table].set(id, { ...r, ...patch, updated_at: stamp() }); },
    // load the app's current menu into the server, like the seeded database would have
    seedAddons(addons) {
      addons.forEach((a, i) => t.addons.set(a.id, { id: a.id, name: a.name, price: a.price, cost: a.cost ?? null, special: !!a.special, active: a.active !== false, sort: (i + 1) * 10, deleted_at: null, updated_at: stamp() }));
    },
    seedMenu(menu) {
      menu.forEach((m, i) => t.menu_items.set(m.id, { id: m.id, category: m.cat, name: m.name, price_hot: m.hot, price_ice: m.ice, recommended: !!m.rec, active: m.active !== false, cost: m.cost ?? null, sort: (i + 1) * 10, deleted_at: null, updated_at: stamp() }));
    },
  };
}
