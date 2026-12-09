// Checks src/backend/joinTeam.js (join a team that needs players, Kevin Dec 8 2026). usage: node tests/local/join-team.mjs
import { openTeams, enteredMemberIds, joinCheck, teamLabel } from '../../src/backend/joinTeam.js';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const E = (id, team, name, hcp, extra = {}) => ({ _id: id, teamId: team, memberId: extra.guest ? null : 'm' + id, playerName: extra.guest ? null : name, guestName: extra.guest ? name : null, tournamentHandicap: hcp, status: extra.status || 'entered' });
// Santa's Revenge shapes: a full team, a single (John Wood), a pair (Lyon/Chambers), a name-only single, a guest with no team, a withdrawn player
const entries = [
  E('1', 't1', 'Rivich, Michael', 5), E('2', 't1', 'Johnson, Kyle', 9), E('3', 't1', 'Millard, Justin', 12),
  E('4', 't8', 'Wood, John', 8),
  E('5', 't9', 'Lyon, James', 10), E('6', 't9', 'Chambers, Mike', 14),
  E('7', 't31', 'Hernandez, G.', 36, { guest: true }),
  E('8', null, 'Kurt Busch', null, { guest: true }),
  E('9', 't50', 'Gone, Sam', 4, { status: 'withdrawn' }),
];
const open = openTeams(entries, 3);
ok(open.length === 4, 'open teams: Lyon/Chambers, Wood, Hernandez, Busch (' + open.map(t => t.teamId).join(',') + ')');
ok(open[0].teamId === 't9' && open[0].spots === 1, 'a pair is listed first, 1 spot');
ok(!open.some(t => t.teamId === 't1'), 'a full team is not listed');
ok(!open.some(t => t.teamId === 't50'), 'a withdrawn player is not listed');
ok(open.some(t => t.teamId === 'entry:8' && t.spots === 2), 'a player with no team is his own team (entry:8, 2 spots)');
ok(openTeams(entries, 1).length === 0, 'individual event: no teams');
const ids = enteredMemberIds(entries);
ok(ids.has('m4') && ids.has('m1') && !ids.has('m9'), 'entered members: singles and full teams, not withdrawn');
const wood = open.find(t => t.teamId === 't8');
ok(joinCheck(wood, 3, 1, [12], 8).ok, 'Wood (8) + me (12): gap 4 ok');
ok(joinCheck(wood, 3, 2, [12, 16], 8).ok, 'Wood (8) + me (12) + partner (16): gap 8 ok');
let r = joinCheck(wood, 3, 2, [12, 17], 8);
ok(!r.ok && r.gap === 9 && /9 strokes/.test(r.message), 'gap 9 refused: ' + r.message);
r = joinCheck(open[0], 3, 2, [12, 13], 8);
ok(!r.ok && /room for 1 more player\./.test(r.message), 'pair has room for 1: ' + r.message);
ok(!joinCheck(null, 3, 1, [10]).ok, 'a team that filled up meanwhile is refused');
ok(joinCheck(open.find(t => t.teamId === 'entry:8'), 3, 1, [20], 8).ok, 'no handicap on file does not count in the gap');
ok(joinCheck(wood, 3, 1, [0], 8).ok && !joinCheck(wood, 3, 1, [-1], 8).ok, 'plus handicap +1 vs 8 is a 9-stroke gap, refused');
ok(teamLabel(open[0]) === 'Lyon, James (10) · Chambers, Mike (14) — 1 spot', 'label: ' + teamLabel(open[0]));
ok(teamLabel(open.find(t => t.teamId === 'entry:8')) === 'Kurt Busch (no hcp) — 2 spots', 'label with no handicap');
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
