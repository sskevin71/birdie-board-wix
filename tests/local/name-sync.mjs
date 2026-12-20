// scripts/name-sync.mjs (Kevin, Dec 20 2026: MGA names match GHIN). Made-up members, no network.
// usage: node tests/local/name-sync.mjs
import fs from 'fs';
import { planRenames, runRenames, loginKey } from '../../scripts/name-sync.mjs';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const src = fs.readFileSync(new URL('../../src/backend/clubList.js', import.meta.url), 'utf8');
ok(src.includes(".split(',')[0].toLowerCase().replace(/[^a-z ]/g, '').trim().replace(/\\s+(jr|sr|ii|iii|iv)$/, '').replace(/ /g, '')"), 'log-in key is the site\'s own rule (clubList.js lastKey)');
ok(loginKey('Able, Sir') === 'able' && loginKey("O'Dell") === loginKey('ODell') && loginKey('McCoy') === loginKey('Mccoy') && loginKey('Ross III') === 'ross', 'log-in key ignores suffixes, titles after a comma, punctuation and case');
const members = [
  { _id: 'r1', organizationId: 'org', firstName: 'Al', lastName: 'Able, Sir', active: true },
  { _id: 'r2', organizationId: 'org', firstName: 'Bo junk', lastName: 'Baker', active: true },
  { _id: 'r3', organizationId: 'org', firstName: 'Cy', lastName: 'ODell', active: true },
  { _id: 'x3', organizationId: 'org', firstName: 'Cy', lastName: 'ODell', active: false },
  { _id: 'r4', organizationId: 'org', firstName: 'Di', lastName: 'Dean', active: true },
  { _id: 'r5', organizationId: 'org', firstName: 'Ed', lastName: 'Eve', active: true },
  { _id: 'r6', organizationId: 'org', firstName: 'Ed', lastName: 'Eve', active: true },
  { _id: 'o1', organizationId: 'other', firstName: 'Fy', lastName: 'Fox', active: true },
];
const entries = [
  { _id: 'e1', memberId: 'r1', playerName: 'Able, Sir, Al' }, { _id: 'e2', memberId: 'r2', playerName: 'Baker, Bo junk' },
  { _id: 'e3', memberId: 'r2', playerName: 'Somebody, Else' }, { _id: 'e4', memberId: 'r9', playerName: 'Baker, Bo junk' },
];
const players = [
  { from: { firstName: 'Al', lastName: 'Able, Sir' }, to: { firstName: 'Al', lastName: 'Able' } },
  { from: { firstName: 'Bo junk', lastName: 'Baker' }, to: { firstName: 'Bo', lastName: 'Baker' } },
  { from: { firstName: 'Cy', lastName: 'ODell' }, to: { firstName: 'Cy', lastName: "O'Dell" } },
  { from: { firstName: 'Di', lastName: 'Dean' }, to: { firstName: 'Di', lastName: 'Deane' } },
  { from: { firstName: 'Ed', lastName: 'Eve' }, to: { firstName: 'Ed', lastName: 'Eve' } },
  { from: { firstName: 'Fy', lastName: 'Fox' }, to: { firstName: 'Fyn', lastName: 'Fox' } },
  { from: { firstName: 'Gu', lastName: 'Gray' }, to: { firstName: 'Guy', lastName: 'Gray' } },
];
const json = { until: '2027-01-31T06:00:00Z', renames: { organizationId: 'org', players } };
const p = planRenames(json, { members, entries });
const by = new Map(p.members.map(m => [m.id, m.set]));
ok(by.get('r1') && by.get('r1').lastName === 'Able' && !('firstName' in by.get('r1')), 'title after a comma taken off the last name');
ok(by.get('r2') && by.get('r2').firstName === 'Bo', 'junk taken out of the first name');
ok(by.get('r3') && by.get('r3').lastName === "O'Dell" && !by.has('x3'), 'apostrophe added on the active row only');
ok(!by.has('r4') && p.counts.loginChange === 1, 'a fix that changes the log-in last name is refused');
ok(!by.has('r5') && !by.has('r6') && p.counts.twoRows === 1, 'a name on two active rows is never guessed');
ok(p.counts.notFound === 2, 'another club\'s member and a name not on the roster are left alone');
const ent = new Map(p.entries.map(e => [e.id, e.set.playerName]));
ok(ent.get('e1') === 'Able, Al' && ent.get('e2') === 'Baker, Bo' && !ent.has('e3') && !ent.has('e4'), 'his sign-up rows with the old name follow; other rows untouched');
// second run: nothing left to do
const after = members.map(m => by.has(m._id) ? { ...m, ...by.get(m._id) } : m);
const p2 = planRenames({ ...json, renames: { organizationId: 'org', players: players.slice(0, 3) } }, { members: after, entries: [] });
ok(p2.members.length === 0 && p2.counts.alreadyDone === 3, 'second run changes nothing');
// run(): dry run writes nothing; real run patches; ended file does nothing
const calls = [];
const req = async (method, url, body) => { calls.push([method, url, body]);
  if (url.endsWith('/query')) return { dataItems: (body.dataCollectionId === 'Members' ? members : entries).map(d => ({ data: d })) };
  return {}; };
const ok3 = { until: '2027-01-31T06:00:00Z', renames: { organizationId: 'org', players: players.slice(0, 3) } };
let r = await runRenames({ json: ok3, req, dry: true, now: new Date('2026-12-20'), tag: 't' });
ok(!calls.some(c => c[0] === 'PATCH') && r.failed === 0 && r.lines.some(l => l.startsWith('would change')), 'dry run writes nothing');
r = await runRenames({ json: ok3, req, dry: false, now: new Date('2026-12-20'), tag: 't' });
const patches = calls.filter(c => c[0] === 'PATCH');
ok(patches.length === 5 && r.done === 5 && r.failed === 0, 'real run: 3 member rows and 2 sign-up rows patched');
ok(!r.lines.join(' ').match(/Able|Baker|Dell/), 'log lines hold counts only, no names');
r = await runRenames({ json: ok3, req, dry: false, now: new Date('2027-02-01'), tag: 't' });
ok(r.done === 0 && r.lines[0].includes('ended'), 'after until: left alone');
console.log(bad ? `${bad} FAILED` : 'ALL OK'); process.exit(bad ? 1 : 0);
