// Kevin, Dec 13 2026: /board Edit event, every page of the event as a button. Block bbs-evnav (evnav-block.html, apply name evnav, then btn-apply.mjs).
// usage: node tests/local/board-evnav.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const WANT = [['Field', 'field'], ['Flights', 'flights'], ['Scorecards', 'cards'], ['Scores & Results', 'scores'], ['Skins', 'skins'], ['Current results', 'curres'], ['Minutes', 'evmin'], ['Sign-up stats', 'sustats'], ['News', 'news']];
for (const w of [390, 1280]) {
  const { browser, page } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.waitForTimeout(1500);
  const ev = await page.evaluate(() => ({ first: S.events[0]._id, second: S.events[1]._id }));
  const openEv = async () => { await page.evaluate(id => go('events', id), ev.second); await page.waitForTimeout(2800); };
  await openEv();
  const s = await page.evaluate(() => { const b = [...document.querySelectorAll('#app .evnav .btn')], h = [...document.querySelectorAll('#app h2')].find(x => /Edit event/.test(x.textContent)), nav = document.querySelector('#app .evnav'), save = document.querySelector('#app button[onclick^="saveEvent("]');
    return { n: document.querySelectorAll('#app .evnav').length, labels: b.map(x => x.textContent.replace(/\s+/g, ' ').trim()), low: b.filter(x => x.offsetHeight < 44 || parseFloat(getComputedStyle(x).fontSize) < 16).length, clip: b.filter(x => x.scrollWidth > x.clientWidth + 1).length, under: nav && h && nav.getBoundingClientRect().top >= h.getBoundingClientRect().top && nav.getBoundingClientRect().bottom <= save.getBoundingClientRect().top + 1, side: document.documentElement.scrollWidth <= innerWidth }; });
  ok(s.n === 1 && s.labels.join('|') === WANT.map(x => x[0]).join('|'), w + ' Edit event has one row of pages, in order: ' + s.labels.join(', '));
  ok(s.under && !s.low && !s.clip && s.side, w + ' it sits under the heading, above Save; 44 px and 16 px or more; nothing cut off; no sideways scroll');
  for (let i = 0; i < WANT.length; i++) {
    if (i) await openEv();
    await page.click('#app .evnav .btn:nth-child(' + (i + 1) + ')'); await page.waitForTimeout(2200);
    const r = await page.evaluate(() => ({ cur: S.cur, ev: S.ev }));
    ok(r.cur === WANT[i][1] && r.ev === ev.second, w + ' ' + WANT[i][0] + ' opens ' + WANT[i][1] + ' for the event being edited (' + r.cur + ')');
  }
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
