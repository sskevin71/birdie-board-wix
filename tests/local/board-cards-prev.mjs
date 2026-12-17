// B128 (Dec 6 2026): /board Scorecards shows one sheet in the preview; "Show sheet 2" adds the second and back.
// usage: node tests/local/board-cards-prev.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  await page.evaluate(() => go('cards')); await page.waitForTimeout(1500);
  const n = () => page.evaluate(() => document.querySelectorAll('#c_prev .sheet').length);
  const h0 = await page.evaluate(() => document.documentElement.scrollHeight / innerHeight);
  ok(await n() === 1 && /first sheet/.test(await page.textContent('#c_prev')), w + ' one sheet in the preview (' + h0.toFixed(2) + ' screens)');
  await page.click('#c_prev2'); await page.waitForTimeout(300);
  ok(await n() === 2 && /Show 1 sheet/.test(await page.textContent('#c_prev2')), w + ' Show sheet 2 adds the second');
  await page.click('#c_prev2'); await page.waitForTimeout(300);
  ok(await n() === 1, w + ' Show 1 sheet goes back');
  // run 0236: the size settings are one bar showing the chosen size; it opens by itself when the size does not fit
  const cardH = await page.evaluate(() => document.querySelector('#c_set').closest('.card').offsetHeight);
  ok(await page.evaluate(() => !document.querySelector('#c_set').open) && /11 × 4\.25 in · Letter · 2 per sheet/.test(await page.textContent('#c_sum')), w + ' size bar shut, shows "' + (await page.textContent('#c_sum')) + '"');
  // 400: the Card layout box (Dec 15) added a row; still well under the old 538 / 937.
  ok(cardH < 400, w + ' settings card ' + cardH + ' px (was 538 at 1280, 937 at 390)');
  ok(await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Print'); return !!b && b.offsetParent !== null; }), w + ' Print button in view');
  await page.click('#c_sum'); await page.selectOption('#c_pre', '1'); await page.waitForTimeout(300);
  ok(/14 × 4\.25 in · Legal/.test(await page.textContent('#c_sum')), w + ' preset changes the bar: ' + await page.textContent('#c_sum'));
  await page.click('#c_sum'); await page.waitForTimeout(200);
  await page.evaluate(() => { const i = document.querySelector('#c_w'); i.value = '20'; i.dispatchEvent(new Event('input')); }); await page.waitForTimeout(300);
  ok(await page.evaluate(() => document.querySelector('#c_set').open) && /does not fit/.test(await page.textContent('#c_sum')), w + ' a size that does not fit opens the bar');
  const h1 = await page.evaluate(() => document.documentElement.scrollHeight / innerHeight);
  console.log('     height after (bad size, no preview) ' + h1.toFixed(2));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
