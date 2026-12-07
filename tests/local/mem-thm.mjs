// Checks bbs-thmm (Kevin, Dec 7 2026): team handicap on the members' 'Where & when you play' card and a 'Team handicaps (N)'
// bar on See all pairings & flights. usage: node tests/local/mem-thm.mjs <members.html>
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const f = '/tmp/mem-thm-mocks.js';
fs.writeFileSync(f, fs.readFileSync(path.join(here, 'mem-mocks.js'), 'utf8') + `
var T0 = JSON.parse(JSON.stringify(TEE_EV)); T0.mine.teamHcp = { value: 13, text: '25% of team total 52 = 13' };
T0.teams = [{ teamId: 't1', names: ['Member, Sample', 'Player 13, Sample', 'Player 14, Sample'], value: 13, text: '25% of team total 52 = 13', mine: true },
  { teamId: 't2', names: ['Guest, A', 'Player 2, Sample'], value: null, text: 'needs a handicap', mine: false }];
MOCK.myTeeTimes = function () { return { events: [window.__noTeam ? TEE_EV : T0] }; };
`);
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], f, w); page.setDefaultTimeout(8000);
  await page.waitForSelector('.bbs-tee .thm-box', { state: 'attached', timeout: 6000 }).catch(() => null);
  let s = await page.evaluate(() => { const b = document.querySelector('.bbs-tee .thm-box'); return b ? b.textContent : ''; });
  ok(s === 'Your team handicap 13 · 25% of team total 52 = 13', w + ' tee time card shows the team handicap: ' + s);
  await page.evaluate(() => go('teetimes', 'ev1')); await page.waitForTimeout(1500);
  s = await page.evaluate(() => { const d = document.querySelector('.bbs-pl details.thm-teams'); return d ? { sum: d.querySelector('summary').textContent, open: d.open, rows: [...d.querySelectorAll('.thm-t')].map(x => x.textContent.replace(/\s+/g, ' ')), me: !!d.querySelector('.thm-t.me') } : null; });
  ok(s && s.sum === 'Team handicaps (2)' && !s.open, w + ' pairings page: a shut "Team handicaps (2)" bar ' + JSON.stringify(s && s.sum));
  ok(s && /Sample Member \/ Sample Player 13 \/ Sample Player 14 \(your team\).*25% of team total 52 = 13.*13/.test(s.rows[0]) && s.me && /needs a handicap/.test(s.rows[1]), w + ' each team one line, yours marked ' + JSON.stringify(s && s.rows));
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), w + ' no sideways scroll');
  await browser.close();
  // an event that is not a team event: nothing added
  const r2 = await open(process.argv[2], f, w); await r2.page.evaluate(() => { window.__noTeam = 1; }); await r2.page.evaluate(() => go('teetimes', 'ev1')); await r2.page.waitForTimeout(1500);
  ok(await r2.page.evaluate(() => !document.querySelector('.thm-box') && !document.querySelector('details.thm-teams')), w + ' individual event: no team handicap shown');
  ok(!errs.length && !r2.errs.length, w + ' no page errors ' + errs.concat(r2.errs).slice(0, 2).join(' | '));
  await r2.browser.close();
}
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
