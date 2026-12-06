// B128 (Dec 6 2026, run 1636): /board Scorecards on a phone (block bbs-cd3): 'Which cards' label for screen readers only,
// the preview sheet at most half the window height (also after Show sheet 2 and after picking other cards); a computer
// keeps the sheet as before; printing is not touched.
// usage: node tests/local/board-cd3.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const look = () => { const pv = document.getElementById('c_prev'); const ws = [...pv.children].filter(w => w.firstElementChild && w.firstElementChild.querySelector(':scope > .sheet'));
  const lab = [...document.querySelectorAll('#app label')].find(l => /Which cards/.test(l.textContent)); const sel = document.getElementById('c_which');
  return { n: ws.length, hs: ws.map(w => Math.round(w.getBoundingClientRect().height)), sheetH: ws.map(w => Math.round(w.querySelector('.sheet').getBoundingClientRect().height)),
    orig: ws.map(w => +w.getAttribute('data-cd3h') || 0), labH: lab ? lab.getBoundingClientRect().height : -1, aria: sel && sel.getAttribute('aria-label'), labText: lab && lab.textContent.trim(),
    scr: document.documentElement.scrollHeight / innerHeight, sw: document.documentElement.scrollWidth <= innerWidth + 1, ih: innerHeight }; };
for (const w of [360, 390, 1280]) {
  const { browser, page } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.evaluate(() => go('cards')); await page.waitForTimeout(2200);
  let s = await page.evaluate(look);
  ok(s.n >= 1, w + ' a preview sheet shows');
  if (w < 560) {
    ok(s.labH <= 1 && s.labText === 'Which cards' && s.aria === 'Which cards', w + ' Which cards label for screen readers only, drop-down named');
    ok(s.sheetH.every(h => h <= s.ih * 0.5 + 1) && s.hs.every(h => h <= s.ih * 0.5 + 14), w + ' preview sheet at most half the screen (' + s.sheetH.join(',') + ' px)');
    if (w === 390) ok(s.scr <= 1.5, '390 Scorecards ' + s.scr.toFixed(2) + ' screens (was 1.61)');
    await page.click('#c_prev2'); await page.waitForTimeout(900);
    s = await page.evaluate(look); ok(s.n === 2 && s.sheetH.every(h => h <= s.ih * 0.5 + 1), w + ' Show sheet 2: both sheets small (' + s.sheetH.join(',') + ')');
    await page.click('#c_prev2'); await page.waitForTimeout(900);
    const v = await page.evaluate(() => { const o = [...document.querySelectorAll('#c_which option')]; return o.length > 1 ? o[1].value : null; });
    if (v !== null) { await page.selectOption('#c_which', v); await page.waitForTimeout(900); s = await page.evaluate(look); ok(s.n >= 1 && s.sheetH.every(h => h <= s.ih * 0.5 + 1), w + ' after picking other cards the sheet is still small'); }
    await page.setViewportSize({ width: 1280, height: 800 }); await page.waitForTimeout(1000);
    s = await page.evaluate(look); ok(s.hs.every((h, i) => !s.orig[i] || Math.abs(h - s.orig[i]) <= 1), w + ' -> 1280 the sheet is back to its own size');
  } else {
    ok(s.labH > 5, w + ' Which cards label shows');
    ok(s.orig.every(x => !x) || s.hs.every((h, i) => Math.abs(h - s.orig[i]) <= 1), w + ' sheet size unchanged on a computer');
  }
  await page.evaluate(() => { window.print = () => { window.__printed = 1; }; printCards(); }); await page.waitForTimeout(500);
  ok(await page.evaluate(() => { const a = document.getElementById('printArea'); return !!(a && a.querySelector('.sheet') && !/scale\(/.test(a.innerHTML.slice(0, 4000))); }), w + ' print area has full-size sheets');
  ok(s.sw, w + ' no sideways scroll');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
