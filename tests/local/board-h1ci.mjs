// Checks the bbs-h1ci block (P4 item 15, Sterling MGA board decision Dec 3 2026): Hole-in-One Club check-in on /board.
// usage: node tests/local/board-h1ci.mjs <board.html>
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const f = '/tmp/board-h1ci-mocks.js';
fs.writeFileSync(f, fs.readFileSync(path.join(here, 'board-mocks.js'), 'utf8') + `
window.__h1 = [];
var _cm0 = MOCK.boardClubMoney; MOCK.boardClubMoney = function (x) { var d = _cm0(x); d.h1Year = { season: '2027', starts: '2027-01-09', fee: 5 };
  d.events = [{ _id: 'santa26', title: "Santa's Revenge 3-Man Scramble", startDate: '2026-12-12T12:00:00Z', h1Eligible: false }, { _id: 'pine', title: '2-Man Modified Pinehurst', startDate: '2027-01-09T12:00:00Z', h1Eligible: true }, { _id: 'rust', title: 'Rust Buster', startDate: '2027-02-13T12:00:00Z', h1Eligible: true }]; return d; };
var H1P = []; for (var i = 0; i < 9; i++) H1P.push({ memberId: 'm' + i, name: ['Able, A', 'Baker, B', 'Cole, C', 'Dunn, D', 'Eads, E', 'Fox, F', 'Gray, G', 'Hale, H', 'Irby, I'][i], status: i === 0 ? 'paid' : i === 1 ? 'owes' : 'not in', owed: i === 1 ? 5 : 0, paid: i === 0 ? 1 : 0, paidThrough: i === 0 ? { title: '2-Man Modified Pinehurst' } : null });
MOCK.boardH1CheckIn = function (id) { return { event: { _id: id, title: '2-Man Modified Pinehurst', startDate: '2027-01-09T12:00:00Z' }, season: '2027', eligible: id !== 'santa26', startsOn: '2027-01-09', fee: 5, eventsLeft: 12, yearFee: 60, players: H1P, pot: 5 + 5 * H1P.filter(function (p) { return p.status === 'paid'; }).length, h1On: true }; };
MOCK.boardH1CheckInSave = function (id, m, n) { window.__h1.push([id, m, n]); H1P.forEach(function (p) { if (p.memberId === m) { p.status = 'paid'; p.paid = n; p.owed = 0; p.paidThrough = { title: n > 1 ? 'Veterans Classic' : '2-Man Modified Pinehurst' }; } }); return { ok: true, message: m + ': $' + 5 * n + ' cash for ' + n + ' events recorded.' }; };
`);
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], f, w); page.setDefaultTimeout(8000);
  await page.evaluate(() => { window.bbConfirm = async () => true; return go('cmoney'); }); await page.waitForTimeout(2500);
  let s = await page.evaluate(() => { const b = document.getElementById('h1ciOpen'); const h = document.querySelector('#app h2'); return b ? { t: b.textContent, inPot: h && h.nextElementSibling && h.nextElementSibling.contains(b) } : null; });
  ok(s && /Check-in/.test(s.t) && s.inPot, w + ' Club money: a Check-in button inside the pot card ' + JSON.stringify(s));
  await page.evaluate(() => document.getElementById('h1ciOpen').click()); await page.waitForTimeout(1500);
  s = await page.evaluate(() => ({ opts: [...document.querySelectorAll('#h1ciEv option')].map(o => o.value + (o.selected ? '*' : '')), t: document.getElementById('app').textContent }));
  ok(s.opts.join() === 'pine*,rust', w + ' tournament picker: only those that count, next first and picked ' + s.opts.join());
  ok(/2027: \$5 a tournament from Sat, Jan 9, MGA tournaments only/.test(s.t), w + ' the 2027 rule is on the screen');
  s = await page.evaluate(() => ({ h: (document.querySelector('#app h2') || {}).textContent, rows: document.querySelectorAll('[data-h1-row]').length, all: (document.getElementById('h1ciAll') || {}).textContent, top: (document.querySelector('.h1ci-top') || {}).textContent,
    side: document.documentElement.scrollWidth <= innerWidth + 1, small: [...document.querySelectorAll('#app button, #app select, #app input')].filter(b => b.offsetHeight && b.offsetHeight < 44).length,
    paidBtn: !!document.querySelector('[data-h1-row="m0"] [data-h1-pay]'), aheadN: document.querySelectorAll('[data-h1-ahead="m2"] option').length }));
  ok(s.h === 'Hole-in-One check-in' && s.rows === 6 && /Show all 9/.test(s.all || ''), w + ' screen: 6 players and Show all 9 ' + JSON.stringify([s.rows, s.all]));
  ok(/1 of 9 paid/.test(s.top) && /pot \$10 cash/.test(s.top), w + ' counts and the pot on top: ' + s.top);
  ok(!s.paidBtn && s.aheadN === 12, w + ' a paid player has no Paid button; Paid ahead offers 2..12 events');
  ok(s.side && s.small === 0, w + ' no sideways scroll, 44 px controls ' + JSON.stringify([s.side, s.small]));
  await page.click('[data-h1-pay="m1"]'); await page.waitForTimeout(800);
  s = await page.evaluate(() => ({ sent: window.__h1.slice(-1)[0], m: (document.getElementById('h1ciMsg') || {}).textContent, b: (document.querySelector('[data-h1-row="m1"] .h1ci-b') || {}).textContent }));
  ok(s.sent && s.sent.join() === 'pine,m1,1' && /\$5 cash for 1 events/.test(s.m) && s.b === 'Paid', w + ' Paid $5 records one event ' + JSON.stringify(s));
  await page.selectOption('[data-h1-ahead="m2"]', '12'); await page.waitForTimeout(900);
  s = await page.evaluate(() => ({ sent: window.__h1.slice(-1)[0], sub: (document.querySelector('[data-h1-row="m2"] small') || {}).textContent }));
  ok(s.sent && s.sent.join() === 'pine,m2,12' && /Paid through Veterans Classic/.test(s.sub), w + ' Paid ahead: rest of the year ' + JSON.stringify(s));
  await page.fill('#h1ciQ', 'irb'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => document.querySelectorAll('[data-h1-row]').length === 1 && document.activeElement && document.activeElement.id === 'h1ciQ'), w + ' Find a name keeps the cursor');
  await page.selectOption('#h1ciEv', 'rust'); await page.waitForTimeout(800);
  ok(await page.evaluate(() => document.querySelector('#h1ciEv').value === 'rust' && !document.getElementById('h1ciQ').value), w + ' picking another tournament redraws for it');
  await page.evaluate(() => go('h1ci', 'santa26')); await page.waitForTimeout(800);
  ok(await page.evaluate(() => /does not count for the Hole-in-One Club \(it starts Sat, Jan 9, MGA tournaments only\)/.test(document.getElementById('app').textContent)), w + " Santa's Revenge 2026: says it does not count");
  await page.click('#h1ciBack'); await page.waitForTimeout(1500);
  ok(await page.evaluate(() => S.cur === 'cmoney' && document.querySelectorAll('#h1ciOpen').length === 1), w + ' back to Club money, one Check-in button');
  ok(!errs.length, w + ' no page errors ' + JSON.stringify(errs).slice(0, 200));
  await browser.close();
}
console.log(bad ? bad + ' FAILED' : 'PASS'); process.exit(bad ? 1 : 0);
