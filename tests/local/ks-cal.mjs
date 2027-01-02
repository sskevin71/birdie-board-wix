// KS-004 checks My Events, one calendar for every tour: the calendar logic (src/backend/playerCalCore.js) on the real tour library
// (data/katie/tour-events.json, which must match src/backend/tourLibrary.js), and the My Events tab of the player page (block bbs-plyr1)
// at phone, tablet and laptop widths, with the page's calls answered by the same calendar logic.
// usage: node tests/local/ks-cal.mjs <ec.html made by codec.mjs dec src/public/eventCenterApp.js>
import { pickDate } from './pick-date.mjs';
import { calView, applyCal, emptyCal, sig, daysTo } from '../../src/backend/playerCalCore.js';
import { TOUR_LIBRARY } from '../../src/backend/tourLibrary.js';
import { open } from './harness.mjs';
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };

// The library file and the backend copy agree; every event is well formed; no prices or contact details.
const json = JSON.parse(fs.readFileSync(path.join(here, '../../data/katie/tour-events.json'), 'utf8'));
ok(JSON.stringify(json.events) === JSON.stringify(TOUR_LIBRARY.events) && JSON.stringify(json.tours) === JSON.stringify(TOUR_LIBRARY.tours), 'backend tourLibrary.js matches data/katie/tour-events.json');
const tours = new Set(TOUR_LIBRARY.tours.map(t => t.id));
ok(['tapps', 'ljt', 'stpga', 'ntpga', 'ajga', 'tjgt'].every(t => tours.has(t)), 'library has TAPPS, Legends Junior Tour, Southern and Northern Texas PGA, AJGA and TJGT');
const dOk = d => d === null || /^\d{4}-\d{2}-\d{2}$/.test(d);
ok(TOUR_LIBRARY.events.every(e => tours.has(e.tour) && e.title && dOk(e.start) && dOk(e.end) && dOk(e.entryOpens) && dOk(e.entryCloses) && (!e.start || !e.end || e.end >= e.start) && e.source && /^https:/.test(e.source)), 'every library event: a known tour, real dates or null, a source page');
ok(new Set(TOUR_LIBRARY.events.map(e => e.id)).size === TOUR_LIBRARY.events.length, 'event ids are unique');
const txt = JSON.stringify(json);
ok(!/\$\s?\d|@[a-z0-9-]+\.[a-z]{2,}|\(\d{3}\)\s?\d{3}-\d{4}|\d{3}-\d{3}-\d{4}/i.test(txt), 'no prices, email addresses or phone numbers in the library');
const tapps = TOUR_LIBRARY.events.find(e => e.id === 'tapps-1a-state-2027');
ok(tapps && tapps.start === '2027-04-19' && tapps.end === '2027-04-20' && /Cottonwood Creek/.test(tapps.course) && tapps.city === 'Waco', 'TAPPS 1A state: Apr 19-20 2027, Cottonwood Creek, Waco (as the plan says)');

