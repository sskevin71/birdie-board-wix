// B128 (Dec 6 2026, run 1836): /board minutes form (block bbs-mn3). '+ Add action item' on the 'Action items' line and it
// still adds a row; on a phone the notes box is 112 px until it has the cursor and the Save buttons are 52 / 56 px.
// usage: node tests/local/board-mn3.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const look = () => { const h = document.querySelector('#app .mn3-h'), b = h && h.querySelector(':scope > b'), btn = h && h.querySelector(':scope > button');
  const R = e => e && e.getBoundingClientRect(); const n = document.getElementById('mn_notes'); const sv = [...document.querySelectorAll('#app .card.mn1 .row.mn1-b > button')];
  return { h: !!h, same: !!(b && btn && Math.abs((R(b).top + R(b).bottom) / 2 - (R(btn).top + R(btn).bottom) / 2) < 8 && R(btn).left > R(b).left),
    before: !!(h && document.getElementById('mn_actions') && h.compareDocumentPosition(document.getElementById('mn_actions')) & 4), btnT: btn ? btn.textContent.trim() : '',
    rows: document.querySelectorAll('#mn_actions input').length, notesH: n ? Math.round(R(n).height) : 0, sv: sv.map(x => Math.round(R(x).height)), fs: sv.map(x => getComputedStyle(x).fontSize),
    scr: document.documentElement.scrollHeight / innerHeight, sw: document.documentElement.scrollWidth <= innerWidth + 1 }; };
for (const w of [390, 1280]) {
  const { browser, page } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.evaluate(() => go('minutes', 'min0')); await page.waitForTimeout(1800);
  let s = await page.evaluate(look);
  ok(s.h && s.same && s.before && /Add action item/.test(s.btnT), w + ' Add action item beside the Action items title, above the list');
  const n0 = s.rows; await page.evaluate(() => document.querySelector('#app .mn3-h > button').click()); await page.waitForTimeout(500);
  s = await page.evaluate(look); ok(s.rows > n0 && s.h, w + ' Add action item still adds a row (' + n0 + ' -> ' + s.rows + ' boxes)');
  if (w < 560) {
    ok(s.notesH === 112, w + ' notes box 112 px without the cursor');
    await page.focus('#mn_notes'); await page.waitForTimeout(400); const f = await page.evaluate(look); ok(f.notesH >= 300, w + ' notes box ' + f.notesH + ' px with the cursor');
    await page.evaluate(() => document.activeElement.blur()); await page.waitForTimeout(300);
    ok(s.sv.length >= 3 && s.sv.every(x => x <= 58) && s.fs.every(x => x === '16px'), w + ' Save buttons ' + s.sv.join('/') + ' px, 16 px words');
    await page.evaluate(() => go('minutes', 'min0')); await page.waitForTimeout(1800);
    s = await page.evaluate(look); ok(s.scr <= 1.5, w + ' a minutes page ' + s.scr.toFixed(2) + ' screens (was 1.59)');
  }
  await page.evaluate(() => go('minutes', '')); await page.waitForTimeout(1800);
  s = await page.evaluate(look); ok(s.h && s.same, w + ' new minutes: Add action item beside the title too');
  ok(s.sw, w + ' no sideways scroll');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
