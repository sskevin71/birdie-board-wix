// B128 (Dec 6 2026, run 1636): /board Flights after Suggest flights on a phone (block bbs-fl4): in the open flight the Tie
// rule and Points places drop-downs side by side under their words; shut flights stay shut; a computer as before.
// usage: node tests/local/board-fl4.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [360, 390, 1280]) {
  const { browser, page } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.evaluate(() => go('flights').then(() => suggest())); await page.waitForTimeout(2200);
  const s = await page.evaluate(() => { const on = document.querySelector('#fl > .card.scp1-on'); if (!on) return null;
    const tr = on.querySelector('select[id^="tr"]'), pp = on.querySelector('select[id^="pp"]'), r = e => e.getBoundingClientRect();
    const shutRows = [...document.querySelectorAll('#fl > .card.scp1-pv:not(.scp1-on) > .row.muted')].filter(x => x.offsetHeight > 0).length;
    return { trTop: Math.round(r(tr).top), ppTop: Math.round(r(pp).top), trW: Math.round(r(tr).width), cardW: Math.round(r(on).width), words: /Tie rule/.test(on.textContent) && /Points places/.test(on.textContent),
      rowH: Math.round(r(tr.parentNode).height), shutRows, scr: document.documentElement.scrollHeight / innerHeight, sw: document.documentElement.scrollWidth <= innerWidth + 1,
      wordAbove: (() => { const rg = document.createRange(); const t = [...tr.parentNode.childNodes].find(n => n.nodeType === 3 && /Tie rule/.test(n.nodeValue)); rg.selectNodeContents(t); return rg.getBoundingClientRect().bottom <= r(tr).top + 2; })() }; });
  ok(!!s, w + ' an open flight after Suggest flights');
  ok(s.words && s.shutRows === 0, w + ' words kept; shut flights stay shut');
  if (w < 560) {
    ok(s.trTop === s.ppTop && s.trW < s.cardW * 0.55 && s.wordAbove, w + ' Tie rule and Points places side by side, words over them (row ' + s.rowH + ' px)');
    if (w === 390) ok(s.scr <= 1.8 /* Kevin, Dec 15 2026: Flights now opens on the sign-up count and the start line, limit raised */ /* Kevin, Dec 8 2026: no text under 16px; limit raised for the bigger words */, '390 Flights suggest ' + s.scr.toFixed(2) + ' screens (was 1.55)');
  } else ok(!s.wordAbove, w + ' computer: words beside the drop-downs as before');
  await page.selectOption('#fl > .card.scp1-on select[id^="tr"]', 'split'); await page.selectOption('#fl > .card.scp1-on select[id^="pp"]', '4');
  ok(await page.evaluate(() => { const on = document.querySelector('#fl > .card.scp1-on'); return on.querySelector('select[id^="tr"]').value === 'split' && on.querySelector('select[id^="pp"]').value === '4'; }), w + ' drop-downs still pick');
  ok(s.sw, w + ' no sideways scroll');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
