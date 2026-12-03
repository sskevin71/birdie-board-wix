// Checks the My Event Center bbs-ct1 block (the Contests card of a group event: short rows; in Edit each contest is
// one line that opens) with sample data (8 contests on the sample Ryder Cup).
// usage: node tests/local/ec-contests.mjs <ec.html made by codec.mjs dec src/public/eventCenterApp.js> [folder for screenshots]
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
  await page.click('#bbsGroups [data-o="ryder-one"]'); await page.waitForTimeout(1200);
  await page.click('#bbsTabs button[data-tb="games"]'); await page.waitForTimeout(600);
  const size = () => page.evaluate(() => ({ h: document.documentElement.scrollHeight, side: document.documentElement.scrollWidth <= innerWidth, card: document.getElementById('bbsCT').offsetHeight }));
  const fits = async (max, was, name) => { const s = await size(); ok(s.h <= vh * max && s.side, w + ' ' + name + ': ' + (s.h / vh).toFixed(2) + ' screens, card ' + s.card + ' px, no sideways scroll (was ' + was + ')'); };
  const small = () => page.evaluate(() => [...document.querySelectorAll('#bbsCT *')].filter(e => e.offsetParent && e.children.length === 0 && e.textContent.trim() && parseFloat(getComputedStyle(e).fontSize) < 16).map(e => e.className + ':' + e.textContent.slice(0, 16)).join(';'));
  let v = await page.evaluate(() => { const r = [...document.querySelectorAll('#bbsCT .ctr')]; return { n: r.length, h: Math.max(...r.map(x => x.offsetHeight)), w: r.filter(x => x.querySelector('.ctw')).length }; });
  ok(v.n === 8 && v.h <= (phone ? 70 : 56) && v.w === 3 && !(await small()), w + ' Contests: 8 short rows (' + v.h + ' px), 16 px text ' + await small());
  await fits(1.5, phone ? '1.61, card 650 px' : '1.60, card 594 px', 'Extras tab');
  if (shots) await page.screenshot({ path: path.join(shots, 'ct-list-' + w + '.png'), fullPage: true });
  const h0 = await page.evaluate(() => document.querySelector('#bbsCT .ctr').offsetHeight);
  await page.evaluate(() => { const s = document.querySelector('#bbsCT .ctr .cts'); s.textContent = 'Sponsored by a sample sponsor with a very long name that will not fit on one line of a phone or of a desktop screen however wide the card is drawn on the page today'; });
  await page.click('#bbsCT .ctr >> nth=0'); await page.waitForTimeout(100);
  ok(await page.evaluate(() => document.querySelector('#bbsCT .ctr').offsetHeight) > h0, w + ' tapping a row shows a long sponsor name in full');
  await page.click('#ctEd'); await page.waitForTimeout(400);
  const ed = () => page.evaluate(() => { const vis = e => !!e && !!e.offsetParent, rs = [...document.querySelectorAll('#bbsCT [data-ct]')]; return { n: rs.length, shown: rs.filter(vis).length, open: rs.map((r, i) => vis(r.querySelector('.ctT')) ? i : -1).filter(i => i >= 0).join(','), h: Math.max(0, ...rs.filter(vis).map(r => r.offsetHeight)), t: rs.map(r => r.querySelector('.ct1-sum').textContent.replace(/\s+/g, ' ').trim()), save: vis(document.getElementById('ctSave')), low: [...document.querySelectorAll('#bbsCT .ct1-sum, #bbsCT input, #bbsCT select, #bbsCT button')].filter(e => vis(e) && e.offsetHeight < 44).length, focus: document.activeElement.className }; });
  let e = await ed();
  ok(e.n === 8 && e.shown === 8 && e.open === '' && e.h <= 60 && e.save && /^Closest to the pin · hole 2 ?Winner: Sample Player 2/.test(e.t[0]) && /^Long drive · hole 8 ?Sponsored by Sample Sponsor 4/.test(e.t[3]), w + ' Edit: 8 one-line contests (' + e.h + ' px): contest, hole, winner or sponsor (' + e.t[0] + ')');
  await fits(1.7, phone ? '4.55, card 3129 px' : '3.99, card 2507 px', 'Edit contests');
  if (shots) await page.screenshot({ path: path.join(shots, 'ct-edit-' + w + '.png'), fullPage: true });
  await page.click('#bbsCT [data-ct] >> nth=3 >> .ct1-sum'); await page.waitForTimeout(200); e = await ed();
  ok(e.open === '3' && e.shown === 1 && !e.low && !(await small()), w + ' tapping a contest opens its boxes in place of the list; 16 px text, 44 px controls ' + await small());
  await fits(1.55, phone ? '4.55' : '3.99', 'Edit with one contest open');
  if (shots) await page.screenshot({ path: path.join(shots, 'ct-open-' + w + '.png'), fullPage: true });
  await page.fill('#bbsCT [data-ct] >> nth=3 >> .ctW', 'Sample Player 9'); await page.waitForTimeout(100); e = await ed();
  ok(/^Long drive · hole 8 ?Winner: Sample Player 9/.test(e.t[3]), w + ' the line follows what is typed');
  await page.click('#bbsCT [data-ct] >> nth=3 >> .ct1-sum'); await page.waitForTimeout(200); e = await ed();
  ok(e.open === '' && e.shown === 8, w + ' tapping its line again brings the list back');
  await page.click('#ctAdd'); await page.waitForTimeout(350); e = await ed();
  ok(e.n === 9 && e.open === '8' && e.shown === 1 && /ctT/.test(e.focus) && /^New contest/.test(e.t[8]), w + ' Add a contest: the new one opens with the cursor in Contest');
  await page.selectOption('#bbsCT [data-ct] >> nth=8 >> .ctT', 'Longest putt'); await page.click('#bbsCT [data-ct] >> nth=8 >> .ct1-sum'); await page.waitForTimeout(200); e = await ed();
  ok(e.n === 9 && e.shown === 9 && e.open === '', w + ' after adding, all 9 show (no "Show all" just after an add)');
  await page.click('#ctSave'); await page.waitForTimeout(700);
  const sv = await page.evaluate(() => { const a = window.__ct; return a ? { n: a[2].length, w3: a[2][3].winner, t8: a[2][8].type, s0: a[2][0].sponsor } : null; });
  ok(sv && sv.n === 9 && sv.w3 === 'Sample Player 9' && sv.t8 === 'Longest putt' && /^Sample Sponsor 1/.test(sv.s0 || ''), w + ' Save sends all 9 contests with the changes');
  v = await page.evaluate(() => { const vis = e => !!e && !!e.offsetParent, r = [...document.querySelectorAll('#bbsCT .ctr')]; return { n: r.length, shown: r.filter(vis).length, all: (document.querySelector('#bbsCT .ct1-all') || {}).textContent || '' }; });
  ok(v.n === 9 && v.shown === 6 && v.all === 'Show all 9 contests', w + ' the saved list of 9 shows 6 with "Show all 9 contests"');
  await page.click('#bbsCT .ct1-all'); await page.waitForTimeout(150);
  ok(await page.evaluate(() => [...document.querySelectorAll('#bbsCT .ctr')].filter(r => r.offsetParent).length) === 9, w + ' Show all shows the 9');
  ok(!errs.length, w + ' no page errors ' + errs.join(';'));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'PASS');
process.exit(bad ? 1 : 0);
