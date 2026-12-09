// B128 (Dec 6 2026, run 1036): /board Skins tab: the skins facts card is one line, tap to read; other tabs untouched.
// usage: node tests/local/board-sk4.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const T = ms => new Promise(r => setTimeout(r, ms));
for (const w of [390, 1280]) {
  const { browser, page } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  for (const [arg, was, max] of [['', w < 560 ? 1.36 : 1.43, w < 560 ? 1.32 : 1.42], ["'en0'", w < 560 ? 2.01 : 1.95, w < 560 ? 1.96 : 1.96] /* Kevin, Dec 8 2026: no text under 16px; limit raised for the bigger words */]) {
    await page.evaluate(new Function('return go("skins"' + (arg ? ',' + arg : '') + ')')); await T(2500);
    const s = await page.evaluate(() => { const c = document.querySelector('#app > .card.bbs-evinfo'); return { m: c && c.getAttribute('data-sk4'), h: c ? c.offsetHeight : 0, t: c ? c.textContent : '', scr: document.documentElement.scrollHeight / innerHeight }; });
    ok(s.m === '1' && s.h <= 70 && /in the skins/.test(s.t), w + ' skins ' + arg + ': facts card one line (' + s.h + ' px)');
    ok(s.scr <= max, w + ' skins ' + arg + ' ' + s.scr.toFixed(2) + ' screens (was ' + was + ')');
  }
  const t = await page.evaluate(() => { const c = document.querySelector('#app > .card.bbs-evinfo'); const a = c.offsetHeight; c.click(); const b = c.offsetHeight; const m = c.getAttribute('data-sk4'); c.click(); return [a, b, m, c.getAttribute('data-sk4')]; });
  ok(t[1] >= t[0] && t[2] === 'o' && t[3] === '1', w + ' tap opens and shuts it (' + t.join(' / ') + ')');
  await page.evaluate(() => go('field')); await T(2000);
  ok(await page.evaluate(() => !document.querySelector('[data-sk4]')), w + ' not on the Field tab');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ' no sideways scroll');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
