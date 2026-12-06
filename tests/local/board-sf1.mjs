// Checks the bbs-sf1 block (B128, Dec 6 2026): /board Scores & results, each flight's balance box is one line on a phone,
// tap to read all; a flight that does not balance starts open; wide screens unchanged. usage: node tests/local/board-sf1.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  await page.evaluate(() => go('scores')); await page.waitForTimeout(2500);
  // since bbs-sr1 (Dec 6 2026, run 0836) Results by flight starts as a shut bar: open it
  await page.evaluate(() => { const b = document.getElementById('sr1-flights'); if (b && b.getAttribute('aria-expanded') !== 'true') b.click(); }); await page.waitForTimeout(400);
  const bx = () => page.evaluate(() => [...document.querySelectorAll('#scFlOut > .card > div:nth-child(2)')].map(b => ({ h: b.offsetHeight, ok: /^\s*✓/.test(b.firstElementChild.textContent), open: b.classList.contains('sf1-open'), role: b.getAttribute('role'), t: b.textContent })));
  let s = await bx();
  ok(s.length >= 1 && s.every(b => /Money/.test(b.t) && /Points/.test(b.t)), w + ' every flight has its balance box with money and points (' + s.length + ')');
  if (w === 390) {
    ok(s.filter(b => b.ok).every(b => b.h <= 40 && b.role === 'button' && !b.open), '390 a balanced flight box is one line (' + s.map(b => b.h).join(',') + ' px, was 115)');
    ok(s.filter(b => !b.ok).every(b => b.open), '390 a flight that does not balance starts open');
    await page.evaluate(() => [...document.querySelectorAll('#scFlOut > .card > div:nth-child(2)')].find(b => !b.classList.contains('sf1-open')).click()); await page.waitForTimeout(200);
    s = await bx(); ok(s.some(b => b.ok && b.open && b.h > 50), '390 tapping it shows all of it');
  } else ok(s.every(b => b.h > 50), '1280 the box is as before (' + s.map(b => b.h).join(',') + ' px)');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), w + ' no sideways scroll');
  ok(errs.filter(e => !/no mock/.test(e)).length === 0, w + ' no script errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL: ' + bad : 'PASS: board flight balance line');
process.exit(bad ? 1 : 0);
