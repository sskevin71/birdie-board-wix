// An event's field as played, from the repo (scripts/field-sync.mjs; Kevin, Dec 15 2026). Made-up rows, no network.
//   node tests/local/field-sync.mjs
import { planField, runField } from '../../scripts/field-sync.mjs';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const EV = 'ev1', T0 = new Date('2026-12-15T15:00:00Z');
const E = (id, name, o) => Object.assign({ _id: EV + '-' + id, eventId: EV, status: 'entered', playerName: name, tournamentHandicap: 10 }, o);
const live = () => ({
  event: { _id: EV, organizationId: 'club', entryFee: 50, format: '3-person scramble', details: { tieRule: 'playoff', moneyPlaces: 2 } },
  entries: [E('a', 'Able, Al', { teamId: EV + '-t1', flightNumber: 1, startingHole: '1A', teeTime: '9:00 AM', teamHcpSet: 2 }), E('b', 'Baker, Bo', { teamId: EV + '-t1', flightNumber: 1, startingHole: '1A', teeTime: '9:00 AM', teamHcpSet: 2 }),
    E('c', 'Cole, Cy', { teamId: EV + '-t1', flightNumber: 1, startingHole: '1A', teeTime: '9:00 AM', teamHcpSet: 2 }), E('d', 'Dunn, Di', { teamId: 'team-99', flightNumber: null }),
    E('e', 'Eve, Ed', { teamId: EV + '-t2' }), E('f', 'Fox, Fi', { teamId: EV + '-t2', status: 'cancelled' }), { _id: EV + '-g-guest', eventId: EV, status: 'entered', guestName: 'Gus Typo', teamId: EV + '-t2' },
    E('h', 'Hill, Hal', { teamId: EV + '-t2' })],
  scores: [{ _id: EV + '-d1-' + EV + '-t1', eventId: EV, teamId: EV + '-t1', gross: 60, net: 58, handicapUsed: 2, flightNumber: 1, teamHandicap: { value: 2, method: 'set' }, holes: Array(18).fill(3).map((x, i) => i < 7 ? 4 : 3) },
    { _id: EV + '-d1-team-99', eventId: EV, teamId: 'team-99', gross: 70, net: 62, holes: [5], enteredBy: 'x', format: 'f', day: 1 }],
  flights: [], members: [{ _id: 'm-9', organizationId: 'club', firstName: 'Ike', lastName: 'Ives', active: true }]
});
const json = { eventId: EV, until: '2026-12-16T06:00:00Z', field: { teeTime: '9:00 AM', setBy: 'Board',
  teams: [{ team: 't1', flight: 1, tee: '1A', teamHcp: 2, gross: 60, net: 58, players: ['Able, Al', 'Baker, Bo', 'Cole, Cy'] },
    { team: 't2', flight: 2, tee: '2A', teamHcp: 7.75, gross: 69, net: 61.25, players: ['Eve, Ed', 'Fox, Fi', 'Gus Right'] },
    { team: 't3', flight: 2, tee: '3A', teamHcp: 6, gross: 70, net: 64, players: ['Dunn, Di', 'Ives, Ike'] }],
  rename: { 'Gus Typo': 'Gus Right' }, add: ['Ives, Ike'], cancel: ['Hill, Hal'], moveScore: { from: 'team-99', to: 't3' }, flights: [{ number: 2, prizeGross: [596, 320], prizeNet: [596, 320] }] } };
