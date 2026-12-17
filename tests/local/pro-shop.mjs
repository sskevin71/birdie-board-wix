// Pro shop staff on MGA Admin (Kevin, Dec 15 2026): the rules in src/backend/proShop.js, and board.web.js admin() run on stub
// data, so a pro shop log-in reaches only the tournament screens and only the areas ticked on its row.
// Screens: tests/local/board-proshop.mjs. usage: node tests/local/pro-shop.mjs
import fs from 'fs';
import * as P from '../../src/backend/proShop.js';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const throws = (f, re) => { try { f(); return false; } catch (e) { return re.test(e.message); } };

// ---- rules ----
const r = P.proRowFrom({ firstName: ' Kelly ', lastName: 'Sample', email: 'Kelly@Example.invalid ', cell: '(281) 555-0100', title: 'Director of Golf' });
const rf = P.proRowFrom({ firstName: 'Casey', lastName: 'Sample', email: 'casey2@example.invalid', areas: ['flights', 'field'] });
ok(rf.boardAreas.join() === 'flights,field', 'the board can tick the field too');
ok(r._id === 'ps-kelly-sample' && r.organizationId === P.PRO_ORG && r.email === 'kelly@example.invalid' && r.cell === '2815550100' && r.role === 'admin' && r.staff === true, 'a new staff row: own id, pro shop org, clean email and cell, admin role');
ok(r.boardAreas.join() === 'flights', 'flights, pairings and tee times to start (Kevin: only the rules, flights, pairings, tee times and scorecards)');
ok(P.proRowFrom({ firstName: 'A', lastName: 'B', email: 'a@b.co', areas: ['all', 'roles', 'money', 'scores'] }).boardAreas.join() === 'scores', 'only flights, field, handicaps and scores can be ticked (never all, roles or money)');
ok(throws(() => P.proRowFrom({ firstName: 'A', lastName: 'B', email: 'nope' }), /email/), 'an email is required (they log in with it)');
ok(throws(() => P.proRowFrom({ firstName: 'A', lastName: 'B', email: 'a@b.co', cell: '555' }), /10 digits/), 'a cell number needs 10 digits');
const old = Object.assign({}, r, { _id: 'ps-kelly-sample', wixMemberId: 'w1', loginCodeHash: 'h' });
ok(P.proRowFrom({ firstName: 'Kelly', lastName: 'Sample', email: 'kelly@example.invalid' }, old).wixMemberId === 'w1', 'saving again keeps the row and its log-in');
ok(P.proRowOk(r) && !P.proRowOk(Object.assign({}, r, { active: false })) && !P.proRowOk(Object.assign({}, r, { organizationId: 'sterling-mga' })), 'proRowOk: active pro shop admin rows only');
const lastKey = s => String(s || '').toLowerCase().replace(/[^a-z]/g, '');
ok(P.proFindRow([r], 'sample', 'KELLY@example.invalid', lastKey) === r && !P.proFindRow([r], 'Other', 'kelly@example.invalid', lastKey), 'log-in finds the row by last name and email');
ok(P.proRecipients([r, Object.assign({}, r, { _id: 'x', active: false })]).length === 1, 'the pro shop send goes to active staff only');
const mail = P.proShopMail({ eventTitle: 'Sample Open', sender: 'James Sample', boardLink: 'https://example.invalid/board?view=flights&ev=e1', approveLink: 'https://example.invalid/members?pr=t', note: 'Two late adds' });
ok(/James Sample has finished the flights and pairings for Sample Open/.test(mail) && /board\?view=flights&ev=e1/.test(mail) && /Pro shop log-in/.test(mail) && /Two late adds/.test(mail), 'the email says who finished them, links to Flights on MGA Admin, explains the log-in and carries the note');
ok(!/members|GHIN/i.test(P.proCodeEmail('Kelly', '123456', 15).text.replace(/MGA Admin/g, '')) && /123456/.test(P.proCodeEmail('Kelly', '123456', 15).text), 'the code email gives the code and never sends them to the member log-in');

