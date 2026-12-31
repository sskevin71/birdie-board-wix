// scripts/roster-fix.mjs (Kevin, Dec 30 2026: a player on Bill Henry's roster by mistake). Made-up rows, no network.
// usage: node tests/local/roster-fix.mjs
import fs from 'fs'; import os from 'os'; import path from 'path';
import { planRosterFix, runRosterFix } from '../../scripts/roster-fix.mjs';
import { run } from '../../scripts/data-sync.mjs';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const row = (id, name, more) => ({ _id: 'ev-' + id, eventId: 'ev', organizationId: 'sterling-mga', memberId: id, playerName: name, teamId: 'ev-red', status: 'entered', _createdDate: { $date: '2026-11-10T00:00:00Z' }, ...more });
const db = () => ({
  Events: [{ _id: 'ev', organizationId: 'client' }, { _id: 'mga', organizationId: 'sterling-mga' }],
  Entries: [row('a', 'Able, Al'), row('b', 'Baker, Bo'), row('c', 'Cole, Cy', { teeTime: '9:00 AM' }), row('d', 'Dean, Di'), row('d2', 'Dean, Di'), row('e', 'Eve, Ed'),
    { ...row('a', 'Able, Al'), _id: 'mga-a', eventId: 'mga' }],
  Scores: [{ _id: 's1', eventId: 'ev', memberId: 'e' }], Results: [{ _id: 'r1', eventId: 'mga', memberId: 'a', points: 5 }], Members: [{ _id: 'a' }], Handicaps: [{ _id: 'h', memberId: 'a' }]
});
const J = (remove, more) => ({ eventId: 'ev', orgId: 'client', until: '2027-01-15T06:00:00Z', rosterFix: { remove }, ...more });
const go = async (json, { dry, now, data } = {}) => {
  const d = data || db(), calls = [], dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rf-')); fs.mkdirSync(path.join(dir, 'x')); fs.writeFileSync(path.join(dir, 'x/f.json'), JSON.stringify(json));
  const req = async (m, url, body) => {
    if (m === 'POST' && /\/query$/.test(url)) { const [k, v] = Object.entries(body.query.filter)[0]; return { dataItems: d[body.dataCollectionId].filter(x => x[k] === v.$eq).map(x => ({ id: x._id, data: x })) }; }
    calls.push(m + ' ' + url); const u = new URL(url), c = u.searchParams.get('dataCollectionId'), id = decodeURIComponent(u.pathname.split('/').pop());
    if (m !== 'DELETE') throw new Error('unexpected ' + m); d[c] = d[c].filter(x => x._id !== id); return {};
  };
  return { ...(await run({ dir, req, dry, now: now || new Date('2026-12-31T00:00:00Z') })), calls, d };
};
let r = await go(J(['Able, Al']));
const b4 = db();
ok(r.calls.length === 1 && r.failed === 0 && !r.d.Entries.some(e => e._id === 'ev-a') && r.d.Entries.length === b4.Entries.length - 1, 'takes off that one row and no other');
ok(r.d.Entries.some(e => e._id === 'mga-a') && ['Members', 'Results', 'Scores', 'Handicaps', 'Events'].every(c => JSON.stringify(r.d[c]) === JSON.stringify(b4[c])), 'his MGA entry, results, scores, handicap and membership are untouched');
ok(!/Able|ev-a/.test(r.lines.join(' ')), 'no name or row id in the log');
const again = await go(J(['Able, Al']), { data: r.d }); ok(!again.calls.length && again.failed === 0, 'a second run does nothing');
r = await go(J(['Able, Al']), { dry: true }); ok(!r.calls.length && /would remove .*1 rows/.test(r.lines.join('\n')), 'a dry run writes nothing');
r = await go(J(['Able, Al']), { now: new Date('2027-02-01T00:00:00Z') }); ok(!r.calls.length && !r.failed, 'after its until date the file does nothing');
r = await go(J(['Able, Al'], { until: undefined })); ok(!r.calls.length, 'no until date: nothing');
for (const [n, w] of [['Cole, Cy', 'a row with a tee time'], ['Eve, Ed', 'a player with a score in the event'], ['Dean, Di', 'a name on two rows']]) { r = await go(J([n])); ok(!r.calls.length && r.failed === 1, w + ' is refused'); }
r = await go(J(['Able, Al'], { eventId: 'mga', orgId: 'sterling-mga' })); ok(!r.calls.length && r.failed === 1, 'an MGA event is never changed');
r = await go(J(['Able, Al'], { eventId: 'mga' })); ok(!r.calls.length && r.failed === 1, 'an event of another group is refused');
r = await go(J(['Able, Al'], { eventId: 'gone' })); ok(!r.calls.length && !r.failed && /^skip/.test(r.lines[0]), 'an event that is not on the site: left alone');
ok(planRosterFix(J([]), { event: b4.Events[0], entries: b4.Entries }).error, 'no names: refused');
// ---- unlink: only the guess that ties a line to a member (Kevin, Dec 30 2026: "any other icon off that person's screen")
const U = (unlink, more) => ({ eventId: 'ev', orgId: 'client', until: '2027-01-15T06:00:00Z', rosterFix: { unlink }, ...more });
const goU = async (json, { dry, data } = {}) => {
  const d = data || { Events: [{ _id: 'ev', organizationId: 'client' }, { _id: 'mga', organizationId: 'sterling-mga' }], Members: [{ _id: 'm1', organizationId: 'sterling-mga', firstName: 'Al', lastName: 'Able' }, { _id: 'm2', organizationId: 'sterling-mga', firstName: 'Bo', lastName: 'Baker' }],
    Entries: [{ _id: 'g1', eventId: 'ev', playerName: 'Able', suggestedMemberId: 'm1', teamId: 't1', feeOwed: 100 }, { _id: 'g2', eventId: 'ev', playerName: 'Baker', suggestedMemberId: 'm2' }, { _id: 'g3', eventId: 'mga', playerName: 'Able', memberId: 'm1' }] }, calls = [];
  const req = async (m, url, body) => { if (/\/query$/.test(url)) { const [k, v] = Object.entries(body.query.filter)[0]; return { dataItems: d[body.dataCollectionId].filter(x => x[k] === v.$eq).map(x => ({ data: x })) }; }
    calls.push(m); if (m !== 'PATCH') throw new Error('unexpected ' + m); const e = d.Entries.find(x => x._id === body.patch.dataItemId); body.patch.fieldModifications.forEach(f => { e[f.fieldPath] = f.setFieldOptions.value; }); return {}; };
  return { ...(await runRosterFix({ json, req, dry, now: new Date('2026-12-31T00:00:00Z'), tag: 'x' })), calls, d };
};
r = await goU(U([{ row: 'Able', member: 'Al Able' }]));
ok(r.done === 1 && r.calls.join() === 'PATCH' && JSON.stringify(r.d.Entries[0]) === JSON.stringify({ _id: 'g1', eventId: 'ev', playerName: 'Able', suggestedMemberId: '', teamId: 't1', feeOwed: 100 }), 'unlink clears the guess and keeps the line, its team and its fee');
ok(r.d.Entries[1].suggestedMemberId === 'm2' && r.d.Entries[2].memberId === 'm1' && !/Able|g1/.test(r.lines.join(' ')), 'nobody else and no MGA row changes; no name in the log');
ok((await goU(U([{ row: 'Able', member: 'Al Able' }]), { data: r.d })).calls.length === 0, 'unlink: a second run does nothing');
ok((await goU(U([{ row: 'Able', member: 'Al Able' }]), { dry: true })).calls.length === 0, 'unlink: a dry run writes nothing');
r = await goU(U([{ row: 'Able', member: 'Al Able' }], { eventId: 'mga', orgId: 'sterling-mga' })); ok(!r.calls.length && r.failed === 1, 'unlink: an MGA event is never changed');
console.log(bad ? bad + ' FAIL' : 'all ok'); process.exit(bad ? 1 : 0);
