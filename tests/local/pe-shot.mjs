// Screenshot of one tab of an event app (whole screen, to look at): node tests/local/pe-shot.mjs <app> <tab> <width> <out.png> [clickSelector]
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
import { open } from './harness.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const [app, tab, w, out, click] = process.argv.slice(2);
const m = fs.readFileSync(app, 'utf8').match(/export const \w+ = ("[\s\S]*");\s*$/);
const file = path.join(os.tmpdir(), 'px-' + path.basename(app) + '.html');
fs.writeFileSync(file, JSON.parse(m[1]).replace('"__BBS_Q__"', '{}'));
const { browser, page, errs } = await open(file, path.join(here, 'pe-mocks.js'), +w);
await page.waitForTimeout(2500);
if (tab) { await page.click(`[role=tab]:has-text("${tab}")`); await page.waitForTimeout(1200); }
if (click) { for (const c of click.split(';;')) { await page.click(c); await page.waitForTimeout(700); } }
const h = await page.evaluate(() => { const mn = document.querySelector('[class$="-main"]'); return Math.ceil(mn.getBoundingClientRect().top + mn.scrollHeight); });
await page.setViewportSize({ width: +w, height: Math.min(Math.max(h, 844), 2600) }); await page.waitForTimeout(500);
await page.screenshot({ path: out });
console.log('h', h, (h / (+w < 700 ? 844 : 800)).toFixed(2), errs.join(';'), await page.evaluate(() => window.__pe2err || ''));
await browser.close();
