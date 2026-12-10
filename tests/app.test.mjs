import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { boot, sleep } from './harness.mjs';
import { build } from '../tools/build.mjs';
import { readFileSync } from 'node:fs';

const apps = [];
after(() => apps.forEach((a) => a.close()));

test('app/app.js is up to date with src/ (run `npm run build`)', () => {
  assert.equal(readFileSync(new URL('../app/app.js', import.meta.url), 'utf8'), build());
});

test('theme toggle switches light/dark and remembers the choice', async () => {
  const app = await boot({ theme: 'light' }); apps.push(app);
  const root = app.d.documentElement;
  assert.equal(root.getAttribute('data-theme'), 'light');
  await app.click('#themebtn');
  assert.equal(root.getAttribute('data-theme'), 'dark');
  assert.equal(app.w.localStorage.getItem('hampresso-theme'), 'dark');
  await app.click('#themebtn');
  assert.equal(root.getAttribute('data-theme'), 'light');
});

test('settings has the five menu tabs including Bakery', async () => {
  const app = await boot(); apps.push(app);
  await app.tab('settings');
  const names = app.$$('[data-act=mtab]').map((b) => b.textContent.replace(/\s*\d+$/, '').trim());
  assert.deepEqual(names, ['Coffee', 'Tea', 'Non-Coffee', 'Bakery', 'Add-on']);
});

// ---- sync against a tiny fake Supabase -------------------------------------------------
const URL_ = 'https://example.supabase.co';
function fakeSupabase() {
  const orders = new Map(); const log = []; let clock = 1;
  const stamp = () => new Date(Date.UTC(2026, 11, 10, 3, 0, clock++)).toISOString().replace('Z', '+00:00');
  const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json' } });
  const fetchImpl = async (url, opts = {}) => {
    const u = new URL(String(url));
    if (u.origin !== URL_) throw new Error('unexpected request to ' + u.origin);
    if (u.pathname === '/functions/v1/admin-users') return json({ session: { access_token: 't', refresh_token: 'r', expires_in: 3600, user: { id: 'U0' } }, username: 'admin', role: 'admin' });
    if (u.pathname === '/auth/v1/token') return json({ access_token: 't', refresh_token: 'r', expires_in: 3600, user: { id: 'U0' } });
    if (u.pathname.startsWith('/rest/v1/')) {
      const table = u.pathname.split('/')[3];
      if (table === 'orders') {
        if (opts.method === 'POST') {
          JSON.parse(opts.body).forEach((r) => {
            orders.set(r.id, { ...(orders.get(r.id) || {}), ...r, updated_at: stamp(), deleted_at: null });
            log.push(r.id + ' qty=' + r.qty);
          });
          return new Response('', { status: 201 });
        }
        if (opts.method === 'PATCH') return new Response('', { status: 204 });
        return json([...orders.values()]);
      }
      if (opts.method && opts.method !== 'GET') return new Response('', { status: 201 });
      if (table === 'members') return json(u.searchParams.get('user_id') ? [{ role: 'admin' }] : [{ user_id: 'U0', username: 'admin', role: 'admin' }]);
      return json([]);
    }
    return json({}, 404);
  };
  return { fetchImpl, orders, log };
}

test('editing a signed-in order sends an update for the same id (no duplicate on the server)', async () => {
  const srv = fakeSupabase();
  const app = await boot({ config: { supabaseUrl: URL_, supabaseKey: 'sb_publishable_test' }, fetchImpl: srv.fetchImpl });
  apps.push(app);
  await app.tab('settings');
  await app.setValue('#sync-user', 'admin');
  await app.setValue('#sync-pw', 'password123');
  await app.click('[data-act=signin]');
  await sleep(3300);
  await app.tab('record');
  await app.cat('coffee'); await app.pick('Latte'); await app.save();
  await sleep(3300);
  assert.equal(srv.orders.size, 1, 'one order on the server after adding');
  await app.click('[data-act=edit]');
  await app.click('[data-act=qtyset][data-v="4"]');
  await app.save();
  await sleep(3300);
  assert.equal(srv.orders.size, 1, 'still one order on the server after editing');
  assert.equal(app.rows().length, 1);
  const [id] = [...srv.orders.keys()];
  assert.deepEqual(srv.log.filter((l) => l.startsWith(id)).map((l) => l.split(' ')[1]), ['qty=1', 'qty=4']);
});
