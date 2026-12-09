// Checks the My Event Center bbs-cl1 block (the owner's Clients screens: client icon tiles; a client's cards as bars
// that open one at a time; long lists cut to 6 with "Show all") with sample data.
// usage: node tests/local/ec-clients.mjs <ec.html made by codec.mjs dec src/public/eventCenterApp.js>
import { open } from './harness.mjs';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'ec-mocks.js'), w);
  const vh = w < 700 ? 844 : 800, phone = w < 700;
  await page.waitForTimeout(1200);
  ok(!(await page.$('#bbsClT')), w + ' not the owner: no Clients tile');
  await page.evaluate(() => postMessage({ bb: 1, type: 'data', ok: true, data: Object.assign({}, window.__HOME, { ownerInfo: { name: 'Sample Owner' } }) }, '*')); await page.waitForTimeout(900);
  const size = () => page.evaluate(() => ({ h: document.documentElement.scrollHeight, side: document.documentElement.scrollWidth <= innerWidth }));
  const fits = async (max, was, name) => { const s = await size(); ok(s.h <= vh * max && s.side, w + ' ' + name + ': ' + (s.h / vh).toFixed(2) + ' screens, no sideways scroll (was ' + was + ')'); };
  await page.click('#bbsClT'); await page.waitForTimeout(900);
  let s = await page.evaluate(() => { const t = [...document.querySelectorAll('#bbsCL .grid > .cd')], r = e => e.getBoundingClientRect(), vis = e => !!e.offsetParent;
    return { n: t.length, row: t.filter(x => Math.abs(r(x).top - r(t[0]).top) < 4).length, badge: t.map(x => (x.querySelector(':scope > .c1-b') || {}).textContent).slice(0, 3).join(','), btn: t.filter(x => vis(x.querySelector('button[data-go]'))).length, has: t.every(x => x.querySelector('button[data-go]')),
      warn: [...document.querySelectorAll('#bbsCL .grid .st')].filter(vis).map(x => x.textContent).join(','), small: [...document.querySelectorAll('#bbsCL h4, #bbsCL .c1-b, #bbsCL .sm')].filter(e => vis(e) && parseFloat(getComputedStyle(e).fontSize) < 16).length, low: t.filter(x => x.offsetHeight < 44).length, play: vis(document.getElementById('bbsPlay')) }; });
  ok(s.n === 12 && s.row === (phone ? 3 : 6) && s.badge === '3 events,1 event,5 events', w + ' Clients: 12 icon tiles, ' + s.row + ' across, the number of events on each');
  ok(s.btn === 0 && s.has && s.warn === 'paused' && !s.small && !s.low && !s.play, w + ' Clients: the Open client buttons are on the page but not shown; only a status that is not active shows; 16 px text');
  await fits(phone ? 1.55 : 1.2, phone ? '4.46' : '2.21', 'Clients');
  await page.click('#bbsCL .grid > .cd >> nth=0 >> h4'); await page.waitForTimeout(900);
  const cq = () => page.evaluate(() => { const vis = e => !!e && !!e.offsetParent, c = [...document.querySelectorAll('#bbsCL > .cd')];
    return { h2: (document.querySelector('#bbsCL h2') || {}).textContent, bars: c.map(x => x.querySelector('h3').textContent.replace(/\s+/g, ' ').trim() + (x.classList.contains('c1-shut') ? '' : '*')).join('|'), li: [...document.querySelectorAll('#bbsCL .li')].filter(vis).length, more: [...document.querySelectorAll('#bbsCL .c1-all')].filter(vis).map(b => b.textContent).join(','), q: vis(document.getElementById('bbsClQ')) }; });
  s = await cq();
  ok(s.h2 === 'Sample Country Club MGA', w + ' a tile opens its client');
  ok(/^📄 Pages\*\|✅ Board sign-in check7 of 8 ready\|📅 Events \(14\)\|👥 Members \(130\)$/.test(s.bars) && s.li === 0, w + ' client: four bars with counts, Pages open (' + s.bars + ')');
  await fits(1.45, phone ? '16.2' : '10.7', 'a client');
  await page.click('#bbsCL > .cd >> nth=3 >> h3'); await page.waitForTimeout(250); s = await cq();
  ok(/Pages\|/.test(s.bars) && /Members \(130\)\*$/.test(s.bars) && s.li === 6 && s.more === 'Show all 60' && s.q, w + ' client: tapping Members opens it alone: 6 people, "Show all 60", the search box');
  await fits(phone ? 2.15 /* Kevin, Dec 8 2026: no text under 16px; limit raised for the bigger words */ : 1.75, phone ? '16.2' : '10.7', 'a client with Members open');
  ok(await page.evaluate(() => { const l = [...document.querySelectorAll('#bbsCL .li')].filter(e => e.offsetParent), b = l[1].querySelector('button'), d = l[1].firstElementChild; return b.getBoundingClientRect().left >= d.getBoundingClientRect().right - 1 && b.offsetHeight >= 44 && document.documentElement.scrollWidth <= innerWidth; }), w + ' client: View as sits to the right of the name, 44 px');
  await page.fill('#bbsClQ', 'Person 12'); await page.waitForTimeout(400); s = await cq();
  ok(s.li === 11 && !s.more && /Members \(130\)\*$/.test(s.bars) && await page.evaluate(() => document.activeElement.id === 'bbsClQ'), w + ' client: typing a name shows every match (' + s.li + '), the card stays open and the box keeps the cursor');
  await page.fill('#bbsClQ', ''); await page.waitForTimeout(400); await page.click('#bbsCL .cd:not(.c1-shut) .c1-all'); await page.waitForTimeout(250); s = await cq();
  ok(s.li === 60 && !s.more, w + ' client: Show all shows the 60 the screen lists');
  await page.click('#bbsCL > .cd >> nth=1 >> h3'); await page.waitForTimeout(250); s = await cq();
  ok(/Board sign-in check7 of 8 ready\*/.test(s.bars) && s.li === 8, w + ' client: Board sign-in check opens with its 8 people');
  await page.click('#bbsCL > .cd >> nth=2 >> h3'); await page.waitForTimeout(250); s = await cq();
  ok(/Events \(14\)\*/.test(s.bars) && s.li === 6 && s.more === 'Show all 12', w + ' client: Events opens with 6 of its 12 rows');
  await page.click('#bbsCL .bk'); await page.waitForTimeout(700);
  ok(await page.evaluate(() => document.querySelectorAll('#bbsCL .grid.c1-grid > .cd').length === 12), w + ' Back goes to the Clients tiles');
  ok(!errs.length, w + ' no page errors ' + errs.join(';'));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'PASS');
process.exit(bad ? 1 : 0);
