import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { boot } from './harness.mjs';

const apps = [];
after(() => apps.forEach((a) => a.close()));

// one customer orders six different drinks, recorded as six separate bills
async function sixSeparateOrders() {
  const app = await boot(); apps.push(app);
  await app.tab('record');
  await app.cat('coffee');
  for (const name of ['Americano', 'Latte', 'Mocha', 'Cappuccino', 'Espresso', 'Es Yen']) {
    await app.pick(name);
    await app.setValue('#cust', 'เพื่อนตัก');
    await app.save();
  }
  await app.pick('Oliang'); await app.setValue('#cust', 'คนอื่น'); await app.save();
  await app.tab('today');
  return app;
}
const billTags = (app) => app.$$('.paper li').map((li) => (li.textContent.match(/บิล (\d+)/) || [])[1] || '-');

test('each order starts as its own bill', async () => {
  const app = await sixSeparateOrders();
  assert.equal(app.$$('.paper li').length, 7);
  assert.deepEqual(billTags(app), ['-', '-', '-', '-', '-', '-', '-']);
});

test('merging more than two bills puts them all in one bill', async () => {
  const app = await sixSeparateOrders();
  await app.click('[data-act=mergemode]');
  assert.ok(app.$('[data-act=domerge]').disabled, 'cannot merge with nothing chosen');
  await app.click('[data-act=mergecust]');                 // "เลือกทั้งหมดของ เพื่อนตัก (6 บิล)"
  assert.match(app.$('.mergebar').textContent, /เลือก 6 บิล · 6 รายการ/);
  await app.click('[data-act=domerge]');
  const tags = billTags(app);
  assert.deepEqual(tags.slice(0, 6), ['1', '1', '1', '1', '1', '1'], 'six lines share bill 1');
  assert.equal(tags[6], '-', "the other customer's bill is untouched");
  assert.match(app.$('.kpi.k2').textContent, /2 บิล/);
});

test('picking bills by hand, then undo restores the old bills', async () => {
  const app = await sixSeparateOrders();
  await app.click('[data-act=mergemode]');
  // three of the six (the page redraws after each tap, so look the boxes up again each time)
  for (const i of [0, 2, 4]) await app.click(app.$$('.mck')[i]);
  await app.click('[data-act=domerge]');
  assert.equal(billTags(app).filter((t) => t !== '-').length, 3);
  await app.click('[data-act=undomerge]');
  assert.deepEqual(billTags(app), ['-', '-', '-', '-', '-', '-', '-']);
});

test('the merge mode only appears with 2+ bills, and leaves when you change day', async () => {
  const app = await boot(); apps.push(app);
  await app.tab('today');
  assert.equal(app.$('[data-act=mergemode]'), null);
  await app.tab('record'); await app.cat('coffee'); await app.pick('Latte'); await app.save();
  await app.pick('Mocha'); await app.save();
  await app.tab('today');
  await app.click('[data-act=mergemode]');
  assert.ok(app.$('.mergebar'));
  await app.tab('record'); await app.tab('today');
  assert.equal(app.$('.mergebar'), null, 'leaving the page cancels merge mode');
});
