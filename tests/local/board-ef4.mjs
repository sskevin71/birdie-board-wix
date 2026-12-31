// B128 (Dec 6 2026, run 1836): /board event form on a phone (block bbs-ef4). Shut form bars two to a row (Basics, first of
// an odd run, full width), an opened bar full width and the others still reachable; on a computer as before.
// usage: node tests/local/board-ef4.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const look = () => { const a = document.getElementById('app'), aw = a.getBoundingClientRect().width;
  return { aw, scr: document.documentElement.scrollHeight / innerHeight, sw: document.documentElement.scrollWidth <= innerWidth + 1,
    b: [...a.querySelectorAll(':scope > .card.ef1-c')].map(c => { const r = c.getBoundingClientRect(), h = c.querySelector('.ef1-h'); return { t: (h.title || h.textContent).trim(), top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), w: Math.round(r.width), open: c.classList.contains('ef1-open'), cut: h.querySelector('.ef4-t') ? getComputedStyle(h.querySelector('.ef4-t')).textOverflow : '' }; }) }; };
const f = (s, re) => s.b.find(x => re.test(x.t));
const click = re => { const h = [...document.querySelectorAll('#app > .card.ef1-c > .ef1-h')].find(h => re.test((h.title || h.textContent).trim())); h.click(); };
for (const w of [360, 390, 1280]) {
  const { browser, page } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.evaluate(() => go('events', 'ev0')); await page.waitForTimeout(2000);
  let s = await page.evaluate(look);
  const ba = f(s, /^Basics/), su = f(s, /^Sign-up/), fm = f(s, /^Format/), hr = f(s, /^Horse race/), ms = f(s, /^Messages/), nt = f(s, /^Notes for the board/), lg = f(s, /Event logo/);
  ok(ba && su && fm && hr && ms && nt && lg, w + ' the form bars are there (' + s.b.length + ')');
  if (w < 560) {
    ok(ba.open && ba.w > s.aw * 0.9, w + ' Basics open, full width');
    ok(su.top === fm.top && fm.left > su.left && su.w < s.aw * 0.55, w + ' Sign-up & field | Format & prizes share a row');
    ok(hr.top === ms.top && nt.top === lg.top && nt.top > hr.top, w + ' Horse race? | Messages, Notes | Event logo two rows');
    ok(ms.cut === 'ellipsis' && /^Messages to players/.test(ms.t), w + ' a cut title keeps its words (ends in …)');
    if (w === 390) ok(s.scr <= 2.15, /* +0.35: this event's numbers at the top, Kevin Dec 31 2026 */ '390 event form ' + s.scr.toFixed(2) + ' screens (was 2.20)');
    await page.evaluate(click, /^Messages/); await page.waitForTimeout(700);
    s = await page.evaluate(look);
    const m2 = f(s, /^Messages/), h2 = f(s, /^Horse race/), n2 = f(s, /^Notes for the board/), b2 = f(s, /^Basics/);
    ok(m2.open && m2.w > s.aw * 0.9 && !b2.open, w + ' opened Messages is full width (Basics shut)');
    ok(m2.top >= h2.bottom - 2 && n2.top >= m2.bottom - 2, w + ' Horse race above it, Notes under it, nothing on top of another');
    ok(b2.w > s.aw * 0.9, w + ' shut Basics stays full width');
  } else ok(s.b.every(x => x.w > s.aw * 0.9), w + ' every bar full width');
  ok(s.sw, w + ' no sideways scroll');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
