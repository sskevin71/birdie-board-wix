// Checks the bbs-ske block (B128, Dec 6 2026): /board Skins, a player's card on a phone: hole number and par on one line over
// each score box, 44 px boxes, the scores still add up and save. usage: node tests/local/board-ske.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  await page.evaluate(() => go('skins', 'en0')); await page.waitForTimeout(2500);
  const s = await page.evaluate(() => { const gs = [...document.querySelectorAll('#skcard .hgrid')], ins = [...document.querySelectorAll('#skcard .hgrid input')];
    return { g: gs.map(g => g.offsetHeight), n: ins.length, minh: Math.min(...ins.map(i => i.offsetHeight)), lab: [...document.querySelectorAll('#skcard .hgrid > label > span')].every(x => /^\d+\s*par \d/.test(x.textContent.replace(/(\d)par/, '$1 par'))), side: document.documentElement.scrollWidth <= innerWidth, sc: document.documentElement.scrollHeight / innerHeight }; });
  ok(s.n === 18 && s.lab, w + ' 18 hole boxes, each with its hole number and par');
  ok(s.minh >= 44 && s.side, w + ' boxes 44 px or taller, no sideways scroll (' + s.minh + ')');
  if (w === 390) ok(s.g.every(h => h <= 160), '390 each nine is ' + s.g.join(' / ') + ' px (was 198)');
  console.log('     screens ' + s.sc.toFixed(2));
  await page.evaluate(() => { const i = document.getElementById('hs0'); i.value = '5'; i.dispatchEvent(new Event('input', { bubbles: true })); }); await page.waitForTimeout(200);
  ok(await page.evaluate(() => /Total 83/.test(document.getElementById('sktot').textContent)), w + ' changing hole 1 from 3 to 5 makes the total 83');
  ok(errs.filter(e => !/no mock/.test(e)).length === 0, w + ' no script errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL: ' + bad : 'PASS: board skins card');
process.exit(bad ? 1 : 0);
