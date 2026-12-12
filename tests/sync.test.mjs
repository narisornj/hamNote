import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { boot, until, readKV, seedKV, sleep } from './harness.mjs';
import { fakeSupabase, SUPABASE_URL } from './fake-supabase.mjs';

const apps = [];
after(() => apps.forEach((a) => a.close()));

const CONFIG = { supabaseUrl: SUPABASE_URL, supabaseKey: 'sb_publishable_test', retryBaseMs: 40 };
const synced = (app) => app.$('#syncbadge').textContent.includes('ซิงค์แล้ว');

// an admin signed in on a server that already holds the shop's menu
async function signedInAdmin(opts = {}) {
  const srv = fakeSupabase();
  const app = await boot({ config: CONFIG, fetchImpl: srv.fetchImpl, ...opts });
  apps.push(app);
  srv.seedMenu(await readKV(app.w, 'menu'));
  await app.signIn();
  await until(() => synced(app), 'first sync');
  return { app, srv, menu: await readKV(app.w, 'menu') };
}
const coffee = (menu) => menu.filter((m) => m.cat === 'coffee' && m.hot != null);

test('editing one menu item sends just that item', async () => {
  const { app, srv, menu } = await signedInAdmin();
  const [a] = coffee(menu);
  srv.log.length = 0;
  await app.tab('settings');
  await app.setValue(`[data-in=mprice][data-id="${a.id}"][data-f=hot]`, '99');
  await until(() => srv.writes('POST', 'menu_items').length > 0, 'menu push');
  const rows = srv.writes('POST', 'menu_items').flatMap((w) => w.rows);
  assert.equal(rows.length, 1, 'only the edited item is sent, not the whole menu');
  assert.equal(rows[0].id, a.id);
  assert.equal(rows[0].price_hot, 99);
});

test("another device's edit to a different item is kept (not overwritten by ours)", async () => {
  const { app, srv, menu } = await signedInAdmin();
  const [a, b] = coffee(menu);
  srv.edit('menu_items', b.id, { name: 'Renamed elsewhere' });
  await app.tab('settings');
  await app.setValue(`[data-in=mprice][data-id="${a.id}"][data-f=hot]`, '77');
  await until(() => srv.tables.menu_items.get(a.id).price_hot === 77, 'our edit on the server');
  const nameInput = () => app.$(`[data-in=mname][data-id="${b.id}"]`);
  await until(() => nameInput() && nameInput().value === 'Renamed elsewhere', 'their edit pulled into the app');
  assert.equal(srv.tables.menu_items.get(b.id).name, 'Renamed elsewhere', 'the server still has their name');
  assert.equal(srv.tables.menu_items.get(a.id).price_hot, 77);
});

test('a deleted menu item is soft-deleted on the server and stays gone', async () => {
  const { app, srv } = await signedInAdmin();
  await app.tab('settings');
  await app.setValue('#nm-coffee', 'Test Latte');
  await app.setValue('#nh-coffee', '45');
  await app.click('[data-act=addmenu][data-v=coffee]');
  const row = await until(() => [...srv.tables.menu_items.values()].find((r) => r.name === 'Test Latte'), 'new item on the server');
  await app.click(`[data-act=delmenu][data-id="${row.id}"]`);   // first click asks to confirm
  await app.click(`[data-act=delmenu][data-id="${row.id}"]`);
  await until(() => srv.tables.menu_items.get(row.id).deleted_at, 'soft delete on the server');
  assert.ok([...srv.tables.menu_items.values()].filter((r) => r.id !== row.id).every((r) => !r.deleted_at), 'other items untouched');
  // another pull must not bring it back
  const pulls = srv.reads.menu_items;
  app.w.dispatchEvent(new app.w.Event('online'));
  await until(() => srv.reads.menu_items > pulls, 'another pull');
  await sleep(100);
  assert.ok(!app.$$('[data-in=mname]').some((i) => i.value === 'Test Latte'));
});

