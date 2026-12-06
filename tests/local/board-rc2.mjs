// B128 (Dec 6 2026, run 0836): /board Horse race on a phone: Release card title one line and a 52 px button,
// "N still in" one line, Knock out | Undo and Post to members 52 px with 16 px text; wide screens unchanged.
// usage: node tests/local/board-rc2.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.evaluate(() => go('race')); await page.waitForTimeout(2500);
  const s = await page.evaluate(() => {
    const rel = document.querySelector('#app > .card.bbs-evinfo'), inn = document.querySelector('#app > .card[data-rc2="in"]');
    const ko = document.querySelector('#app button[onclick="hrOut()"]'), btns = [...document.querySelectorAll('#app .row .btn')].filter(b => b.offsetHeight);
    return { mark: document.getElementById('app').hasAttribute('data-rc2'), relT: rel && rel.querySelector('b').offsetHeight, relB: rel && rel.querySelector('.btn').offsetHeight,
      inH: inn && inn.offsetHeight, ko: ko && ko.offsetHeight, minB: Math.min(...btns.map(b => b.offsetHeight)), fs: ko && getComputedStyle(ko).fontSize,
      scr: document.documentElement.scrollHeight / innerHeight, sw: document.documentElement.scrollWidth <= innerWidth + 1 }; });
  ok(s.mark && s.inH > 0, w + ' tab marked, still-in card found');
  if (w < 560) {
    ok(s.relT <= 36 && s.relB <= 56, '390 Release title one line (' + s.relT + ' px), button ' + s.relB + ' px');
    ok(s.inH <= 60, '390 still-in card one line (' + s.inH + ' px, was 78)');
    ok(s.ko <= 56 && s.fs === '16px', '390 Knock out button ' + s.ko + ' px, ' + s.fs);
    ok(s.scr <= 1.68, '390 Horse race ' + s.scr.toFixed(2) + ' screens (was 1.78)');
  } else ok(s.relB > 56 || s.inH > 60, '1280 unchanged (release button ' + s.relB + ' px, still-in ' + s.inH + ' px)');
  ok(s.minB >= 44, w + ' every button at least 44 px (' + s.minB + ')');
  ok(s.sw, w + ' no sideways scroll');
  await page.click('#hrb_m0'); await page.waitForTimeout(200);
  await page.evaluate(() => hrOut()); await page.waitForTimeout(800);
  ok(await page.evaluate(() => !!document.querySelector('#app button[onclick="hrOut()"]')), w + ' Knock out still works and the card redraws');
  await page.evaluate(() => go('field')); await page.waitForTimeout(1500);
  ok(await page.evaluate(() => !document.getElementById('app').hasAttribute('data-rc2')), w + ' another tab: mark off');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
