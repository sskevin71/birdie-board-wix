// Checks the My Event Center bbs-ee1 block (the Edit event screen of a group / trip event: only the form shows, fields
// side by side, Details for players behind a bar) with sample data.
// usage: node tests/local/ec-edit.mjs <ec.html made by codec.mjs dec src/public/eventCenterApp.js> [folder for screenshots]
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
  await page.click('#bbsGroups [data-o="trip-one"]'); await page.waitForTimeout(1300);
  await page.click('#bbsTabs button[data-tb="event"]'); await page.waitForTimeout(400);
  await page.click('#gvEdit'); await page.waitForTimeout(3000);
  const st = () => page.evaluate(() => { const vis = e => !!e && !!e.offsetParent, v = document.getElementById('bbsGV'), top = id => { const e = document.getElementById(id); return e ? Math.round(e.getBoundingClientRect().top) : id; }, ids = ['eT', 'eD', 'eE', 'eC', 'eTee', 'eL', 'eF', 'eS', 'eX', 'eCid', 'eCl', 'eSave', 'eCan', 'eMsg'];
    return { h: document.documentElement.scrollHeight, side: document.documentElement.scrollWidth <= innerWidth, cls: v.classList.contains('ee1') && document.body.classList.contains('bbs-ee1'), play: vis(document.getElementById('bbsPlay')), tabs: !!document.getElementById('bbsTabs'),
      cards: [...v.querySelectorAll(':scope > .cd')].filter(vis).length, all: v.querySelectorAll(':scope > .cd').length, missing: ids.filter(i => !document.getElementById(i)).join(','),
      pairs: [top('eD') === top('eE'), top('eTee') === top(innerWidth < 700 ? 'eL' : 'eC'), top('eS') === top('eF')].join(','), ta: vis(document.getElementById('eX')), bar: (document.querySelector('.ee1-x') || {}).textContent || '', barVis: vis(document.querySelector('.ee1-x')),
      low: [...v.querySelectorAll('.ee1-c input, .ee1-c select, .ee1-c button, .ee1-c textarea')].filter(e => vis(e) && e.offsetHeight < 44).map(e => e.id).join(','), small: [...v.querySelectorAll('.ee1-c label, .ee1-c input, .ee1-c select, .ee1-c button')].filter(e => vis(e) && parseFloat(getComputedStyle(e).fontSize) < 16).map(e => e.id || e.textContent).join(','), card: (v.querySelector('.ee1-c') || {}).offsetHeight }; });
  let s = await st();
  ok(s.cls && !s.play && !s.tabs && s.cards === 1 && s.all > 3, w + ' Edit event: only the form shows (1 of ' + s.all + ' cards), no Play bar');
  ok(!s.missing && s.pairs === 'true,true,true' && !s.ta && s.barVis && /Details for players\s*Sample details/.test(s.bar), w + ' every box is on the page; Date | End date, Tee box, Format | Status share lines; Details is a bar showing its text ' + s.missing + ' ' + s.pairs);
  ok(!s.low && !s.small, w + ' 44 px controls, 16 px text ' + s.low + ' ' + s.small);
  // Jan 1 2027: Kevin's question "Is everyone playing the same format?" (block mxf), when it is in the site, adds its own height and no more.
  const q = await page.evaluate(() => { const e = document.querySelector('.mxf[data-mxf="e"]'); return e ? e.offsetHeight + 12 : 0; });
  // Dec 8 2026 (HANDICAP ALLOWANCES item 2): the shut 'Team handicap' bar (bbs-thf) adds one line, so 1.2 -> 1.26 and 1.3 -> 1.36.
  ok(s.h <= vh * 1.26 + q && s.side, w + ' screen is ' + (s.h / vh).toFixed(2) + ' screens, form card ' + s.card + ' px (was ' + (phone ? '3.64, 870' : '3.73, 792') + '), no sideways scroll');
  if (shots) await page.screenshot({ path: path.join(shots, 'edit-' + w + '.png'), fullPage: true });
  await page.click('.ee1-x'); await page.waitForTimeout(150); s = await st();
  ok(s.ta && !s.barVis && await page.evaluate(() => document.activeElement.id === 'eX'), w + ' tapping the bar opens the Details box with the cursor in it');
  ok(s.h <= vh * 1.36 + q, w + ' with Details open: ' + (s.h / vh).toFixed(2) + ' screens');
  await page.fill('#eT', 'Sample Trip renamed'); await page.fill('#eX', 'New details'); await page.fill('#eL', 'Sample City'); await page.selectOption('#eS', 'closed');
  await page.click('#eSave'); await page.waitForTimeout(1500);
  const sv = await page.evaluate(() => { const a = window.__saved; return a ? { org: a[0], d: a[2] } : null; });
  ok(sv && sv.org === 'trip-one' && sv.d.title === 'Sample Trip renamed' && sv.d.details === 'New details' && sv.d.location === 'Sample City' && sv.d.status === 'closed' && sv.d.course === 'Sample Golf Club' && !!sv.d.startDate && !!sv.d.endDate && 'tee' in sv.d && 'format' in sv.d && 'courseId' in sv.d, w + ' Save sends all ten fields with the changes');
  s = await st();
  ok(!s.cls && s.tabs && await page.evaluate(() => document.getElementById('bbsGV').classList.contains('gv1')), w + ' after Save the event page is back with its tabs');
  await page.click('#bbsTabs button[data-tb="event"]'); await page.waitForTimeout(300);
  await page.click('#gvEdit'); await page.waitForTimeout(3000);
  await page.click('#eCan'); await page.waitForTimeout(1500); s = await st();
  ok(!s.cls && s.tabs && !s.play, w + ' Cancel brings the event page back');
  ok(!errs.length, w + ' no page errors ' + errs.join(';'));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'PASS');
process.exit(bad ? 1 : 0);
