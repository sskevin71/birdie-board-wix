// Checks the bbs-ef5 block (B128, Dec 9 2026): /board event form, the pinned Save bar one row on a phone, the foot Save
// row not shown on a phone. Sample data only.
// usage: node tests/local/codec.mjs dec src/public/mgaBoardApp.js /tmp/board.html && node tests/local/board-ef5.mjs /tmp/board.html [shot-folder]
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const look = () => {
  const rows = [...document.querySelectorAll('#app > div.row.ef1-act')], pin = rows.find(r => /sticky/.test(r.getAttribute('style') || '')), foot = rows.find(r => r !== pin);
  const bs = pin ? [...pin.querySelectorAll(':scope > button')] : [], n = document.getElementById('glNote');
  const box = e => e ? e.getBoundingClientRect() : { top: 0, height: 0, width: 0, right: 0 };
  return { mark: pin && pin.hasAttribute('data-ef5'), pinH: box(pin).height, tops: bs.map(b => Math.round(box(b).top)), hs: bs.map(b => Math.round(box(b).height)),
    over: bs.filter(b => b.scrollWidth > b.clientWidth + 1).map(b => b.textContent.trim()), names: bs.map(b => b.getAttribute('aria-label') || b.textContent.trim()),
    shown: bs.map(b => getComputedStyle(b, '::after').content), noteH: box(n).height, noteRole: n && n.getAttribute('role'), noteExp: n && n.getAttribute('aria-expanded'),
    foot: !!foot, footShown: foot ? getComputedStyle(foot).display !== 'none' : false, footMark: foot && foot.hasAttribute('data-ef5f'),
    msgIn: !!(pin && pin.querySelector('#msg')), sc: document.documentElement.scrollHeight / innerHeight, side: document.documentElement.scrollWidth > innerWidth + 1 };
};
for (const w of [360, 390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  await page.evaluate(() => go('events', 'ev0')); await page.waitForTimeout(2200);
  let s = await page.evaluate(look);
  ok(s.mark, w + ' pinned Save bar marked');
  ok(s.names.join('|') === 'Save|Preview tournament sheet|Cancel', w + ' buttons keep their full names: ' + s.names.join(' | '));
  ok(s.msgIn, w + ' save messages (#msg) still in the pinned bar');
  if (w < 560) {
    ok(new Set(s.tops).size === 1, w + ' Save, Preview, Cancel on one row (' + s.tops.join(',') + ')');
    ok(s.hs.every(h => h >= 44), w + ' buttons 44 px or taller (' + s.hs.join(',') + ')');
    ok(s.over.length === 0, w + ' no button words cut: ' + s.over.join(','));
    ok(s.pinH <= 110, w + ' pinned bar ' + Math.round(s.pinH) + ' px (was 174)');
    ok(s.noteH <= 34 && s.noteRole === 'button' && s.noteExp === 'false', w + ' status note one line ' + Math.round(s.noteH) + ' px, tap to read');
    ok(s.foot && s.footMark && !s.footShown, w + ' foot Save row not shown on a phone');
    ok(s.sc <= 2.15, /* was 1.8; +0.35: this event's numbers at the top, Kevin Dec 31 2026 */ w + ' event form ' + s.sc.toFixed(2) + ' screens (was 1.99)');
    await page.click('#glNote'); await page.waitForTimeout(150);
    let t = await page.evaluate(look); ok(t.noteExp === 'true' && t.noteH > s.noteH, w + ' a tap shows the whole note (' + Math.round(t.noteH) + ' px)');
    await page.focus('#glNote'); await page.keyboard.press('Enter'); await page.waitForTimeout(150);
    t = await page.evaluate(look); ok(t.noteExp === 'false', w + ' Enter folds it again');
    if (process.argv[3]) await page.screenshot({ path: path.join(process.argv[3], 'ef5-' + w + '.png') });
    // Preview still works from the pinned bar
    const before = await page.evaluate(() => window.__pv = 0);
    await page.evaluate(() => { const o = window.previewSheet; window.previewSheet = function(){ window.__pv = 1; }; document.querySelector('#app > div.row.ef1-act[data-ef5] > button.ef1-w').click(); window.previewSheet = o; });
    ok(await page.evaluate(() => window.__pv === 1), w + ' Preview button still runs previewSheet');
  } else {
    ok(s.foot && s.footShown, w + ' computer: foot Save row shows as before');
    ok(s.shown[1] === 'none' || s.shown[1] === 'normal', w + ' computer: Preview keeps its full words');
  }
  ok(!s.side, w + ' no sideways scroll');
  // a draft: four buttons keep today's layout
  await page.evaluate(() => go('events', 'ev1')); await page.waitForTimeout(2000);
  const d = await page.evaluate(() => { const p = [...document.querySelectorAll('#app > div.row.ef1-act')].find(r => /sticky/.test(r.getAttribute('style') || ''));
    return p ? { n: p.querySelectorAll(':scope > button').length, m: p.hasAttribute('data-ef5'), f: [...document.querySelectorAll('#app > div.row.ef1-act[data-ef5f]')].length } : null; });
  if (d && d.n !== 3) ok(!d.m && d.f === 0, w + ' event with ' + d.n + ' buttons (draft) unchanged');
  ok(errs.filter(e => !/no mock/.test(e)).length === 0, w + ' no script errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL: ' + bad : 'PASS: event form Save bar on a phone');
process.exit(bad ? 1 : 0);
