// Kevin, Dec 13 2026: a team handicap typed by the board, two decimals. usage: node tests/local/team-hcp-set.mjs
import { teamHandicap, teamHcps, teamNet, round2 } from '../../src/backend/teamHandicap.js';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const ev = { teamSize: 3, handicapAllowance: 25, format: '3-person scramble' };
const rows = [{ tournamentHandicap: 12 }, { tournamentHandicap: 14 }, { tournamentHandicap: 17 }];
const a = teamHandicap(teamHcps(rows), ev);
ok(a.value === 11 && a.method === 'pct' && /25% of team total 43 = 11/.test(a.text), 'with nothing set the team handicap is worked out as before (25% of 43 = 11)');
const set = rows.map(r => ({ ...r, teamHcpSet: 10.75 }));
const b = teamHandicap(teamHcps(set), ev);
ok(b.value === 10.75 && b.method === 'set' && b.text === 'Set by the board: 10.75' && b.total === 43 && !b.missing, 'a team handicap set by the board wins and keeps two decimals (10.75)');
ok(teamNet(66, b) === 55.25 && teamNet(70, { value: 10.5 }) === 59.5 && teamNet(70, a) === 59, 'net keeps two decimals: 66 - 10.75 = 55.25');
ok(teamHandicap(teamHcps([{ tournamentHandicap: null, teamHcpSet: 9.5 }, { tournamentHandicap: 8 }]), ev).value === 9.5, 'it is used even when a player has no handicap of his own');
ok(teamHandicap(teamHcps([{ tournamentHandicap: 12 }, { tournamentHandicap: 14, teamHcpSet: 0 }]), ev).value === 0, 'a set handicap of 0 counts as set');
ok(teamHandicap(teamHcps([{ tournamentHandicap: 12, teamHcpSet: '' }, { tournamentHandicap: 14, teamHcpSet: null }]), { ...ev, teamSize: 2 }).method === 'pct', 'an empty value is not a set handicap');
const p = teamHandicap(teamHcps([{ hcp: 12, teamHcpSet: 4.256 }, { hcp: 3 }], r => r.hcp), ev);
ok(p.value === 4.26 && p.hcps.join() === '12,3', 'other row shapes work (hcp), and a third decimal rounds to two (4.256 -> 4.26)');
ok(round2(10.755) === 10.76 && round2(-1.005) === -1.01 && round2(12) === 12 && round2(9.5) === 9.5 && round2(-0.001) === 0, 'round2: two decimals, .5 away from zero');
ok(teamHandicap([12, 14, 17], ev).value === 11, 'a plain list of handicaps (older callers) is unchanged');
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