test('add-ons: add, rename, hide, and delete all sync; one that was sold cannot be deleted', async () => {
  const srv = fakeSupabase();
  const app = await boot({ config: CONFIG, fetchImpl: srv.fetchImpl });
  apps.push(app);
  srv.seedMenu(await readKV(app.w, 'menu'));
  srv.seedAddons(await readKV(app.w, 'addons'));
  await app.signIn();
  await until(() => synced(app), 'first sync');
  await app.tab('settings');
  await app.click('[data-act=mtab][data-v=addon]');

  // add
  await sleep(300);   // let the first pull's re-render settle (it would clear half-typed fields)
  await app.setValue('#an-name', 'Whipped Cream');
  await app.setValue('#an-price', '15');
  await app.setValue('#an-cost', '5');
  await app.click('[data-act=addaddon]');
  const row = await until(() => [...srv.tables.addons.values()].find((r) => r.name === 'Whipped Cream'), 'new add-on on the server');
  assert.equal(row.price, 15); assert.equal(row.cost, 5); assert.equal(row.active, true);
  await app.setValue('#an-name', 'whipped cream');
  await app.click('[data-act=addaddon]');
  assert.equal([...srv.tables.addons.values()].filter((r) => /whipped/i.test(r.name)).length, 1, 'duplicate names are refused');

  // it shows up on the order form, rename + hide are synced and hide removes it from the form
  await app.tab('record'); await app.cat('coffee'); await app.pick('Latte');
  assert.ok(app.$$('[data-act=addon]').some((b) => b.textContent.includes('Whipped Cream')), 'offered when recording');
  await app.tab('settings'); await app.click('[data-act=mtab][data-v=addon]');
  await app.setValue(`[data-in=aname][data-id="${row.id}"]`, 'Cream');
  await until(() => srv.tables.addons.get(row.id).name === 'Cream', 'rename synced');
  const flag = () => app.$(`[data-in=aflag][data-id="${row.id}"][data-f=active]`);
  flag().checked = false; flag().dispatchEvent(new app.w.Event('change', { bubbles: true }));
  await until(() => srv.tables.addons.get(row.id).active === false, 'hide synced');
  await app.tab('record'); await app.cat('coffee'); await app.pick('Latte');
  assert.ok(!app.$$('[data-act=addon]').some((b) => b.textContent.includes('Cream')), 'hidden add-on is not offered');

  // delete (confirm click), soft-deleted on the server
  await app.tab('settings'); await app.click('[data-act=mtab][data-v=addon]');
  await app.click(`[data-act=deladdon][data-id="${row.id}"]`);
  await app.click(`[data-act=deladdon][data-id="${row.id}"]`);
  await until(() => srv.tables.addons.get(row.id).deleted_at, 'soft delete synced');
  assert.ok(!app.$(`[data-in=aname][data-id="${row.id}"]`), 'gone from the list');

  // an add-on that is on a sold order cannot be deleted
  await app.tab('record'); await app.cat('coffee'); await app.pick('Latte');
  await app.click('[data-act=addon]');   // first add-on chip
  await app.save();
  await until(() => srv.tables.orders.size === 1, 'order with an add-on');
  const used = [...srv.tables.orders.values()][0].addon_ids[0];
  await app.tab('settings'); await app.click('[data-act=mtab][data-v=addon]');
  await app.click(`[data-act=deladdon][data-id="${used}"]`);
  await app.click(`[data-act=deladdon][data-id="${used}"]`);
  assert.ok(app.$(`[data-in=aname][data-id="${used}"]`), 'still listed');
  assert.ok(!srv.tables.addons.get(used).deleted_at, 'not deleted on the server');
});

test('a failed sync retries by itself and the order arrives', async () => {
  const { app, srv } = await signedInAdmin();
  srv.faults.down = true;
  await app.tab('record');
  await app.cat('coffee'); await app.pick('Mocha'); await app.save();
  await until(() => app.$('#syncbadge').textContent.includes('ออฟไลน์'), 'offline badge');
  assert.equal(srv.tables.orders.size, 0);
  srv.faults.down = false;                       // network is back; nobody touches the app
  await until(() => srv.tables.orders.size === 1, 'automatic retry');
  await until(() => synced(app), 'badge back to synced');
});

test('server errors (HTTP 503) are retried too', async () => {
  const { app, srv } = await signedInAdmin();
  srv.faults.failNext = 2;
  await app.tab('record');
  await app.cat('coffee'); await app.pick('Latte'); await app.save();
  await until(() => srv.tables.orders.size === 1, 'order after two 503s');
  assert.equal(srv.faults.failNext, 0);
});

