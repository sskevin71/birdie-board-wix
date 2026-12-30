// Item 8 (Kevin, Dec 8 2026): repo-to-Wix data sync (scripts/data-sync.mjs). Made-up live rows, no network.
//   node tests/local/data-sync.mjs
import fs from 'fs'; import os from 'os'; import path from 'path';
import { fillEmpty, isEmpty, run, dataFiles, switchFields } from '../../scripts/data-sync.mjs';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
ok(isEmpty('') && isEmpty('  ') && isEmpty(null) && isEmpty([]) && isEmpty({}) && !isEmpty(0) && !isEmpty(false) && !isEmpty('x'), 'empty: blank text, null, [], {} (0 and false are values)');
const f = fillEmpty({ title: 'Admin title', format: '', description: null, season: 2027, _id: 'x' }, { _id: 'y', title: 'Repo title', format: 'Best ball', description: 'Repo words', season: 2028, status: 'draft', courseName: '' });
ok(JSON.stringify(f) === JSON.stringify({ format: 'Best ball', description: 'Repo words', status: 'draft' }), 'fills only empty fields; an admin\'s title and season stay; system and empty repo fields never ' + JSON.stringify(f));
// A made-up data folder
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-'));
fs.mkdirSync(path.join(dir, 'club')); fs.mkdirSync(path.join(dir, 'club', 'sub'));
fs.writeFileSync(path.join(dir, 'club', 'a-2027.json'), JSON.stringify({ eventId: 'a-2027', row: { _id: 'a-2027', title: 'A', format: 'Scramble', description: 'Words' } }));
fs.writeFileSync(path.join(dir, 'club', 'b-2027.json'), JSON.stringify({ eventId: 'b-2027', row: { title: 'B' } }));
fs.writeFileSync(path.join(dir, 'club', 'c-2027.json'), JSON.stringify({ eventId: 'c-2027', row: { title: 'C' } }));
fs.writeFileSync(path.join(dir, 'club', 'notes.json'), JSON.stringify({ hello: 1 }));
fs.writeFileSync(path.join(dir, 'club', 'sub', 'deep.json'), JSON.stringify({ eventId: 'deep', row: { title: 'D' } }));
fs.writeFileSync(path.join(dir, 'club', 'README.md'), 'x');
ok(dataFiles(dir).map(x => path.basename(x)).join() === 'a-2027.json,b-2027.json,c-2027.json,notes.json', 'reads data/<client>/*.json only');
const LIVE = { 'Events/a-2027': { _id: 'a-2027', title: 'A (admin)', format: '', description: '' }, 'Events/b-2027': { _id: 'b-2027', title: 'B' } };
const calls = [];
const req = async (m, url, body) => { calls.push([m, url, body]);
  if (m === 'GET') { const id = decodeURIComponent(url.split('/items/')[1].split('?')[0]), col = /dataCollectionId=(\w+)/.exec(url)[1]; const d = LIVE[col + '/' + id]; if (!d) throw new Error('404 not found'); return { dataItem: { data: d } }; }
  return {}; };
