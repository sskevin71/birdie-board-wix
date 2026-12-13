// Kevin, Dec 13 2026: a scramble asks for one team score. Pure helpers of src/backend/teamScore.js. usage: node tests/local/team-score.mjs
import { teamScoreFormat, teamUnits, teamLabel, collapseToTeams, toCaptains, teamFanOut } from '../../src/backend/teamScore.js';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const holes = h => Array.from({ length: 18 }, (_, i) => (Array.isArray(h) && h[i] != null ? h[i] : null));
ok(teamScoreFormat({ format: '3-person scramble' }) && teamScoreFormat({ format: 'A-B-C Draft Scramble' }), 'a scramble is a team-score format');
ok(!teamScoreFormat({ format: '2-man shamble' }) && !teamScoreFormat({ format: 'Individual stroke play' }) && !teamScoreFormat({ format: '2-man best ball' }) && !teamScoreFormat({ format: '2-man Modified Pinehurst' }) && !teamScoreFormat(null), 'shamble, best ball, Pinehurst and individual play keep a score for every player');
const E = [
  { _id: 'e3', teamId: 't1', playerName: 'Sample Charlie', status: 'entered', flightNumber: 2 },
  { _id: 'e1', teamId: 't1', playerName: 'Sample Able', status: 'WD' },
  { _id: 'e2', teamId: 't1', playerName: 'Sample Baker', status: 'entered', holeScores: [4, 4, 4] },
  { _id: 'e4', teamId: 't2', playerName: 'Sample Dog', status: 'entered' },
  { _id: 'e5', teamId: 't2', guestName: 'Sample Easy', status: 'entered' },
  { _id: 'e6', playerName: 'Sample Fox', status: 'entered' },
];
const U = teamUnits(E);
ok(U.teams.size === 2 && U.capOf.get('e1') === 'e2' && U.capOf.get('e3') === 'e2' && U.capOf.get('e2') === 'e2', 'the captain is the first ENTERED player by name (Baker, since Able withdrew)');
ok(U.capOf.get('e4') === 'e4' && U.capOf.get('e5') === 'e4' && !U.capOf.has('e6'), 'second team: Dog; a player with no team has no captain');
ok(teamLabel(U.teams.get('e2')) === 'Sample Baker / Sample Charlie' && teamLabel(U.teams.get('e4')) === 'Sample Dog / Sample Easy', 'the team is named by its entered players');
const P = E.map(e => ({ entryId: e._id, status: e.status, name: e.playerName || e.guestName, hcp: 10, holes: holes(e.holeScores) }));
const C = collapseToTeams(P, U, new Map([['e2', 7], ['e4', 5]]), holes);
ok(C.length === 3 && C.map(x => x.entryId).join() === 'e2,e4,e6', 'six players become two team rows and the one player with no team');
ok(C[0].team && C[0].name === 'Sample Baker / Sample Charlie' && C[0].hcp === 7 && C[0].status === 'entered' && C[0].holes[0] === 4 && C[0].holes[3] === null, 'a team row has the team name, team handicap and the holes already keyed for it');
ok(C[2].entryId === 'e6' && !C[2].team && C[2].hcp === 10, 'the player with no team is unchanged');
ok(toCaptains(['e3', 'e1', 'e5', 'e6', 'e2'], U).join() === 'e2,e4,e6', 'entry ids map to captains, once each');
const F = teamFanOut(E[2], E.filter(e => e.teamId === 't1'), []);
ok(F.length === 1 && F[0]._id === 'e3', 'posting the team card copies the holes to the entered teammate only (not the one who withdrew, not the row itself)');
ok(teamFanOut(E[2], E.filter(e => e.teamId === 't1'), ['e3']).length === 0, 'a teammate posted in the same save is left alone');
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
