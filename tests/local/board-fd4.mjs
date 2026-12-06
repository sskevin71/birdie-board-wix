// B128 (Dec 6 2026, run 1636): /board Field on a phone (block bbs-fd4). Download CSV sits beside 'Show all N' under the
// player list (its link under it), the name box and Add guest share a line, 'Add players from a list' has no extra
// padding, the list's head row is for screen readers only. On a computer the Field card is as before.
// usage: node tests/local/board-fd4.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const look = () => { const a = document.getElementById('app'), b = document.querySelector('button[onclick="csv()"]'), row = a.querySelector('.fd1-add'),
  more = a.querySelector('.bd1-tw > .bd1-more'), inp = document.getElementById('ms'), ag = row && row.querySelector('button[onclick="addGuest()"]'), hd = a.querySelector('.bd1-tw tr.bd1-hd') || a.querySelector('.card.bbs-evinfo ~ * table tr, .bd1-tw table tr');
  const r = e => e ? e.getBoundingClientRect() : null;
  return { inRow: !!(b && row && b.parentNode === row), inList: !!(b && b.parentNode && b.parentNode.classList.contains('bd1-tw')),
    csvTop: b && Math.round(r(b).top), moreTop: more && more.offsetParent ? Math.round(r(more).top) : null, csvH: b && b.offsetHeight, fits: b && b.scrollWidth <= b.clientWidth + 1,
    csvW: b && Math.round(r(b).width), appW: Math.round(r(a).width), inpTop: inp && Math.round(r(inp).top), agTop: ag && Math.round(r(ag).top), inpW: inp && Math.round(r(inp).width),
    hdH: hd ? hd.getBoundingClientRect().height : -1, hdText: hd ? hd.textContent.trim() : '', rows: a.querySelectorAll('.bd1-tw tr.bd1-r').length,
    linkAfter: (() => { const l = document.getElementById('csvlink'); return !!(l && b && (b.compareDocumentPosition(l) & 4)); })(),
    scr: document.documentElement.scrollHeight / innerHeight, sw: document.documentElement.scrollWidth <= innerWidth + 1 }; };
for (const w of [360, 390, 1280]) {
  const { browser, page } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.evaluate(() => go('field')); await page.waitForTimeout(2200);
  let s = await page.evaluate(look);
  if (w < 560) {
    ok(s.inList && !s.inRow, w + ' Download CSV is under the player list');
    ok(s.moreTop !== null && Math.abs(s.csvTop - s.moreTop) < 3, w + ' Download CSV beside Show all (' + s.csvTop + ' / ' + s.moreTop + ')');
    ok(s.fits && s.csvH <= 52 && s.csvW < s.appW * 0.6, w + ' Download CSV one line, ' + s.csvH + ' px, ' + s.csvW + ' px wide');
    ok(s.inpTop === s.agTop && s.inpW >= 140, w + ' name box (' + s.inpW + ' px) and Add guest on one line');
    ok(s.hdH <= 1 && /PLAYER/i.test(s.hdText), w + ' list head row kept for screen readers only (' + s.hdH + ' ' + s.hdText + ')');
    ok(s.linkAfter, w + ' the download link box is under the button');
    if (w === 390) ok(s.scr <= 1.5, '390 Field ' + s.scr.toFixed(2) + ' screens (was 1.64)');
    await page.click('button[onclick="csv()"]'); await page.waitForTimeout(800);
    ok(await page.evaluate(() => /sample-field\.csv/.test(document.getElementById('csvlink').innerHTML)), w + ' Download CSV still builds the file link');
    await page.click('.bd1-tw > .bd1-more'); await page.waitForTimeout(800);
    s = await page.evaluate(look);
    ok(s.rows >= 12 && s.inList, w + ' Show all opens every row, Download CSV still there');
    await page.evaluate(() => go('scores')); await page.waitForTimeout(1200); await page.evaluate(() => go('field')); await page.waitForTimeout(2200);
    s = await page.evaluate(look); ok(s.inList, w + ' after leaving and coming back the button is under the list again');
    await page.setViewportSize({ width: 1280, height: 800 }); await page.waitForTimeout(1200);
    s = await page.evaluate(look); ok(s.inRow, w + ' -> 1280 the button goes back beside Add guest');
  } else {
    ok(s.inRow && !s.inList, w + ' Download CSV stays beside Add guest');
    ok(s.hdH > 10, w + ' list head row shows');
  }
  ok(s.sw, w + ' no sideways scroll');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
