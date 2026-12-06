// Checks the bbs-rl1 block (B128, Dec 6 2026): /board Board & roles, first card: its note one line (tap to read)
// usage: node tests/local/board-rl1.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  await page.evaluate(() => { go('roles'); }); await page.waitForTimeout(2500);
  let s = await page.evaluate(() => { const c = document.querySelector('#app > .card.rl1'); return c && { ps: [...c.querySelectorAll(':scope > p:not(.bd1-n)')].map(p => p.offsetHeight), t: c.textContent, sc: document.documentElement.scrollHeight / innerHeight, sw: document.documentElement.scrollWidth <= innerWidth }; });
  ok(!!s && /Who's on the board/.test(s.t), w + ' first card keeps its words');
  ok(s && s.ps.every(h => h <= 30), w + ' each note is one line (' + (s && s.ps.join(',')) + ' px; was 130 at 390)');
  ok(s && s.sw && s.sc <= (w === 390 ? 1.75 : 2.1), w + ' ' + (s && s.sc.toFixed(2)) + ' screens (was 1.83 at 390, 2.08 at 1280), no sideways scroll');
  await page.evaluate(() => document.querySelector('#app > .card.rl1 > p:not(.bd1-n)').click()); await page.waitForTimeout(150);
  ok(await page.evaluate(() => { const p = document.querySelector('#app > .card.rl1 > p:not(.bd1-n)'); return p.offsetHeight > 30 && p.getAttribute('aria-expanded') === 'true'; }), w + ' tapping a note shows it all');
  ok(errs.filter(e => !/no mock/.test(e)).length === 0, w + ' no script errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL: ' + bad : 'PASS: board roles intro');
process.exit(bad ? 1 : 0);
