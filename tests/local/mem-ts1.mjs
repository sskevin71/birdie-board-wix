// Kevin, Dec 13 2026: /members Add cards for a scramble: one row a team. Block bbs-ts1 (ts1-block.html, apply name ts1).
// usage: node tests/local/mem-ts1.mjs <members.html>
import { open } from './harness.mjs';
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const add = `
;(function(){ var H = function(){ var a = []; for (var i = 0; i < 18; i++) a.push(null); return a; };
MOCK.eventDayEvents = [{ id: 'evS', title: 'Sample Scramble', startDate: new Date().toISOString(), canCapture: true }];
MOCK.captureAccess = { ok: true };
window.__saved = null;
MOCK.captureInfo = function (id) { var team = window.__indiv ? false : true; return { isAdmin: true, event: { id: 'evS', title: 'Sample Scramble', format: team ? '3-person scramble' : 'Individual stroke play', teamScore: team }, pars: [4,4,3,5,4,4,3,5,4,4,4,3,5,4,4,3,5,4], si: null, photos: [],
  groups: [{ key: '1A', time: '8:00', posted: false, players: team ? [{ entryId: 'c1', status: 'entered', name: 'Sample Able / Sample Baker / Sample Charlie', hcp: 6, tee: '', flight: 1, holes: H(), team: true, size: 3 }, { entryId: 'c2', status: 'entered', name: 'Sample Dog / Sample Easy / Sample Fox', hcp: 8, tee: '', flight: 1, holes: H(), team: true, size: 3 }]
    : [{ entryId: 'p1', status: 'entered', name: 'Sample Able', hcp: 6, tee: '', flight: 1, holes: H() }, { entryId: 'p2', status: 'entered', name: 'Sample Baker', hcp: 8, tee: '', flight: 1, holes: H() }] }] }; };
MOCK.captureSave = function (ev, g, rows) { window.__saved = rows; return { ok: true, saved: rows.length }; };
})();
`;
const mk = path.join(os.tmpdir(), 'mem-ts1-mocks.js');
fs.writeFileSync(mk, fs.readFileSync(path.join(here, 'mem-mocks.js'), 'utf8') + add);
for (const w of [390, 1280]) {
  const { browser, page } = await open(process.argv[2], mk, w);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.waitForTimeout(2500);
  await page.evaluate(() => go('capture', 'evS')); await page.waitForTimeout(1500);
  await page.click('.cap-grps button[data-g="1A"]'); await page.waitForTimeout(500);
  let t = await page.evaluate(() => document.getElementById('app').innerText.replace(/\s+/g, ' '));
  ok(/How many teams are on this scorecard\?/.test(t) && !/How many names/.test(t) && /2 teams/.test(t), w + ' scramble: asks how many teams are on the card (not names), the group shows 2 teams');
  await page.click('.cap-grps button[data-n="1"]'); await page.waitForTimeout(500);
  t = await page.evaluate(() => document.getElementById('app').innerText.replace(/\s+/g, ' '));
  ok(/Which team is on this card\?/.test(t) && /Sample Able \/ Sample Baker \/ Sample Charlie/.test(t), w + ' then which team, each named by its players');
  await page.click('.cap-grps button[data-p="c1"]'); await page.waitForTimeout(200); await page.click('#capPick'); await page.waitForTimeout(600);
  const s = await page.evaluate(() => ({ rows: document.querySelectorAll('.cap-pl').length, inputs: document.querySelectorAll('.cap-pl input').length, note: (document.querySelector('.ts1-n') || {}).textContent || '', notes: document.querySelectorAll('.ts1-n').length, nm: (document.querySelector('.cap-pl .nm') || {}).textContent || '', side: document.documentElement.scrollWidth <= innerWidth, small: document.querySelector('.ts1-n') ? parseFloat(getComputedStyle(document.querySelector('.ts1-n')).fontSize) : 0 }));
  ok(s.rows === 1 && s.inputs === 18 && /Sample Able \/ Sample Baker \/ Sample Charlie/.test(s.nm), w + ' one line of 18 holes for the team, not one a player (' + s.rows + ' rows, ' + s.inputs + ' boxes)');
  ok(s.notes === 1 && /one score for the team/i.test(s.note) && s.small >= 16 && s.side, w + ' it says the one score posts for the whole team; 16 px; no sideways scroll');
  await page.evaluate(() => { document.querySelectorAll('.cap-pl input').forEach(i => { i.value = '4'; i.dispatchEvent(new Event('input', { bubbles: true })); }); });
  await page.click('#capPost'); await page.waitForTimeout(1200);
  const yes = await page.$('#bb_dlg_yes, .bb-dlg button.pri'); if (yes) { await yes.click().catch(() => 0); await page.waitForTimeout(800); }
  const sv = await page.evaluate(() => window.__saved);
  ok(Array.isArray(sv) && sv.length === 1 && sv[0].entryId === 'c1' && sv[0].holes.length === 18 && sv[0].holes.every(h => Number(h) === 4), w + ' Post sends one row: the team\'s 18 holes (' + JSON.stringify(sv && sv.map(r => r.entryId)) + ')');
  // an individual event is as before
  await page.evaluate(() => { window.__indiv = 1; }); await page.reload(); await page.waitForTimeout(2500);
  await page.evaluate(() => { window.__indiv = 1; go('capture', 'evS'); }); await page.waitForTimeout(1500);
  await page.click('.cap-grps button[data-g="1A"]'); await page.waitForTimeout(500);
  t = await page.evaluate(() => document.getElementById('app').innerText.replace(/\s+/g, ' '));
  ok(/How many names are on this scorecard\?/.test(t) && !/teams/.test(t), w + ' an individual event still asks for names');
  ok(!errs.length, w + ' no script errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
