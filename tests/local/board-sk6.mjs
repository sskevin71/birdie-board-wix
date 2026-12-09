// B128 (Dec 6 2026, run 1836): /board Skins check on a phone (block bbs-sk6). Flight heading and pot line one line (tap to
// read), Payouts rows tighter, the Send card's title read out only (the button says it), flight chips one line at 16 px.
// On a computer as before.
// usage: node tests/local/board-sk6.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const look = () => { const a = document.getElementById('app'); const c = a.querySelector('.skwrap .skmain > .card'); const b = c && c.firstElementChild;
  const send = document.getElementById('skSend'), sh = send && send.querySelector(':scope > b');
  const chips = [...a.querySelectorAll(':scope > .skchips > button')];
  const rows = [...a.querySelectorAll('.skwrap .skt tr')].map(r => r.getBoundingClientRect().height);
  return { head: b && b.textContent.replace(/\s+/g, ' ').trim(), headH: b ? b.getBoundingClientRect().height : 0, potIn: !!(b && b.querySelector('span.muted')), mark: b && b.getAttribute('data-sk6'),
    sendT: sh ? sh.getBoundingClientRect().width : -1, sendBtn: send ? [...send.querySelectorAll('button')].map(x => x.textContent.trim()).join('|') : '',
    chipH: Math.max(...chips.map(x => x.getBoundingClientRect().height)), chipFs: chips.length ? getComputedStyle(chips[0]).fontSize : '', rowMax: Math.max(...rows),
    scr: document.documentElement.scrollHeight / innerHeight, sw: document.documentElement.scrollWidth <= innerWidth + 1 }; };
for (const w of [360, 390, 1280]) {
  const { browser, page } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.evaluate(() => go('skinsReview')); await page.waitForTimeout(2000);
  let s = await page.evaluate(look);
  ok(/^Flight 1 .*Pot \$40\.00.*4 in skins/.test(s.head) && s.potIn, w + ' flight heading keeps all its words: ' + s.head);
  ok(/Send skin results/.test(s.sendBtn), w + ' Send skin results button is there');
  if (w < 560) {
    ok(s.headH < 34, w + ' flight heading one line (' + Math.round(s.headH) + ' px)');
    await page.evaluate(() => document.querySelector('.skwrap .skmain > .card > b[data-sk6]').click()); await page.waitForTimeout(300);
    const o = await page.evaluate(look); ok(o.mark === 'o' && o.headH > s.headH, w + ' tap opens the heading (' + Math.round(o.headH) + ' px)');
    ok(s.sendT <= 1, w + ' Send card title read out only (the button says it)');
    ok(s.chipH <= (w < 380 ? 56 : 50) && s.chipFs === '16px', w + ' flight chips 16 px, one line at 390 (' + Math.round(s.chipH) + ' px)');
    ok(s.rowMax <= 36, w + ' Payouts rows ' + Math.round(s.rowMax) + ' px');
    if (w === 390) ok(s.scr <= 1.8 /* Kevin, Dec 8 2026: no text under 16px; limit raised for the bigger words */, '390 Skins check ' + s.scr.toFixed(2) + ' screens (was 1.81)');
    await page.evaluate(() => go('skinsReview', '2')); await page.waitForTimeout(1500);
    const f2 = await page.evaluate(look); ok(/^Flight 2/.test(f2.head) && f2.potIn && f2.headH < 34, w + ' Flight 2 heading one line too');
  } else {
    ok(s.sendT > 20 && s.chipFs === '18px', w + ' computer: Send title shows, chips as before');
  }
  ok(s.sw, w + ' no sideways scroll');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
