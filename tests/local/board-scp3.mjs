// Checks the bbs-scp3-css block (B128, Dec 13 2026, run 1235): /board Scores & results → Preview results on a phone about
// 1.5 screens. Sample data only.
// usage: node tests/local/codec.mjs dec src/public/mgaBoardApp.js /tmp/board.html && node tests/local/board-scp3.mjs /tmp/board.html
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  await page.waitForTimeout(2500);
  await page.evaluate(() => go('scores').then(() => preview())); await page.waitForTimeout(1800);
  const s = await page.evaluate(() => { const cards = [...document.querySelectorAll('#pv>.scp1-pv')], on = document.querySelector('#pv>.scp1-pv.scp1-on');
    return { sc: document.documentElement.scrollHeight / innerHeight, side: document.documentElement.scrollWidth > innerWidth + 1, n: cards.length,
      shutH: Math.min(...cards.filter(c => c !== on).map(c => c.querySelector('.scp1-h').getBoundingClientRect().height)),
      padTop: on ? getComputedStyle(on).paddingTop : '', rows: on ? on.querySelectorAll('table tr').length : 0,
      pub: [...document.querySelectorAll('#pv .btn')].some(b => /Publish results/.test(b.textContent)) }; });
  ok(s.n >= 2 && s.rows > 1, w + ' flight cards there, the open one with its results table');
  ok(s.pub, w + ' Publish results there');
  if (w < 560) {
    ok(s.sc <= 1.5, w + ' Preview results ' + s.sc.toFixed(2) + ' screens (was 1.51)');
    ok(s.padTop === '10px', w + ' open flight card padding ' + s.padTop);
    ok(s.shutH >= 44, w + ' shut flight bars ' + Math.round(s.shutH) + ' px to tap');
  } else ok(s.padTop !== '10px', w + ' computer: card padding unchanged (' + s.padTop + ')');
  ok(!s.side, w + ' no sideways scroll');
  ok(errs.filter(e => !/no mock/.test(e)).length === 0, w + ' no script errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL: ' + bad : 'PASS: Preview results fits about 1.5 phone screens');
process.exit(bad ? 1 : 0);
