// Checks the /board bbs-compact block with sample data at phone and desktop width.
// usage: node tests/local/board-compact.mjs <board.html made by codec.mjs dec>
import { open } from './harness.mjs';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const st = () => page.evaluate(() => [...document.querySelectorAll('#app .card')].map(c => c.classList.contains('bbs-cx-shut') ? 's' : c.classList.contains('bbs-cx-open') ? 'o' : '-').join(''));
  const rows = () => page.evaluate(() => [...document.querySelectorAll('#app .card.bbs-cx-open table tr')].filter(r => r.offsetParent).length);
  ok(await page.evaluate(() => document.querySelectorAll('.qa .btn.big').length === 13 && Math.min(...[...document.querySelectorAll('.qa .btn')].filter(b => b.offsetParent).map(b => parseFloat(getComputedStyle(b).fontSize))) >= 16 && ![...document.querySelectorAll('.qa .btn')].filter(b => b.offsetParent).some(b => b.scrollWidth > b.clientWidth + 1 || b.offsetHeight < 44)), w + ' Today: 13 action tiles, 16 px text, nothing cut off');
  ok(await page.evaluate(() => getComputedStyle(document.querySelector('.qa')).gridTemplateColumns.split(' ').length) === (w < 700 ? 3 : 7), w + ' Today: tiles ' + (w < 700 ? 3 : 7) + ' across (7 from 1000 px since bbs-td1)');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), w + ' Today: no sideways scroll');
  ok(await page.evaluate(() => /Show all 12/.test((document.querySelector('.bbs-cx-btn') || {}).textContent || '')), w + ' Today: sent list shows 6 with Show all 12');
  await page.click('.qa .btn >> nth=5'); await page.waitForTimeout(600);
  ok(await page.evaluate(() => S.cur) === 'cards', w + ' Today: a tile still opens its screen');
  await page.evaluate(() => go('handicaps')); await page.waitForTimeout(900);
  ok(await st() === 'osssssss'.slice(0, (await st()).length) && (await st()).length >= 7, w + ' Handicaps: first card open, the rest shut (' + await st() + ')');
  await page.click('#app .card.bbs-cx-shut >> nth=1'); await page.waitForTimeout(200);
  ok(/^ssos+$/.test(await st()) && await rows() === 7, w + ' Handicaps: tap opens one card, the other closes, 6 rows shown');
  await page.click('.bbs-cx-btn >> visible=true'); await page.waitForTimeout(200);
  ok(await rows() === 13, w + ' Handicaps: Show all shows every row (12 + heading)');
  await page.click('#app .card.bbs-cx-open > .bbs-cx-sec'); await page.waitForTimeout(200);
  ok(/^s+$/.test(await st()), w + ' Handicaps: tap the open title to close it');
  await page.evaluate(() => saveTee('t0')); await page.waitForTimeout(300);
  ok((await st())[0] === 'o', w + ' Handicaps: the card that shows a message opens by itself');
  ok(await page.evaluate(() => { const c = document.querySelector('#app .card.bbs-cx-shut'); return c && c.offsetHeight >= 44 && c.offsetHeight <= 110; }), w + ' Handicaps: a shut card is one title line, 44 px or more');
  ok(errs.filter(e => !/no mock/.test(e)).length === 0, w + ' no script errors ' + errs.filter(e => !/no mock/.test(e)).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL: ' + bad : 'PASS: board compact screens');
process.exit(bad ? 1 : 0);
