// B128 (Dec 6 2026, run 1334): /board a past event's Posted results: one-line result rows on a phone, heading + sheet link one line from 561 px.
// usage: node tests/local/board-pr2.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const T = ms => new Promise(r => setTimeout(r, ms));
for (const w of [390, 1280]) {
  const { browser, page } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.evaluate(() => go('postedEvent', 'past0')); await T(2500);
  const s = await page.evaluate(() => {
    const a = document.getElementById('app'), t = a.querySelector('table');
    const rows = [...t.tBodies[0].rows].filter(r => r.offsetHeight);
    return { on: a.hasAttribute('data-pr2'), maxRow: Math.max(...rows.map(r => r.offsetHeight)), n: rows.length,
      fit: t.scrollWidth <= t.parentElement.clientWidth + 1, scr: document.documentElement.scrollHeight / innerHeight,
      txt: t.tBodies[0].rows[0].innerText.replace(/\s+/g, ' ').trim(), link: !!a.querySelector(':scope > h3 + p > a[href]') };
  });
  ok(s.on, w + ' marked on Posted results');
  ok(s.maxRow <= (w < 560 ? 62 : 44) /* Kevin, Dec 8 2026: no text under 16px; limit raised for the bigger words: a long name may take two lines on a phone */, w + ' each result row one line, or two on a phone (' + s.maxRow + ' px)');
  ok(s.fit, w + ' table fits its box (no sideways scroll inside)');
  ok(s.scr <= (w < 560 ? 1.7 : 1.5) /* Kevin, Dec 8 2026: no text under 16px; limit raised for the bigger words */, w + ' page ' + s.scr.toFixed(2) + ' screens (was ' + (w < 560 ? 1.64 : 1.54) + ')');
  ok(/Adams, A\. 1 1st Gross 76 70 12 40/.test(s.txt), w + ' same words and numbers (' + s.txt + ')');
  ok(s.link, w + ' posted results sheet link still there');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ' no sideways scroll');
  await page.evaluate(() => go('field')); await T(1500);
  ok(await page.evaluate(() => !document.getElementById('app').hasAttribute('data-pr2')), w + ' not on other tabs');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
