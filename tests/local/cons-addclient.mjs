// SBS-006 (Dec 7 2026): Add client rules (src/backend/addClient.js). Sample names and addresses only.
// usage: node tests/local/cons-addclient.mjs
import { clientSlug, cleanClientForm, clientRows, HOLD } from '../../src/backend/addClient.js';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const throws = (f, re) => { try { f(); return false; } catch (e) { return re.test(e.message); } };

ok(clientSlug('Bayou Kids Foundation', []) === 'bayou-kids-foundation', 'slug from the name');
ok(clientSlug('Bayou Kids Foundation', ['bayou-kids-foundation']) === 'bayou-kids-foundation-2', 'a taken name gets -2');
ok(clientSlug('Bayou Kids Foundation', ['bayou-kids-foundation', 'bayou-kids-foundation-2']) === 'bayou-kids-foundation-3', 'and -3');
ok(clientSlug('Sterling Ladies Fund', []) === 'client-sterling-ladies-fund', 'never a sterling- id');
ok(clientSlug('Café & Co.', []) === 'cafe-and-co', 'accents and & made plain');
ok(clientSlug('!!!', []) === 'client', 'a name with no letters gets "client"');

ok(throws(() => cleanClientForm({ name: 'A', type: 'charity' }), /name/), 'name needed');
ok(throws(() => cleanClientForm({ name: 'Sample', type: 'x' }), /kind/), 'kind of client needed');
ok(throws(() => cleanClientForm({ name: 'Sample', type: 'other', admins: [{ name: 'Pat', email: 'nope' }] }), /email for Pat/), 'bad admin email refused');
ok(throws(() => cleanClientForm({ name: 'Sample', type: 'other', admins: [{ name: '', email: 'pat@example.com' }] }), /admin a name/), 'admin needs a name');
const f = cleanClientForm({ name: '  Sample  <b>Fund</b> ', type: 'corporate', contactName: 'Pat Sample', admins: [{ name: 'Pat', email: 'PAT@example.com' }, { name: 'Pat again', email: 'pat@example.com' }, { name: '', email: '' }] });
ok(f.name === 'Sample b Fund /b' || !/[<>]/.test(f.name), 'no < > kept in the name');
ok(f.type === 'corporate outing' && f.contactName === 'Pat Sample', 'type word and contact name');
ok(f.admins.length === 1 && f.admins[0].email === 'pat@example.com', 'emails lowercased, a repeat and blank rows dropped');

const now = new Date('2026-12-07T23:00:00Z');
const { org, event } = clientRows({ name: 'Bayou Kids Foundation', type: 'charity', contactName: 'Pat Sample', admins: [{ name: 'Lee Sample', email: 'lee@example.com' }] }, 'sample-consultancy', ['bayou-kids-foundation'], { name: 'Sample Consultant', email: 'consultant@example.com' }, 'owner@example.com', now);
ok(org._id === 'bayou-kids-foundation-2' && org.slug === org._id, 'org id unique');
ok(org.type === 'charity tournament' && org.status === 'setup' && org.settings.hidden === true && org.settings.runBy === 'sample-consultancy', 'charity, setup, hidden, runBy the consultancy');
ok(org.settings.notMGA === true && org.settings.countsForPOY === false, 'not an MGA group, no POY');
const al = org.settings.adminList;
ok(al.length === 3 && al[0].email === 'owner@example.com' && !al[0].inviteStatus, 'Kevin first on the admin list');
ok(al.slice(1).every(a => a.inviteStatus === HOLD) && al[1].email === 'consultant@example.com' && al[2].email === 'lee@example.com', 'consultant and client admins, every invite held');
ok(org.settings.admins.join('|') === 'Kevin Squyres|Sample Consultant|Lee Sample', 'admin names list');
ok(org.settings.setupLog.length === 1 && org.settings.setupLog[0].at === now.toISOString() && /nothing sent/.test(org.settings.setupLog[0].action), 'setup log line');
ok(!('plan' in org) && !JSON.stringify(org).match(/\$|price|fee/i), 'no plan, prices or fees on the row');
ok(event.title === 'Bayou Kids Foundation golf tournament' && event.organizationId === org._id && event.status === 'draft' && !('startDate' in event) && !JSON.stringify(event).match(/fee|price|\$/i), 'one draft event, no date, no prices');
const own = clientRows({ name: 'Owner Added', type: 'other' }, 'sample-consultancy', [], { name: 'Kevin Squyres', email: '' }, 'owner@example.com', now);
ok(own.org.settings.adminList.length === 1, 'owner adding: only Kevin on the list');
const dupe = clientRows({ name: 'Dupe', type: 'other', admins: [{ name: 'K', email: 'owner@example.com' }] }, 'c', [], { name: 'C', email: 'OWNER@example.com' }, 'owner@example.com', now);
ok(dupe.org.settings.adminList.length === 1, 'Kevin never twice');

console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0);