test('one rejected order does not block the others, and fixing it sends it', async () => {
  const { app, srv } = await signedInAdmin();
  srv.faults.down = true;                        // queue two orders so they travel in the same request
  await app.tab('record');
  await app.cat('coffee');
  await app.pick('Americano'); await app.setValue('[data-in=note]', 'BAD'); await app.save();
  await app.pick('Latte'); await app.save();
  srv.faults.reject = (r, table) => table === 'orders' && r.note === 'BAD';
  srv.faults.down = false;
  await until(() => srv.tables.orders.size === 1, 'the good order');
  assert.equal([...srv.tables.orders.values()][0].note, '');
  await until(() => app.$('#syncbadge').textContent.includes('ซิงค์ไม่สำเร็จ'), 'error shown for the rejected one');
  // fix the bad one: it is queued again and goes through
  const bad = app.rows().find((r) => r.textContent.includes('Americano'));
  await app.click(bad.querySelector('[data-act=edit]'));
  await app.setValue('[data-in=note]', 'fixed');
  await app.save();
  await until(() => srv.tables.orders.size === 2, 'the fixed order');
});

test('an outbox saved by the old version (single "cfg" flag) is converted to per-item queues', async () => {
  const srv = fakeSupabase();
  const app = await boot({
    config: CONFIG, fetchImpl: srv.fetchImpl,
    preseed: (w) => seedKV(w, { outbox: { orders: {}, days: {}, cfg: 1234567 } }),
  });
  apps.push(app);
  const menu = await readKV(app.w, 'menu');
  srv.seedMenu(menu);
  await app.signIn();
  await until(() => synced(app), 'sync');
  const sent = new Set(srv.writes('POST', 'menu_items').flatMap((w) => w.rows.map((r) => r.id)));
  assert.equal(sent.size, menu.length, 'every menu item was queued and sent');
  assert.ok(srv.writes('POST', 'addons').length > 0, 'add-ons were sent');
  const ob = await readKV(app.w, 'outbox');
  assert.equal(ob.cfg, undefined);
  assert.deepEqual(ob.menu, {});
});

// ---- helper (staff) accounts ------------------------------------------------------------
test('a helper can record orders but the menu, prices, add-ons and holidays are read-only', async () => {
  const srv = fakeSupabase({ role: 'staff' });
  const app = await boot({ config: CONFIG, fetchImpl: srv.fetchImpl });
  apps.push(app);
  srv.seedMenu(await readKV(app.w, 'menu'));
  srv.seedAddons(await readKV(app.w, 'addons'));   // like the real database: menu and add-ons already there
  await app.signIn('helper');
  await until(() => synced(app), 'helper signed in');

  await app.tab('settings');
  assert.match(app.$('#view').textContent, /ผู้ช่วยดูเมนู ราคา ต้นทุน/, 'explains why it is read-only');
  for (const tab of ['coffee', 'bakery', 'addon']) {
    await app.click(`[data-act=mtab][data-v=${tab}]`);
    const fields = app.$$('[data-in=mname],[data-in=mprice],[data-in=mcost],[data-in=mcat],[data-in=mflag],[data-in=aprice],[data-in=acost],[data-in=aname],[data-in=aflag]');
    assert.ok(fields.length > 0, tab + ' tab shows its fields');
    assert.ok(fields.every((f) => f.disabled), tab + ': every field is disabled');
  }
  assert.equal(app.$('[data-act=delmenu]'), null, 'no delete buttons');
  assert.equal(app.$('[data-act=deladdon]'), null, 'no add-on delete buttons');
  assert.equal(app.$('[data-act=addaddon]'), null, 'no add-on form');
  assert.equal(app.$('[data-act=addmenu]'), null, 'no add-menu form');
  assert.equal(app.$('[data-act=addhol]'), null, 'no add-holiday form');
  assert.equal(app.$('[data-act=delhol]'), null, 'no delete-holiday buttons');

  // ...and nothing the helper does reaches the menu tables, while orders still sync
  await app.tab('record');
  await app.cat('coffee'); await app.pick('Latte'); await app.save();
  await until(() => srv.tables.orders.size === 1, 'order from the helper');
  assert.equal(srv.writes('POST', 'menu_items').length, 0);
});

test('the owner still gets editable fields and the add forms', async () => {
  const { app } = await signedInAdmin();
  await app.tab('settings');
  assert.ok(app.$('[data-in=mprice]') && !app.$('[data-in=mprice]').disabled);
  assert.ok(app.$('[data-act=addmenu]') && app.$('[data-act=delmenu]') && app.$('[data-act=addhol]'));
});

