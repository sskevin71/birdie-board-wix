// Plus handicaps, Kurt Lilley and Chapie Chapman (Kevin, Dec 15 2026: "compare Kurt's and Chapman's, ensure the formula is correct").
// Real Sterling tees, stroke index and the scores on file (12 months to Dec 15 2026). Every round of a 2-day event is dated by its
// own day (handicaps.js roundDate), so "the last 5" keeps Masters day 2 and drops day 1. usage: node tests/local/hcp-plus-two-day.mjs
import { roundDate, competitionHandicap, handicapOnTee, strokesOnHole, hcpText, competitionForTee } from '../../src/backend/handicaps.js';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const eq = (a, b, t) => ok(a === b, t + ' → ' + a + (a === b ? '' : ' (wanted ' + b + ')'));
const WHITE = { slope: 122, rating: 71.8, par: 72 }, GOLD = { slope: 119, rating: 69, par: 72 };
const SI = [1, 7, 9, 3, 17, 13, 5, 15, 11, 4, 8, 12, 18, 14, 16, 2, 6, 10];
const ev = { masters: '2026-04-11T17:00:00Z', senior: '2026-05-02T17:00:00Z' };
const R = (start, day, adj) => ({ date: roundDate(start, day), adjustedGross: adj, format: 'Individual stroke play' });
const R1 = (d, adj) => ({ date: d + 'T17:00:00Z', adjustedGross: adj, format: 'Individual stroke play' });
eq(roundDate(ev.masters, 2).toISOString().slice(0, 10), '2026-04-12', 'day 2 of the Masters is Apr 12');
eq(roundDate(ev.masters, 1).toISOString().slice(0, 10), '2026-04-11', 'day 1 is the start date');
// Chapie Chapman: Gold tees, index 0.5
const chap = [R1('2026-11-14', 71), R1('2026-09-26', 68), R(ev.senior, 2, 74), R(ev.senior, 1, 68), R(ev.masters, 2, 70), R(ev.masters, 1, 67), R1('2026-02-14', 70)];
const c = competitionHandicap(chap, { asOf: '2026-12-15T18:00:00Z' });
eq(c.counted.map(r => r.adjustedGross).join('+'), '68+68', 'Chapman: last 5 = 71, 68, 74, 68, 70 (Masters day 1, 67, is the 6th); best 2 = 68 + 68');
eq(hcpText(c.handicap), '+4', 'Chapman MGA Tournament Handicap +4');
// the old way (both Masters days dated Apr 11, day 1 listed first) could keep the 67: +5
const old = competitionHandicap([R1('2026-11-14', 71), R1('2026-09-26', 68), R1('2026-05-02', 68), R1('2026-05-02', 74), R1('2026-04-11', 67), R1('2026-04-11', 70)], { asOf: '2026-12-15T18:00:00Z' });
eq(hcpText(old.handicap), '+5', 'both days on the start date can keep the older 67 (what the backup recalcs did)');
const cn = handicapOnTee(0.5, c.handicap, 0, GOLD, GOLD);
ok(cn.ch === -2 && cn.comp === -4 && cn.play === -4, 'Chapman on Gold: Course +2, MGA Tournament +4, MGA Competition +4 ' + JSON.stringify(cn));
eq(SI.map((s, i) => strokesOnHole(-4, s) ? i + 1 : 0).filter(Boolean).join(','), '5,8,13,15', 'Chapman +4 gives a stroke back on holes 5, 8, 13, 15 (stroke index 17, 15, 18, 16)');
eq(hcpText(competitionForTee(-4, WHITE, GOLD)), '+1', 'Chapman +4 from Gold moved to White is +1');
// Kurt Lilley: White tees, index 0.2
const kurt = [R(ev.senior, 2, 72), R(ev.senior, 1, 76), R(ev.masters, 2, 76), R(ev.masters, 1, 71), R1('2026-03-14', 70), R1('2026-02-14', 78)];
const k = competitionHandicap(kurt, { asOf: '2026-12-15T18:00:00Z' });
eq(k.counted.map(r => r.adjustedGross).join('+'), '70+71', 'Kurt: best 2 of 72, 76, 76, 71, 70 = 70 + 71');
eq(hcpText(k.handicap), '+2', 'Kurt: 70.5 − 72 = −1.5 → +2 (.5 away from zero; +1 on file was worked out Nov 14 before that rule)');
const kn = handicapOnTee(0.2, k.handicap, 0, WHITE, WHITE);
ok(kn.ch === 0 && kn.comp === -2 && kn.play === -2, 'Kurt on White: Course 0, MGA Tournament +2, MGA Competition +2 ' + JSON.stringify(kn));
eq(SI.map((s, i) => strokesOnHole(-2, s) ? i + 1 : 0).filter(Boolean).join(','), '5,13', 'Kurt +2 gives a stroke back on holes 5 and 13');
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
