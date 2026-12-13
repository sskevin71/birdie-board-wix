// B128 (Dec 6 2026, run 1636): /board Today forms (#qa) on a phone (block bbs-qa3): buttons under a form 52 px with 16 px
// words (Copy message one line), message box 112 px until it has the cursor; a computer as before.
// Run 1235 Dec 13: bbs-qa4 puts the charge list's three buttons on one row (up to 66 px at 360 when words wrap) and the
// message box 88 px until tapped; limits here follow it.
// usage: node tests/local/board-qa3.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const look = () => { const b = [...document.querySelectorAll('#qa .card > .row > .btn')].filter(x => x.offsetHeight); const ta = document.querySelector('#qa textarea.qa1');
  return { hs: b.map(x => x.offsetHeight), fits: b.every(x => x.scrollWidth <= x.clientWidth + 1), fs: b.map(x => parseFloat(getComputedStyle(x).fontSize)), ta: ta ? ta.offsetHeight : 0,
    scr: document.documentElement.scrollHeight / innerHeight, sw: document.documentElement.scrollWidth <= innerWidth + 1 }; };
for (const w of [360, 390, 1280]) {
  const { browser, page } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  for (const [name, x, was] of [['reminder draft', "go('home').then(()=>qDraft('reminder'))", 1.56], ['charge form', "go('home').then(()=>chargeForm())", 1.55]]) {
    await page.evaluate(x => eval(x), x); await page.waitForTimeout(1800);
    let s = await page.evaluate(look);
    if (w < 560) {
      ok(s.hs.length >= 2 && s.hs.every(h => h <= (name === 'charge form' ? 66 : 54)) && s.fs.every(f => f >= 16), w + ' ' + name + ': buttons ' + s.hs.join(',') + ' px, words 16 px or more');
      ok(s.fits, w + ' ' + name + ': button words not cut');
      ok(s.ta >= 86 && s.ta <= 114, w + ' ' + name + ': message box ' + s.ta + ' px');
      if (w === 390) ok(s.scr <= 1.5, '390 ' + name + ' ' + s.scr.toFixed(2) + ' screens (was ' + was + ')');
      await page.focus('#qa textarea.qa1'); await page.waitForTimeout(400);
      ok(await page.evaluate(() => document.querySelector('#qa textarea.qa1').offsetHeight >= 300), w + ' ' + name + ': message box grows while typing');
      await page.evaluate(() => document.activeElement.blur());
    } else ok(s.ta >= 148, w + ' ' + name + ': message box as before (' + s.ta + ' px)');
    ok(s.sw, w + ' ' + name + ': no sideways scroll');
  }
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
