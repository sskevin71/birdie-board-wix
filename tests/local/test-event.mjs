// Board test event (Kevin, Dec 17 2026: Test 2027 MGA Masters): src/backend/testEvent.js rules, hioClub test season,
// and scripts/test-event.mjs setup / sim / remove against a fake data API. No Wix, no network.
import assert from 'assert';
import * as T from '../../src/backend/testEvent.js';
import * as H from '../../src/backend/hioClub.js';
import { runTestEvent, reservedOpponents, testPlayers } from '../../scripts/test-event.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; console.log('ok  ', m); };

const test = { _id: 'test-2027-masters', title: 'Test 2027 MGA Masters', testEvent: true, season: 9027, startDate: '2027-01-02T12:00:00Z', endDate: '2027-01-03T12:00:00Z' };
const real = { _id: '2027-masters', title: 'MGA Masters', season: 2027, startDate: '2027-04-10T12:00:00Z' };
const jan = { _id: 'jan', title: '2-Man Modified Pinehurst', season: 2027, startDate: '2027-01-09T12:00:00Z' };
ok(T.isBoardTest(test) && T.isTestEvent(test) && !T.isTestEvent(real), 'test event flags');
ok(T.isTestEvent({ title: 'Practice: Client Setup' }) && !T.isBoardTest({ title: 'Practice: x' }), 'older practice events still test events, not board tests');
const member = { role: 'member' }, board = { role: 'admin' };
ok(T.visibleEvents([test, real], member).length === 1 && T.visibleEvents([test, real], board).length === 2, 'members never see it; board does');
ok(T.isTestSeason(9027) && !T.isTestSeason(2027), 'test season 9027');
const brd = [{ email: 'a@x.com', cell: '111' }, { email: 'B@x.com' }];
const ppl = [{ email: 'a@x.com' }, { email: 'b@x.com' }, { email: 'c@x.com' }, { email: '', cell: '111' }, { email: '', cell: '222' }];
ok(T.boardOnlyPeople(ppl, brd).length === 3, 'messages reach board members only');
ok(T.testRecipient(test, { email: 'j@x.com', firstName: 'James' }).email === 'j@x.com' && T.testRecipient(real, {}) === null, 'pro shop mail goes to the board member for a test');
ok(T.fbOrderIsTest({ forDate: '2027-01-02' }, [test]) && T.fbOrderIsTest({ forDate: '2027-01-03' }, [test]) && !T.fbOrderIsTest({ forDate: '2027-01-09' }, [test]) && T.fbOrderIsTest({ forDate: '2027-02-01', eventName: 'MGA test lunch' }, []), 'food order for the test day goes to the board');

// Hole-in-One: the test is its own season, the real year never counts it
const rule = H.hioRule('sterling-mga');
ok(H.seasonOf(test) === '9027' && H.seasonOf(real) === '2027', 'hio season of the test is 9027');
ok(H.hioEligible(test, rule) && H.hioFee(test, rule, 0) === 5, 'test counts in its own season at the 2027 fee');
ok(H.hioSeasonEvents([test, real, jan], '2027', rule).every(e => !e.testEvent), 'real 2027 Hole-in-One season leaves the test out');
ok(H.hioSeasonEvents([test, real, jan], '9027', rule).length === 1, 'test season holds only the test');
const lines = [{ type: 'h1_event_fee', status: 'open', forEventId: test._id, season: '9027' }, { type: 'h1_event_fee', status: 'collected', forEventId: 'jan', season: '2027' }];
const yReal = H.hioMemberYear(lines, H.hioSeasonEvents([jan, real], '2027', rule), rule, 0, new Date('2027-02-01'));
ok(!yReal.owedLines || yReal.owedLines.every(l => l.season !== '9027'), 'a test charge never shows as owed in the real year');
ok(H.sameKindLines(lines, [test]).length === 1 && H.sameKindLines(lines, [jan]).length === 1, 'lines split by kind');

// the data file and the sync script
const file = JSON.parse(fs.readFileSync(path.join(here, '../../data/sterling/test-2027-masters.json'), 'utf8'));
const ev = file.testEvent.event;
ok(file.eventId.startsWith('test-') && ev.title === 'Test 2027 MGA Masters' && ev.season === 9027 && /test event/.test(ev.format) && ev.fieldLimit === 124, 'data file: event');
ok(file.testEvent.players === 116 && !JSON.stringify(file).match(/@|\d{3}-\d{3}-\d{4}/), 'data file: 116 test players, no personal data');
const tp = testPlayers(file.eventId, 116, 2027);
ok(new Set(tp.map(p => p._id)).size === 116 && tp.every(p => p.index > 0 && p.index < 31), 'test players have unique ids and indexes 1-30');

