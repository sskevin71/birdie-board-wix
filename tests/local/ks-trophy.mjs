// KS-007 checks the Trophy Case: the math and limits in src/backend/playerCalCore.js (total, to par, "T3 of 84", season numbers,
// her own entries only, never in the calendar feed) and the Trophy Case screens of the player page (block bbs-plyr1) at phone,
// tablet and laptop widths: add a result from a played event, read a scorecard (stubbed reader), edit, remove, Season, Summary
// (one printed page), refresh keeps the screen.
// usage: node tests/local/ks-trophy.mjs <ec.html made by codec.mjs dec src/public/eventCenterApp.js>
import { calView, applyCal, emptyCal, cleanCal, trophyView, finishText, seasonOf, icsFeed } from '../../src/backend/playerCalCore.js';
import { TOUR_LIBRARY } from '../../src/backend/tourLibrary.js';
import { open } from './harness.mjs';
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const T = '2026-12-13';
const err = f => { try { f(); return ''; } catch (e) { return e.message; } };

// The math.
let c = emptyCal();
c = applyCal(c, { add: { title: 'Fall Junior Classic', start: '2026-11-07', end: '2026-11-08', course: 'Cottonwood Creek Golf Course', city: 'Waco' } }, TOUR_LIBRARY, 1);
const played = c.added[0].id;
c = applyCal(c, { trophyAdd: { eventId: played, name: 'Fall Junior Classic', start: '2026-11-07', end: '2026-11-08', course: 'Cottonwood Creek Golf Course', par: 72, rounds: [74, 71], field: 84, finish: 'T3', honors: ['Top 5', 'Not an honor'], note: 'Birdie on 18 to tie for third.', link: 'https://example.org/lb' } }, TOUR_LIBRARY, 2);
c = applyCal(c, { trophyAdd: { name: 'Spring Open', start: '2026-03-14', par: 71, rounds: [70], field: 40, finish: '1', honors: ['Medalist'] } }, TOUR_LIBRARY, 3);
c = applyCal(c, { trophyAdd: { name: 'Summer Invitational', start: '2026-08-20', end: '2026-08-22', rounds: [78, 76, 80], finish: '12', field: 60 } }, TOUR_LIBRARY, 4);
let V = calView(c, TOUR_LIBRARY, T).trophy;
const fall = V.entries.find(r => r.name === 'Fall Junior Classic');
ok(fall.total === 145 && fall.toPar === 1 && fall.finishText === 'T3 of 84' && fall.honors.join() === 'Top 5', 'site works out total 145, +1 to par (2 x par 72), "T3 of 84"; unknown honors dropped');
ok(V.entries.find(r => r.name === 'Spring Open').finishText === 'Won (field of 40)' && V.entries.find(r => r.name === 'Spring Open').toPar === -1, 'a win reads "Won (field of 40)", 70 on par 71 is -1');
ok(V.entries.find(r => r.name === 'Summer Invitational').toPar === null, 'no par picked: to par left open (to confirm)');
ok(V.entries.map(r => r.name).join() === 'Fall Junior Classic,Summer Invitational,Spring Open', 'entries newest first');
ok(seasonOf('2026-08-01') === '2026–27' && seasonOf('2026-07-31') === '2025–26', 'seasons run August to July');
const s27 = V.seasons.find(s => s.season === '2026–27'), s26 = V.seasons.find(s => s.season === '2025–26');
ok(s27.events === 2 && s27.rounds === 5 && s27.strokeAvg === 75.8 && s27.lowRound === 71 && s27.best === 'T3' && s27.top10 === 1 && s27.wins === 0, '2026–27: 2 events, 5 rounds, stroke average 75.8, low 71, best T3, 1 top 10');
ok(s26.wins === 1 && s26.best === '1' && V.seasons[0].season === '2026–27', '2025–26: one win; newest season first');
ok(finishText({ finish: 'MC' }) === 'Missed cut' && finishText({ finish: 'WD', field: 30 }) === 'Withdrew', 'WD / DQ / MC read out');
ok(/already in your trophy case/.test(err(() => applyCal(c, { trophyAdd: { eventId: played, name: 'x', start: '2026-11-07' } }, TOUR_LIBRARY))), 'one entry per event');
ok(/between 50 and 160/.test(err(() => applyCal(c, { trophyAdd: { name: 'x', start: '2026-11-07', rounds: [200] } }, TOUR_LIBRARY))), 'a round score of 200 refused');
ok(/lower than the field size/.test(err(() => applyCal(c, { trophyAdd: { name: 'x', start: '2026-11-07', finish: '90', field: 84 } }, TOUR_LIBRARY))), 'finish 90 of 84 refused');
ok(/Pick a finish/.test(err(() => applyCal(c, { trophyAdd: { name: 'x', start: '2026-11-07', finish: 'first' } }, TOUR_LIBRARY))), 'a typed finish that is not on the list refused');
ok(/name/.test(err(() => applyCal(c, { trophyAdd: { start: '2026-11-07' } }, TOUR_LIBRARY))) && /first day/.test(err(() => applyCal(c, { trophyAdd: { name: 'x' } }, TOUR_LIBRARY))), 'name and first day needed');
c = applyCal(c, { trophyEdit: { id: fall.id, name: 'Fall Junior Classic', start: '2026-11-07', end: '2026-11-08', par: 72, rounds: [74, 70], field: 84, finish: '2', honors: [] } }, TOUR_LIBRARY);
V = trophyView(cleanCal(c).trophy);
ok(V.entries[0].total === 144 && V.entries[0].finishText === '2 of 84' && V.entries[0].eventId === played, 'edit keeps the event link and redoes the math');
ok(/gone/.test(err(() => applyCal(c, { trophyDel: 'nope' }, TOUR_LIBRARY))), 'remove only her own entries');
let full = emptyCal(); full.trophy = Array.from({ length: 120 }, (_, i) => ({ id: 't' + i, name: 'E' + i, start: '2026-01-01', rounds: [] }));
ok(/120 events/.test(err(() => applyCal(full, { trophyAdd: { name: 'one more', start: '2026-02-01' } }, TOUR_LIBRARY))), 'the trophy case holds 120 events');
ok(JSON.stringify(cleanCal(JSON.parse(JSON.stringify(c)))) === JSON.stringify(cleanCal(c)), 'entries survive saving and reading back');
c = applyCal(c, { in: 'tapps-1a-state-2027' }, TOUR_LIBRARY);
ok(!/Birdie on 18|Spring Open/.test(icsFeed(c, TOUR_LIBRARY, { now: Date.parse('2026-12-13T15:00:00Z'), name: 'Katie Schaefer' })), 'trophy entries never go into her calendar feed');
ok(applyCal(c, { tours: ['tapps'] }, TOUR_LIBRARY).trophy.length === 3, 'other saves keep her trophy case');

