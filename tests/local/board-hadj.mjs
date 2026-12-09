// Checks bbs-hadj (Sterling queue S-006 item 4, Kevin Dec 7 2026): a member row on /board (Gold tees → Find a member) gets a
// 'Handicap adjustment' card: four numbers, -10..+10 drop-down, reason, Save sends boardHcpAdjustSave and redraws.
// usage: node tests/local/board-hadj.mjs <board.html made by codec.mjs dec>
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const f = '/tmp/board-hadj-mocks.js';
fs.writeFileSync(f, fs.readFileSync(path.join(here, 'board-mocks.js'), 'utf8') + `
window.__hadj = [];
MOCK.boardMemberTee = function (id) { return { id: id, name: 'Member, Picked', birthdate: '', age: null, tee: 'White', tees: ['White'], goldOffer: null, due: null, email: '' }; };
var HA = { id: 'gm9', name: 'Picked Member', hasRow: true, tee: 'White', index: 12.4, ch: 14, comp: 12, play: 12, adjustment: 0, note: '', by: '', at: null };
MOCK.boardHcpAdjust = function (id) { return Object.assign({}, HA, { id: id }); };
MOCK.boardHcpAdjustSave = function (id, a, n) { window.__hadj.push([id, a, n]); HA.adjustment = a; HA.note = n; HA.play = 12 + a; HA.by = 'Kevin Squyres'; HA.at = '2026-12-09T03:00:00Z'; return Object.assign({}, HA, { id: id }); };
`);
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], f, w);
  page.setDefaultTimeout(8000);
  await page.evaluate(() => go('goldtees', 'gm9')); await page.waitForTimeout(2000);
  let s = await page.evaluate(() => { const c = document.querySelector('#app [data-hadj]'); return { has: !!c, n: c ? [...c.querySelectorAll('.hadj-n div')].map(d => d.innerText.replace(/\s+/g, ' ')) : [], opts: document.querySelectorAll('#hadjSel option').length, after: !!document.querySelector('#app .gt-f + [data-hadj]') }; });
  ok(s.has && s.after && s.n.length === 4 && /MGA Competition 12/.test(s.n[3]) && s.opts === 21, w + ' adjustment card under the member row, four numbers, 21 choices ' + JSON.stringify(s));
  await page.selectOption('#hadjSel', '-2'); await page.fill('#hadjNote', 'board decision'); await page.click('#hadjSave'); await page.waitForTimeout(800);
  s = await page.evaluate(() => ({ sent: window.__hadj.slice(-1)[0], msg: (document.getElementById('hadjMsg') || {}).textContent, play: ([...document.querySelectorAll('.hadj-n div')][3] || {}).innerText, one: document.querySelectorAll('#app [data-hadj]').length }));
  ok(s.sent && s.sent[0] === 'gm9' && s.sent[1] === -2 && s.sent[2] === 'board decision' && /Saved: adjustment −2 strokes\. MGA Competition Handicap 10/.test(s.msg) && s.one === 1, w + ' Save sends the pick and reason and redraws ' + JSON.stringify(s));
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ' no sideways scroll');
  ok(!errs.length, w + ' no page errors ' + JSON.stringify(errs));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
