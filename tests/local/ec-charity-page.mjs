// Checks the My Event Center bbs-chview1 block (a charity event's page: sponsor levels as bars that open, money
// totals as tiles, one line per sponsor; Players signed up cut to four lines with "Show all N") with sample data.
// usage: node tests/local/ec-charity-page.mjs <ec.html made by codec.mjs dec src/public/eventCenterApp.js> [folder for screenshots]
import { open } from './harness.mjs';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const shots = process.argv[3];
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'ec-mocks.js'), w);
  const vh = w < 700 ? 844 : 800, phone = w < 700;
  await page.waitForTimeout(800);
  await page.click('#bbsGroups [data-o="charity-one"]'); await page.waitForTimeout(1200);
  const size = () => page.evaluate(() => ({ h: document.documentElement.scrollHeight, side: document.documentElement.scrollWidth <= innerWidth }));
  const fits = async (max, was, name) => { const s = await size(); ok(s.h <= vh * max && s.side, w + ' ' + name + ': ' + (s.h / vh).toFixed(2) + ' screens, no sideways scroll (was ' + was + ')'); };
  await page.click('#bbsTabs button[data-tb="games"]'); await page.waitForTimeout(500);
  const sp = () => page.evaluate(() => { const vis = e => !!e && !!e.offsetParent, v = document.getElementById('bbsGV'), bars = [...v.querySelectorAll('.lvl.cv1-bar')], rows = [...v.querySelectorAll('.sp.cv1-sp')];
    return { bars: bars.map(b => b.querySelector('.cv1-t').textContent.replace(/\s+/g, ' ').trim() + '[' + b.querySelector('.cv1-n').textContent + (b.querySelector('.cv1-np') ? ',' + b.querySelector('.cv1-np').textContent : '') + ']' + (b.getAttribute('aria-expanded') === 'true' ? '*' : '')).join(' | '),
      rows: rows.length, shown: rows.filter(vis).map(r => r.querySelector('b').textContent).join(','), contact: rows.filter(r => vis(r) && vis(r.querySelector('.x'))).length, rowH: Math.max(0, ...rows.filter(vis).map(r => r.offsetHeight)),
      tot: [...v.querySelectorAll('.cv1-tot > div')].map(d => d.textContent.replace(/\s+/g, ' ').trim()).join(' | '), totTop: (() => { const t = v.querySelector('.cv1-tot'), b = bars[0]; return !!t && !!b && t.getBoundingClientRect().bottom <= b.getBoundingClientRect().top + 1; })(),
      small: [...v.querySelectorAll('.cd *')].filter(e => vis(e) && e.children.length === 0 && e.textContent.trim() && parseFloat(getComputedStyle(e).fontSize) < 16).map(e => e.className + ':' + e.textContent.slice(0, 20)).join(';'), low: bars.filter(b => b.offsetHeight < 44).length }; });
  let s = await sp();
  ok(s.bars === 'Title $5,000[1]* | Presenting $4,550[1,1 not paid] | Eagle $4,100[3,1 not paid] | Birdie $3,650[3,1 not paid] | Par $3,200[3,1 not paid] | Hole $2,750[3,1 not paid]', w + ' Sponsors: a bar per level with its count and who has not paid, the first open (' + s.bars + ')');
  ok(s.rows === 14 && s.shown === 'Sample Sponsor 1' && s.contact === 0 && s.rowH <= 56, w + ' only the open level shows its sponsors, one line each (' + s.rowH + ' px), contact details shut');
  ok(s.tot === 'Committed $50,650 | Paid $32,400 | Still owed $18,250 | Goal $40,000' && s.totTop, w + ' the money totals are tiles above the levels (' + s.tot + ')');
  ok(!s.small && !s.low, w + ' Sponsors: 16 px text, 44 px bars ' + s.small);
  await fits(1.52, phone ? '3.10' : '2.45', 'Extras tab (Sponsors)');
  if (shots) await page.screenshot({ path: path.join(shots, 'chv-sponsors-' + w + '.png'), fullPage: true });
  await page.click('.lvl.cv1-bar >> nth=2'); await page.waitForTimeout(200); s = await sp();
  ok(/Title \$5,000\[1\] \|/.test(s.bars) && /Eagle \$4,100\[3,1 not paid\]\*/.test(s.bars) && s.shown === 'Sample Sponsor 3,Sample Sponsor 4,Sample Sponsor 5', w + ' tapping a level opens it and shuts the other');
  await fits(1.65, phone ? '3.10' : '2.45', 'Extras tab with a level of 3 open');
  await page.click('.sp.cv1-sp:not(.cv1-h) >> nth=1'); await page.waitForTimeout(150); s = await sp();
  ok(s.contact === 1 && !s.small, w + ' an admin taps a sponsor to see its contact line');
  await page.focus('.lvl.cv1-bar >> nth=2'); await page.keyboard.press('Enter'); await page.waitForTimeout(150); s = await sp();
  ok(s.shown === '' && !/\*/.test(s.bars), w + ' Enter on the open bar shuts it');
  await page.click('#bbsTabs button[data-tb="people"]'); await page.waitForTimeout(500);
  const pl = () => page.evaluate(() => { const x = document.querySelector('#bbsGV .cv1-names'), b = document.querySelector('#bbsGV .cv1-all'); return { h: x ? x.offsetHeight : -1, lh: x ? parseFloat(getComputedStyle(x).lineHeight) : 0, fs: x ? parseFloat(getComputedStyle(x).fontSize) : 0, btn: b ? b.textContent : '', n: x ? x.textContent.split(',').length : 0 }; });
  let p = await pl();
  ok(p.n === 72 && p.h <= p.lh * 4 + 2 && p.btn === 'Show all 72' && p.fs >= 16, w + ' Players signed up: four lines of the 72 names with "Show all 72"');
  await fits(1.3, phone ? '1.96' : '1.32', 'Players tab');
  if (shots) await page.screenshot({ path: path.join(shots, 'chv-players-' + w + '.png'), fullPage: true });
  await page.click('#bbsGV .cv1-all'); await page.waitForTimeout(150); p = await pl();
  ok(p.h > p.lh * (phone ? 8 : 4.5) && !p.btn, w + ' Show all shows every name');
  await page.click('#bbsTabs button[data-tb="games"]'); await page.waitForTimeout(400); s = await sp();
  ok(/^Title \$5,000\[1\]/.test(s.bars) && s.rows === 14, w + ' back on Extras the level bars are still there');
  ok(!errs.length, w + ' no page errors ' + errs.join(';'));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'PASS');
process.exit(bad ? 1 : 0);