// Calendar logic. Today is Dec 10 2026.
const T = '2026-12-10';
ok(daysTo(T, '2026-12-11') === 1 && daysTo(T, '2026-12-09') === -1, 'days counted from today');
let c = emptyCal();
let v = calView(c, TOUR_LIBRARY, T);
ok(v.library.length === 0 && v.calendar.length === 0 && v.tours.length === TOUR_LIBRARY.tours.length, 'nothing ticked: empty library view and calendar, every tour offered');
c = applyCal(c, { tours: ['tapps', 'ljt', 'nope'] }, TOUR_LIBRARY);
ok(c.tours.join() === 'tapps,ljt', 'ticking tours keeps only real tours');
v = calView(c, TOUR_LIBRARY, T);
ok(v.library.length === TOUR_LIBRARY.events.filter(e => e.tour === 'tapps' || e.tour === 'ljt').length && v.library[0].start <= v.library[1].start, 'library shows her tours\' events, earliest first');
c = applyCal(c, { in: 'tapps-1a-state-2027' }, TOUR_LIBRARY);
c = applyCal(c, { eye: 'ljt-texas-girls-2027' }, TOUR_LIBRARY);
c = applyCal(c, { eye: 'ljt-winter-classic-2027' }, TOUR_LIBRARY);
v = calView(c, TOUR_LIBRARY, T);
ok(v.calendar.length === 1 && v.calendar[0].id === 'tapps-1a-state-2027' && v.calendar[0].days === 130, "I'm in puts TAPPS state on her calendar, 130 days away");
const rem = v.reminders.map(r => r.word + ' ' + r.date + ' ' + r.id);
ok(rem.includes('Entry opens 2027-04-07 ljt-texas-girls-2027') && rem.includes('Entry opened 2026-12-09 ljt-winter-classic-2027'), 'watching: entry reminders (Texas Girls\' opens Apr 7; Winter Classic opened Dec 9)');
c = applyCal(c, { in: 'ljt-texas-girls-2027' }, TOUR_LIBRARY);
ok(c.in.includes('ljt-texas-girls-2027') && !c.eye.includes('ljt-texas-girls-2027'), "I'm in on a watched event moves it to her calendar");
ok(applyCal(c, { in: 'ljt-texas-girls-2027', on: false }, TOUR_LIBRARY).in.indexOf('ljt-texas-girls-2027') < 0, "tapping I'm in again takes it off");
// change flag: the tour moves the Texas Girls' Invitational a day
const moved = { ...TOUR_LIBRARY, events: TOUR_LIBRARY.events.map(e => e.id === 'ljt-texas-girls-2027' ? { ...e, start: '2027-07-27' } : e) };
v = calView(c, moved, T);
ok(v.changed.join() === 'ljt-texas-girls-2027' && v.calendar.find(e => e.id === 'ljt-texas-girls-2027').changed, 'a moved date is flagged Changed');
c = applyCal(c, { seen: 'ljt-texas-girls-2027' }, moved);
ok(calView(c, moved, T).changed.length === 0, '"Got it" clears the flag');
// manual add
c = applyCal(c, { add: { title: 'Sample District Tournament', start: '2027-03-30', end: '2027-03-31', course: 'Sample Hills GC', courseId: 'bb1', city: 'Sample City', tour: 'tapps', link: 'javascript:alert(1)' } }, TOUR_LIBRARY, 1);
const mine = c.added[0];
ok(mine && mine.title === 'Sample District Tournament' && mine.tour === 'tapps' && mine.link === '' && c.in.includes(mine.id), 'add by hand: saved, on her calendar, unsafe link dropped');
v = calView(c, TOUR_LIBRARY, T);
ok(v.calendar.map(e => e.id).join() === [mine.id, 'tapps-1a-state-2027', 'ljt-texas-girls-2027'].join(), 'calendar in date order with her own event');
let err = ''; try { applyCal(c, { add: { title: 'x', start: '2027-04-02', end: '2027-04-01' } }, TOUR_LIBRARY); } catch (e) { err = e.message; }
ok(/before the first day/.test(err), 'a last day before the first day is refused');
err = ''; try { applyCal(c, { remove: 'tapps-1a-state-2027' }, TOUR_LIBRARY); } catch (e) { err = e.message; }
ok(/Only events you added/.test(err), 'library events cannot be removed, only her own');
ok(applyCal(c, { remove: mine.id }, TOUR_LIBRARY).added.length === 0, 'her own event can be removed');
ok(sig(tapps) !== sig({ ...tapps, links: { ...tapps.links, pairings: 'https://example.invalid/p' } }), 'posted pairings change the event\'s fingerprint');

