// "Which score is right?" on the phone (Kevin, Dec 29 2026: "Same hole with different scores: show both scores and ask which is right").
// Sample data only. Checks /scorecards (hole by hole and the card check screen) and /board (typed scores, flights) at phone and
// desktop width: both scores show, the pick is sent back, scores left alone are marked as such, and a refused save says why.
// usage: node tests/local/two-phones-screens.mjs <cap.html> <board.html> [screenshot folder]
import { open } from './harness.mjs';
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), [capFile, boardFile, shots] = process.argv.slice(2);
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const mocks = path.join(os.tmpdir(), 'two-phones-mocks.js');
const TWO = (fmt, extra) => { fs.writeFileSync(mocks, fs.readFileSync(path.join(here, 'cap-mocks.js'), 'utf8') + `
window.__CAPV = { groups: 6 };
var __hi = MOCK.holesInfo; MOCK.holesInfo = function () { var d = __hi.apply(null, arguments); d.event.format = '${fmt}'; return d; };
MOCK.holesSave = function (ev, day, hole, rows) { var S = window.__holes = window.__holes || []; S.push({ hole: hole, rows: JSON.parse(JSON.stringify(rows)) });
  if (window.__fail) throw new Error('That did not save. Check your signal, then tap Save again.');
  var now = {}, c = []; var off = [];
  rows.forEach(function (r, i) { var h = Array(18).fill(null); if (S.length === 1 && i === 0 && r.score !== '') { h[hole - 1] = 5; c.push({ key: r.key, name: 'Sam Cole', hole: hole, theirs: 5, mine: r.score, by: 'Pat Sample' }); } else h[hole - 1] = r.score === '' ? null : r.score; now[r.key] = h; });
  if (window.__off) off = [{ key: rows[1].key, name: 'Dan Dunn', status: 'WD' }];
  return { ok: true, saved: rows.length, conflicts: c, off: off, now: now }; };
MOCK.captureSave = function (ev, key, rows) { var S = window.__cards = window.__cards || []; S.push(JSON.parse(JSON.stringify(rows))); return { ok: true, saved: rows.length, off: [], conflicts: S.length === 1 ? [{ key: rows[0].entryId, name: 'Sam Cole', hole: 5, theirs: 7, mine: rows[0].holes[4], by: 'Pat Sample' }, { key: rows[1].entryId, name: 'Dan Dunn', hole: 11, theirs: 3, mine: rows[1].holes[10], by: 'Lee Tester' }] : [] }; };
${extra || ''}`); return mocks; };
const fits = p => p.evaluate(() => { const b = document.querySelector('#bbsClash .cl-box').getBoundingClientRect(); return document.documentElement.scrollWidth <= innerWidth + 1 && b.left >= 0 && b.right <= innerWidth + 1; });
const small = p => p.evaluate(() => [...document.querySelectorAll('#bbsClash *')].filter(x => x.children.length === 0 && x.textContent.trim() && parseFloat(getComputedStyle(x).fontSize) < 16).length);
const holes = async p => { for (let i = 0; i < 12; i++) { await p.click('#tHoles'); try { await p.waitForSelector('#bbsHH [data-g]', { timeout: 1500 }); break; } catch (e) { /* the page was still loading: tap again */ } } await p.waitForTimeout(300); };
const pic = (p, n) => (shots ? p.screenshot({ path: path.join(shots, n + '.png') }) : null);
for (const w of [390, 1280]) {
  // hole by hole
  let { browser, page, errs } = await open(capFile, TWO('Individual stroke play'), w); page.setDefaultTimeout(8000); await page.waitForTimeout(1500);
  await page.evaluate(() => postMessage({ type: 'bbs-brand', brand: { id: 'sterling-mga', title: 'Sterling MGA' } }, '*')); await page.waitForTimeout(500); // as a Sterling MGA event shows it: no site name on top (Kevin, Dec 21 2026)
  ok(await page.evaluate(() => ![...document.querySelectorAll('.top .brand,.top .tag')].some(x => x.offsetParent && /Birdie Board|Higher Game/i.test(x.textContent))), w + ' no Birdie Board Solutions name at the top on an MGA event');
  await holes(page); await page.click('#bbsHH [data-g="5"]'); await page.waitForTimeout(700);
  const n = await page.evaluate(() => document.querySelectorAll('#bbsHH [data-sc="1"]').length);
  await page.click('#bbsHH [data-sc="1"][data-r="0"]'); await page.waitForTimeout(200); await page.click('#hhSave'); await page.waitForTimeout(400);
  if (await page.$('#hhWY')) { await page.click('#hhWY'); await page.waitForTimeout(500); }
  let s = await page.evaluate(() => ({ t: (document.getElementById('bbsClash') || {}).innerText || '', go: (document.querySelector('#bbsClash .cl-go') || {}).disabled, first: window.__holes[0] }));
  ok(/Two different scores/.test(s.t) && /Sam Cole/.test(s.t) && s.t.includes('Hole ' + s.first.hole) && /5\s*From Pat Sample/.test(s.t) && new RegExp(s.first.rows[0].score + '\\s*Yours').test(s.t) && s.go === true, w + ' hole by hole: both scores are shown side by side, with who saved the other one');
  ok(s.first.rows.length === n && s.first.rows.every(r => 'was' in r) && s.first.rows.slice(1).every(r => r.score === '' && r.was === '' && !('stats' in r)), w + ' players left blank go as not touched');
  ok(await fits(page) && !(await small(page)), w + ' the question fits the screen, no fine print');
  await pic(page, 'which-score-hole-' + w);
  await page.click('#bbsClash [data-w="mine"]'); await page.waitForTimeout(150); await pic(page, 'which-score-picked-' + w); await page.click('#bbsClash .cl-go'); await page.waitForTimeout(500);
  s = await page.evaluate(() => ({ open: !!document.getElementById('bbsClash'), second: window.__holes[1], hole: (document.querySelector('#bbsHH .hhhole b') || {}).textContent }));
  ok(!s.open && s.second && s.second.rows.length === 1 && s.second.rows[0].score !== 5 && s.second.rows[0].was === 5 && s.hole === 'Hole ' + (s.second.hole + 1), w + ' picking yours sends it again as the right one and goes on to the next hole');
  // a player marked W/D meanwhile, and a save that does not go through
  await page.evaluate(() => { window.__off = 1; }); await page.click('#bbsHH [data-sc="1"][data-r="0"]'); await page.click('#hhSave'); await page.waitForTimeout(300); if (await page.$('#hhWY')) await page.click('#hhWY'); await page.waitForTimeout(500);
  s = await page.evaluate(() => (document.getElementById('bbsClash') || {}).innerText || ''); ok(/Dan Dunn is marked W\/D/.test(s) && /kept, but they do not count/.test(s), w + ' the scorer is told a player was marked W/D'); await pic(page, 'marked-wd-' + w);
  await page.click('#bbsClash .cl-go'); await page.waitForTimeout(400);
  await page.evaluate(() => { window.__off = 0; window.__fail = 1; }); await page.click('#bbsHH [data-sc="1"][data-r="0"]'); await page.click('#hhSave'); await page.waitForTimeout(300); if (await page.$('#hhWY')) await page.click('#hhWY'); await page.waitForTimeout(500);
  s = await page.evaluate(() => ({ t: document.getElementById('bbsHH').innerText, v: (document.querySelector('#bbsHH .hhval') || {}).textContent })); ok(/was not saved/.test(s.t) && /Check your signal/.test(s.t) && s.v !== '–', w + ' a save that fails says so and keeps the number on the screen');
  ok(!errs.length, w + ' hole by hole: no page errors ' + errs.join(';')); await browser.close();
  // picking the other person's score
  ({ browser, page, errs } = await open(capFile, TWO('2-Man Modified Pinehurst'), w)); page.setDefaultTimeout(8000); await page.waitForTimeout(1500);
  await holes(page); ok(await page.evaluate(() => !document.getElementById('hhTeam').checked), w + ' Modified Pinehurst starts on a score for each partner, not one team score');
  await page.click('#bbsHH [data-g="5"]'); await page.waitForTimeout(700); await page.click('#bbsHH [data-sc="1"][data-r="0"]'); await page.click('#hhSave'); await page.waitForTimeout(300); if (await page.$('#hhWY')) await page.click('#hhWY'); await page.waitForTimeout(500);
  await page.click('#bbsClash [data-w="theirs"]'); await page.click('#bbsClash .cl-go'); await page.waitForTimeout(400); await page.click('#hhPrev'); await page.waitForTimeout(400);
  s = await page.evaluate(() => ({ n: window.__holes.length, v: document.querySelector('#bbsHH .hhval').textContent })); ok(s.n === 1 && s.v === '5', w + ' picking the other score keeps it and shows it here too'); await browser.close();
  // a scramble still starts on one team score
  ({ browser, page, errs } = await open(capFile, TWO('2-man scramble'), w)); await page.waitForTimeout(1500); await holes(page); ok(await page.evaluate(() => document.getElementById('hhTeam').checked), w + ' a scramble still starts on one team score'); await browser.close();
  // the card check screen
  ({ browser, page, errs } = await open(capFile, TWO('Individual stroke play'), w)); page.setDefaultTimeout(8000); await page.waitForTimeout(1500);
  await page.evaluate(() => document.querySelector('[data-type="0"]').click()); await page.waitForTimeout(700); await page.evaluate(() => document.getElementById('post').click()); await page.waitForTimeout(600);
  s = await page.evaluate(() => ({ t: (document.getElementById('bbsClash') || {}).innerText || '', first: window.__cards[0] }));
  ok(/Two scores for 2 holes/.test(s.t) && /Hole 5/.test(s.t) && /Hole 11/.test(s.t) && s.first.every(r => Array.isArray(r.was) && r.wasStatus), w + ' a posted card: two holes in question are asked about together'); ok(await fits(page) && !(await small(page)), w + ' it fits the screen'); await pic(page, 'which-score-card-' + w);
  await page.click('#bbsClash [data-i="0"][data-w="theirs"]'); ok(await page.evaluate(() => document.querySelector('#bbsClash .cl-go').disabled), w + ' Save waits until both are picked'); await page.click('#bbsClash [data-i="1"][data-w="mine"]'); await page.click('#bbsClash .cl-go'); await page.waitForTimeout(700);
  s = await page.evaluate(() => ({ c: window.__cards, open: !!document.getElementById('bbsClash') })); ok(s.c.length === 2 && !s.open && s.c[1][0].holes[4] === 7 && s.c[1][0].was[4] === 7 && s.c[1][1].was[10] === 3 && s.c[1][1].holes[10] === s.c[0][1].holes[10], w + ' the picks are saved'); ok(!errs.length, w + ' card screen: no page errors ' + errs.join(';')); await browser.close();
  // the board: typed scores, and flights that did not save
  ({ browser, page, errs } = await open(boardFile, path.join(here, 'board-mocks.js'), w)); page.setDefaultTimeout(8000);
  await page.evaluate(() => { const base = call; window.__s = []; const two = [{ entryId: 'e1', flight: 1, names: ['Able, Sam', 'Baker, Sam'], handicap: 1, status: 'entered', gross: 80, net: 79 }, { entryId: 'e3', flight: 1, names: ['Cole, Sam', 'Dunn, Sam'], handicap: 4, status: 'entered', gross: 82, net: 78 }];
    const f = async function (fn, ev, rows) { if (fn === 'boardScores') return two; if (fn === 'boardSaveScores') { window.__s.push(rows); return window.__s.length === 1 ? { saved: 1, conflicts: [{ entryId: 'e3', day: 1, name: 'Cole / Dunn', theirs: 84, mine: 81, by: 'Lee Tester' }] } : { saved: rows.length, conflicts: [] }; } if (fn === 'boardSaveFlights') throw new Error('The flights did not save, so nothing changed. The old flights are still there. Tap Save again.'); return base.apply(this, arguments); };
    for (const k in base) f[k] = base[k]; call = f; window.call = f; });
  await page.evaluate(() => go('scores')); await page.waitForTimeout(2500); await page.evaluate(() => { document.querySelector('#app input[data-g="e3"]').value = '81'; }); await page.evaluate(() => { saveScores(); }); await page.waitForTimeout(700);
  s = await page.evaluate(() => ({ t: (document.getElementById('bbsClash') || {}).innerText || '', first: window.__s[0] })); ok(/Cole \/ Dunn/.test(s.t) && /Gross/.test(s.t) && /84/.test(s.t) && /81/.test(s.t) && s.first.find(r => r.entryId === 'e1').was === '80' && s.first.find(r => r.entryId === 'e3').was === '82', w + ' /board typed scores: two corrections of one team are asked about'); ok(await fits(page) && !(await small(page)), w + ' /board: it fits the screen'); await pic(page, 'which-score-board-' + w);
  await page.click('#bbsClash [data-w="mine"]'); await page.click('#bbsClash .cl-go'); await page.waitForTimeout(2500); s = await page.evaluate(() => ({ s: window.__s, m: (document.getElementById('msg') || {}).textContent })); ok(s.s.length === 2 && s.s[1].length === 1 && s.s[1][0].gross === 81 && s.s[1][0].was === 84 && /2 scores saved/.test(s.m), w + ' /board: the pick is saved (' + s.m + ')');
  await page.evaluate(() => go('flights').then(() => suggest())); await page.waitForTimeout(2500); await page.evaluate(() => saveFl(false)); await page.waitForTimeout(500); s = await page.evaluate(() => (document.getElementById('msg') || {}).textContent || ''); ok(/Not saved: The flights did not save, so nothing changed/.test(s), w + ' /board: flights that did not save say so'); ok(!errs.length, w + ' /board: no page errors ' + errs.join(';')); await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'PASS which score is right'); process.exit(bad ? 1 : 0);
