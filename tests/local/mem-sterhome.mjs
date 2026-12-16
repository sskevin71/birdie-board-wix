// Checks the bbs-sterhome block (Sterling queue S-003): the Sterling MGA home in the president's order, the ☰ menu,
// My MGA Tournament Scores, Sign Up from Upcoming Event, and an unchanged home for a club that is not Sterling.
// usage: node tests/local/mem-sterhome.mjs <members.html>
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const extra = (sterling) => `
${sterling ? "DASH.org.title = 'Sterling Sample MGA';" : ''}
MOCK.newsList = [{ title: 'Sample news one', description: ${JSON.stringify('Sample news text one. '.repeat(20))}, updatedAt: iso(-1) }, { title: 'Sample news two', description: 'Short text two.', updatedAt: iso(-3) }, { title: 'Sample news three', description: 'Short text three.', updatedAt: iso(-5) }, { title: 'Sample news four', description: 'Four', updatedAt: iso(-9) }];
MOCK.poy = { myId: 'm1', cutoff: 24, list: [{ memberId: 'x1', name: 'Lead Sample', rankText: '1', points: 600 }, { memberId: 'm1', name: 'Sample Member', rankText: '14', points: 412.5 }] };
MOCK.clubMoneyMine = { h1On: true, h1Fee: 5, pot: 1234.5, potMembers: 40, inClub: true, lines: [], eventsCharged: 3, eventsPaid: 3, owed: 0, note: 'n', payment: 'p' };
MOCK.myLinks = { board: true };
DASH.nextEvents[1].startDate = iso(13); DASH.nextEvents[1].description = 'Two-man scramble, skins, Hole-in-One Club, lunch after. Counts toward the MGA handicap.';
MOCK.tournamentScores = function (y) { var r = []; for (var i = 0; i < 14; i++) r.push({ eventId: 'e' + (i % 3), event: 'Sample Tournament ' + (i % 3), date: iso(-10 - (i % 3) * 20), memberId: i < 3 ? 'm1' : 'o' + i, name: i < 3 ? 'Sample Member' : 'Other Player ' + i, gross: 80 + i, net: 70 + i, mine: i < 3, countsAs: i === 0 ? 86 : undefined }); window.__scY = y; return { season: y, since: iso(-365), myId: 'm1', rows: r, events: [0, 1, 2, 3].map(function (k) { return { eventId: 'e' + k, event: 'Sample Tournament ' + k, date: iso(k === 3 ? -5 : -10 - k * 20) }; }) }; };
window.__signed = null; window.__nav = [];
addEventListener('message', function (e) { var m = e.data || {}; if (m.bb && m.type === 'nav') window.__nav.push(m.to); });
`;
async function run(w, sterling) {
  const f = '/tmp/mem-sterhome-mocks.js'; fs.writeFileSync(f, fs.readFileSync(path.join(here, 'mem-mocks.js'), 'utf8') + extra(sterling));
  const r = await open(process.argv[2], f, w); r.page.setDefaultTimeout(8000);
  await r.page.waitForSelector('#shHome #shSeason', { timeout: sterling ? 10000 : 3000 }).catch(() => null); await r.page.waitForTimeout(1500); return r;
}
const vis = `(function(el){ if(!el) return false; var r=el.getBoundingClientRect(); var s=getComputedStyle(el); return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.display!=='none'; })`;
for (const w of [390, 1280]) {
  let { browser, page, errs } = await run(w, true);
  const s = await page.evaluate((vs) => {
    const vis = eval(vs);
    const top = (sel) => { const el = document.querySelector(sel); return el && vis(el) ? Math.round(el.getBoundingClientRect().top + scrollY) : -1; };
    const left = (sel) => { const el = document.querySelector(sel); return el ? Math.round(el.getBoundingClientRect().left) : -1; };
    const app = document.getElementById('app'); const T = app.innerText;
    const shown = (re) => [...app.querySelectorAll('button, a, .card, div')].filter(x => vis(x) && re.test((x.innerText || '').trim()) && !x.closest('#shMenu')).length;
    const tiles = [...app.querySelectorAll('.grid > button')].map(b => b.getAttribute('onclick') || '');
    return { order: [top('#shAll27'), top('#shWelcome'), top('#shUpcoming'), top('#shHcp')], hcpL: left('#shHcp'), welL: left('#shWelcome'), upL: left('#shUpcoming'), seaL: left('#shSeason'), seaT: top('#shSeason'), hcpT: top('#shHcp'),
      news: document.querySelectorAll('#shWelcome .sh-news:not(#shHioNews)').length, newsOpen: [...document.querySelectorAll('#shWelcome .sh-news p')].every(vis), readMore: !!document.querySelector('#shWelcome [data-sh-more]'),
      events: document.querySelectorAll('#shUpcoming .sh-ev').length, sign: !!document.querySelector('#shUpcoming [data-sh-sign="ev2"]'), youreIn: /You're in · Starting hole 4A/.test(document.getElementById('shUpcoming').innerText),
      nums: [...document.querySelectorAll('#shHcp .sh-tv:not([hidden]) .sh-nums b')].map(b => b.textContent), labels: [...document.querySelectorAll('#shHcp .sh-tv:not([hidden]) .sh-nums span')].map(b => b.textContent).join('|'), hl: (document.querySelector('#shHcp .sh-tv:not([hidden]) .sh-hl') || {}).innerText || '', tee: (document.getElementById('shTeeSel') || {}).value, loaded: document.getElementById('shHcp').innerText, hcsub: (document.querySelector('#shHcp .sh-tv:not([hidden]) .sh-hcsub') || {}).textContent || '', scoresBtn: vis(document.getElementById('shScoresBtn')),
      season: document.getElementById('shSeason').innerText.replace(/\s+/g, ' '),
      ec: shown(/^My Event\s*Center$/i), play: shown(/Play a round now/), hcWhy: shown(/How did I get this handicap/), other: shown(/^Playing somewhere else/), hioCard: vis(document.getElementById('bbsCM')),
      tiles, side: document.documentElement.scrollWidth <= innerWidth, menuBtn: vis(document.getElementById('shMenuBtn')), ev27bar: vis(document.getElementById('bbsEv27Bar')) };
  }, vis);
  const o = s.order;
  /* S-014 (Kevin, Dec 9 2026), phone order changed Dec 16 2026 (Kurt via Kevin): phone = All 2027, Welcome/news, events, My Handicap, My Season; 760 px and up = Welcome left, events then My Handicap right. o = [All 2027, Welcome, Upcoming, My Handicap] */
  ok(o.every(x => x >= 0) && o[0] < o[2] && o[2] < o[3] && (w >= 760 ? (s.upL > s.welL && Math.abs(o[1] - o[2]) < 4) : o[0] < o[1] && o[1] < o[2]), w + ' S-014 layout: ' + (w >= 760 ? 'Welcome left; events, My Handicap right' : 'All 2027, Welcome, then events, My Handicap, My Season') + ' (' + JSON.stringify(o) + ')');
  ok(s.seaT > s.hcpT && (w < 760 || Math.abs(s.seaL - s.hcpL) < 4), w + ' S-014: My Season under My Handicap (same column)');
  ok(s.news === 3 && s.newsOpen && s.readMore, w + ' Welcome: 3 news items open, long text has Read more');
  ok(s.events === 2 && s.sign && s.youreIn, w + ' S-014: the next TWO events, Sign Up on one, You\'re in with the hole on the other');
  ok(JSON.stringify(s.nums) === '["12.4","12","10","10"]' && s.labels === 'GHIN Handicap Index|Course Handicap (White)|MGA Tournament Handicap|MGA Competition Handicap' && /10\s*MGA Competition Handicap/.test(s.hl) && s.scoresBtn, w + ' Kevin + Kurt Dec 7: four numbers, the 4th (Plays to, the lower one) highlighted, on his own White tee (' + JSON.stringify(s.nums) + ' ' + s.labels + ')');
  ok(!s.hcsub && !/Plays to|Score Average/.test(s.labels), w + ' S-014: no working line on the home tile (' + s.hcsub + ')');
  await page.selectOption('#shTeeSel', '0'); await page.waitForTimeout(200);
  const b = await page.evaluate(() => ({ nums: [...document.querySelectorAll('#shHcp .sh-tv:not([hidden]) .sh-nums b')].map(x => x.textContent), views: document.querySelectorAll('#shHcp .sh-tv:not([hidden])').length }));
  ok(JSON.stringify(b.nums) === '["12.4","16","14","14"]' && b.views === 1, w + ' picking the Black tee box changes Course, MGA Tournament and Plays to (' + JSON.stringify(b.nums) + ')');
  await page.selectOption('#shTeeSel', '2'); await page.waitForTimeout(200);
  ok(s.tee === '2' && /Handicaps loaded/.test(s.loaded), w + ' starts on his own tee (White) and shows the date of the last handicap load');
  ok(/412\.5 points/.test(s.season) && /14th place of 120/.test(s.season) && /187\.5 out of 1st/.test(s.season) && /out of top/.test(s.season) && /Hole in One Club/.test(s.season) && /📊 My Results/.test(s.season), w + ' My Season (Kurt, Dec 16 2026): POY points, place, out of 1st, out of top 24, Hole in One Club, My Results icon (' + s.season + ')');
  ok(!s.ec && !s.play && !s.hcWhy && !s.other && !s.hioCard, w + ' no My Event Center, Play a round, How did I get this handicap, Playing somewhere else or HIO card on the home');
  ok(!s.tiles.some(t => /calendar|news|routes\.help/.test(t)) && s.tiles.some(t => /results/.test(t)) && s.tiles.some(t => /policies/.test(t)), w + ' tiles: no Calendar, News or Help; Results and Policies stay');
  ok(s.side && s.menuBtn && !s.ev27bar, w + ' no sideways scroll, ☰ in the header, the old 2027 bar is folded into the home');
  if (w === 390) await page.screenshot({ path: '/tmp/w/sterhome-390.png', fullPage: true });
  // menu
  await page.click('#shMenuBtn'); await page.waitForTimeout(400);
  const items = await page.evaluate(() => [...document.querySelectorAll('#shMenu [data-sh-m]')].map(b => b.textContent.trim()));
  ok(items.some(x => /My Event Center/.test(x)) && !items.some(x => /Admin/.test(x)), w + ' menu: My Event Center (Admin is a tile) (' + items.join(', ') + ')');
  const tl = await page.evaluate(() => [...document.querySelectorAll('#shHome .sh-t')].map(b => b.textContent.trim()));
  ok(JSON.stringify(tl.slice(0, 2)) === '["MGA HOME","MGA ADMIN"]' && (tl.length === 2 || (tl.length === 3 && /VIDEOS/.test(tl[2]))), w + ' board member: MGA HOME and MGA ADMIN tiles, then How-to VIDEOS (Dec 15 2026) (' + tl + ')');
  await page.click('#shMenu [data-sh-m="ec"]'); await page.waitForTimeout(400);
  ok((await page.evaluate(() => window.__nav)).includes('/dashboard') && await page.evaluate(() => document.getElementById('shMenu').hidden), w + ' My Event Center goes to /dashboard and the menu shuts');
  await page.click('#shAdm'); await page.waitForTimeout(300);
  ok((await page.evaluate(() => window.__nav)).includes('/board'), w + ' MGA ADMIN goes to /board');
  // Read more
  await page.click('#shWelcome [data-sh-more]'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => !document.querySelector('#shN0.sh-cut')), w + ' Read more opens the whole news item');
  // Sign Up
  await page.click('#shUpcoming [data-sh-sign="ev2"]'); await page.waitForTimeout(1500);
  ok(await page.evaluate(() => !!document.getElementById('cmGo') && /Sample Event 2/.test(document.getElementById('app').innerText)), w + ' Sign Up opens the Sign Up screen for that event');
  ok(await page.evaluate(() => !document.getElementById('shHome') && !document.querySelector('#app.sh-on')), w + ' the new home is gone on other screens');
  // scores
  await page.evaluate(() => go('home')); await page.waitForSelector('#shScoresBtn'); await page.waitForTimeout(800);
  await page.click('#shScoresBtn'); await page.waitForTimeout(1200);
  let r = await page.evaluate(() => ({ h: (document.querySelector('#app h2') || {}).textContent, rows: document.querySelectorAll('#shList .sh-row').length, t: (document.querySelector('#shList') || {}).innerText || '' }));
  ok(/My MGA Tournament Scores/.test(r.h) && r.rows === 4 && /Gross 80/.test(r.t), w + ' My scores: my three rows with Gross and Net and one missed event (' + r.rows + ')');
  ok(/Gross 80\s*Counts as 86/.test(r.t) && (r.t.match(/Counts as/g) || []).length === 1, w + ' Kevin Dec 6: a Birdie Mania score shows gross and "Counts as" (moved to the White tee); others do not');
  r = await page.evaluate(() => ({ y: window.__scY, sub: (document.querySelector('#app h2 ~ p.muted') || {}).textContent || '', first: ((document.querySelector('#shList .sh-row') || {}).innerText || '').replace(/\s+/g, ' ') }));
  ok(r.y === 'last12' && /Last 12 months/.test(r.sub) && /3 of 4 MGA events played/.test(r.sub), w + ' P1 item 3: last 12 months, "3 of 4 MGA events played" (' + r.sub + ')');
  ok(/Sample Tournament 3/.test(r.first) && /did not play/.test(r.first), w + ' P1 item 3: the missed event is in date order as "did not play" (' + r.first + ')');
  await page.click('[data-sh-mode="all"]'); await page.waitForTimeout(400);
  /* Kevin, Dec 15 2026: Everyone is by player (one line each, tap to open), not one long list of rounds */
  r = await page.evaluate(() => ({ g: [...document.querySelectorAll('#shList details.sh-pg')].map(d => ({ s: d.querySelector('summary').innerText.replace(/\s+/g, ' '), open: d.open, rows: d.querySelectorAll('.sh-row').length })), all: !!document.getElementById('shShowAll') }));
  const meG = r.g.find(x => /Sample Member \(you\)/.test(x.s)) || {};
  ok(r.g.length === 12 && !r.all && r.g.every(x => !x.open) && meG.rows === 3 && /3 scores/.test(meG.s), w + ' Everyone: 12 players, closed, mine marked (you) with 3 scores — ' + JSON.stringify(meG));
  await page.click('#shList details.sh-pg >> nth=1'); await page.waitForTimeout(200);
  ok(await page.evaluate(() => { const d = document.querySelectorAll('#shList details.sh-pg')[1]; return d.open && /Gross \d+/.test(d.innerText); }), w + ' a tap on a name opens that player\'s scores');
  await page.fill('#shFind', 'Player 13'); await page.waitForTimeout(400);
  ok(await page.evaluate(() => document.querySelectorAll('#shList details.sh-pg').length === 1 && document.querySelector('#shList details.sh-pg').open && document.querySelectorAll('#shList .sh-row').length === 1 && document.activeElement && document.activeElement.id === 'shFind'), w + ' Find narrows to one player, opens him, and keeps the box in focus');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), w + ' scores screen: no sideways scroll');
  ok(!errs.length, w + ' no page errors ' + JSON.stringify(errs).slice(0, 200));
  await browser.close();
  // a club that is not Sterling: today's home
  ({ browser, page, errs } = await run(w, false));
  const n = await page.evaluate(() => ({ sh: !!document.getElementById('shHome'), menu: !!document.getElementById('shMenuBtn') && !document.getElementById('shMenuBtn').hidden, stats: !!document.querySelector('#app .h1-stats'), tiles: [...document.querySelectorAll('#app .grid > button')].map(b => b.getAttribute('onclick') || '') }));
  ok(!n.sh && !n.menu && n.stats && n.tiles.some(t => /calendar/.test(t)) && n.tiles.some(t => /routes\.help/.test(t)), w + ' a club that is not Sterling keeps today\'s home');
  ok(!errs.length, w + ' no page errors');
  await browser.close();
}
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
