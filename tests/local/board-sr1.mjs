// B128 (Dec 6 2026, run 0836): /board Scores & results with no results preview: "Results by flight" is one shut bar
// (its status on it), the WD key folds into the note above it, Save scores still sends every typed score, a flight
// button still shows its flight, and the preview bars of bbs-pv1 take over while a preview shows.
// usage: node tests/local/board-sr1.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.evaluate(() => go('scores')); await page.waitForTimeout(2500);
  let s = await page.evaluate(() => { const b = document.getElementById('sr1-flights'); const ec = document.querySelector('#app button[onclick="saveScores()"]').closest('.card');
    return { b: b && b.textContent, red: !!(b && b.querySelector('.sr1-bad')), flH: document.getElementById('scFlights').offsetHeight, key: (ec.querySelector('p.wn-key') || {}).offsetHeight, ecH: ec.offsetHeight, scr: document.documentElement.scrollHeight / innerHeight }; });
  ok(/Results by flight · .*not balanced/.test(s.b || '') && s.red && s.flH === 0, w + ' Results by flight is a shut bar, red status: ' + s.b);
  ok(s.key === 0 && s.ecH > 200, w + ' score entry shows, WD key folded (' + s.ecH + ' px)');
  if (w < 560) ok(s.scr <= 1.6, w + ' Scores ' + s.scr.toFixed(2) + ' screens (was 2.22)');
  else ok(s.scr <= 1.8, w + ' Scores ' + s.scr.toFixed(2) + ' screens');
  if (w >= 561) ok(await page.evaluate(() => { const l = document.querySelector('.card[data-sr1e] .wn-line'); return l && l.offsetHeight < 50; }), w + ' name and WD / No Show share a line');
  await page.click('.card[data-sr1e] p.bd1-n:not(.wn-key)'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => document.querySelector('.card[data-sr1e] p.wn-key').offsetHeight > 0), w + ' tap the note: the WD key shows');
  await page.click('#sr1-flights'); await page.waitForTimeout(400);
  s = await page.evaluate(() => ({ h: document.getElementById('scFlights').offsetHeight, a: document.getElementById('sr1-flights').getAttribute('aria-expanded') }));
  ok(s.h > 100 && s.a === 'true', w + ' tap the bar: Results by flight shows (' + s.h + ' px)');
  if (w < 560) ok(await page.evaluate(() => [...document.querySelectorAll('#scFlBtns .btn')].every(b => b.scrollWidth <= b.clientWidth + 1)), w + ' flight buttons not cut off');
  await page.evaluate(() => scFlShow('2')); await page.waitForTimeout(400);
  ok(await page.evaluate(() => /Flight 2/.test(document.getElementById('scFlOut').textContent) && document.getElementById('scFlights').offsetHeight > 100), w + ' Flight 2 button shows flight 2, bar stays open');
  await page.click('#sr1-flights'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => document.getElementById('scFlights').offsetHeight === 0), w + ' tap again: shut');
  const before = await page.evaluate(() => [...document.querySelectorAll('[data-g]')].filter(i => i.value !== '').length);
  await page.evaluate(() => saveScores()); await page.waitForTimeout(500);
  const n = await page.evaluate(() => (window.__scSaved || []).length);
  ok(n >= before && n > 0, w + ' Save scores sends every typed score (' + n + ')');
  await page.evaluate(() => preview()); await page.waitForTimeout(1500);
  ok(await page.evaluate(() => !document.getElementById('sr1-flights') && !!document.getElementById('pv1-flights') && !!document.getElementById('pv1-entry')), w + ' with a preview: pv1 bars, no sr1 bar');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ' no sideways scroll');
  await page.evaluate(() => go('field')); await page.waitForTimeout(1500);
  ok(await page.evaluate(() => !document.querySelector('#sr1-flights,[data-sr1]')), w + ' another tab: nothing left');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
