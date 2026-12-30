// Kevin, Dec 17 2026: "whenever it's a 2-day event, it's typically gross skins per day. So it'd be $40 total. You can't do only
// one day. You have to do both or none." board.web.js skinsData runs one skins game per day per flight ($20 a day each),
// day 2 from Entries.holeRounds.d2; the sign-up / check-in charge is $20 x 2 days (checkIn.js skinsDue). Stubs, no Wix.
import fs from 'fs'; import path from 'path'; import os from 'os'; import { fileURLToPath, pathToFileURL } from 'url';
import assert from 'assert';
const here = path.dirname(fileURLToPath(import.meta.url)), src = path.join(here, '../../src/backend');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sk2-'));
fs.copyFileSync(path.join(src, 'handicaps.js'), path.join(dir, 'handicaps.js'));
fs.writeFileSync(path.join(dir, 'results.js'), fs.readFileSync(path.join(src, 'results.js'), 'utf8').replace("from 'backend/handicaps'", "from './handicaps.js'"));
fs.writeFileSync(path.join(dir, 'skins.mjs'), fs.readFileSync(path.join(src, 'skins.js'), 'utf8').replace("from 'backend/handicaps'", "from './handicaps.js'"));
fs.copyFileSync(path.join(src, 'results.js'), path.join(dir, 'x.js'));
fs.copyFileSync(path.join(src, 'teamHandicap.js'), path.join(dir, 'teamHandicap.js'));
fs.writeFileSync(path.join(dir, 'teamBall.js'), fs.readFileSync(path.join(src, 'teamBall.js'), 'utf8').replace("from 'backend/handicaps'", "from './handicaps.js'"));
const board = fs.readFileSync(path.join(src, 'board.web.js'), 'utf8');
const grab = name => { const i = board.indexOf(name); assert.ok(i >= 0, name); const eol = board.indexOf('\n', i); if (board.slice(i, eol).trim().endsWith('}')) return board.slice(i, eol + 1); let j = board.indexOf('\n}\n', i); return board.slice(i, j + 2); };
const code = [grab('function splitPct'), grab('function skinsPotBuyIn'), grab('function _skinDayHoles'), grab('async function skinsData'), grab('function _skinsFlights')].join('\n');
fs.writeFileSync(path.join(dir, 'harness.mjs'), `import { computeSkins, skinGames, skinTeams } from './skins.mjs'; import { isTeamEvent } from './teamHandicap.js'; import { teamBallKind } from './teamBall.js'; import { scoringDays } from './results.js';
const SA = {}; let DB; export function setDb(d) { DB = d; }
const ALL = async q => q.run();
const wixData = { get: async (c, id) => (DB[c] || []).find(x => x._id === id) || null,
  query: c => { const f = []; const q = { eq: (k, v) => (f.push(r => r[k] === v), q), hasSome: (k, v) => (f.push(r => v.includes(r[k])), q), run: () => (DB[c] || []).filter(r => f.every(g => g(r))) }; return q; } };
${code}
export { skinsData, _skinsFlights };`);
const H = await import(pathToFileURL(path.join(dir, 'harness.mjs')).href);
const pars = [4,5,3,4,3,5,4,3,5,4,4,4,3,5,3,4,5,4], si = [1,7,9,3,17,13,5,15,11,4,8,12,18,14,16,2,6,10];
const ev = { _id: 'ev', format: 'Individual stroke play (2 days)', courseId: 'sterling', details: { skins: 'gross', skinsBuyIn: 20, skinsEntry: 'optin', days: 2 } };
const e = (id, d1, d2) => ({ _id: id, eventId: 'ev', status: 'entered', skins: true, guestName: id, flightNumber: 1, holeScores: d1, holeRounds: d2 ? { d2: { holes: d2 } } : undefined });
const base = pars.slice();
const A1 = base.map((p, i) => i === 0 ? 3 : p), A2 = base.slice();               // A wins hole 1 on day 1
const B1 = base.slice(), B2 = base.map((p, i) => i === 5 ? 4 : p);               // B wins hole 6 on day 2
const C1 = base.slice(), C2 = base.slice();
H.setDb({ Events: [ev], Courses: [{ _id: 'sterling', holePars: pars, mensHoleHandicaps: si }], Entries: [e('A', A1, A2), e('B', B1, B2), e('C', C1, C2)] });
const d = await H.skinsData('ev');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; console.log('ok  ', m); };
ok(d.days === 2 && d.games.length === 2, 'two days: one gross game per day for the flight');
ok(d.games[0].label === 'Day 1 Flight 1 skins' && d.games[1].label === 'Day 2 Flight 1 skins', 'labels name the day');
ok(d.games.every(g => g.pot === 60), 'each day its own pot: 3 players x $20 = $60 a day ($40 a player in all)');
const w1 = d.games[0].holes.filter(h => h.winner).map(h => h.winner.name + h.hole), w2 = d.games[1].holes.filter(h => h.winner).map(h => h.winner.name + h.hole);
ok(w1.join() === 'A1' && w2.join() === 'B6', 'day 1 skin from day 1 holes, day 2 skin from day 2 holes');
const fl = H._skinsFlights(d);
ok(fl[1].day === 2 && fl[1].players.find(p => p.id === 'B').holes[5] === 4, 'payout sheet shows day 2 holes for the day 2 game');
const ev1 = { ...ev, _id: 'ev1', format: 'Individual stroke play', details: { ...ev.details, days: 1 } };
H.setDb({ Events: [ev1], Courses: [{ _id: 'sterling', holePars: pars, mensHoleHandicaps: si }], Entries: [e('A', A1), e('B', B1)].map(x => ({ ...x, eventId: 'ev1' })) });
const d1 = await H.skinsData('ev1');
ok(d1.games.length === 1 && d1.games[0].label === 'Flight 1 skins' && d1.games[0].pot === 40, 'one-day event unchanged');
console.log(n + ' checks, all ok');
