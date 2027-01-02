// A golfer the site knows gets his Handicap Index without anyone typing it (Kevin, Jan 1 2027). The real server code (backend/knownNames.js,
// knownIndex.js, mga.web.js holesInfo / holesSetTee / holesSave / golferIndex / rounds) against an in-memory store with made-up people.
// usage: node --import ./tests/local/wixsim/register.mjs tests/local/known-index.mjs
import { db, als } from './wixsim/store.mjs';
import { PAR, SI, checker } from './wixsim/mga-sample.mjs';
import { whoIs, readName } from '../../src/backend/knownNames.js';
const M = await import('../../src/backend/mga.web.js');
const { ok, done } = checker('known-index'), MGA = 'sterling-mga';
const as = (who, email) => f => als.run({ who, email }, f);
const host = as('wm-host', 'host@example.invalid'), guest = as('wm-guest', 'guest@example.invalid'), friend = as('wm-f', 'friend@example.invalid');

// ---- names
const G = [['a', 'Peter', 'Sample'], ['b', 'Jeff', 'Twin'], ['c', 'Jeffrey', 'Twin JR'], ['d', 'D-Dub', 'Willow'], ['e', 'William', "O'Test"], ['f', 'Mary Ann', 'Van Sample'], ['g', 'John', 'Smithson'], ['h', 'Jackson', 'Smithson'], ['i', 'Robert', 'Nickson', 'Buzz']].map(([id, first, last, nick]) => ({ id, first, last, nick, same: [] }));
const hit = n => { const r = whoIs(n, G); return r.hit ? r.hit.id : r.many.length ? r.many.map(x => x.id).join('+') : ''; };
ok(hit('Pete Sample') === 'a' && hit('pete  sample') === 'a' && hit('Sample, Pete') === 'a' && hit('PETER R. SAMPLE') === 'a', 'Pete finds Peter, in any case, last name first, with a middle initial');
ok(hit('Jeff Twin') === 'b+c' && hit('Jeffrey Twin Jr.') === 'c', 'two golfers fit: nobody is picked; "Jr" says which one');
ok(hit('Peter Sample Jr') === 'a' && !whoIs('Peter Sample Jr', G).hit, '"Jr" typed and no Jr on file: it asks');
ok(hit('Jack Smithson') === 'g+h' && hit('John Smithson') === 'g', 'Jack is John or Jackson: it asks');
ok(hit('D-Dub Willow') === 'd' && hit('Bill OTest') === 'e' && hit('Mary Ann Van Sample') === 'f' && hit('Buzz Nickson') === 'i', 'nicknames on file, O\'Test, two-word names');
ok(['Sample', 'P Sample', 'Paul Sample', 'Pete Samples', 'Peter', '', null].every(n => hit(n) === ''), 'a last name alone, an initial, another first name or another last name finds nobody');
ok(whoIs('Pat Two', [{ id: '1', first: 'Pat', last: 'Two', same: ['900'] }, { id: '2', first: 'Patrick', last: 'Two', same: ['900'] }]).hit.ids.length === 2, 'the same person in two groups is one person');
ok(readName('Twin, Jeff, Jr').w.join(' ') === 'jeff twin', 'last, first, suffix');

