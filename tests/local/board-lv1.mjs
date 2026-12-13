// Kevin, Dec 13 2026: /board Edit event, the Live scoring switch. Block bbs-lv1 (lv1-block.html, apply name lv1, then btn-apply.mjs).
// usage: node tests/local/board-lv1.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.waitForTimeout(1500);
  await page.evaluate(() => { S.events[1].liveBoard = 'off'; go('events', S.events[0]._id); }); await page.waitForTimeout(2800);
  const st = () => page.evaluate(() => { const c = document.getElementById('f_liveOn'), l = c && c.closest('.lv1'); return c ? { n: document.querySelectorAll('#f_liveOn').length, on: c.checked, vis: !!l.offsetParent, words: 'Live scoring ' + (l.title || ''), shown: l.innerText.replace(/\s+/g, ' ').trim(), small: [...l.querySelectorAll('*')].filter(e => e.offsetParent && parseFloat(getComputedStyle(e).fontSize) < 16).length, h: l.offsetHeight, above: l.getBoundingClientRect().top < document.getElementById('f_title').getBoundingClientRect().top, side: document.documentElement.scrollWidth <= innerWidth } : null; });
  let s = await st();
  ok(s && s.n === 1 && s.vis && s.on && /^Live scoring\s*On:/.test(s.words), w + ' Edit event has one Live scoring tick box, ticked for an event that is on: ' + (s && s.words));
  ok(s && s.above && !s.small && s.h >= 44 && s.side, w + ' it is above the Name box, 16 px or more, 44 px or taller, no sideways scroll');
  ok(await page.evaluate(() => { const o = collectEvent(S.events[0]._id); return o.liveBoard === 'members' && o.title === S.events[0].title; }), w + ' saving with the tick sends liveBoard "members" with the rest of the form');
  await page.click('#f_liveOn'); s = await st();
  ok(!s.on && /^Live scoring\s*Off:/.test(s.words), w + ' unticked: the words say Off and what that means');
  ok(await page.evaluate(() => collectEvent(S.events[0]._id).liveBoard === 'off'), w + ' saving without the tick sends liveBoard "off"');
  await page.evaluate(() => go('events', S.events[1]._id)); await page.waitForTimeout(2800); s = await st();
  ok(s && s.n === 1 && !s.on, w + ' an event saved as off opens unticked');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
