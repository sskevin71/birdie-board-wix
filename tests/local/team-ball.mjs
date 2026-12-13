// Checks src/backend/teamBall.js (Kevin, Dec 13 2026): a team's score from every player's own card, with every player's
// own score kept. usage: node tests/local/team-ball.mjs
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
// teamBall.js imports 'backend/handicaps' (a Wix path): load a copy with that path pointed at the file.
const src = fs.readFileSync(path.join(here, '../../src/backend/teamBall.js'), 'utf8').replace(/from 'backend\/(\w+)'/g, (m, f) => "from '" + path.join(here, '../../src/backend/' + f + '.js') + "'");
fs.writeFileSync('/tmp/ts-teamBall.mjs', src);
const { teamScore, teamBallKind } = await import('/tmp/ts-teamBall.mjs');
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };

// Sterling course stroke indexes (Courses 'sterling', mensHoleHandicaps) and pars
const SI = [1, 7, 9, 3, 17, 13, 5, 15, 11, 4, 8, 12, 18, 14, 16, 2, 6, 10];
const PAR = [4, 4, 3, 5, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 5, 4];

ok(teamBallKind('2-man Modified Pinehurst') === 'own', 'Modified Pinehurst: each plays out his own ball');
ok(teamBallKind('2-Man Best Ball') === 'own' && teamBallKind('4-Man Shamble') === 'own', 'best ball and shamble: own ball');
ok(teamBallKind('4-Man Scramble') === 'one' && teamBallKind('Alternate Shot') === 'one' && teamBallKind('Pinehurst (Chapman)') === 'one', 'scramble, alternate shot, Chapman: one ball');

// Two players, own ball. A (hcp 2) pars every hole; B (hcp 14) bogeys every hole but makes a 2 on hole 3.
const A = PAR.slice();
const B = PAR.map((p) => p + 1); B[2] = 2;
let t = teamScore([{ entryId: 'a', name: 'A', holes: A, hcp: 2 }, { entryId: 'b', name: 'B', holes: B, hcp: 14 }], { format: '2-man Modified Pinehurst', si: SI });
ok(t.complete && t.kind === 'own', 'own ball: complete once both cards are in');
ok(t.gross === 72 - 1, 'best gross per hole: 72 with a birdie from B on 3 = 71 (got ' + t.gross + ')');
// best net per hole by hand
let hand = 0;
for (let i = 0; i < 18; i++) {
  const sa = SI[i] <= 2 ? 1 : 0, sb = SI[i] <= 14 ? 1 : 0;
  hand += Math.min(A[i] - sa, B[i] - sb);
}
ok(t.net === hand, 'best net per hole, each with his own strokes: ' + t.net + ' = ' + hand);
ok(t.players.length === 2 && t.players[0].gross === 72 && t.players[1].gross === 88, 'both players’ own gross kept: 72 and 88');
ok(t.players[1].net === 74, 'B’s own net kept: 88 - 14 = 74');

// One card unfinished: not complete, nothing totalled, but every hole keyed is kept
const half = B.slice(); for (let i = 9; i < 18; i++) half[i] = null;
t = teamScore([{ entryId: 'a', holes: A, hcp: 2 }, { entryId: 'b', holes: half, hcp: 14 }], { format: '2-man Best Ball', si: SI });
ok(!t.complete && t.gross === null && t.players[1].thru === 9, 'own ball: waits for every partner’s card (B thru 9)');

// A partner withdrawn: the team plays on the cards still in
t = teamScore([{ entryId: 'a', holes: A, hcp: 2 }, { entryId: 'b', holes: half, hcp: 14, status: 'WD' }], { format: '2-man Best Ball', si: SI });
ok(t.complete && t.gross === 72 && t.players.length === 2, 'WD partner: team totals from the card still in, WD card still kept');

// Plus handicap gives a stroke back on the easiest hole (SI 18 = hole 13)
t = teamScore([{ entryId: 'c', holes: A, hcp: -1 }], { format: 'Best Ball', si: SI });
ok(t.net === 73, 'plus 1 player: net 73 on a 72 (got ' + t.net + ')');

// One ball: both key the same team ball; where they differ the hole is listed, the team card waits
const S = PAR.map((p) => p - 1);
t = teamScore([{ entryId: 'a', holes: S, hcp: 8 }, { entryId: 'b', holes: S, hcp: 20 }, { entryId: 'c', holes: S, hcp: 12 }, { entryId: 'd', holes: S, hcp: 16 }], { format: '4-Man Scramble', si: SI, teamHcp: 6 });
ok(t.complete && t.gross === 54 && t.net === 48 && t.players.length === 4, 'scramble: one team card 54, net 54 - 6 = 48, all 4 players kept');
const S2 = S.slice(); S2[4] = S[4] + 1;
t = teamScore([{ entryId: 'a', holes: S, hcp: 8 }, { entryId: 'b', holes: S2, hcp: 20 }], { format: '2-Man Scramble', si: SI, teamHcp: 4 });
ok(!t.complete && t.mismatches.join() === '5', 'scramble: partners keyed different scores on hole 5, listed, team card waits');

console.log(bad ? bad + ' FAIL' : 'PASS');
process.exit(bad ? 1 : 0);