let out = await run({ dir, req, dry: true });
ok(out.lines.join('|') === 'would fill club/a-2027.json -> Events a-2027: format, description|same club/b-2027.json -> Events b-2027: nothing empty to fill|skip club/c-2027.json -> Events c-2027: not on the site: left alone (the sync never adds rows)' && calls.every(c => c[0] === 'GET'), 'dry run: says what it would fill, writes nothing ' + out.lines.join(' | '));
calls.length = 0; out = await run({ dir, req, dry: false });
const p = calls.filter(c => c[0] === 'PATCH');
ok(p.length === 1 && p[0][2].dataCollectionId === 'Events' && p[0][2].patch.dataItemId === 'a-2027' && p[0][2].patch.fieldModifications.map(x => x.fieldPath + '=' + x.setFieldOptions.value + ':' + x.action).join() === 'format=Scramble:SET_FIELD,description=Words:SET_FIELD' && out.filled === 2 && out.failed === 0, 'live: one patch, SET_FIELD on the two empty fields only, never title');
ok(!out.lines.join(' ').includes('Scramble') && !out.lines.join(' ').includes('Words'), 'logs field names, never values (public logs)');
const bad500 = async (m, url) => { if (m === 'GET') return { dataItem: { data: { _id: 'a-2027' } } }; throw new Error('500 boom'); };
out = await run({ dir, req: bad500, dry: false });
ok(out.failed === 3 && out.lines.filter(l => /^FAIL/.test(l)).length === 3, 'a write that fails is a FAIL line (the job then fails)');
// The real repo files plan cleanly against empty made-up rows (shape check, no network)
const real = path.join(path.dirname(new URL(import.meta.url).pathname), '../../data');
const empty = async (m, url) => { if (m === 'GET') { const id = decodeURIComponent(url.split('/items/')[1].split('?')[0]); return { dataItem: { data: { _id: id } } }; } return {}; };
out = await run({ dir: real, req: empty, dry: true, now: new Date('2027-01-01T00:00:00Z') }); // after every dated file's until (field files read live rows)
ok(out.failed === 0 && out.lines.some(l => /le-triomphe\/cfb-2027\.json -> Events cfb-2027: .*title/.test(l)) && out.lines.some(l => /sbs\/hfd-2027-packet\.json -> Events 2027-hfd-golf-classic/.test(l)) && out.lines.some(l => /sbs\/brand\.json -> Organizations signature-brand-strategies/.test(l)), 'the repo\'s own files: Le Triomphe rows, HFD packet, SBS brand are planned ' + out.lines.length + ' lines');
// HFD packet: only charity keys that were empty, as nested fields; an organizer's own keys are never rewritten
const dir2 = fs.mkdtempSync(path.join(os.tmpdir(), 'ds2-')); fs.mkdirSync(path.join(dir2, 'sbs'));
fs.copyFileSync(path.join(real, 'sbs', 'hfd-2027-packet.json'), path.join(dir2, 'sbs', 'hfd-2027-packet.json'));
const calls2 = [];
const hfd = async (m, url, body) => { calls2.push([m, body]); if (m === 'GET') return { dataItem: { data: { _id: '2027-hfd-golf-classic', description: 'Organizer words', format: '', gameSettings: { charity: { beneficiary: 'Organizer cause', contactEmail: 'kept@example.com', tiers: [{ level: 'Title', price: 5000 }], sponsors: [{ company: 'Sample' }] } } } } }; return {}; };
out = await run({ dir: dir2, req: hfd, dry: false });
const fm = (calls2.find(c => c[0] === 'PATCH') || [0, { patch: { fieldModifications: [] } }])[1].patch.fieldModifications.map(x => x.fieldPath);
ok(fm.length > 0 && fm.every(x => x === 'format' || x === 'fieldLimit' || /^gameSettings\.charity\./.test(x)) && !fm.includes('gameSettings') && !fm.includes('description') && !fm.includes('gameSettings.charity.beneficiary') && !fm.includes('gameSettings.charity.tiers') && !fm.includes('gameSettings.charity.sponsors') && !fm.some(x => /contact/i.test(x)), 'HFD packet: nested empty charity keys only; organizer description, cause, priced tiers, sponsors and contact kept ' + fm.join(','));

// Dated switch (Kevin, Dec 15 2026: "all changes do go through the repo"): { eventId, set, until }
const T0 = new Date('2026-12-15T15:00:00Z');
let sw = switchFields({ onlineSignup: false, status: 'open' }, { onlineSignup: true, status: 'open' }, '2026-12-22T06:00:00Z', T0);
ok(JSON.stringify(sw.out) === '{"onlineSignup":true}', 'set: writes only the field that differs on the site');
sw = switchFields({ onlineSignup: false }, { onlineSignup: true }, '2026-12-22T06:00:00Z', new Date('2026-12-23T00:00:00Z'));
ok(!Object.keys(sw.out).length && /ended/.test(sw.notes[0]), 'set: does nothing after its until date (an admin\'s later change stays)');
sw = switchFields({}, { onlineSignup: true }, '', T0);
ok(!Object.keys(sw.out).length && /until/.test(sw.notes[0]), 'set: needs an until date');
sw = switchFields({ title: 'A' }, { title: 'B', status: 'gone', guestsAllowed: 'yes', entryFee: 0 }, '2026-12-22T06:00:00Z', T0);
ok(!Object.keys(sw.out).length && sw.notes.length === 4, 'set: only onlineSignup, status and guestsAllowed, with values the site takes ' + JSON.stringify(sw.notes));
const dir3 = fs.mkdtempSync(path.join(os.tmpdir(), 'ds3-')); fs.mkdirSync(path.join(dir3, 'club'));
fs.writeFileSync(path.join(dir3, 'club', 'sw.json'), JSON.stringify({ eventId: 'e9', set: { onlineSignup: true }, until: '2026-12-22T06:00:00Z' }));
const calls3 = [];
const r3 = async (m, url, body) => { calls3.push([m, body]); if (m === 'GET') return { dataItem: { data: { _id: 'e9', onlineSignup: false, status: 'open' } } }; return {}; };
out = await run({ dir: dir3, req: r3, dry: false, now: T0 });
const p3 = calls3.filter(c => c[0] === 'PATCH');
ok(p3.length === 1 && JSON.stringify(p3[0][1].patch.fieldModifications.map(x => [x.fieldPath, x.setFieldOptions.value])) === '[["onlineSignup",true]]' && out.lines[0] === 'filled club/sw.json -> Events e9: onlineSignup', 'set file: one PATCH of onlineSignup, logged by name ' + out.lines[0]);
calls3.length = 0; out = await run({ dir: dir3, req: r3, dry: false, now: new Date('2027-01-01T00:00:00Z') });
ok(!calls3.some(c => c[0] === 'PATCH') && /ended/.test(out.lines[0]), 'set file after until: no write');
out = await run({ dir: real, req: empty, dry: true, now: T0 });
ok(out.lines.some(l => /sterling\/jan9-pinehurst-signup\.json -> Events 49d34d71-5982-4153-af2a-c121f6dd7099: onlineSignup, scorersOnly$/.test(l)), 'the Jan 9 Pinehurst file plans member sign-up off and scoring by the board and its picked scorers only (Dec 30 2026)');

