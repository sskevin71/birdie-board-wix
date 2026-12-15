// Message the board (Kevin, Dec 15 2026): rules in src/backend/boardMessage.js, web methods boardMessage* in board.web.js,
// block bbs-boardmsg in mgaBoardApp.js (tests/local/boardmsg-block.html). Run with a loader that maps backend/ to src/backend.
import fs from 'fs';
import { boardRecipients, loginInfoMessage, cleanMessage } from '../../src/backend/boardMessage.js';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const rows = [
  { firstName: 'A', lastName: 'One', role: 'admin', email: 'A@x.com' },
  { firstName: 'B', lastName: 'Two', role: 'Board', email: 'b@x.com' },
  { firstName: 'C', lastName: 'Three', role: 'member', email: 'c@x.com' },
  { firstName: 'D', lastName: 'Four', role: 'admin', email: 'd@x.com', active: false },
  { firstName: 'E', lastName: 'Five', role: 'admin', email: '' },
  { firstName: 'F', lastName: 'Six', role: 'admin', email: 'a@x.com' }];
const r = boardRecipients(rows);
ok(r.to.map(x => x.email).join() === 'a@x.com,b@x.com', 'active board members only, one per address, lower case');
ok(r.noEmail.join() === 'E Five', 'board members with no email are listed');
const m = loginInfoMessage();
ok(/members\?club=sterling-mga&video=log-in/.test(m.text) && /MGA ADMIN/.test(m.text) && /mgasccinfo@gmail\.com/.test(m.text), 'log-in message has the video link, board tools and the board email');
ok(!/BBS\b/.test(m.text) && !/fine print/i.test(m.text), 'no BBS shorthand');
ok(!cleanMessage('', 'x').ok && !cleanMessage('x', ' ').ok && cleanMessage(' Hi ', ' there ').subject === 'Hi', 'subject and message are needed');
const b = fs.readFileSync(new URL('../../src/backend/board.web.js', import.meta.url), 'utf8');
ok(/async function _bmMe[\s\S]{0,200}_OWN_ROWS\.has\(me\)/.test(b), 'Kevin only (platform owner)');
ok(/boardMessageSend[\s\S]{0,300}confirm !== 'SEND'/.test(b), 'send needs SEND');
const mc = fs.readFileSync(new URL('../../src/backend/messageCenter.js', import.meta.url), 'utf8');
ok(/export async function sendBoardMessageLive[\s\S]{0,120}sendEmailReal/.test(mc), 'board messages go out for real');
ok(fs.readFileSync(new URL('../../src/public/mgaBoardApp.js', import.meta.url), 'utf8').includes('bbs-boardmsg'), 'block bbs-boardmsg is in mgaBoardApp.js');
console.log(bad ? bad + ' FAILED' : 'ALL OK');
