import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { boot, until } from './harness.mjs';
import { fakeSupabase, SUPABASE_URL } from './fake-supabase.mjs';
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

test('editing a signed-in order sends an update for the same id (no duplicate on the server)', async () => {
  const srv = fakeSupabase();
  const app = await boot({ config: { supabaseUrl: SUPABASE_URL, supabaseKey: 'sb_publishable_test' }, fetchImpl: srv.fetchImpl });
  apps.push(app);
  await app.signIn();
  await until(() => app.$('#syncbadge').textContent.includes('ซิงค์แล้ว'), 'first sync');
  await app.tab('record');
  await app.cat('coffee'); await app.pick('Latte'); await app.save();
  await until(() => srv.tables.orders.size === 1, 'order on server');
  await app.click('[data-act=edit]');
  await app.click('[data-act=qtyset][data-v="4"]');
  await app.save();
  await until(() => srv.writes('POST', 'orders').length === 2, 'update on server');
  assert.equal(srv.tables.orders.size, 1, 'still one order on the server after editing');
  assert.equal(app.rows().length, 1);
  const [id] = [...srv.tables.orders.keys()];
  assert.deepEqual(srv.writes('POST', 'orders').map((w) => w.rows[0].id === id && w.rows[0].qty), [1, 4]);
});
