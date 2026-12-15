// Kevin, Dec 15 2026: /board Flights opens on the sign-up count, a suggested flight size, flights with holes / tee times
// already filled in; Refresh redoes them from a typed flight size; saved flights open as saved and Refresh warns first.
// Runs the real pure module (src/backend/flightPlan.js) inside the sample-data page as the boardFlightPlan answer.
// usage: node tests/local/board-flplan.mjs <board.html> [screenshot folder]
import { open } from './harness.mjs';
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const shots = process.argv[3] || null; if (shots) fs.mkdirSync(shots, { recursive: true });
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const pure = fs.readFileSync(path.join(here, '../../src/backend/flightPlan.js'), 'utf8').replace(/^export /gm, '');
function mocks(c) {
  const file = path.join(os.tmpdir(), 'flplan-mocks-' + c.name + '.js');
  fs.writeFileSync(file, fs.readFileSync(path.join(here, 'board-mocks.js'), 'utf8') + `
;(function(){ ${pure}
  var C = ${JSON.stringify(c)}, E = [], id = 0;
  for (var t = 0; t < C.units; t++) for (var k = 0; k < C.ev.teamSize; k++) { id++; E.push({ _id: 'x' + id, eventId: 'ev0', status: 'entered', playerName: 'Player' + ('00' + id).slice(-3) + ', Sam',
    teamId: C.ev.teamSize > 1 ? 'tm' + t : null, tournamentHandicap: ((t * 7 + k * 3) % 30) - 3, flightNumber: C.saved ? (t < C.units / 2 ? 1 : 2) : null, startingHole: C.saved ? (t < C.units / 2 ? '1A' : '2A') : null }); }
  for (var w = 0; w < (C.wait || 0); w++) E.push({ _id: 'w' + w, eventId: 'ev0', status: 'waitlist', playerName: 'Wait' + w + ', Will', tournamentHandicap: 10 });
  var th = function(h){ return h.reduce(function(a,b){return a+b},0) };
  window.__flE = E;
  MOCK.boardFlightPlan = function(ev, size, time, gap){ var p = flightPlan(E, C.ev, { size: size || 12, time: time, gap: gap, teamHcp: th });
    var out = { event: { _id: 'ev0', title: 'Sample', teamSize: C.ev.teamSize, startType: isShotgun(C.ev) ? 'shotgun' : 'tee times', startTime: clockText(clockMinutes(C.ev.startTime)) },
      field: p.field, size: p.size, start: p.start, flights: p.flights.map(flightOut), saved: null };
    if (C.saved) { var s = savedPlan(E, C.ev, { teamHcp: th }); out.saved = { published: false, flights: s.flights.map(function(f){ var o = flightOut(f); o.tieRule = 'split'; return o; }), unplaced: s.unplaced, size: s.size }; }
    return out; };
  MOCK.boardSaveFlights = function(ev, fl){ window.__savedFl = fl; return { ok: true }; };
  MOCK.boardSaveStarts = function(ev, rows){ window.__savedStarts = rows; return { saved: rows.length }; };
})();`);
  return file;
}
const CASES = [
  { name: 'singles80', units: 80, wait: 3, ev: { teamSize: 1, startType: 'shotgun', startTime: '0900' }, count: 7, sizeTxt: '7 flights of 11–12 players' },
  { name: 'singles40', units: 40, ev: { teamSize: 1, startType: 'tee times', startTime: '0800' }, count: 3, sizeTxt: '3 flights of 13–14 players' },
  { name: 'twoman124', units: 124, ev: { teamSize: 2, startType: 'shotgun', startTime: '0900' }, count: 10, sizeTxt: '10 flights of 12–13 teams' },
  { name: 'saved', units: 24, ev: { teamSize: 1, startType: 'shotgun', startTime: '0900' }, saved: true, count: 2 },
];
const wait = ms => new Promise(r => setTimeout(r, ms));
for (const c of CASES) for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], mocks(c), w);
  const T = c.name + ' ' + w + ':';
  await page.evaluate(() => go('flights')); await page.waitForTimeout(900);
  const s = await page.evaluate(() => ({ count: (document.querySelector('#flCount .fl-big b') || {}).textContent, countTxt: document.querySelector('#flCount').textContent,
    sz: document.querySelector('#flSz').textContent, ts: document.querySelector('#ts').value, cards: document.querySelectorAll('#fl > .card').length,
    first: (document.querySelector('#fl [data-tee]') || {}).value, blank: [...document.querySelectorAll('#fl [data-tee]')].filter(i => !i.value).length,
    countTop: document.querySelector('#flCount').getBoundingClientRect().top, tsTop: document.querySelector('#ts').getBoundingClientRect().top,
    sw: document.documentElement.scrollWidth <= innerWidth + 1,
    small: [...document.querySelectorAll('#flCount *, #flSz, #flStart *')].filter(e => e.offsetHeight && parseFloat(getComputedStyle(e).fontSize) < 16).length }));
  const units = c.units;
  ok(s.count === String(units) && s.countTop < s.tsTop, `${T} the sign-up count (${s.count}) shows first, above the flight size`);
  if (c.wait) ok(/3 players on the wait list, not counted/.test(s.countTxt), `${T} wait list shown apart, not counted`);
  if (!c.saved) {
    ok(s.sz.includes(c.sizeTxt) && s.ts === '12', `${T} suggested "${s.sz}", flight size box 12`);
    ok(s.cards === c.count && s.blank === 0, `${T} ${s.cards} flights shown at once, every ${c.ev.startType === 'shotgun' ? 'hole' : 'tee time'} filled (first ${s.first})`);
    ok(c.ev.startType === 'shotgun' ? s.first === '1A' : s.first === '8:00 AM', `${T} first start ${s.first}`);
  } else {
    ok(/^Saved: 2 flights/.test(s.sz) && s.cards === 2 && s.first === '1A', `${T} saved flights open as saved (${s.sz})`);
    ok(await page.evaluate(() => document.querySelector('#tr1').value === 'split'), `${T} saved tie rule kept`);
  }
  ok(s.small === 0, `${T} no words under 16 px in the count and size lines`);
  if (shots) await page.screenshot({ path: path.join(shots, `${c.name}-${w}-open.png`), fullPage: false });
  // type a flight size: the line changes at once, Refresh redoes flights and starts
  await page.fill('#ts', '10'); await page.waitForTimeout(150);
  const line = await page.evaluate(() => document.querySelector('#flSz').textContent);
  ok(/press Refresh/.test(line), `${T} typing 10 updates the line: "${line}"`);
  await page.click('text=🔄 Refresh'); await page.waitForTimeout(400);
  if (c.saved) {
    const dlg = await page.evaluate(() => (document.querySelector('.bb-dlg-box') || {}).textContent || '');
    ok(/already has saved flights/.test(dlg), `${T} Refresh warns before replacing saved flights`);
    await page.click('#bb_dlg_ok'); await page.waitForTimeout(500);
  }
  const r = await page.evaluate(() => ({ cards: document.querySelectorAll('#fl > .card').length, sz: document.querySelector('#flSz').textContent, blank: [...document.querySelectorAll('#fl [data-tee]')].filter(i => !i.value).length, msg: document.querySelector('#msg').textContent }));
  const want = Math.max(1, Math.round(units / 10));
  ok(r.cards === want && r.blank === 0 && /refreshed/.test(r.msg), `${T} Refresh with size 10: ${r.cards} flights (want ${want}), holes / times redone`);
  // a hand change, then Refresh asks first
  await page.fill('#fl .fn', '2'); await page.click('text=🔄 Refresh'); await page.waitForTimeout(300);
  const dlg2 = await page.evaluate(() => (document.querySelector('.bb-dlg-box') || {}).textContent || '');
  ok(/You changed flights, tees or holes/.test(dlg2), `${T} Refresh warns before it drops hand changes`);
  await page.click('#bb_dlg_no'); await page.waitForTimeout(200);
  ok(await page.evaluate(() => document.querySelector('#fl .fn').value === '2'), `${T} Cancel keeps the hand change`);
  if (shots) await page.screenshot({ path: path.join(shots, `${c.name}-${w}-flights.png`), fullPage: true });
  // tee-time event: change the first time and gap, Refresh, see the times move
  if (c.ev.startType === 'tee times') {
    await page.fill('#flT', '10:30 AM'); await page.fill('#flGap', '10'); await page.evaluate(() => { S.flDirty = false; }); await page.click('text=🔄 Refresh'); await page.waitForTimeout(400);
    const tt = await page.evaluate(() => [...document.querySelectorAll('#fl [data-tee]')].map(i => i.value));
    ok(tt[0] === '10:30 AM' && tt[4] === '10:40 AM', `${T} typed first tee time and gap redo the tee times (${tt[0]}, ${tt[4]})`);
  }
  // save: every entry gets its flight and start, team-mates together
  await page.click('text=Save draft'); await page.waitForTimeout(400);
  const sv = await page.evaluate(() => ({ fl: window.__savedFl, st: window.__savedStarts, n: window.__flE.filter(e => e.status === 'entered').length }));
  const placed = (sv.fl || []).reduce((a, f) => a + f.players.length, 0);
  ok(placed === sv.n && sv.st && sv.st.length === sv.n, `${T} Save draft sends every player's flight (${placed}) and start (${sv.st && sv.st.length})`);
  if (c.ev.teamSize > 1) { const fOf = {}; sv.fl.forEach(f => f.players.forEach(p => { fOf[p.entryId] = f.number; }));
    const teams = {}; (await page.evaluate(() => window.__flE)).forEach(e => { (teams[e.teamId] = teams[e.teamId] || new Set()).add(fOf[e._id]); });
    ok(Object.values(teams).every(s => s.size === 1), `${T} each team saved in one flight`); }
  ok(s.sw && await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${T} no sideways scroll`);
  ok(!errs.length, `${T} no script errors ${errs.join(' | ')}`);
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
