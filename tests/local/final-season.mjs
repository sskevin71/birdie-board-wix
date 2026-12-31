// The final 2026 money and points list is the record on every screen that shows a 2026 season total (Kevin, Dec 31 2026).
// Loads the real list (data/sterling/money-list/money-list-2026.json) through the site's own loader into an in-memory store, with
// made-up members and event rows that add up to something else, and opens the site's real code for each screen.
// usage: node --import ./tests/local/wixsim/register.mjs tests/local/final-season.mjs
import fs from 'fs';
import { db } from './wixsim/store.mjs';
import { club, event, posted, as, who, checker, ORG } from './wixsim/mga-sample.mjs';
const { ok, done } = checker('final 2026 list');
const B = await import('../../src/backend/board.web.js'), M = await import('../../src/backend/mga.web.js'), F = await import('../../src/backend/finalSeason.js');
const list = JSON.parse(fs.readFileSync(new URL('../../data/sterling/money-list/money-list-2026.json', import.meta.url), 'utf8')).rows;
const sum = (a, f) => Math.round(a.reduce((t, x) => t + f(x), 0) * 100) / 100;
ok(list.length === 198 && sum(list, r => r[5]) === 8372.03 && sum(list, r => r[4]) === 62664.03, 'the list on file is the final one: 198 players, 8,372.03 points, $62,664.03');

club(); const ev = event('single', { ev: { resultsPublishedAt: new Date('2027-02-01'), status: 'complete' } }); posted(ev, 50); // published after the list was loaded
const [sp, ca] = list; const put = (id, r) => { const m = db.get('Members', id), [l, f] = r[2].split(', '); db.put('Members', [{ ...m, firstName: f, lastName: l }]); };
put('m1', sp); put('m2', ca);
db.put('PrizeImport', [{ _id: 'ml-2026', eventId: 'money-list-2026', name: '(money list batch)', status: 'pending', asOf: '2026-11-16', rows: list }]);

const p = await as(who.player(0), () => M.poy(2026));
const want = list.map(([rank, tied, n, e, money, pts]) => [(tied ? 'T' : '') + rank, n.split(', ').reverse().join(' ').toLowerCase(), e, money, pts].join('|')).sort().join('\n');
ok(p.list.map(x => [x.rankText, x.name.toLowerCase(), x.events, x.money, x.points].join('|')).sort().join('\n') === want, 'the money list page: every one of the 198 lines as on the final list');
ok(p.addedEvents.length === 0, 'an event published later is never added on top');

const s = await as(who.player(0), () => M.playerSeason('m1', 2026));
ok(s.final && s.events.length === 1 && s.events[0].points === 50, "a player's own page still lists his events");
ok(s.official.points === sp[5] && s.totals.points === sp[5] && s.totals.earnings === sp[4], 'its season total is the final list\'s, not the sum of the events');
const s27 = await as(who.player(0), () => M.playerSeason('m1', 2027)); ok(!s27.final && s27.totals.points === 0, '2027 starts from nothing and adds up its own events');

// the page itself, drawn by the site's own code
const html = JSON.parse(fs.readFileSync(new URL('../../src/public/membersApp.js', import.meta.url), 'utf8').match(/export const \w+ = ("[\s\S]*");\s*$/)[1]);
const from = html.indexOf('routes.player = async'), to = html.indexOf('window.plCard =', from), draw = async data => { const app = {}; const routes = {};
  await new Function('routes', 'app', 'window', 'call', 'esc', 'money', 'pts', 'back', 'dayY', 'yearChips', html.slice(from, to))(routes, app, {}, async n => (n === 'playerSeason' ? data : [2026]), String, n => '$' + n, String, () => '', String, () => '');
  await routes.player('m1:' + data.season); return app.innerHTML; };
const pg = await draw(s), tot = pg.slice(pg.indexOf('Season total'));
ok(tot.includes(`(${sp[3]} events)`) && tot.includes('From the final MGA money list') && tot.includes('$' + sp[4]) && tot.includes('<b>' + sp[5] + '</b>'), 'the Season total line reads ' + sp[3] + ' events, $' + sp[4] + ', ' + sp[5] + ' points');
ok(!(await draw(s27)).includes('From the final MGA money list'), 'and 2027 has no such line');

const f = JSON.stringify(await as(who.board1, () => B.boardFind('player of the year 2026', null)).catch(e => String(e)));
ok(f.includes('"Chris Sparkman"') && f.includes('"$1579.00"') && f.includes('128'), "the board's search shows the final list too");
const st = F.finalStandings(db.all('MoneyList').filter(r => r.season === 2026)), top = st.filter(x => x.inHorseRace);
ok(top.length === 24 && top[23].name === 'Glynn Brown' && st[24].toCutoff === 0.75, 'the top 24 are the final list\'s top 24');
ok(F.isFinalSeason(ORG, 2026) && !F.isFinalSeason(ORG, 2027) && !F.isFinalSeason('another-club', 2026), 'only the Sterling MGA\'s 2026 is closed');
done();
