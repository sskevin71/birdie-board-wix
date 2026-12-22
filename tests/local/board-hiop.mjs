// Checks the bbs-hiop block on /board (Kevin, Dec 18 2026, held item SA-6): the Hole-in-One pot screen from Club money:
// the next event's pot, one card per event (carried in + paid in = pot, aces, carries over), recording a hole-in-one from the
// field, the December drawing list and names to draw. Made-up names and amounts only.
// usage: node tests/local/board-hiop.mjs <board.html>
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const f = '/tmp/board-hiop-mocks.js';
fs.writeFileSync(f, fs.readFileSync(path.join(here, 'board-mocks.js'), 'utf8') + `
window.__ace = []; window.__draw = [];
var HP = function (aces) { var r1w = aces.length ? [{ memberId: 'm1', name: 'Baker, B', hole: 8, amount: 2685 }] : [];
  if (window.__held) r1w = [{ memberId: 'm1', name: 'Baker, B', hole: 8, amount: 1342.5 }, { memberId: 'm2', name: 'Cole, C', hole: 12, amount: 0, held: 1342.5, owesBackPay: { events: 1, titles: ['Sample Pinehurst'], amount: 5 } }];
  return { season: '2027', potStart: 2650, fee: 5, events: 3, paidOut: aces.length ? 2685 : 0,
    next: aces.length ? { _id: 'h2', title: 'Sample St Patrick', startDate: '2027-03-13T15:00:00Z', pot: 10 } : { _id: 'h2', title: 'Sample St Patrick', startDate: '2027-03-13T15:00:00Z', pot: 2695 },
    rows: [
      { _id: 'h0', n: 1, title: 'Sample Pinehurst', startDate: '2027-01-09T15:00:00Z', played: true, carriedIn: 2650, paidIn: 20, members: 4, pot: 2670, winners: [], notInClub: [], carriedOut: 2670 },
      { _id: 'h1', n: 2, title: 'Sample Rust Buster', startDate: '2027-02-13T15:00:00Z', played: true, carriedIn: 2670, paidIn: 15, members: 3, pot: 2685, winners: r1w, notInClub: aces.length ? [{ memberId: 'm9', name: 'Irby, I', hole: 3 }] : [], carriedOut: aces.length ? 0 : 2685 },
      { _id: 'h2', n: 3, title: 'Sample St Patrick', startDate: '2099-03-13T15:00:00Z', played: false, carriedIn: aces.length ? 0 : 2685, paidIn: 10, members: 2, pot: aces.length ? 10 : 2695, winners: [], notInClub: [], carriedOut: aces.length ? 10 : 2695 } ],
    drawing: { due: false, pot: 0, names: window.__draw.length ? window.__draw.slice(-1)[0] : null, each: null, eligible: [{ memberId: 'm0', name: 'Able, A' }, { memberId: 'm1', name: 'Baker, B' }] } }; };
MOCK.boardHioPot = function () { return HP(window.__ace.length && window.__ace.slice(-1)[0].list.length ? window.__ace.slice(-1)[0].list : []); };
MOCK.boardCheckInSheet = function (id) { return { event: { _id: id, title: 'Sample Rust Buster' }, players: [
  { entryId: 'e0', memberId: 'm0', name: 'Able, A', hioPaidHere: true }, { entryId: 'e1', memberId: 'm1', name: 'Baker, B', hioPaidHere: true },
  { entryId: 'e9', memberId: 'm9', name: 'Irby, I', hioPaidHere: false }, { entryId: 'g', memberId: null, name: 'Guest, G', guest: true } ] }; };
MOCK.boardHioAceSave = function (id, list) { window.__ace.push({ id: id, list: list }); return { saved: list.length, rows: list.map(function (x) { return x.memberId === 'm1' ? { name: 'Baker, B', hole: 8, amount: 2685, note: '' } : { name: 'Irby, I', hole: 3, amount: 0, note: 'not paid into the Hole-in-One Club for this event: no payout' }; }) }; };
MOCK.boardHioDrawSet = function (n) { window.__draw.push(Number(n)); return { ok: true, drawNames: Number(n) }; };
`);
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], f, w); page.setDefaultTimeout(8000);
  await page.evaluate(() => go('cmoney')); await page.waitForTimeout(2200);
  ok(await page.evaluate(() => document.querySelectorAll('#hiopOpenCm').length === 1), w + ' Club money: one 🏆 Hole-in-One pot button');
  await page.click('#hiopOpenCm'); await page.waitForTimeout(1200);
  let s = await page.evaluate(() => ({ h: (document.querySelector('#app h2') || {}).textContent, top: (document.querySelector('.hp-top') || {}).innerText || '', cards: document.querySelectorAll('[data-hp-ev]').length, c1: (document.querySelector('[data-hp-ev="h1"]') || {}).innerText || '', rec: document.querySelectorAll('[data-hp-rec]').length, dr: (document.querySelector('.hp-dr') || {}).innerText || '' }));
  ok(s.h === 'Hole-in-One pot' && /Pot for the next event, Sample St Patrick/.test(s.top) && /\$2,695/.test(s.top), w + ' top: next event pot ' + s.top.replace(/\s+/g, ' ').slice(0, 90));
  ok(s.cards === 3 && /Carried in \$2,670 \+ paid in \$15 \(3 members\) = pot \$2,685/.test(s.c1) && /No hole-in-one: \$2,685 carries over/.test(s.c1), w + ' event card: carried in + paid in = pot, carries over');
  ok(s.rec === 2, w + ' Record a hole-in-one on played events only (' + s.rec + ')');
  ok(/Paid for all 3 events: 2/.test(s.dr) && /Able, A/.test(s.dr) && /present to win/.test(s.dr), w + ' drawing: who has paid for every event, must be present');
  await page.click('[data-hp-rec="h1"]'); await page.waitForTimeout(800);
  s = await page.evaluate(() => [...document.querySelectorAll('[data-hp-p="0"] option')].map(o => o.textContent));
  ok(s.includes('Baker, B') && s.includes('Irby, I (not paid in)') && !s.some(x => /Guest/.test(x)), w + ' field to pick from, guests left out, not-paid marked ' + JSON.stringify(s));
  await page.selectOption('[data-hp-p="0"]', 'm1'); await page.fill('[data-hp-h="0"]', '8'); await page.dispatchEvent('[data-hp-h="0"]', 'change');
  await page.click('#hpAdd'); await page.waitForTimeout(200);
  await page.selectOption('[data-hp-p="1"]', 'm9'); await page.fill('[data-hp-h="1"]', '3'); await page.dispatchEvent('[data-hp-h="1"]', 'change');
  await page.click('#hpSave'); await page.waitForTimeout(1000);
  s = await page.evaluate(() => ({ a: window.__ace.slice(-1)[0], c1: (document.querySelector('[data-hp-ev="h1"]') || {}).innerText || '', c2: (document.querySelector('[data-hp-ev="h2"]') || {}).innerText || '', msg: (document.getElementById('hpMsg') || {}).innerText || '' }));
  ok(s.a && s.a.id === 'h1' && JSON.stringify(s.a.list) === '[{"memberId":"m1","hole":"8"},{"memberId":"m9","hole":"3"}]', w + ' saves the players and holes ' + JSON.stringify(s.a && s.a.list));
  ok(/🏆 Baker, B \(hole 8\) wins \$2,685/.test(s.c1) && /Irby, I \(hole 3\) made a hole-in-one but had not paid in/.test(s.c1) && /starts over/.test(s.c1), w + ' card shows the winner, the unpaid ace, starts over');
  ok(/Carried in \$0/.test(s.c2) && /Baker, B \(hole 8\): wins \$2,685/.test(s.msg), w + ' next event starts from $0; message says what it pays');
  await page.fill('#hpDraw', '3'); await page.click('#hpDrawSave'); await page.waitForTimeout(800);
  s = await page.evaluate(() => ({ d: window.__draw.slice(-1)[0], v: document.getElementById('hpDraw').value, msg: (document.getElementById('hpMsg') || {}).innerText || '' }));
  ok(s.d === 3 && s.v === '3' && /3 names will be drawn/.test(s.msg), w + ' names to draw saved: ' + s.msg);
  s = await page.evaluate(() => ({ side: document.documentElement.scrollWidth <= innerWidth + 1, small: [...document.querySelectorAll('#app button, #app select, #app input')].filter(b => b.offsetHeight && b.offsetHeight < 44).map(b => b.id || b.textContent) }));
  ok(s.side && !s.small.length, w + ' no sideways scroll, 44 px controls ' + JSON.stringify(s));
  // SA-15 fix 2: a winner who still owes back pay shows his share held
  await page.click('#hpBack'); await page.waitForTimeout(1200); await page.evaluate(() => { window.__held = true; });
  await page.click('#hiopOpenCm'); await page.waitForTimeout(1200);
  s = await page.evaluate(() => ({ c1: (document.querySelector('[data-hp-ev="h1"]') || {}).innerText || '', side: document.documentElement.scrollWidth <= innerWidth + 1 }));
  ok(/Cole, C \(hole 12\) wins \$1,342\.50, held: he owes back pay for 1 earlier event \(\$5\)\. Paid once the board collects or waives it\./.test(s.c1) && /Baker, B \(hole 8\) wins \$1,342\.50/.test(s.c1) && s.side, w + ' owes back pay: share held, says why (SA-15) ' + s.c1.replace(/\s+/g, ' ').slice(0, 260));
  await page.evaluate(() => { window.__held = false; });
  await page.click('#hpBack'); await page.waitForTimeout(1500);
  ok(await page.evaluate(() => S.cur === 'cmoney' && document.querySelectorAll('#hiopOpenCm').length === 1 && document.querySelectorAll('#ciOpenCm').length === 1), w + ' back to Club money, both buttons once');
  ok(!errs.length, w + ' no page errors ' + JSON.stringify(errs).slice(0, 200));
  await browser.close();
}
console.log(bad ? bad + ' FAILED' : 'PASS'); process.exit(bad ? 1 : 0);
