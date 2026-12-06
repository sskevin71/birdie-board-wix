// B128 (Dec 6 2026, run 0236): /board Field "N entered" card: Add guest | Download CSV under the name box, Tees row a shut bar.
// usage: node tests/local/board-fd.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.evaluate(() => go('field')); await page.waitForTimeout(2500);
  const r = await page.evaluate(() => { const row = document.querySelector('#ms').parentNode, b = [...row.querySelectorAll('button')]; return { cls: row.classList.contains('fd1-add'), h: row.offsetHeight, n: b.length, y: b.map(x => Math.round(x.getBoundingClientRect().top)) }; });
  // since bbs-fd4 (run 1636 Dec 6): on a phone Download CSV sits beside Show all under the list and the name box shares Add guest's line
  if (w < 560) ok(r.cls && r.n === 1 && r.h <= 52 && await page.evaluate(() => !!document.querySelector('.bd1-tw > button[onclick="csv()"]')), w + ' name box and Add guest one line, Download CSV under the list (row ' + r.h + ' px)');
  else ok(r.cls && r.n === 2 && r.y[0] === r.y[1] && r.h < 70, w + ' Add guest and Download CSV side by side (row ' + r.h + ' px)');
  const t = await page.evaluate(() => { const d = document.querySelector('details.fd1-tees'); return d && { open: d.open, n: d.querySelectorAll('button[onclick^="lockAll"]').length, note: /pick their tee/.test(d.textContent) }; });
  ok(t && !t.open && t.n === 2 && t.note, w + ' Tees row is one shut bar with both buttons and the note');
  const card = await page.evaluate(() => document.querySelector('#app .card.bbs-evinfo').offsetHeight);
  ok(card < (w < 700 ? 430 : 300), w + ' entered card ' + card + ' px (was 526 at 390)');
  await page.click('details.fd1-tees summary'); await page.waitForTimeout(200);
  ok(await page.evaluate(() => document.querySelector('button[onclick^="lockAll(true)"]').offsetParent !== null), w + ' bar opens to Lock all tees');
  await page.fill('#ms', 'Ad'); await page.waitForTimeout(600);
  ok(await page.evaluate(() => document.querySelectorAll('details.fd1-tees').length === 1), w + ' one Tees bar after typing');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), w + ' no sideways scroll');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  console.log('     screens ' + (await page.evaluate(() => document.documentElement.scrollHeight / innerHeight)).toFixed(2));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
