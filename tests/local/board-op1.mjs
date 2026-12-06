// Checks the bbs-op1 block (B128, Dec 6 2026): /board owner's board-member page: name boxes side by side, one-line event rows,
// Save profile and the event buttons still work. usage: node tests/local/board-op1.mjs <board.html>
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const f = '/tmp/board-op1-mocks.js';
fs.writeFileSync(f, fs.readFileSync(path.join(here, 'board-mocks.js'), 'utf8') + `
var _bop = MOCK.boardOwnerProfile;
MOCK.boardOwnerProfile = function (id) { var r = _bop.apply(this, arguments); if (id === 'many') { r = JSON.parse(JSON.stringify(r)); for (var i = 0; i < 6; i++) r.events.push({ id: 'x' + i, title: 'Extra Event ' + i, status: 'entered' }); } return r; };
`);
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], f, w);
  await page.evaluate(() => { window.__sv = []; addEventListener('message', e => { const m = e.data || {}; if (m.bb && m.type === 'call' && m.fn === 'boardOwnerSaveProfile') window.__sv.push(m.args); }); go('ownerProfile', 'm0'); }); await page.waitForTimeout(2500);
  let s = await page.evaluate(() => { const f = document.getElementById('bbsEditPerson'), ls = [...f.querySelectorAll('label')], cs = [...document.querySelectorAll('#app > div.card')];
    return { side: ls.length === 2 && Math.abs(ls[0].getBoundingClientRect().top - ls[1].getBoundingClientRect().top) < 2, fh: f.offsetHeight, rows: cs.map(c => c.offsetHeight), n: cs.length, sc: document.documentElement.scrollHeight / innerHeight, sw: document.documentElement.scrollWidth <= innerWidth }; });
  ok(s.side && s.fh <= 180, w + ' First name and Preferred name side by side (form ' + s.fh + ' px, was 270 at 390)');
  ok(s.n === 8 && s.rows.every(h => h <= 64), w + ' 8 events, each one row of 64 px or less (' + s.rows.join(',') + ')');
  ok(s.sw && s.sc <= 1.75, w + ' ' + s.sc.toFixed(2) + ' screens (was 2.11 at 390), no sideways scroll');
  await page.evaluate(() => { const f = document.getElementById('bbsEditPerson'); f.elements.nickname.value = 'Sammy'; f.querySelector('button').click(); }); await page.waitForTimeout(1200);
  ok(await page.evaluate(() => window.__sv.length === 1 && JSON.stringify(window.__sv[0]).includes('Sammy')), w + ' Save profile sends the preferred name');
  await page.evaluate(() => go('ownerProfile', 'many')); await page.waitForTimeout(2000);
  s = await page.evaluate(() => ({ n: document.querySelectorAll('#app > div.card').length, vis: [...document.querySelectorAll('#app > div.card')].filter(c => c.offsetParent).length, rows: [...document.querySelectorAll('#app > div.card')].filter(c => c.offsetParent).map(c => c.offsetHeight), bar: !!document.querySelector('#app > .bbs-cx-bar') }));
  ok(s.n === 14 && s.vis < 14 && s.bar && s.rows.every(h => h <= 64), w + ' 14 events: bbs-compact shows the first ones with its Show all bar, rows still one line (' + JSON.stringify(s) + ')');
  await page.evaluate(() => document.querySelector('#app > div.card > button').click()); await page.waitForTimeout(1500);
  ok(await page.evaluate(() => S.cur === 'postedEvent'), w + ' an event button opens its posted results');
  ok(errs.filter(e => !/no mock/.test(e)).length === 0, w + ' no script errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL: ' + bad : 'PASS: board owner profile');
process.exit(bad ? 1 : 0);
