// Checks the bbs-bres1 block (B128, Dec 9 2026): /board Current results and Posted results on a phone. Sample data only.
// usage: node tests/local/codec.mjs dec src/public/mgaBoardApp.js /tmp/board.html && node tests/local/board-bres1.mjs /tmp/board.html
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const side = p => p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const phone = w < 560;
  // Current results
  await page.evaluate(() => go('curres', 'ev0')); await page.waitForTimeout(2500);
  const box = () => page.evaluate(() => { const b = document.querySelector('#crOut > .card > div:nth-child(2)'); return b ? { h: b.offsetHeight, role: b.getAttribute('role'), exp: b.getAttribute('aria-expanded'), txt: b.textContent } : null; });
  let b = await box();
  const sc1 = await page.evaluate(() => document.documentElement.scrollHeight / innerHeight);
  ok(b && /Balanced/.test(b.txt) && /Money/.test(b.txt) && /Points/.test(b.txt), w + ' balance box keeps its words');
  if (phone) {
    ok(b.h <= 44 && b.role === 'button' && b.exp === 'false', w + ' balance box is one line (' + b.h + ' px), a button, shut');
    ok(sc1 <= 1.5, w + ' Current results ' + sc1.toFixed(2) + ' screens (was 1.59)');
    await page.click('#crOut > .card > div:nth-child(2)'); await page.waitForTimeout(200);
    b = await box(); ok(b.h > 60 && b.exp === 'true', w + ' a tap opens it (' + b.h + ' px)');
    await page.click('#crOut > .card > div:nth-child(2)'); await page.waitForTimeout(200);
    b = await box(); ok(b.h <= 44, w + ' a second tap shuts it');
  } else ok(b.h > 60, w + ' balance box shows in full on a computer (' + b.h + ' px)');
  // Posted results
  await page.evaluate(() => go('postedEvent', 'past0')); await page.waitForTimeout(2500);
  const p = await page.evaluate(() => { const mb = document.querySelector('#emBar [data-em-ev]'), ev = document.querySelector('#emBar + button.btn');
    return { lab: mb && mb.textContent, aria: mb && mb.getAttribute('aria-label'), row: mb && ev ? Math.abs(mb.getBoundingClientRect().top - ev.getBoundingClientRect().top) < 12 : false,
      th: [...document.querySelectorAll('#app > div > table thead th')].map(t => [t.textContent, t.title || '']), rh: [...document.querySelectorAll('#app > div > table tbody tr')].map(r => r.offsetHeight),
      sc: document.documentElement.scrollHeight / innerHeight, cells: [...document.querySelectorAll('#app > div > table tbody tr:first-child td')].map(t => t.textContent) }; });
  if (phone) {
    ok(p.lab === '📝 Minutes' && /Meeting minutes for this event/.test(p.aria) && p.row, w + ' Minutes and Events on one row, full name for screen readers');
    ok(p.th.map(t => t[0]).join('|') === 'Player|Fl|Place|Gross|Net|Pts|$' && p.th[0][1] === 'Player / team' && p.th[6][1] === 'Prize ($)', w + ' short headings, full words as titles');
    ok(Math.max(...p.rh) <= 48, w + ' each row one line (tallest ' + Math.max(...p.rh) + ' px)');
    ok(p.sc <= 1.5, w + ' Posted results ' + p.sc.toFixed(2) + ' screens (was 1.64)');
  } else {
    ok(p.lab === '📝 Meeting minutes for this event' && p.th[0][0] === 'Player / team' && p.th[6][0] === 'Prize ($)', w + ' words unchanged on a computer');
  }
  ok(p.cells.length === 7 && p.cells[0] === 'Adams, A.', w + ' every column and value still there');
  ok(!(await side(page)), w + ' no sideways scroll');
  ok(errs.filter(e => !/no mock/.test(e)).length === 0, w + ' no script errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL: ' + bad : 'PASS: board results screens on a phone');
process.exit(bad ? 1 : 0);
