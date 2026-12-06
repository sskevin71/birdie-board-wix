// B128 (Dec 6 2026, run 0836): /board Skins on a phone: "Include scorecards" and Print skins results on one line;
// the tick box still ticks and Print still runs. usage: node tests/local/board-skp.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.evaluate(() => go('skins')); await page.waitForTimeout(2500);
  const s = await page.evaluate(() => { const r = document.getElementById('skPrintBtn'); const b = r.querySelector('.btn'), l = r.querySelector('label');
    return { h: r.offsetHeight, same: Math.abs(b.getBoundingClientRect().top - l.getBoundingClientRect().top) < 30, bh: b.offsetHeight, scr: document.documentElement.scrollHeight / innerHeight }; });
  if (w < 560) { ok(s.h <= 60 && s.same, '390 tick box and Print on one line (' + s.h + ' px, was 97)'); ok(s.bh >= 44, '390 Print ' + s.bh + ' px'); ok(s.scr <= 1.38, '390 Skins ' + s.scr.toFixed(2) + ' screens (was 1.41)'); }
  else ok(s.h < 80, '1280 row as before (' + s.h + ' px)');
  await page.click('#skPrintCards'); ok(await page.evaluate(() => document.getElementById('skPrintCards').checked), w + ' Include scorecards ticks');
  ok(await page.evaluate(() => typeof skPrint === 'function'), w + ' Print still wired (skPrint)');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ' no sideways scroll');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
