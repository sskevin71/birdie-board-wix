// "Not in the MGA? Want to be?" (Kevin, Dec 16 2026): backend helpers (src/backend/joinAsk.js), the wait-list rule
// (src/backend/clubList.js NOT_ELIGIBLE_TYPES), the button and form under the Sterling MGA log-in box (block bbs-joinask in
// membersApp.js, tests/local/joinask-block.html, apply name joinask) and the list on MGA Admin, Board & roles (block
// bbs-joinaskb in mgaBoardApp.js, tests/local/joinask-board-block.html, apply name joinask-board, then btn-apply.mjs).
// usage: node tests/local/join-ask.mjs <members.html> <board.html> [screenshot folder]
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { joinAskCheck, joinAskClubLine, joinAskEmail, joinAskThanks } from '../../src/backend/joinAsk.js';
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
ok(/Name: Vic Sample/.test(m.body) && /Email: vic@example\.com/.test(m.body) && /Phone: \(281\) 555-0199/.test(m.body) && /Wed, Dec 16, 12:30 PM/.test(m.body) && /no log-in was made/.test(m.body) && /no-reply/.test(m.body), 'body: name, email, phone, Central time, no log-in made, how to answer');
ok(/mailto:vic%40example\.com/.test(m.html) && /Reply to Vic/.test(m.html), 'html has a Reply button');
const evil = joinAskEmail(joinAskCheck({ firstName: '<b>Vic', lastName: '<script>x</script>', email: 'v@example.com', phone: '2815550199' }), {});
ok(!/<script>|<b>Vic/.test(evil.html), 'typed text escaped in the html');
ok(/doesn't log you in/.test(joinAskThanks(q)), 'thank-you says it does not log you in');

// ---- member app, signed out
const vis = `(function(el){ if(!el) return false; var r=el.getBoundingClientRect(); var s=getComputedStyle(el); return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'; })`;
const extra = (mode) => `
MOCK.clubBrand = function (id) { return /^sterling-/.test(id) ? { id: id, title: 'Sterling Sample MGA', primaryColor: '#1F3A2B', accentColor: '#C9A227' } : null; };
window.__joins = [];
MOCK.askToJoinMga = function (f) { window.__joins.push(f); return { ok: true, emailed: true, done: 'Thanks, ' + f.firstName + '. Your request went to the Sterling MGA board. This doesn\\'t log you in.' }; };
MOCK.askTheBoard = function () { return { ok: true }; };
var HOST = function (m, post) {
  if (m.type === 'ready') { var im = { bb: 1, type: 'init', loggedIn: ${!!mode.in}, view: '', base: 'https://example.invalid', club: ${JSON.stringify(mode.club || '')}, prefill: ${JSON.stringify(mode.prefill || {})} }; post(im); setTimeout(function () { post(im); }, 600); }
};`;
async function member(w, mode) {
  const f = '/tmp/join-ask-mem.js'; fs.writeFileSync(f, fs.readFileSync(path.join(here, 'mem-mocks.js'), 'utf8') + extra(mode));
  const r = await open(memHtml, f, w); r.page.setDefaultTimeout(8000); await r.page.waitForTimeout(2500); return r;
}
for (const w of [390, 1280]) {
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
  ok(/Request sent/.test(t) && /Sterling MGA board/.test(t) && /log you in/.test(t), w + ' thank-you shows');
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
for (const w of [390, 1280]) {
  const f = '/tmp/join-ask-board.js';
  fs.writeFileSync(f, fs.readFileSync(path.join(here, 'board-mocks.js'), 'utf8') + `
MOCK.boardMembershipRequests.asks = [
  { _id: 'ja1', name: 'Vic Sample', email: 'vic@example.com', phone: '(281) 555-0199', submittedAt: '2026-12-16T18:30:00Z', club: 'Golf Waitlist member on the club list', onRoster: false },
  { _id: 'ja2', name: 'Pat Example', email: 'pat@example.com', phone: '(281) 555-0100', submittedAt: '2026-12-15T15:00:00Z', club: 'Club list not loaded', onRoster: true } ];`);
  const { browser, page, errs } = await open(boardHtml, f, w); page.setDefaultTimeout(8000); await page.waitForTimeout(2500);
  await page.evaluate(() => go('roles')); await page.waitForTimeout(2500);
  await page.evaluate(() => { const c = document.getElementById('mem_req'); if (c) { c.scrollIntoView(); const h = c.firstElementChild; if (c.classList.contains('cx-shut') || (h && h.getAttribute('aria-expanded') === 'false')) h.click(); } });
  await page.waitForTimeout(600);
  const s = await page.evaluate(() => { const c = document.getElementById('mem_req'); const l = c && c.querySelector('.ja-list'); return { list: !!l, text: l ? l.innerText : '', card: c ? c.innerText : '', side: document.documentElement.scrollWidth <= innerWidth }; });
  ok(s.list && /Not in the MGA\? Want to be\?.*\(2\)/.test(s.text) && /Vic Sample/.test(s.text) && /vic@example\.com/.test(s.text) && /Golf Waitlist member on the club list/.test(s.text) && /already on the MGA roster/.test(s.text) && s.side, w + ' Board & roles: the requests list (name, email, phone, club list) ' + JSON.stringify(s.text.slice(0, 200)));
  ok(!/full 7-day membership, then/.test(s.card) && /wait list since the MGA vote/.test(s.card), w + ' card no longer says full 7-day only');
  if (shots) { await page.evaluate(() => document.getElementById('mem_req').scrollIntoView()); await page.screenshot({ path: path.join(shots, `4-board-${w}.png`) }); }
  ok(!errs.length, w + ' no page errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? `FAIL ${bad}` : 'PASS'); process.exit(bad ? 1 : 0);
