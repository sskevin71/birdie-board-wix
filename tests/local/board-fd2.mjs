// Checks the bbs-fd2 block (B128, Dec 6 2026): /board Field, the Skins list from breakfast card is a shut bar that opens on a tap
// and stays open while it shows a result. usage: node tests/local/board-fd2.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  await page.evaluate(() => go('field')); await page.waitForTimeout(2500);
  const st = () => page.evaluate(() => { const i = document.getElementById('skListIn'), c = i && i.closest('.card'); return c && { h: c.offsetHeight, vis: !!i.offsetParent, role: c.querySelector(':scope > b').getAttribute('role'), sc: document.documentElement.scrollHeight / innerHeight }; });
  let s = await st();
  ok(!!s && s.h <= 52 && !s.vis && s.role === 'button', w + ' the Skins list card is a shut bar (' + (s && s.h) + ' px, was 155 at 390)');
  ok(s && s.sc <= (w === 390 ? 1.8 : 1.85), w + ' Field is ' + (s && s.sc.toFixed(2)) + ' screens (was 1.90 at 390)');
  await page.evaluate(() => document.querySelector('#app > .card:has(#skListIn) > b').click()); await page.waitForTimeout(150);
  s = await st(); ok(s.vis && s.h > 100, w + ' tapping the title opens it with the photo button');
  await page.evaluate(() => document.querySelector('#app > .card:has(#skListIn) > b').click()); await page.waitForTimeout(150);
  s = await st(); ok(!s.vis, w + ' tapping again shuts it');
  await page.evaluate(() => { document.getElementById('skListOut').innerHTML = '<div class="msg">Reading the list… about 15 seconds.</div>'; }); await page.waitForTimeout(100);
  s = await st(); ok(s.vis, w + ' it stays open while it shows a reading or a result');
  ok(errs.filter(e => !/no mock/.test(e)).length === 0, w + ' no script errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL: ' + bad : 'PASS: board field skins list bar');
process.exit(bad ? 1 : 0);
