// The approval steps for "Not in the MGA? Want to be?" (Kevin, Dec 28 2026): the request emails the membership director, she
// confirms, the board is emailed and approves (from the emailed link or MGA Admin), the person lands on the roster and is
// emailed how to log in. Runs the real server code (joinAsk.web.js, joinFlow.js, mga.web.js, board.web.js) on an in-memory
// store with made-up people; every email is caught, none is sent.
// usage: node --import ./tests/local/wixsim/register.mjs tests/local/join-flow.mjs
import { db, als } from './wixsim/store.mjs';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const mails = []; let failFor = '';
const base = globalThis.__WIX.named;
globalThis.__WIX.named = (m, k) => {
  if (k === 'emailTransmissions') return { sendEmailTransmission: async (e) => { const to = e.toRecipients[0].emailAddress; if (to === failFor) return { status: 'REJECTED' }; mails.push({ to, name: e.toRecipients[0].name, subject: e.emailSubject, text: e.emailTextContent, html: e.emailHtmlContent, from: e.senderName }); return { status: 'SENT' }; } };
  if (k === 'auth') return { elevate: f => f };
  return base(m, k);
};
const DIR = 'office@example.invalid', BOARD = 'mgasccinfo@gmail.com';
db.put('Organizations', [{ _id: 'sterling-mga', title: 'Sterling Country Club MGA', settings: { testMode: false, membershipDirector: { name: 'Jo Office', email: DIR } } }]);
db.put('Members', [
  { _id: 'm-1', organizationId: 'sterling-mga', firstName: 'Pres', lastName: 'Sample', email: 'pres@example.invalid', wixMemberId: 'wm-pres', role: 'admin', boardTitle: 'President', boardAreas: ['all'], active: true, ghin: '11111' },
  { _id: 'm-2', organizationId: 'sterling-mga', firstName: 'Tia', lastName: 'Sample', email: 'tia@example.invalid', wixMemberId: 'wm-tia', role: 'admin', boardTitle: 'Treasurer', boardAreas: ['money'], active: true, ghin: '22222' },
  { _id: 'm-3', organizationId: 'sterling-mga', firstName: 'Old', lastName: 'Member', email: 'old@example.invalid', role: 'member', active: false, ghin: '33333', activeSeasons: [2024] }
]);
const J = await import('../../src/backend/joinAsk.web.js'), M = await import('../../src/backend/mga.web.js'), B = await import('../../src/backend/board.web.js');
const out = f => als.run({}, f), as = (w, f) => als.run({ who: w, email: '' }, f);
const err = async f => { try { await f(); return ''; } catch (e) { return e.message; } };
const key = m => ((m.text.match(/[?&]mr=([a-z0-9]+)/) || [])[1] || '');
const reqs = () => db.all('MembershipRequests');
const ask = (firstName, lastName, email) => out(() => J.askToJoinMga({ club: 'sterling-mga', firstName, lastName, email, phone: '281-555-0199' }));

// 1. a request
let r = await ask('Vic', 'Newman', 'vic@example.invalid');
ok(r.ok && /membership office will confirm/.test(r.done) && /board approves/.test(r.done), 'the person is told both steps: ' + r.done);
ok(mails.length === 2 && mails[0].to === DIR && mails[1].to === BOARD, 'two emails: the membership director, then the board inbox ' + mails.map(m => m.to));
ok(/eligible/.test(mails[0].subject) && /Approve<\/a>/.test(mails[0].html) && /Deny<\/a>/.test(mails[0].html) && /&amp;vote=yes"/.test(mails[0].html) && /&amp;vote=no"/.test(mails[0].html) && /Approve: https:\S+&vote=yes/.test(mails[0].text) && /Deny: https:\S+&vote=no/.test(mails[0].text) && key(mails[0]).length === 40 && /club=sterling-mga&mr=/.test(mails[0].text), 'director: subject asks if eligible, Approve and Deny buttons in the email, 40-character key, club link: ' + mails[0].subject);
ok(!key(mails[1]) && /Nothing to do yet/.test(mails[1].text) && /Jo Office was emailed/.test(mails[1].text), 'board heads-up says nothing to do yet and carries no approve link');
ok(!/undefined|null|not loaded/.test(mails[0].text + mails[0].html), 'director is not told about a club list the site does not have');
const dk = key(mails[0]);
r = await ask('Vic', 'Newman', 'VIC@example.invalid');
ok(r.ok && /already have your request/.test(r.done) && mails.length === 2 && reqs().length === 1, 'asked twice: no second request or emails: ' + r.done);

