// Checks the bbs-h1po block (Sterling queue SA-6): Hole-in-One payout and drawing screen on /board, opened from check-in.
// usage: node tests/local/board-h1po.mjs <board.html> [screenshot folder]
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), shots = process.argv[3];
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const f = '/tmp/board-h1po-mocks.js';
fs.writeFileSync(f, fs.readFileSync(path.join(here, 'board-mocks.js'), 'utf8') + `
window.__po = []; var PAID = null;
var NM = ['Able, A', 'Baker, B', 'Cole, C', 'Dunn, D', 'Eads, E', 'Fox, F', 'Gray, G', 'Hale, H'];
MOCK.boardH1CheckIn = function (id) { return { event: { _id: id, title: 'Sample Event', startDate: '2027-01-09T12:00:00Z' }, season: '2027', eligible: true, fee: 5, eventsLeft: 1, yearFee: 60, players: [], pot: 2715, h1On: true }; };
MOCK.boardHioPayout = function (id) { var last = id === 'dec', P = NM.map(function (n, i) { return { memberId: 'm' + i, name: n, ok: true, why: '' }; });
  return { event: { _id: id, title: last ? "Santa's Revenge" : 'Pinehurst', startDate: last ? '2027-12-11T12:00:00Z' : '2027-01-09T12:00:00Z' }, season: '2027', eligible: true, future: id === 'feb', last: last, laterPaid: false, canEdit: true, pot: 2715, carry: 2650, added: 65, of: 12,
    events: [{ _id: 'jan', title: 'Pinehurst', startDate: '2027-01-09T12:00:00Z' }, { _id: 'feb', title: 'Rust Buster', startDate: '2027-02-13T12:00:00Z' }, { _id: 'dec', title: "Santa's Revenge", startDate: '2027-12-11T12:00:00Z' }],
    players: P.concat([{ memberId: 'x', name: 'Irby, I', ok: false, why: 'not paid for this tournament' }]), draw: P.slice(0, 3), payout: PAID && PAID.eventId === id ? PAID : null, history: PAID ? [PAID] : [] }; };
MOCK.boardHioPayoutSave = function (id, v) { window.__po.push([id, v]); PAID = { _id: 'p1', eventId: id, eventTitle: 'Pinehurst', date: '2027-01-09T12:00:00Z', how: v.how, pot: 2715, by: 'Lee Tester', winners: v.winners.map(function (w) { return { memberId: w.memberId, name: NM[+w.memberId.slice(1)], amount: w.amount }; }) }; return { ok: true, message: 'Recorded.' }; };
MOCK.boardHioPayoutUndo = function (id, why) { window.__po.push([id, why]); if (!why) return { ok: false, message: 'Say why it is taken back.' }; PAID = null; return { ok: true, message: 'Taken back.' }; };
`);
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], f, w); page.setDefaultTimeout(8000);
  const T = () => page.evaluate(() => document.getElementById('app').innerText), sent = () => page.evaluate(() => window.__po.slice(-1)[0]);
  const look = async n => { const s = await page.evaluate(() => ({ side: document.documentElement.scrollWidth <= innerWidth + 1, small: [...document.querySelectorAll('#app button, #app select, #app label.h1po-r, #app input:not([type=checkbox])')].filter(b => b.offsetHeight && b.offsetHeight < 44).map(b => b.id || b.className), tall: +(document.getElementById('app').getBoundingClientRect().height / innerHeight).toFixed(2) })); ok(s.side && !s.small.length && s.tall <= 1.5, w + ' ' + n + ': no sideways scroll, 44 px controls, height ' + JSON.stringify(s)); if (shots) await page.screenshot({ path: shots + '/h1po-' + n.replace(/\W+/g, '-') + '-' + w + '.png', fullPage: true }); };
  await page.evaluate(() => { window.bbConfirm = async t => { window.__ask = t; return true; }; return go('h1ci', 'jan'); }); await page.waitForTimeout(1500);
  await page.click('#h1ciPay'); await page.waitForTimeout(1500);
  let t = await T();
  ok(/Pot for this tournament \$2,715/.test(t) && /\$2,650 carried in \+ \$65/.test(t), w + ' the pot and where it comes from');
  ok(await page.evaluate(() => document.querySelectorAll('[data-h1po]').length === 6 && /Show all 8/.test(document.getElementById('h1poAll').textContent) && !document.querySelector('[data-h1po-how]') && !document.querySelector('[data-h1po=x]')), w + ' 6 eligible players, Show all 8, no drawing choice, the unpaid player cannot be ticked');
  await look('pick');
  await page.click('#h1poSave'); await page.waitForTimeout(300); ok(/Tick who won first/.test(await T()), w + ' nobody ticked: told to tick');
  await page.check('[data-h1po=m1]'); ok(/Wins \$2,715/.test(await T()), w + ' one ace wins it all');
  await page.fill('#h1poQ', 'hal'); await page.waitForTimeout(200); await page.check('[data-h1po=m7]'); await page.fill('#h1poQ', ''); await page.waitForTimeout(200);
  ok(/2 split \$2,715: \$1,357\.50 each/.test(await T()), w + ' two aces split it, the second found by name');
  await page.click('#h1poSave'); await page.waitForTimeout(1200);
  let s = await sent(); ok(s[0] === 'jan' && s[1].how === 'ace' && s[1].pot === 2715 && s[1].winners.map(x => x.memberId).join() === 'm1,m7', w + ' sent ' + JSON.stringify(s));
  t = await T(); ok(/Hole-in-one paid: Baker, B \$1,357\.50 · Hale, H \$1,357\.50/.test(t) && !(await page.$('#h1poSave')), w + ' paid line shown, no second Record button'); await look('paid');
  await page.selectOption('#h1poEv', 'feb'); await page.waitForTimeout(1200); t = await T();
  ok(/Not played yet/.test(t) && /Other payouts \(1\)/.test(t) && !(await page.$('#h1poSave')), w + ' a tournament not played yet: nothing to record');
  await page.evaluate(() => go('h1po', 'jan')); await page.waitForTimeout(1200);
  await page.evaluate(() => document.getElementById('h1poUndo').closest('details').open = true); await page.click('#h1poUndo'); await page.waitForTimeout(500); ok(/Say why/.test(await T()), w + ' take back asks why');
  await page.fill('#h1poWhy', 'wrong name'); await page.click('#h1poUndo'); await page.waitForTimeout(1000); ok(/Taken back/.test(await T()) && !!(await page.$('#h1poSave')), w + ' taken back, can be recorded again');
  await page.selectOption('#h1poEv', 'dec'); await page.waitForTimeout(1200); await page.click('[data-h1po-how=drawing]');
  await page.check('[data-h1po=m0]'); await page.check('[data-h1po=m2]');
  ok(/2 drawn · \$2,715 of \$2,715/.test(await T()), w + ' drawing: amounts start even'); await look('drawing');
  await page.fill('[data-h1po-amt=m0]', '2000'); ok(/\$642\.50 too much/.test(await T()), w + ' amounts that do not add up are named');
  await page.fill('[data-h1po-amt=m2]', '715'); await page.click('#h1poSave'); await page.waitForTimeout(1000);
  s = await sent(); ok(s[1].how === 'drawing' && s[1].winners.map(x => x.amount).join() === '2000,715', w + ' drawing sent with its amounts ' + JSON.stringify(s));
  await page.click('#h1poBack'); await page.waitForTimeout(1000); ok(await page.evaluate(() => S.cur === 'h1ci'), w + ' Back goes to check-in');
  ok(!errs.length, w + ' no page errors ' + JSON.stringify(errs).slice(0, 200));
  await browser.close();
}
console.log(bad ? bad + ' FAILED' : 'PASS'); process.exit(bad ? 1 : 0);
