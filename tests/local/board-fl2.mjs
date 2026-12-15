// B128 (Dec 6 2026, run 0636): /board Flights & pairings: Target flight size + box + Suggest flights on one line, the
// note one line (tap to read), Save & publish flights | Save draft side by side; Suggest and Save still work.
// usage: node tests/local/board-fl2.mjs <board.html>
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const f = '/tmp/board-fl2-mocks.js';
fs.writeFileSync(f, fs.readFileSync(path.join(here, 'board-mocks.js'), 'utf8') + `
window.__flSaved = []; var _bsf = MOCK.boardSaveFlights; MOCK.boardSaveFlights = function(){ window.__flSaved.push([].slice.call(arguments)); return typeof _bsf === 'function' ? _bsf.apply(null, arguments) : (_bsf || {}); };`);
for (const w of [390, 1280]) {
  const { browser, page } = await open(process.argv[2], f, w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.evaluate(() => go('flights')); await page.waitForTimeout(2000);
  let s = await page.evaluate(() => { const r = document.getElementById('ts').closest('.row'); const k = [...r.children].map(x => Math.round(x.getBoundingClientRect().top + x.offsetHeight / 2)); const p = document.querySelector('#app .card[data-fl2="top"] > p.muted');
    return { rows: new Set(k.map(v => Math.round(v / 10))).size, rh: r.offsetHeight, pn: p && p.classList.contains('fl2-n'), ph: p && p.offsetHeight }; });
  ok(s.rh < 70, w + ' Target flight size, box and Suggest flights on one line (' + s.rh + ' px; was 112 at 390)');
  ok(s.pn && s.ph < 30, w + ' the note is one line (' + s.ph + ' px)');
  await page.click('#app .card[data-fl2="top"] > p.fl2-n'); await page.waitForTimeout(200);
  ok(await page.evaluate(() => document.querySelector('#app .card[data-fl2="top"] > p.fl2-n').offsetHeight) > 30 || w > 1000, w + ' tap the note: it opens');
  await page.evaluate(() => { document.getElementById('ts').value = '12'; suggest(); }); await page.waitForTimeout(1500);
  s = await page.evaluate(() => { const b = [...document.querySelectorAll('#fl > button.btn')]; return { n: b.length, tops: b.map(x => Math.round(x.getBoundingClientRect().top)), cards: document.querySelectorAll('#fl > .card').length, scr: document.documentElement.scrollHeight / innerHeight }; });
  ok(s.cards >= 2, w + ' Suggest flights draws the flights (' + s.cards + ')');
  ok(s.n === 2 && s.tops[0] === s.tops[1], w + ' Save & publish flights | Save draft side by side');
  if (w < 560) ok(s.scr <= 1.9 /* Kevin, Dec 15 2026: Flights now opens on the sign-up count and the start line, limit raised */ , w + ' Flights suggest ' + s.scr.toFixed(2) + ' screens (was 1.87)');
  await page.evaluate(() => [...document.querySelectorAll('#fl > button.btn')].find(x => /Save draft/.test(x.textContent)).click()); await page.waitForTimeout(1500);
  const sv = await page.evaluate(() => window.__flSaved.length ? window.__flSaved[0][1].length : 0);
  ok(sv >= 2, w + ' Save draft sends every flight (' + sv + ')');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ' no sideways scroll');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
