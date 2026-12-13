// Kevin, Dec 13 2026: /board Field, the Team column names the teammates. Block bbs-fld1 (fld1-block.html, apply name fld1).
// usage: node tests/local/board-fld1.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.waitForTimeout(1500);
  await page.evaluate(() => { const c0 = window.call; window.call = function (fn, ...a) { const p = c0.apply(this, [fn, ...a]); if (fn !== 'boardField') return p; return p.then(rows => { rows = rows.map(r => ({ ...r })); const live = rows.filter(r => r.status !== 'cancelled'); if (window.__teams && live.length >= 4) { live[0].teamId = 'sample-event-t38'; live[1].teamId = 'sample-event-t38'; live[2].teamId = 'sample-event-t38'; live[3].teamId = null; for (let i = 4; i < live.length; i++) live[i].teamId = 'sample-event-t' + (40 + i); } else rows.forEach(r => { r.teamId = null; }); return rows; }); }; });
  const cells = () => page.evaluate(() => [...document.querySelectorAll('#app button[onclick^="pairUp("]')].map(b => { const tr = b.closest('tr'); return { name: tr.children[0].textContent.trim(), team: tr.children[1].textContent.trim(), fs: parseFloat(getComputedStyle(tr.children[1]).fontSize) }; }));
  await page.evaluate(() => { window.__teams = 1; go('field'); }); await page.waitForTimeout(2500);
  let c = await cells();
  const withMates = c.filter(x => /^with /.test(x.team));
  ok(c.length >= 4 && !c.some(x => /t\d+$/i.test(x.team) || /-t/.test(x.team)), w + ' no team code such as "le-t38" in the Team column');
  ok(withMates.length === 3 && withMates.every(x => x.team.split(',').length === 2), w + ' three teammates each read "with <the other two last names>": ' + (withMates[0] || {}).team);
  ok(c.filter(x => x.team === 'No team').length >= 1, w + ' a player with no team in a team event reads "No team"');
  ok(c.every(x => !x.team || x.fs >= 16), w + ' 16 px or more');
  await page.evaluate(() => { window.__teams = 0; go('field'); }); await page.waitForTimeout(2500);
  c = await cells();
  ok(c.length >= 4 && c.every(x => x.team === ''), w + ' an individual event: the Team column is empty');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), w + ' no sideways scroll');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
