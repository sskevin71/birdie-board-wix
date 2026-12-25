// A golfer's own games page (Kevin, Dec 25 2026): the real server code (backend/games.js, gamesCore.js, board.web.js) against an
// in-memory store with made-up people. usage: node --import ./tests/local/wixsim/register.mjs tests/local/games-core.mjs
import { db, als, jitter } from './wixsim/store.mjs';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const GW = await import('../../src/backend/games.web.js'), said = f => async (...a) => { const r = await f(...a); if (r && r.say) throw new Error(r.say); return r; }, G = { gamesPage: said(GW.gamesPage), gamesAnswer: said(GW.gamesAnswer), gamesHost: said(GW.gamesHost) }, C = await import('../../src/backend/gamesCore.js'), B = await import('../../src/backend/board.web.js');
const DAY = 864e5, iso = n => new Date(Date.now() + n * DAY).toISOString().slice(0, 10), at = n => new Date(iso(n) + 'T12:00:00Z');
const KEY = 'sample-golfer-' + 'ab12'.repeat(5), names = ['Sample Ann', 'Sample Bob', 'Sample Cal', 'Sample Dee', 'Sample Eve', 'Sample Fay'];
db.put('Organizations', [{ _id: 'sample-golfer', title: 'Sample Golfer', type: 'individual golfer', settings: { games: true, adminList: [{ name: 'Sample Golfer', email: 'host@example.invalid' }] } },
  { _id: 'other-golfer', title: 'Other Golfer', type: 'individual golfer', settings: { adminList: [{ email: 'other@example.invalid' }] } }, { _id: 'sterling-mga', title: 'Sample MGA', settings: {} }]);
db.put('BBSStore', [{ _id: 'bbsGames~sample-golfer', data: { host: 'Sample Golfer', key: KEY, people: names.map((n, i) => ({ id: C.personId(n, []), name: n, phone: '555010010' + i, email: i === 0 ? 'ann@example.invalid' : '' })) } }]);
const ev = (id, d, spots, x) => ({ _id: id, organizationId: 'sample-golfer', title: 'Sample Course', courseName: 'Sample Course', courseId: 'courses:sample', startDate: at(d), startTime: '10:15 AM', fieldLimit: spots, status: 'open', description: '', ...x });
db.put('Events', [ev('g1', 2, 4), ev('g2', 3, 3), ev('old', -1, 4), ev('gone', 4, 4, { status: 'cancelled' }), { _id: 'x1', organizationId: 'other-golfer', title: 'Not his', startDate: at(2), status: 'open' }]);
const as = (who, email, f) => als.run({ who, email }, f), out = f => als.run({}, f), host = f => as('wm-h', 'host@example.invalid', f);
const err = async f => { try { await f(); return ''; } catch (e) { return e.message; } };
const q = { key: KEY }, o = { org: 'sample-golfer' }, g = (d, id) => d.games.find(x => x.id === id), nm = l => l.map(x => x.name.replace('Sample ', '')).join(',');

let d = await out(() => G.gamesPage(q));
ok(d.role === 'link' && d.me === '' && d.games.map(x => x.id).join() === 'g1,g2,gone' && g(d, 'gone').cancelled, 'the link opens with no log-in: coming games only, soonest first, cancelled ones marked');
ok(!/example\.invalid|555010/.test(JSON.stringify(d)) && d.link === '' && !JSON.stringify(d).includes(KEY), 'no phone, email or link key is sent to a golfer');
ok(g(d, 'g1').left === 3 && nm(g(d, 'g1').in) === 'Golfer' && g(d, 'g1').quiet.length === 6, 'the host holds one of the 4 spots before anyone answers');
ok(/does not work/.test(await err(() => out(() => G.gamesPage({ key: 'sample-golfer-' + 'f'.repeat(20) })))) && /does not work/.test(await err(() => out(() => G.gamesPage({ key: 'junk' })))) && /invited/.test(await err(() => out(() => G.gamesPage(o)))), 'a wrong link, and no link with no log-in, are refused');
ok(/does not work/.test((await out(() => GW.gamesPage({ key: 'junk' }))).say) && /invited/.test((await out(() => GW.gamesPage(o))).say) && /Only the host/.test((await out(() => GW.gamesHost(q, 'newLink'))).say), 'a refusal goes back in plain words, never thrown: the live site hides the text of a thrown error');
ok(/not found/i.test(await err(() => as('wm-o', 'other@example.invalid', () => G.gamesPage({ org: 'other-golfer' })))), 'a group without the page is refused');

