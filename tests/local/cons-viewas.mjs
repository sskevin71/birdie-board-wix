// SBS-007 (Dec 7 2026): a consultant can "View as" an admin of one of her own clients.
// Checks the pure rule (src/backend/consultant.js consultantViewAsCheck, viewAsOrgIds) with sample rows, and that
// board.web.js, owner.js, clients.web.js and the two page codes wire it so every call is checked on the server.
// usage: node tests/local/cons-viewas.mjs
import fs from 'node:fs';
import { consultantViewAsCheck, viewAsOrgIds, VIEW_AS_REFUSED } from '../../src/backend/consultant.js';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const SHELDRA = 'wm-consultant-1', OTHER = 'wm-consultant-2';
const ORGS = [
  { _id: 'signature-brand-strategies', title: 'SBS', settings: { adminList: [{ name: 'Plain', email: 'plain@example.com' }], consultants: [{ wixMemberId: SHELDRA, name: 'Sample Consultant' }] } },
  { _id: 'hfd-golf-classic', title: 'HFD', settings: { runBy: 'signature-brand-strategies', adminList: [
    { name: 'HFD Organizer', email: 'Organizer@Example.com' }, { name: 'Kevin Squyres', email: 'kevin@example.com' },
    { name: 'Board Person', email: 'board@example.com' }, { name: 'Sample Consultant', email: 'sheldra@example.com' },
    { name: 'Other Consultant', email: 'other@example.com' }, { name: 'No Email' }] } },
  { _id: 'other-agency', title: 'Other agency', settings: { consultants: [{ wixMemberId: OTHER, name: 'Other Consultant' }] } },
  { _id: 'other-client', title: 'Other client', settings: { runBy: 'other-agency', adminList: [{ name: 'Their Admin', email: 'their@example.com' }] } },
  { _id: 'sterling-lga', title: 'Sterling LGA', settings: { runBy: 'signature-brand-strategies', adminList: [{ name: 'Lady', email: 'lady@example.com' }] } }
];
const base = { orgs: ORGS, wixMemberId: SHELDRA, ownerEmails: ['owner@example.com'], ownerNames: ['Kevin Squyres'], sterlingEmails: ['board@example.com'], consultantEmails: ['sheldra@example.com', 'other@example.com'], selfEmail: 'sheldra@example.com' };
const run = (p) => { try { return consultantViewAsCheck(Object.assign({}, base, p)); } catch (e) { return e.message; } };
const r = run({ orgId: 'hfd-golf-classic', email: ' organizer@example.com ' });
ok(r && r.email === 'organizer@example.com' && r.name === 'HFD Organizer' && r.orgId === 'hfd-golf-classic', 'consultant may view as an admin of her own client (email matched without case or spaces; name from the row)');
ok(run({ orgId: 'hfd-golf-classic', email: 'stranger@example.com' }) === VIEW_AS_REFUSED, 'an email not on that client\'s admin list is refused (nothing is trusted from the page)');
ok(run({ orgId: 'other-client', email: 'their@example.com' }) === VIEW_AS_REFUSED, 'an admin of another consultancy\'s client is refused');
ok(run({ orgId: 'sterling-lga', email: 'lady@example.com' }) === VIEW_AS_REFUSED, 'a Sterling group is refused even with a bad runBy');
ok(run({ orgId: 'hfd-golf-classic', email: 'board@example.com' }) === VIEW_AS_REFUSED, 'someone on a Sterling roster is refused');
ok(run({ orgId: 'hfd-golf-classic', email: 'kevin@example.com' }) === VIEW_AS_REFUSED, 'the platform owner (by name) is refused');
ok(run({ orgId: 'hfd-golf-classic', email: 'kevin@example.com', ownerNames: [] }) && run({ orgId: 'hfd-golf-classic', email: 'owner@example.com', orgs: ORGS.map(o => o._id === 'hfd-golf-classic' ? { ...o, settings: { ...o.settings, adminList: [{ name: 'X', email: 'owner@example.com' }] } } : o) }) === VIEW_AS_REFUSED, 'the platform owner (by email) is refused');
ok(run({ orgId: 'hfd-golf-classic', email: 'sheldra@example.com' }) === VIEW_AS_REFUSED, 'herself is refused');
ok(run({ orgId: 'hfd-golf-classic', email: 'other@example.com' }) === VIEW_AS_REFUSED, 'another consultant is refused (by email)');
ok(run({ orgId: 'hfd-golf-classic', email: 'other@example.com', consultantEmails: [] }) === VIEW_AS_REFUSED, 'another consultant is refused (by name, when the email lookup gave nothing)');
ok(run({ orgId: 'hfd-golf-classic', email: 'organizer@example.com', wixMemberId: 'wm-stranger' }) === VIEW_AS_REFUSED, 'a member who is not a consultant is refused');
ok(run({ orgId: 'hfd-golf-classic', email: 'organizer@example.com', wixMemberId: '' }) === VIEW_AS_REFUSED, 'no signed-in member id is refused');
ok(run({ orgId: '', email: 'organizer@example.com' }) === VIEW_AS_REFUSED && run({ orgId: 'hfd-golf-classic', email: '' }) === VIEW_AS_REFUSED && run({ orgId: 'hfd-golf-classic', email: 'not-an-email' }) === VIEW_AS_REFUSED, 'missing or bad org / email is refused');
ok(viewAsOrgIds(['hfd-golf-classic', 'cox-classic', 'sterling-mga'], ['signature-brand-strategies', 'hfd-golf-classic', 'sterling-mga']).join() === 'hfd-golf-classic', 'while viewing she sees only that person\'s groups that are her clients (never Sterling)');
ok(viewAsOrgIds([], ['hfd-golf-classic']).length === 0 && viewAsOrgIds(['x'], []).length === 0, 'empty lists give nothing');

