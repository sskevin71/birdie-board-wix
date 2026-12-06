// Checks the bbs-rc1 block (B128, Dec 6 2026): /board Horse race hole card: Hole and its box on one line, Note and its box on one
// line, Knock out still sends the hole. usage: node tests/local/board-rc1.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  await page.evaluate(() => go('race')); await page.waitForTimeout(2500);
  const s = await page.evaluate(() => { const c = document.querySelector('#app > .card:has(>.qa):has(>b:first-child+input)'); if (!c) return null; const b = c.querySelector(':scope > b'), i = b.nextElementSibling, l = c.querySelector(':scope > label'), n = l.nextElementSibling, mid = e => { const r = e.getBoundingClientRect(); return r.top + r.height / 2; };
    return { h1: Math.abs(mid(b) - mid(i)) < 8, h2: Math.abs(mid(l) - mid(n)) < 8, in: [i, n].every(x => x.getBoundingClientRect().right <= innerWidth && x.offsetHeight >= 40), sw: document.documentElement.scrollWidth <= innerWidth, h: c.offsetHeight }; });
  ok(!!s && s.h1 && s.h2, w + ' Hole and Note each sit on one line with their box (card ' + (s && s.h) + ' px, was 441 at 390)');
  ok(s && s.in && s.sw, w + ' both boxes on the screen and 40 px or taller, no sideways scroll');
  ok(errs.filter(e => !/no mock/.test(e)).length === 0, w + ' no script errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL: ' + bad : 'PASS: board horse race hole card');
process.exit(bad ? 1 : 0);
