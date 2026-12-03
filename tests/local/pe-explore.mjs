// Prints the element tree and heights of one tab of an event app: node tests/local/pe-explore.mjs <app> <tab text> [width] [depth]
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
import { open } from './harness.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const app = process.argv[2], tab = process.argv[3], w = +(process.argv[4] || 390), depth = +(process.argv[5] || 2);
const m = fs.readFileSync(app, 'utf8').match(/export const \w+ = ("[\s\S]*");\s*$/);
const file = path.join(os.tmpdir(), 'px-' + path.basename(app) + '.html');
fs.writeFileSync(file, JSON.parse(m[1]).replace('"__BBS_Q__"', '{}'));
const { browser, page, errs } = await open(file, path.join(here, 'pe-mocks.js'), w);
await page.waitForTimeout(2500);
if (tab) { await page.click(`[role=tab]:has-text("${tab}")`); await page.waitForTimeout(1200); }
const out = await page.evaluate((depth) => {
  const mn = document.querySelector('[class$="-main"]'); const L = [];
  L.push('main top ' + mn.getBoundingClientRect().top + ' scrollH ' + mn.scrollHeight + ' screens ' + ((mn.getBoundingClientRect().top + mn.scrollHeight) / innerHeight).toFixed(2));
  (function walk(e, d) { [...e.children].forEach(c => { if (c.tagName === 'STYLE' || c.tagName === 'SCRIPT') return; const t = (c.childElementCount ? '' : c.textContent.trim().slice(0, 50)); L.push('  '.repeat(d) + c.tagName.toLowerCase() + (c.className && typeof c.className === 'string' ? '.' + c.className.replace(/ /g, '.') : '') + ' h=' + c.offsetHeight + ' kids=' + c.childElementCount + (t ? ' "' + t + '"' : (' "' + c.textContent.trim().replace(/\s+/g, ' ').slice(0, 40) + '"'))); if (d < depth) walk(c, d + 1); }); })(mn, 0);
  return L.join('\n'); }, depth);
console.log(out); if (errs.length) console.log('ERRS', errs);
await browser.close();
