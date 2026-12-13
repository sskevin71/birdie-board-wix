// KS-006 checks the event prep card: the logic in src/backend/playerCalCore.js (course matching, tee parsing, ranking value,
// her private notes, checklist and packing list, limits) and the Prep card screen of the player page (block bbs-plyr1)
// at phone, tablet and laptop widths, with the page's calls answered by the same logic and made-up course rows.
// usage: node tests/local/ks-prep.mjs <ec.html made by codec.mjs dec src/public/eventCenterApp.js>
import { calView, applyCal, emptyCal, cleanCal, matchCourses, courseSearchText, parseTees, rankingValue, DEFAULT_PACK, icsFeed } from '../../src/backend/playerCalCore.js';
import { TOUR_LIBRARY } from '../../src/backend/tourLibrary.js';
import { open } from './harness.mjs';
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const T = '2026-12-13';

// Course library rows as the live library has them (made-up ids; tee lines in the library's own format).
const ROWS = [
  { id: 'cc-waco', name: 'Cottonwood Creek Golf Course', club: 'Cottonwood Creek Golf Course', city: 'Waco', par: 72, tees: parseTees('Gold 7,143 yds · M 74.2/125 | Blue 6,606 yds · M 71.7/123 | Red 5,716 yds · W 73.4/123', 72) },
  { id: 'cc-harl', name: 'Cottonwood Creek Golf Course', club: 'Cottonwood Creek Golf Course (Cottonwood Creek Country Club)', city: 'Harlingen', par: 27, tees: [] },
  { id: 'dac-gold', name: 'Dallas Athletic Club - Gold Course', club: 'Dallas Athletic Club', city: 'Dallas (Mesquite area)', par: 72, tees: parseTees('Black · M 75.1/142 | White (W) · W 75.6/139', 72) },
  { id: 'dac-blue', name: 'Dallas Athletic Club - Blue Course', club: 'Dallas Athletic Club', city: 'Dallas (Mesquite area)', par: 72, tees: [] }
];
ok(courseSearchText('Cottonwood Creek Golf Course') === 'Cottonwood Creek' && courseSearchText('The Club at Sample Hills') === 'Sample Hills', 'course looked up by its own words, not "golf course" or "club"');
ok(matchCourses('Cottonwood Creek Golf Course', 'Waco', ROWS).map(r => r.id).join() === 'cc-waco', 'TAPPS state course: Cottonwood Creek in Waco, not the Harlingen one');
ok(matchCourses('Dallas Athletic Club', 'Dallas', ROWS).length === 2, 'Dallas Athletic Club: both courses offered (the tour does not say which)');
ok(matchCourses('Nowhere Links', 'Waco', ROWS).length === 0 && matchCourses('', '', ROWS).length === 0, 'no match, no course');
const tees = parseTees('Black 6,977 yds · M 73.7/134 · W 81/143 | Gold · M 73.9/139 | Championship 7,099 yds', 71);
ok(tees.length === 3 && tees[0].yards === 6977 && tees[0].women.rating === 81 && tees[0].women.slope === 143 && tees[0].men.slope === 134 && tees[1].yards === null && tees[2].men === null && tees[0].par === 71, 'tee lines read: yards, women\'s and men\'s rating / slope, par');
const tapps = TOUR_LIBRARY.events.find(e => e.id === 'tapps-1a-state-2027');
ok(/2 days, so 36 holes or more: counts/.test(rankingValue(tapps).map(r => r.v).join()), 'TAPPS state (2 days) counts toward the Junior Golf Scoreboard');
ok(rankingValue({ tour: 'ajga', start: '2027-06-01', end: '2027-06-03' })[0].k === 'AJGA', 'AJGA events: Performance Stars');
ok(rankingValue({ tour: 'ljt', start: '2027-06-01' }).some(r => r.confirm) && rankingValue({ tour: 'ljt' }).some(r => /Dates to confirm/.test(r.v)), 'one day or no dates: "to confirm"');

