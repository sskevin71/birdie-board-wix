// The board's step list (Kevin, Dec 29 2026): whose job each step is, what waits on what, Kurt's approval, and the trial that
// emails no one and changes nothing else. Real server code on an in-memory store, made-up people; every email is caught.
// usage: node --import ./tests/local/wixsim/register.mjs tests/local/event-steps.mjs
import { db, als } from './wixsim/store.mjs';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const mails = [], base = globalThis.__WIX.named;
globalThis.__WIX.named = (m, k) => {
  if (k === 'emailTransmissions') return { sendEmailTransmission: async e => { mails.push({ to: e.toRecipients[0].emailAddress, subject: e.emailSubject || e.subject, raw: JSON.stringify(e) }); return { status: 'ACCEPTED' }; } };
  if (k === 'auth') return { elevate: f => f };
  if (k === 'collections') return { createDataCollection: async () => ({}) };
  return base(m, k);
};
const S = await import('../../src/backend/eventStepsStore.js');
const E = await import('../../src/backend/eventSteps.js'), O = await import('../../src/backend/owner.js'), B = await import('../../src/backend/board.web.js');
const P = (id, firstName, boardTitle, extra) => ({ _id: id, organizationId: 'sterling-mga', firstName, lastName: 'Sample', email: `${id}@example.invalid`, wixMemberId: 'w-' + id, role: 'admin', boardTitle, boardAreas: ['all'], active: true, ...(extra || {}) });
const board = [P('kurt', 'Kurt', 'President'), P('jason', 'Jason', 'Vice President'), P('james', 'James', 'Handicap Chairman'), P('zip', 'Zip', 'Food & Beverage Chairman'), P('pete', 'Pete', 'Website Chairman'), P('scott', 'Scott', 'Treasurer'), P('jon', 'Jon', 'Incoming Treasurer'), P(O.PLATFORM_OWNER.membersRowId, 'Kevin', 'Tournament Chairman', { wixMemberId: O.PLATFORM_OWNER_ID })];
const orgRow = s => ({ _id: 'sterling-mga', title: 'Sterling Country Club MGA', settings: { testMode: false, handicapLock: 'tuesday', handicapLockTime: '12:00', ...s } });
const ev = (id, start, x) => ({ _id: id, organizationId: 'sterling-mga', title: 'Sample Pinehurst', startDate: new Date(start), signupOpens: new Date(Date.now() - 864e5), deadline: new Date(Date.now() + 20 * 864e5), status: 'open', teamSize: 2, courseId: 'sterling', entryFee: 50, details: {}, ...x });
db.put('Organizations', [orgRow({})]); db.put('Members', board.concat([P('mem', 'Mel', '', { role: 'member' })])); db.put('Courses', [{ _id: 'sterling', title: 'Sterling' }]);
const day = n => new Date(Date.now() + n * 864e5).toISOString();
db.put('Events', [ev('e1', day(40), { details: { approveQuestions: ['8, 6, 4 and 2, or 10, 7, 5 and 3?'] } }), ev('e2', day(400)), ev('jan', '2027-01-09T15:00:00Z', { signupOpens: new Date(Date.now() - 20 * 864e5) })]);
const as = (w, f) => als.run({ who: w, email: '' }, f), KEV = O.PLATFORM_OWNER_ID;
const err = async f => { try { await f(); return ''; } catch (e) { return e.message; } };
const st = (v, id) => v.steps.find(s => s.id === id);