function fakeApi(rows) {
  const db = rows; const log = [];
  const req = async (method, url, body) => {
    log.push(method + ' ' + url.replace('https://www.wixapis.com/wix-data/v2/items', ''));
    if (method === 'POST' && url.endsWith('/query')) { const c = body.dataCollectionId, f = body.query.filter, off = body.query.paging.offset || 0;
      const all = (db[c] || []).filter(r => Object.entries(f).every(([k, v]) => r[k] === v.$eq)); return { dataItems: all.slice(off, off + 100).map(d => ({ data: d })) }; }
    if (method === 'GET') { const id = decodeURIComponent(url.split('/').pop().split('?')[0]), c = url.match(/dataCollectionId=(\w+)/)[1]; const r = (db[c] || []).find(x => x._id === id); if (!r) throw new Error('404 not found'); return { dataItem: { data: r } }; }
    if (method === 'POST') { const c = body.dataCollectionId; (db[c] = db[c] || []).push(Object.assign({ _id: body.dataItem.id }, body.dataItem.data)); return {}; }
    if (method === 'PATCH') { const c = body.dataCollectionId, r = db[c].find(x => x._id === body.patch.dataItemId); for (const m of body.patch.fieldModifications) r[m.fieldPath] = m.setFieldOptions.value; return {}; }
    if (method === 'DELETE') { const id = decodeURIComponent(url.split('/').pop().split('?')[0]), c = url.match(/dataCollectionId=(\w+)/)[1]; db[c] = (db[c] || []).filter(x => x._id !== id); return {}; }
  };
  return { db, req, log };
}
const now = new Date('2026-12-18T12:00:00Z');
const api = fakeApi({ Courses: [{ _id: 'sterling', holePars: [4,5,3,4,3,5,4,3,5,4,4,4,3,5,3,4,5,4], mensHoleHandicaps: [1,7,9,3,17,13,5,15,11,4,8,12,18,14,16,2,6,10] }],
  Members: [{ _id: 'b1', organizationId: 'sterling-mga', role: 'admin' }, { _id: 'b2', organizationId: 'sterling-mga', role: 'admin' }], Events: [real] });
let r = await runTestEvent({ json: file, req: api.req, now, tag: 'f' });
ok(!r.failed && api.db.Events.length === 2 && api.db.Entries.length === 116, 'setup adds the event and 116 test players');
const evRow = api.db.Events.find(e => e._id === file.eventId);
ok(evRow.testEvent === true && evRow.testRouteTo === 'm-6810', 'event row is a board test with the pro mail routed to a board member');
r = await runTestEvent({ json: file, req: api.req, now, tag: 'f' });
ok(!r.failed && api.db.Entries.length === 116 && api.db.Events.length === 2, 'a second run adds nothing');
ok(api.db.Events.find(e => e._id === '2027-masters') === real, 'the real Masters is untouched');
// pairings: two board members with test players in group 1A, one in 2A
api.db.Entries.push({ _id: 'eb1', eventId: file.eventId, memberId: 'b1', status: 'entered', startingHole: '1A', teeTime: '9:00 AM' }, { _id: 'eb2', eventId: file.eventId, memberId: 'b2', status: 'entered', startingHole: '2A', teeTime: '9:00 AM' });
const g = api.db.Entries.filter(e => e.testPlayer); g.slice(0, 2).forEach(e => { e.startingHole = '1A'; e.teeTime = '9:00 AM'; }); g.slice(2, 5).forEach(e => { e.startingHole = '2A'; e.teeTime = '9:00 AM'; });
const keep = reservedOpponents(api.db.Entries, new Set(['b1', 'b2']));
ok(keep.size === 2, 'one opponent per board member is left for the board');
r = await runTestEvent({ json: { ...file, sim: { day: 1 } }, req: api.req, now, tag: 'f' });
ok(!r.failed && api.db.Scores.length === 114 && api.db.Scores.every(s => s.day === 1 && s.holes.length === 18 && s.gross === s.holes.reduce((a, b) => a + b, 0)), 'sim day 1 scores 114 test players, hole by hole');
ok(!api.db.Scores.some(s => keep.has(s.entryId) || s.entryId === 'eb1'), 'board members and their opponents are not simulated');
ok(api.db.Entries.filter(e => e.testPlayer && Array.isArray(e.holeScores)).length === 114, 'day 1 holes on the entries (skins use them)');
r = await runTestEvent({ json: { ...file, sim: { day: 2 } }, req: api.req, now, tag: 'f' });
ok(api.db.Scores.filter(s => s.day === 2).length === 114 && api.db.Entries.filter(e => e.holeRounds && e.holeRounds.d2).length === 114, 'sim day 2');
r = await runTestEvent({ json: { ...file, sim: { day: 1 } }, req: api.req, now, tag: 'f' });
ok(api.db.Scores.length === 228, 'sim again adds nothing');
api.db.ClubCharges = [{ _id: 'c1', forEventId: file.eventId }, { _id: 'c2', forEventId: 'jan' }];
r = await runTestEvent({ json: { ...file, remove: true }, req: api.req, now, tag: 'f' });
ok(!r.failed && !api.db.Entries.length && !api.db.Scores.length && api.db.Events.length === 1 && api.db.ClubCharges.length === 1, 'remove takes every test row off and nothing else');
r = await runTestEvent({ json: { ...file, eventId: '2027-masters' }, req: api.req, now, tag: 'f' });
ok(r.failed === 1, 'refuses an id that is not test-');
r = await runTestEvent({ json: file, req: api.req, now: new Date('2027-02-01'), tag: 'f' });
ok(!r.failed && api.db.Events.length === 1, 'does nothing after until');
console.log(n + ' checks, all ok');
