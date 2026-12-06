// B128 (Dec 6 2026, run 1636): /board Add / Edit club event (block bbs-ce2): Sign-up link, Details and Flyer are one shut
// bar that says what is filled in; Save still sends them.
// usage: node tests/local/board-ce2.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.evaluate(() => { const c0 = call; call = function (fn) { if (fn === 'boardSavePromo') window.__promoSaved = [].slice.call(arguments, 1); return c0.apply(this, arguments); }; go('club', 'pr0'); }); await page.waitForTimeout(1500);
  let s = await page.evaluate(() => { const d = document.querySelector('#app details.ce2'); return d && { open: d.open, n: d.querySelector('.ce2-n').textContent, has: ['pr_url', 'pr_details', 'pr_file', 'pr_fl'].every(id => d.contains(document.getElementById(id))),
    show: !!document.getElementById('pr_show') && !d.contains(document.getElementById('pr_show')), scr: document.documentElement.scrollHeight / innerHeight, h: d.getBoundingClientRect().height }; });
  ok(s && !s.open && s.has && s.show, w + ' Edit: link, details and flyer in one shut bar; the Show tick stays outside');
  ok(s && /link/.test(s.n) && /details/.test(s.n), w + ' bar says what is filled in (' + (s && s.n) + ')');
  ok(s && s.h <= 64, w + ' bar one line (' + (s && Math.round(s.h)) + ' px)');
  if (w === 390) ok(s.scr <= 1.5, '390 club event form ' + s.scr.toFixed(2) + ' screens (was 1.63)');
  await page.click('#app details.ce2 > summary'); await page.waitForTimeout(300);
  await page.fill('#pr_url', 'https://example.invalid/changed'); await page.fill('#pr_details', 'Changed details');
  await page.evaluate(() => promoSave('pr0')); await page.waitForTimeout(800);
  const sent = await page.evaluate(() => JSON.stringify(window.__promoSaved || null));
  ok(/example\.invalid\/changed/.test(sent) && /Changed details/.test(sent), w + ' Save sends the link and details from inside the bar');
  await page.evaluate(() => go('club', '')); await page.waitForTimeout(1500);
  s = await page.evaluate(() => { const d = document.querySelector('#app details.ce2'); return d && { open: d.open, n: d.querySelector('.ce2-n').textContent, scr: document.documentElement.scrollHeight / innerHeight }; });
  ok(s && !s.open && /none yet/.test(s.n), w + ' Add: bar shut, "none yet"');
  await page.click('#app details.ce2 > summary'); await page.fill('#pr_url', 'https://example.invalid/x'); await page.waitForTimeout(200);
  ok(await page.evaluate(() => /link/.test(document.querySelector('#app details.ce2 .ce2-n').textContent)), w + ' typing a link updates the bar');
  ok(await page.evaluate(() => document.querySelectorAll('#app details.ce2').length === 1), w + ' wrapped once');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ' no sideways scroll');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