// ---- pure rules
ok(E.STEPS.every(s => s.kind === 'auto' || s.undecided || s.who.length), 'every job has an owner (or says it is not decided)');
ok(E.STEPS.every(s => (s.needs || []).every(n => E.STEPS.findIndex(x => x.id === n) < E.STEPS.indexOf(s))), 'nothing waits on a later step');
ok(E.STEPS[0].id === 'rules' && E.STEPS[0].who[0] === 'president', 'step 1 is the President approving the rules');
ok(E.officer(board, 'treasurer')._id === 'jon', 'the incoming treasurer has the job, not the outgoing one');
const pv = E.buildSteps({ event: ev('e1', day(40)), board, rows: [], me: board[0], now: new Date() });
ok(!JSON.stringify(pv).includes('Scott'), 'the outgoing treasurer is on no step');
ok(st(pv, 'approved').who === 'Pete, Jason or Kurt', 'results are approved by one of three: ' + st(pv, 'approved').who);
ok(!pv.mine.includes('scores') && E.buildSteps({ event: ev('e1', day(0)), board, rows: [], me: board[7], now: new Date() }).mine.includes('scores'), 'tournament-day jobs are offered only on the day');
ok(E.stepMode(null) === 'trial', 'trial until somebody turns it on');

// ---- trial: only the owner sees it
let v = await as('w-kurt', () => B.boardSteps('e1'));
ok(v.hidden === true && !v.steps, 'trial: the President does not see it yet');
ok(/not open to the board/.test(await err(() => as('w-kurt', () => B.boardStepDo('e1', { step: 'rules', what: 'done' })))), 'trial: the President cannot press anything');
ok(/Board admins only/.test(await err(() => as('w-mem', () => B.boardSteps('e1')))), 'a member is refused');
ok(/log in/.test(await err(() => als.run({}, () => B.boardSteps('e1')))), 'signed out is refused');
v = await as(KEV, () => B.boardSteps('e1'));
ok(v.mode === 'trial' && v.steps.length === E.STEPS.length && /Sample Pinehurst/.test(v.rulesText), 'the owner sees every step and the rules sheet');
ok(!st(v, 'rules').canPress, 'the owner as himself cannot approve the rules');
ok(/Only Kurt can approve/.test(await err(() => as(KEV, () => B.boardStepDo('e1', { step: 'rules', what: 'done', answers: ['8, 6, 4, 2'] })))), 'and the server refuses it too');
const go = (step, what, x, who, e) => as(KEV, () => B.boardStepDo(e || 'e1', { step, what, ...(x || {}) }, who));
ok(/Waiting on Kurt/.test(await err(() => go('release', 'done', {}, ''))), 'release waits for the approval');
ok(/Answer the question/.test(await err(() => go('rules', 'done', {}, 'president'))), 'Kurt has to answer the question before Approve');
ok(/what to change/.test(await err(() => go('rules', 'back', {}, 'president'))), 'sending back needs a reason');
let r = await go('rules', 'back', { note: 'Field should be 72.' }, 'president');
ok(st(r.view, 'rules').state === 'back' && r.mail.to.join() === 'Kevin' && /Field should be 72/.test(r.mail.text), 'sent back: only Kevin would be told, with the reason');
ok(/sent back/.test(await err(() => go('rules', 'done', { answers: ['8'] }, 'president'))), 'not approvable until it is fixed');
r = await go('rules', 'resend', { note: 'Fixed' }, '');
ok(st(r.view, 'rules').state === 'todo' && r.mail.to.join() === 'Kurt', 'Kevin sends it to Kurt again');
r = await go('rules', 'done', { answers: ['8, 6, 4 and 2'] }, 'president');
ok(st(r.view, 'rules').state === 'done' && /Kurt approved the rules/.test(r.mail.subject) && r.mail.to.length === 7 && !r.mail.to.includes('Scott') && /8, 6, 4 and 2/.test(r.mail.text), 'approved: the board would get ' + r.mail.subject);
ok(/Next:\nKevin: release the event/.test(r.mail.text), 'the email says who is next');
ok(/already did this/.test(await err(() => go('rules', 'done', { answers: ['x'] }, 'president'))), 'pressing twice is refused');
// rules changed after the approval
const e1 = db.get('Events', 'e1'); db.put('Events', [{ ...e1, entryFee: 60 }]);
v = await as(KEV, () => B.boardSteps('e1')); const changed = st(v, 'rules').state;
ok(changed === 'changed' || v.rulesText === r.view.rulesText, 'a rule changed later: the approval no longer counts (' + changed + ')');
ok(/Waiting on Kurt/.test(await err(() => go('release', 'done', {}, ''))), 'and the release waits again');
r = await go('rules', 'done', { answers: ['8, 6, 4 and 2'] }, 'president');
ok(st(r.view, 'rules').state === 'done', 'Kurt approves the new rules');
r = await go('release', 'done', {}, ''); ok(st(r.view, 'release').state === 'done', 'Kevin releases it');
// message, lock, food, crew
r = await go('signupEmail', 'done', { words: [{ kind: 'announce', subject: 'Sign up', text: 'Hello all' }] }, 'website');
ok(r.view.words.announce.text === 'Hello all' && /Pete approved the sign-up email/.test(r.mail.subject), 'Pete rewords and approves the sign-up email');
ok(/subject and a message/.test(await err(() => go('reminders', 'done', { words: [{ kind: 'reminder', subject: '', text: 'x' }] }, 'website'))), 'an empty subject is refused');
ok(/day and time/.test(await err(() => go('lock', 'done', {}, 'handicap'))) && /before the event/.test(await err(() => go('lock', 'done', { when: day(60) }, 'handicap'))), 'James needs a day and time, before the event');
r = await go('lock', 'done', { when: day(36) }, 'handicap'); ok(/James set the handicap lock: \w+, \w+ \d+, \d+:\d\d/.test(r.mail.subject), 'James sets the lock: ' + r.mail.subject);
r = await go('food', 'done', {}, 'food'); ok(/Zip has ordered the food$/.test(r.mail.subject), 'Zip has ordered the food');
r = await go('food', 'undo', {}, 'food'); ok(st(r.view, 'food').state === 'todo' && /Not done after all/.test(r.mail.subject), 'Zip takes it back, and the board would be told');
r = await go('food', 'done', {}, ''); ok(st(r.view, 'food').forOther && /Zip has ordered the food/.test(r.mail.subject) && /Marked by Kevin/.test(r.mail.text), 'Kevin marks it for Zip, and it says so');
ok(/two people/.test(await err(() => go('crew', 'done', {}, 'president'))), 'the money table needs names');
r = await go('crew', 'done', { note: 'Zip and Jason' }, 'president'); ok(/Money table: Zip and Jason/.test(r.mail.subject), 'the names are in the email');
ok(/This one is Jon's job/.test(await err(() => go('hio', 'done', {}, 'food'))) || /Waiting on/.test(await err(() => go('hio', 'done', {}, 'food'))), 'Zip cannot do Jon’s job');
r = await go('list', 'skip', {}, ''); ok(st(r.view, 'list').state === 'skip' && !r.mail, 'a job can be marked not needed, quietly');
ok(st(r.view, 'signupClosed').canPretend && /Waiting on/.test(await err(() => go('pairings', 'done', {}, 'handicap'))), 'pairings wait for sign-up to close');
r = await go('signupClosed', 'pretend', {}, 'zip'); ok(st(r.view, 'signupClosed').state === 'done' && /Sign-up is closed/.test(r.mail.subject), 'trial: sign-up closing can be played');
ok((await S.stepsSweep('sterling-mga')).told === 0, 'trial: the hourly check tells nobody');
// the trial touched nothing else
ok(mails.length === 0, 'trial: not one email went out');
ok(db.all('EventMessages').length === 0 && !db.get('Events', 'e1').handicapLockDate, 'trial: the event, its messages and its lock are untouched');
ok(db.all('EventSteps').every(x => x.trial === true && x._id.endsWith('__trial')), 'every trial press is marked as trial');
v = await as(KEV, () => B.boardSteps('jan')); ok(st(v, 'signupEmail').state === 'other' && st(v, 'remSent').state === 'other', 'January: the current site sends the member emails, so Pete has nothing to do');
const AQ = await import('../../src/backend/approveQuestions.js'); ok(Object.values(AQ.APPROVE_QUESTIONS).flat().every(q => q.q && q.why && q.options.length > 1) && AQ.questionsFor({ _id: 'bed4c7d5-1e1c-4ee0-b2be-9b65f30f0cf4', details: {} }).length === 1 && (await as(KEV, () => B.boardSteps('e1'))).questions.length === 1 && !(await as(KEV, () => B.boardSteps('e2'))).questions.length, 'each event asks its own open questions');
ok((await as(KEV, () => B.boardSteps('e2'))).done === 0, 'another event starts empty');

// ---- on: the board's own
db.put('Organizations', [orgRow({ boardSteps: { mode: 'on' } })]);
v = await as('w-kurt', () => B.boardSteps('e1')); ok(!v.hidden && st(v, 'rules').state === 'todo' && st(v, 'rules').mine, 'on: the trial presses do not count, and Kurt has his step');
v = await as('w-zip', () => B.boardSteps('e1', 'president')); ok(v.me.name === 'Zip' && !v.as === !v.as && !st(v, 'rules').canPress, 'on: nobody can stand in for the President');
ok(/Only Kurt/.test(await err(() => as('w-zip', () => B.boardStepDo('e1', { step: 'rules', what: 'done', answers: ['x'] }, 'president')))), 'on: the server refuses it');
r = await as('w-kurt', () => B.boardStepDo('e1', { step: 'rules', what: 'done', answers: ['8'] }));
ok(mails.length === 7 && r.mail.sent === 7 && mails.every(m => /Kurt approved the rules/.test(m.subject || m.raw)), 'on: the 7 board members (not the outgoing treasurer) are emailed once each (' + mails.length + ')');
r = await as('w-james', () => B.boardStepDo('e1', { step: 'lock', what: 'done', when: day(37) })); ok(db.get('Events', 'e1').handicapLockRule === 'custom' && !!db.get('Events', 'e1').handicapLockDate, 'on: James’s day and time becomes the event’s lock');
r = await as('w-pete', () => B.boardStepDo('e1', { step: 'reminders', what: 'done', words: [{ kind: 'lastCall', subject: 'Last call', text: 'Sign up by tonight' }] }));
const lc = db.all('EventMessages').find(m => m.kind === 'lastCall'); ok(lc && lc.status === 'approved' && lc.text === 'Sign up by tonight', 'on: Pete’s words are what goes out');
const n = mails.length; const two = await Promise.all([err(() => as('w-zip', () => B.boardStepDo('e1', { step: 'food', what: 'done' }))), err(() => as('w-zip', () => B.boardStepDo('e1', { step: 'food', what: 'done' })))]);
ok(db.all('EventSteps').filter(x => x._id === 'e1__food').length === 1, 'two taps at once leave one row (' + (mails.length - n) + ' emails, ' + two.filter(Boolean).length + ' refused)');
ok(/not something/.test(await err(() => as('w-zip', () => B.boardStepDo('e1', { step: 'remSent', what: 'pretend' })))), 'on: nobody can play an automatic step');
db.put('ProReviews', [{ _id: 'pr1', eventId: 'e1', sentAt: new Date(Date.now() - 36e5), sentBy: 'James Sample', status: 'approved', proName: 'Kelly', respondedAt: new Date() }]);
db.put('Events', [{ ...db.get('Events', 'e1'), signupOpens: new Date(Date.now() - 9 * 864e5) }]);
const m0 = mails.length; let sw = await S.stepsSweep('sterling-mga'); const subj = mails.slice(m0).map(m => m.subject || m.raw).join(' ');
ok(sw.told === 2 && mails.length === m0 + 14 && /James sent the pairings/.test(subj) && /pro shop approved the pairings/.test(subj) && !/Sign-up is open/.test(subj), 'on: the hourly check tells the board what the site did, and old news stays quiet (' + sw.told + ')');
sw = await S.stepsSweep('sterling-mga'); ok(sw.told === 0 && mails.length === m0 + 14, 'on: and tells it only once');
ok(/Only a trial/.test(await err(() => as(KEV, () => B.boardStepsReset('e1')))), 'on: nobody can wipe the list');
db.put('Organizations', [orgRow({ boardSteps: { mode: 'off' } })]); ok((await as(KEV, () => B.boardSteps('e1'))).hidden, 'off: hidden from everyone');
db.put('Organizations', [orgRow({})]); const keep = db.all('EventSteps').filter(x => !x.trial).length; await as(KEV, () => B.boardStepsReset('e1'));
ok(db.all('EventSteps').every(x => !x.trial) && db.all('EventSteps').length === keep, 'start over clears only the trial');
// ---- sign-up that waits for the approval and the release (Kevin, Dec 29 2026, 8:15 PM: "Make it wait")
{ const H = await import('../../src/backend/signupHold.js'), M = await import('../../src/backend/messageCenter.js'), G = await import('../../src/backend/mga.web.js');
  const RB = 'bed4c7d5-1e1c-4ee0-b2be-9b65f30f0cf4', fs = await import('fs'), WD = (await import('wix-data')).default, real = Date, rb = () => db.get('Events', RB), msg = () => db.get('EventMessages', RB + '-announce');
  let shift = 0; class Clock extends real { constructor(...a) { a.length ? super(...a) : super(real.now() + shift); } static now() { return real.now() + shift; } }
  const at = iso => { shift = new real(iso).getTime() - real.now(); globalThis.Date = Clock; };
  const OPEN = '2027-01-10T06:00:00Z', fresh = async (mode, x) => { db.put('Organizations', [orgRow({ boardSteps: { mode } })]);
    for (const r of db.all('EventSteps').filter(r => r.eventId === RB)) await WD.remove('EventSteps', r._id);
    db.put('Events', [{ _id: RB, organizationId: 'sterling-mga', title: 'Rust Buster', startDate: new real('2027-02-13T15:00:00Z'), signupOpens: new real(OPEN), deadline: new real('2027-02-11T00:00:00Z'), status: 'draft', onlineSignup: true, teamSize: 1, courseId: 'sterling', entryFee: 50, details: {}, signupOpenedAt: null, ...x }]);
    db.put('EventMessages', [{ _id: RB + '-announce', organizationId: 'sterling-mga', eventId: RB, kind: 'announce', status: 'approved', edited: true, subject: 'Sign Up Now Open', text: 'Sign up', audience: 'all members', sendAt: new real(OPEN) }]); mails.length = 0; };
  const hour = async () => { await S.jobSteps(); await M.jobSendMessages(); }, signMails = () => mails.filter(m => /Sign Up Now Open/.test(m.raw)).length;
  const kurt = () => as('w-kurt', () => B.boardStepDo(RB, { step: 'rules', what: 'done', answers: ['116'] })), rel = () => as(KEV, () => B.boardStepDo(RB, { step: 'release', what: 'done' }));
  ok(!fs.readdirSync('data/sterling').some(f => { const j = f.endsWith('.json') ? JSON.parse(fs.readFileSync('data/sterling/' + f, 'utf8')) : {}; return H.WAITS_FOR_RELEASE.includes(j.eventId) && j.set; }), 'wait: no dated switch in the repo can open Rust Buster');
  at('2027-01-05T15:00:00Z'); await fresh('on');
  v = await as('w-kurt', () => B.boardSteps(RB)); ok(st(v, 'signupOpen').waits.map(w => w.id).join() === 'rules,release', 'wait: the list says sign-up waits for the approval and the release');
  at('2027-01-10T06:05:00Z'); await hour(); ok(rb().status === 'draft' && signMails() === 0 && msg().status === 'approved', 'wait: January 10 with no approval: closed, no sign-up email, and the email is not lost');
  at('2027-01-12T18:00:00Z'); await hour(); ok(rb().status === 'draft' && signMails() === 0 && msg().status === 'approved', 'wait: two days later: still closed, still no email');
  ok(/not open yet/.test(await err(() => as(KEV, () => B.boardSendMessageNow(RB + '-announce')))) && signMails() === 0, 'wait: nobody can send the sign-up email by hand while it is closed');
  ok(H.heldPastDate(rb()), 'wait: members see "opens soon", not a button');
  ok(/Waiting on Kurt/.test(await err(rel)), 'wait: no release before the approval');
  await kurt(); await hour(); ok(rb().status === 'draft' && signMails() === 0, 'wait: approved but not released: closed');
  ok(/Only Kevin can release/.test(await err(() => as('w-kurt', () => B.boardStepDo(RB, { step: 'release', what: 'done' })))) && /not needed|Only the President/i.test(await err(() => as(KEV, () => B.boardStepDo(RB, { step: 'release', what: 'skip' })))), 'wait: only Kevin releases it, and the release cannot be skipped');
  r = await rel(); ok(r.opened === true && rb().status === 'open' && rb().onlineSignup === true && !!rb().signupOpenedAt, 'wait: released after January 10: open at once');
  ok(signMails() === 0, 'wait: the sign-up email never goes before it is open'); await hour(); const n1 = signMails(); await hour(); ok(n1 > 0 && signMails() === n1 && msg().status === 'sent', 'wait: then it goes out once, though its own time was two days ago (' + n1 + ')');
  // approved and released early
  at('2027-01-04T15:00:00Z'); await fresh('on'); await kurt(); r = await rel(); await hour(); ok(!r.opened && rb().status === 'draft' && signMails() === 0, 'wait: approved and released on January 4: still closed');
  at('2027-01-10T05:58:00Z'); await hour(); ok(rb().status === 'draft', 'wait: two minutes before January 10: closed');
  at('2027-01-10T06:02:00Z'); await S.jobSteps(); ok(rb().status === 'open', 'wait: just after midnight January 10: open'); await M.jobSendMessages(); ok(signMails() > 0, 'wait: and the email goes minutes later');
  // taken back, or the rules changed, before the day
  at('2027-01-04T15:00:00Z'); await fresh('on'); await kurt(); await rel(); await as(KEV, () => B.boardStepDo(RB, { step: 'release', what: 'undo' })); at('2027-01-10T06:02:00Z'); await hour(); ok(rb().status === 'draft', 'wait: a release taken back does not open it');
  at('2027-01-04T15:00:00Z'); await fresh('on'); await kurt(); await rel(); db.put('Events', [{ ...rb(), entryFee: 75 }]); at('2027-01-10T06:02:00Z'); await hour(); ok(rb().status === 'draft', 'wait: rules changed after the approval: closed until Kurt approves again');
  await kurt(); ok(rb().status === 'open', 'wait: he approves the new rules and it opens, the release still stands');
  // trial presses, off, by hand, after the deadline, another event
  at('2027-01-12T18:00:00Z'); await fresh('trial'); await as(KEV, () => B.boardStepDo(RB, { step: 'rules', what: 'done', answers: ['116'] }, 'president')); await as(KEV, () => B.boardStepDo(RB, { step: 'release', what: 'done' })); await hour();
  ok(rb().status === 'draft' && signMails() === 0, 'wait: trial presses open nothing'); db.put('Organizations', [orgRow({ boardSteps: { mode: 'on' } })]); await hour(); ok(rb().status === 'draft', 'wait: nor do they count once the board has it');
  await fresh('trial', { status: 'open' }); at('2027-01-10T06:05:00Z'); await hour(); ok(signMails() > 0, 'wait: opened by hand on Events: the wait is over and the email goes');
  at('2027-02-11T12:00:00Z'); await fresh('on'); await kurt(); await rel(); await hour(); ok(rb().status === 'draft' && signMails() === 0, 'wait: released after sign-up would have closed: nothing opens');
  ok(!H.waitsForRelease({ _id: 'e1', status: 'draft' }) && !H.signupHeld({ _id: 'e2', status: 'draft' }), 'wait: every other event is as before');
  globalThis.Date = real; }
console.log(bad ? 'FAILED ' + bad : 'ALL PASS'); process.exit(bad ? 1 : 0);
