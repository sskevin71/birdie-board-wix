// Checks the bbs-sk10 block (B128, Dec 9 2026, run 1636): /board skins card on a phone, one-line header and a
// '📷 Card' button in it instead of the 'Show his card' row. Sample data only.
// usage: node tests/local/codec.mjs dec src/public/mgaBoardApp.js /tmp/board.html && node tests/local/board-sk10.mjs /tmp/board.html
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  await page.evaluate(() => go('skins', 'en0')); await page.waitForTimeout(1800);
  const s = await page.evaluate(() => {
    const card = document.querySelector('#skcard > .card'), r = el => el ? el.getBoundingClientRect() : null;
    const px = card && card.querySelector('.sk10-b'), lab = card && card.querySelector('.skin-in'), nm = card && card.querySelector(':scope > b');
    const orig = [...document.querySelectorAll('#skcard > div > button')].find(b => /skPhoto/.test(b.getAttribute('onclick') || ''));
    const vis = el => !!el && getComputedStyle(el).display !== 'none' && r(el).height > 0;
    return { px: !!px, pxVis: vis(px), pxLabel: px && px.getAttribute('aria-label'), pxH: px ? r(px).height : 0, origVis: vis(orig), origText: orig && orig.textContent.trim(),
      labH: lab ? r(lab).height : 0, sameLine: px && nm ? Math.abs((r(px).top + r(px).bottom) / 2 - (r(nm).top + r(nm).bottom) / 2) < 8 : false,
      head: nm && card.querySelector('.sk5-g') ? r(card.querySelector('.sk5-g')).top - r(card).top : 0,
      tick: lab && lab.querySelector('input') ? r(lab.querySelector('input')).height : 0,
      sc: document.documentElement.scrollHeight / innerHeight, side: document.documentElement.scrollWidth > innerWidth + 1, tot: (document.getElementById('sktot') || {}).textContent || '' };
  });
  ok(/Show his card/.test(s.origText || ''), w + ' the original Show his card button is still in the page');
  if (w < 560) {
    ok(s.px && s.pxVis && s.pxLabel === 'Show his card', w + ' 📷 Card button shows, full name kept for screen readers');
    ok(s.pxH >= 44 && s.labH >= 44, w + ' taps 44 px or more (Card ' + Math.round(s.pxH) + ', Skins ' + Math.round(s.labH) + ')');
    ok(s.sameLine, w + ' Card sits on the name line');
    ok(!s.origVis, w + ' the old Show his card row is hidden on a phone');
    ok(s.tick <= 24, w + ' Skins tick box ' + Math.round(s.tick) + ' px');
    ok(s.head <= 80, w + ' header ' + Math.round(s.head) + ' px above the holes (was 91)');
    ok(s.sc <= 1.62, w + ' skins card ' + s.sc.toFixed(2) + ' screens (was 1.68)');
    await page.click('#skcard .sk10-b'); await page.waitForTimeout(800);
    const a = await page.evaluate(() => ({ out: ((document.querySelector('#skcard .skph') || {}).textContent || ''), px: (document.querySelector('#skcard .sk10-b') || {}).hidden }));
    ok(/Group 1A/.test(a.out), w + ' tapping Card opens the card photo under the card (' + a.out.slice(0, 40) + ')');
    ok(a.px === true, w + ' Card button goes once the photo is shown');
  } else {
    ok(!s.pxVis && s.origVis, w + ' computer: Show his card unchanged, no Card button');
  }
  ok(/Out \d+/.test(s.tot), w + ' totals line still works');
  ok(!s.side, w + ' no sideways scroll');
  ok(errs.filter(e => !/no mock/.test(e)).length === 0, w + ' no script errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL: ' + bad : 'PASS: skins card header and Card button on a phone');
process.exit(bad ? 1 : 0);
