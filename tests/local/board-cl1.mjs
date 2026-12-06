// Checks the bbs-ce1 block (B128, Dec 6 2026): /board Add / Edit club event on a phone: boxes two across, Save | Delete | Cancel
// on one row, Save still sends every box. usage: node tests/local/board-cl1.mjs <board.html>
import { open } from './harness.mjs';
import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], path.join(here, 'board-mocks.js'), w);
  await page.evaluate(() => { window.__sv = []; addEventListener('message', e => { const m = e.data || {}; if (m.bb && m.type === 'call' && m.fn === 'boardSavePromo') window.__sv.push(m.args); }); go('club', 'pr0'); }); await page.waitForTimeout(2500);
  const s = await page.evaluate(() => { const top = id => Math.round(document.getElementById(id).getBoundingClientRect().top), bs = [...document.querySelectorAll('#app > .card > .row:last-child > .btn')];
    return { pair1: top('pr_host') === top('pr_price'), pair2: top('pr_date') === top('pr_by'), title: document.getElementById('pr_title').offsetWidth, g2: document.querySelector('#app > .card > .g2').offsetHeight, brow: Math.max(...bs.map(b => b.getBoundingClientRect().top)) - Math.min(...bs.map(b => b.getBoundingClientRect().top)) < 12 ? 1 : 2, nb: bs.length,
      off: [...document.querySelectorAll('#app input,#app textarea')].filter(i => i.offsetParent && i.type !== 'checkbox').some(i => i.getBoundingClientRect().right > innerWidth), sc: document.documentElement.scrollHeight / innerHeight }; });
  if (w === 390) {
    ok(s.pair1 && s.pair2 && s.g2 <= 360, '390 Who\'s running it | Cost and Date | Register by side by side (' + s.g2 + ' px, was 561)');
    ok(s.title > 300, '390 the Event name box is full width (' + s.title + ' px)');
    ok(s.nb === 3 && s.brow === 1, '390 Save, Delete and Cancel on one row');
  }
  ok(!s.off && s.sc <= 1.7, w + ' ' + s.sc.toFixed(2) + ' screens (was 1.96 at 390), no box off the screen');
  await page.evaluate(() => { document.getElementById('pr_price').value = '$99 a player'; document.getElementById('pr_title').value = 'Changed Club Event'; document.querySelector('#app > .card > .row:last-child > .btn').click(); }); await page.waitForTimeout(1200);
  const sv = await page.evaluate(() => JSON.stringify(window.__sv[0] || null));
  ok(/\$99 a player/.test(sv) && /Changed Club Event/.test(sv) && /Sample LGA/.test(sv) && /2026-12-11/.test(sv), w + ' Save sends every box');
  ok(errs.filter(e => !/no mock/.test(e)).length === 0, w + ' no script errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL: ' + bad : 'PASS: board club event form');
process.exit(bad ? 1 : 0);
