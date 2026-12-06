// B128 (Dec 6 2026, run 1036): /board shut flight bars (bbs-scp1) shorter; Scores' shut "Posted results sheets &
// handbook" bar one line. usage: node tests/local/board-scp2.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const T = ms => new Promise(r => setTimeout(r, ms));
for (const w of [390, 1280]) {
  const { browser, page } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.evaluate(() => go('scores').then(() => preview())); await T(2500);
  const s = await page.evaluate(() => ({ shut: [...document.querySelectorAll('#pv > .scp1-pv:not(.scp1-on)')].map(c => c.offsetHeight), sb: document.getElementById('sheetsBox').offsetHeight, scr: document.documentElement.scrollHeight / innerHeight }));
  ok(s.shut.length >= 1 && s.shut.every(h => h <= 60), w + ' shut flight bars ' + s.shut.join(', ') + ' px (were 74)');
  ok(s.sb <= 66, w + ' sheets bar ' + s.sb + ' px (was 71)');
  if (w < 560) ok(s.scr <= 1.58, '390 Scores preview ' + s.scr.toFixed(2) + ' screens (was 1.63)');
  await page.evaluate(() => document.querySelector('#pv > .scp1-pv:not(.scp1-on) > .scp1-h').click()); await T(400);
  ok(await page.evaluate(() => { const c = document.querySelector('#pv > .scp1-pv.scp1-on'); return !!c && !!c.querySelector('table') && c.querySelector('table').offsetHeight > 50; }), w + ' a flight bar still opens its table');
  await page.evaluate(() => document.querySelector('#sheetsBox > summary').click()); await T(400);
  ok(await page.evaluate(() => { const d = document.getElementById('sheetsBox'); return d.open && d.offsetHeight > 90; }), w + ' sheets bar opens');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ' no sideways scroll');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
