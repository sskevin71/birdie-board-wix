// Checks src/backend/teamHandicap.js (team handicap, Kevin Dec 7 2026). usage: node tests/local/team-hcp.mjs
import { competitionLines } from '../../src/backend/tournamentSheet.js';
import { teamHandicap, isTeamEvent, teamHcpMethod, teamHcpWords, teamNet, normTeamHcpMethod } from '../../src/backend/teamHandicap.js';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const santa = { teamSize: 3, unit: 'team', handicapAllowance: 25, details: {} };
// Santa's Revenge: 25% of the TEAM TOTAL (not one player's handicap)
let t = teamHandicap([10, 18, 24], santa);
ok(t.total === 52 && t.value === 13 && t.method === 'pct', 'Santa 10+18+24 = 52, 25% = 13');
ok(t.text === '25% of team total 52 = 13', 'Santa text: ' + t.text);
ok(teamHandicap([10, 17, 23], santa).value === 13, 'Santa 50 x 25% = 12.5 rounds up to 13');
ok(teamHandicap([10, 16, 23], santa).value === 12, 'Santa 49 x 25% = 12.25 -> 12');
ok(teamHandicap([-2, 4, 9], santa).value === 3, 'plus handicap counts: 11 x 25% = 2.75 -> 3');
ok(teamHandicap([10.4, 18, 24], santa).total === 52.4, 'decimals kept in the total');
// USGA split
const usga = { teamSize: 3, handicapAllowance: 25, details: { teamHcpMethod: 'usga' } };
t = teamHandicap([20, 6, 12], usga);
ok(t.value === 6 && t.method === 'usga', 'USGA 3: 30% of 6 + 20% of 12 + 10% of 20 = 6.2 -> 6');
ok(t.text === 'USGA split: 30% of 6 + 20% of 12 + 10% of 20 = 6.2 → 6', 'USGA text: ' + t.text);
ok(teamHandicap([10, 20, 30, 40], usga).value === 15, 'USGA 4: 2.5+4+4.5+4 = 15');
ok(teamHandicap([10, 20, 30, 40], usga).text.endsWith('= 15'), 'no arrow when exact');
ok(teamHandicap([11, 20], usga).value === 7, 'USGA 2: 3.85+3 = 6.85 -> 7');
ok(teamHandicap([5, 6, 7, 8, 9], usga).method === 'pct', 'team of 5 has no USGA split: % of total');
// missing handicap
t = teamHandicap([10, null, 24], santa);
ok(t.value === null && t.missing && t.text === 'needs a handicap', 'a missing handicap: needs a handicap');
ok(teamHandicap([], santa).missing, 'no players: needs a handicap');
ok(teamNet(62, teamHandicap([10, 18, 24], santa)) === 49, 'net = gross 62 - 13 = 49');
ok(teamNet(62, t) === null && teamNet(null, teamHandicap([1, 2, 3], santa)) === null, 'no net without both');
// default 100% when no allowance
ok(teamHandicap([8, 10], { teamSize: 2 }).value === 18 && teamHandicap([8, 10], { teamSize: 2 }).pct === 100, 'no allowance set: 100% of total');
// event helpers
ok(isTeamEvent(santa) && isTeamEvent({ unit: 'team' }) && !isTeamEvent({ teamSize: 1 }) && !isTeamEvent(null), 'isTeamEvent');
ok(teamHcpMethod(santa) === 'pct' && teamHcpMethod(usga) === 'usga' && teamHcpMethod({}) === 'pct', 'method default pct');
ok(normTeamHcpMethod('usga') === 'usga' && normTeamHcpMethod('x') === 'pct', 'normTeamHcpMethod');
ok(teamHcpWords(santa) === "Team handicap: 25% of the team's total handicap." && /USGA scramble split/.test(teamHcpWords(usga)) && teamHcpWords({ teamSize: 1 }) === '', 'rules-sheet words');
// rules sheet line names the choice
const cl = (ev) => competitionLines(ev, ev.details || {}).join(' | ');
ok(cl(santa).includes("Team handicap: 25% of the team's total handicap.") && !cl(santa).includes('Handicap allowance'), 'sheet: Santa 25% of team total');
ok(cl(usga).includes('Team handicap: USGA scramble split by player'), 'sheet: USGA split');
ok(cl({ teamSize: 1, handicapAllowance: 85, details: {} }).includes('Handicap allowance: 85%.') && !cl({ teamSize: 1, handicapAllowance: 85, details: {} }).includes('Team handicap'), 'sheet: individual allowance as before');
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
