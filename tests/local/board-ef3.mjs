// B128 (Dec 6 2026, run 1436): /board event form, open Basics on a phone: the six boxes of its two groups are three rows
// (two across) instead of four (bbs-ef3-css). Shut, nothing shows; from 561 px nothing changes. The pinned top bar's words are 16 px.
// usage: node tests/local/board-ef3.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.evaluate(() => go('events', 'ev0')); await page.waitForTimeout(2500);
  const s = await page.evaluate(() => { const c = document.getElementById('f_title').closest('.ef1-c');
    const f = [...c.querySelectorAll('.g3 input, .g3 select')].filter(x => x.offsetHeight);
    const rows = [...new Set(f.map(x => Math.round(x.getBoundingClientRect().top / 8)))];
    return { open: c.classList.contains('ef1-open'), n: f.length, rows: rows.length, ids: f.map(x => x.id).join(','), fit: f.every(x => x.getBoundingClientRect().right <= c.getBoundingClientRect().right + 1),
      title: c.querySelector('#f_title').offsetWidth > c.clientWidth * (innerWidth < 560 ? 0.6 : 0.8), /* phone: bbs-ef6 (Dec 13) puts the Name label beside its box */ scr: document.documentElement.scrollHeight / innerHeight }; });
  ok(s.open && s.n === 6, w + ' Basics open with its six boxes (' + s.ids + ')');
  if (w < 560) { ok(s.rows === 3, '390 six boxes in three rows (' + s.rows + ')'); ok(s.scr <= 2.21, '390 event form ' + s.scr.toFixed(2) + ' screens (was 2.27)'); }
  else ok(s.rows === 2, '1280 three across as before (' + s.rows + ' rows)');
  ok(s.fit && s.title, w + ' boxes fit the card, Name full width');
  // bbs-ef5 (Dec 9): on a phone Preview shows its word in ::after (16 px) with the button's own text at 0
  ok(await page.evaluate(() => [...document.querySelector('#app > .row.ef1-act').querySelectorAll('.btn')].filter(b => b.offsetHeight).every(b => (parseFloat(getComputedStyle(b).fontSize) >= 16 || (parseFloat(getComputedStyle(b).fontSize) === 0 && parseFloat(getComputedStyle(b, '::after').fontSize) >= 16)) && b.scrollWidth <= b.clientWidth + 2)), w + ' top Save / Cancel / Preview tournament sheet words 16 px or more, not cut');
  await page.evaluate(() => document.getElementById('f_title').closest('.ef1-c').querySelector('.ef1-h').click()); await page.waitForTimeout(400);
  ok(await page.evaluate(() => { const c = document.getElementById('f_title').closest('.ef1-c'); return !c.classList.contains('ef1-open') && c.offsetHeight < 70 && ![...c.querySelectorAll('input,select')].some(x => x.offsetHeight); }), w + ' tap Basics: it shuts, no box shows');
  await page.evaluate(() => document.getElementById('f_title').closest('.ef1-c').querySelector('.ef1-h').click()); await page.waitForTimeout(400);
  ok(await page.evaluate(() => document.getElementById('f_title').offsetHeight > 0), w + ' tap again: it opens');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ' no sideways scroll');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
