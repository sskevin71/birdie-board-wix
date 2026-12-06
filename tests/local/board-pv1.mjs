// B128 (Dec 6 2026, run 0636): /board Scores & results while a results preview shows: the score entry card and
// "Results by flight" are shut bars (tap to open); Save scores still sends every typed score; no bars without a preview.
// usage: node tests/local/board-pv1.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.evaluate(() => go('scores')); await page.waitForTimeout(2500);
  ok(await page.evaluate(() => !document.querySelector('button.pv1-bar,[data-pv1]')), w + ' no preview: no bars, nothing hidden');
  const before = await page.evaluate(() => [...document.querySelectorAll('[data-g]')].filter(i => i.value !== '').length);
  await page.evaluate(() => preview()); await page.waitForTimeout(1500);
  let s = await page.evaluate(() => { const ec = document.querySelector('#app button[onclick="saveScores()"]').closest('.card'); const e = document.getElementById('pv1-entry'), f = document.getElementById('pv1-flights');
    return { e: e && e.textContent, f: f && f.textContent, ecH: ec.offsetHeight, flH: document.getElementById('scFlights').offsetHeight, pvTop: document.getElementById('pv').getBoundingClientRect().top + scrollY, scr: document.documentElement.scrollHeight / innerHeight }; });
  ok(/Enter scores · \d+ of 12 typed/.test(s.e || '') && s.ecH === 0, w + ' entry card is a shut bar: ' + s.e);
  ok(/Results by flight · .*balance/.test(s.f || '') && s.flH === 0, w + ' Results by flight is a shut bar: ' + s.f);
  ok(s.pvTop < 700, w + ' the preview starts in the first screen (was about 1880 px at 390; ' + Math.round(s.pvTop) + ' px)');
  if (w < 560) ok(s.scr <= 1.7, w + ' Scores preview ' + s.scr.toFixed(2) + ' screens (was 2.93)');
  else console.log('     screens ' + s.scr.toFixed(2) + ' (was 3.26)');
  await page.click('#pv1-entry'); await page.waitForTimeout(300);
  s = await page.evaluate(() => ({ h: document.querySelector('#app button[onclick="saveScores()"]').closest('.card').offsetHeight, a: document.getElementById('pv1-entry').getAttribute('aria-expanded') }));
  ok(s.h > 100 && s.a === 'true', w + ' tap the bar: score entry shows (' + s.h + ' px)');
  await page.evaluate(() => { const i = [...document.querySelectorAll('[data-g]')].find(x => !x.disabled); i.value = '80'; });
  await page.evaluate(() => saveScores()); await page.waitForTimeout(500);
  const n = await page.evaluate(() => (window.__scSaved || []).length);
  ok(n >= before && n > 0, w + ' Save scores sends every typed score (' + n + ')');
  await page.click('#pv1-flights'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => document.getElementById('scFlights').offsetHeight > 100), w + ' tap Results by flight: it shows');
  await page.click('#pv1-flights'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => document.getElementById('scFlights').offsetHeight === 0), w + ' tap again: shut');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ' no sideways scroll');
  await page.evaluate(() => go('field')); await page.waitForTimeout(1500);
  ok(await page.evaluate(() => !document.querySelector('button.pv1-bar,[data-pv1]')), w + ' another tab: no bars left');
  await page.evaluate(() => go('scores')); await page.waitForTimeout(2000);
  ok(await page.evaluate(() => !document.querySelector('button.pv1-bar,[data-pv1]') && document.querySelector('#app button[onclick="saveScores()"]').closest('.card').offsetHeight > 100), w + ' back on Scores without a preview: entry card shows');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
