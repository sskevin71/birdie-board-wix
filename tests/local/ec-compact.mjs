// Checks the My Event Center bbs-compact block with sample data at phone and desktop width.
// usage: node tests/local/ec-compact.mjs <ec.html made by codec.mjs dec src/public/eventCenterApp.js>
import { open } from './harness.mjs';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'ec-mocks.js'), w);
  const vh = w < 700 ? 844 : 800, cols = w < 700 ? 3 : 5;
  const noSide = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  const visRows = (sel) => page.evaluate((sel) => [...document.querySelectorAll(sel)].filter(r => r.offsetParent && !r.querySelector('th')).length, sel);
  await page.waitForTimeout(600);
  ok(await page.evaluate(() => document.querySelectorAll('#app .grid .tile').length) === 9, w + ' home: 9 tiles');
  ok(await page.evaluate(() => getComputedStyle(document.querySelector('#app .grid')).gridTemplateColumns.split(' ').length) === cols, w + ' home: tiles ' + cols + ' across');
  ok(await page.evaluate(() => getComputedStyle(document.querySelector('#bbsGroups .gg')).gridTemplateColumns.split(' ').length) === cols, w + ' home: My groups ' + cols + ' across');
  ok(await page.evaluate(() => [...document.querySelectorAll('#app .grid .tile')].every(t => { const n = t.querySelector('.name'), c = [...t.querySelectorAll('.chip')].filter(x => x.offsetParent); return parseFloat(getComputedStyle(n).fontSize) >= 16 && c.length === 1 && parseFloat(getComputedStyle(c[0]).fontSize) >= 16 && t.offsetHeight >= 44 && t.scrollWidth <= t.clientWidth + 1 && !t.querySelector('.lines').offsetParent; })), w + ' home: each tile is icon, name and one badge, 16 px text, nothing cut off');
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  ok(h <= vh * (w < 700 ? 2.4 : 1.7), w + ' home: ' + (h / vh).toFixed(1) + ' screens (was ' + (w < 700 ? '4.3' : '2.2') + ')');
  ok(await noSide(), w + ' home: no sideways scroll');
  await page.click('#app .tile[data-id="barnett"]'); await page.waitForTimeout(500);
  ok(await page.evaluate(() => !!document.getElementById('panel')), w + ' home: a tile still opens its panel');
  ok(await visRows('#panel > div:last-of-type table tr, #panel table:last-of-type tr') >= 6, w + ' trip panel drawn');
  const people = () => page.evaluate(() => { const ts = [...document.querySelectorAll('#panel table')]; const t = ts.find(x => x.rows.length > 20); return t ? [...t.rows].filter(r => r.offsetParent && !r.querySelector('th')).length : -1; });
  ok(await people() === 6, w + ' trip panel: People shows 6 of 24 (' + await people() + ')');
  ok(await page.evaluate(() => [...document.querySelectorAll('#panel .bbs-cx-btn')].some(b => /Show all 24/.test(b.textContent))) && await page.evaluate(() => !!document.querySelector('#panel .bbs-cx-find')), w + ' trip panel: Show all 24 and Find');
  ok(await page.evaluate(() => document.querySelectorAll('#panel .bbs-cx-bar').length) === 1, w + ' trip panel: short house tables left alone');
  await page.fill('#panel .bbs-cx-find', 'player 17'); await page.waitForTimeout(150);
  ok(await people() === 1, w + ' trip panel: Find shows the one match');
  await page.click('#panel .bbs-cx-btn'); await page.waitForTimeout(150);
  ok(await people() === 6, w + ' trip panel: Clear search goes back to 6');
  await page.click('#panel .bbs-cx-btn'); await page.waitForTimeout(150);
  ok(await people() === 24, w + ' trip panel: Show all shows 24');
  ok(await noSide(), w + ' trip panel: no sideways scroll');
  await page.click('#bbsN4Bk'); await page.waitForTimeout(500);
  ok(await page.evaluate(() => !document.getElementById('panel') && !!document.querySelector('#app .grid .tile').offsetParent), w + ' trip panel: Back returns to the home tiles');
  await page.click('#bbsGroups [data-o="willett-one"]'); await page.waitForTimeout(900);
  ok(await page.evaluate(() => document.getElementById('bbsGV').style.display === 'block' && !!document.querySelector('#bbsTabs')), w + ' group: a My groups tile still opens the group with its tabs');
  for (const tb of await page.evaluate(() => [...document.querySelectorAll('#bbsTabs button')].map(b => b.getAttribute('data-tb')))) {
    await page.click('#bbsTabs button[data-tb="' + tb + '"]'); await page.waitForTimeout(700);
    const r = await page.evaluate(() => ({ h: document.documentElement.scrollHeight, long: [...document.querySelectorAll('#bbsGV table')].filter(t => t.offsetParent && !t.querySelector('input,select,textarea')).map(t => [...t.rows].filter(x => x.offsetParent && !x.querySelector('th')).length).filter(n => n > 8), mt: [...document.querySelectorAll('#bbsGV .mt')].filter(x => x.offsetParent).length }));
    console.log('     ' + w + ' group tab ' + tb + ': ' + (r.h / vh).toFixed(1) + ' screens');
    ok(!r.long.length, w + ' group tab ' + tb + ': no plain table shows more than 8 rows before Show all');
  }
  await page.click('#bbsTabs button[data-tb="games"]'); await page.waitForTimeout(800);
  const st = () => page.evaluate(() => [...document.querySelectorAll('#bbsGV > .cd')].filter(c => c.offsetParent).map(c => c.classList.contains('bbs-cx-shut') ? 's' : c.classList.contains('bbs-cx-open') ? 'o' : '-').join(''));
  ok(await st() === 'oss', w + ' group Extras: first card open, the other two shut (' + await st() + ')');
  ok(await page.evaluate(() => [...document.querySelectorAll('#bbsGV > .cd.bbs-cx-shut')].filter(c => c.offsetParent).every(c => c.offsetHeight >= 44 && c.offsetHeight <= 70)), w + ' group Extras: a shut card is one title bar, 44 px or more');
  await page.click('#bbsGV > .cd.bbs-cx-shut >> visible=true >> nth=1'); await page.waitForTimeout(300);
  ok(await st() === 'sso', w + ' group Extras: tap a title bar to open that card; the open one closes');
  await page.click('#bbsGV > .cd.bbs-cx-open > h3'); await page.waitForTimeout(300);
  ok(await st() === 'sss', w + ' group Extras: tap the open title bar to close it');
  await page.click('#bbsTabs button[data-tb="day"]'); await page.waitForTimeout(800);
  ok(!/s/.test(await st()), w + ' group Play: a short tab is left as it is (' + await st() + ')');
  ok(await noSide(), w + ' group: no sideways scroll');
  ok(errs.filter(e => !/no mock/.test(e)).length === 0, w + ' no script errors ' + errs.filter(e => !/no mock/.test(e)).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL: ' + bad : 'PASS: My Event Center compact screens');
process.exit(bad ? 1 : 0);
