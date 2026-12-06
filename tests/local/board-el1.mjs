// B128 (Dec 6 2026, run 0236): /board Board election settings card on a phone is shorter; Save still sends every box.
// usage: node tests/local/board-el1.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.evaluate(() => go('election')); await page.waitForTimeout(2500);
  const c = await page.evaluate(() => { const c = document.querySelector('#app .card.el1'); return c && { h: c.offsetHeight, ids: ['elTitle', 'elSeats', 'elNomClose', 'elVoteOpen', 'elVoteClose', 'elNote'].every(i => document.getElementById(i)), inc: c.querySelectorAll('select.elecInc').length, tip: document.getElementById('elVoteOpen').title }; });
  ok(c && c.ids && c.inc >= 1, w + ' settings card marked, every box on the page (' + (c && c.inc) + ' incumbent boxes)');
  if (w < 560) {
    ok(c.h < 1150, w + ' settings card ' + c.h + ' px (was 1564)');
    ok(/Sunday after/.test(c.tip), w + ' the date hint is kept as the box tooltip');
    const y = await page.evaluate(() => ['elTitle', 'elSeats'].map(i => Math.round(document.getElementById(i).getBoundingClientRect().top)));
    ok(y[0] === y[1], w + ' Title and Seats on one line');
  }
  const n = await page.evaluate(() => { const p = document.querySelector('#app .card.el1 > p.el1-n'); return p && p.offsetHeight; });
  ok(n && n < 30, w + ' closing note one line');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), w + ' no sideways scroll');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  console.log('     screens ' + (await page.evaluate(() => document.documentElement.scrollHeight / innerHeight)).toFixed(2));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