for (const p of ['sample-ann', 'sample-bob', 'sample-cal', 'sample-dee', 'sample-eve']) { d = await out(() => G.gamesAnswer(q, 'g1', p, 'yes')); await new Promise(r => setTimeout(r, 4)); }
ok(nm(g(d, 'g1').in) === 'Golfer,Ann,Bob,Cal' && nm(g(d, 'g1').wait) === 'Dee,Eve' && g(d, 'g1').left === 0, 'when 4 spots are taken the next two wait, in order');
d = await out(() => G.gamesAnswer(q, 'g1', 'sample-ann', 'yes')); ok(nm(g(d, 'g1').in) === 'Golfer,Ann,Bob,Cal', 'tapping yes twice changes nothing');
d = await out(() => G.gamesAnswer(q, 'g1', 'sample-bob', 'no'));
ok(nm(g(d, 'g1').in) === 'Golfer,Ann,Cal,Dee' && nm(g(d, 'g1').wait) === 'Eve' && nm(g(d, 'g1').out) === 'Bob', 'one drops out: the first one waiting gets the spot');
d = await out(() => G.gamesAnswer(q, 'g1', 'sample-bob', 'yes')); ok(nm(g(d, 'g1').wait) === 'Eve,Bob', 'coming back goes to the end of the line');
{ const e = db.all('Entries').filter(x => x.eventId === 'g1'); const n = s => e.filter(x => x.status === s).length;
  ok(e.length === 6 && n('entered') === 4 && n('waitlist') === 2 && e.every(x => x.organizationId === 'sample-golfer' && x.isGuest && x.memberId === null) && !/555010|example/.test(JSON.stringify(e)), 'one saved row per golfer, 4 entered + 2 waiting, no phone or email on them'); }
ok(/already|not on the list|cancelled/.test(await err(() => out(() => G.gamesAnswer(q, 'gone', 'sample-ann', 'yes')))) && /not on the list/.test(await err(() => out(() => G.gamesAnswer(q, 'x1', 'sample-ann', 'yes')))) && /name first/.test(await err(() => out(() => G.gamesAnswer(q, 'g1', 'nobody', 'yes')))) && /name first/.test(await err(() => out(() => G.gamesAnswer(q, 'g1', 'host', 'no')))), 'refused: a cancelled game, another group\'s event, an unknown name, answering as the host');
ok(/already started/.test(await err(() => out(() => G.gamesAnswer(q, 'old', 'sample-ann', 'yes')))), 'refused: a game that has started');

d = await as('wm-a', 'ann@example.invalid', () => G.gamesPage(o)); ok(d.role === 'player' && d.me === 'sample-ann', 'a golfer who logs in is known by the email on the list');
d = await as('wm-a', 'ann@example.invalid', () => G.gamesAnswer(o, 'g2', 'sample-bob', 'yes')); ok(nm(g(d, 'g2').in) === 'Golfer,Ann', 'logged in, he answers only for himself');
ok(/Only the host/.test(await err(() => as('wm-a', 'ann@example.invalid', () => G.gamesHost(o, 'newLink')))) && /Only the host/.test(await err(() => out(() => G.gamesHost(q, 'addPerson', { name: 'Sneaky Pete' })))), 'only the host changes games and golfers');
let mg = await as('wm-a', 'ann@example.invalid', () => B.myGroups()); ok(mg.some(x => x.id === 'sample-golfer' && x.role === 'player') && !mg.some(x => x.id === 'other-golfer'), 'the group shows under his My groups');
const gp = await as('wm-a', 'ann@example.invalid', () => B.groupPage('sample-golfer')); ok(gp.games === true && gp.admins.length === 0 && !/example\.invalid/.test(JSON.stringify(gp)), 'its group screen is the games page');
ok(!(await as('wm-z', 'stranger@example.invalid', () => B.myGroups())).length && /invited/.test(await err(() => as('wm-z', 'stranger@example.invalid', () => G.gamesPage(o)))), 'a stranger who is logged in sees nothing');

