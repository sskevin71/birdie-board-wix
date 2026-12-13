// Kevin, Dec 7 2026: "click on every icon, make sure it goes where it needs to go". /board (MGA Admin), sample data, 390 px:
// (1) every Today tile opens the screen or form its label names; (2) every tab, and every Today tile that opens a tab,
// keeps its screen in the address and a refresh (the page answering 'navq' with that address) reopens the same screen.
//   node tests/local/board-tiles.mjs <board.html made by codec.mjs dec src/public/mgaBoardApp.js>     (about 3 min)
import { open } from './harness.mjs';
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const mk = (nav) => { const f = path.join(os.tmpdir(), 'board-tiles-' + (nav ? nav.view || 'home' : 'x') + '.js');
  fs.writeFileSync(f, fs.readFileSync(path.join(here, 'board-mocks.js'), 'utf8') + `
var HOST = function (m, post) { if (m.type === 'view') window.__view = { view: m.view || '', arg: m.arg || '', ev: m.ev || '' };
  if (m.type === 'ready') post({ bb: 1, type: 'init', loggedIn: true, view: '', base: 'https://example.invalid' });
  if (m.type === 'navq') post(Object.assign({ bb: 1, type: 'navr' }, ${JSON.stringify(nav || { view: '', arg: '', ev: '' })})); };`); return f; };
// tile label -> [page bar name, words the screen or form must show]
const TODAY = [
  [/Reminder \+ who's signed up/, 'Today', /reminder with the current field/i], [/his handicap/, 'Today', /his current handicap/i],
  [/Send sign-up reminder/, 'Today', /Send sign-up reminder/], [/pairings to the pro/, 'Today', /pairings to the pro/i],
  [/pairings to players/, 'Today', /Send pairings to players/], [/Print scorecards/, 'Scorecards', /Scorecards/],
  [/Skins scores/, 'Skins', /Skins/], [/Send results/, 'Today', /Send results/], [/Course alert/, 'Today', /Course alert/],
  [/Charge list/, 'Today', /Charge list to the pro shop/], [/meeting minutes/, 'Minutes', /Record minutes|minutes/i],
  [/Board chat/, 'Chat', /Board chat/], [/Post news/, 'News & Contacts', /News/], [/Club events/, 'Club events', /Club events/], [/Sign-up stats/, null, /Sign-up stats/],
];
const look = (p) => p.evaluate(() => ({ bar: ((document.querySelector('#bbsMenuBtn .bbsCur') || {}).textContent || '').trim(),
  words: [...document.querySelectorAll('#app h2,#app h3,#qa h3,#app .card b')].filter(x => x.offsetParent).slice(0, 4).map(x => x.textContent.trim().slice(0, 60)).join(' / ') }));
const start = async (nav) => { const r = await open(process.argv[2], mk(nav), 390); await r.page.waitForTimeout(nav ? 3500 : 1800); return r; };
let r = await start(null);
const labels = await r.page.evaluate(() => { go('home'); return 0; }).then(() => r.page.waitForTimeout(1200)).then(() => r.page.evaluate(() => [...document.querySelectorAll('#app .qa .btn.big')].map(b => b.textContent.trim().replace(/\s+/g, ' '))));
ok(labels.length === TODAY.length, 'Today has ' + labels.length + ' tiles (test knows ' + TODAY.length + ')');
const toCheck = [];
for (const [re, bar, words] of TODAY) {
  const i = labels.findIndex(l => re.test(l)); if (i < 0) { ok(false, 'no Today tile ' + re); continue; }
  await r.page.evaluate(() => go('home')); await r.page.waitForTimeout(1000);
  await r.page.evaluate(() => { window.__view = null; const m = document.querySelector('#app .qa .td1-more'); if (m && m.offsetParent) m.click(); }); await r.page.waitForTimeout(200);
  await r.page.evaluate(i => document.querySelectorAll('#app .qa .btn.big')[i].click(), i); await r.page.waitForTimeout(1500);
  const l = await look(r.page);
  ok((bar === null || l.bar === bar) && words.test(l.words), 'Today tile "' + labels[i] + '" opens ' + l.bar + ': ' + l.words);
  const v = await r.page.evaluate(() => window.__view); if (v && v.view) toCheck.push(['tile "' + labels[i] + '"', v, l]);
  const dn = await r.page.$('#bb_dlg_no'); if (dn) await dn.click().catch(() => 0);
}
const tabs = await r.page.evaluate(() => TABS.map(t => t[0]));
for (const k of tabs) {
  await r.page.evaluate(() => go('home')); await r.page.waitForTimeout(900);
  await r.page.evaluate(k => { window.__view = null; Promise.resolve(go(k)).catch(() => 0); }, k); await r.page.waitForTimeout(1300);
  const v = await r.page.evaluate(() => window.__view), l = await look(r.page);
  if (k === 'home') continue;
  ok(!!(v && v.view === k), 'tab ' + k + ' puts ?view=' + k + ' in the address (' + JSON.stringify(v) + ')');
  if (v && v.view) toCheck.push(['tab ' + k, v, l]);
}
for (const [what, x] of [['Add a club event form', "go('club','')"], ['a meeting\'s minutes', "go('minutes','min0')"], ['an event', "go('events','ev0')"]]) {
  await r.page.evaluate(() => go('home')); await r.page.waitForTimeout(900);
  await r.page.evaluate(x => { window.__view = null; Promise.resolve(eval(x)).catch(() => 0); }, x); await r.page.waitForTimeout(1300);
  const v = await r.page.evaluate(() => window.__view), l = await look(r.page);
  ok(!!(v && v.view), what + ' is kept in the address (' + JSON.stringify(v) + ')'); if (v && v.view) toCheck.push([what, v, l]);
}
ok(!r.errs.filter(e => !/no mock/.test(e)).length, 'no script errors ' + r.errs.slice(0, 3).join(' | '));
await r.browser.close();
for (const [what, v, l] of toCheck) {
  const q = await start(v); const l2 = await look(q.page);
  ok(l2.bar === l.bar && l2.words === l.words, what + ': a refresh with ?view=' + v.view + (v.arg ? '&arg=' + v.arg : '') + ' reopens ' + l2.bar + ': ' + l2.words + (l2.words === l.words ? '' : '  (was ' + l.bar + ': ' + l.words + ')'));
  await q.browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'PASS: every /board Today tile and tab opens its own screen, and a refresh keeps it'); process.exit(bad ? 1 : 0);