// ---- a made-up game like "me, Pete and Jason", added by name only
const mem = (i, f, l, x) => ({ _id: i, organizationId: MGA, firstName: f, lastName: l, ghin: '90000' + i.slice(1), email: f.toLowerCase() + '@example.invalid', active: true, role: 'member', ...x });
const H = (m, index, d, n = '') => ({ _id: 'h-' + m + n, organizationId: MGA, memberId: m, index, asOf: new Date(d) });
const kg = (i, name, x) => ({ _id: 'kg-' + i, organizationId: 'host-games', eventId: 'game', memberId: null, playerName: null, guestName: name, isGuest: true, status: 'entered', tournamentHandicap: 0, guestNoHandicap: true, handicapSource: 'guest with no handicap: plays gross', ...x });
function setup() { db.clear();
  db.put('Organizations', [{ _id: MGA, title: 'Sample Country Club MGA', settings: {} }, { _id: 'host-games', title: 'Host Sample', settings: { games: true, adminList: [{ email: 'host@example.invalid', name: 'Host Sample' }] } }, { _id: 'other', title: 'Other', settings: { adminList: [{ email: 'guest@example.invalid' }] } }]);
  db.put('Members', [mem('m1', 'Host', 'Sample', { wixMemberId: 'wm-host' }), mem('m2', 'Peter', 'Erie'), mem('m3', 'Jason', 'Holt'), mem('m4', 'Kurt', 'Plus'), mem('m5', 'Jeff', 'Twin'), mem('m6', 'Jeffrey', 'Twin JR'), mem('m7', 'Noel', 'Blank'), mem('m8', 'Gone', 'Away', { active: false }),
    { _id: 'x0', organizationId: 'host-games', firstName: 'Guest', lastName: 'Person', email: 'guest@example.invalid', active: true }, { _id: 'c1', organizationId: 'sterling-club', firstName: 'Club', lastName: 'Only', index: 9, active: true }]);
  db.put('Handicaps', [H('m1', 14.8, '2026-09-22'), H('m1', 16, '2026-12-20', 'b'), H('m2', 19, '2026-12-20'), H('m3', 8.2, '2026-12-20'), H('m4', -2, '2026-12-20'), H('m5', 12.1, '2026-12-20'), H('m6', 3.4, '2026-12-20'), H('m7', null, '2026-12-20'), H('m8', 5, '2026-09-22')]);
  db.put('Courses', [{ _id: 'samp', club: 'Sample Course', par: 72, holePars: PAR, mensHoleHandicaps: SI }]);
  db.put('Tees', [{ _id: 't-w', courseId: 'samp', title: 'White', par: 72, rating: 72, slope: 113, sortOrder: 1 }, { _id: 't-g', courseId: 'samp', title: 'Gold', par: 72, rating: 70, slope: 113, sortOrder: 2 }]);
  db.put('Events', [{ _id: 'game', organizationId: 'host-games', title: 'Sample practice', format: 'Stroke play', teamSize: 1, courseId: 'courses:samp', courseName: 'Sample Course', teeName: 'White', startDate: new Date(), status: 'open' }]);
  db.put('Entries', [kg('host', 'Host Sample'), kg('pete', 'pete erie'), kg('jason', 'Jason Holt'), kg('kurt', 'Kurt Plus'), kg('twin', 'Jeff Twin'), kg('noel', 'Noel Blank'), kg('guest', 'Guest Person'), kg('new', 'Nobody Known'), kg('typed', 'Typed Person', { hhIndex: 17, hhTee: 'Gold', hhHcp: null }), kg('gross', 'Jason Holt Jr', { handicapLocked: true }), kg('club', 'Club Only'), kg('away', 'Gone Away'), kg('set', 'Set Byhand', { tournamentHandicap: 12, guestNoHandicap: false, handicapLocked: true })]);
  for (const c of ['TripMembers', 'Scores', 'PlayerRounds', 'NameAliases', 'BBCourses', 'Results', 'Flights', 'ClubCharges', 'ClubMoneySettings', 'Notifications', 'BBSStore']) db.put(c, []); }
setup();
const info = async w => { const r = await w(() => M.holesInfo('game', 1)); if (r.say) throw new Error(r.say); return Object.fromEntries(r.players.map(p => [p.key, p])); }, row = i => db.get('Entries', 'kg-' + i);
let p = await info(host);
ok(p['kg-pete'].index === 19 && p['kg-pete'].hcp === 19 && !p['kg-pete'].gross && p['kg-pete'].auto && p['kg-pete'].file.name === 'Peter Erie', '"pete erie" comes up with Peter Erie\'s 19 and his strokes');
ok(p['kg-host'].index === 16 && p['kg-jason'].index === 8.2 && p['kg-jason'].hcp === 8, 'the host gets the newest index (16, not September\'s 14.8); Jason gets 8.2');
ok(p['kg-kurt'].index === -2 && p['kg-kurt'].hcp === -2, 'a plus 2 is kept as a plus 2');
ok(p['kg-twin'].index === null && !p['kg-twin'].auto && p['kg-twin'].many.length === 2 && p['kg-twin'].many.every(x => x.index !== null), 'two golfers fit: the box stays empty and both are offered');
ok(p['kg-noel'].index === null && p['kg-noel'].file.name === 'Noel Blank' && p['kg-noel'].file.index === null, 'on file without an index: empty, and it says so');
ok(p['kg-new'].index === null && !p['kg-new'].file && p['kg-new'].hcp === null, 'not on file: empty, plays gross until an index is typed');
ok(!p['kg-club'].file && !p['kg-club'].many.length, 'the club\'s private member list is not used'); ok(!p['kg-away'].file, 'a former member is not used');
ok(p['kg-typed'].index === 17 && p['kg-typed'].hcp === 15 && !p['kg-typed'].gross, 'an index that was typed before now gives strokes (17 from Gold plays to 15; it played gross)');
ok(p['kg-gross'].gross && p['kg-gross'].index === null, 'a guest the organizer set to play gross stays gross');
ok(p['kg-set'].hcp === 12 && p['kg-set'].index === null && !p['kg-set'].auto, 'a handicap the organizer typed is left alone');
ok(row('pete').guestNoHandicap === true && row('pete').hhIndex === undefined, 'looking at the page writes nothing');

// ---- who may see it
const g = await info(guest);
ok(g['kg-pete'].index === null && !g['kg-pete'].file && !g['kg-pete'].auto && g['kg-pete'].hcp === null, 'a player who is not in the MGA is not shown an MGA golfer\'s index');
ok((await guest(() => M.golferIndex('Peter Erie'))).hit === null && (await host(() => M.golferIndex('Pete Erie'))).hit.index === 19, 'Play a round now: an MGA member finds him, an outsider does not');
db.put('Entries', [kg('friend', 'Friend Person')]); db.put('Members', [{ _id: 'x1', organizationId: 'host-games', firstName: 'Friend', lastName: 'Person', email: 'friend@example.invalid', active: true }]);
ok((await friend(() => M.golferIndex('Kurt Plus'))).hit === null, 'belonging to the host\'s group does not open the MGA\'s list');

