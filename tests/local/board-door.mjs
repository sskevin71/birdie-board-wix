// Checks block bbs-door (Kevin, Dec 7 2026: no Birdie Board Solutions front door for Sterling MGA members).
// /board signed out, or signed in with an account not on the board: the way in is the Sterling MGA site (club link).
// usage: node tests/local/board-door.mjs <board.html>
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const extra = (li) => `
MOCK.boardInit = function () { throw new Error('Unable to handle the request. Contact the site administrator or view site monitoring logs for more information.'); };
window.__sent = [];
var HOST = function (m, post) { window.__sent.push(m); if (m.type === 'ready') post({ bb: 1, type: 'init', loggedIn: ${li}, base: 'https://example.invalid' }); };`;
for (const li of [false, true]) for (const w of [390, 1280]) {
  const f = '/tmp/board-door-mocks.js'; fs.writeFileSync(f, fs.readFileSync(path.join(here, 'board-mocks.js'), 'utf8') + extra(li));
  const { browser, page, errs } = await open(process.argv[2], f, w);
  await page.waitForTimeout(1500);
  const s = await page.evaluate(() => {
    const c = document.querySelector('#app .card'); const t = c ? c.innerText : '';
    const bs = [...(c ? c.querySelectorAll('button') : [])].map(b => ({ t: b.textContent, h: b.offsetHeight }));
    return { t, bs, side: document.documentElement.scrollWidth <= innerWidth };
  });
  const tag = (li ? 'signed in (not on the board)' : 'signed out') + ' ' + w;
  ok(/Board only/.test(s.t), tag + ': Board only card');
  ok(!/Members page|top of the site|Unable to handle/i.test(s.t), tag + ': no "Members page" / "Log In at the top" / server words (' + s.t.replace(/\n/g, ' | ').slice(0, 300) + ')');
  ok(/Sterling MGA site/.test(s.t) && /last name and GHIN number/.test(s.t), tag + ': says the Sterling MGA site, last name and GHIN number');
  ok(s.bs.length === (li ? 2 : 1) && s.bs.every(b => b.h >= 44), tag + ': buttons ' + JSON.stringify(s.bs));
  ok(s.side, tag + ': no sideways scroll');
  await page.click('#doorGo'); await page.waitForTimeout(200);
  let sent = await page.evaluate(() => window.__sent.filter(m => m.type === 'nav' || m.type === 'logout'));
  ok(sent.length && sent[sent.length - 1].type === 'nav' && sent[sent.length - 1].to === '/members?club=sterling-mga', tag + ': first button opens the club link ' + JSON.stringify(sent));
  if (li) {
    await page.click('#doorOut'); await page.waitForTimeout(200);
    sent = await page.evaluate(() => window.__sent.filter(m => m.type === 'logout'));
    ok(sent.length === 1, tag + ': Log off and log in again sends logout');
  }
  ok(!errs.length, tag + ': no page errors ' + JSON.stringify(errs).slice(0, 200));
  await browser.close();
}
// The page code must let the club link through and log off to it.
const pc = fs.readFileSync(path.join(here, '../../src/pages/Board.ung8p.js'), 'utf8');
ok(pc.includes("'/members?club=sterling-mga'].includes(m.to)") && /m\.type === 'logout'[^\n]*wixLocation\.to\('\/members\?club=sterling-mga'\)/.test(pc), 'Board page code: nav to the club link allowed; logout goes to the club link');
const mp = fs.readFileSync(path.join(here, '../../src/pages/Members.r4pxi.js'), 'utf8');
ok(/const club = clubParam\(\) \|\| brandClub;/.test(mp) && /brandClub = c;/.test(mp), 'Members page code: Log Off of a branded Sterling member goes to the club link');
console.log(bad ? 'FAILED ' + bad : 'ALL PASS'); process.exit(bad ? 1 : 0);
