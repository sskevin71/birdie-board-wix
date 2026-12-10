// KS-003 checks the stats round roll-up (src/backend/statsRollup.js) on a known round, every figure worked out by hand below,
// and the My Stats tab of the player page (block bbs-plyr1) and the extra stat taps on the hole-by-hole screen (captureApp bbs-holes).
// usage: node tests/local/ks-stats.mjs <ec.html made by codec.mjs dec src/public/eventCenterApp.js>
// All sample data is made up.
import { rollUp, trends } from '../../src/backend/statsRollup.js';
import { open } from './harness.mjs';
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };

// One nine, played twice (holes 1-9 and 10-18). par, score, stats:
// 1 par4 4 putts2 FW hit, approach green         -> GIR (4-2=2)
// 2 par4 5 putts2 tee left, approach short       -> missed green, no scramble
// 3 par3 3 putts1 approach left, up and down yes -> missed green (3-1=2), scrambled
// 4 par5 5 putts2 FW hit, approach green         -> GIR (5-2=3)
// 5 par4 6 putts3 tee OB, 2 penalty strokes      -> missed green (putts win over the tap), 3-putt, no scramble
// 6 par4 4 putts1 tee bunker R, approach bunker, sand save yes -> missed green, scrambled, sand save made
// 7 par3 2 putts1 approach green                 -> GIR (2-1=1)
// 8 par4 5 putts2 tee right, approach long, sand save no -> missed green, no scramble, sand save missed
// 9 par5 5 putts2 FW hit, approach green         -> GIR
// Nine: 39 strokes, 16 putts. Round: 78 (+6 on par 72), 32 putts.
// Fairways 3 of 7 a nine -> 6 of 14 = 42.9%.  GIR 4 of 9 -> 8 of 18 = 44.4%.  Scrambling 2 of 5 -> 4 of 10 = 40%.
// Sand saves 1 of 2 -> 2 of 4 = 50%.  Putts per GIR (2+2+1+2)/4 = 1.75.  3-putts 2.  Penalty strokes 4.
// Par 3s (3+2)/2 = 2.50.  Par 4s (4+5+6+4+5)/5 = 4.80.  Par 5s 5.00.  Tee misses: left 2, right 4 (2 right + 2 bunker R): right.
const N = [[4, 4, { putts: 2, fw: 'hit', app: 'green' }], [4, 5, { putts: 2, fw: 'left', app: 'short' }], [3, 3, { putts: 1, app: 'left', ud: true }],
  [5, 5, { putts: 2, fw: 'hit', app: 'green' }], [4, 6, { putts: 3, fw: 'ob', pen: 2, app: 'green' }], [4, 4, { putts: 1, fw: 'br', app: 'bunker', ss: true }],
  [3, 2, { putts: 1, app: 'green', fpl: '3-6' }], [4, 5, { putts: 2, fw: 'right', app: 'long', ss: false }], [5, 5, { putts: 2, fw: 'hit', app: 'green', fpl: '10-20' }]];
const R18 = N.concat(N);
const r1 = { id: 'r1', date: '2026-12-05T12:00:00Z', title: 'Sample Junior Invitational', course: 'Sample Hills GC', pars: R18.map(x => x[0]), holes: R18.map(x => x[1]), stats: R18.map(x => x[2]) };
const x = rollUp([r1]);
ok(x.rounds === 1 && x.rounds18 === 1 && x.holes === 18, 'one full round of 18 holes');
ok(x.scoringAvg === 78 && x.toParAvg === 6, 'scoring average 78, +6 to par (' + x.scoringAvg + ', ' + x.toParAvg + ')');
ok(x.fairwaysPct === 42.9 && x.fairways.join() === '6,14', 'fairways hit 6 of 14 = 42.9% (' + x.fairwaysPct + ')');
ok(x.girPct === 44.4 && x.gir.join() === '8,18', 'greens in regulation 8 of 18 = 44.4% (' + x.girPct + ')');
ok(x.scramblingPct === 40 && x.scrambling.join() === '4,10', 'scrambling 4 of 10 = 40% (' + x.scramblingPct + ')');
ok(x.sandSavePct === 50 && x.sandSaves.join() === '2,4', 'sand saves 2 of 4 = 50% (' + x.sandSavePct + ')');
ok(x.puttsPerRound === 32 && x.puttsPerGir === 1.75, 'putts 32 a round, 1.75 per green hit (' + x.puttsPerRound + ', ' + x.puttsPerGir + ')');
ok(x.threePutts === 2 && x.penalties === 4, '2 three-putts, 4 penalty strokes');
ok(x.par3Avg === 2.5 && x.par4Avg === 4.8 && x.par5Avg === 5, 'par 3 / 4 / 5 averages 2.50 / 4.80 / 5.00');
ok(x.teeMiss.left === 2 && x.teeMiss.right === 4 && x.teeMiss.side === 'right' && x.teeMiss.ob === 2 && x.teeMiss.bunker === 2, 'tee misses: 2 left, 4 right (miss right), 2 OB, 2 bunker');
ok(x.approachMiss.short === 2 && x.approachMiss.long === 2 && x.approachMiss.left === 2 && x.approachMiss.bunker === 2, 'approach misses 2 short, 2 long, 2 left, 2 bunker');
ok(x.firstPutt['3-6'] === 2 && x.firstPutt['10-20'] === 2, 'first-putt lengths counted');
// A second, 9-hole round on another course a month earlier: counted in the stats, not in the scoring average.
const r2 = { id: 'r2', date: '2026-11-08T12:00:00Z', title: 'Practice nine', course: 'Sample Muni', pars: R18.map(x => x[0]), holes: N.map(x => x[1]).concat(Array(9).fill(null)), stats: N.map(x => x[2]) };
const y = rollUp([r1, r2]);
ok(y.rounds === 2 && y.rounds18 === 1 && y.scoringAvg === 78 && y.holes === 27, 'a 9-hole round adds 9 holes but stays out of the scoring average');
ok(y.puttsPerRound === 32 && y.fairways.join() === '9,21', 'putts per 18 and fairways include the nine (32, 9 of 21)');
ok(rollUp([{ holes: Array(18).fill(null) }]).rounds === 0 && rollUp([]).fairwaysPct === null, 'a round with no scores counts for nothing; no rounds = no numbers');
const t = trends([r1, r2]);
ok(t.byMonth.map(m => m.key).join() === '2026-12,2026-11' && t.byCourse.length === 2 && t.byEvent.length === 2, 'trends by month (newest first), by course and by event');
const noPars = rollUp([{ ...r1, pars: null }]);
ok(noPars.girPct === 55.6 && noPars.toParAvg === null && noPars.par4Avg === null, 'no hole pars on file: greens come from the approach tap (Green on 5 of 9 = 10 of 18, 55.6%), no to-par or par averages');

