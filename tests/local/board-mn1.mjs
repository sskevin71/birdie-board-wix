// B128 (Dec 6 2026, run 0236): /board Record / Edit minutes form shorter; Save sends what it did.
// usage: node tests/local/board-mn1.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  for (const [ex, k] of [["go('minutes','min0')", 4], ["go('minutes','')", 3]]) {
    const { browser, page } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
    const errs = []; page.on('pageerror', e => errs.push(e.message));
    await page.evaluate(e => eval(e), ex); await page.waitForTimeout(2500);
    const r = await page.evaluate(() => { const c = document.querySelector('#app .card.mn1'), b = [...c.querySelectorAll('.row.mn1-b > .btn')]; return { h: c.offsetHeight, b: b.length, rowH: b.length ? b[0].parentNode.offsetHeight : 0, y: ['mn_date', 'mn_who'].map(i => Math.round(document.getElementById(i).getBoundingClientRect().top)), n: [...document.querySelectorAll('#bbsRec .mn1-n')].map(x => x.offsetHeight) }; });
    ok(r.b === k && r.rowH < (w < 700 ? 135 : 70), w + ' ' + ex + ': ' + k + ' buttons in ' + r.rowH + ' px');
    if (w < 560) ok(r.y[0] === r.y[1], w + ' ' + ex + ': Meeting date | Present on one line');
    ok(r.n.length === 2 && r.n.every(h => h < 30), w + ' ' + ex + ': recorder notes one line each');
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), w + ' ' + ex + ': no sideways scroll');
    ok(!errs.length, w + ' ' + ex + ': no script errors ' + errs.join(' | '));
    console.log('     card ' + r.h + ' px, screens ' + (await page.evaluate(() => document.documentElement.scrollHeight / innerHeight)).toFixed(2));
    await browser.close();
  }
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
