// Player of the Year points in a two-man event (Kevin, Jan 1 2027): "first place, each person gets 10. Second place, each person gets 7.
// Third place, each person gets 5. Fourth place, each person gets 3.", and the 2 for playing is added behind the scenes.
// Runs the site's own publish on made-up players, and the repo files that set the three two-man events and the Team table.
// usage: node --import ./tests/local/wixsim/register.mjs tests/local/two-man-points.mjs
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
import { db } from './wixsim/store.mjs';
import { club, event, as, who, checker } from './wixsim/mga-sample.mjs';
import { run, planFile } from '../../scripts/data-sync.mjs';
const { ok, done } = checker('two-man points');
const B = await import('../../src/backend/board.web.js'), M = await import('../../src/backend/mga.web.js'), E = await import('../../src/backend/eventSetup.js'), A = await import('../../src/backend/approveQuestions.js');
const WANT = [10, 7, 5, 3], dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../data/sterling');
for (const table of ['standard', 'team']) {
  club(); const ev = event('pinehurst', { ev: { season: 2027, startDate: new Date('2027-01-09T15:00:00Z'), pointsTable: table, details: { skins: 'none', poyPlaces: 4, moneyPlaces: 2, tieRule: 'playoff', payoutSplit: [65, 35] } } });
  await as(who.board1, () => B.boardPublishResults(ev._id));
  const rows = db.all('Results').filter(r => r.eventId === ev._id), by = {};
  for (const r of rows) (by[r.flightNumber + r.placeKind + r.place] = by[r.flightNumber + r.placeKind + r.place] || []).push(r);
  ok(rows.length === 24 && new Set(rows.map(r => r.memberId)).size === 24, table + ' table: one line for each of the 24 players');
  for (const f of [1, 2]) { // six teams a flight, each holding one place: 1st, 2nd and 3rd gross, 1st, 2nd and 3rd net
    const fl = rows.filter(r => r.flightNumber === f), teams = [...new Set(fl.map(r => r.unitId))].map(u => fl.filter(r => r.unitId === u));
    for (const kind of ['Gross', 'Net']) for (const p of [1, 2]) { const two = by[f + kind + p] || []; ok(two.length === 2 && two[0].unitId === two[1].unitId && two.every(r => r.finishPoints === WANT[p - 1] && r.participationPoints === 2 && r.points === WANT[p - 1] + 2), `${table}, flight ${f}, ${kind} ${p}: both partners get ${WANT[p - 1]}, plus 2 (${two.map(r => r.points).join(' and ')})`); }
    ok(teams.every(t => t.length === 2 && t[0].points === t[1].points && t[0].points === t[0].finishPoints + 2) && teams.map(t => t[0].finishPoints).sort((x, y) => y - x).join() === '10,10,7,7,5,5', `${table}, flight ${f}: 10, 7 and 5 gross and net, never shared between partners`);
  }
  ok(rows.every(r => r.participationPoints === 2), table + ': everyone gets the 2 for playing');
  const poy = await as(who.player(0), () => M.poy(2027)), top = rows.find(r => r.place === 1);
  ok(poy.list.find(x => x.memberId === top.memberId).points === 12, table + ': a winner has 12 on the season list');
}
// four full places, gross and net, in one flight of 24
{ const R = await import('../../src/backend/results.js');
  const units = Array.from({ length: 12 }, (_, i) => ({ id: 't' + i, name: 'T' + i, status: 'played', gross: 70 + i, net: 80 - i, members: [{ memberId: 'a' + i, name: 'A' + i }, { memberId: 'b' + i, name: 'B' + i }] }));
  const rows = R.computeFlightResults(units, { pointsTable: R.DEFAULT_POINTS_TABLES.Team, participation: 2, countsForPOY: true, grossPointsPlaces: 4, netPointsPlaces: 4 }).rows;
  const g = k => [0, 1, 2, 3].map(i => rows.filter(r => r.memberId.slice(1) === String(k(i))).map(r => r.finishPoints + '+' + r.participationPoints).join());
  ok(g(i => i).join('|') === WANT.map(x => `${x}+2,${x}+2`).join('|'), 'gross 1st to 4th, each partner: ' + g(i => i).join(' | '));
  ok(g(i => 11 - i).join('|') === WANT.map(x => `${x}+2,${x}+2`).join('|'), 'net 1st to 4th, each partner: ' + g(i => 11 - i).join(' | ')); }
// the repo files
const now = new Date('2027-01-02T06:00:00Z'), tables = [{ _id: 'standard', title: 'Standard', places: WANT }, { _id: 'team', title: 'Team', places: [8, 6, 4, 2] }];
for (const [f, title] of [['pinehurst', '2-Man Modified Pinehurst'], ['666', 'Hotter than Hell 6-6-6'], ['red-white-blue', 'Red White & Blue Shamble']]) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tmp-')); fs.mkdirSync(path.join(tmp, 's')); fs.copyFileSync(path.join(dir, `points-2027-${f}.json`), path.join(tmp, 's/a.json'));
  const live = { _id: 'x', title, pointsTable: 'team', participationPoints: 2, details: { poyPlaces: 4 } }, sent = [];
  const req = async (m, u, b) => { if (m === 'GET') return { dataItem: { data: live } }; sent.push([m, b]); if (m === 'PATCH') for (const x of b.patch.fieldModifications) live[x.fieldPath] = x.setFieldOptions.value; return {}; };
  let o = await run({ dir: tmp, req, now }); const log = sent[1] && sent[1][1].dataItem.data;
  ok(!o.failed && E.placePoints(live, tables).places.join() === '10,7,5,3' && live.participationPoints === 2, title + ': 10, 7, 5, 3 and the 2 for playing');
  ok(log && log.parent === 'bbsEventLog' && log.docId === JSON.parse(fs.readFileSync(path.join(tmp, 's/a.json'))).eventId && log.data.changes.some(c => c.from === '8, 6, 4, 2' && c.to === '10, 7, 5, 3'), title + ': the change is on the event\'s change record');
  o = await run({ dir: tmp, req, now }); ok(sent.length === 2, title + ': a second publish changes nothing');
  live.pointsTable = 'major'; await run({ dir: tmp, req, now }); ok(live.pointsTable === 'major', title + ': a table the board picks later is kept');
}
const tj = JSON.parse(fs.readFileSync(path.join(dir, 'points-table-team.json'), 'utf8')), plan = async p => (await planFile('a.json', tj, async () => ({ organizationId: 'sterling-mga', places: p }), now))[0].set;
ok((await plan([8, 6, 4, 2])).places.join() === '10,7,5,3' && !Object.keys(await plan(WANT)).length && !Object.keys(await plan([9, 9])).length, 'the Team table goes to 10, 7, 5, 3, once, and only from the handbook\'s numbers');
ok(!JSON.stringify(A.APPROVE_QUESTIONS).includes('8, 6, 4'), 'nobody is asked about it any more');
done();
