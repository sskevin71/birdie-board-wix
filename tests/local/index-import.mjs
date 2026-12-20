// scripts/index-import.mjs (Kevin, Dec 20 2026: the Dec 20 GHIN Handicap Index list for the MGA roster). Made-up members, no
// network. usage: node tests/local/index-import.mjs
import { planIndexes, runIndexes, nameKey, indexNumber } from '../../scripts/index-import.mjs';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const dt = (s) => ({ $date: s + 'T18:00:00Z' });
ok(nameKey('Demko, II, Rick') === 'demko|rick' && nameKey("O'Neil, Pat ") === 'oneil|pat' && nameKey('Kennedy, Lord, Kelly') === 'kennedy|kelly' && nameKey('Nobody') === null, 'name keys: suffix after the comma, punctuation, spaces');
ok(indexNumber(-5.8) === -5.8 && indexNumber('+1.5') === -1.5 && indexNumber(' GHIN Number Invalid') === null && indexNumber('16.0') === 16 && indexNumber(99) === null, 'index numbers: plus as negative, junk and out of range left out');
const members = [
  { _id: 'm-a', organizationId: 'org', lastName: 'Able', firstName: 'Al', active: true },
  { _id: 'm-b', organizationId: 'org', lastName: 'Baker, Jr', firstName: 'Bo', active: true },
  { _id: 'm-c', organizationId: 'org', lastName: 'Cole', firstName: 'Cy', active: true },
  { _id: 'x-c', organizationId: 'org', lastName: 'Cole', firstName: 'Cy', active: false }, // old inactive copy: ignored
  { _id: 'm-d', organizationId: 'org', lastName: 'Dean', firstName: 'Di', active: true },
  { _id: 'm-e', organizationId: 'org', lastName: 'Eve', firstName: 'Ed', active: true },
  { _id: 'm-e2', organizationId: 'org', lastName: 'Eve', firstName: 'Ed', active: true }, // two live rows, one name: never guessed
];
const hcps = [
  { _id: 'h1', memberId: 'm-a', index: 8.1, asOf: dt('2026-12-07'), competitionHandicap: 10, competitionScoresUsed: [80, 82], adjustment: 1, adjustmentNote: 'board', competitionRule: 'r' },
  { _id: 'h0', memberId: 'm-a', index: 9.0, asOf: dt('2026-09-22'), competitionHandicap: 12 },
  { _id: 'h2', memberId: 'm-b', index: -6, asOf: dt('2026-12-07'), competitionHandicap: -7 },
  { _id: 'h3', memberId: 'm-c', index: 4, asOf: dt('2026-12-07'), competitionHandicap: 0 },
];
const json = { until: '2027-01-08T06:00:00Z', indexes: { organizationId: 'org', asOf: '2026-12-20T18:00:00Z', source: 'test list', players: [
  { name: 'Able, Al', index: 8.4 }, { name: 'Baker, Jr, Bo', index: -5.8 }, { name: 'Cole, Cy', index: 4 }, { name: 'Dean, Di', index: 12.2 },
  { name: 'Eve, Ed', index: 3 }, { name: 'Zed, Zo', index: 1 }, { name: 'Able, Al', index: 'x' } ] } };
const p = planIndexes(json, { members, hcps });
const by = new Map(p.inserts.map(i => [i.memberId, i.data]));
ok(p.inserts.length === 4 && !by.has('x-c') && !by.has('m-e'), 'four new rows: active members only, a name with two live rows left out ' + JSON.stringify(p.counts));
ok(by.get('m-a').index === 8.4 && by.get('m-a').competitionHandicap === 10 && by.get('m-a').adjustment === 1 && by.get('m-a').adjustmentNote === 'board' && JSON.stringify(by.get('m-a').competitionScoresUsed) === '[80,82]' && by.get('m-a').competitionRule === 'r', 'Able: new index, Tournament Handicap, scores used and board adjustment carried from his LATEST row');
ok(by.get('m-a').asOf.$date === '2026-12-20T18:00:00.000Z' && by.get('m-a').source === 'test list' && by.get('m-a').organizationId === 'org', 'row dated the list day, with its source');
ok(by.get('m-b').index === -5.8 && by.get('m-b').competitionHandicap === -7, 'Baker (suffix on the roster name): plus index stays negative (+5.8)');
ok(by.get('m-c').index === 4, 'Cole: same index still gets a Dec 20 row (the as-of date moves)');
ok(by.get('m-d').index === 12.2 && by.get('m-d').competitionHandicap === null && by.get('m-d').adjustment === 0, 'Dean: first index on file, no Tournament Handicap yet');
ok(p.counts.notOnRoster === 1 && p.counts.twoOnRoster === 1 && p.counts.changed === 2 && p.counts.sameIndex === 1 && p.counts.first === 1, 'counts: 1 not on the roster, 1 two-row name, 2 changed, 1 same, 1 first');
// second run on the updated rows adds nothing
const after = hcps.concat(p.inserts.map((i, n) => ({ _id: 'n' + n, ...i.data })));
ok(planIndexes(json, { members, hcps: after }).inserts.length === 0, 'second run: nothing to add');
// a newer index already on the site (GHIN sync after the list) is never pushed back
const newer = hcps.concat([{ _id: 'g', memberId: 'm-d', index: 11.9, asOf: dt('2026-12-22') }]);
ok(!planIndexes(json, { members, hcps: newer }).inserts.some(i => i.memberId === 'm-d'), 'a newer index on the site is left alone');
// runIndexes with a fake REST
const calls = [];
const req = async (m, url, body) => { calls.push([m, url, body]);
  if (m === 'POST' && /\/query$/.test(url)) { const c = body.dataCollectionId; const rows = c === 'Members' ? members : c === 'Handicaps' ? hcps : []; return { dataItems: (body.query.paging.offset ? [] : rows).map(d => ({ data: d })) }; }
  return {}; };
const r = await runIndexes({ json, req, dry: false, now: new Date('2026-12-21T12:00:00Z'), tag: 'x' });
const ins = calls.filter(c => c[0] === 'POST' && !/\/query$/.test(c[1]));
ok(ins.length === 4 && ins.every(c => c[2].dataCollectionId === 'Handicaps' && c[2].dataItem.data.memberId) && r.done === 4, 'live run: 4 Handicaps inserts ' + r.lines.join(' | '));
ok(r.failed === 1 && /more than one roster/.test(r.lines.join(' ')), 'a name with two live roster rows is reported as a failure to fix');
ok(!calls.some(c => c[0] === 'PATCH' || c[0] === 'DELETE'), 'never edits or deletes a row');
ok(!/Able|Baker|Dean|8\.4|m-a/.test(r.lines.join(' ')), 'logs carry no names, numbers or ids (public logs)');
const late = await runIndexes({ json, req, dry: false, now: new Date('2027-01-09T12:00:00Z'), tag: 'x' });
ok(late.done === 0 && /ended/.test(late.lines[0]), 'after until: left alone');
calls.length = 0;
const dry = await runIndexes({ json, req, dry: true, now: new Date('2026-12-21T12:00:00Z'), tag: 'x' });
ok(dry.done === 0 && /would add x: Handicaps 4 rows/.test(dry.lines.join(' ')) && calls.every(c => /\/query$/.test(c[1])), 'dry run writes nothing');
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