// ---- saving
await guest(() => M.holesSave('game', 1, 1, [{ key: 'kg-guest', score: 5, was: '' }]));
ok(row('pete').guestNoHandicap === true && row('typed').guestNoHandicap === false && row('typed').tournamentHandicap === 15, 'an outsider\'s save keeps only what he could see (the typed index)');
const r1 = await host(() => M.holesSave('game', 1, 1, [{ key: 'kg-pete', score: 5, was: '' }, { key: 'kg-jason', score: 4, was: '' }]));
ok(r1.ok && r1.saved === 2 && row('pete').hhIndex === 19 && row('pete').tournamentHandicap === 19 && row('pete').guestNoHandicap === false && row('kurt').tournamentHandicap === -2, 'the first saved hole puts every known index on the player\'s own row');
ok(row('pete').holeScores[0] === 5 && row('jason').holeScores[0] === 4 && row('guest').holeScores[0] === 5, 'and the scores are all there');
ok(row('twin').guestNoHandicap && row('noel').guestNoHandicap && row('gross').guestNoHandicap && row('set').tournamentHandicap === 12, 'nothing is guessed for the others');
const lb = await host(() => M.liveLeaderboard('game')), L = Object.fromEntries(lb.flights.flatMap(f => f.rows).map(x => [x.name, x]));
ok(L['pete erie'].hcp === 19 && L['Kurt Plus'].hcp === -2, 'the live board uses the same handicaps');
db.put('Handicaps', [H('m2', 21, '2027-01-05', 'z')]); p = await info(host); ok(p['kg-pete'].index === 19 && p['kg-pete'].file.index === 21, 'a newer list does not move a round that has started; the newer index is offered');

// ---- changing it by hand
const set = (k, tee, ix, w = host) => w(() => M.holesSetTee('game', k, tee, ix, 1));
let s = await set('kg-pete', 'Gold', '17.5'); ok(s.index === 17.5 && s.hcp === 16 && row('pete').tournamentHandicap === 16, 'typed over: 17.5 from Gold plays to 16'); // 17.5 - 2 = 15.5
s = await set('kg-pete', 'White', 'none'); p = await info(host); ok(s.index === null && p['kg-pete'].index === null && p['kg-pete'].gross && !p['kg-pete'].auto && row('pete').tournamentHandicap === 0, 'emptied: he plays gross, and it does not fill itself in again');
ok(p['kg-pete'].file.index === 21, 'the index on file is still offered'); s = await set('kg-pete', 'White', '21'); p = await info(host); ok(p['kg-pete'].hcp === 21 && !p['kg-pete'].gross, 'and one tap puts it back');
s = await set('kg-twin', 'White', '12.1'); ok(s.hcp === 12 && row('twin').guestNoHandicap === false, 'picking one of the two gives him his strokes');
s = await set('kg-kurt', 'White', '+2'); ok(s.index === -2 && s.hcp === -2, '+2 stays a plus 2'); s = await set('kg-gross', 'White', '8.2'); ok(s.hcp === 8 && row('gross').guestNoHandicap === false, 'an organizer can give a gross guest an index');
let no = ''; try { await set('kg-jason', 'White', '3', guest); } catch (e) { no = e.message; } ok(/organizer/.test(no), 'a player cannot change someone else\'s index');
s = await set('kg-jason', 'White', 'none', guest).catch(() => null); ok(row('jason').tournamentHandicap === 8 && row('jason').hhIndex === 8.2, 'nor empty it');

// ---- the MGA's own events are left alone
db.put('Events', [{ _id: 'mga-ev', organizationId: MGA, title: 'Sample MGA', format: 'Individual stroke play', courseId: 'courses:samp', startDate: new Date(), status: 'open', scoringTime: { d1: { open: true } } }]);
db.put('Entries', [{ _id: 'e1', organizationId: MGA, eventId: 'mga-ev', memberId: 'm1', playerName: 'Sample, Host', status: 'entered', tournamentHandicap: 15 }, { _id: 'e2', organizationId: MGA, eventId: 'mga-ev', guestName: 'Pete Erie', isGuest: true, guestNoHandicap: true, tournamentHandicap: 0, status: 'entered' }]);
const mg = await host(() => M.holesInfo('mga-ev', 1)), E2 = mg.players.find(x => x.key === 'e2'); ok(E2.gross && E2.hcp === null && !('file' in E2) && !('auto' in E2), 'an MGA event: nothing fills in, a guest still plays gross');

// ---- a round of your own
const rs = await host(() => M.roundStart({ courseId: 'courses:samp', date: '2027-01-02', players: [{ name: 'Host Sample', tee: 'White', index: '16' }, { name: 'Pete Erie', tee: 'White', index: '' }, { name: 'Jeff Twin', tee: 'White', index: '' }] }));
const ri = await host(() => M.roundInfo(rs.id)); ok(ri.players[0].hcp === 16 && ri.players[1].index === null && ri.players[1].file.index === 21 && ri.players[2].many.length === 2, 'a round already started: the empty box stays empty and the index on file is offered');
done();
