// Ask the Board (Kevin, Dec 15 2026): backend helpers (src/backend/askBoard.js), the member button (block bbs-askb in
// membersApp.js, tests/local/askboard-block.html, apply name askb) and the MGA Admin header button (block bbs-askb-board in
// mgaBoardApp.js, tests/local/askb-board-block.html, apply name askb-board).
// usage: node tests/local/ask-board.mjs <members.html> <board.html> [screenshot folder]
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { askBoardCheck, askBoardEmail, askBoardTo, ASK_BOARD_EMAIL, phoneText } from '../../src/backend/askBoard.js';
const here = path.dirname(fileURLToPath(import.meta.url));
const [,, memHtml, boardHtml, shots] = process.argv;
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };

// ---- backend helpers
ok(ASK_BOARD_EMAIL === 'mgasccinfo@gmail.com' && askBoardTo(null) === ASK_BOARD_EMAIL && askBoardTo({ settings: { askBoardEmail: 'x' } }) === ASK_BOARD_EMAIL && askBoardTo({ settings: { askBoardEmail: 'b@example.com' } }) === 'b@example.com', 'goes to mgasccinfo@gmail.com unless the group row names another valid address');
const mem = { firstName: 'Patrick', nickname: 'Pat', lastName: 'Sample', email: 'pat@example.com', cell: '2815550100', boardTitle: '' };
let q = askBoardCheck({ text: '  Can I change partners?  ', name: 'ignored' }, mem);
ok(q.ok && q.name === 'Pat Sample' && q.email === 'pat@example.com' && q.phone === '(281) 555-0100' && q.signedIn && q.text === 'Can I change partners?', 'signed-in member: name, email and cell from his own row ' + JSON.stringify(q));
ok(!askBoardCheck({ text: ' ' }, mem).ok, 'empty question refused');
ok(/name/.test(askBoardCheck({ text: 'hi' }, null).error), 'signed out: name needed');
ok(/email or phone/.test(askBoardCheck({ text: 'hi', name: 'Vic' }, null).error), 'signed out: email or phone needed');
ok(!askBoardCheck({ text: 'hi', name: 'Vic', email: 'nope' }, null).ok && !askBoardCheck({ text: 'hi', name: 'Vic', phone: '555-01' }, null).ok, 'signed out: a broken email or short phone refused');
const v = askBoardCheck({ text: 'Is the course open?', name: 'Visitor Vic', phone: '1-281-555-0199' }, null);
ok(v.ok && !v.signedIn && v.phone === '(281) 555-0199' && !v.email, 'signed out with phone only is fine');
let m = askBoardEmail(q, { club: 'Sterling MGA', page: 'MGA Home', when: new Date('2026-12-15T16:30:00Z') });
ok(m.subject === 'Ask the Board: Pat Sample', 'subject names the sender: ' + m.subject);
ok(/From: Pat Sample/.test(m.body) && /Email: pat@example\.com/.test(m.body) && /Phone: \(281\) 555-0100/.test(m.body) && /Page: MGA Home/.test(m.body) && /Tue, Dec 15, 10:30 AM/.test(m.body) && /Can I change partners\?/.test(m.body), 'body: who, email, phone, page, Central time and the question');
ok(/write to pat@example\.com or call \(281\) 555-0100/.test(m.body) && /no-reply/.test(m.body), 'body says how to answer (the site sends from no-reply)');
ok(/mailto:pat%40example\.com/.test(m.html) && /Reply to Pat Sample/.test(m.html), 'html has a Reply to button');
const evil = askBoardEmail(askBoardCheck({ text: '<script>x</script>', name: '<b>Vic</b>', email: 'v@example.com' }, null), {});
ok(!/<script>|<b>Vic/.test(evil.html) && /\(not signed in\)/.test(evil.subject), 'typed text is escaped in the html; subject marks not signed in');
ok(phoneText('281.555.0100') === '(281) 555-0100', 'phone shown as (281) 555-0100');

