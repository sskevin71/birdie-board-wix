// B128 (Dec 6 2026, run 0636): /board Field: the "no GHIN handicap" notice is one line (tap to read); Record / Edit
// minutes: the notes box is 150 px and grows while it has the cursor; its text is kept.
// usage: node tests/local/board-nt1.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.evaluate(() => go('field')); await page.waitForTimeout(2500);
  let s = await page.evaluate(() => { const m = [...document.querySelectorAll('#app .card > .msg.err')].find(x => /no GHIN handicap/.test(x.textContent)); return m && { a: m.getAttribute('data-nt1'), h: m.offsetHeight }; });
  ok(s && s.a === '1' && s.h < 70, w + ' no-GHIN notice is one line (' + (s && s.h) + ' px; was 133 at 390)');
  await page.evaluate(() => [...document.querySelectorAll('#app .card > .msg.err')].find(x => /no GHIN handicap/.test(x.textContent)).click()); await page.waitForTimeout(200);
  s = await page.evaluate(() => [...document.querySelectorAll('#app .card > .msg.err')].find(x => /no GHIN handicap/.test(x.textContent)).offsetHeight);
  ok(s > 70 || w > 1000, w + ' tap: it opens (' + s + ' px)');
  await page.evaluate(() => go('minutes', 'min0')); await page.waitForTimeout(2500);
  const t = await page.evaluate(() => { const a = document.getElementById('mn_notes'); return { h: a.offsetHeight, v: a.value.length }; });
  ok(t.h <= 152 && t.v > 0, w + ' minutes notes box 150 px (' + t.h + '), text kept');
  await page.focus('#mn_notes'); await page.waitForTimeout(400);
  ok(await page.evaluate(() => document.getElementById('mn_notes').offsetHeight) > 300, w + ' with the cursor it grows');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ' no sideways scroll');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
