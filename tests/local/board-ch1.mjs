// Checks the bbs-bc1 block (B128, Dec 6 2026): /board Board chat thread list: each thread two lines (name, count, date; last message
// cut to one line), bbs-compact's Show all still hides the rest, a thread still opens. usage: node tests/local/board-ch1.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  await page.evaluate(() => go('chat')); await page.waitForTimeout(2500);
  const s = await page.evaluate(() => { const t = [...document.querySelectorAll('#app > a.card.thread')], v = t.filter(x => x.offsetParent);
    return { n: t.length, v: v.length, hs: v.map(x => x.offsetHeight), names: v.every(x => x.querySelector('b').textContent.length > 0), dates: v.every(x => { const d = x.lastElementChild.getBoundingClientRect(), b = x.querySelector('b').getBoundingClientRect(); return Math.abs(d.top - b.top) < 12 && d.right <= innerWidth; }), sc: document.documentElement.scrollHeight / innerHeight, sw: document.documentElement.scrollWidth <= innerWidth }; });
  ok(s.n === 10 && s.v === 6, w + ' 10 threads, 6 showing with bbs-compact\'s Show all (' + s.v + ')');
  ok(s.hs.every(h => h <= 76) && s.names && s.dates, w + ' each thread is two lines, date beside the name (' + s.hs.join(',') + ' px, was 121)');
  ok(s.sw && s.sc <= 1.45, w + ' ' + s.sc.toFixed(2) + ' screens (was 1.71 at 390), no sideways scroll');
  await page.evaluate(() => document.querySelector('#app > .bbs-cx-bar button').click()); await page.waitForTimeout(300);
  ok(await page.evaluate(() => [...document.querySelectorAll('#app > a.card.thread')].filter(x => x.offsetParent).length === 10), w + ' Show all shows all 10');
  await page.evaluate(() => document.querySelector('#app > a.card.thread').click()); await page.waitForTimeout(1500);
  ok(await page.evaluate(() => S.cur === 'chat' && !document.querySelector('#app > a.card.thread')), w + ' tapping a thread opens it');
  ok(errs.filter(e => !/no mock/.test(e)).length === 0, w + ' no script errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL: ' + bad : 'PASS: board chat list');
process.exit(bad ? 1 : 0);
