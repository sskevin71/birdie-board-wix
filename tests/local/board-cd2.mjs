// B128 (Dec 6 2026, run 0836): /board Scorecards: Event label for screen readers only (aria-label on the drop-down),
// the notice over the cards one line (tap to read), Card size bar and the sheets line one line, Print 52 px.
// usage: node tests/local/board-cd2.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.evaluate(() => go('cards')); await page.waitForTimeout(2500);
  let s = await page.evaluate(() => { const m = document.querySelector('#app > .msg.err');
    return { lab: document.querySelector('label.bbs-evlabel').offsetHeight, aria: document.getElementById('evSel').getAttribute('aria-label'), m: m && m.offsetHeight, sum: document.getElementById('c_sum').offsetHeight,
      fit: document.getElementById('c_fit').offsetHeight, pr: document.querySelector('#c_which + .btn.big').offsetHeight, scr: document.documentElement.scrollHeight / innerHeight }; });
  ok(s.lab <= 1 && s.aria === 'Event', w + ' Event label for screen readers only, drop-down aria-label "Event"');
  ok(s.m <= 46 && s.sum <= 52 && s.fit <= 36, w + ' notice ' + s.m + ' px, Card size bar ' + s.sum + ' px, sheets line ' + s.fit + ' px: one line each');
  ok(s.pr >= 44 && s.pr <= 56, w + ' Print ' + s.pr + ' px');
  ok(s.scr <= (w < 560 ? 1.7 : 1.97), w + ' Scorecards ' + s.scr.toFixed(2) + ' screens (was ' + (w < 560 ? '1.83' : '2.02') + ')');
  await page.click('#app > .msg.err'); await page.waitForTimeout(200);
  ok(await page.evaluate(() => document.querySelector('#app > .msg.err').getAttribute('data-cd2') === 'o'), w + ' tap the notice: it opens');
  await page.click('#c_sum'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => document.getElementById('c_set').open && document.getElementById('c_pre').offsetHeight > 0), w + ' Card size bar still opens its settings');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ' no sideways scroll');
  await page.evaluate(() => go('field')); await page.waitForTimeout(1500);
  ok(await page.evaluate(() => !document.getElementById('app').hasAttribute('data-cd2')), w + ' another tab: mark off');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
