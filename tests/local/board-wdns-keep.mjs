// Site test, Dec 13 2026: on /board Scores & results, pressing WD or No Show reloads the screen; gross scores typed but not
// yet saved must still be there afterwards. usage: node tests/local/board-wdns-keep.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w); page.setDefaultTimeout(8000);
  await page.evaluate(() => go('scores')); await page.waitForTimeout(2500);
  const ids = await page.evaluate(() => [...document.querySelectorAll('#app [data-g]')].filter(i => !i.disabled && i.offsetParent).slice(0, 2).map(i => i.getAttribute('data-g')));
  ok(ids.length === 2, w + ': two open gross boxes to type in ' + JSON.stringify(ids));
  await page.evaluate((ids) => ids.forEach((id, k) => { const i = document.querySelector('#app [data-g="' + id + '"]'); i.value = String(61 + k); i.dispatchEvent(new Event('input', { bubbles: true })); }), ids);
  const wd = await page.evaluate(() => { const b = [...document.querySelectorAll('#app [data-wn]')].find(x => x.offsetParent && x.getAttribute('aria-pressed') !== 'true'); if (!b) return null; b.click(); return b.getAttribute('data-wid'); });
  ok(!!wd, w + ': a WD / No Show button to press');
  await page.waitForTimeout(500);
  await page.evaluate(() => { const b = [...document.querySelectorAll('.bb-dlg-box button')].find(x => /yes|ok/i.test(x.textContent)); if (b) b.click(); });
  await page.waitForTimeout(2500);
  const v = await page.evaluate((ids) => ids.map(id => { const i = document.querySelector('#app [data-g="' + id + '"]'); return i ? i.value : null; }), ids);
  const said = await page.evaluate(() => document.getElementById('app').innerText.includes('typed scores are still here'));
  ok(v[0] === '61' && v[1] === '62' && said, w + ': typed scores are back after the reload, with a line saying so ' + JSON.stringify({ v, said }));
  ok(!errs.length, w + ': no page errors ' + JSON.stringify(errs).slice(0, 200));
  await browser.close();
}
console.log(bad ? bad + ' FAILED' : 'PASS'); process.exit(bad ? 1 : 0);
