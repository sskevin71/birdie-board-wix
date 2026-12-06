// B128 (Dec 6 2026, run 1436): /board page bar (bbs-mt1-css) one line on a phone for every page; and (bbs-evb1-css) bold
// words inside a note, notice or bar of the event facts card keep the size of the words around them.
// usage: node tests/local/board-mt1.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [360, 390, 1280]) {
  const { browser, page } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  const tabs = await page.evaluate(() => TABS.map(t => t[0]));
  const tall = [], big = [];
  for (const t of tabs) {
    await page.evaluate(x => { try { go(x) } catch (e) { } }, t); await page.waitForTimeout(1100);
    const r = await page.evaluate(() => { const b = document.getElementById('bbsMenuBtn'), c = b.querySelector('.bbsCur');
      const nb = [...document.querySelectorAll('#app .bbs-evinfo :is(p,.msg,summary) b')].filter(x => x.offsetHeight && parseFloat(getComputedStyle(x).fontSize) > parseFloat(getComputedStyle(x.parentElement).fontSize) + 0.5).map(x => x.textContent.slice(0, 20));
      return { h: b.offsetHeight, name: c.textContent.trim(), fs: parseFloat(getComputedStyle(c).fontSize), nb }; });
    if (w < 560 && (r.h > 52 || r.fs < 16)) tall.push(t + ':' + r.h + 'px ' + r.fs + 'px');
    if (r.nb.length) big.push(t + ':' + r.nb.join('/'));
  }
  if (w < 560) ok(!tall.length, w + ' page bar one line (48-52 px, text 16 px or more) on every page ' + tall.join(' '));
  ok(!big.length, w + ' no oversized bold word inside a facts-card note, notice or bar ' + big.join(' '));
  await page.evaluate(() => go('scores')); await page.waitForTimeout(1500);
  const s = await page.evaluate(() => ({ name: document.querySelector('#bbsMenuBtn .bbsCur').textContent.trim(), aria: document.getElementById('bbsMenuBtn').innerText, scr: document.documentElement.scrollHeight / innerHeight,
    big: (() => { const b = document.querySelector('#app .bbs-evinfo > b:first-of-type, #app .card.bbs-evinfo > b'); return b ? getComputedStyle(b).fontSize : '' })() }));
  ok(s.name === 'Scores & Results', w + ' the page name is kept in full in the bar (' + s.name + ')');
  if (w === 390) ok(s.scr <= 1.5, '390 Scores ' + s.scr.toFixed(2) + ' screens (was 1.51)');
  await page.evaluate(() => go('field')); await page.waitForTimeout(1500);
  ok(await page.evaluate(() => { const b = [...document.querySelectorAll('#app .card.bbs-evinfo > b')][0]; return b && /^\d+$/.test(b.textContent.trim()) && getComputedStyle(b).fontSize === '24px'; }), w + " Field's own big number ('11 entered') is still 24 px");
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ' no sideways scroll');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
