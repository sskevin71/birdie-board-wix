// P1 item 2 (Sterling MGA board meeting, Dec 3 2026): Competition and Tournament were shown "the wrong way round" for
// some players: the MGA Competition Handicap was shown on the tee it was earned on beside a Tournament Handicap worked
// out on another tee. handicapOnTee puts every number on one tee. Checks: Tournament (no adjustment) is never above the
// Course Handicap or the Competition Handicap on the same tee, for every tee, index and competition handicap tried.
// usage: node tests/local/hcp-ontee.mjs
import { handicapOnTee, tournamentHandicap } from '../../src/backend/handicaps.js';
let bad = 0, n = 0; const ok = (c, t) => { if (!c) { bad++; console.log('FAIL ' + t); } };
const tees = [
  { _id: 'b', title: 'Blue', slope: 131, rating: 72.6, par: 72 }, { _id: 'w', title: 'White', slope: 125, rating: 70.4, par: 72 },
  { _id: 'g', title: 'Gold', slope: 117, rating: 67.9, par: 72 }, { _id: 'r', title: 'Red', slope: 112, rating: 65.1, par: 72 },
];
for (const base of tees) for (const tee of tees) for (let idx = -2; idx <= 30; idx += 0.7) for (let comp = -3; comp <= 30; comp++) {
  const r = handicapOnTee(Math.round(idx * 10) / 10, comp, 0, tee, base); n++;
  ok(r.play <= r.ch && r.play <= r.comp, `${base.title}→${tee.title} index ${idx.toFixed(1)} comp ${comp}: ${JSON.stringify(r)}`);
  ok(r.play === r.lower, 'no adjustment: play = lower');
}
const a = handicapOnTee(12, 10, 2, tees[1], tees[1]);
ok(a.lower === 10 && a.play === 12, 'a board adjustment of +2 is added after the lower is taken (' + JSON.stringify(a) + ')');
// The board-meeting case: a Gold-tee player (Competition 10, earned on Gold), numbers shown on White.
const g = handicapOnTee(14.2, 10, 0, tees[1], tees[2]);
ok(g.comp > 10 && g.play <= g.comp, 'Gold-earned Competition 10 moved to White is ' + g.comp + ', Tournament ' + g.play + ' (the old screen showed Competition 10 beside Tournament ' + tournamentHandicap(g.ch, 10, 0, tees[1], tees[2]) + ')');
ok(JSON.stringify(handicapOnTee(null, null, 0, tees[1], tees[1])) === JSON.stringify({ ch: null, comp: null, lower: null, play: null }), 'no index and no competition: all blank');
ok(handicapOnTee(null, 9, 0, tees[1], tees[1]).play === 9, 'no index: the Competition Handicap is used');
ok(handicapOnTee(9.5, null, 0, tees[1], tees[1]).play === handicapOnTee(9.5, null, 0, tees[1], tees[1]).ch, 'no competition: the Course Handicap is used');
console.log(bad ? `FAIL ${bad} of ${n + 5}` : `ok   ${n + 5} handicap checks: Tournament is never above Course or Competition on the same tee`);
process.exit(bad ? 1 : 0);
