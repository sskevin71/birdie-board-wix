// LT-002 (Le Triomphe queue, Dec 7 2026): The club screen and the 2026-2027 club calendar on /le-triomphe-club.
//   node tests/local/lt-club.mjs    prints ok / FAIL lines and PASS
// Part 1: backend/leTriompheData.js (38 entries, unique ids, 6 confirmed, merge with rows, no contact details).
// Part 2: the shared client app (APP_HTML) with that data at 390 and 1280: Home, The club, Club Calendar.
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
import { LT_CALENDAR, LT_CLUB, LT_TYPES, mergeLtCalendar } from '../../src/backend/leTriompheData.js';
import { openClient } from './client-harness.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };

// ---------- Part 1
ok(LT_CALENDAR.length === 38, '38 calendar entries (' + LT_CALENDAR.length + ')');
ok(new Set(LT_CALENDAR.map(e => e.id)).size === 38, 'ids unique');
ok(LT_CALENDAR.every(e => LT_TYPES[e.k]), 'every entry has a known type');
ok(LT_CALENDAR.filter(e => e.y === 2026).length === 19 && LT_CALENDAR.filter(e => e.y === 2027).length === 19, '19 a year');
let M = mergeLtCalendar([]);
ok(M.length === 38 && M.filter(e => e.status === 'Confirmed').length === 6, 'no rows: 38 entries, 6 confirmed (' + M.filter(e => e.status === 'Confirmed').length + ')');
ok(M.filter(e => e.toConfirm).length === 32, 'the other 32 say to confirm');
ok(M.every((e, i) => i === 0 || (M[i - 1].sortKey || 0) <= (e.sortKey || 0)), 'sorted by date, to-confirm dates last in their year');
ok(M.filter(e => e.page === 'cajun').map(e => e.eventKey).join() === 'cfb-2026,cfb-2027', 'Cajun Four Ball rows open the event page');
const rows = [
  { _id: 'r1', _owner: 'x', eventKey: 'cfb-2027', title: 'Cajun Four Ball', status: 'Projected', dateLabel: 'September 2027 (day TBD)', featured: true, featuredOrder: 1, featuredBlurb: 'Club invitational.', hasEventSite: true },
  { _id: 'r2', _owner: 'x', eventKey: 'mm-2027', title: "Men's Member-Member Championship", status: 'Confirmed', startDate: '2027-05-15', dateLabel: 'May 15-16, 2027', sortKey: 20270515 },
  { _id: 'r3', _owner: 'x', eventKey: 'new-2027', title: 'New club event', status: 'TBD', year: 2027, sortKey: 20271300 }
];
M = mergeLtCalendar(rows);
const g = k => M.find(e => e.eventKey === k);
ok(M.length === 39, 'a row with no repo entry is kept (39)');
ok(g('cfb-2027').dateLabel === 'September 2027 (day to confirm)' && g('cfb-2027').featured && g('cfb-2027')._id === 'r1', 'unconfirmed row: repo words, row id and featured lines kept');
ok(g('mm-2027').status === 'Confirmed' && g('mm-2027').dateLabel === 'May 15-16, 2027' && !g('mm-2027').toConfirm && g('mm-2027').sortKey === 20270515, 'confirmed row with a date wins on date and status');
ok(M.every(e => !('_owner' in e)), 'no _owner in the answer');
const payload = JSON.stringify({ calendar: M, club: LT_CLUB, types: LT_TYPES });
ok(!/[\w.+-]+@[\w-]+\.[\w.]+/.test(payload), 'no email address in the payload');
ok(!/\(?\b\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}\b/.test(payload), 'no phone number in the payload');
ok(!/\b\d{2,5}\s+Club Drive\b/i.test(payload), 'no street address in the payload');
ok(LT_CLUB.holes.length === 18 && LT_CLUB.holes.reduce((t, h) => t + h[2], 0) === 72, '18 holes, par 72');

// ---------- Part 2
const line = fs.readFileSync(path.join(here, '../../src/public/clientApp.js'), 'utf8').split('\n').find(l => l.startsWith('export const APP_HTML = "'));
const hf = path.join(os.tmpdir(), 'lt-club-app.html'); fs.writeFileSync(hf, JSON.parse(line.match(/^export const \w+ = (".*");\s*$/)[1]));
const mk = (admin) => ({ ok: true, kind: 'letriomphe', org: { _id: 'le-triomphe', title: 'Le Triomphe Golf & Country Club' }, viewer: { loggedIn: true, admin, name: 'Sample Member' }, events: [],
  calendar: mergeLtCalendar([]), club: LT_CLUB, types: LT_TYPES, results: [{ _id: 'x1', year: 2026, event: 'Cajun Four Ball', flight: 'Flight 2', place: 1, placeLabel: '1', title: 'Sample A / Sample B', round1: 70, round2: 71, total: 141 }], questions: admin ? [{ _id: 'q1', order: 1, title: 'Sample?', status: 'Open' }] : [] });
