// B128 (Dec 6 2026, run 1836): /board Skins on a phone (block bbs-sk5). Shut bars two to a row (first of an odd run full
// width, so Gross | Net share a row), an opened bar full width; a skins card's 18 hole boxes one grid six across, and Save
// still sends all 18 holes. On a computer as before.
// usage: node tests/local/board-sk5.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const bars = () => { const a = document.getElementById('app'), aw = a.getBoundingClientRect().width;
  return { aw, scr: document.documentElement.scrollHeight / innerHeight, sw: document.documentElement.scrollWidth <= innerWidth + 1,
    b: [...a.querySelectorAll(':scope > .card.bd1-c')].map(c => { const r = c.getBoundingClientRect(); return { t: (c.querySelector('b.bd1-h').getAttribute('data-bd1') || '').replace(/^\W+/, ''), top: Math.round(r.top), left: Math.round(r.left), w: Math.round(r.width), h: Math.round(r.height), open: c.classList.contains('bd1-open') }; }) }; };
const grid = () => { const ins = [...Array(18)].map((_, i) => document.getElementById('hs' + i)); if (ins.some(x => !x)) return null;
  const R = ins.map(x => x.getBoundingClientRect()); const g = document.querySelector('#skcard .sk5-g');
  return { n: document.querySelectorAll('#skcard .hgrid input').length, g: !!g, row0: R.slice(0, 6).every(r => Math.abs(r.top - R[0].top) < 2), h7: Math.abs(R[6].left - R[0].left) < 2 && R[6].top > R[0].top,
    h13: Math.abs(R[12].left - R[0].left) < 2, desk: (!g || getComputedStyle(g).display === 'block') && [...document.querySelectorAll('#skcard .hgrid')].length === 2 && [...document.querySelectorAll('#skcard .hgrid')].every(x => getComputedStyle(x).display === 'grid'), minW: Math.min(...R.map(r => r.width)), minH: Math.min(...R.map(r => r.height)), tot: (document.getElementById('sktot') || {}).textContent || '' }; };
const find = (s, re) => s.b.find(x => re.test(x.t));
for (const w of [360, 390, 1280]) {
  const { browser, page } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.evaluate(() => go('skins')); await page.waitForTimeout(1800);
  let s = await page.evaluate(bars);
  const ck = find(s, /^Check and send/), wp = find(s, /^Who paid/), pl = find(s, /^Players/), gr = find(s, /^Gross skins/), nt = find(s, /^Net skins/);
  ok(ck && wp && pl && gr && nt, w + ' the five skins bars are there');
  if (w < 560) {
    ok(ck.top === wp.top && wp.left > ck.left && ck.w < s.aw * 0.55, w + ' Check and send | Who paid share a row');
    ok(pl.w > s.aw * 0.9, w + ' Players (first of three) full width');
    ok(gr.top === nt.top && nt.left > gr.left && gr.h === nt.h && gr.top >= pl.top + pl.h, w + ' Gross skins | Net skins share a row under Players, same height');
    ok(await page.evaluate(() => getComputedStyle(document.querySelector('#app > .card.bd1-c[data-sk5] b.bd1-h[data-n]'), ':after').content.includes('pot')), w + ' the pot still shows on the Gross bar');
    if (w === 390) ok(s.scr <= 1.15, '390 Skins tab ' + s.scr.toFixed(2) + ' screens (was 1.26)');
    await page.evaluate(() => [...document.querySelectorAll('#app > .card.bd1-c b.bd1-h')].find(h => /Gross skins/.test(h.getAttribute('data-bd1'))).click()); await page.waitForTimeout(700);
    s = await page.evaluate(bars);
    const g2 = find(s, /^Gross skins/), n2 = find(s, /^Net skins/);
    ok(g2.open && g2.w > s.aw * 0.9 && n2.top >= g2.top + g2.h - 2, w + ' opened Gross skins full width, Net skins under it');
  } else {
    ok(s.b.every(x => x.w > s.aw * 0.9), w + ' every bar full width');
  }
  await page.evaluate(() => go('skins', 'en0')); await page.waitForTimeout(1800);
  const g = await page.evaluate(grid);
  ok(g && g.n === 18, w + ' skins card has 18 hole boxes');
  if (w < 560) {
    ok(g.g && g.row0 && g.h7 && g.h13, w + ' one grid six across: holes 1-6, 7-12, 13-18');
    ok(g.minW >= 44 && g.minH >= 40, w + ' hole boxes ' + Math.round(g.minW) + ' x ' + Math.round(g.minH) + ' px');
    if (w === 390) { const sc = await page.evaluate(() => document.documentElement.scrollHeight / innerHeight); ok(sc <= 1.75 /* Kevin, Dec 8 2026: no text under 16px; limit raised for the bigger words */, '390 skins card ' + sc.toFixed(2) + ' screens (was 1.91)'); }
  } else ok(g.desk, w + ' computer: two hole grids (front and back nine) as before');
  ok(/Out \d+/.test(g.tot) && /In \d+/.test(g.tot), w + ' totals line still works: ' + g.tot);
  if (w === 390) {
    const sent = await page.evaluate(async () => { const o = window.call; let got = null; window.call = async function (fn, ...a) { if (fn === 'boardSaveHoleScores') { got = a; return { ok: 1 }; } return o.apply(this, [fn, ...a]); };
      const el = document.getElementById('hs3'); el.value = '7'; el.dispatchEvent(new Event('input', { bubbles: true }));
      [...document.querySelectorAll('#skcard button')].find(b => /Save/.test(b.textContent)).click(); await new Promise(r => setTimeout(r, 600)); window.call = o; return got; });
    ok(sent && sent[1] && sent[1][0].holes.length === 18 && sent[1][0].holes[3] === '7', '390 Save & next sends 18 holes with the typed one');
  }
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ' no sideways scroll');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
