// Kevin, Dec 7 2026: on the Sterling MGA home, every tile and menu item must open the screen its label names
// (at the Dec 3 board meeting some went to "a different page"). Signed in with sample data as a board member.
//   node tests/local/mem-tiles.mjs <members.html made from src/public/membersApp.js>      (about 2 min)
import { open } from './harness.mjs';
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const mocks = path.join(os.tmpdir(), 'mem-tiles-mocks.js');
fs.writeFileSync(mocks, fs.readFileSync(path.join(here, 'mem-mocks.js'), 'utf8') + `
DASH.org.title = 'Sterling Country Club MGA'; MOCK.myLinks = { board: true };
MOCK.tournamentScores = { season: 'last12', rows: [], events: [] }; MOCK.mgaBusiness = { years: [], docs: [] };
var HOST = function (m, post) { window.__host = (window.__host || []).concat([m.type + (m.to ? ' ' + m.to : '')]);
  if (m.type === 'ready') post({ bb: 1, type: 'init', loggedIn: true, view: '', base: 'https://example.invalid' }); };`);
// label on the home -> words the screen's heading must carry (or the page it asks the site to open)
const EXPECT = [
  [/All 2027 events/, /All 2027 events/], [/My MGA Tournament Scores/, /My MGA Tournament Scores/], [/^📝\s*Sign Up$/, /^Sign Up/],
  [/Who's Playing/, /Who's Playing/], [/Message the board/, /Message the board/], [/^⛳\s*Handicaps$/, /Handicaps/],
  [/^📇\s*Contacts$/, /Contact/], [/^🏆\s*Results$/, /Results/], [/POY Leaderboard/, /Player of the Year/], [/My Results/, /—/],
  [/MGA ADMIN/, 'nav /board'],
];
const MORE = [[/My History/, /history/i], [/Directory/, /Directory/], [/Policies/, /Policies/], [/Rules helper/, /Rules/], [/My Account/, /My Account/], [/MGA Business/, /MGA Business|Business/]];
const start = async () => { const r = await open(process.argv[2], mocks, 390); await r.page.waitForTimeout(2600); return r; };
const head = (p) => p.evaluate(() => [...document.querySelectorAll('#app h2, #app h1')].filter(x => x.offsetHeight).map(x => x.textContent.trim()).join(' / '));
const click = async (p, re) => { const b = p.locator('button:visible').filter({ hasText: re }).first(); await b.click({ timeout: 5000 }); await p.waitForTimeout(1800); };
for (const [label, want] of EXPECT.concat(MORE.map(([l, w]) => [l, w, 'more']))) {
  const r = await start(); const p = r.page;
  try {
    ok(await p.evaluate(() => !!document.getElementById('shHome')), 'Sterling MGA home drawn');
    if (EXPECT.length && MORE.some(m => m[0] === label)) await click(p, /More \(\d+\)/);
    await click(p, label);
    if (typeof want === 'string') { const h = await p.evaluate(() => (window.__host || []).join(',')); ok(h.includes(want), label + ' asks the site to open ' + want + ' (' + h + ')'); }
    else { const h = await head(p); ok(want.test(h), label + ' opens "' + h + '"'); }
  } catch (e) { ok(false, label + ' could not be tapped: ' + String(e.message).slice(0, 80)); }
  ok(!r.errs.length, label + ' no page errors ' + r.errs.join(' | '));
  await r.browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'PASS: every Sterling MGA home tile opens its own screen'); process.exit(bad ? 1 : 0);
