// Heights of every tab of the charity event app with sample data (ch-mocks.js): node tests/local/ch-look.mjs [width] [shots dir]
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
import { open } from './harness.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const w = +(process.argv[2] || 390), dir = process.argv[3];
const m = fs.readFileSync(path.join(here, '../../src/public/charityApp.js'), 'utf8').match(/export const \w+ = ("[\s\S]*");\s*$/);
const file = path.join(os.tmpdir(), 'ch-app.html'); fs.writeFileSync(file, JSON.parse(m[1]).replace('"__BBS_Q__"', '{"event":"sample"}'));
const { browser, page, errs } = await open(file, path.join(here, 'ch-mocks.js'), w);
await page.waitForTimeout(2000);
const n = await page.locator('[role=tab]').count();
for (let i = 0; i < n; i++) {
  await page.locator('[role=tab]').nth(i).click(); await page.waitForTimeout(600);
  const r = await page.evaluate(() => { const mn = document.querySelector('.ch-main'); return { tab: document.querySelector('[role=tab][aria-selected=true]').innerText.trim(), top: Math.round(mn.getBoundingClientRect().top), h: mn.scrollHeight, kids: [...mn.children].map(c => c.tagName.toLowerCase() + '.' + c.className + ' ' + c.offsetHeight + ' "' + c.textContent.trim().slice(0, 30) + '"') }; });
  console.log(r.tab, ((r.top + r.h) / (w < 700 ? 844 : 800)).toFixed(2), 'top', r.top); if (process.argv[4]) console.log('   ' + r.kids.join('\n   '));
  if (dir) { await page.setViewportSize({ width: w, height: Math.min(Math.max(r.top + r.h, 844), 2600) }); await page.waitForTimeout(200); await page.screenshot({ path: path.join(dir, 'ch-' + w + '-' + i + '.png') }); await page.setViewportSize({ width: w, height: w < 700 ? 844 : 800 }); }
}
console.log('unknown', await page.evaluate(() => window.__unknown.join()), errs.join(';'));
await browser.close();
