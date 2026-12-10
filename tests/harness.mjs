// Loads the real app (app/index.html + app/app.js) in jsdom with an in-memory IndexedDB,
// so tests drive it the same way a person would: by clicking buttons.
import 'fake-indexeddb/auto';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

const appDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'app');
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function boot({ config, fetchImpl, theme } = {}) {
  const html = readFileSync(join(appDir, 'index.html'), 'utf8')
    .replace(/<script[^>]*src=[^>]*><\/script>/g, '')   // we run the scripts ourselves
    .replace(/<link[^>]*>/g, '');
  const dom = new JSDOM(html, { url: 'http://localhost:8090/', runScripts: 'outside-only', pretendToBeVisual: true });
  const w = dom.window;
  w.indexedDB = new IDBFactory();   // a separate empty database per test w.IDBKeyRange = IDBKeyRange;
  w.scrollTo = () => {};
  w.matchMedia = w.matchMedia || (() => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  if (theme) w.localStorage.setItem('hampresso-theme', theme);
  if (config) w.HAMPRESSO_CONFIG = config;
  if (fetchImpl) w.fetch = fetchImpl;
  w.eval(readFileSync(join(appDir, 'theme-init.js'), 'utf8'));
  w.eval(readFileSync(join(appDir, 'app.js'), 'utf8'));
  await sleep(150);
  return makeApp(w);
}

function makeApp(w) {
  const d = w.document;
  const $ = (s) => d.querySelector(s);
  const $$ = (s) => [...d.querySelectorAll(s)];
  const app = {
    w, d, $, $$,
    close() { w.close(); },   // stops the app's timers so the test process can exit
    async click(el) { if (typeof el === 'string') el = $(el); if (!el) throw new Error('element not found'); el.click(); await sleep(40); },
    async tab(name) { await app.click(`nav [data-v=${name}]`); },
    async cat(c) { await app.click(`[data-act=cat][data-v=${c}]`); },
    async pick(name) {
      const t = $$('.tile').find((x) => x.textContent.trim().startsWith(name));
      if (!t) throw new Error('tile not found: ' + name);
      await app.click(t);
    },
    async save() { await app.click('[data-act=save]'); await sleep(60); },
    rows() { return $$('.recent li'); },
    rowText(i = 0) { return app.rows()[i].textContent.replace(/\s+/g, ' ').trim(); },
    async setValue(sel, v) { const el = $(sel); el.value = v; el.dispatchEvent(new w.Event('input', { bubbles: true })); el.dispatchEvent(new w.Event('change', { bubbles: true })); await sleep(20); },
  };
  return app;
}
