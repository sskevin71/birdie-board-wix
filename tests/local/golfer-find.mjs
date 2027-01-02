// Golfers offered while adding one (Kevin, Jan 1 2027): the real server code against an in-memory store with made-up people: who gets whose phone and email.
// usage: node --import ./tests/local/wixsim/register.mjs tests/local/golfer-find.mjs
import { db, als } from './wixsim/store.mjs';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const B = await import('../../src/backend/board.web.js'), F = await import('../../src/backend/golferFind.js'), O = await import('../../src/backend/owner.js'), G = await import('../../src/backend/games.js');
const at = n => new Date(Date.now() + n * 864e5), em = n => n + '@example.invalid';
db.put('Organizations', [
  { _id: 'sterling-mga', title: 'Sample Club MGA', type: 'MGA/LGA', settings: {} },
  { _id: 'hal-games', title: 'Hal Host', type: 'individual golfer', settings: { games: true, adminList: [{ name: 'Hal Host', email: em('hal') }] } },
  { _id: 'trip-one', title: 'Sample Trip', type: 'golf trip (away)', settings: { adminList: [{ name: 'Tia Trip', email: em('tia') }] } },
  { _id: 'two-man', title: 'Sample 2-Man', type: 'individual & groups', settings: { adminList: [{ name: 'Hal Host', email: em('hal') }] } },
]);
db.put('Events', [{ _id: 'e1', organizationId: 'two-man', title: 'Two', startDate: at(60) }, { _id: 't1', organizationId: 'trip-one', title: 'Trip', startDate: at(90) }, { _id: 'm1', organizationId: 'sterling-mga', title: 'MGA', startDate: at(9) }]);
db.put('BBSStore', [{ _id: 'bbsGames~hal-games', parent: 'bbsGames', data: { host: 'Hal Host', key: 'hal-games-' + 'ab12'.repeat(5), people: [{ id: 'pat-sample', name: 'Pat Sample', phone: '5550100101', email: '' }, { id: 'pam', name: 'Pam Nophone', phone: '', email: '' }] } }]);
db.put('TripMembers', [{ _id: 'tm1', tripId: 't1', name: 'Patty Tripper', phone: '555-010-0102', email: em('patty') }, { _id: 'tm2', tripId: 't1', name: 'Pla Yer', email: em('player') }]);
db.put('Entries', [{ _id: 'x1', eventId: 'e1', isGuest: true, guestName: 'Pat Sample', guestEmail: em('pat'), status: 'entered' }, { _id: 'x2', eventId: 'e1', isGuest: true, guestName: 'Paul Guest', guestPhone: '5550100103', status: 'entered' }, { _id: 'x3', eventId: 'm1', isGuest: true, guestName: 'Patrick Mgaguest', guestPhone: '5550100109', status: 'entered' }]);
db.put('Members', [['b1', 'Board', 'Bea', 'bea', 'admin', ['members']], ['b2', 'Scorer', 'Sid', 'sid', 'admin', ['scores']], ['p1', 'Member', 'Pat', 'patm', 'member'], ['p2', 'Plain', 'Ned', 'ned', 'member']].map(([i, l, f, e, role, boardAreas]) => ({ _id: i, organizationId: 'sterling-mga', lastName: l, firstName: f, email: em(e), cell: '555-010-02' + (10 + i.charCodeAt(1) + i.charCodeAt(0) % 9), role, boardAreas, wixMemberId: 'wm-' + i })));
const as = (who, email, q) => als.run({ who, email: em(email) }, () => B.golferFind(q)), names = r => r.map(p => p.name).sort().join();
const hal = q => as('wm-h', 'hal', q), tia = q => as('wm-t', 'tia', q);
let r = await hal('pat');
ok(names(r) === 'Pat Sample', 'an organizer gets his own golfers only: no trip he does not run, no MGA member, no MGA guest (' + names(r) + ')');
ok(r[0].phone === '555-010-0101' && r[0].email === em('pat'), 'phone from one of his lists and email from another come together as one golfer');
ok(names(await hal('pa')) === 'Pat Sample,Paul Guest', 'guests of his own events come up; a name with no phone or email does not');
ok(names(await hal('samp')) === 'Pat Sample' && names(await hal('sample pat')) === 'Pat Sample', 'finds by last name too');
ok((await hal('p')).length === 0 && (await hal('')).length === 0 && (await hal(' . ')).length === 0, 'fewer than two letters: nothing');
ok(names(await tia('pat')) === 'Patty Tripper', 'another organizer gets only her own trip');
ok((await as('wm-x', 'player', 'pat')).length === 0, 'a player on a trip gets nobody');
ok((await as('wm-p2', 'ned', 'pat')).length === 0, 'an MGA member who runs nothing gets nobody');
ok(names(await as('wm-b1', 'bea', 'pat')) === 'Pat Member', 'a board member who keeps the roster gets the MGA roster, and no other group');
ok((await as('wm-b2', 'sid', 'pat')).length === 0, 'a board member with scores only does not');
ok((await as('', '', 'pat').catch(() => [])).length === 0, 'signed out: nobody');
r = await as(O.PLATFORM_OWNER_ID, 'owner', 'pat'); ok(names(r) === 'Pat Member,Pat Sample,Patty Tripper', 'Kevin, who sees every group, gets them all (' + names(r) + ')');
ok(r.every(p => Object.keys(p).sort().join() === 'email,from,name,phone'), 'only name, phone, email and which list come back');
const own = { _id: O.PLATFORM_OWNER.membersRowId, organizationId: 'sterling-mga', firstName: 'Own', lastName: 'Er', role: 'admin' };
db.put('Members', [{ ...own, viewAs: { name: 'Tia Trip', email: em('tia'), until: at(1) } }]);
ok((await as(O.PLATFORM_OWNER_ID, 'owner', 'pat')).length === 0, 'while viewing as someone: nobody'); db.put('Members', [own]);
const many = Array.from({ length: 40 }, (_, i) => ({ name: 'Pat Number' + i, phone: '55501001' + String(10 + i) })); ok(F.golferHits(many, 'pat').length === 6, 'never more than six');
ok(F.golferHits([{ name: 'Jo Same', phone: '5550100111' }, { name: 'Jo Same', phone: '5550100122' }], 'jo').length === 2, 'two people with one name stay two');
ok(names(F.golferHits([{ name: 'José O’Brien', phone: '5550100111' }], 'jose ob')) === 'José O’Brien', 'accents and apostrophes do not matter');
const add = f => als.run({ who: 'wm-h', email: em('hal') }, () => G.gamesHostDo({ org: 'hal-games' }, 'addPerson', f));
r = await add({ name: 'lee mcsample', phone: '5550100144', email: '' }); ok(r.people.some(p => p.name === 'Lee McSample'), 'the server puts an all-lowercase name right when it saves');
r = await add({ name: 'Jan van Dyke', phone: '', email: '' }); ok(r.people.some(p => p.name === 'Jan van Dyke'), 'and leaves one with a capital alone');
console.log(bad ? 'FAIL ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