// The screens, answered by the same logic (code copied into the page mock).
const core = fs.readFileSync(path.join(here, '../../src/backend/playerCalCore.js'), 'utf8').replace(/^export /gm, '');
const extra = `
GROUPS.push({ id: 'cayti-shaffer', title: 'Cayti Shaffer', sub: '', kind: 'group', role: 'admin', logoUrl: null, next: null });
var __GP = GP; GP = function (orgId) {
  if (orgId === 'cayti-shaffer') return { org: { id: 'cayti-shaffer', title: 'Cayti Shaffer', type: 'individual golfer', kind: 'group', logoUrl: null }, role: 'admin', events: [], event: null, admins: [], viewerIsOwner: false };
  return __GP(orgId); };
MOCK.groupPage = function (orgId) { return GP(orgId); };
MOCK.myGroups = GROUPS;
var KSCORE = (function () {
${core}
return { emptyCal: emptyCal, calView: calView, applyCal: applyCal }; })();
var LIB = ${JSON.stringify(TOUR_LIBRARY)};
var KSC = KSCORE.applyCal(KSCORE.applyCal(KSCORE.emptyCal(), { tours: ['tapps'] }, LIB), { add: { title: 'Fall Junior Classic', start: '2026-11-07', end: '2026-11-08', course: 'Cottonwood Creek Golf Course', city: 'Waco' } }, LIB, 5);
KSC.in = KSC.in.filter(function (x) { return x !== KSC.added[0].id; }).concat('my-fall'); KSC.added[0].id = 'my-fall';
KSC = KSCORE.applyCal(KSC, { trophyAdd: { name: 'Spring Open', start: '2026-03-14', par: 71, rounds: [70], field: 40, finish: '1', honors: ['Medalist'] } }, LIB, 6);
window.__ksSaves = []; window.__reads = [];
MOCK.playerCalGet = function (org) { return KSCORE.calView(KSC, LIB, '${T}'); };
MOCK.playerCalSave = function (org, patch) { window.__ksSaves.push(patch); KSC = KSCORE.applyCal(KSC, patch, LIB, Date.now()); return KSCORE.calView(KSC, LIB, '${T}'); };
MOCK.playerTrophyRead = function (org, b64, mime) { window.__reads.push({ org: org, n: String(b64).length, mime: mime });
  return { holes: [4,5,3,4,4,5,4,3,4, 4,4,3,5,4,4,5,3,5], unsure: [7], total: 73, notes: [] }; };
MOCK.playerPrepCourse = function (org, id) { return { eventId: id, found: false, choices: [], ranking: [] }; };
MOCK.playerStatsMine = function () { return { summary: { rounds: 4, holes: 72, scoringAvg: 75.5, fairwaysPct: 64.3, girPct: 50, puttsPerRound: 31 }, trends: {} }; };`;
const mocks = path.join(os.tmpdir(), 'ks-trophy-mocks-' + process.pid + '.js');
fs.writeFileSync(mocks, fs.readFileSync(path.join(here, 'ec-mocks.js'), 'utf8') + extra);
const png = path.join(os.tmpdir(), 'ks-card-' + process.pid + '.png');
fs.writeFileSync(png, Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP8z8DAwMDAxMDAwMDAAAANHQEDasKb6QAAAABJRU5ErkJggg==', 'base64'));
const pane = page => page.evaluate(() => { const p = document.querySelector('#bbsPl .plp'); const btns = p ? [...p.querySelectorAll('button,a,input:not([type=file]),select')] : [];
  return { text: p ? p.textContent : '', side: document.documentElement.scrollWidth <= innerWidth, small: btns.filter(b => b.offsetParent && b.getBoundingClientRect().height < 43).map(b => b.textContent.trim() || b.id).slice(0, 3) }; });
const sv = async (page, sel, wait = 700) => { await page.click(sel); await page.waitForTimeout(wait); return pane(page); };
for (const w of [390, 768, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], mocks, w);
  await page.waitForTimeout(800);
  await page.evaluate(() => window.__bbsOpenGroup('cayti-shaffer')); await page.waitForTimeout(1300);
  let s = await sv(page, '#bbsPl [data-pt="tr"]', 1000);
  ok(/Entries/.test(s.text) && /Season/.test(s.text) && /Summary/.test(s.text) && !/Coming:/.test(s.text), w + ' Trophy Case opens with Entries · Season · Summary');
  ok(/Played: add your result/.test(s.text) && /Fall Junior Classic/.test(s.text) && /Spring Open/.test(s.text) && /Won \(field of 40\)/.test(s.text) && /Medalist/.test(s.text), w + ' played event offered; saved win shows with its honor');
  s = await sv(page, '#bbsPl [data-tradd]:not([data-tradd=""])', 800);
  ok(/Add a result/.test(s.text) && await page.inputValue('#trN') === 'Fall Junior Classic' && await page.inputValue('#trS') === '2026-11-07' && await page.inputValue('#trNr') === '2', w + ' form prefilled from the event: name, days, 2 rounds');
  await page.selectOption('#trP', '72'); await page.selectOption('#trR0', '74');
  // the camera button for round 2, then the photo
  await page.evaluate(() => { document.querySelector('#bbsPl [data-trcam="1"]').dispatchEvent(new MouseEvent('click')); });
  await page.setInputFiles('#trF', png); await page.waitForTimeout(1200); s = await pane(page);
  const rd = await page.evaluate(() => window.__reads.slice(-1)[0]);
  ok(rd && rd.org === 'cayti-shaffer' && rd.mime === 'image/jpeg' && rd.n > 20 && await page.inputValue('#trR1') === '73' && /Round 2 read: 73/.test(s.text) && /photo is not kept/.test(s.text), w + ' Read my scorecard: photo sent to the card reader, round 2 filled with 73 to check');
  await page.selectOption('#trFi', '3');
  s = await sv(page, '#bbsPl [data-trtie]', 500);
  await page.fill('#trFs', '84'); await page.dispatchEvent('#trFs', 'input');
  s = await sv(page, '#bbsPl [data-trhon="Top 5"]', 500);
  await page.fill('#trJ', 'Birdie on 18'); await page.dispatchEvent('#trJ', 'input');
  ok(!s.small.length, w + ' form: every control at least 44 px tall' + (s.small.length ? ': ' + s.small.join(' | ') : ''));
  ok(s.side, w + ' form: no sideways scroll');
  await page.reload(); await page.waitForTimeout(1500);
  await page.evaluate(() => window.__bbsOpenGroup('cayti-shaffer')); await page.waitForTimeout(1800); s = await pane(page);
  ok(/Add a result/.test(s.text) && await page.inputValue('#trJ') === 'Birdie on 18' && await page.inputValue('#trR1') === '73', w + ' refresh keeps the open form and what she picked');
  s = await sv(page, '#bbsPl [data-trsave]', 1000);
  const sp = await page.evaluate(() => window.__ksSaves.slice(-1)[0]);
  ok(sp.trophyAdd && sp.trophyAdd.finish === 'T3' && sp.trophyAdd.rounds.join() === '74,73' && sp.trophyAdd.field === 84 && sp.trophyAdd.par === 72 && sp.trophyAdd.honors.join() === 'Top 5' && sp.trophyAdd.eventId === 'my-fall', w + ' Save sends T3, 74 and 73, field 84, par 72, Top 5, the event id');
  ok(/Added to your trophy case/.test(s.text) && /T3 of 84 · 74 · 73 = 147 \(\+3\)/.test(s.text) && !/Played: add your result/.test(s.text), w + ' saved: "T3 of 84 · 74 · 73 = 147 (+3)", no longer waiting for a result');
  s = await sv(page, '#bbsPl [data-tred]', 700);
  ok(/Edit result/.test(s.text), w + ' Edit opens the form');
  await page.selectOption('#trR0', '72');
  s = await sv(page, '#bbsPl [data-trsave]', 1000);
  ok(/Result saved/.test(s.text) && /72 · 73 = 145 \(\+1\)/.test(s.text), w + ' edit saves and the site redoes the math');
  s = await sv(page, '#bbsPl [data-trv="sea"]', 700);
  ok(/2026–27 season/.test(s.text) && /2025–26 season/.test(s.text) && /Stroke average/.test(s.text) && /72\.5/.test(s.text) && /Best finish/.test(s.text) && /T3/.test(s.text), w + ' Season: per-season numbers worked out (stroke average 72.5, best T3)');
  ok(s.side, w + ' Season: no sideways scroll');
  s = await sv(page, '#bbsPl [data-trv="sum"]', 1200);
  ok(/Katie Schaefer/.test(s.text) && /Hardin-Simmons University/.test(s.text) && /2026–27 season/.test(s.text) && /Fall Junior Classic/.test(s.text) && /T3 of 84/.test(s.text) && /scoring average 75\.5/.test(s.text) && /Birdie Board Solutions/.test(s.text), w + ' Summary: name, college, season line, event table, stats headline');
  ok(s.side, w + ' Summary: no sideways scroll');
  await page.evaluate(() => document.body.classList.add('bbsTrP'));
  const pdf = await page.pdf({ format: 'Letter' });
  const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
  ok(pages === 1, w + ' Summary prints on one page (' + pages + ')');
  await page.evaluate(() => document.body.classList.remove('bbsTrP'));
  await page.reload(); await page.waitForTimeout(1500);
  await page.evaluate(() => window.__bbsOpenGroup('cayti-shaffer')); await page.waitForTimeout(1800); s = await pane(page);
  ok(/Print or save as PDF/.test(s.text), w + ' refresh keeps the Summary view');
  s = await sv(page, '#bbsPl [data-trv="ent"]', 600);
  s = await sv(page, '#bbsPl [data-trdel]', 500);
  ok(/Tap again to remove/.test(s.text), w + ' Remove asks for a second tap');
  s = await sv(page, '#bbsPl [data-trdel]', 900);
  ok(/Removed from your trophy case/.test(s.text) && /Played: add your result/.test(s.text), w + ' removed; the event waits for a result again');
  ok(!s.small.length, w + ' entries: every button at least 44 px tall' + (s.small.length ? ': ' + s.small.join(' | ') : ''));
  ok(!/\$\d|skins|side bet|scramble(?!d|ing)/i.test(s.text), w + ' no money, skins, side-bet or scramble-format words');
  ok(!errs.length, w + ' no script errors' + (errs.length ? ': ' + errs[0] : ''));
  await browser.close();
}
if (!bad) { fs.unlinkSync(mocks); fs.unlinkSync(png); }
console.log(bad ? 'FAIL: ' + bad + ' check(s)' : 'PASS: KS-007 trophy case');
process.exit(bad ? 1 : 0);
