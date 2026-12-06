// B128 (Dec 6 2026, run 1036): /board Record / Edit minutes: Record panel shorter (heading for screen readers, empty lines
// take no room, tip only while recording or after), notes label one line until the box has the cursor.
// usage: node tests/local/board-mn2.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const T = ms => new Promise(r => setTimeout(r, ms));
for (const w of [390, 1280]) {
  const { browser, page } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  for (const [arg, was, max] of [["'min0'", w < 560 ? 1.82 : 1.65, w < 560 ? 1.68 : 1.55], ["''", w < 560 ? 1.62 : 1.57, w < 560 ? 1.5 : 1.48]]) {
    await page.evaluate(new Function('return go("minutes",' + arg + ')')); await T(2500);
    const s = await page.evaluate(() => { const r = document.getElementById('bbsRec'), h = r.querySelector(':scope > h3'), l = document.querySelector('#app .card.mn1 > label');
      return { rec: r.offsetHeight, h3: h.offsetHeight <= 1 && /Record/.test(h.textContent), tip: document.getElementById('bbsRecTip').offsetHeight, btn: !!r.querySelector('.bbs-rec-btn') && r.querySelector('.bbs-rec-btn').offsetHeight >= 44,
        lab: l.offsetHeight, scr: document.documentElement.scrollHeight / innerHeight }; });
    ok(s.h3 && s.tip === 0 && s.btn, w + ' ' + arg + ' Record panel: heading for screen readers, no tip before recording, Record button there (' + s.rec + ' px)');
    ok(s.lab <= 26, w + ' ' + arg + ' notes label one line (' + s.lab + ' px)');
    ok(s.scr <= max, w + ' ' + arg + ' ' + s.scr.toFixed(2) + ' screens (was ' + was + ')');
  }
  await page.focus('#mn_notes'); await T(300);
  ok(await page.evaluate(() => document.querySelector('#app .card.mn1 > label').offsetHeight > 26 || innerWidth > 1000), w + ' label reads in full while the notes box has the cursor');
  await page.evaluate(() => { document.getElementById('bbsRecTime').style.display = ''; document.getElementById('bbsRecLive').textContent = '… hello'; }); await T(200);
  const r = await page.evaluate(() => [document.getElementById('bbsRecTip').offsetHeight, document.getElementById('bbsRecLive').offsetHeight]);
  ok(r[0] > 0 && r[1] > 0, w + ' while recording the tip and live words show (' + r.join(' / ') + ')');
  await page.evaluate(() => { document.getElementById('bbsRecTime').style.display = 'none'; document.getElementById('bbsRecLive').textContent = ''; document.getElementById('bbsRecTip').innerHTML = '<b>Done.</b> Read through the notes'; }); await T(200);
  ok(await page.evaluate(() => document.getElementById('bbsRecTip').offsetHeight > 0 && document.getElementById('bbsRecLive').offsetHeight === 0), w + ' after recording the Done tip shows');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ' no sideways scroll');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
