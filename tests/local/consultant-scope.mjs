// SBS-003 (Dec 7 2026): consultant role. Checks src/backend/consultant.js with sample Organizations rows, and that the
// gates in board.web.js (_gRole, organizerGate, _adminOrgIds), clients.web.js (isOrgAdmin -> clientHomeSave, charitySave,
// storeCanEdit) and owner.js (consultantScope, requireConsultantFor, consultantAudit) use it as an extra yes only.
// usage: node tests/local/consultant-scope.mjs
import fs from 'node:fs';
import { consultanciesOf, consultantOf, consultantClients, consultantOrgIds, consultantCovers, checkConsultantFor, roleWithConsultant, consultantAuditRow } from '../../src/backend/consultant.js';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };

const SHELDRA = 'wm-consultant-1', KEVIN = 'wm-owner', PLAIN = 'wm-plain-sbs-admin', BOARD = 'wm-sterling-board', STRANGER = 'wm-stranger';
const ORGS = [
  { _id: 'signature-brand-strategies', title: 'Signature Brand Strategies', settings: { adminList: [{ name: 'Plain', email: 'plain@example.com' }], consultants: [{ wixMemberId: SHELDRA, name: 'Sample consultant' }] } },
  { _id: 'hfd-golf-classic', title: 'HFD Golf Classic', settings: { runBy: 'signature-brand-strategies', adminList: [] } },
  { _id: 'third-client', title: 'Third client', settings: { runBy: 'signature-brand-strategies' } },
  { _id: 'sterling-mga', title: 'Sterling Country Club MGA', settings: { adminList: [{ email: 'board@example.com' }] } },
  { _id: 'sterling-lga', title: 'Sterling LGA', settings: { runBy: 'signature-brand-strategies' } }, // a bad runBy must never reach Sterling
  { _id: 'cox-classic', title: 'Cox Classic', settings: {} },
  { _id: 'willett-2man', title: 'Willett 2-Man', settings: {} },
  { _id: 'le-triomphe', title: 'Le Triomphe', settings: { runBy: 'someone-else' } },
  { _id: 'sterling-fake', title: 'Sterling fake consultancy', settings: { consultants: [{ wixMemberId: SHELDRA }] } } // a Sterling row can never make a consultant
];
const SBS_SIDE = ['signature-brand-strategies', 'hfd-golf-classic', 'third-client'];
const OTHERS = ['sterling-mga', 'sterling-lga', 'cox-classic', 'willett-2man', 'le-triomphe', 'sterling-fake'];

ok(consultanciesOf(ORGS, SHELDRA).map(o => o._id).join() === 'signature-brand-strategies', 'consultant is listed on SBS only (the Sterling row is ignored)');
ok(JSON.stringify(consultantOf(ORGS, SHELDRA)) === JSON.stringify({ consultancyId: 'signature-brand-strategies', name: 'Signature Brand Strategies' }), 'consultantOf gives the consultancy id and name');
ok(consultantOf(ORGS, STRANGER) === null && consultantOf(ORGS, '') === null && consultantOf(ORGS, null) === null, 'a member not listed (or no id) is not a consultant');
ok(consultantClients(ORGS, 'signature-brand-strategies').join() === SBS_SIDE.join(), 'clients = SBS itself + every runBy SBS group, never sterling-lga');
ok(consultantClients(ORGS, 'sterling-mga').length === 0, 'a Sterling id is never a consultancy');
ok(consultantOrgIds(ORGS, SHELDRA).sort().join() === SBS_SIDE.slice().sort().join(), 'consultantOrgIds = the three SBS-side groups');

// the role each person gets, as the gates now work it out: base role (email admin list / owner) + the consultant's extra yes
const base = (who, id) => {
  if (who === KEVIN) return 'admin';
  const o = ORGS.find(x => x._id === id);
  const em = { [PLAIN]: 'plain@example.com', [BOARD]: 'board@example.com' }[who];
  return em && ((o.settings || {}).adminList || []).some(a => a.email === em) ? 'admin' : null;
};
const role = (who, id) => roleWithConsultant(base(who, id), ORGS, who, id);
for (const id of SBS_SIDE) ok(role(SHELDRA, id) === 'admin', 'consultant is admin on ' + id);
for (const id of OTHERS) ok(role(SHELDRA, id) === null, 'consultant gets nothing on ' + id);
for (const id of [...SBS_SIDE, ...OTHERS]) ok(role(KEVIN, id) === 'admin', 'owner unchanged (admin) on ' + id);
for (const id of [...SBS_SIDE, ...OTHERS]) ok(role(PLAIN, id) === base(PLAIN, id), 'plain SBS admin unchanged on ' + id + ' (' + base(PLAIN, id) + ')');
for (const id of [...SBS_SIDE, ...OTHERS]) ok(role(BOARD, id) === base(BOARD, id), 'Sterling board member unchanged on ' + id + ' (' + base(BOARD, id) + ')');
for (const id of [...SBS_SIDE, ...OTHERS]) ok(role(STRANGER, id) === null, 'stranger gets nothing on ' + id);
ok(roleWithConsultant('player', ORGS, STRANGER, 'cox-classic') === 'player', 'an existing player role is kept (extra yes only, never less)');