// My Stats on the player page (sample answer = the real roll-up of the two rounds above).
const ans = JSON.stringify({ summary: y, trends: t });
const extra = `
GROUPS.push({ id: 'cayti-shaffer', title: 'Cayti Shaffer', sub: '', kind: 'group', role: 'admin', logoUrl: null, next: null });
var __GP = GP; GP = function (orgId) {
  if (orgId === 'cayti-shaffer') return { org: { id: 'cayti-shaffer', title: 'Cayti Shaffer', type: 'individual golfer', kind: 'group', logoUrl: null }, role: 'admin', events: [], event: null, admins: [], viewerIsOwner: false };
  return __GP(orgId); };
MOCK.groupPage = function (orgId) { return GP(orgId); };
MOCK.myGroups = GROUPS;
var __KSN = 0; MOCK.playerStatsMine = function () { __KSN++; return window.__ksEmpty ? { summary: { rounds: 0 }, trends: {} } : ${ans}; };`;
const mocks = path.join(os.tmpdir(), 'ks-st-mocks-' + process.pid + '.js');
fs.writeFileSync(mocks, fs.readFileSync(path.join(here, 'ec-mocks.js'), 'utf8') + extra);
const pane = page => page.evaluate(() => { const c = document.getElementById('bbsPl'); const p = c && c.querySelector('.plp');
  return { text: p ? p.textContent : '', side: document.documentElement.scrollWidth <= innerWidth, tiles: c ? c.querySelectorAll('.pst').length : 0 }; });
for (const w of [390, 768, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], mocks, w);
  await page.waitForTimeout(800);
  await page.evaluate(() => window.__bbsOpenGroup('cayti-shaffer')); await page.waitForTimeout(1300);
  await page.click('#bbsPl [data-pt="st"]'); await page.waitForTimeout(1200);
  let s = await pane(page);
  ok(s.tiles === 12 && /42\.9%/.test(s.text) && /44\.4%/.test(s.text) && /Scrambling/.test(s.text) && /Sand saves/.test(s.text), w + ' My Stats shows 12 number tiles (fairways 42.9%, greens 44.4%, ...)');
  ok(/78/.test(s.text) && /Putts per GIR/.test(s.text) && /1\.75/.test(s.text) && /Par 4 average/.test(s.text), w + ' scoring average, putts per GIR and par averages shown');
  ok(/Tee shots miss right more often/.test(s.text) && /Approaches miss/.test(s.text), w + ' miss tendencies in words');
  ok(/Start a stats round/.test(s.text), w + ' a Start a stats round button');
  ok(s.side, w + ' no sideways scroll on Numbers');
  await page.click('#bbsPl [data-sv="tr"]'); await page.waitForTimeout(600); s = await pane(page);
  ok(/By month/.test(s.text) && /Dec 2026/.test(s.text) && /By course/.test(s.text) && /Sample Muni/.test(s.text) && /By event/.test(s.text), w + ' Trends: by month, course and event');
  ok(s.side, w + ' no sideways scroll on Trends');
  await page.click('#bbsPl [data-sv="rd"]'); await page.waitForTimeout(600); s = await pane(page);
  ok(/Sample Junior Invitational/.test(s.text) && /78 \(\+6\)/.test(s.text) && /Practice nine/.test(s.text) && /9 holes/.test(s.text), w + ' Rounds list: 78 (+6) and the 9-hole round');
  await page.click('#bbsPl [data-go="round"]'); await page.waitForTimeout(400);
  ok(await page.evaluate(() => window.__msgs.includes('playRound')), w + ' Start a stats round opens Play a round now');
  await page.evaluate(() => { window.__ksEmpty = true; }); await page.click('#bbsPl [data-pt="st"]'); await page.waitForTimeout(400); await page.click('#bbsPl [data-pt="st"]'); await page.waitForTimeout(1200); s = await pane(page);
  ok(/No stats rounds yet/.test(s.text) && /Start a stats round/.test(s.text), w + ' with no rounds yet: says so and how to start');
  ok(!/\$\d|skins|side bet|scramble(?!d|ing)/i.test(s.text), w + ' no money, skins, side-bet or scramble-format words');
  ok(!errs.length, w + ' no script errors' + (errs.length ? ': ' + errs[0] : ''));
  await browser.close();
}
fs.unlinkSync(mocks);

