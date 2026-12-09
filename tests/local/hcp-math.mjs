// Checks src/backend/hcpMath.js (Kevin, Dec 7 2026: the math under My MGA Tournament Scores). usage: node tests/local/hcp-math.mjs
import { competitionHandicap, roundAdjustedGross } from '../../src/backend/handicaps.js';
import { hcpMathView, hcpOnFile, hcpTxt } from '../../src/backend/hcpMath.js';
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
// rounds scored on this site (Kevin, Dec 7 2026: November counts)
const C = { holePars: [4,4,3,5,4,4,4,3,5, 4,4,3,5,4,4,4,3,5], mensHoleHandicaps: [1,3,5,7,9,11,13,15,17, 2,4,6,8,10,12,14,16,18] };
ok(JSON.stringify(roundAdjustedGross({ adjustedGross: 88, gross: 89 }, C)) === '{"value":88,"how":"on file"}', 'adjusted gross on file wins');
ok(roundAdjustedGross({ gross: 90, teamId: 't1' }, C) === null && roundAdjustedGross({ gross: null }, C) === null, 'team rows and no score: not counted');
let h = [4,4,3,5,4,4,4,3,5, 4,4,3,5,4,4,4,3,5]; h[0] = 10; // a 10 on the hardest hole, handicap 16 (1 stroke there): capped at 4+2+1 = 7
ok(JSON.stringify(roundAdjustedGross({ gross: 78, net: 62, holes: h }, C)) === '{"value":75,"how":"net double bogey"}', 'site round with holes: net double bogey (10 on hole 1 counts as 7)');
ok(JSON.stringify(roundAdjustedGross({ gross: 95, net: 81, holes: h.slice(0, 17) }, C)) === '{"value":95,"how":"gross"}' && roundAdjustedGross({ gross: 95, net: 81, holes: h }, null).how === 'gross', 'no full holes or no course: the gross');
v = hcpMathView(competitionHandicap([Object.assign(R('tt', 'Veterans Classic', 1, '2026-11-14', 95, 95), { how: 'net double bogey' })], { asOf }));
ok(v.last[0].how === 'net double bogey' && /\(site\)/.test(v.lines.join(' ')), 'a site round is named in the math');
// S-007 (Kurt Lilley, Dec 7 2026): one number on every screen, the one on file, moved to his tee like the home tile
const plus = [R('a', 'A', 1, '2026-05-01', 70, 70), R('b', 'B', 1, '2026-06-01', 71, 71), R('c', 'C', 1, '2026-07-01', 76, 76), R('d', 'D', 1, '2026-08-01', 77, 77), R('e', 'E', 1, '2026-11-14', 72, 72)];
v = hcpMathView(competitionHandicap(plus, { asOf }));
ok(v.handicap === -2 && /MGA Tournament Handicap: \+2\.$/.test(v.lines[2]), 'plus handicap written +2 ' + v.lines[2]);
let o = hcpOnFile(v, { own: -1, comp: -1, tee: 'White', asOf: new Date('2026-09-22T17:00:00Z') });
ok(o.shown === -1 && o.live === -2 && !o.same && o.head === 'Your MGA Tournament Handicap: +1 (White tees)', 'stored +1, scores +2: shows +1 (same as home) ' + o.head);
ok(/These scores give \+2\.$/.test(o.lines[2]) && /number on file is \+1, last worked out Sep 22, 2026\. The scores above give \+2; the board's next handicap recalculation/.test(o.lines.join(' ')), 'and says the scores give +2 and when +1 was worked out: ' + o.lines.slice(-1)[0]);
o = hcpOnFile(v, { own: -2, comp: -2, tee: 'White', asOf: null });
ok(o.same && o.shown === -2 && o.lines.join('|') === v.lines.join('|'), 'stored = scores: working adds up to the number shown, no extra line');
o = hcpOnFile(v, { own: -2, comp: -1, tee: 'Gold', asOf: null });
ok(o.shown === -1 && /Moved to your Gold tees by slope and rating: \+2 becomes \+1\./.test(o.lines.join(' ')) && /\+1 \(Gold tees\)/.test(o.head), 'tee move named, shown number = home tile (moved) ' + o.head);
const few = hcpMathView(competitionHandicap([R('a', 'A', 1, '2026-06-01', 85, 85), R('b', 'B', 1, '2026-07-01', 81, 81)], { asOf }));
o = hcpOnFile(few, { own: 9, comp: 9, tee: 'White', asOf: null });
ok(o.same && o.shown === 9, 'fewer than 5 rounds: lowest one, matches the row');
o = hcpOnFile(v, null);
ok(o.shown === -2 && /No MGA Tournament Handicap is on file/.test(o.lines.join(' ')), 'nothing on file: scores number and says so');
o = hcpOnFile(v, { own: -1, comp: -1, ch: 0, play: -1, adjustment: 0, tee: 'White', asOf: null });
ok(/MGA Competition Handicap = the lower of your Course Handicap 0 and your MGA Tournament Handicap \+1 = \+1\.$/.test(o.lines.slice(-1)[0]), 'four numbers: last line is Plays to, the lower of the two ' + o.lines.slice(-1)[0]);
o = hcpOnFile(v, { own: 9, comp: 9, ch: 12, play: 7, adjustment: -2, tee: 'White', asOf: null });
ok(/MGA Tournament Handicap 9 = 9, with the board adjustment −2 = 7\.$/.test(o.lines.slice(-1)[0]), 'board adjustment shown ' + o.lines.slice(-1)[0]);
ok(hcpTxt(-1) === '+1' && hcpTxt(0) === '0' && hcpTxt(12) === '12' && hcpTxt(null) === '–', 'hcpTxt');
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
