// Heights (and, with a 5th argument, the top-level pieces) of every tab of a small app: node tests/local/tabs-look.mjs <app file> <main selector> <mocks file> [width] [list] [shots dir]
import fs from 'fs'; import os from 'os'; import path from 'path';
import { open } from './harness.mjs';
const [app, sel, mocks, wa, list, dir] = process.argv.slice(2); const w = +(wa || 390);
const m = fs.readFileSync(app, 'utf8').match(/export const \w+ = ("[\s\S]*");\s*$/);
const file = path.join(os.tmpdir(), 'tl-' + path.basename(app) + '.html'); fs.writeFileSync(file, JSON.parse(m[1]).replace('"__BBS_Q__"', '{}'));
const { browser, page, errs } = await open(file, mocks, w);
await page.waitForTimeout(2500);
const n = await page.locator('[role=tab]').count();
for (let i = 0; i < n; i++) {
  await page.locator('[role=tab]').nth(i).click(); await page.waitForTimeout(700);
  const r = await page.evaluate((sel) => { const mn = document.querySelector(sel); return { tab: document.querySelector('[role=tab][aria-selected=true]').innerText.trim(), top: Math.round(mn.getBoundingClientRect().top), h: mn.scrollHeight, side: mn.scrollWidth - mn.clientWidth, kids: [...mn.children].map(c => c.tagName.toLowerCase() + '.' + c.className + ' ' + c.offsetHeight + ' kids ' + c.childElementCount + ' "' + c.textContent.trim().replace(/\s+/g, ' ').slice(0, 60) + '"') }; }, sel);
  console.log(r.tab, ((r.top + r.h) / (w < 700 ? 844 : 800)).toFixed(2), 'top', r.top, r.side > 1 ? 'SIDEWAYS ' + r.side : ''); if (list && list !== '0') console.log('   ' + r.kids.join('\n   '));
  if (dir) { await page.setViewportSize({ width: w, height: Math.min(Math.max(r.top + r.h, 844), 2600) }); await page.waitForTimeout(200); await page.screenshot({ path: path.join(dir, 'tl-' + w + '-' + i + '.png') }); await page.setViewportSize({ width: w, height: w < 700 ? 844 : 800 }); }
}
console.log('unknown', await page.evaluate(() => [...new Set(window.__unknown)].join()), 'paths', await page.evaluate(() => [...new Set(window.__paths || [])].join(' ; ')), errs.join(';'));
await browser.close();