// Notes, checklist and packing list.
let c = emptyCal();
ok(calView(c, TOUR_LIBRARY, T).pack.join() === DEFAULT_PACK.join() && DEFAULT_PACK.length === 10, 'packing list starts with the 10 everyday items');
c = applyCal(c, { prepNote: { id: 'tapps-1a-state-2027', hole: 0, text: 'Green tees. Shotgun day 1.' } }, TOUR_LIBRARY);
c = applyCal(c, { prepNote: { id: 'tapps-1a-state-2027', hole: 7, text: 'x'.repeat(400) } }, TOUR_LIBRARY);
let P = calView(c, TOUR_LIBRARY, T).prep['tapps-1a-state-2027'];
ok(P.notes['0'] === 'Green tees. Shotgun day 1.' && P.notes['7'].length === 300, 'general and hole notes saved; a note is cut at 300 characters');
c = applyCal(c, { prepNote: { id: 'tapps-1a-state-2027', hole: 7, text: '  ' } }, TOUR_LIBRARY);
ok(!calView(c, TOUR_LIBRARY, T).prep['tapps-1a-state-2027'].notes['7'], 'an empty note clears that hole');
let err = ''; try { applyCal(c, { prepNote: { id: 'tapps-1a-state-2027', hole: 19, text: 'x' } }, TOUR_LIBRARY); } catch (e) { err = e.message; }
ok(/Pick a hole/.test(err), 'hole 19 refused');
err = ''; try { applyCal(c, { prepNote: { id: 'not-an-event', hole: 1, text: 'x' } }, TOUR_LIBRARY); } catch (e) { err = e.message; }
ok(/not on your calendar/.test(err), 'notes only for real events');
c = applyCal(c, { prepCheck: { id: 'tapps-1a-state-2027', item: 'Glove and a spare' } }, TOUR_LIBRARY);
c = applyCal(c, { prepCheck: { id: 'ljt-winter-classic-2027', item: 'Rain gear and umbrella' } }, TOUR_LIBRARY);
P = calView(c, TOUR_LIBRARY, T).prep;
ok(P['tapps-1a-state-2027'].check['Glove and a spare'] && !P['tapps-1a-state-2027'].check['Rain gear and umbrella'] && P['ljt-winter-classic-2027'].check['Rain gear and umbrella'], 'checklist ticks are per event');
c = applyCal(c, { prepCheck: { id: 'tapps-1a-state-2027', item: 'Glove and a spare', on: false } }, TOUR_LIBRARY);
ok(!calView(c, TOUR_LIBRARY, T).prep['tapps-1a-state-2027'].check['Glove and a spare'], 'untick works');
c = applyCal(c, { pack: ['Towel', 'Towel', 'Clubs (14 at most)'] }, TOUR_LIBRARY);
ok(calView(c, TOUR_LIBRARY, T).pack.join() === 'Towel,Clubs (14 at most)', 'her own list, no doubles');
err = ''; try { applyCal(c, { pack: Array.from({ length: 41 }, (_, i) => 'item ' + i) }, TOUR_LIBRARY); } catch (e) { err = e.message; }
ok(/40 items/.test(err), 'a list holds 40 items');
ok(JSON.stringify(cleanCal(JSON.parse(JSON.stringify(c)))) === JSON.stringify(cleanCal(c)), 'notes, ticks and list survive saving and reading back');
c = applyCal(c, { in: 'tapps-1a-state-2027' }, TOUR_LIBRARY);
ok(!/Green tees\. Shotgun/.test(icsFeed(c, TOUR_LIBRARY, { now: Date.parse('2026-12-13T15:00:00Z'), name: 'Katie Schaefer' })), 'notes never go into her calendar feed');
ok(applyCal(c, { tours: ['tapps'] }, TOUR_LIBRARY).prep['tapps-1a-state-2027'].notes['0'], 'other saves keep her notes');

