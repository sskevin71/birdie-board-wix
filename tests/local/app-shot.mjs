// Screenshot and outline of any single-export app with the event-app sample store (to look at):
//   node tests/local/app-shot.mjs <app file> <width> <out.png> [click selectors separated by ;;] [Q json]
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
import { open } from './harness.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const [app, w, out, click, q] = process.argv.slice(2);
const m = fs.readFileSync(app, 'utf8').match(/export const \w+ = ("[\s\S]*");\s*$/);
const file = path.join(os.tmpdir(), 'as-' + path.basename(app) + '.html');
fs.writeFileSync(file, JSON.parse(m[1]).replace('"__BBS_Q__"', q || '{}'));
const { browser, page, errs } = await open(file, path.join(here, 'pe-mocks.js'), +w);
await page.waitForTimeout(2500);
if (click) for (const c of click.split(';;')) { await page.click(c); await page.waitForTimeout(800); }
const info = await page.evaluate(() => { const L = []; const h = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight);
  (function walk(e, d) { [...e.children].forEach(c => { if (/STYLE|SCRIPT/.test(c.tagName) || !c.offsetHeight) return; L.push('  '.repeat(d) + c.tagName.toLowerCase() + (c.id ? '#' + c.id : '') + (typeof c.className === 'string' && c.className ? '.' + c.className.replace(/ +/g, '.') : '') + ' h=' + c.offsetHeight + ' "' + c.textContent.trim().replace(/\s+/g, ' ').slice(0, 40) + '"'); if (d < 2) walk(c, d + 1); }); })(document.body, 0);
  return { h, calls: window.__calls, unknown: window.__unknown, L: L.join('\n') }; });
await page.setViewportSize({ width: +w, height: Math.min(Math.max(info.h, 844), 3000) }); await page.waitForTimeout(400);
await page.screenshot({ path: out });
console.log('height', info.h, (info.h / (+w < 700 ? 844 : 800)).toFixed(2), 'calls', [...new Set(info.calls)].join(','), 'unknown', [...new Set(info.unknown)].join(','), errs.join(';')); console.log(info.L);
await browser.close();
