// Checks the bbs-sk2 block (B128, Dec 6 2026): /board Skins check: flight buttons and a 🖨️ Print square on one row on a
// phone, the Event label for screen readers only, flight buttons and Print still work. usage: node tests/local/board-sk2.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  await page.evaluate(() => { window.__pr = 0; go('skinsReview'); }); await page.waitForTimeout(2500);
  await page.evaluate(() => { window.skPrint = function () { window.__pr++; }; });
  const s = await page.evaluate(() => { const c = document.querySelector('#app .skchips'), bs = [...c.children], p = bs.find(b => /skPrint/.test(b.getAttribute('onclick') || '')), tops = new Set(bs.map(b => Math.round(b.getBoundingClientRect().top)));
    return { n: bs.length, rows: tops.size, h: c.offsetHeight, pw: Math.round(p.getBoundingClientRect().width), name: p.textContent.trim(), lab: document.querySelector('#app > .bbs-evlabel').offsetHeight, side: document.documentElement.scrollWidth <= innerWidth, sc: document.documentElement.scrollHeight / innerHeight }; });
  ok(s.n === 4 && s.rows === 1 && s.h <= 56, w + ' three flight buttons and Print on one row (' + s.h + ' px, was 186 at 390)');
  ok(s.pw <= 56 && /Print all flights/.test(s.name), w + ' Print is a square that still says "Print all flights" to screen readers');
  ok(s.lab <= 1 && s.side, w + ' Event label for screen readers only, no sideways scroll');
  ok(s.sc <= (w === 390 ? 2.0 : 1.8), w + ' Skins check is ' + s.sc.toFixed(2) + ' screens (was 2.15 at 390)');
  await page.evaluate(() => [...document.querySelectorAll('#app .skchips > button')].find(b => /Flight 2/.test(b.textContent)).click()); await page.waitForTimeout(1500);
  ok(await page.evaluate(() => /Flight 2/.test(document.querySelector('#app .skchips > button.on').textContent)), w + ' tapping Flight 2 shows Flight 2');
  await page.evaluate(() => { window.skPrint = function () { window.__pr++; }; document.querySelector('#app .skchips > button[onclick="skPrint()"]').click(); });
  ok(await page.evaluate(() => window.__pr === 1), w + ' the 🖨️ square prints');
  ok(errs.filter(e => !/no mock/.test(e)).length === 0, w + ' no script errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL: ' + bad : 'PASS: board skins check row');
process.exit(bad ? 1 : 0);