test('signed out (sync is set up): menu, prices, add-ons and holidays are read-only; signing in as admin unlocks them', async () => {
  const srv = fakeSupabase();
  const app = await boot({ config: CONFIG, fetchImpl: srv.fetchImpl });
  apps.push(app);
  srv.seedMenu(await readKV(app.w, 'menu'));
  srv.seedAddons(await readKV(app.w, 'addons'));
  await app.tab('settings');
  assert.match(app.$('#view').textContent, /ยังไม่ได้เข้าสู่ระบบ ดูเมนู/);
  for (const tab of ['coffee', 'addon']) {
    await app.click(`[data-act=mtab][data-v=${tab}]`);
    const fields = app.$$('[data-in=mname],[data-in=mprice],[data-in=mcost],[data-in=mflag],[data-in=aname],[data-in=aprice],[data-in=acost],[data-in=aflag]');
    assert.ok(fields.length > 0 && fields.every((f) => f.disabled), tab + ': all fields disabled');
  }
  assert.equal(app.$('[data-act=addmenu]') || app.$('[data-act=addaddon]') || app.$('[data-act=addhol]') || app.$('[data-act=delmenu]'), null);
  assert.ok(app.$('#sync-user'), 'the sign-in form is still there');
  await app.signIn();
  await until(() => synced(app), 'signed in');
  await app.tab('settings');
  await app.click('[data-act=mtab][data-v=coffee]');
  assert.ok(app.$('[data-in=mprice]') && !app.$('[data-in=mprice]').disabled, 'admin can edit');
});

test('renaming a customer updates all their orders, syncs them, and asks before merging into an existing name', async () => {
  const { app, srv, menu } = await signedInAdmin();
  const order = async (cust) => { await app.tab('record'); await app.cat('coffee'); await app.pick(coffee(menu)[0].name); await app.setValue('#cust', cust); await app.save(); };
  await order('หมอกุ้ง'); await order('หมอกุ้ง'); await order('พี่จอย');
  await until(() => srv.tables.orders.size === 3, 'three orders on the server');
  const names = () => [...srv.tables.orders.values()].map((r) => r.customer).sort();

  await app.tab('record');
  await app.click('[data-act=custmode]');
  await app.click('[data-act=custedit][data-v="หมอกุ้ง"]');
  assert.match(app.$('.custedit').textContent, /2 รายการ/);
  await app.setValue('#custnew', 'คุณกุ้ง');
  await app.click('[data-act=custsave]');
  await until(() => names().join() === ['คุณกุ้ง', 'คุณกุ้ง', 'พี่จอย'].sort().join(), 'rename reached the server');

  // the new name is already taken -> needs a second click to merge
  await app.click('[data-act=custedit][data-v="พี่จอย"]');
  await app.setValue('#custnew', 'คุณกุ้ง');
  await app.click('[data-act=custsave]');
  assert.ok(app.$('#custask'), 'asks before merging');
  assert.equal(names().filter((n) => n === 'พี่จอย').length, 1, 'nothing changed yet');
  await app.click('[data-act=custsave]');
  await until(() => names().every((n) => n === 'คุณกุ้ง'), 'merged on the server');
  await app.click('[data-act=custmode]');
  assert.ok(app.$$('[data-act=favstart]').every((b) => b.dataset.v !== 'หมอกุ้ง' && b.dataset.v !== 'พี่จอย'), 'old names are gone from the regulars');
});

// ---- who recorded an order ------------------------------------------------------------------
test('orders remember who recorded them; the name shows only once two people have recorded', async () => {
  const { app, srv, menu } = await signedInAdmin();
  await app.tab('record');
  await app.cat('coffee'); await app.pick(coffee(menu)[0].name); await app.save();
  const row = await until(() => [...srv.tables.orders.values()][0], 'order on the server');
  assert.equal(row.created_by_name, 'admin');
  assert.doesNotMatch(app.$('.recent, #view').textContent, /✎/, 'one person -> no clutter');

  // another person's order arrives from the server
  srv.tables.orders.set('other-1', { ...row, id: 'other-1', created_by_name: 'พี่หนุ่ม', updated_at: '2026-12-31T00:00:00+00:00' });
  const pulls = srv.reads.menu_items;
  app.w.dispatchEvent(new app.w.Event('online'));
  await until(() => srv.reads.menu_items > pulls, 'another pull');
  await until(() => /✎ พี่หนุ่ม/.test(app.$('#view').textContent), 'the other name appears');
  assert.match(app.$('#view').textContent, /✎ admin/);

  // report: who recorded how many cups (detailed view)
  await app.tab('reports');
  await app.click('[data-act=repdetail][data-v=true]');
  const card = app.$$('#view h2').find((h) => /ผู้จดออร์เดอร์/.test(h.textContent));
  assert.ok(card, 'report has a per-person card');
});

