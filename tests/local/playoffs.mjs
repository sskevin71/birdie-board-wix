// Checks P4 item 14 (Sterling MGA board policy, Dec 3 2026) in src/backend/results.js:
// POY points ties for 1st-4th broken by scorecard playoff (hardest handicap hole first); money: playoff for 1st and 2nd,
// gross and net, per flight, other places tie and split; NS gets no participation points; a tie that cannot be played off is noted.
// usage: node tests/local/playoffs.mjs
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'po-'));
fs.copyFileSync(path.join(here, '../../src/backend/handicaps.js'), path.join(dir, 'handicaps.js'));
fs.writeFileSync(path.join(dir, 'results.js'), fs.readFileSync(path.join(here, '../../src/backend/results.js'), 'utf8').replace("from 'backend/handicaps'", "from './handicaps.js'"));
const R = await import(path.join(dir, 'results.js'));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };

// stroke index: hole 1 is the No.1 handicap hole, hole 2 No.2 ... (simple for reading)
const SI = Array.from({ length: 18 }, (_, i) => i + 1);
const card = (first, rest = 4) => [first, ...Array(17).fill(rest)]; // gross = first + 68
const hcp0 = (id, holes, extra = {}) => ({ id, name: id, status: 'played', gross: holes.reduce((a, b) => a + b, 0), net: holes.reduce((a, b) => a + b, 0), handicap: 0, holes, ...extra });

// policy helper
let p = R.playoffPlacesFor('sterling-mga', '2026-12-12T15:00:00Z', {}, { tieRule: 'playoff' });
ok(p.money === 2 && p.points === 4 && p.policy, 'Sterling MGA, Santa\'s Revenge Dec 12: money 2 places, points 4 places ' + JSON.stringify(p));
p = R.playoffPlacesFor('sterling-mga', '2027-02-13', {}, {});
ok(p.money === 2 && p.points === 4, '2027 Rust Buster: same');
p = R.playoffPlacesFor('sterling-mga', '2026-11-21', {}, {});
ok(p.money === 1 && p.points === 1 && !p.policy, 'a 2026 event before the meeting keeps the old rule (re-publishing it changes nothing)');
p = R.playoffPlacesFor('other-club', '2027-03-01', {}, {});
ok(p.money === 1 && p.points === 1, 'another club: old default (1st only)');
p = R.playoffPlacesFor('sterling-mga', '2027-03-01', { moneyPlayoffPlaces: 1, pointsPlayoffPlaces: 2 }, {});
ok(p.money === 1 && p.points === 2, 'the event\'s own setting wins');
p = R.playoffPlacesFor('other-club', '2027-03-01', { playoffPlaces: 2 }, {});
ok(p.money === 2 && p.points === 2, 'old single playoffPlaces still works for both');

// four players tied on gross for points: playoff breaks 1st-4th
const units = [
  hcp0('A', card(5)), // 73, worst on hole 1
  hcp0('B', card(3)), // 71 ... make all equal gross by balancing on hole 18
  hcp0('C', card(4)),
  hcp0('D', card(6)),
];
// equalize gross to 72: adjust last hole
for (const u of units) { const diff = 72 - u.holes.reduce((a, b) => a + b, 0); u.holes[17] += diff; u.gross = 72; u.net = 72; }
const cfg = { pointsTable: [10, 7, 5, 3], prize: { gross: [100, 50], net: [] }, tieRule: 'playoff', strokeIndex: SI, grossPointsPlaces: 4, netPointsPlaces: 0, grossMoneyPlaces: 2, netMoneyPlaces: 0, participation: 2 };
let r = R.computeFlightResults(units, { ...cfg, moneyPlayoffPlaces: 2, pointsPlayoffPlaces: 4 });
const by = id => r.rows.find(x => x.unitId === id);
ok(by('B').pointsPlace === 1 && by('C').pointsPlace === 2 && by('A').pointsPlace === 3 && by('D').pointsPlace === 4, 'points: B 1st, C 2nd, A 3rd, D 4th by the No.1 handicap hole ' + r.rows.map(x => x.unitId + x.pointsPlace).join(' '));
ok(by('B').finishPoints === 10 && by('C').finishPoints === 7 && by('A').finishPoints === 5 && by('D').finishPoints === 3, 'points: 10 / 7 / 5 / 3, none split');
ok(by('A').pointsByPlayoff && by('C').pointsByPlayoff, '2nd and 3rd marked as decided by playoff (4th is the one left)');
ok(by('B').money === 100 && by('C').money === 50 && !by('A').money && !by('D').money, 'money: 1st $100, 2nd $50 by playoff');
ok(r.balance.balanced, 'flight balances: ' + r.balance.label);
ok(r.notes.some(t => /scorecard playoff/.test(t)), 'note lists the playoff: ' + r.notes.join(' | '));