// The My Events tab, answered by the same logic (code copied into the page mock).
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
var LIB = ${JSON.stringify(TOUR_LIBRARY)}; var KSC = KSCORE.emptyCal(); window.__ksSaves = [];
MOCK.playerCalGet = function (org) { if (org !== 'cayti-shaffer') throw new Error('wrong group'); return KSCORE.calView(KSC, LIB, '${T}'); };
MOCK.playerCalSave = function (org, patch) { window.__ksSaves.push(patch); KSC = KSCORE.applyCal(KSC, patch, LIB, Date.now()); return KSCORE.calView(KSC, LIB, '${T}'); };
MOCK.groupCourseSearch = function (q) { return /sam/i.test(q) ? [{ id: 'bb1', name: 'Sample Hills GC', city: 'Sample City', state: 'TX' }, { id: 'bb2', name: 'Sample Muni', city: 'Elsewhere', state: 'TX' }] : []; };`;
const mocks = path.join(os.tmpdir(), 'ks-cal-mocks-' + process.pid + '.js');
fs.writeFileSync(mocks, fs.readFileSync(path.join(here, 'ec-mocks.js'), 'utf8') + extra);
const pane = page => page.evaluate(() => { const p = document.querySelector('#bbsPl .plp'); const btns = p ? [...p.querySelectorAll('button,a,input,select')] : [];
  return { text: p ? p.textContent : '', side: document.documentElement.scrollWidth <= innerWidth, small: btns.filter(b => b.offsetParent && b.getBoundingClientRect().height < 43).map(b => b.textContent.trim() || b.id).slice(0, 3) }; });
const sv = async (page, sel, wait = 700) => { await page.click(sel); await page.waitForTimeout(wait); return pane(page); };
for (const w of [390, 768, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], mocks, w);
  await page.waitForTimeout(800);
  if (errs.length) console.log('page errors:', errs.slice(0, 3).join(' | '));
  await page.evaluate(() => window.__bbsOpenGroup('cayti-shaffer')); await page.waitForTimeout(1300);
  let s = await sv(page, '#bbsPl [data-pt="ev"]', 1000);
  ok(/Calendar/.test(s.text) && /Tour library/.test(s.text) && /My tours/.test(s.text) && /Add event/.test(s.text) && /Start with ✅ My tours/.test(s.text), w + ' My Events: Calendar, Tour library, My tours, Add event; empty calendar says where to start');
  s = await sv(page, '#bbsPl [data-evv="tours"]');
  ok(/TAPPS/.test(s.text) && /Legends Junior Tour/.test(s.text) && /AJGA/.test(s.text) && /Texas Junior Golf Tour/.test(s.text), w + ' My tours lists the tours');
  s = await sv(page, '#bbsPl [data-tour="tapps"]', 900); s = await sv(page, '#bbsPl [data-tour="ljt"]', 900); s = await sv(page, '#bbsPl [data-tour="tjgt"]', 900);
  ok(await page.evaluate(() => JSON.stringify(window.__ksSaves.slice(-1)[0])) === JSON.stringify({ tours: ['tapps', 'ljt', 'tjgt'] }) && /☑ TAPPS/.test(s.text), w + ' ticking tours saves them');
  s = await sv(page, '#bbsPl [data-evv="lib"]');
  ok(/TAPPS 1A State Golf Championship/.test(s.text) && /Apr 19–20, 2027/.test(s.text) && /Cottonwood Creek Golf Course, Waco/.test(s.text), w + ' Tour library: TAPPS state, Apr 19-20 2027, Cottonwood Creek, Waco');
  ok(/Texas Girls' Invitational|Texas Girls’ Invitational/.test(s.text) && /Entry opens Apr 7, 2027/.test(s.text) && /Dates to confirm/.test(s.text), w + ' LJT events with entry-open dates; unposted dates say to confirm');
  ok(/not in the library yet/.test(s.text), w + ' a tour with no events loaded yet says so (TJGT)');
  ok(await page.evaluate(() => [...document.querySelectorAll('#bbsPl a.pcb')].every(a => a.target === '_blank' && /^https:/.test(a.href))), w + ' tour links open in a new tab');
  await sv(page, '#bbsPl [data-in="tapps-1a-state-2027"]', 900);
  s = await sv(page, '#bbsPl [data-eye="ljt-texas-girls-2027"]', 900);
  ok(/✓ I’m in/.test(s.text) && /👀 Watching/.test(s.text), w + " I'm in and Watch light up");
  s = await sv(page, '#bbsPl [data-evv="cal"]');
  ok(/Coming up/.test(s.text) && /TAPPS 1A State/.test(s.text) && /Open in tour app/.test(s.text) && /Event page · Leaderboard/.test(s.text), w + ' calendar: TAPPS state with Open in tour app and Leaderboard');
  ok(/Entry reminders/.test(s.text) && /Entry opens Apr 7, 2027 · in 118 days/.test(s.text), w + ' entry reminder for the watched Texas Girls\' Invitational (in 118 days)');
  ok(s.side, w + ' calendar: no sideways scroll');
  s = await sv(page, '#bbsPl [data-evv="add"]');
  await page.fill('#pcT', 'Sample District Tournament'); await pickDate(page, '#pcS', '2027-03-30'); await pickDate(page, '#pcE', '2027-03-31');
  await page.click('#pcC'); await page.keyboard.type('Samp', { delay: 40 }); await page.waitForTimeout(1200);
  ok(await page.evaluate(() => document.activeElement && document.activeElement.id === 'pcC'), w + ' course box keeps the cursor while the list loads');
  s = await sv(page, '#bbsPl [data-cs="0"]');
  ok(/✓ Sample Hills GC, Sample City/.test(s.text), w + ' course type-ahead fills the course from the library');
  await page.selectOption('#pcR', 'tapps');
  s = await sv(page, '#bbsPl [data-add]', 1000);
  const last = await page.evaluate(() => window.__ksSaves.slice(-1)[0]);
  ok(last.add && last.add.title === 'Sample District Tournament' && last.add.start === '2027-03-30' && last.add.end === '2027-03-31' && last.add.courseId === 'bb1' && last.add.tour === 'tapps', w + ' Add event saves name, days, course and tour');
  ok(/Added to your calendar/.test(s.text) && /Sample District Tournament/.test(s.text) && /Added by you/.test(s.text) && /Remove/.test(s.text), w + ' back on the calendar with her own event');
  ok(s.text.indexOf('Sample District Tournament') < s.text.indexOf('TAPPS 1A State'), w + ' her event sorts before TAPPS state (Mar 30 before Apr 19)');
  ok(s.side, w + ' no sideways scroll after adding');
  ok(!s.small.length, w + ' every button at least 44 px tall' + (s.small.length ? ': ' + s.small.join(' | ') : ''));
  s = await sv(page, '#bbsPl [data-evv="add"]'); s = await sv(page, '#bbsPl [data-add]', 500);
  ok(/Give the event a name/.test(s.text), w + ' Add with no name asks for one');
  await page.reload(); await page.waitForTimeout(1500);
  await page.evaluate(() => window.__bbsOpenGroup('cayti-shaffer')); await page.waitForTimeout(1500); s = await pane(page);
  ok(/Event name/.test(s.text) || /Coming up/.test(s.text), w + ' refresh keeps My Events open on the same view');
  ok(!/\$\d|skins|side bet|scramble(?!d|ing)/i.test(s.text), w + ' no money, skins, side-bet or scramble-format words');
  ok(!errs.length, w + ' no script errors' + (errs.length ? ': ' + errs[0] : ''));
  await browser.close();
}
if (!bad) fs.unlinkSync(mocks);
console.log(bad ? 'FAIL: ' + bad + ' check(s)' : 'PASS: KS-004 tour library and her calendar');
process.exit(bad ? 1 : 0);
