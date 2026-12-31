// scripts/points-fix.mjs: the 2 points for playing missing from the 2026 Ryder Cup winners (Kevin, Dec 30 2026). Made-up players, no network.
// usage: node tests/local/points-fix.mjs
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { planPoints, runPoints } from '../../scripts/points-fix.mjs'; import { run } from '../../scripts/data-sync.mjs';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const E = 'cup', res = (i, points, x = {}) => ({ _id: E + i, eventId: E, memberId: 'm' + i, playerName: 'P' + i + ', Al', points, status: 'played', ...x }), li = (i, points, rank, tied = false) => ({ _id: 'l' + i, memberId: 'm' + i, season: 2026, organizationId: 'o', points, rank, tied });
const make = () => ({ Results: [res(1, 8), res(2, 8), res(3, 5), res(4, 5), { _id: 'w5', eventId: 'wd', memberId: 'm5', playerName: 'Quit, Bo', points: 0, status: 'WD' }, { _id: 'w1', eventId: 'wd', memberId: 'm1', playerName: 'P1, Al', points: 0, status: 'WD' }],
  MoneyList: [li(4, 50, 1), li(1, 49, 2, true), li(3, 49, 2, true), li(2, 40, 4), li(5, 40, 4), li(6, 10, 6)].map(x => x._id === 'l2' || x._id === 'l5' ? { ...x, tied: true } : x) });
const json = { pointsFix: { organizationId: 'o', season: 2026, mark: 'k', expect: { 'cup:8': 2, 'cup:5': 2 }, results: [{ eventId: E, was: 8, finish: 8, play: 2, list: true }, { eventId: E, was: 5, finish: 3, play: 2, list: false }],
  players: [{ name: 'Quit, Bo', eventId: 'wd', play: 2, list: true }, { name: 'P1, Al', eventId: 'wd', play: 2, list: true }] }, until: '2027-01-15T00:00:00Z' }, now = new Date('2026-12-31');
const db = make(), before = JSON.stringify(db); let failAt = -1, n = 0;
const req = async (m, u, b) => { if (m === 'POST') { const f = b.query.filter; return { dataItems: db[b.dataCollectionId].filter(r => !f.eventId || f.eventId.$in.includes(r.eventId)).map(data => ({ data: { ...data } })) }; }
  if (n++ === failAt) throw new Error('down'); const r = db[b.dataCollectionId].find(x => x._id === b.patch.dataItemId); for (const f of b.patch.fieldModifications) r[f.fieldPath] = f.setFieldOptions.value; return {}; };
const L = i => db.MoneyList.find(x => x._id === 'l' + i), R = i => db.Results.find(x => x._id === i);
let o = await runPoints({ json, req, dry: true, now, tag: 't' }); ok(JSON.stringify(db) === before && /4|6/.test(o.lines[0]), 'a dry run changes nothing');
failAt = 3; o = await runPoints({ json, req, now, tag: 't' }); ok(o.failed === 1, 'a row that fails is reported'); failAt = -1; o = await runPoints({ json, req, now, tag: 't' }); ok(o.failed === 0, 'and the next run finishes it');
ok(R('cup1').points === 10 && R('cup1').finishPoints === 8 && R('cup1').participationPoints === 2, 'a winner: 8 plus 2 is 10');
ok(R('cup3').points === 5 && R('cup3').finishPoints === 3 && R('cup3').participationPoints === 2 && L(3).points === 49, 'the other team stays at 5, now split 3 and 2, and its season total is not touched');
ok(L(1).points === 53 && L(2).points === 42 && L(5).points === 42, 'season totals: 2 for the winners, 2 for a W/D, and both for a player with both');
ok(L(1).rank === 1 && L(4).rank === 2 && L(3).rank === 3 && !L(3).tied && L(2).rank === 4 && L(2).tied && L(5).tied && L(6).rank === 6, 'the places are worked out again, ties included');
const after = JSON.stringify(db); o = await runPoints({ json, req, now, tag: 't' }); ok(JSON.stringify(db) === after && o.done === 0, 'running it again never adds the points twice');
ok(planPoints({ ...json, pointsFix: { ...json.pointsFix, expect: { 'cup:8': 3, 'cup:5': 2 } } }, { results: make().Results, list: make().MoneyList }).ops.length === 0, 'nothing at all is written when the site is not as expected');
o = await runPoints({ json, req, now: new Date('2027-02-01'), tag: 't' }); ok(o.done === 0 && /over/.test(o.lines[0]), 'nothing after until');
const f = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '../../data/sterling/points-2026-playing.json'), 'utf8')); ok(f.pointsFix.results.every(r => r.finish + r.play === { 8: 10, 5: 5 }[r.was]) && f.pointsFix.expect['2026-mga-ryder-cup:8'] === 58, 'the 2026 file: 8 to 10 for 58 winners, 5 stays 5');
process.exit(bad ? 1 : 0);
