// "Not in the MGA? Want to be?" (Kevin, Dec 16 2026): backend helpers (src/backend/joinAsk.js), the wait-list rule
// (src/backend/clubList.js NOT_ELIGIBLE_TYPES), the button and form under the Sterling MGA log-in box (block bbs-joinask in
// membersApp.js, tests/local/joinask-block.html, apply name joinask) and the list on MGA Admin, Board & roles (block
// bbs-joinaskb in mgaBoardApp.js, tests/local/joinask-board-block.html, apply name joinask-board, then btn-apply.mjs).
// usage: node tests/local/join-ask.mjs <members.html> <board.html> [screenshot folder]
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { joinAskCheck, joinAskClubLine, joinAskEmail, joinAskThanks, joinDirectorEmail, joinApproveEmail, joinWelcomeEmail } from '../../src/backend/joinAsk.js';
const here = path.dirname(fileURLToPath(import.meta.url));
const [,, memHtml, boardHtml, shots] = process.argv;
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };

// ---- wait-list rule (clubList.js imports wix-data, so read the list from the file)
const cl = fs.readFileSync(path.join(here, '../../src/backend/clubList.js'), 'utf8');
const NOT = JSON.parse(cl.match(/export const NOT_ELIGIBLE_TYPES = (\[[^\]]*\])/)[1].replace(/'/g, '"'));
const eligible = (t) => !NOT.includes(String(t || '').trim().toLowerCase());
ok(eligible('Golf Waitlist') && eligible('Waitlist') && eligible('Full') && !eligible('Junior') && !eligible('Par Prepaid Golf'), 'wait-list members can join now; junior and prepaid golf still cannot ' + JSON.stringify(NOT));

// ---- backend helpers
ok(/first and last name/.test(joinAskCheck({ firstName: 'Vic' }).error), 'name needed');
ok(/good email/.test(joinAskCheck({ firstName: 'Vic', lastName: 'Sample', email: 'nope' }).error), 'good email needed');
ok(/phone number/.test(joinAskCheck({ firstName: 'Vic', lastName: 'Sample', email: 'v@example.com', phone: '555-01' }).error), 'phone needed (10 digits)');
const q = joinAskCheck({ firstName: ' Vic ', lastName: 'Sample', email: ' Vic@Example.com ', phone: '1-281-555-0199' });
ok(q.ok && q.name === 'Vic Sample' && q.email === 'vic@example.com' && q.phone === '(281) 555-0199', 'cleaned: name, lower-case email, phone (281) 555-0199 ' + JSON.stringify(q));
ok(/not loaded/.test(joinAskClubLine(undefined, eligible).line) && joinAskClubLine(null, eligible).clubCheck === 'not on the club list', 'club list: not loaded / not found');
const w8 = joinAskClubLine({ memberType: 'Golf Waitlist' }, eligible);
ok(w8.clubCheck === 'eligible' && /Golf Waitlist member/.test(w8.line) && /voted to let wait-list members join/.test(w8.line), 'club list: Golf Waitlist is eligible, and the email says so ' + w8.line);
ok(joinAskClubLine({ memberType: 'Junior' }, eligible).clubCheck === 'not eligible', 'club list: Junior still not eligible (the board is told, the request still goes)');
const m = joinAskEmail(q, { club: 'Sterling MGA', clubLine: w8.line, when: new Date('2026-12-16T18:30:00Z') });
ok(m.subject === 'Wants to join the Sterling MGA: Vic Sample', 'subject ' + m.subject);
ok(/Name: Vic Sample/.test(m.body) && /Email: vic@example\.com/.test(m.body) && /Phone: \(281\) 555-0199/.test(m.body) && /Wed, Dec 16, 12:30 PM/.test(m.body) && /Nothing to do yet/.test(m.body) && /no-reply/.test(m.body), 'body: name, email, phone, Central time, nothing to do yet, how to answer');
ok(/mailto:vic%40example\.com/.test(m.html), 'html: the email address can be tapped');
{ const x = joinDirectorEmail(q, { link: 'https://example.invalid/a?mr=k' }); ok(/Approve<\/a>/.test(x.html) && /Deny<\/a>/.test(x.html) && x.html.includes('href="https://example.invalid/a?mr=k&amp;vote=yes"') && x.html.includes('href="https://example.invalid/a?mr=k&amp;vote=no"') && x.body.includes('Approve: https://example.invalid/a?mr=k&vote=yes') && x.body.includes('Deny: https://example.invalid/a?mr=k&vote=no') && /no log-in/.test(x.html) && !/undefined|null/.test(x.html + x.body + x.subject), 'director email: Approve and Deny buttons in the email, and both addresses in words'); if (shots) fs.writeFileSync(path.join(shots, 'joinDirectorEmail.html'), x.html); }
for (const [f, t] of [[joinApproveEmail, 'Approve or decline'], [joinWelcomeEmail, 'Open the MGA site']]) { const x = f(q, { link: 'https://example.invalid/a', loginUrl: 'https://example.invalid/a' }); ok(x.html.includes(t) && x.html.includes('href="https://example.invalid/a"') && x.body.includes('https://example.invalid/a') && !/undefined|null/.test(x.html + x.body + x.subject), t + ' email: button and plain address'); if (shots) fs.writeFileSync(path.join(shots, f.name + '.html'), x.html); }
const evil = joinAskEmail(joinAskCheck({ firstName: '<b>Vic', lastName: '<script>x</script>', email: 'v@example.com', phone: '2815550199' }), {});
const evil2 = joinApproveEmail(joinAskCheck({ firstName: '<b>Vic', lastName: 'X', email: 'v@example.com', phone: '2815550199' }), { note: '<img src=x>' });
ok(!/<script>|<b>Vic/.test(evil.html) && !/<img|<b>Vic/.test(evil2.html), 'typed text escaped in the html');
ok(/doesn't log you in/.test(joinAskThanks(q)), 'thank-you says it does not log you in');

// WIDTH=390 or WIDTH=1280 runs one size, so the two can run side by side
const WIDTHS = process.env.WIDTH ? [Number(process.env.WIDTH)] : [390, 1280];
// ---- member app, signed out
const vis = `(function(el){ if(!el) return false; var r=el.getBoundingClientRect(); var s=getComputedStyle(el); return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'; })`;
const extra = (mode) => `
MOCK.clubBrand = function (id) { return /^sterling-/.test(id) ? { id: id, title: 'Sterling Sample MGA', primaryColor: '#1F3A2B', accentColor: '#C9A227' } : null; };
window.__joins = [];
MOCK.askToJoinMga = function (f) { window.__joins.push(f); return { ok: true, emailed: true, done: 'Thanks, ' + f.firstName + '. Your request went to the Sterling MGA board. This doesn\\'t log you in.' }; };
window.__rev = function (tok, msg, status) { var dir = /^director/.test(tok); return { ok: true, ask: true, title: 'Sterling MGA', role: dir ? 'director' : 'board', message: msg || '', status: status || (dir ? 'director' : 'board'), stage: dir ? 'Waiting on the MGA board' : 'Approved and added to the roster', directorName: 'Jo Office', myTurn: !msg, clubLine: '', confirmed: dir && !msg ? null : { at: '2026-12-27T15:00:00Z', note: 'Full member since May' }, request: { name: 'Vic Sample', firstName: 'Vic', email: 'vic@example.com', phone: '(281) 555-0199', submittedAt: '2026-12-26T18:30:00Z' } }; };
MOCK.howToJoinVideo = function (k) { window.__vid = k; if (window.__vidFail) throw new Error('x'); return { key: k, url: 'https://example.invalid/v.mp4' }; };
if (__VOTE__) Object.defineProperty(navigator, 'webdriver', { get: function () { return false; } });
window.__ans = null; window.__votes = [];
window.__dirv = function (msg) { var a = window.__ans, r = window.__rev('director', msg || '', a ? (a.yes ? 'board' : 'declined') : 'director'); r.myTurn = !a; r.fresh = __FRESH__; r.confirmed = null; r.stage = a && !a.yes ? 'Declined' : 'Waiting on the MGA board'; r.answer = a ? { yes: a.yes, at: '2026-12-28T15:00:00Z', note: a.note || '', canChange: true } : null; return r; };
MOCK.membershipReview = function (t) { return /^director/.test(t) ? window.__dirv() : window.__rev(t); };
MOCK.membershipDecide = function (t, y, n, c) { window.__dec = [t, y, n]; window.__votes.push([y, n, !!c]); if (window.__decFail) { window.__decFail = 0; throw new Error('No signal. Please try again.'); } if (/^director/.test(t)) { window.__ans = { yes: y, note: n }; return window.__dirv(y ? 'Thank you. You approved Vic Sample, and the Sterling MGA board has it now.' : 'Thank you. You denied Vic Sample’s request. It’s closed, and the Sterling MGA board was told.'); } return window.__rev(t, /^director/.test(t) ? 'Thank you. Vic Sample is confirmed, and the Sterling MGA board has it now.' : 'Vic Sample is on the roster. We emailed Vic how to log in.', /^director/.test(t) ? 'board' : 'approved'); };
MOCK.askTheBoard = function () { return { ok: true }; };
var HOST = function (m, post) {
  if (m.type === 'ready') { var im = { bb: 1, type: 'init', loggedIn: ${!!mode.in}, view: '', base: 'https://example.invalid', club: ${JSON.stringify(mode.club || '')}, prefill: ${JSON.stringify(mode.prefill || {})} }; post(im); setTimeout(function () { post(im); }, 600); }
};`;
async function member(w, mode) {
  const f = `/tmp/join-ask-mem-${process.env.WIDTH || 'all'}.js`; fs.writeFileSync(f, fs.readFileSync(path.join(here, 'mem-mocks.js'), 'utf8') + extra(mode).replace('__VOTE__', String(!!mode.human)).replace('__FRESH__', String(!!mode.fresh)) + (mode.more || ''));
  const r = await open(memHtml, f, w); r.page.setDefaultTimeout(8000); await r.page.waitForTimeout(2500); return r;
}
for (const w of WIDTHS) {
  let { browser, page, errs } = await member(w, { in: false, club: 'sterling-mga' });
  await page.waitForTimeout(800);
  await page.evaluate(() => { const b = document.getElementById('jaBtn'); if (b) b.scrollIntoView({ block: 'center' }); }); await page.waitForTimeout(200);
  let s = await page.evaluate((vs) => { const vis = eval(vs); const b = document.getElementById('jaBtn'); const c = document.getElementById('ln') && document.getElementById('ln').closest('.card');
    const r = b && b.getBoundingClientRect(); const el = b && document.elementFromPoint(r.left + r.width / 2, r.top + Math.min(20, r.height / 2));
    const small = b ? [].some.call(b.querySelectorAll('*'), (x) => parseFloat(getComputedStyle(x).fontSize) < 16) : true;
    return { shown: vis(b), text: b && b.textContent, afterCard: !!(b && c && c.nextElementSibling === b), onTop: !!(el && el.closest('#jaBtn')), h: r && Math.round(r.height), small, side: document.documentElement.scrollWidth <= innerWidth }; }, vis);
  ok(s.shown && /Not in the MGA\? Want to be\?/.test(s.text) && s.afterCard && s.onTop && s.h >= 48 && !s.small && s.side, w + ' signed out on the club link: the button sits right under the log-in box, can be tapped, 16 px or more, no side scroll ' + JSON.stringify(s));
  if (shots) await page.screenshot({ path: path.join(shots, `1-login-${w}.png`) });
  await page.click('#jaBtn'); await page.waitForTimeout(300);
  s = await page.evaluate((vs) => { const vis = eval(vs); return { pop: vis(document.querySelector('#jaPop .ja-box')), ids: ['jaF', 'jaL', 'jaE', 'jaP'].every((id) => vis(document.getElementById(id))), text: document.querySelector('#jaPop').innerText, side: document.documentElement.scrollWidth <= innerWidth }; }, vis);
  ok(s.pop && s.ids && /wait list included/.test(s.text) && /doesn.t log you in/.test(s.text) && s.side, w + ' the form asks first name, last name, email, phone; says wait-list members can ask and that it does not log you in');
  await page.click('[data-ja-vid]'); await page.waitForTimeout(400);
  ok(await page.evaluate(() => window.__vid === 'm-join' && !!document.querySelector('#jaPop video[src]')), w + ' the join video plays inside the form'); await page.click('.ja-vx'); ok(await page.evaluate(() => !document.querySelector('#jaPop video') && !!document.querySelector('[data-ja-vid]')), w + ' Close video puts the button back');
  await page.evaluate(() => { window.__vidFail = 1; }); await page.click('[data-ja-vid]'); await page.waitForTimeout(400); ok(/could not load just now/.test(await page.textContent('.ja-vid')) && !!(await page.$('[data-ja-vid]:not([disabled])')), w + ' a video that cannot load says so and can be tried again');
  await page.click('[data-ja="send"]'); await page.waitForTimeout(200);
  ok(/first and last name/.test(await page.textContent('#jaMsg')), w + ' empty send: asks for the name');
  await page.fill('#jaF', 'Vic'); await page.fill('#jaL', 'Sample'); await page.fill('#jaE', 'vic@example.com'); await page.fill('#jaP', '281-555');
  await page.click('[data-ja="send"]'); await page.waitForTimeout(200);
  ok(/phone number/.test(await page.textContent('#jaMsg')) && (await page.evaluate(() => window.__joins.length)) === 0, w + ' short phone: asks again, nothing sent');
  await page.fill('#jaP', '(281) 555-0199');
  if (shots) await page.screenshot({ path: path.join(shots, `2-form-${w}.png`) });
  await page.click('[data-ja="send"]'); await page.waitForTimeout(500);
  const a = await page.evaluate(() => window.__joins.slice(-1)[0]);
  ok(a && a.firstName === 'Vic' && a.lastName === 'Sample' && a.email === 'vic@example.com' && a.phone === '(281) 555-0199' && a.club === 'sterling-mga', w + ' sends name, email, phone and the club ' + JSON.stringify(a));
  const t = await page.textContent('#jaPop');
  ok(/Request sent/.test(t) && /Sterling MGA board/.test(t), w + ' thank-you shows');
  if (shots) await page.screenshot({ path: path.join(shots, `3-sent-${w}.png`) });
  await page.click('[data-ja="close"]'); await page.waitForTimeout(200);
  s = await page.evaluate(() => ({ pop: !!document.getElementById('jaPop'), ln: !!document.getElementById('ln'), out: !!(document.getElementById('logoffBtn') && !document.getElementById('logoffBtn').hidden) }));
  ok(!s.pop && s.ln && !s.out, w + ' Done closes it; still on the log-in, nobody signed in ' + JSON.stringify(s));
  ok(!errs.length, w + ' no page errors ' + errs.join(' | '));
  await browser.close();

  // the older join link (/members?join=1) opens the same form over the log-in
  ({ browser, page, errs } = await member(w, { in: false, club: 'sterling-mga', prefill: { join: '1' } }));
  await page.waitForTimeout(800);
  s = await page.evaluate((vs) => { const vis = eval(vs); return { pop: vis(document.querySelector('#jaPop .ja-box')), old: /full, 7-day/.test(document.body.innerText), ln: !!document.getElementById('ln') }; }, vis);
  ok(s.pop && !s.old && s.ln, w + ' ?join=1 opens the new form over the log-in; the old "full, 7-day members" form is gone ' + JSON.stringify(s));
  ok(!errs.length, w + ' no page errors (join link) ' + errs.join(' | '));
  await browser.close();

  // the emailed links (Kevin, Dec 28 2026): the membership director's page, then the board's
  for (const [role, yesText, noText] of [['director', 'Approve', 'Deny'], ['board', 'Approve', 'Decline']]) {
    ({ browser, page, errs } = await member(w, { in: false, club: 'sterling-mga', prefill: { mr: role + '-key-0123456789012345678901234567890' } }));
    await page.waitForTimeout(900);
    s = await page.evaluate((vs) => { const vis = eval(vs); const b = [...document.querySelectorAll('.ja-rev button.big')]; return { t: (document.querySelector('.ja-rev') || {}).innerText || document.body.innerText.slice(0, 300), b: b.map(x => x.textContent), top: b.every(x => { x.scrollIntoView({ block: 'center' }); const r = x.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return r.height >= 48 && e && e.closest('button') === x; }), login: vis(document.getElementById('ln')), join: vis(document.getElementById('jaBtn')), bbs: /higher game|Birdie Board Solutions/i.test((document.querySelector('header') || {}).innerText || ''), side: document.documentElement.scrollWidth <= innerWidth }; }, vis);
    ok(/Vic Sample/.test(s.t) && /vic@example\.com/.test(s.t) && s.b.length === 2 && s.b[0].includes(yesText) && s.b[1].includes(noText) && s.top && !s.login && !s.join && !s.bbs && s.side, w + ' ' + role + ' link: who is asking, two buttons that can be tapped, no log-in box over it, no BBS name on top ' + JSON.stringify(s));
    ok((await page.$$('.ja-rev [data-ja-vid="m-confirm-member"]')).length === (role === 'director' ? 1 : 0), w + ' ' + role + ' page: the how-to video is on the membership director’s page only');
    if (role === 'board') ok(/confirmed/.test(s.t) && /Full member/.test(s.t), w + ' board page shows who confirmed and the note');
    await page.evaluate(() => scrollTo(0, 0)); if (shots) await page.screenshot({ path: path.join(shots, `5-${role}-${w}.png`) });
    await page.fill('#mj_note', 'Looks good'); await page.click('.ja-rev button.big:not(.ja-no)'); await page.waitForTimeout(500);
    s = await page.evaluate(() => ({ t: document.querySelector('.ja-rev').innerText, b: document.querySelectorAll('.ja-rev button.big').length, d: window.__dec }));
    ok(s.b === (role === 'director' ? 2 : 0) && /Thank you|on the roster/.test(s.t) && s.d[1] === true && s.d[2] === 'Looks good', w + ' ' + role + ' says yes: thank-you; only she keeps a note and a change button ' + JSON.stringify(s));
    if (shots) await page.screenshot({ path: path.join(shots, `6-${role}-done-${w}.png`) });
    ok(!errs.length, w + ' no page errors (' + role + ' link) ' + errs.join(' | '));
    await browser.close();
  }

  // Approve / Deny tapped in the email itself (Kevin, Dec 28 2026)
  for (const v of ['yes', 'no']) {
    const mr = 'director-key-0123456789012345678901234567890', look = () => page.evaluate(() => { const b = [...document.querySelectorAll('.ja-rev button.big')]; return { t: (document.querySelector('.ja-rev') || {}).innerText || '', b: b.map(x => x.textContent), top: b.every(x => { x.scrollIntoView({ block: 'center' }); const r = x.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return r.height >= 48 && e && e.closest('button') === x; }), calls: window.__votes, note: (document.getElementById('mj_note') || {}).value, side: document.documentElement.scrollWidth <= innerWidth, small: [...document.querySelectorAll('.ja-rev *')].some(x => x.children.length === 0 && x.textContent.trim() && parseFloat(getComputedStyle(x).fontSize) < 16) }; });
    ({ browser, page, errs } = await member(w, { in: false, club: 'sterling-mga', human: true, prefill: { mr, vote: v } })); await page.waitForTimeout(900);
    s = await look();
    ok(s.calls.length === 1 && s.calls[0][0] === (v === 'yes') && new RegExp(v === 'yes' ? 'You approved Vic Sample' : 'You denied Vic Sample').test(s.t) && s.b.length === 2 && s.b[1] === (v === 'yes' ? 'Change to Deny' : 'Change to Approve') && s.top && s.side && !s.small, w + ' vote=' + v + ' in the email: recorded with that one tap, page says so ' + JSON.stringify(s));
    await page.evaluate(() => scrollTo(0, 0)); if (shots) await page.screenshot({ path: path.join(shots, `7-vote-${v}-${w}.png`), fullPage: true });
    await page.fill('#mj_note', 'Member since May'); await page.click('.ja-rev button.big >> nth=0'); await page.waitForTimeout(400); s = await look();
    ok(s.calls.length === 2 && s.calls[1][0] === (v === 'yes') && s.calls[1][1] === 'Member since May' && !s.calls[1][2] && s.note === 'Member since May', w + ' vote=' + v + ': a note can be added after ' + JSON.stringify(s.calls));
    await page.click('.ja-rev button.big >> nth=1'); await page.waitForTimeout(400); s = await look();
    ok(s.calls.length === 3 && s.calls[2][0] === (v !== 'yes') && s.calls[2][2] === true && new RegExp(v === 'yes' ? 'You denied' : 'You approved').test(s.t), w + ' vote=' + v + ': the wrong button can be changed ' + JSON.stringify(s.calls));
    ok(!errs.length, w + ' no page errors (vote ' + v + ') ' + errs.join(' | ')); await browser.close();
    // seconds after the request, or a robot browser: nothing is recorded until a button is tapped
    for (const [why, mode] of [['seconds after the request', { human: true, fresh: true }], ['a robot browser', {}]]) {
      ({ browser, page, errs } = await member(w, { in: false, club: 'sterling-mga', prefill: { mr, vote: v }, ...mode })); await page.waitForTimeout(900); s = await look();
      ok(s.calls.length === 0 && new RegExp('Tap ' + (v === 'yes' ? 'Approve' : 'Deny') + ' below to finish').test(s.t) && s.b.length === 2, w + ' vote=' + v + ', ' + why + ': nothing recorded, one more tap asked');
      if (shots && mode.fresh) { await page.evaluate(() => scrollTo(0, 0)); await page.screenshot({ path: path.join(shots, `8-fresh-${v}-${w}.png`), fullPage: true }); }
      await page.click(v === 'yes' ? '.ja-rev button.big:not(.ja-no)' : '.ja-rev button.ja-no'); await page.waitForTimeout(400); s = await look();
      ok(s.calls.length === 1 && s.calls[0][0] === (v === 'yes') && !errs.length, w + ' vote=' + v + ', ' + why + ': the tap records it'); await browser.close();
    }
  }
  // no signal on the tap, then a later look at the other button
  ({ browser, page, errs } = await member(w, { in: false, club: 'sterling-mga', human: true, prefill: { mr: 'director-key-0123456789012345678901234567890', vote: 'yes' }, more: 'window.__decFail = 1;' })); await page.waitForTimeout(1000);
  s = await page.evaluate(() => ({ t: document.querySelector('.ja-rev').innerText, b: [...document.querySelectorAll('.ja-rev button.big')].map(x => x.disabled) }));
  ok(/No signal/.test(s.t) && /Tap Approve below to finish/.test(s.t) && s.b.length === 2 && !s.b.includes(true), w + ' the answer could not be sent: says so and the buttons still work ' + JSON.stringify(s)); await browser.close();
  ({ browser, page, errs } = await member(w, { in: false, club: 'sterling-mga', human: true, prefill: { mr: 'director-key-0123456789012345678901234567890', vote: 'no' }, more: 'window.__ans = { yes: true, note: "" };' })); await page.waitForTimeout(1000);
  s = await page.evaluate(() => ({ t: document.querySelector('.ja-rev').innerText, c: window.__votes.length }));
  ok(s.c === 0 && /Change your answer to Deny\?/.test(s.t) && /You approved this/.test(s.t), w + ' already approved, then Deny in the old email: nothing changes until she taps Change to Deny ' + JSON.stringify(s)); if (shots) await page.screenshot({ path: path.join(shots, `9-other-${w}.png`), fullPage: true }); await browser.close();

  // signed in: no button
  ({ browser, page, errs } = await member(w, { in: true, club: 'sterling-mga' }));
  ok(!(await page.$('#jaBtn')), w + ' signed in: no button');
  await browser.close();
  // plain /members, no club: no button
  ({ browser, page, errs } = await member(w, { in: false, club: '' }));
  ok(!(await page.$('#jaBtn')), w + ' plain /members (no club): no button');
  await browser.close();
}

// ---- MGA Admin, Board & roles
for (const w of WIDTHS) {
  const f = `/tmp/join-ask-board-${process.env.WIDTH || 'all'}.js`;
  fs.writeFileSync(f, fs.readFileSync(path.join(here, 'board-mocks.js'), 'utf8') + `
MOCK.boardMembershipRequests = (function(){ var A = [
  { _id: 'ja1', name: 'Vic Sample', firstName: 'Vic', email: 'vic@example.com', phone: '(281) 555-0199', submittedAt: '2026-12-26T18:30:00Z', status: 'board', stage: 'Waiting on the MGA board', club: 'Golf Waitlist member.', onRoster: false, confirmed: { yes: true, by: 'Jo Office', at: '2026-12-27T15:00:00Z', note: 'On the wait list since May' } },
  { _id: 'ja2', name: 'Pat Example', firstName: 'Pat', email: 'pat@example.com', phone: '(281) 555-0100', submittedAt: '2026-12-27T15:00:00Z', status: 'director', stage: 'Waiting on Jo Office', club: '', onRoster: true, directorLink: 'https://example.invalid/members?mr=x' },
  { _id: 'ja3', name: 'Dan Done', firstName: 'Dan', email: 'dan@example.com', phone: '', submittedAt: '2026-12-20T15:00:00Z', status: 'approved', club: '', decided: { yes: true, by: 'Sample Admin', at: '2026-12-21T15:00:00Z' }, decidedAt: '2026-12-21T15:00:00Z' } ];
  window.__A = A; return function(){ return { joinLink: 'https://example.invalid/join', canDecide: window.__can !== false, requests: [], asks: A }; }; })();
MOCK.boardDecideMembership = function(id, yes, note){ window.__decided = [id, yes, note]; if (id === 'ja1' && window.__fail) throw new Error('That email is already on another line.'); window.__A.forEach(function(r){ if (r._id === id) { r.status = yes ? 'approved' : 'declined'; r.decided = { yes: yes, by: 'Sample Admin', at: new Date().toISOString(), note: note }; r.decidedAt = new Date().toISOString(); } }); return { ok: true, message: yes ? 'Vic Sample is on the roster. We emailed Vic how to log in.' : 'Declined.' }; };`);
  const { browser, page, errs } = await open(boardHtml, f, w); page.setDefaultTimeout(8000); await page.waitForTimeout(2500);
  await page.evaluate(() => go('roles')); await page.waitForTimeout(2500);
  await page.evaluate(() => { const c = document.getElementById('mem_req'); if (c) { c.scrollIntoView(); const h = c.firstElementChild; if (c.classList.contains('cx-shut') || (h && h.getAttribute('aria-expanded') === 'false')) h.click(); } });
  await page.waitForTimeout(600);
  const s = await page.evaluate(() => { const c = document.getElementById('mem_req'); const l = c && c.querySelector('.ja-list'); return { list: !!l, text: l ? l.innerText : '', card: c ? c.innerText : '', side: document.documentElement.scrollWidth <= innerWidth }; });
  ok(s.list && /Ready for the board \(1\)/.test(s.text) && /Vic Sample/.test(s.text) && /Jo Office confirmed/.test(s.text) && /On the wait list since May/.test(s.text) && /Waiting on the club \(1\)/.test(s.text) && /already on the MGA roster/.test(s.text) && /Decided \(1\)/.test(s.text) && s.side, w + ' Board & roles: ready for the board, waiting on the club, decided ' + JSON.stringify(s.text.slice(0, 260)));
  ok(!/full 7-day membership, then|No open requests/.test(s.card) && /Joaquina gets an email to confirm/.test(s.card), w + ' the card explains the two steps');
  if (shots) { await page.evaluate(() => document.getElementById('mem_req').scrollIntoView()); await page.screenshot({ path: path.join(shots, `4-board-${w}.png`) }); }
  const dlg = async (txt) => { await page.evaluate((t) => { const b = [...document.querySelectorAll('.bb-dlg-box button')].find(x => t === 'no' ? /cancel|no|never/i.test(x.textContent) : !/cancel|\bno\b|never/i.test(x.textContent)); b.click(); }, txt); await page.waitForTimeout(900); };
  await page.click('[data-ja-do="yes"]'); await page.waitForTimeout(300);
  ok(/Add Vic Sample to the MGA roster\?/.test(await page.textContent('.bb-dlg-box')), w + ' Approve asks once first');
  if (shots) await page.screenshot({ path: path.join(shots, `4-board-ask-${w}.png`) });
  await dlg('no'); ok(!(await page.evaluate(() => window.__decided)), w + ' backing out saves nothing');
  await page.evaluate(() => { window.__fail = 1; }); await page.click('[data-ja-do="yes"]'); await page.waitForTimeout(300); await dlg('ok');
  ok(/already on another line/.test(await page.textContent('#mem_req .ja-said')) && !!(await page.$('[data-ja-do="yes"]:not([disabled])')), w + ' a refusal shows why and the buttons come back');
  await page.evaluate(() => { window.__fail = 0; }); await page.click('[data-ja-do="yes"]'); await page.waitForTimeout(300); await dlg('ok');
  let z = await page.evaluate(() => ({ d: window.__decided, t: document.querySelector('#mem_req .ja-list').innerText, b: document.querySelectorAll('[data-ja-do]').length }));
  ok(z.d[0] === 'ja1' && z.d[1] === true && /on the roster/.test(z.t) && /Ready for the board \(0\)/.test(z.t) && z.b === 0, w + ' Approve: saved, said so, moved to Decided ' + JSON.stringify(z.d));
  if (shots) await page.screenshot({ path: path.join(shots, `4-board-done-${w}.png`) });
  await page.evaluate(() => { window.__A[0].status = 'board'; window.__A[0].decided = null; document.getElementById('mem_req').removeAttribute('data-ja'); }); await page.waitForTimeout(1200);
  await page.click('[data-ja-do="no"]'); await page.waitForTimeout(300); await page.fill('.bb-dlg-box input', 'Next year'); await dlg('ok');
  z = await page.evaluate(() => window.__decided); ok(z[1] === false && z[2] === 'Next year', w + ' Decline takes a note ' + JSON.stringify(z));
  await page.evaluate(() => { window.__can = false; window.__A[0].status = 'board'; document.getElementById('mem_req').removeAttribute('data-ja'); }); await page.waitForTimeout(1200);
  ok(!(await page.$('[data-ja-do]')) && /job can approve/.test(await page.textContent('#mem_req .ja-list')), w + ' a board member without the job sees no buttons');
  ok(!errs.length, w + ' no page errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? `FAIL ${bad}` : 'PASS'); process.exit(bad ? 1 : 0);
