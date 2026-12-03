// Prints the HTML, size and some CSS of elements on one tab of an event app: node tests/local/pe-html.mjs <app> <tab> <width> <selector> [n] [cssprops]
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
import { open } from './harness.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const [app, tab, w, sel, n, props] = process.argv.slice(2);
const m = fs.readFileSync(app, 'utf8').match(/export const \w+ = ("[\s\S]*");\s*$/);
const file = path.join(os.tmpdir(), 'px-' + path.basename(app) + '.html');
fs.writeFileSync(file, JSON.parse(m[1]).replace('"__BBS_Q__"', '{}'));
const { browser, page } = await open(file, path.join(here, 'pe-mocks.js'), +w);
await page.waitForTimeout(2500);
if (tab) { await page.click(`[role=tab]:has-text("${tab}")`); await page.waitForTimeout(1200); }
console.log(await page.evaluate(([sel, n, props]) => [...document.querySelectorAll(sel)].slice(0, +n || 1).map(e => { const cs = getComputedStyle(e); return e.outerHTML.slice(0, 1500) + '\n  -> ' + e.offsetWidth + 'x' + e.offsetHeight + ' sw=' + e.scrollWidth + ' ' + (props || 'display,overflow-x,grid-template-columns,padding,font-size').split(',').map(p => p + ':' + cs.getPropertyValue(p)).join('; '); }).join('\n\n'), [sel, n, props]));
await browser.close();
