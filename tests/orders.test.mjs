import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { boot } from './harness.mjs';

const apps = [];
after(() => apps.forEach((a) => a.close()));

async function fresh() {
  const app = await boot(); apps.push(app);
  await app.tab('record');
  return app;
}

test('adding an order lists it and counts the cup', async () => {
  const app = await fresh();
  await app.cat('coffee'); await app.pick('Americano'); await app.save();
  assert.equal(app.rows().length, 1);
  assert.match(app.rowText(0), /Americano/);
});

test('sweetness: has a "very little" level; plain drinks start at "no sugar", others at normal, and the default can be changed per menu', async () => {
  const app = await fresh();
  await app.cat('coffee'); await app.pick('Americano');
  const labels = app.$$('[data-act=sweet]').map((b) => b.textContent);
  assert.deepEqual(labels, ['ไม่หวาน', 'หวานน้อยมาก', 'หวานน้อย', 'หวานปกติ', 'หวานมาก']);
  const on = () => app.$$('[data-act=sweet].on').map((b) => b.textContent);
  assert.deepEqual(on(), ['ไม่หวาน'], 'Americano starts at no sugar');
  await app.click('[data-act=sweet][data-v=verylow]');
  await app.save();
  assert.match(app.rowText(0), /หวานน้อยมาก/);
  await app.pick('Cappuccino');
  assert.deepEqual(on(), ['หวานปกติ'], 'other drinks start at normal');
  await app.click('[data-act=closesheet]');
  // change Cappuccino's default in settings
  await app.tab('settings');
  const sel = app.$$('[data-in=mdsweet]').find((s) => s.getAttribute('aria-label') === 'หวานเริ่มต้น Cappuccino');
  sel.value = 'less'; sel.dispatchEvent(new app.w.Event('change', { bubbles: true }));
  await app.tab('record');
  await app.cat('coffee'); await app.pick('Cappuccino');
  assert.deepEqual(on(), ['หวานน้อย']);
});

test('cancelling an edit leaves the order untouched and gets out of edit mode', async () => {
  const app = await fresh();
  await app.cat('coffee'); await app.pick('Americano'); await app.save();
  await app.click('[data-act=edit]');
  const bar = app.$('.savebar');
  assert.ok(bar && bar.querySelector('[data-act=save]') && bar.querySelector('[data-act=canceledit]'), 'save and cancel side by side');
  await app.click('[data-act=qtyset][data-v="4"]');         // a change that must be thrown away
  await app.click('[data-act=canceledit]');
  assert.equal(app.rows().length, 1);
  assert.match(app.rowText(0), /×1/);
  assert.equal(app.$('.savebar'), null, 'no longer editing');
  assert.equal(app.$('[data-act=save]'), null, 'form closed');
});

test('editing an order updates it in place (does not add a new one)', async () => {
  const app = await fresh();
  await app.cat('coffee'); await app.pick('Americano'); await app.save();
  await app.click('[data-act=edit]');
  assert.match(app.$('[data-act=save]').textContent, /บันทึกการแก้ไข/);
  await app.click('[data-act=qtyset][data-v="3"]');
  await app.save();
  assert.equal(app.rows().length, 1);
  assert.match(app.rowText(0), /×3/);
});

test('picking another menu item while editing keeps edit mode and updates the same order', async () => {
  const app = await fresh();
  await app.cat('coffee'); await app.pick('Latte'); await app.save();
  await app.click('[data-act=edit]');
  await app.cat('tea'); await app.pick('Pure Matcha');
  assert.match(app.$('[data-act=save]').textContent, /บันทึกการแก้ไข/, 'still in edit mode after choosing another item');
  await app.save();
  assert.equal(app.rows().length, 1);
  assert.match(app.rowText(0), /Pure Matcha/);
  assert.doesNotMatch(app.rowText(0), /Latte/);
});

test('delete can be undone', async () => {
  const app = await fresh();
  await app.cat('coffee'); await app.pick('Mocha'); await app.save();
  await app.click('[data-act=del]');
  assert.equal(app.rows().length, 0);
  await app.click('[data-act=undo]');
  assert.equal(app.rows().length, 1);
});

test('a bakery item is a piece: it adds revenue but not a cup, and has no hot/iced choice', async () => {
  const app = await fresh();
  const stat = () => [...app.$$('.daystats .stat')].map((s) => s.textContent.replace(/\s+/g, ' ').trim());
  await app.cat('coffee'); await app.pick('Americano'); await app.save();
  assert.match(stat()[0], /^1 แก้ว/);
  // bakery items start unpriced: give the first one a price in settings (the form only opens for priced items)
  await app.tab('settings'); await app.click('[data-act=mtab][data-v=bakery]');
  await app.setValue('[data-in=mprice]', '35');
  await app.tab('record');
  await app.cat('bakery');
  const tile = app.$$('.tile')[0];
  assert.ok(tile, 'bakery tab has items');
  await app.click(tile);
  assert.equal(app.$$('[data-act=temp]').length, 0, 'no hot/iced buttons for bakery');
  await app.save();
  assert.equal(app.rows().length, 2);
  assert.match(stat()[0], /^1 แก้ว/, 'cups unchanged after a bakery order');
});
