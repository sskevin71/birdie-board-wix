// Who sees a group (Kevin, Dec 30 2026): the real server code (backend/board.web.js, groupAccess.js, groupJoin.js) against an in-memory
// store with made-up people. usage: node --import ./tests/local/wixsim/register.mjs tests/local/group-access.mjs
import { db, als } from './wixsim/store.mjs';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const B = await import('../../src/backend/board.web.js'), A = await import('../../src/backend/groupAccess.js');
const at = n => new Date(Date.now() + n * 864e5);
db.put('Organizations', [
  { _id: 'sterling-mga', title: 'Sample Country Club MGA', type: 'MGA/LGA', settings: {} },
  { _id: 'two-man', title: 'Sample 2-Man Challenge', type: 'individual & groups', settings: { adminList: [{ name: 'Host Hal', email: 'hal@example.invalid' }] } },
  { _id: 'trip-one', title: 'Sample Trip Classic', type: 'golf trip (away)', settings: { adminList: [{ name: 'Trip Tia', email: 'tia@example.invalid' }] } },
  { _id: 'golfer-one', title: 'Sample Golfer', type: 'individual golfer', settings: { adminList: [] } },
  { _id: 'charity-one', title: 'Sample Charity Classic', type: 'charity tournament', settings: { adminList: [] } },
  { _id: 'biz-one', title: 'Sample Strategies', type: 'client (a business)', settings: { adminList: [] } },
]);
db.put('Events', [{ _id: 'e1', organizationId: 'two-man', title: 'Sample 2-Man 2027', startDate: at(60), status: 'open' }, { _id: 't1', organizationId: 'trip-one', title: 'Sample Trip 2027', startDate: at(90), status: 'planning' }]);
db.put('Members', [['m1', 'Guess', 'Gus', 'gus@example.invalid'], ['m2', 'Real', 'Rae', 'rae@example.invalid'], ['m3', 'Asker', 'Amy', 'amy@example.invalid'], ['m4', 'Tripper', 'Tom', 'tom@example.invalid']]
  .map(([i, l, f, e]) => ({ _id: i, organizationId: 'sterling-mga', lastName: l, firstName: f, email: e, wixMemberId: 'wm-' + i })));
db.put('Entries', [{ _id: 'x1', eventId: 'e1', playerName: 'G. Guess', suggestedMemberId: 'm1', status: 'entered' }, { _id: 'x2', eventId: 'e1', playerName: 'Rae Real', memberId: 'm2', status: 'entered' }]);
db.put('TripMembers', [{ _id: 'tm1', tripId: 't1', name: 'Tom Tripper', email: 'tom@example.invalid' }]);
db.put('BBSStore', []);
const as = (who, email, f) => als.run({ who, email }, f), err = async f => { try { await f(); return ''; } catch (e) { return e.message; } };
const gus = f => as('wm-m1', 'gus@example.invalid', f), rae = f => as('wm-m2', 'rae@example.invalid', f), amy = f => as('wm-m3', 'amy@example.invalid', f), tom = f => as('wm-m4', 'tom@example.invalid', f);
const hal = f => as('wm-h', 'hal@example.invalid', f), tia = f => as('wm-t', 'tia@example.invalid', f), ids = async who => (await who(() => B.myGroups())).map(g => g.id).join();

ok(await ids(gus) === '', 'a last-name guess on a sign-up sheet no longer puts a member in a group');
ok(/players and admins/.test(await err(() => gus(() => B.groupPage('two-man')))), 'and he cannot open that group\'s page');
ok(await ids(rae) === 'two-man', 'a member with his own confirmed sign-up still sees his group');
ok(await ids(tom) === 'trip-one', 'someone the organizer put on the trip still sees it');
ok(await ids(hal) === 'two-man', 'the organizer still sees it');
ok(await ids(amy) === '', 'someone in no group sees none');

const find = (who, q) => who(() => B.groupFind(q));
ok((await find(amy, 'sa')).length === 0 && (await find(amy, '')).length === 0, 'search: fewer than 3 letters finds nothing (no list of every group)');
const f1 = await find(amy, 'sample');
ok(f1.map(x => x.id).sort().join() === 'trip-one,two-man', 'search: finds groups by name; not the MGA, a golfer\'s own page, a charity event or a business (' + f1.map(x => x.id) + ')');
ok(f1.every(x => Object.keys(x).sort().join() === 'id,state,sub,title' && x.state === ''), 'search: only names come back');
ok((await find(rae, '2-man'))[0].state === 'in', 'search: says so when he is already in');
ok(!/e1|example/.test(JSON.stringify(f1)), 'search: no events, players or emails in the answer');
ok((await amy(() => B.groupAsk('two-man'))).state === 'asked' && await ids(amy) === '', 'asking does not let anyone in');
await amy(() => B.groupAsk('two-man'));
const wait = await hal(() => B.groupAsks());
ok(wait.length === 1 && wait[0].name === 'Amy Asker' && wait[0].in === false, 'the organizer sees one request, even when asked twice');
ok((await tia(() => B.groupAsks())).length === 0 && (await amy(() => B.groupAsks())).length === 0, 'another organizer and the person asking do not see it');
ok(/organizers/.test(await err(() => amy(() => B.groupAskAnswer('two-man', 'wm-m3', true)))) && /organizers/.test(await err(() => tia(() => B.groupAskAnswer('two-man', 'wm-m3', true)))), 'nobody but the organizer can say yes');
ok(!!(await err(() => amy(() => B.groupAsk('sterling-mga')))) && !!(await err(() => amy(() => B.groupAsk('golfer-one')))) && !!(await err(() => amy(() => B.groupAsk('nope')))), 'the MGA, a golfer\'s page and an unknown group cannot be asked for here');
await hal(() => B.groupAskAnswer('two-man', 'wm-m3', true));
ok(await ids(amy) === 'two-man' && (await find(amy, '2-man'))[0].state === 'in' && !(await err(() => amy(() => B.groupPage('two-man')))), 'after the yes she sees the group and opens it');
ok(await ids(gus) === '', 'and nobody else does');
await hal(() => B.groupAskAnswer('two-man', 'wm-m3', false));
ok(await ids(amy) === '' && (await find(amy, '2-man'))[0].state === 'no', 'the organizer can take her out again');
ok((await amy(() => B.groupAsk('two-man'))).state === 'no', 'asking again after a no does not reopen it');
ok(/log in/i.test(await err(() => als.run({}, () => B.groupFind('sample')))), 'signed out: no search');
ok(!A.canFind({ _id: 'x', title: 'X', settings: { findable: false } }) && A.canFind({ _id: 'x', title: 'X', settings: {} }), 'an organizer can be left out of the search (settings.findable false)');
const wb = (await import('fs')).readFileSync(new URL('../../src/backend/workbookImport.js', import.meta.url), 'utf8');
ok(!/_id: '2026-ryder-cup'/.test(wb) && !/2026-ryder-cup-\$\{/.test(wb), 'loading the MGA workbook again cannot put MGA members into Bill Henry\'s Ryder Cup');
console.log(bad ? 'FAIL: ' + bad + ' check(s)' : 'PASS: who sees a group, search, ask and the organizer\'s answer');
process.exit(bad ? 1 : 0);
