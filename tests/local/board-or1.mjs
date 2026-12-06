// B128 (Dec 6 2026, run 1036): /board owner's Board Members list on a phone: two across, note one line; a button still
// opens that person's page; wide screens unchanged. usage: node tests/local/board-or1.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const T = ms => new Promise(r => setTimeout(r, ms));
for (const w of [390, 1280]) {
  const { browser, page } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.evaluate(() => go('ownerRoster')); await T(2500);
  const s = await page.evaluate(() => { const bs = [...document.querySelectorAll('#app > .evgrid > button[onclick*="ownerProfile"]')];
    const tops = new Set(bs.map(b => Math.round(b.getBoundingClientRect().top)));
    return { n: bs.length, rows: tops.size, min: Math.min(...bs.map(b => b.offsetHeight)), cut: bs.some(b => b.scrollWidth > b.clientWidth + 1),
      p: document.querySelector('#app > p').offsetHeight, scr: document.documentElement.scrollHeight / innerHeight }; });
  if (w < 560) { ok(s.n >= 12 && s.rows <= Math.ceil(s.n / 2), '390 ' + s.n + ' people in ' + s.rows + ' rows (two across)'); ok(s.min >= 44 && !s.cut, '390 buttons ' + s.min + '+ px, no words cut'); ok(s.p <= 30, '390 note one line'); ok(s.scr <= 1.3, '390 ' + s.scr.toFixed(2) + ' screens (was 1.70)'); }
  else ok(s.scr <= 1.1, '1280 ' + s.scr.toFixed(2) + ' screens (was 1.07)');
  await page.evaluate(() => document.querySelector('#app > .evgrid > button[onclick*="ownerProfile"]').click()); await T(2000);
  ok(await page.evaluate(() => S.cur === 'ownerProfile'), w + ' a person opens his page');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ' no sideways scroll');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