// The hole-by-hole screen (captureApp, block bbs-holes) with "Everything" on: the extra taps show and are saved with the hole.
{
  const m = fs.readFileSync(path.join(here, '../../src/public/captureApp.js'), 'utf8').match(/export const \w+ = ("[\s\S]*");\s*$/);
  const file = path.join(os.tmpdir(), 'ks-sc-app-' + process.pid + '.html'); fs.writeFileSync(file, JSON.parse(m[1]));
  for (const w of [390, 1280]) {
    const { browser, page, errs } = await open(file, path.join(here, 'cap-mocks.js'), w);
    await page.waitForTimeout(2600);
    await page.click('#tHoles'); await page.waitForTimeout(1500);
    await page.fill('#bbsHH .sc1-hc .sc1-bar input', 'hole 8b'); await page.waitForTimeout(300);
    await page.click('#bbsHH .hhg[data-g]:not(.sc1-hid)'); await page.waitForTimeout(1200);
    const look = () => page.evaluate(() => { const c = document.getElementById('bbsHH'); const par = (c.querySelector('.hhhole') || {}).textContent || '';
      return { par, fw: [...c.querySelectorAll('[data-fw]')].map(b => b.getAttribute('data-fw')), ap: c.querySelectorAll('[data-ap]').length, yn: c.querySelectorAll('[data-yn]').length, fpl: c.querySelectorAll('select[data-fpl]').length, side: document.documentElement.scrollWidth <= innerWidth + 1 }; });
    let s = await look();
    // step to a par 4 or 5 so the tee shot row shows
    for (let n = 0; n < 6 && !s.fw.length; n++) { await page.click('#hhNext'); await page.waitForTimeout(500); s = await look(); }
    ok(s.fw.slice(0, 7).join() === 'hit,left,right,bl,br,pen,ob', w + ' tee shot: Fairway, Left, Right, Bunker L, Bunker R, Penalty, OB (' + s.par + ')');
    ok(s.ap >= 6 && s.yn >= 4 && s.fpl >= 1, w + ' approach (6 choices), up and down / sand save (Yes, No) and a first-putt drop-down for each player');
    ok(s.side, w + ' hole screen: no sideways scroll');
    await page.click('#bbsHH [data-ap="short"] >> nth=0'); await page.waitForTimeout(300);
    await page.click('#bbsHH [data-yn="ud"][data-v="1"] >> nth=0'); await page.waitForTimeout(300);
    await page.click('#bbsHH [data-fw="ob"] >> nth=0'); await page.waitForTimeout(300);
    await page.selectOption('#bbsHH select[data-fpl] >> nth=0', '6-10'); await page.waitForTimeout(200);
    ok(await page.evaluate(() => !!document.querySelector('#bbsHH [data-ap="short"].on') && !!document.querySelector('#bbsHH [data-yn="ud"][data-v="1"].on')), w + ' taps light up');
    await page.click('#hhNext'); await page.waitForTimeout(1200);
    const saved = await page.evaluate(() => (window.__holes || []).map(h => h.rows).flat().map(r => r.stats).filter(Boolean));
    ok(saved.some(x => x.app === 'short' && x.ud === true && x.fw === 'ob' && x.fpl === '6-10'), w + ' saved with the hole: approach short, up and down yes, tee OB, first putt 6-10 ft');
    ok(!errs.length, w + ' hole screen: no script errors' + (errs.length ? ': ' + errs[0] : ''));
    await browser.close();
  }
  fs.unlinkSync(file);
}
console.log(bad ? 'FAIL: ' + bad + ' check(s)' : 'PASS: KS-003 stats round roll-up and My Stats');
process.exit(bad ? 1 : 0);
