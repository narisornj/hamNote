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
// wait until fn() is truthy (or fail after `ms`): sync runs on timers, so tests poll instead of sleeping a fixed time
export async function until(fn, what = 'condition', ms = 8000) {
  const t0 = Date.now();
  for (;;) {
    const v = await fn();
    if (v) return v;
    if (Date.now() - t0 > ms) throw new Error('timed out waiting for ' + what);
    await sleep(25);
  }
}
// read a value the app saved in its IndexedDB "kv" store (menu, outbox, ...)
export function readKV(w, key) {
  return new Promise((resolve, reject) => {
    const open = w.indexedDB.open('hampresso');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const g = open.result.transaction('kv').objectStore('kv').get(key);
      g.onsuccess = () => { open.result.close(); resolve(g.result); };
      g.onerror = () => reject(g.error);
    };
  });
}

export async function boot({ config, fetchImpl, theme, preseed } = {}) {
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
  if (preseed) await preseed(w);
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
    async signIn(user = 'admin', pw = 'password123') {
      await app.tab('settings');
      await app.setValue('#sync-user', user); await app.setValue('#sync-pw', pw);
      await app.click('[data-act=signin]');
    },
    async setValue(sel, v) { const el = $(sel); el.value = v; el.dispatchEvent(new w.Event('input', { bubbles: true })); el.dispatchEvent(new w.Event('change', { bubbles: true })); await sleep(20); },
  };
  return app;
}

// put values straight into the app's IndexedDB before it starts (e.g. an outbox saved by an older version)
export function seedKV(w, values) {
  return new Promise((resolve, reject) => {
    const open = w.indexedDB.open('hampresso', 1);
    open.onupgradeneeded = () => { open.result.createObjectStore('orders', { keyPath: 'id' }); open.result.createObjectStore('kv'); };
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const tx = open.result.transaction('kv', 'readwrite');
      Object.entries(values).forEach(([k, v]) => tx.objectStore('kv').put(v, k));
      tx.oncomplete = () => { open.result.close(); resolve(); };
    };
  });
}
