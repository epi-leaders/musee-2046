import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const require = createRequire(import.meta.url);
const root = resolve(import.meta.dirname, '..');

/* Charge le HTML du site dans le document jsdom (sans exécuter ses scripts). */
export function loadPage() {
  const html = readFileSync(resolve(root, 'index.html'), 'utf8');
  const body = html.slice(html.indexOf('<body>') + 6, html.indexOf('</body>')).replace(/<script[\s\S]*?<\/script>/g, '');
  document.body.innerHTML = body;
  document.documentElement.removeAttribute('style');
  document.documentElement.className = '';
}

/* Recharge un script du site comme s'il était inclus par une balise <script>. */
export function loadScript(rel) {
  const p = resolve(root, rel);
  delete require.cache[p];
  return require(p);
}

export function loadSite() {
  loadPage();
  globalThis.MuseeData = loadScript('js/lib/musee-data.js');
  globalThis.MuseeCore = loadScript('js/lib/musee-core.js');
  loadScript('js/app.js');
  return globalThis.MuseeApp;
}

export const $ = (s) => document.querySelector(s);
export const $$ = (s) => Array.from(document.querySelectorAll(s));
export const click = (s) => $(s).click();