db.put('Organizations', [{ _id: 'sample-trip', title: 'A Sample Trip', type: 'annual trip', settings: { adminList: [{ email: 'host@example.invalid' }] } }]);
mg = await host(() => B.myGroups()); ok(mg.length === 2 && mg[0].id === 'sample-golfer' && mg[0].title === "Sample's games" && mg[0].role === 'admin' && mg[0].next && mg.filter(x => x.games).length === 1, "the host's own games are one tile, first in My Event Center, ahead of his trips");
d = await host(() => G.gamesPage(o)); ok(d.role === 'host' && d.link === KEY && d.people[0].phone, 'the host gets phones and the link');
d = await host(() => G.gamesHost(o, 'addPerson', { name: 'Sample  Gus', phone: '(555) 010-0199' })); ok(d.people.some(p => p.id === 'sample-gus' && p.name === 'Sample Gus'), 'the host adds a golfer');
ok(/already on your list/.test(await err(() => host(() => G.gamesHost(o, 'addPerson', { name: 'sample gus' })))) && /short/.test(await err(() => host(() => G.gamesHost(o, 'addPerson', { name: 'Al X', phone: '12' })))), 'a double name and a short phone are caught');
d = await host(() => G.gamesHost(o, 'removePerson', { id: 'sample-ann' })); ok(!d.people.some(p => p.id === 'sample-ann') && nm(g(d, 'g1').in) === 'Golfer,Cal,Dee,Eve' && nm(g(d, 'g2').in) === 'Golfer', 'removing a golfer frees his spots');
d = await host(() => G.gamesHost(o, 'saveGame', { id: 'g1', day: iso(2), start: '10:23', course: 'Sample Course', courseId: 'courses:sample', spots: 5 })); ok(g(d, 'g1').start === '10:23' && nm(g(d, 'g1').in) === 'Golfer,Cal,Dee,Eve,Bob' && !g(d, 'g1').wait.length, 'a fifth spot lets the next one in');
d = await host(() => G.gamesHost(o, 'saveGame', { day: iso(5), start: '11:00', end: '15:00', course: 'Sample Simulator', spots: 6, note: 'Bay 1' })); { const n = d.games.find(x => x.course === 'Sample Simulator'); ok(n && n.spots === 6 && n.end === '15:00' && n.note === 'Bay 1' && n.day === iso(5) && nm(n.in) === 'Golfer', 'the host adds a game with a set end time'); }
ok(/already on your list/.test(await err(() => host(() => G.gamesHost(o, 'saveGame', { day: iso(5), start: '11:00', course: 'Sample Simulator', spots: 6 })))) && /Pick the day/.test(await err(() => host(() => G.gamesHost(o, 'saveGame', { start: '11:00' })))), 'the same game twice, and a game with no day, are caught');
d = await host(() => G.gamesHost(o, 'cancelGame', { id: 'g2' })); ok(g(d, 'g2').cancelled, 'a cancelled game stays on the page, marked'); d = await host(() => G.gamesHost(o, 'cancelGame', { id: 'g2', undo: true })); ok(!g(d, 'g2').cancelled, 'and can be put back on');
d = await host(() => G.gamesAnswer(o, 'g2', 'host', 'no')); ok(g(d, 'g2').in.length === 0 && g(d, 'g2').left === 3, 'the host can sit one out');
d = await host(() => G.gamesAnswer(o, 'g2', 'sample-bob', 'yes')); ok(nm(g(d, 'g2').in) === 'Bob', 'the host answers for a golfer'); d = await host(() => G.gamesAnswer(o, 'g2', 'sample-bob', '')); ok(g(d, 'g2').quiet.some(p => p.id === 'sample-bob'), 'and can clear an answer');
d = await host(() => G.gamesHost(o, 'newLink')); ok(C.keyOk(d.link) && C.keyOrg(d.link) === 'sample-golfer' && d.link !== KEY && /does not work/.test(await err(() => out(() => G.gamesPage(q)))), 'a new link stops the old one');

db.put('Events', [ev('seed', 7, 3)]); db.put('Entries', [{ _id: 'seed-host', eventId: 'seed', organizationId: 'sample-golfer', memberId: 'm-1', playerName: 'Sample Golfer', guestName: null, isHost: true, status: 'entered', tournamentHandicap: 17, signedUpAt: new Date() }]);
d = await host(() => G.gamesAnswer(o, 'seed', 'sample-bob', 'yes')); ok(nm(g(d, 'seed').in) === 'Golfer,Bob' && db.all('Entries').filter(e => e.eventId === 'seed').length === 2, 'a game added by scripts/own-games.mjs: the host\'s spot there is used, not doubled');
d = await host(() => G.gamesAnswer(o, 'seed', 'host', 'no')); ok(nm(g(d, 'seed').in) === 'Bob' && db.get('Entries', 'seed-host').status === 'cancelled', 'the host sits out a game added that way'); d = await host(() => G.gamesAnswer(o, 'seed', 'host', 'yes')); ok(nm(g(d, 'seed').in) === 'Golfer,Bob' && db.get('Entries', 'seed-host').tournamentHandicap === 17 && db.get('Entries', 'seed-host').playerName === 'Sample Golfer', 'the host out and back in keeps his row, handicap and name');
ok(C.to24('10:38 AM') === '10:38' && C.to24('12:05 AM') === '00:05' && C.to24('1:00 PM') === '13:00' && C.to24('25:00') === '' && C.to12('13:05') === '1:05 PM' && C.to12('00:05') === '12:05 AM', 'tee times read and write as 10:38 AM');
jitter(6); { const k = { key: d.link }; db.put('Events', [ev('rush', 6, 4)]); await Promise.all(['sample-bob', 'sample-cal', 'sample-dee', 'sample-eve', 'sample-fay'].map(p => out(() => G.gamesAnswer(k, 'rush', p, 'yes')))); d = await out(() => G.gamesPage(k)); const r = g(d, 'rush'); ok(r.in.length === 4 && r.wait.length === 2 && r.in[0].name === 'Sample Golfer', 'five taps at the same moment: still 4 in and 2 waiting'); }
jitter(0);
const noon = new Date('2027-03-02T17:30:00Z'); ok(C.centralNow(noon).day === '2027-03-02' && C.centralNow(noon).time === '11:30' && C.centralNow(new Date('2027-03-02T03:00:00Z')).day === '2027-03-01', 'days and times are Houston\'s');
console.log(bad ? 'FAIL ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
