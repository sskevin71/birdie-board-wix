// B128 (Dec 6 2026, run 0636): /board Board chat thread: 5+ messages scroll inside a box with the newest in view; the
// reply box and Send reply stay on the first screen; the thread list is unchanged.
// usage: node tests/local/board-bc2.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.evaluate(() => go('chat')); await page.waitForTimeout(2000);
  ok(await page.evaluate(() => !document.querySelector('#bubbles[data-bc2]')), w + ' thread list: no box');
  await page.evaluate(() => go('chat', 'm2')); await page.waitForTimeout(2500);
  const s = await page.evaluate(() => { const b = document.getElementById('bubbles'); const last = b.lastElementChild.getBoundingClientRect(), box = b.getBoundingClientRect(), r = document.getElementById('c_reply').getBoundingClientRect();
    return { on: b.hasAttribute('data-bc2'), n: b.children.length, h: b.offsetHeight, sh: b.scrollHeight, lastIn: last.bottom <= box.bottom + 2 && last.top >= box.top - 2, replyBottom: r.bottom + scrollY, scr: document.documentElement.scrollHeight / innerHeight }; });
  ok(s.on && s.h <= 340 && s.sh > s.h, w + ' ' + s.n + ' messages scroll inside a ' + s.h + ' px box');
  ok(s.lastIn, w + ' the newest message is in view');
  ok(s.replyBottom < (w < 560 ? 844 : 800) + 80, w + ' the reply box is on (about) the first screen (' + Math.round(s.replyBottom) + ' px)');
  if (w < 560) ok(s.scr <= 1.5, w + ' chat thread ' + s.scr.toFixed(2) + ' screens (was 1.77)');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ' no sideways scroll');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
