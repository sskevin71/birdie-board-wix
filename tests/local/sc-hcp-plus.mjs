// Kevin, Dec 21 2026 (Test 2027 MGA Masters): "under the scorecards, we did the scoring, and then I posted the score, and then came back
// to the scorecards, and I see that Kurt Lilly is showed as a -2. It's not a -2, it's a +2." The /scorecards app (captureApp.js) with a
// plus 2 (stored -2), a scratch player and a 14: the tee-colored handicap chip must read +2 / 0 / 14 on the Scorecards list, on the
// Check the scores screen, after Post and after a page refresh, and the plus player's net must be his gross plus 2 (he gives 2 back on
// the two easiest holes). The ✏️ Handicap box shows +2 and sends a typed "+3" as typed (backend setEntryHandicap reads it as a plus 3).
//   node tests/local/sc-hcp-plus.mjs [shot-dir]     PASS / FAIL lines; phone, tablet and computer widths
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
import { open } from './harness.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const m = fs.readFileSync(path.join(here, '../../src/public/captureApp.js'), 'utf8').match(/export const \w+ = ("[\s\S]*");\s*$/);
const file = path.join(os.tmpdir(), 'sc-plus-app.html'); fs.writeFileSync(file, JSON.parse(m[1]));
const mocks = path.join(os.tmpdir(), 'sc-plus-mocks.js');
fs.writeFileSync(mocks, fs.readFileSync(path.join(here, 'cap-mocks.js'), 'utf8') + `
var __g0 = __groups;
__groups = function () { var G = __g0(); var p = G[0].players;
  p[0].name = 'Kurt Lilley'; p[0].hcp = -2; p[0].tee = 'Blue';
  p[1].name = 'Scratch Player'; p[1].hcp = 0; p[1].tee = 'Blue';
  p[2].name = 'Regular Player'; p[2].hcp = 14; p[2].tee = 'White';
  if (window.__kurtHcp != null) p[0].hcp = window.__kurtHcp;
  return G; };
var __ms = MOCK.setEntryHandicap; MOCK.setEntryHandicap = function (ev, id, v) { window.__setHcp = v; var n = String(v).trim(); n = /^\\+/.test(n) ? -Number(n.slice(1)) : Number(n); window.__kurtHcp = n; return { hcp: n }; };
`);
const PARS = [4,4,3,5,4,4,3,4,5,4,3,4,5,4,4,3,4,5];
let bad = 0; const ok = (c, msg) => { console.log((c ? 'ok   ' : 'FAIL ') + msg); if (!c) bad++; };
const shots = process.argv[2];
const rowOf = (page, name) => page.evaluate(n => { const r = [...document.querySelectorAll('.prow')].find(x => x.textContent.includes(n)); if (!r) return null; const c = r.querySelector('.hcp'); const t = r.querySelector('.topar'); return { chip: c ? c.textContent.trim() : null, topar: t ? t.textContent.trim() : '', all: r.textContent }; }, name);
const openG1 = async page => { await page.evaluate(() => { const g = [...document.querySelectorAll('.card.grp')].find(x => /Hole 1A/.test(x.textContent)); if (g && g.classList.contains('sc1-shut')) g.querySelector('h3').click(); }); await page.waitForTimeout(900); };
const noMinus = (page) => page.evaluate(() => [...document.querySelectorAll('.hcp')].filter(x => x.offsetParent !== null).map(x => x.textContent.trim()).filter(t => /^[-−]/.test(t)));
for (const w of [390, 768, 1280]) {
  const { browser, page, errs } = await open(file, mocks, w);
  page.setDefaultTimeout(8000); await page.waitForTimeout(2600);
  await openG1(page);
  let k = await rowOf(page, 'Kurt Lilley'), s = await rowOf(page, 'Scratch Player'), r = await rowOf(page, 'Regular Player');
  ok(k && k.chip === '+2', w + ' Scorecards list: Kurt Lilley chip reads +2 ' + JSON.stringify(k && k.chip));
  ok(s && s.chip === '0' && r && r.chip === '14', w + ' scratch reads 0 and a 14 reads 14 ' + JSON.stringify([s && s.chip, r && r.chip]));
  // net: holes in the sample are all played; gross to par g, net to par must be g + 2 for a plus 2
  const g = await page.evaluate(() => { const r = [...document.querySelectorAll('.prow')].find(x => x.textContent.includes('Kurt Lilley')); return r ? r.querySelector('.topar').textContent : ''; });
  const mm = g.match(/Gross ([E+\-−\d]+) · Net ([E+\-−\d]+)/); const v = t => t === 'E' ? 0 : Number(t.replace('−', '-'));
  ok(mm && v(mm[2]) === v(mm[1]) + 2, w + ' plus 2 nets his gross plus 2 (gives back 2): ' + g);
  const g2 = r && r.topar.match(/Gross ([E+\-−\d]+) · Net ([E+\-−\d]+)/);
  ok(g2 && v(g2[2]) === v(g2[1]) - 14, w + ' a 14 nets his gross minus 14: ' + (r && r.topar));
  ok(!(await noMinus(page)).length, w + ' no handicap chip on the list starts with a minus');
  if (shots && w === 390) await page.screenshot({ path: path.join(shots, 'sc-list-390.png') });
  // Type scores (the Check the scores screen), then Post: Kevin's flow
  await page.evaluate(() => { const g = [...document.querySelectorAll('.card.grp')].find(x => /Hole 1A/.test(x.textContent)); g.querySelector('[data-type]').click(); }); await page.waitForTimeout(900);
  const rv = await page.evaluate(() => [...document.querySelectorAll('#main .card')].filter(c => c.textContent.includes('Kurt Lilley')).map(c => { const h = c.querySelector('.hcp'); return h ? h.textContent.trim() : null; })[0]);
  ok(rv === '+2', w + ' Check the scores: Kurt Lilley chip reads +2 ' + JSON.stringify(rv));
  if (shots && w === 390) await page.screenshot({ path: path.join(shots, 'sc-check-390.png') });
  // ✏️ Handicap box: shows +2; typing +3 sends "+3"
  const hb = await page.evaluate(() => { const c = [...document.querySelectorAll('#main .card')].find(c => c.textContent.includes('Kurt Lilley')); const b = c && c.querySelector('[data-hc]'); if (!b) return null; b.click(); const i = document.getElementById('hcv'); return i ? i.value : null; });
  ok(hb === '+2', w + ' ✏️ Handicap box shows +2 ' + JSON.stringify(hb));
  if (hb !== null) { await page.fill('#hcv', '+3'); await page.click('#hcs'); await page.waitForTimeout(700);
    const sent = await page.evaluate(() => window.__setHcp);
    ok(sent === '+3', w + ' typed +3 is sent as "+3" (the backend reads it as a plus 3) ' + JSON.stringify(sent));
    const rv3 = await page.evaluate(() => [...document.querySelectorAll('#main .card')].filter(c => c.textContent.includes('Kurt Lilley')).map(c => c.querySelector('.hcp').textContent.trim())[0]);
    ok(rv3 === '+3', w + ' after saving, the chip reads +3 ' + JSON.stringify(rv3)); }
  await page.click('#post'); await page.waitForTimeout(1500);
  await openG1(page);
  k = await rowOf(page, 'Kurt Lilley');
  ok(k && /^\+\d$/.test(k.chip), w + ' after Post, back on Scorecards: Kurt Lilley chip reads ' + JSON.stringify(k && k.chip));
  ok(!(await noMinus(page)).length, w + ' after Post: no handicap chip starts with a minus');
  // refresh
  await page.evaluate(() => { window.__kurtHcp = null; }); await page.reload(); await page.waitForTimeout(2600); await openG1(page);
  k = await rowOf(page, 'Kurt Lilley');
  ok(k && k.chip === '+2', w + ' after a refresh: Kurt Lilley chip reads +2 ' + JSON.stringify(k && k.chip));
  ok(!errs.length, w + ' no page errors ' + JSON.stringify(errs.slice(0, 3)));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