let p = planField(json, live(), T0);
const find = (coll, op, id) => p.ops.find(o => o.coll === coll && o.op === op && o.id === id);
ok(!p.errors.length, 'plans with no errors ' + JSON.stringify(p.errors));
ok(!p.ops.some(o => o.coll === 'Entries' && /-(a|b|c)$/.test(o.id)), 'a team that already matches is left alone');
ok(find('Entries', 'patch', EV + '-f') && find('Entries', 'patch', EV + '-f').set.status === 'entered', 'a cancelled player who played is entered again');
const g = find('Entries', 'patch', EV + '-g-guest'); ok(g && g.set.guestName === 'Gus Right' && !('playerName' in g.set), 'a guest is renamed in guestName');
const e = find('Entries', 'patch', EV + '-e'); ok(e && e.set.teamHcpSet === 7.75 && e.set.flightNumber === 2 && e.set.startingHole === '2A' && e.set.teamHcpSetBy === 'Board' && e.set.teamHcpSetAt, 'flight, tee and the board\'s team handicap (two decimals) with who set it');
const ins = find('Entries', 'insert', EV + '-m-9'); ok(ins && ins.item.memberId === 'm-9' && ins.item.teamId === EV + '-t3' && ins.item.status === 'entered' && ins.item.feeOwed === 50, 'a roster member is added by name, onto the team');
ok(find('Entries', 'patch', EV + '-h') && find('Entries', 'patch', EV + '-h').set.status === 'cancelled' && !p.ops.some(o => o.op === 'delete' && o.coll === 'Entries'), 'cancel sets the status; no entry is ever deleted');
const d = find('Entries', 'patch', EV + '-d'); ok(d && d.set.teamId === EV + '-t3', 'a player moves to the team in the file');
const sc = find('Scores', 'insert', EV + '-d1-' + EV + '-t3'); ok(sc && sc.item.gross === 70 && sc.item.net === 64 && sc.item.holes[0] === 5 && sc.item.teamHandicap.method === 'set' && find('Scores', 'delete', EV + '-d1-team-99'), 'moveScore: the row moves to the new team id with its holes, the old row goes');
const s2 = find('Scores', 'insert', EV + '-d1-' + EV + '-t2'); ok(s2 && s2.item.net === 61.25 && s2.item.handicapUsed === 7.75 && s2.item.flightNumber === 2, 'a team with no score row gets one');
ok(!p.ops.some(o => o.coll === 'Scores' && o.id === EV + '-d1-' + EV + '-t1'), 'a matching score is left alone (its holes stay as they are)');
ok(p.notes.some(n => /holes add to a different gross/.test(n)), 'says when a card\'s holes add to another gross than the board');
const fl = find('Flights', 'insert', EV + '-f2'); ok(fl && fl.item.prizeGross.join() === '596,320' && fl.item.number === 2 && fl.item.published === true, 'a flight row with the board\'s prize money');
ok(!planField(json, live(), new Date('2026-12-17T00:00:00Z')).ops.length, 'after until: nothing');
const L2 = live(); L2.entries.push(E('x', 'Eve, Ed', {})); p = planField(json, L2, T0); ok(p.errors.length > 0, 'two entries with one name: an error, so nothing is written');
// runner: errors write nothing, logs never carry names or ids
const calls = []; const L = live();
const req = async (m, url, body) => { calls.push([m, url, body]);
  if (m === 'GET') return { dataItem: { data: L.event } };
  if (m === 'POST' && /\/query$/.test(url)) { const c = body.dataCollectionId; const rows = c === 'Entries' ? L.entries : c === 'Scores' ? L.scores : c === 'Flights' ? L.flights : c === 'Members' ? L.members : []; return { dataItems: (body.query.paging.offset ? [] : rows).map(d => ({ data: d })) }; }
  return {}; };
let out = await runField({ json, req, dry: true, now: T0, tag: 'x.json' });
ok(out.failed === 0 && out.lines.some(l => /^would x\.json: Entries patch/.test(l)) && !calls.some(c => c[0] !== 'GET' && c[0] !== 'POST'), 'dry run writes nothing ' + out.lines.length);
ok(!out.lines.join(' ').match(/Able|Eve|Gus|m-9|ev1-/), 'logs carry no names or ids');
calls.length = 0; out = await runField({ json, req, dry: false, now: T0, tag: 'x.json' });
ok(out.failed === 0 && calls.some(c => c[0] === 'PATCH') && calls.some(c => c[0] === 'POST' && c[2].dataItem) && calls.some(c => c[0] === 'DELETE' && /dataCollectionId=Scores/.test(c[1])), 'writes patches, inserts and the one score-row delete');
// moveScore after a first run that missed the old row (it was kept with the event in front of its team id)
const L3 = live(); L3.scores[1].teamId = EV + '-team-99'; L3.scores[1]._id = EV + '-d1-' + EV + '-team-99';
L3.scores.push({ _id: EV + '-d1-' + EV + '-t3', eventId: EV, teamId: EV + '-t3', gross: 70, net: 64, handicapUsed: 6, flightNumber: 2, teamHandicap: { value: 6, method: 'set' }, holes: null });
p = planField(json, L3, T0);
ok(p.ops.some(o => o.coll === 'Scores' && o.op === 'delete' && o.id === EV + '-d1-' + EV + '-team-99') && p.ops.some(o => o.coll === 'Scores' && o.op === 'patch' && o.id === EV + '-d1-' + EV + '-t3' && o.set.holes && o.set.holes[0] === 5), 'moveScore again: the leftover old row goes, its holes come to the new row');
console.log(bad ? bad + ' FAILED' : 'PASS'); process.exit(bad ? 1 : 0);
