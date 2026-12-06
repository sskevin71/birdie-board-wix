// B128 (Dec 6 2026, run 1636): /board Horse race on a phone (block bbs-rc3). The shut 'Standings so far' and 'Field: top
// 12 …' bars side by side, an opened bar full width, 'Post to members' under both; on a computer as before.
// usage: node tests/local/board-rc3.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const look = () => { const a = document.getElementById('app'); const cs = [...a.querySelectorAll(':scope > .card.bd1-c')];
  const find = re => cs.find(c => re.test((c.querySelector(':scope > b.bd1-h') || {}).textContent || ''));
  const st = find(/^Standings/), fd = find(/^Field/), post = [...a.querySelectorAll(':scope > .row')].find(r => r.querySelector('button[onclick^="hrPublish"]'));
  const R = e => e && e.getBoundingClientRect(); const aw = R(a).width;
  const pos = e => [...a.children].indexOf(e);
  const box = e => e && { top: Math.round(R(e).top), bottom: Math.round(R(e).bottom), left: Math.round(R(e).left), w: Math.round(R(e).width), open: e.classList.contains('bd1-open') };
  const t = st && st.querySelector('.rc3-t');
  return { st: box(st), fd: box(fd), post: box(post), aw: Math.round(aw), order: [pos(st), pos(fd), pos(post)], title: st && st.querySelector('b.bd1-h').textContent.trim(),
    cut: t ? getComputedStyle(t).textOverflow : '', scr: document.documentElement.scrollHeight / innerHeight, sw: document.documentElement.scrollWidth <= innerWidth + 1 }; };
const clickBar = re => { const c = [...document.querySelectorAll('#app > .card.bd1-c')].find(c => re.test(c.querySelector('b.bd1-h').textContent)); c.querySelector('b.bd1-h').click(); };
for (const w of [360, 390, 1280]) {
  const { browser, page } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.evaluate(() => go('race')); await page.waitForTimeout(2200);
  let s = await page.evaluate(look);
  ok(s.st && s.fd && s.post, w + ' Standings bar, Field bar and Post to members are on the page');
  if (w < 560) {
    ok(!s.st.open && !s.fd.open && s.st.top === s.fd.top && s.fd.left > s.st.left && s.st.w < s.aw * 0.55, w + ' the two shut bars side by side (' + s.st.w + ' / ' + s.fd.w + ' px)');
    ok(s.post.top >= Math.max(s.st.bottom, s.fd.bottom), w + ' Post to members under both bars');
    ok(/^Standings so far/.test(s.title) && s.cut === 'ellipsis', w + ' bar title keeps its words (ends in … when cut)');
    if (w === 390) ok(s.scr <= 1.5, '390 Horse race ' + s.scr.toFixed(2) + ' screens (was 1.58)');
    await page.evaluate(clickBar, /^Standings/); await page.waitForTimeout(700);
    s = await page.evaluate(look);
    ok(s.st.open && s.st.w > s.aw * 0.9 && s.fd.top >= s.st.bottom && s.post.top >= s.fd.bottom, w + ' opened Standings is full width, Field bar and Post under it');
    await page.evaluate(clickBar, /^Field/); await page.waitForTimeout(700);
    s = await page.evaluate(look);
    ok(s.fd.open && !s.st.open && s.fd.w > s.aw * 0.9 && s.fd.top >= s.st.bottom && s.post.top >= s.fd.bottom, w + ' opened Field is full width under the Standings bar');
    await page.evaluate(() => go('field')); await page.waitForTimeout(900); await page.evaluate(() => go('race')); await page.waitForTimeout(2200);
    s = await page.evaluate(look); ok(s.order[2] > s.order[1], w + ' after coming back Post to members is under the bars again');
    await page.setViewportSize({ width: 1280, height: 800 }); await page.waitForTimeout(1000);
    s = await page.evaluate(look); ok(s.order[0] < s.order[2] && s.order[2] < s.order[1] && s.st.w > s.aw * 0.9, w + ' -> 1280 back to Standings, Post to members, Field');
  } else {
    ok(s.order[0] < s.order[2] && s.order[2] < s.order[1], w + ' order as before: Standings, Post to members, Field');
    ok(s.st.w > s.aw * 0.9 && s.fd.w > s.aw * 0.9, w + ' bars full width');
  }
  ok(s.sw, w + ' no sideways scroll');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