const B = fs.readFileSync(new URL('../../src/backend/board.web.js', import.meta.url), 'utf8');
const O = fs.readFileSync(new URL('../../src/backend/owner.js', import.meta.url), 'utf8');
const C = fs.readFileSync(new URL('../../src/backend/clients.web.js', import.meta.url), 'utf8');
const D = fs.readFileSync(new URL('../../src/pages/Dashboard.wnss9.js', import.meta.url), 'utf8');
const S = fs.readFileSync(new URL('../../src/pages/Signature Brand Strategies.emu26.js', import.meta.url), 'utf8');
for (const fn of ['consultantViewAs', 'consultantAsMyGroups', 'consultantAsGroupPage', 'consultantAsTripRooms']) {
  const m = B.match(new RegExp('export const ' + fn + ' = webMethod\\(Permissions\\.SiteMember, async \\([^)]*\\) => \\{\\s*(?:const c = await _consVa\\(a\\))'));
  ok(!!m, fn + ' starts with the server check _consVa(a)');
  ok(D.includes(fn), 'My Event Center page code uses ' + fn);
}
ok(/_consVaOrg\(c, orgId\); return _groupPage/.test(B) && /_consVaOrg\(c, orgId\); return _tripRooms/.test(B), 'group page and trip rooms check the asked group is one of her clients');
ok(/consultantViewAsCheck\(\{ orgs, wixMemberId: wm\._id/.test(B), '_consVa passes the signed-in member id Wix reports, never one from the page');
ok(/data\.myTrips = \[\]; data\.mga = null/.test(B), 'their trips and MGA card are not shown (may be other groups)');
ok(/consultantAudit\('Viewed as'/.test(B), 'opening the view writes a "Viewed as" log row with her as the actor');
ok(/SBS-007[\s\S]{0,500}consultantOrgIds\(orgs, m\._id\)\.includes\(String\(orgId\)\)[\s\S]{0,300}consultantAudit\(action, orgId, detail, viewingAs/.test(O), 'auditIfOwner logs a consultant\'s save on her client with the viewing-as name');
ok(/viewAs, events \}/.test(C) && /sskevin71@gmail/.test(C), 'consultantClient lists the admins she may view as (owner left out)');
ok(/bbs-cons-viewas[\s\S]{0,700}cons: 1[\s\S]{0,200}wixLocation\.to\('\/dashboard'\)/.test(S), 'the SBS page code keeps the view for the session and opens My Event Center');
ok(!/ownerViewSet/.test(B.slice(B.indexOf('SBS-007 (Dec 7 2026): a consultant views as'), B.indexOf('export const consultantAsTripRooms'))), 'nothing is written to Kevin\'s row for a consultant\'s view');
console.log(bad ? 'FAIL ' + bad : 'PASS');
process.exit(bad ? 1 : 0);