// ---- member app
const vis = `(function(el){ if(!el) return false; var r=el.getBoundingClientRect(); var s=getComputedStyle(el); return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'; })`;
const extra = (mode) => `
MOCK.clubBrand = function (id) { return /^sterling-/.test(id) ? { id: id, title: 'Sterling Sample MGA', primaryColor: '#1F3A2B', accentColor: '#C9A227' } : null; };
${mode.sterling ? "DASH.org.title = 'Sterling Sample MGA';" : ''}
window.__asks = [];
MOCK.askTheBoard = function (f) { window.__asks.push(f); if (f.text === 'needcontact' && !f.name) return { ok: false, needContact: true, error: 'Add your name so the board knows who is asking.' }; return { ok: true, emailed: true, signedIn: ${!!mode.in}, name: ${mode.in ? "'Sample Member'" : 'f.name'} }; };
var HOST = function (m, post) {
  if (m.type === 'ready') { var im = { bb: 1, type: 'init', loggedIn: ${!!mode.in}, view: '', base: 'https://example.invalid', club: ${JSON.stringify(mode.club || '')}, prefill: {} }; post(im); setTimeout(function () { post(im); }, 600); }
};`;
async function member(w, mode) {
  const f = '/tmp/ask-board-mem.js'; fs.writeFileSync(f, fs.readFileSync(path.join(here, 'mem-mocks.js'), 'utf8') + extra(mode));
  const r = await open(memHtml, f, w); r.page.setDefaultTimeout(8000); await r.page.waitForTimeout(2500); return r;
}
for (const w of [390, 1280]) {
  // signed in, Sterling MGA member
  let { browser, page, errs } = await member(w, { in: true, sterling: true });
  let s = await page.evaluate((vs) => { const vis = eval(vs); const b = document.getElementById('abBtn'); const h = document.querySelector('header'); const r = b && b.getBoundingClientRect(), hr = h.getBoundingClientRect();
    const lum = (c) => { const m = c.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]; };
    const cs = b && getComputedStyle(b); const L1 = cs ? lum(cs.color) : 0, L2 = cs ? lum(cs.backgroundColor) : 1; const contrast = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    return { shown: vis(b), contrast: Math.round(contrast * 10) / 10, text: b && b.textContent, inHead: !!(b && b.closest('header')), within: !!(r && r.right <= innerWidth && r.top >= hr.top && r.bottom <= hr.bottom), h: r && Math.round(r.height), side: document.documentElement.scrollWidth <= innerWidth }; }, vis);
  ok(s.shown && /Ask the Board/.test(s.text) && s.inHead && s.within && s.h >= 44 && s.side && s.contrast >= 4.5, w + ' signed-in Sterling member: Ask the Board in the header, 44 px tall, dark words on gold (contrast 4.5 or more), no side scroll ' + JSON.stringify(s));
  if (shots) await page.screenshot({ path: path.join(shots, `mem-home-${w}.png`) });
  await page.click('#abBtn'); await page.waitForTimeout(300);
  s = await page.evaluate((vs) => { const vis = eval(vs); return { pop: vis(document.querySelector('#abPop .ab-box')), contact: vis(document.getElementById('abContact')), title: document.getElementById('abTitle').textContent }; }, vis);
  ok(s.pop && !s.contact && s.title === 'Ask the Sterling MGA Board', w + ' signed in: the box asks only for the question ' + JSON.stringify(s));
  await page.click('[data-ab="send"]'); await page.waitForTimeout(200);
  ok(/Type your question first/.test(await page.textContent('#abMsg')), w + ' empty send: says to type the question');
  await page.fill('#abText', 'Can I change my partner for Jan 9?');
  if (shots) await page.screenshot({ path: path.join(shots, `mem-ask-${w}.png`) });
  await page.click('[data-ab="send"]'); await page.waitForTimeout(500);
  let a = await page.evaluate(() => window.__asks.slice(-1)[0]);
  ok(a && a.text === 'Can I change my partner for Jan 9?' && a.club === 'sterling-mga' && a.page === 'MGA Home' && !a.name, w + ' sends the question, the screen and the club ' + JSON.stringify(a));
  ok(/Sent to the Sterling MGA Board/.test(await page.textContent('#abPop')) && /Message the board/.test(await page.textContent('#abPop')), w + ' thank-you says the board answers by email, phone or Message the board');
  if (shots) await page.screenshot({ path: path.join(shots, `mem-sent-${w}.png`) });
  await page.click('[data-ab="close"]'); await page.waitForTimeout(200);
  ok(!(await page.$('#abPop')), w + ' Done closes the box');
  // another screen: still there
  await page.evaluate(() => go('results')); await page.waitForTimeout(1200);
  ok(await page.evaluate((vs) => eval(vs)(document.getElementById('abBtn')), vis), w + ' still in the header on another screen (Results)');
  ok(!errs.length, w + ' no page errors ' + errs.join(' | '));
  await browser.close();

  // signed out on the club link
  ({ browser, page, errs } = await member(w, { in: false, club: 'sterling-mga' }));
  await page.waitForTimeout(800);
  s = await page.evaluate((vs) => { const vis = eval(vs); const b = document.getElementById('abBtn'); const el = b && document.elementFromPoint(b.getBoundingClientRect().left + 10, b.getBoundingClientRect().top + 10); return { shown: vis(b), onTop: !!(el && el.closest('#abBtn')), inPop: vis(document.getElementById('abLogin')) }; }, vis);
  ok((s.shown && s.onTop) || s.inPop, w + ' signed out on the club link: Ask the Board can be tapped ' + JSON.stringify(s));
  if (shots) await page.screenshot({ path: path.join(shots, `mem-login-${w}.png`) });
  await page.evaluate(() => window.bbsAskBoard()); await page.waitForTimeout(300);
  ok(await page.evaluate((vs) => eval(vs)(document.getElementById('abContact')), vis), w + ' signed out: name, email and phone boxes show');
  await page.fill('#abText', 'How do I join the MGA?'); await page.click('[data-ab="send"]'); await page.waitForTimeout(200);
  ok(/Add your name/.test(await page.textContent('#abMsg')), w + ' signed out: name needed before it sends');
  await page.fill('#abName', 'Visitor Vic'); await page.click('[data-ab="send"]'); await page.waitForTimeout(200);
  ok(/email or phone/.test(await page.textContent('#abMsg')), w + ' signed out: email or phone needed');
  await page.fill('#abEmail', 'vic@example.com');
  if (shots) await page.screenshot({ path: path.join(shots, `mem-ask-out-${w}.png`) });
  await page.click('[data-ab="send"]'); await page.waitForTimeout(500);
  a = await page.evaluate(() => window.__asks.slice(-1)[0]);
  ok(a && a.name === 'Visitor Vic' && a.email === 'vic@example.com' && a.page === 'Member Log In', w + ' signed out: name, email and the log-in screen are sent ' + JSON.stringify(a));
  ok(/Thank you, Visitor/.test(await page.textContent('#abPop')) && !/Message the board/.test(await page.textContent('#abPop')), w + ' signed out thank-you (no Message the board)');
  ok(!errs.length, w + ' no page errors ' + errs.join(' | '));
  await browser.close();

  // plain /members, signed out, no club link: not the Sterling MGA site, so no button
  ({ browser, page, errs } = await member(w, { in: false, club: '' }));
  const other = await page.evaluate((vs) => ({ on: document.body.classList.contains('cl-on'), shown: eval(vs)(document.getElementById('abBtn')) }), vis);
  ok(!other.on && !other.shown, w + ' plain /members signed out (no club): no Ask the Board button ' + JSON.stringify(other));
  await browser.close();
}