// requireConsultantFor
const thr = (f) => { try { f(); return ''; } catch (e) { return e.message; } };
ok(checkConsultantFor(ORGS, SHELDRA, 'hfd-golf-classic', false) === true, 'requireConsultantFor: consultant on HFD passes');
ok(thr(() => checkConsultantFor(ORGS, SHELDRA, 'sterling-mga', false)) === 'Consultants of this client only.', 'requireConsultantFor: consultant on Sterling MGA refused');
ok(thr(() => checkConsultantFor(ORGS, STRANGER, 'hfd-golf-classic', false)) === 'Consultants of this client only.', 'requireConsultantFor: stranger refused');
ok(checkConsultantFor(ORGS, KEVIN, 'sterling-mga', true) === true, 'requireConsultantFor: owner passes everywhere');
ok(!consultantCovers(ORGS, SHELDRA, '') && !consultantCovers(ORGS, SHELDRA, null), 'no org id = not covered');

// audit row
const r = consultantAuditRow('Edited client home', 'hfd-golf-classic', 'HFD Golf Classic', 'headline', '', { wixMemberId: SHELDRA, name: 'Sample consultant' }, KEVIN, 'Kevin Squyres', 'b');
ok(r.actorRole === 'consultant' && r.actorMemberId === SHELDRA && r.actorName === 'Sample consultant' && r.ownerMemberId === KEVIN && r.orgId === 'hfd-golf-classic' && r.action === 'Edited client home' && r.at instanceof Date, 'audit row: owner log shape plus actorMemberId, actorName, actorRole consultant');

// wiring in the web modules
const board = fs.readFileSync(new URL('../../src/backend/board.web.js', import.meta.url), 'utf8');
const clients = fs.readFileSync(new URL('../../src/backend/clients.web.js', import.meta.url), 'utf8');
const owner = fs.readFileSync(new URL('../../src/backend/owner.js', import.meta.url), 'utf8');
const gRole = board.slice(board.indexOf('async function _gRole('), board.indexOf('function _gMain('));
ok(/if \(me\.owner\) return 'admin';[\s\S]*_gAdmins\(org\)[\s\S]*me\.wm && me\.wm\._id[\s\S]*consultantScope\(me\.wm\)[\s\S]*orgIds\.includes\(org\._id\)\) return 'admin'/.test(gRole), '_gRole: owner and admin-list first, then the consultant yes (Wix member id only)');
const gate = board.slice(board.indexOf('async function organizerGate('), board.indexOf('async function gateFor('));
ok(/!\(err && err\.viewAs\)\) for \(const id of \(await consultantScope\(wm\)\)\.orgIds\) if \(id !== ORG/.test(gate), 'organizerGate: consultant clients added (not while viewing as, never the MGA)');
ok(/async function _adminOrgIds\(email, noCons\)[\s\S]*if \(!noCons\) for \(const id of \(await consultantScope\(\)\)\.orgIds\)/.test(gate), '_adminOrgIds: consultant clients added for a board officer who is one');
ok(/_adminOrgIds\(as\.email, true\)/.test(board), 'view-as gate does not add the owner\'s own consultant scope');
ok(/function _vaWm\(as\)[^\n]*_id: null/.test(board), 'view-as members carry no Wix member id, so never a consultant');
ok(/consOrgIds: cons\.orgIds/.test(clients) && /\(v\.consOrgIds \|\| \[\]\)\.includes\(org\._id\)/.test(clients), 'clients.web isOrgAdmin: consultant yes after the admin list');
ok(/_consAudit\('Edited client home'/.test(clients) && /_consAudit\('Charity event setup: '/.test(clients), 'clientHomeSave and charitySave log a consultant\'s writes to the owner log');
ok(/export async function consultantScope/.test(owner) && /export async function requireConsultantFor/.test(owner) && /export async function consultantAudit/.test(owner), 'owner.js exports consultantScope, requireConsultantFor, consultantAudit');
ok(!/import .* from 'wix-/.test(fs.readFileSync(new URL('../../src/backend/consultant.js', import.meta.url), 'utf8')), 'consultant.js is pure (no wix imports)');

console.log(bad ? bad + ' FAILED' : 'all ok');
process.exit(bad ? 1 : 0);
