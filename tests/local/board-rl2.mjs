// B128 (Dec 6 2026, run 0836): /board Board & roles: Membership requests sits above the page foot (it was drawn under
// it), every bar starts shut (Add someone to the board, What each area covers, Membership requests), a tap opens one.
// usage: node tests/local/board-rl2.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.evaluate(() => go('roles')); await page.waitForTimeout(3000);
  let s = await page.evaluate(() => { const m = document.getElementById('mem_req'), f = document.querySelector('#app > .bbs-foot');
    const bars = [...document.querySelectorAll('#app > .card.bd1-c')].map(c => ({ t: (c.querySelector('.bd1-h') || c).textContent.trim().slice(0, 30), open: c.classList.contains('bd1-open'), h: c.offsetHeight }));
    return { before: !!(m && f && (m.compareDocumentPosition(f) & Node.DOCUMENT_POSITION_FOLLOWING)), mTop: m && m.getBoundingClientRect().top, fTop: f && f.getBoundingClientRect().top, bars, scr: document.documentElement.scrollHeight / innerHeight }; });
  ok(s.before && s.mTop < s.fTop, w + ' Membership requests is above the page foot');
  ok(s.bars.length >= 3 && s.bars.every(b => !b.open && b.h < 70), w + ' every bar starts shut ' + JSON.stringify(s.bars.map(b => b.t + ':' + b.h)));
  if (w < 560) ok(s.scr <= 1.62, '390 Board & roles ' + s.scr.toFixed(2) + ' screens (was 1.71)');
  else ok(s.scr <= 1.95, '1280 Board & roles ' + s.scr.toFixed(2) + ' screens (was 2.05)');
  await page.evaluate(() => [...document.querySelectorAll('#app > .card.bd1-c .bd1-h')].find(h => /Add someone/.test(h.textContent)).click()); await page.waitForTimeout(400);
  ok(await page.evaluate(() => { const c = [...document.querySelectorAll('#app > .card.bd1-c')].find(c => /Add someone/.test(c.textContent)); return c.classList.contains('bd1-open') && c.offsetHeight > 100; }), w + ' tap Add someone: it opens');
  await page.evaluate(() => document.querySelector('#mem_req .bd1-h').click()); await page.waitForTimeout(400);
  ok(await page.evaluate(() => document.getElementById('mem_req').classList.contains('bd1-open') && document.getElementById('mem_req').offsetHeight > 70 && document.getElementById('mem_req').getBoundingClientRect().top < document.querySelector('#app > .bbs-foot').getBoundingClientRect().top), w + ' tap Membership requests: it opens, still above the foot');
  await page.evaluate(() => { const s = [...document.querySelectorAll('#app button')].find(x => /Save roles/.test(x.textContent)); s.click(); }); await page.waitForTimeout(900);
  const y = await page.$('#bb_dlg_yes'); if (y) { await y.click().catch(() => 0); await page.waitForTimeout(900); }
  ok(await page.evaluate(() => (window.__rolesSaved || []).length === 12), w + ' Save roles still sends all 12 officers');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ' no sideways scroll');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
