// One MGA log-in that also opens My Events (Kevin, Dec 31 2026): the real server code (backend/oneLogin.js, board.web.js, clients.web.js,
// mga.web.js) and the data step (scripts/my-events.mjs) against an in-memory store with made-up people.
// usage: node --import ./tests/local/wixsim/register.mjs tests/local/one-login.mjs
import { db, als } from './wixsim/store.mjs';
import { planMyEvents, runMyEvents } from '../../scripts/my-events.mjs';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const base = globalThis.__WIX.named; globalThis.__WIX.named = (m, k) => k === 'authentication' ? { generateSessionToken: async e => 'token:' + e } : base(m, k);
const B = await import('../../src/backend/board.web.js'), C = await import('../../src/backend/clients.web.js'), M = await import('../../src/backend/mga.web.js'), O = await import('../../src/backend/oneLogin.js');
const at = n => new Date(Date.now() + n * 864e5), MGA = 'sterling-mga';
db.put('Organizations', [{ _id: MGA, title: 'Sample Country Club MGA', type: 'MGA/LGA', settings: {} },
  { _id: 'his-trip', title: 'Sample Classic', type: 'golf trip (away)', settings: { organizer: 'Olan Sample', adminList: [{ name: 'Owner Person', email: 'owner@example.invalid' }, { name: 'Olan Sample', email: 'olan.other@example.invalid' }] } },
  { _id: 'not-his', title: 'Other Trip', type: 'golf trip (away)', settings: { adminList: [{ name: 'Owner Person', email: 'owner@example.invalid' }] } },
  { _id: 'typed-him', title: 'Typed Trip', type: 'golf trip (away)', settings: { adminList: [{ name: 'Olan Sample', email: 'someone@example.invalid' }] } }]);
db.put('Events', [{ _id: 't1', organizationId: 'his-trip', title: 'Sample Classic 13', startDate: at(90), status: 'planning', gameSettings: { rounds: [{ day: 'Thu', course: 'Sample Links', tees: 'White' }] } }, { _id: 't2', organizationId: 'not-his', title: 'Other Trip 1', startDate: at(80), status: 'planning' }, { _id: 't3', organizationId: 'typed-him', title: 'Typed 1', startDate: at(70), status: 'planning' }]);
const man = (i, f, l, x) => ({ _id: i, organizationId: MGA, firstName: f, lastName: l, ghin: '900000' + i.slice(1), email: f.toLowerCase() + '@example.invalid', role: 'member', active: true, ...x });
db.put('Members', [man('m1', 'Olan', 'Sample'), man('m2', 'Plain', 'Member'), man('m3', 'Olan', 'Other')]);
db.put('TripMembers', [{ _id: 'p1', tripId: 't1', organizationId: 'his-trip', name: 'Pat Player', email: 'pat@example.invalid', golfer: true, owes: 100, paid: 0 }]);
db.put('BBSStore', []); db.put('News', []); db.put('Handicaps', []); db.put('Tees', []); db.put('Entries', []); db.put('Results', []); db.put('Courses', []);
const as = (who, email) => f => als.run({ who, email }, f), olan = as('wm-1', 'olan@example.invalid'), plain = as('wm-2', 'plain@example.invalid'), other = as('wm-9', 'olan.other@example.invalid');
const ids = async w => (await w(() => B.myGroups())).map(g => g.id).sort().join(), err = async f => { try { const r = await f(); return (r && r.say) || ''; } catch (e) { return e.message; } }, row = i => db.get('Members', i);

// before the setting
ok(await ids(olan) === '' && !(await olan(() => B.myEventsAllowed())) && !(await olan(() => B.myTrips())).me.myEvents, 'without the setting his MGA log-in opens no group and no My Events');
// the data step
const J = { until: at(5).toISOString(), myEvents: { organizationId: MGA, players: [{ firstName: 'Olan', lastName: 'Sample', on: true, groups: ['his-trip'] }] } };
const p = planMyEvents(J, db.all('Members')); ok(p.set.length === 1 && p.set[0].id === 'm1' && p.counts.toChange === 1, 'the data step finds exactly his row');
ok(planMyEvents({ myEvents: { players: [{ firstName: 'Olan', lastName: 'Sample', on: true, groups: ['sterling-mga'] }] } }, db.all('Members')).counts.bad === 1, 'it never gives a group of the MGA');
ok(planMyEvents(J, [...db.all('Members'), man('m7', 'Olan', 'Sample')]).set.length === 0, 'two rows with the name: nothing is written');
const calls = [], req = async (m, u, b) => { calls.push([m, u, b]); if (m === 'POST') return { dataItems: db.all('Members').map(data => ({ data })) }; const r = row(b.patch.dataItemId); for (const f of b.patch.fieldModifications) r[f.fieldPath] = f.setFieldOptions.value; db.put('Members', [r]); };
const run = x => runMyEvents({ json: J, req, tag: 'x', ...x });
ok((await run({ dry: true })).done === 0 && !row('m1').myEvents, 'a dry run writes nothing'); ok((await run({ now: at(6) })).done === 0 && !row('m1').myEvents, 'past its date it does nothing');
const was = JSON.stringify(row('m1')), r1 = await run({}); { const { myEvents, ...rest } = row('m1'); ok(r1.done === 1 && myEvents.on === true && JSON.stringify(rest) === was, 'it writes that one setting; his email and everything else on the row stay'); } ok(!/Olan|Sample|example/.test(r1.lines.join()), 'its log names nobody');
ok((await run({})).done === 0, 'a second run changes nothing');

