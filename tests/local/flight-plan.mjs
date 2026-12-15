// Kevin, Dec 15 2026: Flights opens on the sign-up count, suggests a flight size (about 12, spread evenly), keeps teams
// together and fills in a starting hole or tee time for everyone. usage: node tests/local/flight-plan.mjs
import { flightPlan, savedPlan, fieldCount, suggestSize, shotgunSlots, clockMinutes, clockText, perGroup } from '../../src/backend/flightPlan.js';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const field = (n, teamSize = 1, extra = {}) => { const out = []; let id = 0;
  for (let t = 0; t < n; t++) for (let k = 0; k < teamSize; k++) out.push(Object.assign({ _id: 'e' + (++id), eventId: 'ev', status: 'entered', playerName: `Player${String(id).padStart(3, '0')}, Sam`,
    teamId: teamSize > 1 ? 'team' + t : null, tournamentHandicap: ((t * 7 + k * 3) % 30) - 3 }, extra));
  return out; };
const sizes = p => p.flights.map(f => f.units.length);
const single = { teamSize: 1, startType: 'shotgun', startTime: '0900' };

let p = flightPlan(field(80), single);
ok(p.field.players === 80 && p.field.units === 80 && p.field.unitWord === 'players', '80 players counted');
ok(p.size.count === 7 && p.size.low === 11 && p.size.high === 12, '80 players: 7 flights of 11-12, not 10 (' + sizes(p) + ')');
ok(sizes(p).reduce((a, b) => a + b, 0) === 80, 'everyone is in a flight');
ok(sizes(flightPlan(field(40), single)).join() === '14,13,13', '40 players: 3 flights of 13-14');
ok(flightPlan(field(124), single).size.count === 10, '124 players: 10 flights of 12-13');
ok(flightPlan(field(80), single, { size: 10 }).size.count === 8, 'flight size 10 typed: 80 players make 8 flights of 10');
ok(flightPlan(field(8), single).size.count === 1 && flightPlan(field(17), single).size.count === 1, 'a small field stays one flight');
ok(suggestSize(0).count === 0, 'no one signed up: no flights');
const hs = p.flights.map(f => [f.low, f.high]);
ok(hs.every((h, i) => i === 0 || h[0] >= hs[i - 1][1]), 'flights run from low handicaps to high');
ok(p.flights[0].units[0].th === -3, 'a plus handicap (stored as -3) plays in the first flight');

// shotgun holes, singles: 4 a hole
p = flightPlan(field(80), single);
const slots = p.flights.flatMap(f => f.units.map(u => u.slot));
ok(p.start.type === 'shotgun' && p.start.perGroup === 4 && p.start.groups === 20, '80 players shotgun: 20 groups of 4');
ok(slots.slice(0, 8).join() === '1A,1A,1A,1A,1B,1B,1B,1B' && slots[79] === '18A', 'holes 1A, 1B, 2A, 2B… then 18A (as the Santa\'s Revenge sheet)');
ok(new Set(slots).size === 20 && slots.every(Boolean), 'every player has a starting hole');
ok(shotgunSlots(20).join() === '1A,1B,2A,2B,3A,4A,5A,6A,7A,8A,9A,10A,11A,12A,13A,14A,15A,16A,17A,18A', 'Santa\'s Revenge layout for 20 groups');
ok(shotgunSlots(12).join() === '1A,2A,3A,4A,5A,6A,7A,8A,9A,10A,11A,12A', '12 groups: holes 1-12, no B groups');
ok(shotgunSlots(40).filter(s => /C$/.test(s)).join() === '1C,2C,3C,4C', '40 groups: four holes get a C group');

// two-man team event: teams kept together, 2 teams a hole
const two = { teamSize: 2, startType: 'shotgun', startTime: '0900', handicapAllowance: 100 };
let f2 = field(40, 2);
p = flightPlan(f2, two, { teamHcp: h => h.reduce((a, b) => a + b, 0) });
ok(p.field.teams === 40 && p.field.players === 80 && p.field.unitWord === 'teams' && p.field.counts === 'teams', '40 two-man teams counted as teams (80 players)');
ok(p.size.count === 3 && p.flights.every(f => f.units.every(u => u.entryIds.length === 2)), '3 flights, each team whole in one flight');
ok(p.start.perGroup === 2 && p.start.groups === 20, 'two teams a hole: 20 groups');
const byTeam = new Map(); for (const f of p.flights) for (const u of f.units) byTeam.set(u.entryIds.join(), f.number);
ok(byTeam.size === 40, 'no team split across flights');
ok(perGroup(3) === 2 && perGroup(4) === 1, 'three-man teams two a tee, four-man teams one a tee');
ok(fieldCount(f2, Object.assign({}, two, { details: { fieldCounts: 'players' } })).counts === 'players', 'the event can count its field in players');

// wait list and short teams
const wl = field(10).concat(field(3).map((e, i) => Object.assign(e, { _id: 'w' + i, status: 'waitlist' })));
const fc = fieldCount(wl, single);
ok(fc.players === 10 && fc.waitPlayers === 3, 'wait-listed players shown apart, not counted');
ok(flightPlan(wl, single).flights.flatMap(f => f.units).length === 10, 'wait-listed players are not flighted');
const sh = field(5, 2); sh.pop();
ok(fieldCount(sh, two).shortTeams === 1, 'a team short a player is flagged');

// tee times
const tt = { teamSize: 1, startType: 'tee times', startTime: '0800' };
p = flightPlan(field(124), tt);
ok(p.start.type === 'tee times' && p.start.groups === 31 && p.start.gap === 9, '124 players on tee times: 31 groups, 9 minutes apart');
ok(p.flights[0].units[0].slot === '8:00 AM' && p.flights[0].units[4].slot === '8:09 AM' && p.start.lastTime === '12:30 PM', 'tee times 8:00, 8:09 … 12:30 PM');
ok(flightPlan(field(8), tt, { time: '10:30 AM', gap: 10 }).flights[0].units[4].slot === '10:40 AM', 'typed start and gap are used');
ok(clockMinutes('0900') === 540 && clockMinutes('9:00 AM') === 540 && clockMinutes('13:30') === 810 && clockMinutes('12:05 PM') === 725 && clockText(810) === '1:30 PM', 'clock reading');
ok(flightPlan(field(4), { teamSize: 1, startType: 'tee times' }).flights[0].units[0].slot === '', 'no start time: tee time left blank for the board');

// saved flights come back as saved; new sign-ups listed apart
const sv = field(6).map((e, i) => Object.assign(e, { flightNumber: i < 3 ? 1 : 2, startingHole: i < 3 ? '1A' : '2A' }));
sv.push(Object.assign(field(1)[0], { _id: 'new1', playerName: 'Late, Lou' }));
const s = savedPlan(sv, single);
ok(s.flights.length === 2 && s.flights[0].units.length === 3 && s.flights[1].units[0].slot === '2A', 'saved flights and holes come back as saved');
ok(s.unplaced.length === 1 && s.unplaced[0].names[0] === 'Late, Lou', 'a sign-up after the save is listed as not in a flight');

console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
