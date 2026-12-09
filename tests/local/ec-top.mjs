// Checks the My Event Center bbs-gv1 block (the short top of a group / 2-Man / trip / charity event page, the two-line
// 2-Man match rows and the Make groups label and note) with sample data.
// usage: node tests/local/ec-top.mjs <ec.html made by codec.mjs dec src/public/eventCenterApp.js> [folder for screenshots]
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
  const groups = await page.evaluate(() => [...document.querySelectorAll('#bbsGroups [data-o]')].map(e => e.getAttribute('data-o')));
  ok(groups.length === 5, w + ' five sample groups on the home screen');
  const long = [];
  for (const g of groups) {
    await page.goto('file://' + path.resolve(process.argv[2])); await page.waitForTimeout(1600);
    await page.click(`#bbsGroups [data-o="${g}"]`); await page.waitForTimeout(1300);
    const tabs = await page.evaluate(() => [...document.querySelectorAll('#bbsTabs button[data-tb]')].map(b => b.getAttribute('data-tb')));
    for (const t of tabs) {
      await page.click(`#bbsTabs button[data-tb="${t}"]`); await page.waitForTimeout(450);
      const s = await page.evaluate(() => ({ h: document.documentElement.scrollHeight, side: document.documentElement.scrollWidth <= innerWidth }));
      if (s.h > vh * 1.5 + 2 || !s.side) long.push(g + '/' + t + ' ' + (s.h / vh).toFixed(2) + (s.side ? '' : ' sideways'));
    }
    if (g === 'willett-one') {
      const top = await page.evaluate(() => { const vis = e => !!e && !!e.offsetParent, bk = document.getElementById('gvBk'), sel = document.getElementById('gvEv'), lb = sel.previousElementSibling, tb = document.getElementById('bbsTabs').getBoundingClientRect(), hd = document.querySelector('#bbsGV .hd').getBoundingClientRect(), br = bk.getBoundingClientRect();
        return { cls: document.body.classList.contains('bbs-gv1'), play: vis(document.getElementById('bbsPlay')), tabsEnd: Math.round(tb.bottom + scrollY), bw: br.width, bh: br.height, beside: br.right <= hd.left && Math.abs(br.top - hd.top) < 4, al: bk.getAttribute('aria-label'), sl: sel.getAttribute('aria-label'), lbh: lb.offsetHeight, lbt: lb.textContent, selH: sel.offsetHeight, selFs: parseFloat(getComputedStyle(sel).fontSize), oneRow: Math.abs(sel.getBoundingClientRect().top - tb.top) < 6, rows: new Set([...document.querySelectorAll('#bbsTabs button')].map(b => Math.round(b.getBoundingClientRect().top))).size, hdS: parseFloat(getComputedStyle(document.querySelector('#bbsGV .hd .s')).fontSize) }; });
      ok(top.cls && !top.play, w + ' group page: the Play a round bar is hidden');
      ok(top.beside && top.bw >= 44 && top.bh >= 44 && /My Event Center/.test(top.al || ''), w + ' ‹ is a ' + Math.round(top.bw) + ' x ' + Math.round(top.bh) + ' px button left of the name box, named "' + top.al + '"');
      ok(top.sl === 'Event' && top.lbh <= 1 && top.lbt === 'Event' && top.selH >= 44 && top.selFs >= 16 && top.hdS >= 16, w + ' Event drop-down: no label over it, named for screen readers, 44 px, 16 px text');
      ok(phone ? top.rows === 2 : (top.rows === 1 && top.oneRow), w + (phone ? ' tabs in two rows' : ' Event drop-down and the tabs share one line'));
      ok(top.tabsEnd <= (phone ? 335 : 225), w + ' cards start at ' + top.tabsEnd + ' px (was ' + (phone ? 499 : 474) + ')');
      await page.click('#bbsTabs button[data-tb="games"]'); await page.waitForTimeout(500);
      const m = await page.evaluate(() => { const f = document.querySelector('#bbsGV .cd.bbs-cx-open > .mt.gv1-m'), r = [...f.parentNode.querySelectorAll(':scope > .mt.gv1-m')].filter(e => e.offsetParent);
        return { n: r.length, h: Math.max(...r.map(x => x.offsetHeight)), no: f.querySelector('.gv1-no').textContent, res: f.querySelector('.gv1-r b').textContent, st: f.querySelector('.gv1-r span').textContent, kept: /Match 1 · 2 & 1 · final/.test(f.querySelector('.gv1-h').textContent), cols: new Set(r.map(x => Math.round(x.getBoundingClientRect().left))).size, small: [...f.querySelectorAll('*')].filter(e => e.offsetParent && !e.children.length && e.textContent.trim() && !e.classList.contains('gv1-h') && parseFloat(getComputedStyle(e).fontSize) < 16).length, card: f.parentNode.offsetHeight }; });
      ok(m.n === 8 && m.h <= 62 && m.no === '1' && m.res === '2 & 1' && m.st === 'final' && m.kept && !m.small, w + ' 2-Man Round 1: 8 two-line match rows (' + m.h + ' px, was 76): number, teams, result; 16 px text; card ' + m.card + ' px (was 746)');
      ok(m.cols === (phone ? 1 : 2), w + ' matches in ' + (phone ? 'one column' : 'two columns'));
      const h0 = await page.evaluate(() => { const f = document.querySelector('#bbsGV .mt.gv1-m'); f.querySelector(':scope > div:not(.gv1-r) > span').textContent = 'A sample player with a very long name / Another sample player with a very long name indeed and then some more'; return f.offsetHeight; });
      await page.click('#bbsGV .mt.gv1-m >> nth=0'); await page.waitForTimeout(120);
      ok(await page.evaluate(() => document.querySelector('#bbsGV .mt.gv1-m').offsetHeight) > h0, w + ' tapping a match shows long names in full');
      if (shots) await page.screenshot({ path: path.join(shots, 'top-2man-' + w + '.png'), fullPage: true });
      await page.click('#bbsTabs button[data-tb="groups"]'); await page.waitForTimeout(600);
      const g1 = await page.evaluate(() => { const d = document.getElementById('mgDay'), l = d.previousElementSibling, n = document.querySelector('#bbsMG > .mgn'); return { al: d.getAttribute('aria-label'), lh: l.offsetHeight, nh: n.offsetHeight, card: document.getElementById('bbsMG').offsetHeight }; });
      await page.click('#bbsMG > .mgn'); await page.waitForTimeout(120);
      const nh2 = await page.evaluate(() => document.querySelector('#bbsMG > .mgn').offsetHeight);
      ok(g1.al === 'Golf day' && g1.lh <= 1 && g1.nh <= 24 /* Kevin, Dec 8 2026: 16px words, one line is 22 px */ && (phone ? nh2 > g1.nh : nh2 >= g1.nh), w + ' Make groups: Golf day has no label over it; the note is one line and opens on a tap; card ' + g1.card + ' px (was ' + (phone ? 715 : 512) + ')');
      await page.click('#gvBk'); await page.waitForTimeout(700);
      const back = await page.evaluate(() => ({ gv: document.getElementById('bbsGV').style.display, cls: document.body.classList.contains('bbs-gv1'), tiles: !!(document.getElementById('bbsQk') || {}).offsetParent }));
      ok(back.gv !== 'block' && !back.cls && back.tiles, w + ' ‹ goes back to the home screen with its three gold tiles');
    }
    if (g === 'charity-one' && shots) await page.screenshot({ path: path.join(shots, 'top-charity-' + w + '.png') });
  }
  ok(!long.length, w + ' every tab of the five sample groups is 1.5 screens or less, no sideways scroll ' + long.join('; '));
  ok(!errs.length, w + ' no page errors ' + errs.join(';'));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'PASS');
process.exit(bad ? 1 : 0);