// The Prep card screen, answered by the same logic (code copied into the page mock).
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
return { emptyCal: emptyCal, calView: calView, applyCal: applyCal, matchCourses: matchCourses, rankingValue: rankingValue }; })();
var LIB = ${JSON.stringify(TOUR_LIBRARY)}; var ROWS = ${JSON.stringify(ROWS)};
var KSC = KSCORE.applyCal(KSCORE.applyCal(KSCORE.emptyCal(), { tours: ['tapps', 'ljt'] }, LIB), { in: 'tapps-1a-state-2027' }, LIB);
KSC = KSCORE.applyCal(KSC, { in: 'ljt-winter-classic-2027' }, LIB); window.__ksSaves = [];
MOCK.playerCalGet = function (org) { return KSCORE.calView(KSC, LIB, '${T}'); };
MOCK.playerCalSave = function (org, patch) { window.__ksSaves.push(patch); KSC = KSCORE.applyCal(KSC, patch, LIB, Date.now()); return KSCORE.calView(KSC, LIB, '${T}'); };
MOCK.playerPrepCourse = function (org, id) { var e = LIB.events.find(function (x) { return x.id === id; }); var ch = KSCORE.matchCourses(e.course, e.city, ROWS);
  return { eventId: id, course: e.course, city: e.city, ranking: KSCORE.rankingValue(e), found: !!ch.length, choices: ch }; };