// ---- admin() in board.web.js on stub data ----
const src = fs.readFileSync(new URL('../../src/backend/board.web.js', import.meta.url), 'utf8');
const a = src.indexOf("const AREA_LABEL = "), b = src.indexOf('// Each export calls webMethod directly');
ok(a > 0 && b > a, 'found admin() in board.web.js');
const body = src.slice(a, b);
function make(rows, wm) {
  const q = () => { const f = []; const o = { eq: (k, v) => (f.push([k, v]), o), find: async () => ({ items: rows.filter(x => f.every(([k, v]) => x[k] === v)) }) }; return o; };
  const wixData = { query: () => q(), get: async (c, id) => rows.find(x => x._id === id) || null, update: async (c, x) => x };
  const currentMember = { getMember: async () => wm };
  const f = new Function('wixData', 'currentMember', 'SA', 'ORG', 'PLATFORM_OWNER_ID', 'PLATFORM_OWNER', 'viewAsOf', 'viewAsRow', 'VIEW_AS_MSG', 'ownerAudit', 'PRO_ORG', 'PRO_VIEW', 'PRO_AREAS_DEFAULT', 'proRowOk',
    body + '\nreturn { admin, areasOf, canDo };');
  return f(wixData, currentMember, {}, 'sterling-mga', 'owner-wix', { membersRowId: 'm-owner' }, () => null, async () => null, 'view as', async () => null, P.PRO_ORG, P.PRO_VIEW, P.PRO_AREAS_DEFAULT, P.proRowOk);
}
const rows = [
  { _id: 'm-1', organizationId: 'sterling-mga', firstName: 'James', lastName: 'Sample', email: 'james@example.invalid', role: 'admin', boardAreas: ['all'], wixMemberId: 'w-james' },
  { _id: 'm-2', organizationId: 'sterling-mga', firstName: 'Casey', lastName: 'Member', email: 'casey@example.invalid', role: 'member', wixMemberId: 'w-casey' },
  Object.assign({}, r, { wixMemberId: 'w-kelly' }),
  P.proRowFrom({ firstName: 'Casey', lastName: 'Member', email: 'casey@example.invalid' })
];
const run = async (wm, fn) => { try { const m = await make(rows, wm).admin(fn); return m; } catch (e) { return e.message; } };
const kelly = { _id: 'w-kelly', loginEmail: 'kelly@example.invalid' };
let m = await run(kelly, 'boardInit');
ok(m && m.organizationId === 'sterling-mga' && m.proShopRowId === 'ps-kelly-sample', 'pro shop log-in reaches boardInit, as Sterling (a copy; the row keeps its own id)');
for (const fn of ['boardFlightPlan', 'boardSaveFlights', 'boardSaveStarts', 'boardSendToPro', 'boardField', 'boardScorecards', 'boardCourseHoles', 'boardProShopHome', 'boardSheetPreview', 'boardTellKevin'])
  ok(typeof (await run(kelly, fn)) === 'object', 'pro shop may use ' + fn);
for (const fn of ['boardUpdateEntry', 'boardAddEntry', 'boardMoney', 'boardMinutesList', 'boardChatThreads', 'boardContacts', 'boardSaveScores', 'boardSaveRoles', 'boardProShopSave', 'boardSaveEvent', 'boardQuickSend', 'boardTreasury', undefined])
  ok(typeof (await run(kelly, fn)) === 'string', 'pro shop may not use ' + (fn || 'a check with no screen name') + ': ' + (await run(kelly, fn)));
rows.push(Object.assign({}, rf, { wixMemberId: 'w-casey2' }));
ok(typeof (await run({ _id: 'w-casey2', loginEmail: 'casey2@example.invalid' }, 'boardUpdateEntry')) === 'object', 'with the field ticked, they can change the field');
m = await run({ _id: 'w-casey', loginEmail: 'casey@example.invalid' }, 'boardSaveFlights');
ok(typeof m === 'object' && m.proShopRowId, 'a club member who is also pro shop staff gets the pro shop access');
ok(typeof (await run({ _id: 'w-casey', loginEmail: 'casey@example.invalid' }, 'boardMoney')) === 'string', '... and still not the board\'s money');
m = await run({ _id: 'w-james', loginEmail: 'james@example.invalid' }, 'boardMoney');
ok(typeof m === 'object' && !m.proShopRowId, 'board officers are unchanged');
ok(/Please log in/.test(await run(null, 'boardInit')), 'signed out: Please log in');
ok(/Board admins only/.test(await run({ _id: 'w-x', loginEmail: 'x@example.invalid' }, 'boardInit')), 'anyone else: Board admins only');
// the screens that open for the pro shop exist and say who they are for
const page = fs.readFileSync(new URL('../../src/pages/Board.ung8p.js', import.meta.url), 'utf8');
ok(/proCodeSend/.test(page) && /proCodeLogin/.test(page) && /\/\^boardProCode\/\.test\(m\.fn\)/.test(page), 'Board page: pro shop code log-in, and the code calls are not reachable through the general call path');
ok(/if \(pro === 'shop'\) return _sendToProShop/.test(src) && /boardProCodeLogin = webMethod\(Permissions\.Anyone/.test(src), 'board.web.js: shop send and the code log-in');
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
