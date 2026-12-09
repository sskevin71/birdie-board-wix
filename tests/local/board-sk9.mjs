// Checks the bbs-sk9 block (B128, Dec 9 2026): /board Skins check, Payouts card a tap-to-open bar on a phone. Sample data only.
// usage: node tests/local/codec.mjs dec src/public/mgaBoardApp.js /tmp/board.html && node tests/local/board-sk9.mjs /tmp/board.html
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const look = () => { const c = document.querySelector('.skwrap .skmain > .card[data-sk9]'), h = c && c.querySelector(':scope > b'), t = c && c.querySelector('table.skt');
  return { mark: c && c.getAttribute('data-sk9'), head: h && h.textContent, role: h && h.getAttribute('role'), exp: h && h.getAttribute('aria-expanded'), hh: h ? h.getBoundingClientRect().height : 0,
    th: t ? t.getBoundingClientRect().height : 0, txt: c ? c.textContent : '', n: t ? [...t.querySelectorAll('tr')].filter(r => r.querySelector('td')).length : 0,
    send: !!document.querySelector('#skSend button'), sc: document.documentElement.scrollHeight / innerHeight, side: document.documentElement.scrollWidth > innerWidth + 1 }; };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  await page.evaluate(() => go('skinsReview')); await page.waitForTimeout(2000);
  let s = await page.evaluate(look);
  ok(/^Payouts — Flight 1 · \d+ won$/.test(s.head || '') && s.role === 'button' && s.n > 0 && s.head.endsWith(s.n + ' won'), w + ' heading "' + s.head + '" is a button with the winner count');
  ok(/Adams, A\./.test(s.txt) && /\$16\.65/.test(s.txt), w + ' payout lines and amounts unchanged in the page');
  ok(s.send, w + ' Send skin results button still there');
  if (w < 560) {
    ok(s.mark === 's' && s.exp === 'false' && s.th === 0 && s.hh >= 44, w + ' starts shut, 44 px bar (' + Math.round(s.hh) + ' px)');
    ok(s.sc <= 1.6, w + ' Skins check ' + s.sc.toFixed(2) + ' screens (was 1.73)');
    await page.click('.skwrap .skmain > .card[data-sk9] > b'); await page.waitForTimeout(200);
    s = await page.evaluate(look); ok(s.mark === 'o' && s.exp === 'true' && s.th > 0, w + ' a tap opens it');
    await page.evaluate(() => { const b = [...document.querySelectorAll('.skchips button')].find(x => /Flight 2/.test(x.textContent)); if (b) b.click(); }); await page.waitForTimeout(1500);
    s = await page.evaluate(look); ok(s.mark === 'o' && /Flight 2/.test(s.head || ''), w + ' stays open on another flight ("' + s.head + '")');
    await page.focus('.skwrap .skmain > .card[data-sk9] > b'); await page.keyboard.press('Enter'); await page.waitForTimeout(200);
    s = await page.evaluate(look); ok(s.mark === 's', w + ' Enter shuts it');
  } else ok(s.th > 0, w + ' computer: payouts table shows as before');
  ok(!s.side, w + ' no sideways scroll');
  ok(errs.filter(e => !/no mock/.test(e)).length === 0, w + ' no script errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL: ' + bad : 'PASS: Skins check Payouts bar');
process.exit(bad ? 1 : 0);
