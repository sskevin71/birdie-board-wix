// Checks the bbs-join1 block: on a team event's Sign Up, 'Join a team that needs players', the plays-to handicap beside each
// pick and the live gap line against the event's limit (Kevin, Dec 8 2026). usage: node tests/local/mem-join1.mjs <members.html>
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const extra = `
MOCK.listSignups = MOCK.listSignups.map(function (e, i) { return i === 1 ? Object.assign({}, e, { teamSize: 3, partnerHandicapLimit: 8 }) : e; });
window.__evId = MOCK.listSignups[1]._id;
MOCK.partnerOptions = [{ _id: 'mA', label: 'Alpha, Sam — plays to 10 · Index 11.2', playsTo: 10 }, { _id: 'mB', label: 'Bravo, Sam — plays to 20 · Index 21.0', playsTo: 20 }, { _id: 'mC', label: 'Plus, Sam — plays to +2 · Index +1.5', playsTo: -2 }];
MOCK.clubMoneyQuote = function () { return null; };
MOCK.openPartnerOptions = function () { return window.__OPEN || { open: false, club: [] }; };
MOCK.teamPickInfo = function () { return { limit: 8, teamSize: 3, me: 12, teams: [
  { teamId: 't9', spots: 1, status: 'entered', players: [{ name: 'Lyon, James', playsTo: 10 }, { name: 'Chambers, Mike', playsTo: 14 }], label: 'Lyon, James (10) · Chambers, Mike (14) — 1 spot' },
  { teamId: 't8', spots: 2, status: 'entered', players: [{ name: 'Southern, Jon', playsTo: 9 }], label: 'Southern, Jon (9) — 2 spots' }] }; };
MOCK.signUp = function () { window.__su = [].slice.call(arguments); return { ok: true, message: 'You are signed up.' }; };
`;
const f = '/tmp/mem-join1-mocks.js'; fs.writeFileSync(f, fs.readFileSync(path.join(here, 'mem-mocks.js'), 'utf8') + extra);
for (const w of [390, 1280]) for (const mode of ['plain', 'open']) {
  const { browser, page, errs } = await open(process.argv[2], f, w); page.setDefaultTimeout(8000);
  await page.waitForTimeout(2500);
  if (mode === 'open') await page.evaluate(() => { window.__OPEN = { open: true, typed: false, club: [] }; });
  const id = await page.evaluate(() => window.__evId);
  const pSel = i => mode === 'open' ? '.op-slot[data-op="' + i + '"] [data-op-pane="mga"] select' : '#p' + i;
  await page.evaluate((id) => window.startSignup(id), id);
  await page.waitForTimeout(1500);
  const s0 = await page.evaluate(() => ({ card: !!document.getElementById('jtCard'), opts: document.querySelectorAll('#jtSel option').length, me: (document.querySelector('#jtCard .jt-hcp') || {}).textContent, side: document.documentElement.scrollWidth <= innerWidth }));
  ok(s0.card && s0.opts === 3 && s0.me === '12' && s0.side, w + ' ' + mode + ': Join a team list (2 teams) and "You play to 12", no sideways scroll ' + JSON.stringify(s0));
  // pick a partner: his handicap shows beside his name, and the gap line
  await page.selectOption(pSel(0), 'mA'); await page.waitForTimeout(200);
  let s = await page.evaluate(() => ({ pick: [...document.querySelectorAll('.jt-pick')].map(x => x.textContent), gap: document.getElementById('jtGap').className + '|' + document.getElementById('jtGap').textContent }));
  ok(s.pick.length === 1 && /Alpha, Sam plays to\s*10/.test(s.pick[0]) && /ok/.test(s.gap) && /Gap 2 strokes/.test(s.gap), w + ' ' + mode + ': Alpha plays to 10 shows beside the pick, gap 2 ok ' + JSON.stringify(s));
  await page.selectOption(pSel(1), 'mB'); await page.waitForTimeout(200);
  s = await page.evaluate(() => document.getElementById('jtGap').className + '|' + document.getElementById('jtGap').textContent);
  ok(/ no\|/.test(s) && /Gap 10 strokes/.test(s) && /more than the 8-stroke limit/.test(s), w + ' ' + mode + ': 10 + 20 shows a 10-stroke gap in red: ' + s);
  await page.selectOption(pSel(1), 'mC'); await page.waitForTimeout(200);
  s = await page.evaluate(() => document.getElementById('jtGap').textContent);
  ok(/Plus \+2/.test(s) && /Gap 14 strokes/.test(s), w + ' ' + mode + ': plus handicap shown as +2, gap 14: ' + s);
  // join the pair Lyon / Chambers: one spot, so only me; partner spots hidden and cleared
  await page.selectOption('#jtSel', 't9'); await page.waitForTimeout(200);
  s = await page.evaluate((m) => ({ team: [...document.querySelectorAll('#jtTeam li')].map(x => x.textContent), hidden: [...document.querySelectorAll(m === 'open' ? '#app .op-slot' : '#app .jt-wrap')].filter(x => x.offsetParent === null).length, gap: document.getElementById('jtGap').textContent }), mode);
  ok(s.team.length === 2 && /Lyon, James\s*10/.test(s.team[0]) && s.hidden === 2 && /You 12 · Lyon 10 · Chambers 14/.test(s.gap) && /Gap 4/.test(s.gap), w + ' ' + mode + ': joining Lyon/Chambers lists them with handicaps, hides both partner spots, gap 4 ' + JSON.stringify(s));
  await page.click('#cmGo'); await page.waitForTimeout(800);
  let su = await page.evaluate(() => window.__su);
  ok(su && JSON.stringify(su[1]) === '[]' && su[4] && su[4].joinTeamId === 't9', w + ' ' + mode + ': sign-up sends the team and no partners ' + JSON.stringify(su && [su[1], su[4]]));
  // join Southern (2 spots): one partner spot left
  await page.evaluate((id) => { window.__su = null; window.startSignup(id); }, id); await page.waitForTimeout(1500);
  await page.selectOption('#jtSel', 't8'); await page.selectOption(pSel(0), 'mA'); await page.waitForTimeout(200);
  s = await page.evaluate((m) => ({ shown: [...document.querySelectorAll(m === 'open' ? '#app .op-slot' : '#app .jt-wrap')].filter(x => x.offsetParent !== null).length, gap: document.getElementById('jtGap').textContent }), mode);
  ok(s.shown === 1 && /You 12 · Southern 9 · Alpha 10/.test(s.gap) && /Gap 3/.test(s.gap), w + ' ' + mode + ': joining Southern leaves one partner spot ' + JSON.stringify(s));
  await page.click('#cmGo'); await page.waitForTimeout(800);
  su = await page.evaluate(() => window.__su);
  ok(su && JSON.stringify(su[1]) === '["mA"]' && su[4].joinTeamId === 't8', w + ' ' + mode + ': sends Southern\'s team and Alpha ' + JSON.stringify(su && [su[1], su[4]]));
  // own team: no joinTeamId
  await page.evaluate((id) => { window.__su = null; window.startSignup(id); }, id); await page.waitForTimeout(1500);
  await page.selectOption(pSel(0), 'mB'); await page.click('#cmGo'); await page.waitForTimeout(800);
  su = await page.evaluate(() => window.__su);
  ok(su && JSON.stringify(su[1]) === '["mB"]' && !(su[4] && su[4].joinTeamId), w + ' ' + mode + ': own team sends no team id');
  if (w === 390) { await page.evaluate((id) => window.startSignup(id), id); await page.waitForTimeout(1500); await page.selectOption('#jtSel', 't8'); await page.selectOption(pSel(0), 'mA'); await page.waitForTimeout(200); await page.screenshot({ path: '/tmp/w/join1-' + mode + '-390.png', fullPage: true }); }
  ok(!errs.length, w + ' ' + mode + ' no page errors ' + JSON.stringify(errs).slice(0, 200));
  await browser.close();
}
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
