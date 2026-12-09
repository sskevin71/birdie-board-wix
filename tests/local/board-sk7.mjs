// Checks the bbs-sk7 block (B128, Dec 9 2026): /board skins card hole labels one line on a phone. Sample data only.
// usage: node tests/local/codec.mjs dec src/public/mgaBoardApp.js /tmp/board.html && node tests/local/board-sk7.mjs /tmp/board.html
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  await page.evaluate(() => go('skins', 'en0')); await page.waitForTimeout(1800);
  const s = await page.evaluate(() => {
    const labs = [...document.querySelectorAll('#skcard .hgrid label')];
    return { n: labs.length, h: labs.map(l => l.getBoundingClientRect().height), sp: labs.map(l => { const sp = l.querySelector('span'); return sp ? sp.getBoundingClientRect().height : 0; }),
      mark: labs.map(l => (l.querySelector('span') || {}).getAttribute ? l.querySelector('span').getAttribute('data-sk7') : null), words: labs.map(l => l.textContent.replace(/\s+/g, ' ').trim()),
      title: labs[9] && labs[9].title, after: labs[9] ? getComputedStyle(labs[9].querySelector('span'), '::after').content : '',
      sc: document.documentElement.scrollHeight / innerHeight, side: document.documentElement.scrollWidth > innerWidth + 1, tot: (document.getElementById('sktot') || {}).textContent || '' };
  });
  ok(s.n === 18 && s.mark.every(m => /^p\d$/.test(m || '')), w + ' every hole label marked with its par (' + s.mark.slice(0, 3).join(',') + '…)');
  ok(s.words.every(t => /par \d/.test(t)), w + ' the words "par N" stay in the page');
  ok(s.title === 'Hole 10, par ' + s.mark[9].slice(1), w + ' hole 10 label title: ' + s.title);
  if (w < 560) {
    ok(Math.max(...s.sp) <= 26, w + ' every hole label one line (tallest ' + Math.round(Math.max(...s.sp)) + ' px)');
    ok(Math.max(...s.h) - Math.min(...s.h) < 2, w + ' holes 1-18 same height (' + Math.round(Math.min(...s.h)) + '-' + Math.round(Math.max(...s.h)) + ' px)');
    ok(/p\d/.test(s.after), w + ' label shows ' + s.after);
    ok(s.sc <= 1.7, w + ' skins card ' + s.sc.toFixed(2) + ' screens (was 1.72)');
  } else ok(s.after === 'none' || s.after === 'normal', w + ' computer: labels unchanged (' + s.after + ')');
  ok(/Out \d+/.test(s.tot), w + ' totals line still works');
  ok(!s.side, w + ' no sideways scroll');
  ok(errs.filter(e => !/no mock/.test(e)).length === 0, w + ' no script errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL: ' + bad : 'PASS: skins card hole labels on a phone');
process.exit(bad ? 1 : 0);
