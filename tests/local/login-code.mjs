// Email-code log-in for members with no GHIN number on file (Kevin, Dec 15 2026): rules in src/backend/loginCode.js,
// web methods loginCodeSend / loginCodeVerify in mga.web.js, page code codeSend / codeLogin, block bbs-codelogin.
// usage: node tests/local/login-code.mjs
import fs from 'fs';
import { ghinClean, newCode, codeHash, findRow, canSend, checkCode, codeEmail, emailOk, CODE_TRIES } from '../../src/backend/loginCode.js';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const src = fs.readFileSync(new URL('../../src/backend/clubList.js', import.meta.url), 'utf8');
const _strip = s => String(s == null ? '' : s).replace(/\([^)]*\)/g, ' ').replace(/"[^"]*"/g, ' ');
const lastKey = eval(src.match(/export const lastKey = (l => .*);/)[1]);
ok(ghinClean('0285010') === '285010' && ghinClean('1176567') === '1176567' && ghinClean('6810') === '6810', 'GHIN kept without leading zeros');
ok(ghinClean('123') === '' && ghinClean('') === '' && ghinClean('1234567890') === '', 'GHIN under 4 or over 9 digits refused');
ok(/^\d{6}$/.test(newCode()) && newCode(() => 42) === '000042', 'codes are 6 digits');
ok(emailOk('A@b.co') && !emailOk('nope'), 'email check');
const rows = [{ _id: 'x-sample-adam', lastName: 'Sample', active: true }, { _id: 'x-other', lastName: 'Other', active: true }, { _id: 'x-gone', lastName: 'Gone', active: false }];
ok(findRow(rows, ' sample ', lastKey)._id === 'x-sample-adam' && !findRow(rows, 'Gone', lastKey) && !findRow(rows, 'Nobody', lastKey), 'row found by last name among the email\'s rows, active only');
const now = new Date('2026-12-16T15:00:00Z');
ok(!canSend([new Date(now - 30e3)], now).ok && canSend([new Date(now - 90e3)], now).ok, 'no second code within a minute');
ok(!canSend([1, 2, 3, 4, 5].map(i => new Date(now - i * 300e3)), now).ok && canSend([1, 2, 3, 4, 5].map(i => new Date(now - 3600e3 - i * 1e3)), now).ok, 'five codes an hour at most');
const row = { _id: 'x-sample-adam', loginCodeHash: codeHash('x-sample-adam', '123456'), loginCodeExp: new Date(now.getTime() + 60e3), loginCodeTries: 0 };
ok(checkCode(row, '123456', now).ok && checkCode(row, '123 456', now).ok, 'right code works');
const w = checkCode(row, '654321', now); ok(!w.ok && w.tries === 1, 'wrong code counts a try');
ok(!checkCode(Object.assign({}, row, { loginCodeTries: CODE_TRIES }), '123456', now).ok, 'locked after the tries run out');
ok(!checkCode(Object.assign({}, row, { loginCodeExp: new Date(now - 1) }), '123456', now).ok, 'expired code refused');
ok(!checkCode({ _id: 'x', loginCodeHash: codeHash('y', '123456'), loginCodeExp: new Date(now.getTime() + 6e4) }, '123456', now).ok, 'a code is tied to its own row');
ok(codeEmail('Adam', '000042', 'Sterling Country Club MGA').text.includes('000042'), 'email holds the code');
const mga = fs.readFileSync(new URL('../../src/backend/mga.web.js', import.meta.url), 'utf8');
ok(/export const loginCodeSend = webMethod\(Permissions\.Anyone/.test(mga) && /export const loginCodeVerify = webMethod\(Permissions\.Anyone/.test(mga), 'web methods exported');
ok(/String\(row\.ghin \|\| ''\)\.trim\(\)\) return \{ ok: false, message: 'You already have a GHIN/.test(mga), 'members who have a GHIN are sent to the normal log-in');
const page = fs.readFileSync(new URL('../../src/pages/Members.r4pxi.js', import.meta.url), 'utf8');
ok(/m\.type === 'codeSend'/.test(page) && /m\.type === 'codeLogin'/.test(page) && /applySessionToken\(r\.sessionToken\)/.test(page), 'page code handles codeSend and codeLogin');
const app = fs.readFileSync(new URL('../../src/public/membersApp.js', import.meta.url), 'utf8');
ok(app.includes('bbs-codelogin') && app.includes('lcOpen'), 'block bbs-codelogin is in membersApp.js');
console.log(bad ? bad + ' FAILED' : 'ALL OK'); process.exit(bad ? 1 : 0);
