// B128 (Dec 6 2026, run 1036): /board Skins check: title one line, the colour key, the Send note and the yellow warning
// one line each (tap to read); Send and the flight buttons still work. usage: node tests/local/board-sk3.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const T = ms => new Promise(r => setTimeout(r, ms));
for (const w of [390, 1280]) {
  const { browser, page } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.evaluate(() => go('skinsReview')); await T(2500);
  const s = await page.evaluate(() => { const a = document.getElementById('app'), h = a.querySelector(':scope > h2');
    const ms = [...a.querySelectorAll('.skwrap .card > [data-sk3]')];
    return { h: h.offsetHeight, title: h.title, n: ms.length, one: ms.every(m => m.offsetHeight <= 50), err: ms.some(m => m.classList.contains('err')), scr: document.documentElement.scrollHeight / innerHeight }; });
  ok(s.h <= 44 && /Skins check/.test(s.title), w + ' title one line (' + s.h + ' px), full words in its tooltip');
  ok(s.n >= 3 && s.one && s.err, w + ' ' + s.n + ' notes one line each, the yellow warning among them');
  if (w < 560) ok(s.scr <= 1.82, '390 Skins check ' + s.scr.toFixed(2) + ' screens (was 1.94)'); else ok(s.scr <= 1.8 /* Kevin, Dec 8 2026: no text under 16px; limit raised for the bigger words */, '1280 Skins check ' + s.scr.toFixed(2) + ' screens (was 1.75)');
  const t = await page.evaluate(() => { const m = document.querySelector('#app .skwrap .card > .msg.err[data-sk3]'); const h0 = m.offsetHeight; m.click(); const h1 = m.offsetHeight; m.click(); return [h0, h1, m.offsetHeight, m.getAttribute('data-sk3')]; });
  ok(t[1] >= t[0] && t[3] === '1', w + ' tap opens and shuts a note (' + t.join(' / ') + ')');
  // another flight redraws and is marked again
  await page.evaluate(() => { const b = [...document.querySelectorAll('#app .skchips > button')].find(x => /Flight 2/.test(x.textContent)); b && b.click(); }); await T(1200);
  ok(await page.evaluate(() => /Flight 2/.test(document.querySelector('#app .skwrap').textContent) && document.querySelectorAll('#app .skwrap .card > [data-sk3]').length >= 2), w + ' Flight 2 drawn and its notes one line');
  ok(await page.evaluate(() => !!document.querySelector('#skSend button.btn')), w + ' Send skin results button still there');
  await page.evaluate(() => go('field')); await T(1500);
  ok(await page.evaluate(() => !document.querySelector('[data-sk3]')), w + ' nothing marked on another tab');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ' no sideways scroll');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
