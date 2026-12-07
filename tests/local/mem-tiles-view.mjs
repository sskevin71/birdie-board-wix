// Kevin, Dec 7 2026 (follow-up of mem-tiles.mjs): on the Sterling MGA home every tile and More tile puts its screen in the
// address (?view=…&event=…). A refresh or Back to the page reopens the screen the address names; it must be the same
// screen the tile opened, never another one. For each tile: tap it, read the address the app asked for, open the page
// again with that address (as a refresh does) and compare the screen headings.
//   node tests/local/mem-tiles-view.mjs <members.html made from src/public/membersApp.js>      (about 3 min)
import { open } from './harness.mjs';
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const base = fs.readFileSync(path.join(here, 'mem-mocks.js'), 'utf8') + `
DASH.org.title = 'Sterling Country Club MGA'; MOCK.myLinks = { board: true };
MOCK.tournamentScores = { season: 'last12', rows: [], events: [] }; MOCK.mgaBusiness = { years: [], docs: [] };`;
const mk = (view, ev) => { const f = path.join(os.tmpdir(), 'mem-tv-' + (view || 'home') + '.js');
  fs.writeFileSync(f, base + `
var HOST = function (m, post) { if (m.type === 'view') window.__view = [m.view || '', m.arg || ''];
  if (m.type === 'nav') window.__nav = m.to;
  if (m.type === 'ready') post({ bb: 1, type: 'init', loggedIn: true, view: ${JSON.stringify(view || '')}, viewEvent: ${JSON.stringify(ev || '')}, base: 'https://example.invalid' }); };`); return f; };
const TILES = [/All 2027 events/, /My MGA Tournament Scores/, /^📝\s*Sign Up$/, /Who's Playing/, /Message the board/, /^⛳\s*Handicaps$/, /^📇\s*Contacts$/, /^🏆\s*Results$/, /POY Leaderboard/, /My Results/];
const MORE = [/My History/, /Directory/, /Policies/, /Rules helper/, /My Account/, /MGA Business/];
const head = (p) => p.evaluate(() => [...document.querySelectorAll('#app h2, #app h1')].filter(x => x.offsetHeight).map(x => x.textContent.trim()).join(' / '));
const click = async (p, re) => { await p.locator('button:visible').filter({ hasText: re }).first().click({ timeout: 5000 }); await p.waitForTimeout(1800); };
for (const label of TILES.concat(MORE)) {
  let r = await open(process.argv[2], mk(''), 390); await r.page.waitForTimeout(2600);
  let view, h1;
  try {
    if (MORE.includes(label)) await click(r.page, /More \(\d+\)/);
    await click(r.page, label);
    view = await r.page.evaluate(() => window.__view || null); h1 = await head(r.page);
  } catch (e) { ok(false, label + ' could not be tapped: ' + String(e.message).slice(0, 80)); await r.browser.close(); continue; }
  await r.browser.close();
  if (!view || !view[0]) { ok(true, label + ' keeps no screen in the address (a refresh shows the home)'); continue; }
  r = await open(process.argv[2], mk(view[0], view[1]), 390); await r.page.waitForTimeout(4200);
  const h2 = await head(r.page);
  ok(h2 === h1, label + ': ?view=' + view[0] + (view[1] ? '&event=' + view[1] : '') + ' reopens "' + h2 + '" (tile opened "' + h1 + '")');
  ok(!r.errs.length, label + ' no page errors after a refresh ' + r.errs.join(' | '));
  await r.browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'PASS: a refresh reopens the screen each Sterling MGA home tile opened'); process.exit(bad ? 1 : 0);
