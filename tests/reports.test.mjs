import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { boot } from './harness.mjs';

const apps = [];
after(() => apps.forEach((a) => a.close()));

// the empty app can load made-up sample data; reports are checked against that
async function withDemo() {
  const app = await boot(); apps.push(app);
  await app.tab('reports');
  await app.click('[data-act=loaddemo]');
  assert.ok(app.$('.kpi.k1'), 'report shows after loading sample data');
  return app;
}
const money = (s) => Number(s.replace(/[^\d.-]/g, ''));
const sales = (app) => money(app.$('.kpi.k1 .num').textContent);
async function pickKey(app, value) { await app.setValue('#repkey', value); }

test('weekly report: weeks (Mon-Sun) add up to the all-time total', async () => {
  const app = await withDemo();
  await app.click('[data-act=repmode][data-v=all]');
  const total = sales(app);
  await app.click('[data-act=repmode][data-v=week]');
  const weeks = app.$$('#repkey option').map((o) => o.value);
  assert.ok(weeks.length >= 2, 'more than one week of data');
  let acc = 0;
  for (const w of weeks) { await pickKey(app, w); acc += sales(app); }
  assert.equal(acc, total);
  // keys are Mondays
  for (const w of weeks) assert.equal(new Date(w + 'T00:00:00').getDay(), 1, w + ' is a Monday');
});

test('a period shows the change versus the previous one (and the first one does not)', async () => {
  const app = await withDemo();
  await app.click('[data-act=repmode][data-v=week]');
  const weeks = app.$$('#repkey option').map((o) => o.value).sort();
  await pickKey(app, weeks[1]);
  assert.match(app.$('.kpi.k1').textContent, /จากช่วงก่อน/);
  await pickKey(app, weeks[0]);
  assert.doesNotMatch(app.$('.kpi.k1').textContent, /จากช่วงก่อน/);
});

test('detailed month report has profit-by-day and busiest-hours charts', async () => {
  const app = await withDemo();
  await app.click('[data-act=repmode][data-v=month]');
  await app.click('[data-act=repdetail][data-v=true]');
  const titles = app.$$('#view h2').map((h) => h.textContent);
  assert.ok(titles.some((t) => /กำไรขั้นต้นรายวัน/.test(t)), 'profit by day: ' + titles.join(' | '));
  assert.ok(titles.some((t) => /ช่วงเวลาที่ขายดี/.test(t)), 'busy hours');
});

test('copy summary puts a readable text on the clipboard', async () => {
  const app = await withDemo();
  let copied = '';
  Object.defineProperty(app.w.navigator, 'clipboard', { value: { writeText: async (t) => { copied = t; } }, configurable: true });
  await app.click('[data-act=repmode][data-v=week]');
  await app.click('[data-act=repcopy]');
  assert.match(copied, /^Hampresso /);
  assert.match(copied, /ยอดขาย ฿[\d,]+ · \d+ แก้ว/);
  assert.match(copied, /ขายดี:\n1\. /);
});
