// Checks the bbs-hc1 block (B128, Dec 6 2026): /board Handicaps, GHIN card: notes one line (tap to read), pull buttons two across
// on a phone, the buttons still pull. usage: node tests/local/board-hc1.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  await page.evaluate(() => { window.__pl = []; addEventListener('message', e => { const m = e.data || {}; if (m.bb && m.type === 'call' && /^boardPull|^boardSync/.test(m.fn) && m.fn !== 'boardSyncOverview') window.__pl.push(m.fn); }); go('handicaps'); }); await page.waitForTimeout(2500);
  let s = await page.evaluate(() => { const c = document.querySelector('#app > .card.hc1'); return c && { ps: [...c.querySelectorAll(':scope > p')].map(p => p.offsetHeight), t: c.textContent, sc: document.documentElement.scrollHeight / innerHeight, sw: document.documentElement.scrollWidth <= innerWidth }; });
  ok(!!s && /Pulled automatically/.test(s.t) && /Next required pull/.test(s.t), w + ' GHIN card keeps its words');
  ok(s && s.ps.every(h => h <= 30), w + ' each note is one line (' + (s && s.ps.join(',')) + ' px; was 152 and 104 at 390)');
  ok(s && s.sw && s.sc <= 1.5, w + ' ' + (s && s.sc.toFixed(2)) + ' screens (was 1.76 at 390), no sideways scroll');
  await page.evaluate(() => document.querySelector('#app > .card.hc1 > p').click()); await page.waitForTimeout(150);
  ok(await page.evaluate(() => { const p = document.querySelector('#app > .card.hc1 > p'); return p.offsetHeight > 30 && p.getAttribute('aria-expanded') === 'true'; }), w + ' tapping a note shows it all');
  ok(await page.evaluate(() => [...document.querySelectorAll('#app > .card.hc1 > .row > .btn')].every(b => b.getBoundingClientRect().right <= innerWidth && b.offsetHeight >= 44)), w + ' pull buttons on the screen, 44 px or taller');
  ok(errs.filter(e => !/no mock/.test(e)).length === 0, w + ' no script errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL: ' + bad : 'PASS: board handicaps GHIN card');
process.exit(bad ? 1 : 0);
