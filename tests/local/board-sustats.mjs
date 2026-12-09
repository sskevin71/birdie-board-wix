// Checks the bbs-sustats block (Sterling queue S-012): /board Today tile 'Sign-up stats' and its screens, made-up data,
// plus the pure helpers in src/backend/signupStats.js against the repo's old-site files.
// usage: node tests/local/board-sustats.mjs <board.html made by codec.mjs dec src/public/mgaBoardApp.js>
import { open } from './harness.mjs';
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };

// ---- pure helpers on the real old-site files (counts only)
const SS = await import(pathToFileURL(path.join(here, '../../src/backend/signupStats.js')).href);
const D = path.join(here, '../../data/sterling/old-site-signup-stats');
const evs = JSON.parse(fs.readFileSync(path.join(D, 'events.json'), 'utf8')), stats = JSON.parse(fs.readFileSync(path.join(D, 'stats.json'), 'utf8'));
const fams = SS.familyList(evs);
ok(fams.reduce((a, f) => a + f.years, 0) === evs.length, 'families cover all ' + evs.length + ' old events');
const masters = SS.familyYears(evs, 'MGA Masters');
ok(masters.length === evs.filter(e => e.family === 'MGA Masters').length && masters[0].date >= masters[masters.length - 1].date, 'MGA Masters years newest first (' + masters.length + ')');
const seasons = SS.seasonList(Object.keys(stats.years).map(y => ({ season: Number(y), data: stats.years[y] })));
let same = true; for (const s of seasons) { const sum = evs.filter(e => e.season === s.season).reduce((a, e) => a + e.players, 0); if (sum !== s.players) same = false; }
ok(same && seasons[0].season === 2026, 'season totals match the events (2009-2026), newest first');
const names = fams.map(f => f.family);
ok(SS.familyOf("Santa's Revenge 3-Man Scramble", names).startsWith('December event') && SS.familyOf('2027 MGA Masters', names) === 'MGA Masters' && SS.familyOf('Veterans Classic', names) === 'Turkey Trot / Gobbler' && SS.familyOf('Sample Event', names) === '', 'this site\'s titles find their old family');
const t = SS.signupTimeline({ signupOpens: '2026-11-01T12:00:00Z', fieldLimit: 4 }, [
  { playerName: 'A', signedUpAt: '2026-11-01T12:30:00Z', status: 'entered' }, { playerName: 'B', signedUpAt: '2026-11-01T14:00:00Z', status: 'entered' },
  { playerName: 'C', signedUpAt: '2026-11-03T12:00:00Z', status: 'cancelled' }, { playerName: 'D', signedUpAt: '2026-11-04T12:00:00Z', status: 'entered' },
  { playerName: 'E', signedUpAt: '2026-11-05T12:00:00Z', status: 'entered' }, { guestName: 'F', isGuest: true, signedUpAt: '2026-11-06T12:00:00Z', status: 'waitlist' }]);
ok(t.signedUp === 5 && t.withdrawals === 1 && t.waitlist === 1 && t.first.after === '30 minutes' && t.half.after === '2 hours' && t.full.after === '4 days' && t.perDay.length === 5 && t.order[0].name === 'A', 'timeline: first, half, full, waitlist, withdrew, per day ' + JSON.stringify([t.first.after, t.half && t.half.after, t.full && t.full.after]));
const old = SS.oldEventRow({ data: evs.find(e => (e.signUpProblems || []).some(p => p.problem === 'Cancel')) });
ok(old.cancellations.length > 0 && /not kept/.test(old.timesNote), 'old event: cancellations by name, no-times note');

