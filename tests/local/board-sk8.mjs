// Checks the bbs-sk8 block (B128, Dec 9 2026): /board Skins check, Scorecards card a tap-to-open bar on a phone. Sample data only.
// usage: node tests/local/codec.mjs dec src/public/mgaBoardApp.js /tmp/board.html && node tests/local/board-sk8.mjs /tmp/board.html
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const look = () => { const c = document.querySelector('.skwrap .skpics'), h = c && c.querySelector(':scope > b');
  const kids = c ? [...c.children].filter(x => x !== h) : [];
  return { mark: c && c.getAttribute('data-sk8'), head: h && h.textContent, role: h && h.getAttribute('role'), exp: h && h.getAttribute('aria-expanded'), hh: h ? h.getBoundingClientRect().height : 0,
    shown: kids.filter(x => x.getBoundingClientRect().height > 0).length, kids: kids.length, txt: c ? c.textContent : '',
    sc: document.documentElement.scrollHeight / innerHeight, side: document.documentElement.scrollWidth > innerWidth + 1 }; };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  await page.evaluate(() => go('skinsReview')); await page.waitForTimeout(2000);
  let s = await page.evaluate(look);
  ok(/^Scorecards · \d+$/.test(s.head) && s.role === 'button', w + ' heading "' + s.head + '" is a button');
  ok(/Adams, A\./.test(s.txt), w + ' card lines still in the page');
  if (w < 560) {
    ok(s.mark === 's' && s.exp === 'false' && s.shown === 0 && s.hh >= 44, w + ' starts shut, 44 px bar (' + Math.round(s.hh) + ' px)');
    ok(s.sc <= 1.75, w + ' Skins check ' + s.sc.toFixed(2) + ' screens (was 1.77)');
    await page.click('.skwrap .skpics > b'); await page.waitForTimeout(200);
    s = await page.evaluate(look); ok(s.mark === 'o' && s.exp === 'true' && s.shown === s.kids, w + ' a tap opens it (' + s.shown + ' lines)');
    await page.evaluate(() => { const b = [...document.querySelectorAll('.skchips button')].find(x => /Flight 2/.test(x.textContent)); if (b) b.click(); }); await page.waitForTimeout(1500);
    s = await page.evaluate(look); ok(s.mark === 'o', w + ' stays open on another flight');
    await page.focus('.skwrap .skpics > b'); await page.keyboard.press('Enter'); await page.waitForTimeout(200);
    s = await page.evaluate(look); ok(s.mark === 's', w + ' Enter shuts it');
  } else ok(s.shown === s.kids, w + ' computer: every card line shows as before');
  ok(!s.side, w + ' no sideways scroll');
  ok(errs.filter(e => !/no mock/.test(e)).length === 0, w + ' no script errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL: ' + bad : 'PASS: Skins check Scorecards bar');
process.exit(bad ? 1 : 0);
