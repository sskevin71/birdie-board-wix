// S-014 item 5 (Kevin, Dec 9 2026): plus handicaps. "+1.5" text is a plus index (-1.5), never 1.5 or 11.5; .5 rounds AWAY from
// zero like Excel ROUND (+1.5 → +2, +0.5 → +1, +2.5 → +3); -0.4 → 0. usage: node tests/local/hcp-plus.mjs
import { hcpNumber, hcpText, roundHalfUp, courseHandicap, competitionHandicap, handicapOnTee } from '../../src/backend/handicaps.js';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const eq = (a, b, t) => ok(Object.is(a, b) || a === b, t + ' → ' + a + (a === b ? '' : ' (wanted ' + b + ')'));
eq(hcpNumber('+1.5'), -1.5, '"+1.5" is a plus 1.5 index'); eq(hcpNumber(' +1.5 '), -1.5, '" +1.5 "'); eq(hcpNumber('1.5'), 1.5, '"1.5"');
eq(hcpNumber('-1.5'), -1.5, '"-1.5"'); eq(hcpNumber('−1.5'), -1.5, '"−1.5" (minus sign)'); eq(hcpNumber(''), null, 'blank'); eq(hcpNumber('X'), null, 'junk');
eq(hcpText(-1.5), '+1.5', 'written +1.5'); eq(hcpText('+1.5'), '+1.5', '"+1.5" written back the same'); eq(hcpText(11.5), '11.5', '11.5 stays 11.5');
eq(roundHalfUp(-0.5), -1, '+0.5 → +1 (never 0)'); eq(roundHalfUp(-1.5), -2, '+1.5 → +2'); eq(roundHalfUp(-2.5), -3, '+2.5 → +3');
eq(roundHalfUp(-0.4), 0, '-0.4 (+0.4) → 0'); eq(roundHalfUp(0.5), 1, '0.5 → 1'); eq(roundHalfUp(2.5), 3, '2.5 → 3');
const white = { slope: 125, rating: 70.4, par: 72 }; // sample tee
eq(courseHandicap(hcpNumber('+1.5'), white), roundHalfUp(-1.5 * 125 / 113 + (70.4 - 72)), 'Course Handicap from "+1.5" uses -1.5');
eq(courseHandicap(-1.5, white), -3, 'Course Handicap for a +1.5 index on the sample white (+3)');
const r = competitionHandicap([{ date: '2026-10-01', adjustedGross: 70, eligible: true }, { date: '2026-09-01', adjustedGross: 71, eligible: true }, { date: '2026-08-01', adjustedGross: 76, eligible: true }, { date: '2026-07-01', adjustedGross: 76, eligible: true }, { date: '2026-06-01', adjustedGross: 72, eligible: true }], { asOf: '2026-12-09' });
eq(r.handicap, -2, 'best 2 of 5 = 70, 71: 70.5 − 72 = −1.5 → MGA Tournament Handicap +2');
const n = handicapOnTee(hcpNumber('+1.5'), r.handicap, 0, white, white);
ok(n.ch === -3 && n.comp === -2 && n.play === -3, 'four numbers on the sample white: Course +3, Tournament +2, Competition (the lower) +3 ' + JSON.stringify(n));
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
