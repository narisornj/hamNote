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
// every week that has sales, found the way a person would: step back with the arrow until it is greyed out
async function weeksOf(app) {
  const out = [app.$('#repkey').value];
  while (!app.$$('[data-act=repstep]')[0].disabled) { await app.click(app.$$('[data-act=repstep]')[0]); out.push(app.$('#repkey').value); }
  return out;
}

test('weekly report: weeks (Mon-Sun) add up to the all-time total', async () => {
  const app = await withDemo();
  await app.click('[data-act=repmode][data-v=all]');
  const total = sales(app);
  await app.click('[data-act=repmode][data-v=week]');
  const weeks = await weeksOf(app);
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
  const weeks = (await weeksOf(app)).sort();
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

test('weekly report: any date picks its Mon-Sun week, and a week with no sales is just empty', async () => {
  const app = await withDemo();
  await app.click('[data-act=repmode][data-v=week]');
  assert.ok(app.$('input#repkey[type=date]') && !app.$('select#repkey'));
  await pickKey(app, '2026-12-10');                                   // a Thursday
  assert.equal(app.$('#repkey').value, '2026-12-07');                 // -> that week's Monday
  assert.match(app.$('.daylbl').textContent, /7.*13/);
  await pickKey(app, '2000-01-05');
  assert.equal(app.$('.kpi.k1'), null);
});

test('monthly report: pick the year, then the month; months without sales are greyed out', async () => {
  const app = await withDemo();
  await app.click('[data-act=repmode][data-v=month]');
  assert.equal(app.$('select#repkey'), null);
  const chips = app.$$('.mchip');
  assert.equal(chips.length, 12);
  const on = chips.filter((c) => !c.disabled);
  assert.ok(on.length >= 1 && on.length < 12, 'only months with sales are enabled');
  assert.equal(app.$$('.mchip[aria-pressed=true]').length, 1, 'the latest month is selected');
  for (const c of on) { await app.click(app.$(`.mchip[data-v="${c.dataset.v}"]`)); assert.ok(app.$('.kpi.k1'), c.dataset.v + ' has a report'); }
  const yr = app.$$('[data-act=repyear]');
  assert.ok(yr[0].disabled && yr[1].disabled, 'one year of data -> year arrows are greyed out');
});

test('daily report uses a calendar; the arrows jump between days that have sales', async () => {
  const app = await withDemo();
  await app.click('[data-act=repmode][data-v=day]');
  const input = app.$('input#repkey[type=date]');
  assert.ok(input, 'a date picker, not a long dropdown');
  assert.equal(app.$('select#repkey'), null);
  const last = input.value;
  assert.equal(input.max, last);
  assert.ok(app.$$('[data-act=repstep]')[1].disabled, 'no "next" after the latest day');
  const before = sales(app);
  await app.click(app.$$('[data-act=repstep]')[0]);          // previous day with sales
  assert.ok(app.$('#repkey').value < last, 'moved to an earlier day');
  await app.click(app.$$('[data-act=repstep]')[1]);          // and back
  assert.equal(app.$('#repkey').value, last);
  assert.equal(sales(app), before);
  // a date with no sales shows an empty report instead of breaking
  await pickKey(app, '2000-01-01');
  assert.equal(app.$('#repkey').value, '2000-01-01');
  assert.equal(app.$('.kpi.k1'), null);
});
