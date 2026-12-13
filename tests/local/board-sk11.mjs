// Checks the bbs-sk11-css block (B128, Dec 13 2026, run 1035): /board skins card screen on a phone about 1.5 screens.
// Sample data only.
// usage: node tests/local/codec.mjs dec src/public/mgaBoardApp.js /tmp/board.html && node tests/local/board-sk11.mjs /tmp/board.html
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  await page.evaluate(() => go('skins', 'en0')); await page.waitForTimeout(1800);
  const s = await page.evaluate(() => {
    const q = x => document.querySelector(x), h = e => e ? Math.round(e.getBoundingClientRect().height) : 0;
    const pb = q('#skPrintBtn > button'), lab = q('#skPrintBtn > label');
    const taps = [...document.querySelectorAll('#skcard > .card > .row .btn, #app > .row > .btn.big, #app > .card.bd1-c > .bd1-h')].filter(e => h(e) > 0).map(h);
    return { sc: document.documentElement.scrollHeight / innerHeight, side: document.documentElement.scrollWidth > innerWidth + 1,
      pbText: pb && pb.textContent.trim(), pbAfter: pb && getComputedStyle(pb, '::after').content, pbH: h(pb), sameRow: pb && lab ? Math.abs(pb.getBoundingClientRect().top - lab.getBoundingClientRect().top) < 30 : false,
      info: h(q('#app > .card.bbs-evinfo')), taps, holes: document.querySelectorAll('#skcard input[id^=hs]').length, tot: (q('#sktot') || {}).textContent || '' };
  });
  if (w < 560) {
    ok(s.sc <= 1.5, w + ' skins card screen ' + s.sc.toFixed(2) + ' screens (was 1.59)');
    ok(/Print skins results \/ save PDF/.test(s.pbText || '') && /Print \/ save PDF/.test(s.pbAfter || ''), w + ' print button shows Print / save PDF, keeps its full words');
    ok(s.pbH >= 44 && s.pbH <= 52 && s.sameRow, w + ' print button one line (' + s.pbH + ' px) beside Include scorecards');
    ok(s.info > 0 && s.info <= 50, w + ' event facts line ' + s.info + ' px (was 67)');
    ok(s.taps.length >= 4 && s.taps.every(x => x >= 44), w + ' taps 44 px or more (' + s.taps.join(',') + ')');
  } else {
    ok(!/Print \/ save PDF/.test(s.pbAfter || ''), w + ' computer: print button words unchanged');
  }
  ok(s.holes === 18, w + ' 18 hole boxes on the card');
  ok(/Out \d+/.test(s.tot), w + ' totals line still works');
  ok(!s.side, w + ' no sideways scroll');
  ok(errs.filter(e => !/no mock/.test(e)).length === 0, w + ' no script errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL: ' + bad : 'PASS: skins card screen fits about 1.5 phone screens');
process.exit(bad ? 1 : 0);
