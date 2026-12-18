// Kevin, Dec 18 2026: past results from the clubhouse board (scripts/past-scores.mjs). Made-up rows, no network.
//   node tests/local/past-scores.mjs
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { planPast } from '../../scripts/past-scores.mjs';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const now = new Date('2026-12-18T23:00:00Z');
const live = {
  event: { _id: 'ev', organizationId: 'org', format: 'Individual stroke play (2 days)' },
  results: [{ _id: 'ev-m1', eventId: 'ev', memberId: 'm1', playerName: 'Able, Al', gross: null, net: null, flightNumber: null },
    { _id: 'ev-m2', eventId: 'ev', memberId: 'm2', playerName: 'Demko, II, Rick', gross: 170, net: null, flightNumber: null }],
  scores: [{ _id: 'ev-d1-m2', eventId: 'ev', memberId: 'm2', day: 1, gross: 85, net: 75, handicapUsed: 10, flightNumber: 4 }],
  side: [{ eventId: 'ev', type: 'Closest to the pin', hole: 5 }],
  members: [{ _id: 'm1', organizationId: 'org', lastName: 'Able', firstName: 'Al' }, { _id: 'm3', organizationId: 'org', lastName: 'Cole', firstName: 'Cy' }]
};
const json = { eventId: 'ev', until: '2026-12-21T06:00:00Z', pastScores: { players: [
  { name: 'Able, Al', flight: 1, days: [{ gross: 69, net: 74 }, { gross: 72, net: 77 }] },
  { name: 'Demko, II, Rick', flight: 4, days: [{ gross: 85, net: 75 }, { gross: 86, net: 76 }] },
  { name: 'Cole, Cy', flight: 2, days: [{ gross: 90, net: 80 }, null], wd: true },
  { name: 'Guest, Gus', flight: 2, days: [{ gross: 99, net: 88 }, { gross: 98, net: 87 }] }],
  sidePrizes: [{ hole: 13, winner: 'Cole, Cy' }, { hole: 5, winner: 'Able, Al' }] } };
const p = planPast(json, live, now);
const ins = p.ops.filter(o => o.op === 'insert' && o.coll === 'Scores');
ok(ins.map(o => o.id).join() === 'ev-d1-m1,ev-d2-m1,ev-d2-m2,ev-d1-m3', 'a Scores row per round played, none for a round already there or a WD day ' + ins.map(o => o.id).join());
const a1 = ins.find(o => o.id === 'ev-d1-m1').item;
ok(a1.handicapUsed === -5 && a1.gross === 69 && a1.net === 74 && a1.day === 1 && a1.flightNumber === 1 && a1.teamId === null && a1.format === live.event.format, 'plus handicap kept as gross - net (-5), day, flight, format');
ok(!p.ops.some(o => o.coll === 'Scores' && o.op === 'patch'), 'a round already on the site that matches is left alone');
const r1 = p.ops.find(o => o.coll === 'Results' && o.id === 'ev-m1'), r2 = p.ops.find(o => o.coll === 'Results' && o.id === 'ev-m2');
ok(r1 && r1.set.gross === 141 && r1.set.net === 151 && r1.set.flightNumber === 1, 'Results row: empty totals and flight filled');
ok(r2 && !('gross' in r2.set) && r2.set.net === 151 && r2.set.flightNumber === 4, 'Results row: a gross an admin entered stays');
ok(p.left.join() === 'Guest, Gus', 'a guest (not on the roster) is left out');
const sp = p.ops.filter(o => o.coll === 'SidePrizes');
ok(sp.length === 1 && sp[0].item.hole === 13 && sp[0].item.winnerMemberIds[0] === 'm3' && sp[0].item.type === 'Closest to the pin', 'closest to the pin added for a hole not on the site, its winner matched');
const live2 = JSON.parse(JSON.stringify(live)); live2.scores.push({ _id: 'ev-d1-m1', eventId: 'ev', memberId: 'm1', day: 1, gross: 70, net: 74, handicapUsed: -4, flightNumber: 1 });
const p2 = planPast(json, live2, now), pt = p2.ops.find(o => o.id === 'ev-d1-m1');
ok(pt && pt.op === 'patch' && pt.set.gross === 69 && pt.set.handicapUsed === -5 && !('net' in pt.set), 'a round that differs from the board is corrected, only the fields that differ');
ok(planPast(json, live, new Date('2026-12-22T00:00:00Z')).ops.length === 0, 'after until: nothing');
// The real data files: every name matches the shape, flights 1-6, rounds are numbers
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../data/sterling');
const cc = JSON.parse(fs.readFileSync(path.join(dir, 'club-championship-2026-scores.json'), 'utf8'));
ok(cc.pastScores.players.length === 80 && cc.pastScores.players.every(x => /, /.test(x.name) && x.flight >= 1 && x.flight <= 6 && x.days.length === 2), 'Club Championship file: 80 names, flights 1-6, two days each');
ok(cc.pastScores.players.every(x => x.days.every(d => d === null || (Number.isInteger(d.gross) && Number.isInteger(d.net) && d.gross > 60 && d.gross < 130))), 'Club Championship file: rounds are whole numbers in a golf range');
console.log(bad ? bad + ' FAILED' : 'all passed'); process.exit(bad ? 1 : 0);