// ---- MGA Admin
for (const w of [390, 1280]) {
  const f = '/tmp/ask-board-board.js';
  fs.writeFileSync(f, fs.readFileSync(path.join(here, 'board-mocks.js'), 'utf8') + "\nwindow.__tell = []; MOCK.boardTellKevin = function (t, w) { window.__tell.push([t, w]); return { ok: true, emailed: true }; };");
  const { browser, page, errs } = await open(boardHtml, f, w); page.setDefaultTimeout(8000); await page.waitForTimeout(2500);
  let s = await page.evaluate((vs) => { const vis = eval(vs); const b = document.querySelector('.bb-tell-fab'); const r = b.getBoundingClientRect(); return { shown: vis(b), text: b.textContent.trim(), kevImg: !!b.querySelector('img'), inHead: !!b.closest('header'), h: Math.round(r.height), right: r.right <= innerWidth, any: /Tell Kevin/.test(document.body.innerText) }; }, vis);
  ok(s.shown && s.text === '💬Ask the Board' && !s.kevImg && s.inHead && s.h >= 44 && s.right && !s.any, w + ' MGA Admin header: Ask the Board, no Kevin photo, no Tell Kevin left on the screen ' + JSON.stringify(s));
  if (shots) await page.screenshot({ path: path.join(shots, `board-${w}.png`) });
  await page.click('.bb-tell-fab'); await page.waitForTimeout(300);
  const t = await page.textContent('#bb_tell');
  ok(/Ask the Board/.test(t) && /Sterling MGA board by email/.test(t) && /Send to the Board/.test(t) && !/Kevin/.test(t), w + ' dialog speaks of the board, not Kevin');
  await page.fill('#bb_tell_text', 'Who orders lunch for Feb 13?');
  if (shots) await page.screenshot({ path: path.join(shots, `board-ask-${w}.png`) });
  await page.evaluate(() => bbTellSend()); await page.waitForTimeout(500);
  const sent = await page.evaluate(() => window.__tell.slice(-1)[0]);
  ok(sent && sent[0] === 'Who orders lunch for Feb 13?' && sent[1], w + ' sends the note and the screen ' + JSON.stringify(sent));
  ok(/Sent to the Board/.test(await page.textContent('#bb_tell')), w + ' thank-you names the board');
  if (shots) await page.screenshot({ path: path.join(shots, `board-sent-${w}.png`) });
  ok(!errs.length, w + ' no page errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? `FAIL ${bad}` : 'PASS'); process.exit(bad ? 1 : 0);