// ---- avatars --------------------------------------------------------------------------------
const SVG_OK = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2000 2000" width="2000" height="2000"><circle cx="1000" cy="1000" r="900" fill="#f90"/></svg>';
async function pickFile(app, name, text) {
  const input = app.$('#avfile');
  Object.defineProperty(input, 'files', { value: [new app.w.File([text], name, { type: 'image/svg+xml' })], configurable: true });
  input.dispatchEvent(new app.w.Event('change', { bubbles: true }));
}

test('avatars: the admin uploads an SVG, picks it, and it shows with the user name at a fixed size', async () => {
  const { app, srv } = await signedInAdmin();
  // before anything is chosen the usual hamster is shown, with the user name under it
  await app.tab('record');
  assert.match(app.$('.empty img').getAttribute('src'), /ham-2\.svg/);
  assert.equal(app.$('.empty .avname').textContent, 'admin');

  await app.tab('settings');
  await sleep(300);
  await pickFile(app, 'bad.svg', SVG_OK.replace('<circle', '<script>alert(1)</script><circle'));
  await sleep(200);
  assert.equal(srv.tables.avatars.size, 0, 'an SVG with a script is refused');
  await pickFile(app, 'photo.png', 'x');
  await sleep(200);
  assert.equal(srv.tables.avatars.size, 0, 'only .svg files');

  await pickFile(app, 'orange.svg', SVG_OK);
  const av = await until(() => [...srv.tables.avatars.values()][0], 'avatar stored on the server');
  assert.equal(av.name, 'orange');
  const btn = await until(() => app.$(`[data-act=setavatar][data-id="${av.id}"]`), 'avatar offered in the picker');
  await app.click(btn);
  await until(() => srv.me.avatarId === av.id, 'choice saved on the server');

  await app.tab('record');
  const img = app.$('.empty img');
  assert.match(img.getAttribute('src'), /^data:image\/svg\+xml/);
  assert.equal(img.getAttribute('width'), '130'); assert.equal(img.getAttribute('height'), '130');   // same box as the old picture, whatever the SVG's own size
  assert.equal(app.$('.empty .avname').textContent, 'admin');

  // back to the default picture
  await app.tab('settings');
  await app.click('[data-act=setavatar][data-id=""]');
  await until(() => srv.me.avatarId === null, 'default restored');
});

test('avatars: a helper can choose one but cannot upload or delete', async () => {
  const srv = fakeSupabase({ role: 'staff' });
  srv.tables.avatars.set('av1', { id: 'av1', name: 'cat', svg: SVG_OK });
  const app = await boot({ config: CONFIG, fetchImpl: srv.fetchImpl });
  apps.push(app);
  srv.seedMenu(await readKV(app.w, 'menu'));
  srv.seedAddons(await readKV(app.w, 'addons'));
  await app.signIn('helper');
  await until(() => synced(app), 'helper signed in');
  await app.tab('settings');
  const btn = await until(() => app.$('[data-act=setavatar][data-id=av1]'), 'avatar offered');
  assert.equal(app.$('#avfile'), null, 'no upload for helpers');
  assert.equal(app.$('[data-act=avdel]'), null, 'no delete for helpers');
  await app.click(btn);
  await until(() => srv.me.avatarId === 'av1', 'helper choice saved');
});

test('avatars: without signing in the hamster stays and no name is shown', async () => {
  const app = await boot({ config: CONFIG, fetchImpl: fakeSupabase().fetchImpl });
  apps.push(app);
  await app.tab('record');
  assert.match(app.$('.empty img').getAttribute('src'), /ham-2\.svg/);
  assert.equal(app.$('.empty .avname'), null);
});
