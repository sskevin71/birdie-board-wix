// Item 8 (Kevin, Dec 8 2026): repo-to-Wix data sync (scripts/data-sync.mjs). Made-up live rows, no network.
//   node tests/local/data-sync.mjs
import fs from 'fs'; import os from 'os'; import path from 'path';
import { fillEmpty, isEmpty, run, dataFiles } from '../../scripts/data-sync.mjs';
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
out = await run({ dir: real, req: empty, dry: true });
ok(out.failed === 0 && out.lines.some(l => /le-triomphe\/cfb-2027\.json -> Events cfb-2027: .*title/.test(l)) && out.lines.some(l => /sbs\/hfd-2027-packet\.json -> Events 2027-hfd-golf-classic/.test(l)) && out.lines.some(l => /sbs\/brand\.json -> Organizations signature-brand-strategies/.test(l)), 'the repo\'s own files: Le Triomphe rows, HFD packet, SBS brand are planned ' + out.lines.length + ' lines');
// HFD packet: only charity keys that were empty, as nested fields; an organizer's own keys are never rewritten
const dir2 = fs.mkdtempSync(path.join(os.tmpdir(), 'ds2-')); fs.mkdirSync(path.join(dir2, 'sbs'));
fs.copyFileSync(path.join(real, 'sbs', 'hfd-2027-packet.json'), path.join(dir2, 'sbs', 'hfd-2027-packet.json'));
const calls2 = [];
const hfd = async (m, url, body) => { calls2.push([m, body]); if (m === 'GET') return { dataItem: { data: { _id: '2027-hfd-golf-classic', description: 'Organizer words', format: '', gameSettings: { charity: { beneficiary: 'Organizer cause', contactEmail: 'kept@example.com', tiers: [{ level: 'Title', price: 5000 }], sponsors: [{ company: 'Sample' }] } } } } }; return {}; };
out = await run({ dir: dir2, req: hfd, dry: false });
const fm = (calls2.find(c => c[0] === 'PATCH') || [0, { patch: { fieldModifications: [] } }])[1].patch.fieldModifications.map(x => x.fieldPath);
ok(fm.length > 0 && fm.every(x => x === 'format' || x === 'fieldLimit' || /^gameSettings\.charity\./.test(x)) && !fm.includes('gameSettings') && !fm.includes('description') && !fm.includes('gameSettings.charity.beneficiary') && !fm.includes('gameSettings.charity.tiers') && !fm.includes('gameSettings.charity.sponsors') && !fm.some(x => /contact/i.test(x)), 'HFD packet: nested empty charity keys only; organizer description, cause, priced tiers, sponsors and contact kept ' + fm.join(','));
console.log(bad ? bad + ' FAILED' : 'PASS'); process.exit(bad ? 1 : 0);
