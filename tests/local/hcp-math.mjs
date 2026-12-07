// Checks src/backend/hcpMath.js (Kevin, Dec 7 2026: the math under My MGA Tournament Scores). usage: node tests/local/hcp-math.mjs
import { competitionHandicap } from '../../src/backend/handicaps.js';
import { hcpMathView } from '../../src/backend/hcpMath.js';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const R = (eventId, event, day, date, adj, gross) => ({ eventId, event, day, days: day > 1 || /Masters/.test(event) ? 2 : 1, date: new Date(date), adjustedGross: adj, gross, format: 'Individual stroke play' });
const asOf = new Date('2026-12-07');
// Kevin's own rounds on file (Dec 7 2026): 5 in the last 12 months, Masters as two days
const kev = [R('rb', 'Rust Buster', 1, '2026-02-14', 90, 90), R('sp', "St. Patrick's Day Classic", 1, '2026-03-14', 92, 92), R('m', 'MGA Masters', 1, '2026-04-11', 94, 88), R('m', 'MGA Masters', 2, '2026-04-12', 88, 98), R('fc', 'Fall Classic', 1, '2026-09-26', 88, 89), R('tt', 'Turkey Trot', 1, '2025-11-15', 88, 88)];
let v = hcpMathView(competitionHandicap(kev, { asOf }));
ok(v.handicap === 16 && v.last.length === 5 && v.last.filter(x => x.counts).length === 2, 'Kevin: last 5 (Nov 2025 is past 12 months), 2 count, 16 ' + JSON.stringify(v.last.map(x => [x.event, x.day, x.score, x.counts])));
ok(v.lines.join(' | ') === 'Your last 5 eligible scores are listed; the best 2 count. | Best 2: 88 + 88 = 176. Average 176 ÷ 2 = 88. | 88 − par 72 = 16. MGA Tournament Handicap: 16.', 'lines: ' + v.lines.join(' | '));
ok(v.last.find(x => x.eventId === 'm' && x.day === 2).counts && !v.last.find(x => x.eventId === 'm' && x.day === 1).counts, 'Masters Day 2 counts, Day 1 does not (each day is its own score)');
v = hcpMathView(competitionHandicap([R('a', 'A', 1, '2026-06-01', 85, 85)], { asOf }));
ok(v.handicap === 13 && /one score counts/.test(v.lines[0]) && v.lines[1] === 'Score that counts: 85.', 'one score: that score ' + v.lines.join(' | '));
v = hcpMathView(competitionHandicap([R('a', 'A', 1, '2026-06-01', 85, 85), R('b', 'B', 1, '2026-07-01', 81, 81), R('c', 'C', 1, '2026-08-01', 90, 90)], { asOf }));
ok(v.handicap === 9 && /3 eligible scores .* lowest one counts/.test(v.lines[0]), 'fewer than 5: the lowest one (bylaws) ' + v.lines.join(' | '));
v = hcpMathView(competitionHandicap([R('a', 'A', 1, '2026-06-01', 77, 77), R('b', 'B', 1, '2026-07-01', 78, 78), R('c', 'C', 1, '2026-08-01', 90, 90), R('d', 'D', 1, '2026-08-02', 90, 90), R('e', 'E', 1, '2026-08-03', 90, 90)], { asOf }));
ok(v.handicap === 6 && /77\.5 − par 72 = 5\.5, rounded = 6/.test(v.lines[2]), 'rounding .5 up shown ' + v.lines[2]);
v = hcpMathView(competitionHandicap([], { asOf }), { missing: [{ eventId: 'tt', event: 'Turkey Trot', day: 1, date: new Date('2026-11-14'), gross: 95 }] });
ok(v.handicap === null && /No eligible/.test(v.lines[0]) && v.missing.length === 1 && v.missing[0].gross === 95, 'no scores: says so; missing adjusted scores listed');
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
