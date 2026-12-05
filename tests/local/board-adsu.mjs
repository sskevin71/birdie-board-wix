// Checks the bbs-adsu block (P1 item 5, Sterling MGA board plan, Dec 5 2026): on /board Field, picking a member from
// "Add a member" opens "Sign up <name>"; the board signs him (and partners on a team event) up through boardSignUpMember;
// a refusal from the sign-up rules is shown; the old straight add stays as a second button.
// usage: node tests/local/board-adsu.mjs <board.html made by codec.mjs dec>
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const f = '/tmp/board-adsu-mocks.js';
fs.writeFileSync(f, fs.readFileSync(path.join(here, 'board-mocks.js'), 'utf8') + `
window.__su = []; window.__add = [];
MOCK.boardSignUpMember = function (ev, id, partners) { window.__su.push([ev, id, partners]); if (window.__refuse) return { ok: false, message: 'Handicap gap is 11 strokes; this event allows 8.' }; return { ok: true, message: 'Sample Player is signed up from the White tees.' }; };
MOCK.boardMemberSearch = function (q) { return [1, 2, 3, 4, 5].map(function (i) { return { _id: 'mm' + i, name: 'Sample' + i + ', Player', active: true }; }); };
var _ba = MOCK.boardAddEntry; MOCK.boardAddEntry = function () { window.__add.push([].slice.call(arguments)); return {}; };
`);
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], f, w);
  page.setDefaultTimeout(8000);
  await page.evaluate(() => go('field')); await page.waitForTimeout(2200);
  const ev = await page.evaluate(() => S.ev);
  await page.evaluate(() => { const i = document.getElementById('ms'); i.value = 'a'; searchMember('a'); }); await page.waitForTimeout(900);
  const pick = await page.evaluate(() => { const b = document.querySelector('#mres button'); if (!b) return null; const id = (b.getAttribute('onclick').match(/addMember\('([^']+)'\)/) || [])[1]; b.click(); return { id, name: b.textContent.replace(/^\+\s*/, '') }; });
  await page.waitForTimeout(400);
  let s = await page.evaluate(() => ({ card: !!document.getElementById('asCard'), h: ((document.querySelector('#asCard h3') || {}).textContent || ''), go: !!document.getElementById('asGo'), raw: !!document.getElementById('asRaw'), slots: document.querySelectorAll('#asCard [data-as-q]').length, side: document.documentElement.scrollWidth <= innerWidth }));
  ok(pick && s.card && s.h.indexOf(pick.name.replace(/\s*\(former\)$/, '')) >= 0 && s.go && s.raw && s.slots === 0 && s.side, w + ' picking a member opens "Sign up <name>" with Sign up, the straight add and no partner box on a one-man event (' + JSON.stringify(s) + ')');
  ok(await page.evaluate(() => window.__add.length === 0), w + ' nothing is added before Sign up is tapped');
  await page.evaluate(() => document.getElementById('asGo').click()); await page.waitForTimeout(1500);
  s = await page.evaluate(() => ({ su: window.__su.slice(-1)[0], card: !!document.getElementById('asCard'), msg: (document.getElementById('msg') || {}).textContent || '' }));
  ok(s.su && s.su[0] === ev && s.su[1] === pick.id && Array.isArray(s.su[2]) && !s.su[2].length && !s.card && /signed up/.test(s.msg), w + ' Sign up calls boardSignUpMember for him and shows the result (' + JSON.stringify(s) + ')');
  // a refusal stays on the card
  await page.evaluate(() => { window.__refuse = true; S.events.forEach(e => { if (e._id === S.ev) e.teamSize = 2; }); addMember('mX'); }); await page.waitForTimeout(400);
  s = await page.evaluate(() => ({ slots: document.querySelectorAll('#asCard [data-as-q]').length }));
  ok(s.slots === 1, w + ' a two-man event has one partner box');
  await page.evaluate(() => { const i = document.querySelector('#asCard [data-as-q]'); i.value = 'sa'; i.dispatchEvent(new Event('input', { bubbles: true })); }); await page.waitForTimeout(900);
  const pid = await page.evaluate(() => { const b = document.querySelector('#asCard [data-as-p]'); if (!b) return null; b.click(); return b.getAttribute('data-id'); }); await page.waitForTimeout(300);
  ok(!!pid && await page.evaluate(() => !!document.querySelector('#asCard .as-pick')), w + ' a partner is picked from the search');
  await page.evaluate(() => document.getElementById('asGo').click()); await page.waitForTimeout(1200);
  s = await page.evaluate(() => ({ su: window.__su.slice(-1)[0], res: (document.getElementById('asRes') || {}).textContent || '', card: !!document.getElementById('asCard') }));
  ok(s.su[1] === 'mX' && s.su[2][0] === pid && s.card && /Not signed up: Handicap gap/.test(s.res), w + ' the partner goes with the sign-up; a refusal from the rules is shown on the card (' + s.res + ')');
  await page.evaluate(() => document.getElementById('asRaw').click()); await page.waitForTimeout(1500);
  s = await page.evaluate(() => window.__add.slice(-1)[0]);
  ok(s && s[1] === 'mX', w + ' "Add to the field without the sign-up checks" still adds him the old way');
  ok(!errs.length, w + ' no page errors ' + JSON.stringify(errs.slice(0, 3)));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
