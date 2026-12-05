// Checks the bbs-gold block (Sterling MGA board plan P1 item 6 part 2, Dec 5 2026): the "Offer gold tees" line on /board
// Today, the Gold tees screen (Yes / Not now / email draft) and a member row's Birthday and default tee.
// usage: node tests/local/board-gold.mjs <board.html made by codec.mjs dec>
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const f = '/tmp/board-gold-mocks.js';
fs.writeFileSync(f, fs.readFileSync(path.join(here, 'board-mocks.js'), 'utf8') + `
window.__gold = [];
var GT = { 'gm1': { id: 'gm1', name: 'Sample, Sam', firstName: 'Sam', birthdate: '1961-12-19', age: 64, tee: 'White', tees: ['White', 'Gold'], goldOffer: null, due: { turns65: '2026-12-19', days: 14 }, email: 'sam@example.invalid', active: true },
           'gm2': { id: 'gm2', name: 'Tester, Tom', firstName: 'Tom', birthdate: '1961-12-08', age: 64, tee: 'White', tees: ['White', 'Gold'], goldOffer: null, due: { turns65: '2026-12-08', days: 3 }, email: '', active: true } };
MOCK.boardGoldTees = function () { if (window.__noneDue) return { due: [] }; return { due: Object.keys(GT).map(function (k) { return GT[k]; }).filter(function (r) { return r.due && !r.goldOffer && r.tee !== 'Gold'; }).map(function (r) { return Object.assign({}, r, { draft: { subject: 'Sterling Country Club MGA: gold tees from your 65th birthday', text: 'Hi ' + r.firstName + ',\\n\\nYou turn 65 on ...' } }); }) }; };
MOCK.boardGoldAnswer = function (id, a) { window.__gold.push(['answer', id, a]); var r = GT[id]; r.goldOffer = { answer: a }; if (a === 'yes') r.tee = 'Gold'; return r; };
MOCK.boardMemberSearch = function (q) { return [{ _id: 'gm9', name: 'Member, Picked', active: true }]; };
MOCK.boardMemberTee = function (id) { return GT[id] || { id: id, name: 'Member, Picked', birthdate: '', age: null, tee: 'White', tees: ['White'], goldOffer: null, due: null, email: '' }; };
MOCK.boardMemberTeeSave = function (id, p) { window.__gold.push(['save', id, p]); var r = GT[id] || (GT[id] = MOCK.boardMemberTee(id)); r.birthdate = p.birthdate; r.tee = p.tee; return r; };
`);
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], f, w);
  page.setDefaultTimeout(8000);
  await page.evaluate(() => { window.__conf = []; window.bbConfirm = function (t) { window.__conf.push(t); return Promise.resolve(true); }; go('home') }); await page.waitForTimeout(2500);
  let s = await page.evaluate(() => { const l = document.getElementById('gtLine'); const qa = document.querySelector('#app .qa'); return { t: l ? l.textContent : '', before: !!(l && qa && (l.compareDocumentPosition(qa) & 4)), h: l ? l.getBoundingClientRect().height : 0 }; });
  ok(/Offer gold tees: 2 members turn 65 soon/.test(s.t) && s.before && s.h < 120, w + ' Today: one "Offer gold tees" line above the tiles ' + JSON.stringify(s));
  const ov = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1); ok(ov, w + ' no sideways scroll on Today');
  await page.click('#gtOpen'); await page.waitForTimeout(1500);
  s = await page.evaluate(() => ({ h: (document.querySelector('#app h2') || {}).textContent, rows: document.querySelectorAll('#app .gt-row').length, first: (document.querySelector('#app .gt-rh') || {}).textContent }));
  ok(s.h === 'Gold tees' && s.rows === 2, w + ' Gold tees screen lists the two members ' + JSON.stringify(s));
  await page.click('.gt-rh[data-t="gm1"]'); await page.waitForTimeout(300);
  await page.click('[data-dr="gm1"]'); await page.waitForTimeout(300);
  s = await page.evaluate(() => ({ t: (document.getElementById('gtT') || {}).value || '', mail: (document.querySelector('.gt-draft a[href^="mailto:"]') || {}).href || '' }));
  ok(/Hi Sam/.test(s.t) && /^mailto:sam%40example\.invalid\?subject=/.test(s.mail), w + ' email draft with Copy and Open in my email (nothing sent) ' + s.mail.slice(0, 50));
  ok(await page.evaluate(() => !window.__calls.some(c => /Send/.test(c))), w + ' no send call made');
  await page.click('[data-yes="gm1"]'); await page.waitForTimeout(800);
  s = await page.evaluate(() => ({ g: window.__gold.slice(-1)[0], rows: document.querySelectorAll('#app .gt-row').length, m: (document.getElementById('gtMsg') || {}).textContent }));
  ok(await page.evaluate(() => /Switch Sample, Sam's default tee to Gold/.test(window.__conf[0] || '')), w + ' Yes asks first');
  ok(s.g && s.g[1] === 'gm1' && s.g[2] === 'yes' && s.rows === 1 && /default tee is now Gold/.test(s.m), w + ' Yes switches him to Gold and he leaves the list ' + JSON.stringify(s));
  await page.click('.gt-rh[data-t="gm2"]'); await page.waitForTimeout(300);
  await page.click('[data-dr="gm2"]'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => /No email address/.test(document.querySelector('.gt-draft').textContent)), w + ' no email on his row: says so, draft can still be copied');
  await page.click('[data-no="gm2"]'); await page.waitForTimeout(800);
  s = await page.evaluate(() => ({ g: window.__gold.slice(-1)[0], rows: document.querySelectorAll('#app .gt-row').length, t: document.getElementById('app').textContent }));
  ok(s.g[2] === 'no' && s.rows === 0 && /Nobody turns 65/.test(s.t), w + ' Not now takes him off the list');
  // Find a member -> his row
  await page.fill('#gtQ', 'an'); await page.waitForTimeout(900);
  const hit = await page.evaluate(() => { const b = document.querySelector('#gtHits button'); return b ? b.getAttribute('data-row') : null; });
  ok(!!hit, w + ' Find a member lists names');
  await page.click('#gtHits button[data-row="gm9"]'); await page.waitForTimeout(800);
  ok(await page.evaluate(() => !!document.getElementById('gtM') && !!document.getElementById('gtTee') && document.getElementById('gtTee').options.length === 1), w + ' member row: Birthday month/day/year and Default tee (White only without a birthday)');
  await page.selectOption('#gtM', '03'); await page.click('#gtSave'); await page.waitForTimeout(500);
  ok(await page.evaluate(() => /Pick the month, day and year/.test(document.getElementById('gtMsg').textContent)), w + ' a part birthday is refused');
  await page.selectOption('#gtD', '07'); await page.selectOption('#gtY', '1958'); await page.click('#gtSave'); await page.waitForTimeout(800);
  s = await page.evaluate(() => window.__gold.slice(-1)[0]);
  ok(s[0] === 'save' && s[1] === 'gm9' && s[2].birthdate === '1958-03-07' && s[2].tee === 'White', w + ' Save sends the birthday and tee ' + JSON.stringify(s));
  const hh = await page.evaluate(() => document.documentElement.scrollHeight / innerHeight); ok(hh < 1.6, w + ' member row fits (' + hh.toFixed(2) + ' screens)');
  // nobody due: no line on Today
  await page.evaluate(() => { window.__noneDue = true; }); await page.evaluate(() => { go('home') }); await page.waitForTimeout(1800);
  ok(await page.evaluate(() => !document.getElementById('gtLine')), w + ' nobody due: no line on Today');
  // Handicaps tab button
  await page.evaluate(() => { go('handicaps') }); await page.waitForTimeout(1500);
  ok(await page.evaluate(() => !!document.getElementById('gtHc')), w + ' Handicaps tab: "Member tees & birthdays" button');
  // buttons styled (no white/transparent default)
  const st = await page.evaluate(() => { const b = document.getElementById('gtHc'); const c = getComputedStyle(b); return c.backgroundColor + ' ' + c.borderTopWidth; });
  ok(!/rgba\(0, 0, 0, 0\)|rgb\(255, 255, 255\)/.test(st), w + ' button has the board style (' + st + ')');
  ok(errs.filter(e => !/no mock/.test(e)).length === 0, w + ' no script errors ' + errs.slice(0, 2).join(' | '));
  await browser.close();
}
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
