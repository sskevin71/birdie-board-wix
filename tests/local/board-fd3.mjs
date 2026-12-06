// B128 (Dec 6 2026, run 0836): /board Field on a phone: Add guest | Download CSV 48 px, player rows shorter, every
// button still 44 px or more; wide screens unchanged. usage: node tests/local/board-fd3.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.evaluate(() => go('field')); await page.waitForTimeout(2500);
  const s = await page.evaluate(() => { const b = [...document.querySelectorAll('.fd1-add > .btn, .bd1-tw > button[onclick="csv()"]')].map(x => x.offsetHeight); const r = [...document.querySelectorAll('table.bd1-pt tr.bd1-r')].filter(x => x.offsetHeight).map(x => x.offsetHeight);
    const all = [...document.querySelectorAll('#app button, #app select')].filter(x => x.offsetHeight && x.closest('table.bd1-pt')).map(x => x.offsetHeight);
    return { mark: document.getElementById('app').hasAttribute('data-fd3'), b, r, min: Math.min(...all), scr: document.documentElement.scrollHeight / innerHeight }; });
  ok(s.mark, w + ' Field tab marked');
  if (w < 560) {
    ok(s.b.length === 2 && s.b.every(h => h >= 44 && h <= 50), '390 Add guest | Download CSV ' + s.b.join(',') + ' px (was 58)');
    ok(s.r.length && s.r.every(h => h <= 48), '390 player rows ' + s.r.join(',') + ' px (were 51)');
    ok(s.scr <= 1.66, '390 Field ' + s.scr.toFixed(2) + ' screens (was 1.69)');
  } else ok(s.b.every(h => h > 50), '1280 buttons unchanged (' + s.b.join(',') + ')');
  ok(s.min >= 40, w + ' row controls still full size (' + s.min + ' px)');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ' no sideways scroll');
  await page.evaluate(() => go('scores')); await page.waitForTimeout(1500);
  ok(await page.evaluate(() => !document.getElementById('app').hasAttribute('data-fd3')), w + ' another tab: mark off');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