// old rule (1st only): 4-way tie for 1st played off for 1st, rest split
r = R.computeFlightResults(units, { ...cfg, playoffPlaces: 1 });
ok(by('B').place === 1 && by('C').tied && by('A').tied, 'old rule: only 1st played off, others tied (unchanged behaviour)');

// money: tie for 3rd stays tied and splits (money has 3 places here)
const u3 = [hcp0('W', card(3)), hcp0('X', card(4)), hcp0('Y', card(5)), hcp0('Z', card(6))];
u3[0].gross = u3[0].net = 70; u3[1].gross = u3[1].net = 71; // W 1st, X 2nd outright
for (const u of u3.slice(2)) { const diff = 74 - u.holes.reduce((a, b) => a + b, 0); u.holes[17] += diff; u.gross = 74; u.net = 74; }
r = R.computeFlightResults(u3, { ...cfg, prize: { gross: [100, 60, 30], net: [] }, grossMoneyPlaces: 3, moneyPlayoffPlaces: 2, pointsPlayoffPlaces: 4 });
const b3 = id => r.rows.find(x => x.unitId === id);
ok(b3('Y').money === 15 && b3('Z').money === 15 && b3('Y').tied, 'money: a tie for 3rd splits ($30 → $15 each)');
ok(b3('Y').finishPoints === 5 && b3('Z').finishPoints === 3, 'points: the same tie for 3rd is played off (5 and 3)');
ok(r.balance.balanced, 'balances: ' + r.balance.label);

// net ties for 1st and 2nd money played off on net hole scores
const N = [
  { id: 'P', name: 'P', status: 'played', gross: 80, net: 70, handicap: 10, holes: [5, ...Array(17).fill(4.4)].map(Math.round) },
  { id: 'Q', name: 'Q', status: 'played', gross: 75, net: 70, handicap: 5, holes: [6, ...Array(17).fill(4)] },
];
r = R.computeFlightResults(N, { ...cfg, prize: { gross: [], net: [100, 50] }, grossMoneyPlaces: 0, netMoneyPlaces: 2, grossPointsPlaces: 0, netPointsPlaces: 2, moneyPlayoffPlaces: 2, pointsPlayoffPlaces: 4 });
const bn = id => r.rows.find(x => x.unitId === id);
ok(bn('P').place === 1 && bn('P').placeKind === 'Net' && bn('Q').place === 2 && bn('P').decidedByPlayoff, 'net tie: P wins on the No.1 hole net (5-1=4 beats 6-1=5) ' + r.rows.map(x => x.unitId + x.placeText).join(' '));

// no hole scores (gross typed on /board): the tie cannot be played off; it splits and is noted
const NH = [{ id: 'T1', name: 'Team One', status: 'played', gross: 60, net: 55, handicap: 5, holes: null }, { id: 'T2', name: 'Team Two', status: 'played', gross: 60, net: 56, handicap: 4, holes: null }];
r = R.computeFlightResults(NH, { ...cfg, prize: { gross: [100, 50], net: [] }, grossPointsPlaces: 2, netPointsPlaces: 0, moneyPlayoffPlaces: 2, pointsPlayoffPlaces: 4 });
ok(r.rows.every(x => x.tied && x.money === 75 && !x.decidedByPlayoff), 'no hole scores: tie for 1st splits $150, not marked as a playoff');
ok(!r.notes.some(t => /Decided by/.test(t)), 'no "decided by playoff" line when nothing was played off');
ok(r.notes.some(t => /Tie for 1st Gross \(money\): Team One, Team Two — not played off, no hole-by-hole scores/.test(t)), 'note says why: ' + r.notes.join(' | '));

// NS: no participation points; WD keeps 2
const S = [hcp0('M', card(4)), { id: 'NS1', name: 'NS1', status: 'NS', gross: null, net: null }, { id: 'WD1', name: 'WD1', status: 'WD', gross: null, net: null }];
r = R.computeFlightResults(S, { ...cfg, moneyPlayoffPlaces: 2, pointsPlayoffPlaces: 4 });
ok(r.rows.find(x => x.unitId === 'NS1').points === 0 && r.rows.find(x => x.unitId === 'WD1').points === 2, 'NS gets 0 points, WD keeps 2 participation points');

console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0);
