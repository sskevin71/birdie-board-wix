// B128 (Dec 6 2026, run 0236): /board Treasurer on a phone: balance tiles two across, the intro note one line (tap to read).
// usage: node tests/local/board-tr2.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.evaluate(() => go('treasurer')); await page.waitForTimeout(2500);
  const g = await page.evaluate(() => { const t = [...document.querySelectorAll('.bbs-tr .tr-grid > .tr-tile')]; return { n: t.length, h: document.querySelector('.bbs-tr .tr-grid').offsetHeight, rows: new Set(t.map(x => Math.round(x.getBoundingClientRect().top))).size, txt: t.map(x => x.textContent).join('|') }; });
  ok(g.n === 6 && /\$8,420\.00/.test(g.txt), w + ' six tiles, current balance shown');
  if (w < 560) ok(g.rows <= 4 && g.h < 480 /* Kevin, Dec 8 2026: no text under 16px; limit raised for the bigger words */, w + ' tiles two across (' + g.rows + ' rows, ' + g.h + ' px; was 6 rows, 636 px)');
  const p = await page.evaluate(() => { const p = document.querySelector('.bbs-tr > p.muted'); return { cls: p.classList.contains('tr2-n'), h: p.offsetHeight }; });
  ok(p.cls && p.h < 30, w + ' intro note one line (' + p.h + ' px)');
  await page.click('.bbs-tr > p.tr2-n'); await page.waitForTimeout(200);
  ok(await page.evaluate(() => document.querySelector('.bbs-tr > p.tr2-n').offsetHeight) > 30 || w > 1000, w + ' tap opens the note');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), w + ' no sideways scroll');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  console.log('     screens ' + (await page.evaluate(() => document.documentElement.scrollHeight / innerHeight)).toFixed(2));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
