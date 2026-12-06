// B128 (Dec 6 2026): /board Scorecards shows one sheet in the preview; "Show sheet 2" adds the second and back.
// usage: node tests/local/board-cards-prev.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  await page.evaluate(() => go('cards')); await page.waitForTimeout(1500);
  const n = () => page.evaluate(() => document.querySelectorAll('#c_prev .sheet').length);
  const h0 = await page.evaluate(() => document.documentElement.scrollHeight / innerHeight);
  ok(await n() === 1 && /first sheet/.test(await page.textContent('#c_prev')), w + ' one sheet in the preview (' + h0.toFixed(2) + ' screens)');
  await page.click('#c_prev2'); await page.waitForTimeout(300);
  ok(await n() === 2 && /Show 1 sheet/.test(await page.textContent('#c_prev2')), w + ' Show sheet 2 adds the second');
  await page.click('#c_prev2'); await page.waitForTimeout(300);
  ok(await n() === 1, w + ' Show 1 sheet goes back');
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
