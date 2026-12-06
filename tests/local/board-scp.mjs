// B128 (Dec 6 2026, run 0236): /board Scores & results "Results by flight": flight buttons on one row, print buttons behind one bar.
// usage: node tests/local/board-scp.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.evaluate(() => go('scores')); await page.waitForTimeout(2500);
  const fb = await page.evaluate(() => { const b = document.querySelector('#scFlBtns'); return { h: b.offsetHeight, n: b.querySelectorAll('button').length, all: !!b.querySelector('button[aria-label="All flights"]') }; });
  ok(fb.n >= 3 && fb.h < 60 && fb.all, w + ' flight buttons on one row (' + fb.n + ' buttons, ' + fb.h + ' px)');
  const bar = await page.evaluate(() => { const d = document.querySelector('#scPrintBtnsBar'); return d && { open: d.open, inside: !!d.querySelector('#scPrintBtns'), t: d.querySelector('#scPrintBtns').textContent }; });
  ok(bar && !bar.open && bar.inside && /Print flight 1/.test(bar.t) && /Winnings sign-out sheet/.test(bar.t) && /Include scorecards/.test(bar.t), w + ' print buttons are inside one shut bar');
  ok(await page.evaluate(() => document.querySelector('#scFlights .card').offsetHeight) < 300, w + ' Results by flight card ' + await page.evaluate(() => document.querySelector('#scFlights .card').offsetHeight) + ' px (was 487 at 390)');
  await page.click('#scFlBtns button[data-f="2"]'); await page.waitForTimeout(400);
  ok(/Flight 2/.test(await page.textContent('#scFlOut')) && /Print flight 2/.test(await page.textContent('#scPrintBtns')), w + ' Flight 2 shows flight 2, print button follows');
  await page.click('#scPrintBtnsBar summary'); await page.waitForTimeout(200);
  ok(await page.evaluate(() => document.querySelector('#scPrintBtns button').offsetParent !== null), w + ' bar opens to the print buttons');
  await page.click('#scFlBtns button[data-f="all"]'); await page.waitForTimeout(400);
  ok(/Print shown flights/.test(await page.textContent('#scPrintBtns')), w + ' All shows every flight');
  ok(await page.evaluate(() => document.querySelectorAll('#scPrintBtnsBar').length === 1 && document.querySelectorAll('#scPrintBtns').length === 1), w + ' one bar, not wrapped twice');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), w + ' no sideways scroll');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  console.log('     screens ' + (await page.evaluate(() => document.documentElement.scrollHeight / innerHeight)).toFixed(2));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