// Open on their date (Kevin, Dec 15 2026): from "signupOpens" + untilDays, and the hourly --switches run
sw = switchFields({ status: 'draft', onlineSignup: true }, { status: 'open', onlineSignup: true }, '2027-01-13T06:00:00Z', new Date('2027-01-10T05:59:00Z'), '2027-01-10T06:00:00Z');
ok(!Object.keys(sw.out).length && /starts/.test(sw.notes[0]), 'from: nothing before the open time');
sw = switchFields({ status: 'draft', onlineSignup: true }, { status: 'open', onlineSignup: true }, '2027-01-13T06:00:00Z', new Date('2027-01-10T06:03:00Z'), '2027-01-10T06:00:00Z');
ok(JSON.stringify(sw.out) === '{"status":"open"}', 'from: at the open time a draft is made active');
const dir4 = fs.mkdtempSync(path.join(os.tmpdir(), 'ds4-')); fs.mkdirSync(path.join(dir4, 'club'));
fs.writeFileSync(path.join(dir4, 'club', 'open-rb.json'), JSON.stringify({ eventId: 'rb', set: { status: 'open', onlineSignup: true }, from: 'signupOpens', untilDays: 3 }));
fs.writeFileSync(path.join(dir4, 'club', 'fill.json'), JSON.stringify({ eventId: 'rb', row: { format: 'Stroke' } }));
let LIVE4 = { _id: 'rb', status: 'draft', onlineSignup: false, signupOpens: { $date: '2027-01-10T06:00:00Z' }, format: '' };
const calls4 = [];
const r4 = async (m, url, body) => { calls4.push([m, body]); if (m === 'GET') return { dataItem: { data: LIVE4 } }; return {}; };
out = await run({ dir: dir4, req: r4, dry: false, now: new Date('2027-01-09T12:00:00Z'), switchesOnly: true });
ok(!calls4.some(c => c[0] === 'PATCH'), 'hourly run before the open time: no write ' + out.lines.join(' | '));
calls4.length = 0; out = await run({ dir: dir4, req: r4, dry: false, now: new Date('2027-01-10T06:03:00Z'), switchesOnly: true });
const p4 = calls4.filter(c => c[0] === 'PATCH');
ok(p4.length === 1 && JSON.stringify(p4[0][1].patch.fieldModifications.map(x => x.fieldPath).sort()) === '["onlineSignup","status"]', 'hourly run after the open time: status and sign-up only, the fill file is left to the publish run');
LIVE4 = { ...LIVE4, signupOpens: { $date: '2027-01-17T06:00:00Z' } };
calls4.length = 0; out = await run({ dir: dir4, req: r4, dry: false, now: new Date('2027-01-10T06:03:00Z'), switchesOnly: true });
ok(!calls4.some(c => c[0] === 'PATCH'), 'the board moved the open date: the switch follows it');
LIVE4 = { ...LIVE4, signupOpens: { $date: '2027-01-10T06:00:00Z' }, status: 'draft' };
calls4.length = 0; out = await run({ dir: dir4, req: r4, dry: false, now: new Date('2027-01-14T00:00:00Z'), switchesOnly: true });
ok(!calls4.some(c => c[0] === 'PATCH'), '3 days after the open time: a draft the board set back stays a draft');
LIVE4 = { ...LIVE4, signupOpens: null };
calls4.length = 0; out = await run({ dir: dir4, req: r4, dry: false, now: new Date('2027-01-10T06:03:00Z'), switchesOnly: true });
ok(!calls4.some(c => c[0] === 'PATCH') && /no sign-up open date/.test(out.lines.join(' ')), 'no open date on the site: nothing switched');
out = await run({ dir: real, req: empty, dry: true, now: T0, switchesOnly: true });
ok(out.failed === 0 && out.lines.filter(l => /open-2027-/.test(l)).length === 12 && out.lines.length === 16 && out.lines.some(l => /practice-client-setup-no-points/.test(l)) && out.lines.some(l => /jan9-pinehurst-counts-for-poy/.test(l)) && out.lines.some(l => /test-mode-off/.test(l)) && !out.lines.some(l => /le-triomphe|sbs\/|as-played/.test(l)), 'the repo\'s 12 event switch files, the Jan 9 counts file and the practice no-points file (Kevin, Dec 18) and the test-mode switch read cleanly in the hourly run, and nothing else');
console.log(bad ? bad + ' FAILED' : 'PASS'); process.exit(bad ? 1 : 0);