const mf = path.join(os.tmpdir(), 'lt-club-mocks.js');
fs.writeFileSync(mf, 'var CLIENT = { admin: ' + JSON.stringify(mk(true)) + ', player: ' + JSON.stringify(mk(false)) + ' };');
for (const who of ['player', 'admin']) for (const w of [390, 1280]) {
  const { browser, page, errs } = await openClient(hf, mf, who, w);
  const tag = who + ' ' + w + ': ';
  const sw = () => page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  const scr = () => page.evaluate(() => Math.round(document.documentElement.scrollHeight / innerHeight * 100) / 100);
  let s = await page.evaluate(() => ({ tiles: [...document.querySelectorAll('#main .tiles .tile')].map(t => t.getAttribute('data-go')), up: document.querySelectorAll('.ltc-up .ltc-r').length, upT: [...document.querySelectorAll('.ltc-up .ltc-t b')].map(b => b.textContent) }));
  ok(s.tiles[0] === 'club' && s.tiles.includes('calendar') && (who === 'admin') === s.tiles.includes('desk'), tag + 'Home tiles ' + s.tiles.join(','));
  ok(s.up === 3 && s.upT[0] === "New Year's Eve Party", tag + 'Coming up: ' + s.upT.join(' | '));
  const hh = await scr(); ok(hh <= 1.6, tag + 'Home ' + hh + ' screens'); ok(!(await sw()), tag + 'Home no sideways scroll');
  await page.click('#main .tile[data-go="club"]'); await page.waitForTimeout(400);
  s = await page.evaluate(() => ({ h: document.querySelector('.ltc-hero h2') && document.querySelector('.ltc-hero h2').textContent, txt: document.getElementById('main').innerText, cards: document.querySelectorAll('#main > .card').length, desk: /Byron Squyres/.test(document.getElementById('main').innerHTML) }));
  ok(s.h === 'Le Triomphe Golf & Country Club' && s.cards === 6, tag + 'The club: hero and 6 cards (' + s.cards + ')');
  ok(s.desk === (who === 'admin'), tag + 'event desk line only for admins');
  ok(!/\[phone redacted\]|@/.test(s.txt), tag + 'no contact numbers or emails on screen');
  ok(!(await sw()), tag + 'The club no sideways scroll'); console.log('     ' + tag + 'The club ' + (await scr()) + ' screens');
  await page.evaluate(() => document.querySelector('#gmenu [data-go="calendar"]').click()); await page.waitForTimeout(400);
  s = await page.evaluate(() => ({ sel: (document.querySelector('[data-yr].sel') || {}).textContent, rows: document.querySelectorAll('.ltc-cal .ltc-r').length, heads: [...document.querySelectorAll('.ltc-cal .ltc-h')].map(h => h.textContent), open: [...document.querySelectorAll('.ltc-cal details.ltc-m[open] .ltc-h')].map(h => h.textContent), tbd: document.querySelectorAll('.ltc-cal .pill.tbd').length }));
  ok(s.sel === '2026' && s.rows === 19 && s.heads[0] === 'March 2026' && s.heads[s.heads.length - 1] === 'Date to confirm', tag + 'calendar 2026: ' + s.rows + ' rows, ' + s.heads.join(' / '));
  ok(s.tbd === 13, tag + '2026: 13 to confirm, 6 confirmed (' + s.tbd + ')');
  ok(s.open.join() === 'December 2026', tag + 'month bars, the month of the next event open (' + s.open.join() + ')');
  { const c = await scr(); ok(c <= 1.5, tag + 'calendar ' + c + ' screens'); }
  ok(!(await sw()), tag + 'calendar no sideways scroll'); console.log('     ' + tag + 'calendar ' + (await scr()) + ' screens');
  await page.click('[data-yr="2027"]'); await page.waitForTimeout(300);
  s = await page.evaluate(() => ({ rows: document.querySelectorAll('.ltc-cal .ltc-r').length, tbd: document.querySelectorAll('.ltc-cal .pill.tbd').length }));
  ok(s.rows === 19 && s.tbd === 19, tag + '2027: 19 rows, all to confirm');
  await page.evaluate(() => { const d = [...document.querySelectorAll('.ltc-cal .ltc-r')].find(x => /Cajun Four Ball/.test(x.textContent)); d.closest('.ltc-m').open = true; d.open = true; });
  await page.click('.ltc-cal .ltc-r[open] [data-go="cajun"]'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => document.getElementById('cur').textContent === 'Cajun Four Ball'), tag + 'Cajun Four Ball row opens the event page');
  ok(!errs.length, tag + 'no page errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'PASS');
process.exit(bad ? 1 : 0);
