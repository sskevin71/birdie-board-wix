// Checks the bbs-tvraise block (B115 TV part, Dec 10 2026, run 0836): the /scorecards Clubhouse TV of a charity event
// shows '$N raised of the $X goal' while the organizer's switch is on; nothing for an event with no charity setup (and it
// stops asking), nothing while the switch is off. Also checks the backend's rule (charityRaised.js) the strip shows.
// usage: node tests/local/sc-tvraise.mjs   (no dec step; sample data cap-mocks.js)
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import os from 'os'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const src = fs.readFileSync(path.join(here, '../../src/public/captureApp.js'), 'utf8');
const html = JSON.parse(src.match(/export const APP_HTML = ("[\s\S]*");\s*$/)[1]);
ok(html.includes('id="bbs-tvraise"') && html.includes('id="bbs-tvraise-css"'), 'block is in captureApp.js');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tvr-')); const file = path.join(tmp, 'cap.html'); fs.writeFileSync(file, html);
const mocks = path.join(tmp, 'mocks.js');
// backend rule: the same function the web method uses
const { publicRaised, raisedSoFar } = await import(path.join(here, '../../src/backend/charityRaised.js'));
const C = { showRaised: true, teamFee: 600, goal: 50000, sponsors: [{ company: 'A', amount: '$5,000', paid: true }, { company: 'B', amount: 2500 }], teams: [{ paid: true }, { paid: true, amount: 500 }, {}], extraSales: [{ amount: 120 }], donations: [{ amount: 1000 }] };
ok(raisedSoFar(C) === 5000 + 600 + 500 + 120 + 1000, 'sum: paid sponsors + paid team fees + extras + donations = ' + raisedSoFar(C));
ok(publicRaised({ ...C, showRaised: false }) === null, 'switch off: nothing for the TV');
const backend = fs.readFileSync(path.join(here, '../../src/backend/clients.web.js'), 'utf8');
ok(/export const charityTvRaised = webMethod\(Permissions\.Anyone/.test(backend) && /charityTvRaised[\s\S]{0,400}return \{ charity: false \}/.test(backend), 'backend charityTvRaised answers {charity:false} for an event with no charity setup');
ok(/charityTvRaised[\s\S]{0,600}visibility !== 'public'[\s\S]{0,200}_chAdmin/.test(backend), 'backend: a private event only for its organizers');
const pageCode = fs.readFileSync(path.join(here, '../../src/pages/Scorecards.h5paf.js'), 'utf8');
ok(/m\.fn === 'charityTvRaised'/.test(pageCode) && /import \{[^}]*charityTvRaised[^}]*\} from 'backend\/clients\.web'/.test(pageCode), 'Scorecards page code passes charityTvRaised to the backend');
const base = fs.readFileSync(path.join(here, 'cap-mocks.js'), 'utf8');
async function run(answer, w, label) {
  fs.writeFileSync(mocks, base + '\nwindow.__CAPV={view:"tv"};window.__tvr=0;MOCK.charityTvRaised=function(){window.__tvr++;return ' + JSON.stringify(answer) + '};');
  const { browser, page, errs } = await open(file, mocks, w);
  await page.waitForTimeout(1500);
  const s = await page.evaluate(() => { const r = document.getElementById('bbsTvR'), tv = document.getElementById('bbsTv');
    const vis = !!r && !r.hidden && r.getBoundingClientRect().height > 0;
    return { on: document.body.classList.contains('bbs-tv-on'), vis, text: r ? r.textContent : '', bar: r && r.querySelector('.tvr-bar > i') ? r.querySelector('.tvr-bar > i').style.width : '',
      after: r ? r.nextElementSibling && r.nextElementSibling.id : '', rows: tv ? tv.querySelectorAll('#bbsTvM tr').length : 0, asks: window.__tvr,
      side: document.documentElement.scrollWidth > innerWidth + 1, fs: r && r.querySelector('.tvr-t') ? parseFloat(getComputedStyle(r.querySelector('.tvr-t')).fontSize) : 0 }; });
  return { s, errs: errs.filter(e => !/no mock/.test(e)), browser, page, label };
}
for (const w of [390, 1280]) {
  let r = await run({ charity: true, raised: 9220, goal: 50000 }, w);
  ok(r.s.on, w + ' TV view opened');
  ok(r.s.vis && /\$9,220 raised of the \$50,000 goal/.test(r.s.text), w + ' strip shows: ' + r.s.text);
  ok(r.s.bar === '18%', w + ' bar 18% (' + r.s.bar + ')');
  ok(r.s.after === 'bbsTvM', w + ' strip sits above the leaderboard');
  ok(r.s.rows > 1, w + ' leaderboard still shows (' + r.s.rows + ' rows)');
  ok(r.s.fs >= 16, w + ' text ' + r.s.fs + ' px');
  ok(!r.s.side, w + ' no sideways scroll');
  ok(r.errs.length === 0, w + ' no script errors ' + r.errs.join(' | '));
  if (w === 1280) {
    await r.page.screenshot({ path: path.join(tmp, 'tv.png') });
    // Back closes the TV; reopening asks again
    await r.page.click('#bbsTvX'); await r.page.waitForTimeout(300);
    const a0 = await r.page.evaluate(() => window.__tvr);
    await r.page.click('#tTv'); await r.page.waitForTimeout(500);
    ok(await r.page.evaluate(() => window.__tvr) === a0 + 1, w + ' reopening the TV asks again');
  }
  await r.browser.close();
  r = await run({ charity: true, raised: 1500, goal: null }, w);
  ok(r.s.vis && /\$1,500 raised so far/.test(r.s.text) && !r.s.bar, w + ' no goal: "' + r.s.text + '", no bar');
  await r.browser.close();
  r = await run({ charity: true, raised: null, goal: null }, w);
  ok(!r.s.vis, w + ' switch off: no strip');
  await r.browser.close();
  r = await run({ charity: false }, w);
  ok(!r.s.vis && r.s.asks === 1, w + ' not a charity event (Sterling and the rest): no strip, asked once (' + r.s.asks + ')');
  ok(r.s.rows > 1, w + ' not a charity event: leaderboard unchanged');
  await r.browser.close();
}
// not in TV view: never asks
fs.writeFileSync(mocks, base + '\nwindow.__tvr=0;MOCK.charityTvRaised=function(){window.__tvr++;return {charity:true,raised:5,goal:null}};');
{ const { browser, page } = await open(file, mocks, 390); await page.waitForTimeout(1200);
  ok(await page.evaluate(() => window.__tvr) === 0 && !(await page.evaluate(() => { const r = document.getElementById('bbsTvR'); return r && !r.hidden; })), 'scorecards screen (not TV): nothing asked, nothing shown');
  await browser.close(); }
console.log(bad ? 'FAIL: ' + bad : 'PASS: raised so far on a charity event\'s Clubhouse TV');
process.exit(bad ? 1 : 0);