// the board cannot skip her, and opening the link decides nothing
ok(/hasn’t confirmed/.test((await as('wm-pres', () => B.boardDecideMembership(reqs()[0]._id, true, ''))).message) && reqs()[0].status === 'director' && db.all('Members').length === 3, 'the board cannot approve before she confirms');
let v = await out(() => M.membershipReview(dk));
ok(v.ok && v.ask && v.role === 'director' && v.myTurn && v.request.name === 'Vic Newman' && reqs()[0].status === 'director', 'opening her link shows the request and changes nothing');
ok(v.fresh === true && v.answer === null, 'a request seconds old is marked fresh, so a mail scanner opening the vote links records nothing');
db.put('MembershipRequests', [{ ...reqs()[0], submittedAt: new Date(Date.now() - 4 * 60e3) }]);
ok((await out(() => M.membershipReview(dk))).fresh === false, 'four minutes later one tap in the email is enough');
ok(!(await out(() => M.membershipReview('x'.repeat(40)))).ok && !(await out(() => M.membershipReview(''))).ok, 'a made-up or empty key is refused');
ok(!JSON.stringify(v).includes(reqs()[0].presidentToken), 'her page never carries the board key');
let list = await as('wm-pres', () => B.boardMembershipRequests());
ok(list.asks.length === 1 && list.asks[0].status === 'director' && /Jo Office/.test(list.asks[0].stage) && list.asks[0].directorLink.includes(dk), 'MGA Admin: waiting on Jo Office');

// 2. she confirms
v = await out(() => M.membershipDecide(dk, true, 'Full member since May'));
ok(v.ok && v.status === 'board' && !v.myTurn && /board has it now/.test(v.message), 'she says yes: ' + v.message);
ok(mails.length === 3 && mails[2].to === BOARD && /Ready for board approval/.test(mails[2].subject) && /Full member since May/.test(mails[2].text) && key(mails[2]).length === 40 && key(mails[2]) !== dk, 'the board gets the approve email with its own key and her note');
const bk = key(mails[2]);
v = await out(() => M.membershipDecide(dk, false, ''));
ok(/already answered/.test(v.message) && reqs()[0].status === 'board' && mails.length === 3, 'her link pressed again changes nothing');
ok(v.answer && v.answer.yes === true && v.answer.canChange === true && !('answer' in (await out(() => M.membershipReview(bk))) && (await out(() => M.membershipReview(bk))).answer), 'she sees her own answer and can still change it; the board page does not carry it');
v = await out(() => M.membershipDecide(dk, true, ''));
ok(/already approved/.test(v.message) && mails.length === 3, 'Approve tapped twice: one answer, one email');
v = await out(() => M.membershipDecide(dk, true, 'Joined in May'));
ok(/can see your note/.test(v.message) && v.answer.note === 'Joined in May' && reqs()[0].status === 'board' && mails.length === 3, 'a note after the tap is kept for the board');
v = await out(() => M.membershipDecide(dk, false, '', true));
ok(v.status === 'declined' && v.answer.yes === false && v.answer.canChange && mails.length === 4 && /changed the answer to no/.test(mails[3].text), 'wrong button: she changes it to Deny and the board is told');
ok((await out(() => M.membershipDecide(bk, true, ''))).status === 'declined' && db.all('Members').length === 3, 'the board’s first link cannot approve it any more');
v = await out(() => M.membershipDecide(dk, true, 'Full member since May', true));
ok(v.status === 'board' && !reqs()[0].decidedAt && mails.length === 5 && /changed the answer to yes/.test(mails[4].text) && key(mails[4]) === bk, 'and back to Approve: the board has it again');
mails.splice(3, 2);
list = await as('wm-tia', () => B.boardMembershipRequests());
ok(list.canDecide === false && list.asks[0].status === 'board' && list.asks[0].directorLink === null, 'a board member without the job sees it with no buttons');
ok(/membership requests/i.test(await err(() => as('wm-tia', () => B.boardDecideMembership(reqs()[0]._id, true, '')))) && reqs()[0].status === 'board', 'and the server refuses an approve from that person');
ok(!!(await err(() => out(() => B.boardDecideMembership(reqs()[0]._id, true, '')))), 'signed out: refused');

