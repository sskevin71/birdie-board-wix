// Checks the bbs-sk12-css block (B128, Dec 13 2026, run 1035): /board Skins check on a phone about 1.5 screens.
// Sample data only.
// usage: node tests/local/codec.mjs dec src/public/mgaBoardApp.js /tmp/board.html && node tests/local/board-sk12.mjs /tmp/board.html
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  await page.evaluate(() => go('skinsReview')); await page.waitForTimeout(1800);
  const s = await page.evaluate(() => {
    const q = x => document.querySelector(x), h = e => e ? Math.round(e.getBoundingClientRect().height) : 0;
    const send = q('#skSend .btn'), card = q('#app > .skwrap .skmain > .card');
    return { sc: document.documentElement.scrollHeight / innerHeight, side: document.documentElement.scrollWidth > innerWidth + 1,
      sendH: h(send), sendText: send && send.textContent.trim(), padTop: card ? getComputedStyle(card).paddingTop : '',
      rows: document.querySelectorAll('#app > .skwrap .skg tr, #app > .skwrap .skg [role=row]').length + document.querySelectorAll('#app > .skwrap .skg div').length,
      chips: document.querySelectorAll('#app > .skchips button').length };
  });
  if (w < 560) {
    ok(s.sc <= 1.5, w + ' Skins check ' + s.sc.toFixed(2) + ' screens (was 1.55)');
    ok(s.sendH >= 44, w + ' Send skin results ' + s.sendH + ' px tall');
    ok(s.padTop === '10px', w + ' flight card padding ' + s.padTop);
  } else {
    ok(s.padTop !== '10px', w + ' computer: card padding unchanged (' + s.padTop + ')');
  }
  ok(/Send skin results/.test(s.sendText || ''), w + ' Send skin results button there');
  ok(s.rows > 0 && s.chips >= 3, w + ' flight table and flight buttons there');
  ok(!s.side, w + ' no sideways scroll');
  ok(errs.filter(e => !/no mock/.test(e)).length === 0, w + ' no script errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL: ' + bad : 'PASS: Skins check fits about 1.5 phone screens');
process.exit(bad ? 1 : 0);