// he signs in with last name + number, as on the MGA page
const L = await M.rosterLogin('Sample', '9000001'); ok(L.ok && L.sessionToken === 'token:olan@example.invalid' && row('m1').email === 'olan@example.invalid', 'his MGA log-in works as before, on his MGA email');
ok(await ids(olan) === 'his-trip', 'My Events shows his trip; not another client’s, and not one where someone only typed his name');
ok(await olan(() => B.myEventsAllowed()) && (await olan(() => B.myTrips())).me.myEvents === true && !!(await olan(() => B.myTrips())).me.mga, 'My Event Center opens for his MGA log-in, with the MGA button in it');
ok((await olan(() => B.tripDesk('his-trip', 't1'))).role === 'admin', 'he runs the trip: the organizer’s screens');
ok((await olan(() => B.tripDo('his-trip', 't1', 'markPaid', { id: 'p1', full: true }))).people.find(x => x.id === 'p1' || x.name === 'Pat Player').due === 0, 'he marks a man paid in full');
ok((await olan(() => C.clientData('his-trip'))).viewer.admin === true, 'the trip’s own page knows him as its organizer too'); ok((await olan(() => C.clientData('not-his'))).viewer.admin === false, 'another client’s page does not');
const H = await olan(() => B.organizerHome()); ok(H.limited === true && !/not-his|typed-him|boardInit/.test(JSON.stringify(H.myOrgs || [])), 'he gets no board or owner tools');
ok(/not an admin|Board|admin/i.test(await err(() => olan(() => B.boardInit()))), 'MGA Admin stays shut'); ok(/only for people/.test(await err(() => olan(() => B.tripDesk('not-his', 't2')))), 'another client’s trip is refused');
const D = await olan(() => M.getDashboard()); ok(D.myEvents === true && D.member.isAdmin === false, 'MGA Home is told to show his My Events tile');

// every other member
ok(await ids(plain) === '' && !(await plain(() => B.myEventsAllowed())) && !('myEvents' in (await plain(() => M.getDashboard()))) && !(await plain(() => B.myTrips())).me.myEvents, 'an ordinary MGA member: no tile, no My Event Center, no group');
ok(/only for people/.test(await err(() => plain(() => B.tripDesk('his-trip', 't1')))), 'and the trip is refused to him');
// the email on the trip's list still works by itself, and does not become an MGA log-in
ok(await ids(other) === 'his-trip' && !(await other(() => B.myTrips())).me.mga && (await other(() => M.getDashboard())).onRoster === false, 'his other email still opens the trip, and nothing in the MGA');

// taking it away
const org = () => db.get('Organizations', 'his-trip');
ok(/remove yourself/.test(await err(() => olan(() => B.organizerSaveGroupAdmins('his-trip', [{ name: 'Owner Person', email: 'owner@example.invalid' }])))), 'he can’t take himself off his own list by mistake');
{ const o = org(), keep = o.settings.adminList; db.put('Organizations', [{ ...o, settings: { ...o.settings, adminList: keep.slice(0, 1) } }]); ok(await ids(olan) === '', 'off the trip’s admin list: he no longer runs it'); db.put('Organizations', [o]); }
db.put('Members', [{ ...row('m1'), active: false }]); ok(!O.myEventsOn([row('m1')]) && !O.runsByRecord(org(), [row('m1')]), 'an inactive member row gives nothing'); db.put('Members', [{ ...row('m1'), active: true }]);
J.myEvents.players[0].on = false; await run({}); ok(await ids(olan) === '' && !(await olan(() => B.myEventsAllowed())), 'turned off again: back to MGA things only');
console.log(bad ? 'FAIL: ' + bad + ' check(s)' : 'all ok'); process.exit(bad ? 1 : 0);