// ---- the screen (made-up data)
const f = path.join(os.tmpdir(), 'board-sustats-mocks.js');
const yrs = Array.from({ length: 14 }, (_, i) => ({ id: 'm' + i, season: 2026 - i, date: (2026 - i) + '-04-11', title: 'MGA Masters', family: 'MGA Masters', players: 90 + i, web: 80, proShop: 10 + i, webShare: 88, proShopShare: 12, problems: 3, report: i ? null : { temp: 61, weather: 'clear', wind: 'light' }, notes: '', resultsPdf: i < 3 ? 'https://example.invalid/r.pdf' : null, shopSignUps: 2, cancellations: 1, noShows: 0, walkIns: 0, otherProblems: 0, timesNote: 'Sign-up times were not kept on the old site.' }));
fs.writeFileSync(f, fs.readFileSync(path.join(here, 'board-mocks.js'), 'utf8') + `
MOCK.boardSignupStats = function (o) { o = o || {};
  if (o.view === 'home') return { loaded: true, families: [{ family: 'MGA Masters', years: 14, bbs: 1 }, { family: 'Rust Buster', years: 12, bbs: 0 }, { family: 'Member-Guest', years: 9, bbs: 0 }], seasons: ${JSON.stringify(Array.from({ length: 18 }, (_, i) => ({ season: 2026 - i, players: 1000 + i * 10, events: 15 })))}, recent: [{ id: 'evm', title: '2027 MGA Masters', date: '2027-04-10', family: 'MGA Masters' }] };
  if (o.view === 'family') return { family: o.family, years: ${JSON.stringify(yrs)}, bbs: [{ id: 'evm', title: '2027 MGA Masters', date: '2027-04-10', players: 12 }] };
  if (o.view === 'old') return Object.assign({}, ${JSON.stringify(yrs[0])}, { shopSignUps: ['Sample Golfer'], cancellations: ['Pat Example'], noShows: [], walkIns: [], otherProblems: [] });
  if (o.view === 'event') return { id: 'evm', title: '2027 MGA Masters', date: '2027-04-10', timeline: { opens: '2027-01-10T06:00:00Z', first: { at: '2027-01-10T06:02:00Z', after: '2 minutes', name: 'Sample A' }, cap: 120, target: 120, signedUp: 12, half: null, full: null, waitlist: 0, withdrawals: 1, perDay: [{ day: '2027-01-10', n: 9 }, { day: '2027-01-11', n: 4 }], order: Array.from({ length: 13 }, (_, i) => ({ n: i + 1, name: 'Sample Player ' + (i + 1), at: '2027-01-10T06:0' + (i % 10) + ':00Z', status: i === 4 ? 'cancelled' : 'entered' })) } };
  if (o.view === 'season') return { season: o.season, players: 1288, events: 15, summary: { eventsToDate: 15, totalPlayers: 1288, uniqueParticipants: 201, webSignUps: 1200, proShopSignUps: 88, totalSignUpProblems: 40, noShows: 3, walkIns: 2, cancellations: 9 }, byMonth: [{ month: 'January', events: 1, totalPlayers: 90, avgPlayers: 90, avgTemp: 48 }], eventList: [{ id: 'm0', date: '2026-04-11', title: 'MGA Masters', players: 94 }] };
  if (o.view === 'members') return { rows: [{ name: 'Sample Golfer', events: 30, seasons: [{ season: 2026, events: 12, web: 12, proShop: 0 }, { season: 2025, events: 18, web: 17, proShop: 1 }] }] };
};
`);
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], f, w); page.setDefaultTimeout(8000);
  await page.evaluate(() => go('home')); await page.waitForTimeout(1500);
  const tile = await page.evaluate(() => { const b = [...document.querySelectorAll('#app .qa .btn.big')].find(x => /Sign-up stats/.test(x.textContent)); return b ? b.textContent.trim() : ''; });
  ok(/Sign-up stats/.test(tile), w + ' Today has the "Sign-up stats" tile (' + tile + ')');
  await page.evaluate(() => { const m = document.querySelector('#app .qa .td1-more'); if (m && m.offsetParent) m.click(); });
  await page.evaluate(() => [...document.querySelectorAll('#app .qa .btn.big')].find(x => /Sign-up stats/.test(x.textContent)).click()); await page.waitForTimeout(1200);
  let s = await page.evaluate(() => ({ h: (document.querySelector('#app h2') || {}).textContent, rows: [...document.querySelectorAll('#app > .ss-list > .ss-row')].map(x => x.textContent), side: document.documentElement.scrollWidth <= innerWidth + 1, H: document.documentElement.scrollHeight }));
  ok(s.h === 'Sign-up stats' && s.rows[0] === 'MGA Masters14 years + 1 here' && s.side, w + ' By event: families with years ' + JSON.stringify(s.rows.slice(0, 2)));
  await page.click('#app .ss-row[data-ss-go="f~MGA Masters"]'); await page.waitForTimeout(1000);
  s = await page.evaluate(() => ({ h: document.querySelector('#app h2').textContent, years: [...document.querySelectorAll('#app details.ss-g > summary')].map(x => x.textContent), bbs: [...document.querySelectorAll('#app .ss-row[data-ss-go^="e~"]')].length, side: document.documentElement.scrollWidth <= innerWidth + 1 }));
  ok(s.h === 'MGA Masters' && s.years.length === 14 && /^2026 · MGA Masters/.test(s.years[0]) && s.bbs === 1 && s.side, w + ' MGA Masters: every year side by side, this site\'s 2027 on top ' + s.years[0]);
  await page.click('#app details.ss-g > summary'); await page.waitForTimeout(300);
  s = await page.evaluate(() => { const d = document.querySelector('#app details.ss-g[open]'); return d ? { t: d.textContent, pdf: !!d.querySelector('a[href$="r.pdf"]') } : null; });
  ok(s && /90\s*players/.test(s.t) && /not kept on the old site/.test(s.t) && /Weather: 61° · clear/.test(s.t) && s.pdf, w + ' a year opens: players, web / pro shop, weather, results sheet, no-times note');
  await page.click('#app details.ss-g[open] [data-ss-go^="o~"]'); await page.waitForTimeout(900);
  s = await page.evaluate(() => document.getElementById('app').textContent);
  ok(/Signed up by the pro shop\s*1/.test(s) && /Cancellations\s*1/.test(s), w + ' the year\'s people: pro shop sign-ups, cancellations');
  await page.evaluate(() => go('sustats', 'e~evm')); await page.waitForTimeout(900);
  s = await page.evaluate(() => ({ t: document.getElementById('app').textContent, bars: document.querySelectorAll('#app .ss-bars span').length }));
  ok(/Sign-up opened/.test(s.t) && /2 minutes after it opened/.test(s.t) && /Not full yet \(12 of 120\)/.test(s.t) && s.bars === 2 && /In the order they signed up\s*13/.test(s.t), w + ' this site\'s event: opened, first, not full, per day, order');
  await page.evaluate(() => go('sustats', 'season')); await page.waitForTimeout(1200);
  s = await page.evaluate(() => ({ t: document.getElementById('app').textContent, opts: document.querySelectorAll('#ssSeason option').length, bars: document.querySelectorAll('#app .ss-bars span').length, pressed: (document.querySelector('.ss-seg [aria-pressed="true"]') || {}).textContent }));
  ok(s.opts === 18 && s.bars === 18 && /1288\s*players/.test(s.t) && s.pressed === 'By season', w + ' By season: 18 seasons, bar row, year totals');
  await page.evaluate(() => go('sustats', 'members')); await page.waitForTimeout(600);
  await page.fill('#ssQ', 'golfer'); await page.click('#ssFind button'); await page.waitForTimeout(800);
  s = await page.evaluate(() => document.getElementById('ssOut').textContent);
  ok(/Sample Golfer\s*30 events · 2 seasons/.test(s), w + ' Members: find a name, seasons');
  ok(!errs.filter(e => !/no mock/.test(e)).length, w + ' no script errors ' + errs.slice(0, 3).join(' | '));
  await browser.close();
}
console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0);
