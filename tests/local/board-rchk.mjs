// Checks the bbs-rchk block (P4 item 19): the board-only roster check screen. Sample names only.
// usage: node tests/local/board-rchk.mjs <board.html>
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const f = '/tmp/board-rchk-mocks.js';
const many = Array.from({ length: 40 }, (_, i) => ({ id: 'n' + i, name: 'Sample Member ' + (i + 1), clubType: 'Golf Waitlist' }));
fs.writeFileSync(f, fs.readFileSync(path.join(here, 'board-mocks.js'), 'utf8') + `
MOCK.boardClubList = MOCK.boardClubList || function () { return { rows: [], canEdit: true }; };
MOCK.boardRosterCheck = function () { return { members: 228, clubRows: 543, notOnList: [{ id: 'a', name: 'Ned Nobody' }], cannotJoin: ${JSON.stringify(many)}, notActive: [], nameDiffers: [{ id: 'b', name: 'Jeff Tester', clubName: 'Jeffrey Tester', how: 'close name' }], noGhin: [{ id: 'c', name: 'Bob Example' }] }; };
`);
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], f, w); page.setDefaultTimeout(8000);
  await page.evaluate(() => { if (S.org) S.org.title = 'Sterling Country Club MGA'; go('home'); }); await page.waitForTimeout(2500);
  const mb = await page.$('#chMenuBtn'); ok(!!mb, w + ' ☰ menu is there');
  if (mb) { await mb.click(); await page.waitForTimeout(800); }
  ok(await page.isVisible('#chMenu [data-rc-m]'), w + ' ☰ menu has "Roster check"');
  await page.click('#chMenu [data-rc-m]'); await page.waitForTimeout(1200);
  ok(await page.evaluate(() => document.getElementById('chMenu').hidden), w + ' the menu shuts');
  let s = await page.evaluate(() => ({ h: (document.querySelector('#app h2') || {}).textContent, t: document.getElementById('app').textContent, bars: [...document.querySelectorAll('#app details.rc-g > summary')].map(x => x.textContent), open: document.querySelectorAll('#app details.rc-g[open]').length, H: document.documentElement.scrollHeight }));
  ok(s.h === 'Roster check' && /228 active MGA members · 543 names/.test(s.t) && /changes a member row/.test(s.t), w + ' heading, counts, changes nothing');
  ok(s.bars.join('|') === "Not on the club's list1|Club type cannot join the MGA40|Club status not active0|Name differs from the club's list1|No GHIN number on his row1" && s.open === 0, w + ' five bars with counts, all shut ' + JSON.stringify(s.bars));
  ok(s.H <= (w === 390 ? 844 : 800) * 1.5, w + ' fits about a screen (' + s.H + ' px)');
  await page.click('details[data-rc="cannotJoin"] > summary'); await page.waitForTimeout(200);
  await page.click('details[data-rc="nameDiffers"] > summary'); await page.waitForTimeout(300);
  s = await page.evaluate(() => ({ open: [...document.querySelectorAll('#app details.rc-g[open]')].map(x => x.getAttribute('data-rc')), t: document.querySelector('details[data-rc="nameDiffers"]').textContent, side: document.documentElement.scrollWidth <= innerWidth + 1 }));
  ok(s.open.join() === 'nameDiffers' && /Jeff Tester\s*club: Jeffrey Tester/.test(s.t) && s.side, w + ' one bar open at a time; name and the club\'s name; no sideways scroll ' + JSON.stringify(s.open));
  await page.click('details[data-rc="cannotJoin"] > summary'); await page.waitForTimeout(300);
  s = await page.evaluate(() => { const l = document.querySelector('details[data-rc="cannotJoin"] .rc-list'); return { h: l.getBoundingClientRect().height, sh: l.scrollHeight, H: document.documentElement.scrollHeight }; });
  ok(s.sh > s.h && s.H <= (w === 390 ? 844 : 800) * 1.6, w + ' a long list scrolls in its own box ' + JSON.stringify(s));
  if (w === 390) await page.screenshot({ path: '/tmp/w/rchk-390.png' });
  await page.click('#rcBack'); await page.waitForTimeout(1200);
  ok(await page.evaluate(() => S.cur === 'clublist'), w + ' Back goes to Sterling member list');
  ok(!errs.length, w + ' no page errors ' + JSON.stringify(errs).slice(0, 200));
  await browser.close();
}
console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0);