// 3. the board approves on MGA Admin
r = await as('wm-pres', () => B.boardDecideMembership(reqs()[0]._id, true, ''));
let m = db.all('Members').find(x => x.lastName === 'Newman');
ok(r.ok && r.status === 'approved' && m && m.active === true && m.role === 'member' && m.email === 'vic@example.invalid' && m.cell === '(281) 555-0199' && m.ghin === '' && !m.boardAreas, 'approved: on the roster as a plain member ' + JSON.stringify(m));
ok(mails.length === 4 && mails[3].to === 'vic@example.invalid' && /Welcome to the Sterling MGA/.test(mails[3].subject) && /email code/.test(mails[3].text) && /members\?club=sterling-mga/.test(mails[3].text) && !/mr=/.test(mails[3].text) && !/Birdie Board/i.test(mails[3].text.replace(/https?:\S+/g, '')), 'welcome email: how to log in with no GHIN on file, club link, no approve key, no Birdie Board Solutions wording');
v = await out(() => M.membershipDecide(bk, true, ''));
ok(/already answered/.test(v.message) && db.all('Members').length === 4 && mails.length === 4, 'the emailed board link afterwards: no second roster row or email');
list = await as('wm-pres', () => B.boardMembershipRequests());
v = await out(() => M.membershipDecide(dk, false, '', true));
ok(/already answered/.test(v.message) && v.status === 'approved' && v.answer.canChange === false && mails.length === 4, 'once the board has decided she can no longer change it');
ok(list.asks[0].status === 'approved' && list.asks[0].decided.by === 'Pres Sample' && list.asks[0].confirmed.by === 'Jo Office', 'MGA Admin keeps who confirmed and who approved');
const code = await out(() => M.loginCodeSend('Newman', 'vic@example.invalid', 'sterling-mga'));
ok(code.ok && mails.length === 5 && /\d{6}/.test(mails[4].text), 'the new member can get a log-in code right away');

// 4. approve from the emailed link; two presses at once
await ask('Ana', 'Wait', 'ana@example.invalid'); const dk2 = key(mails[5]);
await out(() => M.membershipDecide(dk2, true, '')); const bk2 = key(mails[7]);
await Promise.all([out(() => M.membershipDecide(bk2, true, '')), out(() => M.membershipDecide(bk2, true, ''))].map(p => p.catch(() => null)));
ok(db.all('Members').filter(x => x.lastName === 'Wait').length === 1 && reqs().find(x => x.lastName === 'Wait').status === 'approved', 'approved from the emailed link; a double press makes one roster row');

// 5. she says no
let n = mails.length; await ask('Jun', 'Junior', 'jun@example.invalid');
v = await out(() => M.membershipDecide(key(mails[n]), false, 'Junior membership'));
ok(v.status === 'declined' && mails.length === n + 3 && mails[n + 2].to === BOARD && /Not eligible/.test(mails[n + 2].subject) && /Junior membership/.test(mails[n + 2].text) && !mails.slice(n).some(x => x.to === 'jun@example.invalid'), 'not eligible: closed, the board is told why, the person is not emailed');
// 6. the board declines; the person can ask again later
n = mails.length; await ask('Dee', 'Cline', 'dee@example.invalid'); await out(() => M.membershipDecide(key(mails[n]), true, ''));
r = await as('wm-pres', () => B.boardDecideMembership(reqs().find(x => x.lastName === 'Cline')._id, false, 'Next year'));
ok(r.status === 'declined' && !db.all('Members').some(x => x.lastName === 'Cline') && !mails.some(x => x.to === 'dee@example.invalid'), 'board declines: not on the roster, not emailed');
// 7. a former member comes back; an email that belongs to somebody else
db.all('MembershipRequests').forEach(x => db.put('MembershipRequests', [{ ...x, submittedAt: new Date(Date.now() - 3600e3) }]));
n = mails.length; await ask('Old', 'Member', 'old@example.invalid'); await out(() => M.membershipDecide(key(mails[n]), true, ''));
await as('wm-pres', () => B.boardDecideMembership(reqs().find(x => x.lastName === 'Member')._id, true, ''));
m = db.get('Members', 'm-3');
ok(m.active === true && m.ghin === '33333' && m.activeSeasons.includes(2024) && db.all('Members').filter(x => x.lastName === 'Member').length === 1 && /your GHIN number/.test(mails[mails.length - 1].text) && !/email code/.test(mails[mails.length - 1].text), 'a former member: same roster row turned back on, told to use last name + GHIN');
n = mails.length; await ask('Pat', 'Other', 'pres@example.invalid'); await out(() => M.membershipDecide(key(mails[n]), true, ''));
ok(/already on Pres Sample/.test(await err(() => as('wm-pres', () => B.boardDecideMembership(reqs().find(x => x.lastName === 'Other')._id, true, '')))) && reqs().find(x => x.lastName === 'Other').status === 'board', 'an email that is another member’s: stopped, with what to do');
// 8. her email bounces
failFor = DIR; n = mails.length; await ask('Fay', 'Bounce', 'fay@example.invalid');
ok(mails.length === n + 1 && mails[n].to === BOARD && /could not be emailed/.test(mails[n].text) && key(mails[n]) === reqs().find(x => x.lastName === 'Bounce').directorToken, 'her email cannot be sent: the board gets her link to pass on');
const chat = db.all('BoardChat');
ok(!db.all('BoardChat').some(c => /vote=/.test(c.text)), 'no vote links in the board chat');
ok(chat.length > 8 && !chat.some(c => /mr=/.test(c.text)), 'every step is in the board chat, with no keys in it');
console.log(bad ? 'FAIL ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
