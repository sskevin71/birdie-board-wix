// A golfer's own games (scripts/own-games.mjs): made-up people, places and dates only (this repo is public). No Wix, no network.
import assert from 'assert'; import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url';
import { runOwnGames, problems, gameRow, groupRow, gameId } from '../../scripts/own-games.mjs';
import { isListable } from '../../src/backend/publicListing.js';
import { autoEmailsOff } from '../../src/backend/emailIdentity.js';
import { spotsLeft, signupFull, waitlistRules } from '../../src/backend/waitlist.js';
import { lockApplies, teeMinutes } from '../../src/backend/scoringTime.js';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '../..');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; console.log('ok  ', m); };
// birdieMania.js imports by the site's own path: point it at the file
const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'og-')), 'bm.mjs');
fs.writeFileSync(tmp, fs.readFileSync(path.join(root, 'src/backend/birdieMania.js'), 'utf8').replace(/'backend\/(\w+)'/g, (_, f) => JSON.stringify(pathToFileURL(path.join(root, 'src/backend', f + '.js')).href)));
const { scoreForHandicap } = await import(pathToFileURL(tmp).href);

const input = { group: { id: 'pat-sample', title: 'Pat Sample' }, host: { memberId: 'm-1', name: 'Pat Sample' }, games: [
  { date: '2031-05-05', time: '11:00 AM', end: '3:00 PM', courseName: 'Sample Simulator Bar', title: 'Monday at the simulator', spots: 6, note: 'Bay 9' },
  { date: '2031-05-06', time: '8:07 AM', course: 'sample-cc', courseName: 'Sample Country Club', title: 'Tuesday at Sample', spots: 5 },
  { date: '2031-05-07', time: '1:30 PM', course: 'sample-cc', courseName: 'Sample Country Club', title: 'Wednesday at Sample', spots: 5 } ] };
const copy = o => JSON.parse(JSON.stringify(o));
function site() {
  const db = { Organizations: [{ _id: 'sterling-mga', type: 'MGA/LGA' }], Events: [{ _id: 'other', organizationId: 'sterling-mga', title: 'Club event' }], Entries: [], Scores: [],
    Members: [{ _id: 'm-1' }], Courses: [{ _id: 'sample-cc' }], Tees: [{ courseId: 'sample-cc', title: 'White', slope: 122, rating: 71.8, par: 72 }],
    Handicaps: [{ memberId: 'm-1', index: 20, asOf: { $date: '2031-01-01T00:00:00Z' }, competitionHandicap: 3 }, { memberId: 'm-1', index: 16, asOf: { $date: '2031-04-01T00:00:00Z' }, competitionHandicap: 3 }] };
  const writes = [];
  const req = async (method, url, body) => {
    if (url.endsWith('/query')) { const f = body.query.filter, k = Object.keys(f); return { dataItems: db[body.dataCollectionId].filter(r => k.every(x => r[x] === f[x].$eq)).map(data => ({ data })) }; }
    writes.push(method);
    if (method === 'POST') { assert.ok(!db[body.dataCollectionId].some(r => r._id === body.dataItem.id), 'no double insert'); db[body.dataCollectionId].push(body.dataItem.data); return {}; }
    if (method === 'PATCH') { const row = db[body.dataCollectionId].find(r => r._id === body.patch.dataItemId); body.patch.fieldModifications.forEach(m => { row[m.fieldPath] = m.setFieldOptions.value; }); return {}; }
    if (method === 'DELETE') { const u = new URL(url), c = u.searchParams.get('dataCollectionId'), id = decodeURIComponent(u.pathname.split('/').pop()); db[c] = db[c].filter(r => r._id !== id); return {}; }
    throw new Error('unexpected ' + method); };
  return { db, req, writes };
}
const before = copy(site().db);