MOCK.playerStatsMine = function () { return { summary: { rounds: 2, holes: 36, list: [
  { title: 'Cottonwood Creek Golf Course', course: 'Cottonwood Creek Golf Course', date: '2026-11-20', holes: 18, score: 78, toPar: 6, fwOpp: 14, fwHit: 9, girOpp: 18, girHit: 8, puttHoles: 18, putts: 31 },
  { title: 'Sample Hills GC', course: 'Sample Hills GC', date: '2026-11-01', holes: 18, score: 75, toPar: 3, fwOpp: 14, fwHit: 10, girOpp: 18, girHit: 10, puttHoles: 18, putts: 30 }] }, trends: {} }; };`;
const mocks = path.join(os.tmpdir(), 'ks-prep-mocks-' + process.pid + '.js');
fs.writeFileSync(mocks, fs.readFileSync(path.join(here, 'ec-mocks.js'), 'utf8') + extra);
const pane = page => page.evaluate(() => { const p = document.querySelector('#bbsPl .plp'); const btns = p ? [...p.querySelectorAll('button,a,input,select')] : [];
  return { text: p ? p.textContent : '', side: document.documentElement.scrollWidth <= innerWidth, small: btns.filter(b => b.offsetParent && b.getBoundingClientRect().height < 43).map(b => b.textContent.trim() || b.id).slice(0, 3) }; });
const sv = async (page, sel, wait = 700) => { await page.click(sel); await page.waitForTimeout(wait); return pane(page); };
for (const w of [390, 768, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], mocks, w);
  await page.waitForTimeout(800);
  await page.evaluate(() => window.__bbsOpenGroup('cayti-shaffer')); await page.waitForTimeout(1300);
  let s = await sv(page, '#bbsPl [data-pt="ev"]', 1000);
  ok(/Prep card/.test(s.text), w + ' each calendar event has a Prep card button');
  s = await sv(page, '#bbsPl [data-prep="tapps-1a-state-2027"]', 1200);
  ok(/📋 Prep card/.test(s.text) && /TAPPS 1A State Golf Championship/.test(s.text) && /Course/.test(s.text) && /Logistics/.test(s.text) && /Links/.test(s.text) && /My history/.test(s.text) && /Notes/.test(s.text) && /Checklist/.test(s.text) && /Result/.test(s.text), w + ' prep card opens with every tab');
  ok(/Tees · par 72/.test(s.text) && /6,606/.test(s.text) && /73\.4 \/ 123/.test(s.text) && !/Harlingen/.test(s.text), w + ' Course: Cottonwood Creek (Waco) tees with yards and women\'s rating / slope');
  ok(/hole-by-hole card/.test(s.text) && /To confirm/.test(s.text), w + ' Course: hole-by-hole card says to confirm');
  ok(s.side, w + ' course tab: no sideways scroll');
  s = await sv(page, '#bbsPl [data-ptab="log"]');
  ok(/Practice round/.test(s.text) && /Call the course/.test(s.text) && /Entry opens/.test(s.text) && /To confirm/.test(s.text) && /counts toward your Junior Golf Scoreboard/.test(s.text), w + ' Logistics: practice round, entry dates to confirm, ranking value worked out');
  s = await sv(page, '#bbsPl [data-ptab="links"]');
  ok(/Event page ↗/.test(s.text) && /Open in tour app ↗/.test(s.text) && /Not posted yet:.*Pairings and tee times/.test(s.text), w + ' Links: posted links open; missing ones say not posted yet');
  s = await sv(page, '#bbsPl [data-ptab="hist"]', 1000);
  ok(/Rounds here/.test(s.text) && /78 \(\+6\)/.test(s.text) && !/75 \(\+3\)/.test(s.text), w + ' My history: her Cottonwood Creek round only');
  s = await sv(page, '#bbsPl [data-ptab="notes"]');
  await page.selectOption('#pnH', '7'); await page.waitForTimeout(400);
  await page.fill('#pnT', 'Aim at the left bunker');
  s = await sv(page, '#bbsPl [data-pnote]', 900);
  const n = await page.evaluate(() => window.__ksSaves.slice(-1)[0]);
  ok(n.prepNote && n.prepNote.id === 'tapps-1a-state-2027' && n.prepNote.hole === 7 && n.prepNote.text === 'Aim at the left bunker' && /Note saved/.test(s.text) && /Hole 7/.test(s.text), w + ' Notes: a hole note saves and shows');
  s = await sv(page, '#bbsPl [data-ptab="check"]');
  ok(/0 of 10 packed/.test(s.text) && /Divot repair tool/.test(s.text), w + ' Checklist: the default list');
  s = await sv(page, '#bbsPl [data-pck="Divot repair tool"]', 900);
  ok(/1 of 10 packed/.test(s.text) && /☑ Divot repair tool/.test(s.text), w + ' Checklist: tick saves');
  await page.fill('#pkA', 'Towel'); await page.dispatchEvent('#pkA', 'input');
  s = await sv(page, '#bbsPl [data-pkadd]', 900);
  ok(/of 11 packed/.test(s.text) && /Towel/.test(s.text), w + ' Checklist: add an item to her list');
  s = await sv(page, '#bbsPl [data-pkrm="Towel"]', 900);
  ok(/of 10 packed/.test(s.text) && !/Towel/.test(s.text), w + ' Checklist: take an item off');
  ok(!s.small.length, w + ' every button at least 44 px tall' + (s.small.length ? ': ' + s.small.join(' | ') : ''));
  ok(s.side, w + ' checklist: no sideways scroll');
  s = await sv(page, '#bbsPl [data-ptab="res"]');
  ok(/Trophy Case/.test(s.text), w + ' Result points to the Trophy Case');
  await page.reload(); await page.waitForTimeout(1500);
  await page.evaluate(() => window.__bbsOpenGroup('cayti-shaffer')); await page.waitForTimeout(1800); s = await pane(page);
  ok(/📋 Prep card/.test(s.text) && /packed|Trophy Case/.test(s.text), w + ' refresh keeps the same prep card and tab');
  s = await sv(page, '#bbsPl [data-pback]', 900);
  ok(/Coming up/.test(s.text) && !/📋 Prep card<\/h3>/.test(s.text), w + ' ← My Events goes back one step to the calendar');
  s = await sv(page, '#bbsPl [data-prep="ljt-winter-classic-2027"]', 1200);
  ok(/Which course/.test(s.text) && /Gold Course/.test(s.text) && /Blue Course/.test(s.text) && /does not say which/.test(s.text), w + ' Dallas Athletic Club: pick which course (drop-down), marked to confirm');
  ok(!/\$\d|skins|side bet|scramble(?!d|ing)/i.test(s.text), w + ' no money, skins, side-bet or scramble-format words');
  ok(!errs.length, w + ' no script errors' + (errs.length ? ': ' + errs[0] : ''));
  await browser.close();
}
if (!bad) fs.unlinkSync(mocks);
console.log(bad ? 'FAIL: ' + bad + ' check(s)' : 'PASS: KS-006 event prep card');
process.exit(bad ? 1 : 0);
