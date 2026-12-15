// One-tap log-in email to every Sterling MGA member (Kevin, Dec 15 2026): rules in src/backend/loginEmail.js, web methods
// boardLoginEmailInfo / boardLoginEmailTest / boardLoginEmailBatch in board.web.js, sender sendLoginEmailLive in
// messageCenter.js, block bbs-loginmail (tests/local/loginmail-block.html, apply name loginmail).
// usage: node tests/local/login-email.mjs
import fs from 'fs';
import { loginEmail, loginEmailPlan, LOGIN_LINK, BATCH } from '../../src/backend/loginEmail.js';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const m = loginEmail();
ok(m.text.includes(LOGIN_LINK) && LOGIN_LINK === 'https://www.birdieboardsolutions.com/members?club=sterling-mga', 'email holds the Sterling MGA log-in link');
ok(/last name and your GHIN number/.test(m.text) && /email code/.test(m.text) && /mgasccinfo@gmail\.com/.test(m.text), 'email says last name + GHIN, the email code, and the board address');
ok(!/birdieboardsolutions\.com\/?(\s|$)/.test(m.text) && !/password/i.test(m.text), 'no BBS home page and no password');
const rows = [
  { firstName: 'A', lastName: 'One', email: 'a@x.com' }, { firstName: 'B', lastName: 'Two', email: 'B@X.com ' },
  { firstName: 'C', lastName: 'Three', email: '' }, { firstName: 'D', lastName: 'Four', email: 'd@x.com', active: false },
  { firstName: 'E', lastName: 'Five', email: 'a@x.com' }, { firstName: 'F', lastName: 'Six', email: 'bad' }];
const p = loginEmailPlan(rows, []);
ok(p.total === 2 && p.todo.length === 2 && p.todo[1].email === 'b@x.com', 'active members with an email, one per address, lower case');
ok(p.noEmail.join('|') === 'C Three|F Six', 'members with no usable email are listed');
const q = loginEmailPlan(rows, ['A@x.com']);
ok(q.already === 1 && q.todo.length === 1 && q.todo[0].email === 'b@x.com', 'a member already sent to is skipped');
ok(BATCH > 0 && BATCH <= 20, 'small batches');
const b = fs.readFileSync(new URL('../../src/backend/board.web.js', import.meta.url), 'utf8');
ok(/export const boardLoginEmailBatch = webMethod/.test(b) && /if \(confirm !== 'SEND'\) throw/.test(b) && /_vaNoWrite\(me\)/.test(b), 'batch send needs SEND and a real (not view-as) board member');
const mc = fs.readFileSync(new URL('../../src/backend/messageCenter.js', import.meta.url), 'utf8');
ok(/export async function sendLoginEmailLive[\s\S]{0,200}sendEmailReal\(/.test(mc), 'log-in email goes out for real, only through sendLoginEmailLive');
const app = fs.readFileSync(new URL('../../src/public/mgaBoardApp.js', import.meta.url), 'utf8');
ok(app.includes('bbs-loginmail') && app.includes("boardLoginEmailBatch', 'SEND'"), 'block bbs-loginmail is in mgaBoardApp.js');
console.log(bad ? bad + ' FAILED' : 'ALL OK'); process.exit(bad ? 1 : 0);
