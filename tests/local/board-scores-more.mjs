// Site test, Dec 13 2026: on /board Scores & results, "Show all N" under the scores table must show every row, also after the
// "Results by flight" panel has loaded (it did nothing on the live site). usage: node tests/local/board-scores-more.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w); page.setDefaultTimeout(8000);
  await page.evaluate(() => go('scores')); await page.waitForTimeout(2500);
  const st = () => page.evaluate(() => { const t = [...document.querySelectorAll('#app table')].find(x => x.querySelector('input[type=number],input[inputmode]')) || [...document.querySelectorAll('#app table')].find(x => x.querySelector('input'));
    if (!t) return null; const rows = [...t.rows].filter(r => !r.querySelector('th')); const b = t.parentNode.querySelector(':scope > .bd1-more');
    return { rows: rows.length, shown: rows.filter(r => r.offsetParent !== null).length, btn: b ? b.textContent : null }; });
  // live: the "Results by flight" panel loads after the scores table and puts its flight tables above it
  await page.evaluate(() => { const t = [...document.querySelectorAll('#app table')].find(x => x.querySelector('input')); const d = document.createElement('div'); d.className = 'flight'; d.innerHTML = '<table><tr><th>Name</th></tr><tr><td>Sample</td></tr></table><table><tr><th>Name</th></tr><tr><td>Sample</td></tr></table>'; t.parentNode.parentNode.insertBefore(d, t.parentNode); });
  await page.waitForTimeout(800);
  const s0 = await st();
  ok(s0 && s0.rows > 6 && s0.shown === 6 && /Show all/.test(s0.btn || ''), w + ': scores table starts with 6 rows and Show all ' + JSON.stringify(s0));
  await page.evaluate(() => { const t = [...document.querySelectorAll('#app table')].find(x => x.querySelector('input')); t.parentNode.querySelector(':scope > .bd1-more').click(); });
  await page.waitForTimeout(800);
  const s1 = await st();
  ok(s1 && s1.shown === s1.rows && /Show first/.test(s1.btn || ''), w + ': Show all shows every row ' + JSON.stringify(s1));
  ok(!errs.length, w + ': no page errors ' + JSON.stringify(errs).slice(0, 200));
  await browser.close();
}
console.log(bad ? bad + ' FAILED' : 'PASS'); process.exit(bad ? 1 : 0);
