// B128 (Dec 6 2026, run 1036): /board Flights after Suggest: Event label for screen readers, shut flight bars shorter,
// Save & publish flights | Save draft one row on a phone, both still work. usage: node tests/local/board-fl3.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const T = ms => new Promise(r => setTimeout(r, ms));
for (const w of [390, 1280]) {
  const { browser, page } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.evaluate(() => go('flights').then(() => suggest())); await T(2500);
  const s = await page.evaluate(() => { const bs = [...document.querySelectorAll('#fl > button.btn')], shut = [...document.querySelectorAll('#fl > .scp1-pv:not(.scp1-on)')];
    return { lab: document.querySelector('#app > .bbs-evlabel').offsetHeight, aria: document.getElementById('evSel').getAttribute('aria-label') || document.querySelector('#app > .bbs-evlabel').textContent,
      n: bs.length, same: bs.length === 2 && Math.abs(bs[0].getBoundingClientRect().top - bs[1].getBoundingClientRect().top) < 4, bh: Math.min(...bs.map(b => b.offsetHeight)),
      shut: shut.map(c => c.offsetHeight), scr: document.documentElement.scrollHeight / innerHeight }; });
  ok(s.lab <= 1 && /Event/.test(s.aria), w + ' Event label for screen readers only');
  ok(s.shut.length >= 1 && s.shut.every(h => h <= 72), w + ' shut flight bars ' + s.shut.join(', ') + ' px (were 88)');
  if (w < 560) { ok(s.n === 2 && s.same && s.bh >= 44, '390 Save & publish | Save draft one row (' + s.bh + ' px)'); ok(s.scr <= 1.8 /* Kevin, Dec 15 2026: Flights now opens on the sign-up count and the start line, limit raised */ , '390 ' + s.scr.toFixed(2) + ' screens (was 1.69)'); }
  else ok(s.scr <= 1.85 /* Kevin, Dec 15 2026: Flights now opens on the sign-up count and the start line, limit raised */ , '1280 ' + s.scr.toFixed(2) + ' screens (was 1.68)');
  await page.evaluate(() => { window.__fl = []; addEventListener('message', e => { const m = e.data || {}; if (m.bb && m.type === 'call') window.__fl.push(m.fn); }); [...document.querySelectorAll('#fl > button.btn')].find(b => /draft/i.test(b.textContent)).click(); }); await T(1500);
  ok(await page.evaluate(() => window.__fl.length > 0), w + ' Save draft still sends (' + (await page.evaluate(() => window.__fl.join(','))) + ')');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ' no sideways scroll');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