let S = site(), r = await runOwnGames({ input, req: S.req, mode: 'dryrun' });
ok(!S.writes.length && r.failed === 0 && r.done === 7, 'dry run writes nothing and counts 1 group, 3 games, 3 host spots');
r = await runOwnGames({ input, req: S.req, mode: 'apply' });
ok(r.failed === 0 && S.db.Organizations.length === 2 && S.db.Events.length === 4 && S.db.Entries.length === 3, 'apply adds the group, the games and the host\'s spots');
ok(S.db.Events.filter(e => e.organizationId === 'sterling-mga').length === 1 && JSON.stringify(S.db.Events[0]) === JSON.stringify(before.Events[0]), 'the club\'s own events are untouched');
const evs = S.db.Events.slice(1), sim = evs[0], real = evs[1];
ok(evs.map(e => e.startDate.$date).join() === '2031-05-05T12:00:00Z,2031-05-06T12:00:00Z,2031-05-07T12:00:00Z', 'each game is on its own day');
ok(evs.map(e => teeMinutes(e.startTime)).join() === '660,487,810', 'the site reads every tee time');
ok(sim.endTime === '3:00 PM' && real.endTime === '' && S.db.Organizations[1].settings.games === true, 'the end time when there is one; the group is a games group');
ok(evs.map(e => e.fieldLimit).join() === '6,5,5', 'spots, host included');
ok(evs.every(e => new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', day: 'numeric' }).format(new Date(e.startDate.$date)) === String(Number(e._id.split('-')[4]))), 'the day is right in Central time');
ok(sim.courseId === '' && sim.teeName === '' && real.courseId === 'courses:sample-cc' && real.teeName === 'White', 'the simulator has no course card; the club has its own');
const h = S.db.Entries;
ok(h[0].tournamentHandicap === null && h[1].tournamentHandicap === 17, 'host plays his Course Handicap off the newest index, not the MGA one; none without a card');
ok(h.every(e => e.handicapLocked === true && e.memberId === 'm-1' && e.status === 'entered'), 'the hourly handicap job leaves the host\'s handicap alone');
const live = evs.map(e => Object.assign({}, e, { startDate: new Date(e.startDate.$date) }));
ok(live.every(e => scoreForHandicap(e, { memberId: 'm-1' }, 88).skip === true), 'a score here never counts for the MGA Tournament Handicap');
ok(scoreForHandicap(Object.assign({}, live[1], { countsForHandicap: undefined }), { memberId: 'm-1' }, 88).value === 88, '(and it would have counted without the switch)');
ok(live.every(e => e.countsForPOY === false && e.entryFee === 0), 'no Player of the Year points, no fee');
ok(live.every(e => !isListable(e, e.organizationId, '2031-05-01')), 'not on the public events list');
ok(live.every(e => !lockApplies(e)), 'no Sterling scoring lock');
ok(autoEmailsOff(live[0], S.db.Organizations[1]) !== '', 'no automatic emails');
const five = [0, 1, 2, 3, 4].map(i => ({ _id: 'p' + i, status: 'entered' }));
ok(waitlistRules(real).on && spotsLeft(real, five.slice(0, 1)) === 4 && !signupFull(real, five.slice(0, 4), 1).full && signupFull(real, five, 1).full && !signupFull(real, five, 1).refuse, 'host in: 4 spots left; the 6th person goes on the wait list');
r = await runOwnGames({ input, req: S.req, mode: 'apply' });
ok(r.done === 0 && S.db.Events.length === 4 && S.db.Entries.length === 3, 'a second run adds nothing');
S.db.Events[1].title = 'Renamed by the host'; await runOwnGames({ input, req: S.req, mode: 'apply' });
ok(S.db.Events[1].title === 'Renamed by the host', 'a game changed on the site stays as it was changed');

S.db.Entries.push({ _id: 'g1', eventId: evs[1]._id, guestName: 'A Friend' }); S.db.Scores.push({ _id: 's1', eventId: evs[2]._id });
r = await runOwnGames({ input, req: S.req, mode: 'remove' });
ok(S.db.Events.map(e => e._id).join() === ['other', evs[1]._id, evs[2]._id].join() && S.db.Entries.some(e => e._id === 'g1'), 'remove takes off only a game nobody joined or scored');

const bad = f => { const c = copy(input); f(c); return problems(c); };
ok(!problems(input).length, 'the sample input is fine');
ok(bad(c => c.group.id = 'sterling-mga').length && bad(c => c.games[0].date = '2031-02-30').length && bad(c => c.games[0].time = '25:00').length && bad(c => c.games[1] = copy(c.games[2])).length && bad(c => c.games[0].spots = 0).length, 'a Sterling group, a wrong date or time, a repeat and no spots are refused');
ok(bad(c => c.games[0].note = 'call 555-555-0100').length && bad(c => c.host.name = 'pat@example.com').length, 'an email or phone number is refused');
S = site(); const w = copy(input); w.games[1].course = 'nowhere'; r = await runOwnGames({ input: w, req: S.req, mode: 'dryrun' });
ok(r.failed === 1, 'a course that is not on the site fails');
S = site(); await runOwnGames({ input, req: S.req, mode: 'apply' });
const fi = copy(input); fi.games[0].setFormat = 'Open format'; const was = copy(S.db); S.writes.length = 0;
r = await runOwnGames({ input: fi, req: S.req, mode: 'dryrun' });
ok(r.done === 1 && !r.failed && !S.writes.length, 'format dry run: one would change, nothing written');
r = await runOwnGames({ input: fi, req: S.req, mode: 'set' });
was.Events[1].format = 'Open format';
ok(r.done === 1 && S.writes.join() === 'PATCH' && JSON.stringify(S.db) === JSON.stringify(was), 'format changes that one field of that one game and nothing else');
r = await runOwnGames({ input: fi, req: S.req, mode: 'set' });
ok(r.done === 0 && !r.failed, 'a second format run changes nothing');
S = site(); r = await runOwnGames({ input: fi, req: S.req, mode: 'set' });
ok(r.failed === 1 && !S.writes.length, 'format never adds a game that is not there');
S = site(); await runOwnGames({ input, req: S.req, mode: 'apply' });
const sp = copy(input); sp.games[0].setSpots = 8; const was2 = copy(S.db); S.writes.length = 0;
r = await runOwnGames({ input: sp, req: S.req, mode: 'dryrun' });
ok(r.done === 1 && !S.writes.length, 'spots dry run writes nothing');
r = await runOwnGames({ input: sp, req: S.req, mode: 'set' }); was2.Events[1].fieldLimit = 8;
ok(r.done === 1 && JSON.stringify(S.db) === JSON.stringify(was2), 'spots changes that one field of that one game and nothing else');
sp.games[0].setSpots = 9; S.db.Entries.push({ _id: 'w1', eventId: S.db.Events[1]._id, status: 'waitlist' });
r = await runOwnGames({ input: sp, req: S.req, mode: 'set' });
ok(r.failed === 1 && S.db.Events[1].fieldLimit === 8, 'spots stops when somebody is waiting');
ok(bad(c => c.games[0].setSpots = 99).length, 'a silly number of spots is refused');
// the log is public
S = site(); const log = []; for (const m of ['dryrun', 'apply', 'apply', 'remove']) log.push(...(await runOwnGames({ input, req: S.req, mode: m })).lines); log.push(...r.lines, ...bad(c => { c.games.forEach(g => { g.date = 'x'; g.time = 'y'; g.courseName = ''; }); }));
ok(!/2031|Sample|simulator|Pat|\d:\d\d|sample/i.test(log.join('\n')), 'the log names no date, time, place or person');
const yml = fs.readFileSync(path.join(root, '.github/workflows/own-games.yml'), 'utf8').split('\n').filter(l => !/^\s*#/.test(l)).join('\n');
ok(!/inputs\.games|toJSON|run-name|\becho\b/.test(yml) && !/push:|schedule:/.test(yml), 'the workflow never prints the games and only runs by hand');
console.log('\nPASS', n);
