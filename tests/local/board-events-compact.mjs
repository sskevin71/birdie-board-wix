// Checks the bbs-ev2 block: the /board Events list is short (one row per event on a phone, 6 showing, Past behind a bar).
// usage: node tests/local/board-events-compact.mjs <board.html made by codec.mjs dec>
import { open } from './harness.mjs';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const T = ms => page.waitForTimeout(ms);
  const vis = () => page.evaluate(() => [...document.querySelectorAll('#app .em-wrap')].filter(x => x.offsetParent).length);
  await page.evaluate(() => { go('events') }); await T(1800);
  const h = await page.evaluate(() => document.documentElement.scrollHeight / innerHeight);
  ok(h <= 1.5, w + ' Events list is ' + h.toFixed(2) + ' screens (1.5 or less)');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ' no sideways scroll');
  ok(await vis() === (w === 390 ? 5 : 6) && await page.evaluate(() => /^Show all 12 upcoming$/.test(document.querySelector('.ev2-more button').textContent)), w + ' 5 (phone) or 6 of 12 upcoming show, with "Show all 12 upcoming"');
  ok(await page.evaluate(() => [...document.querySelectorAll('#app .em-wrap')].filter(x => x.offsetParent).every(x => { const c = x.querySelector('.evcard').getBoundingClientRect(), b = x.querySelector('.em-evbtn').getBoundingClientRect(); return b.height >= 44 && b.width >= 44 && c.height >= 44 && /^Meeting minutes: Sample Event/.test(x.querySelector('.em-evbtn').getAttribute('aria-label')); })), w + ' every event keeps its own Meeting minutes button (44 px or more, named for a screen reader)');
  ok(await page.evaluate(() => { const x = document.querySelector('#app .em-wrap'), c = x.querySelector('.evcard').getBoundingClientRect(), b = x.querySelector('.em-evbtn').getBoundingClientRect(); return Math.abs(c.top - b.top) < 2 && b.left >= c.right - 2 && x.getBoundingClientRect().height <= 102 /* Kevin, Dec 8 2026: no text under 16px; limit raised for the bigger words */ && getComputedStyle(x.querySelector('.em-evbtn'), ':after').content.includes('Minutes'); }), w + ' the event and its Minutes button are one row');
  ok(await page.evaluate(() => { const b = document.querySelector('.ev2-bar'); return b && /^Past events \(3\)$/.test(b.textContent.trim()) && b.getAttribute('aria-expanded') === 'false' && ![...document.querySelectorAll('#app .evgrid')].pop().offsetParent; }), w + ' Past is a shut bar with its count');
  ok(await page.evaluate(() => { const l = [...document.querySelectorAll('#app .ly1-ln')]; return l.length === 2 && l.every(x => x.offsetParent && /^2026:/.test(x.textContent)); }), w + ' the last-year line still shows on the drafts');
  await page.click('.ev2-more button'); await T(200);
  ok(await vis() === 12 && !(await page.$('.ev2-more')), w + ' Show all shows the 12');
  await page.click('.ev2-bar'); await T(200);
  ok(await vis() === 15 && await page.evaluate(() => document.querySelector('.ev2-bar').getAttribute('aria-expanded') === 'true'), w + ' the Past bar opens (15 showing)');
  await page.evaluate(() => { go('events') }); await T(1500);
  ok(await vis() === 15, w + ' the choices are kept when the list is drawn again');
  await page.click('#app .em-wrap .evcard'); await T(1500);
  ok(await page.evaluate(() => !!document.getElementById('f_title')), w + ' tapping an event still opens its form');
  await page.evaluate(() => { go('events') }); await T(1500);
  const before = await page.evaluate(() => window.__calls.length);
  await page.click('#app .em-wrap .em-evbtn'); await T(1200);
  ok(await page.evaluate(n => window.__calls.slice(n).includes('boardEventMinutes'), before), w + ' tapping Minutes still opens that event\'s meeting page');
  await T(2000);
  ok(await page.evaluate(() => window.__calls.length) < 90, w + ' no redraw loop');
  ok(errs.filter(e => !/no mock/.test(e)).length === 0, w + ' no script errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL: ' + bad : 'PASS: board events compact');
process.exit(bad ? 1 : 0);
