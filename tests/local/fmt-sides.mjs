// The format box and the side card together (Kevin, Jan 1 2027: "pick who plays what", Modified Pinehurst with team low gross and low net): the words under a format say
// what the site can really do with it, before and after the partners are picked. Whichever of the two goes live first, this test stops a publish that has both but not
// the lines that join them (merge branch format-two). The real server code on an in-memory store, made-up names only.
// usage: node --import ./tests/local/wixsim/register.mjs tests/local/fmt-sides.mjs
import fs from 'node:fs';
import { db } from './wixsim/store.mjs';
import { club, as, who, checker, card, PAR, SI } from './wixsim/mga-sample.mjs';
console.warn = console.error = () => {};
const { ok, done } = checker('the format box with the side card');
const G = await import('../../src/backend/golfFormats.js');
if (!fs.existsSync(new URL('../../src/backend/playSides.js', import.meta.url))) { ok(G.siteScores(G.knownFormat('Modified Pinehurst')) === 'keep', 'the side card is not in the site: Modified Pinehurst says the scores are kept, no winner'); done(); process.exit(process.exitCode || 0); }
const S = await import('../../src/backend/playSides.js'), T = await import('../../src/backend/teamBall.js'), H = await import('../../src/backend/handicaps.js'), M = await import('../../src/backend/mga.web.js'), B = await import('../../src/backend/board.web.js');
const GR = 'sample-golfer', HOST = who.player(3), host = f => as(HOST, f), info = name => ({ format: name, gameSettings: { formatInfo: G.formatInfo(name, G.knownFormat(name)) } });
// ---- what each name starts on
for (const [n, x] of Object.entries(G.CARD)) ok(S.sideFormat(x) && T.teamBallKind(x) === 'own' && G.siteScores(G.knownFormat(n)) === 'team', n + ' is scored by the side card as ' + x);
const want = n => G.sideWant(info(n), S.listedFormat);
ok(want('2-man Modified Pinehurst') === '2-man Modified Pinehurst' && want('2-man Pinehurst (Chapman)') === '2-man Pinehurst, one ball' && want('2-man best ball') === '2-man best ball' && want('3-man Shamble') === 'Shamble' && want('3-man scramble') === '3-man scramble' && want('Alternate shot') === 'Alternate shot', 'a format from the box starts on its own card');
ok(['4-person best ball', 'Irish four ball', 'Best ball match play', 'Alternate shot match play', '5-person scramble', 'Shootout scramble', 'One-person scramble', 'Stableford', 'Stroke play', 'Skins', 'Wolf', 'Greensomes'].every(n => want(n) === ''), 'one the side card would score another way never starts as a 2-man best ball or a scramble: ' + ['4-person best ball', 'Irish four ball', 'Best ball match play', 'Alternate shot match play', '5-person scramble', 'Shootout scramble', 'One-person scramble', 'Stableford', 'Stroke play', 'Skins', 'Wolf', 'Greensomes'].filter(n => want(n)).join(', '));
ok(want('Pinehurst') === '2-man Modified Pinehurst' && G.sideWant({ format: 'Pinehurst' }, S.listedFormat) === '2-man Modified Pinehurst' && G.formatNote(info('Pinehurst')).scores === 'team', 'plain “Pinehurst”, typed and saved as it is, or from before the box: Modified, as the club plays it');
ok(G.formatNote({ ...info('2-man Modified Pinehurst'), gameSettings: { formatInfo: { ...info('2-man Modified Pinehurst').gameSettings.formatInfo, scores: 'keep' } } }).scores === 'team', 'an event saved before the side card was in the site follows');
// ---- a round, start to finish, on an event made with the box
club(); db.put('Organizations', [{ _id: GR, title: 'Sam Dunn', type: 'individual golfer', settings: { games: true, notMGA: true, adminList: [{ name: 'Sam Dunn', email: HOST.email }] } }]);
const make = async (title, format, pick) => { const { eventId: e } = await host(() => B.groupAddEvent(GR, { title, startDate: '2027-01-09', format, formatPick: pick || {}, status: 'open' })); db.put('Events', [{ ...db.get('Events', e), courseId: 'courses:sterling', courseName: 'Sample Course', teeName: 'White', season: 2027 }]);
  db.put('Entries', [['a', 'Sam Dunn', 10], ['b', 'Lee Partner', 16], ['c', 'Pat Ownball', 4]].map(([k, n, h]) => ({ _id: e + k, organizationId: GR, eventId: e, memberId: null, guestName: n, isGuest: true, teamId: null, status: 'entered', tournamentHandicap: h, hhTee: 'White', hhIndex: h }))); return e; };
const C = [card(1), card(2), card(4)], key = async e => { for (let h = 1; h <= 18; h++) await host(() => M.holesSave(e, 1, h, ['a', 'b', 'c'].map((k, i) => ({ key: e + k, score: C[i][h - 1], was: '' })))); };
const sum = a => a.reduce((x, y) => x + y, 0), low = C[0].map((v, i) => Math.min(v, C[1][i])), net = C[0].map((v, i) => Math.min(v - H.strokesOnHole(10, SI[i], 18), C[1][i] - H.strokesOnHole(16, SI[i], 18))), rows = d => d.flights.flatMap(f => f.rows);
let e = await make('Pinehurst day', '2-man Modified Pinehurst'), p = await host(() => B.groupPage(GR, e)), d = await host(() => M.holesInfo(e, 1));
ok(p.event.formatNote.says === G.SCORE_WORDS.team && /low gross and low net/.test(p.event.formatNote.says), 'the event page: ' + p.event.formatNote.says);
ok(d.sides.want === '2-man Modified Pinehurst', 'scoring asks for the partners, starting on Modified Pinehurst');
await key(e); let L = await M.liveLeaderboard(e);
ok(L.fmtNote && /Pick who plays together/.test(L.fmtNote.says) && !L.official && rows(L).every(r => r.net === null && r.netToPar === null && r.pos === ''), 'partners not picked yet: no places and no net on the live board, and it says to pick them');
await host(() => M.holesSides(e, 1, [{ format: '2-man Modified Pinehurst', keys: [e + 'a', e + 'b'] }])); L = await M.liveLeaderboard(e);
const pair = rows(L).find(r => r.name === 'Sam Dunn / Lee Partner'), own = rows(L).find(r => r.name === 'Pat Ownball');
ok(!L.fmtNote && pair && pair.gross === sum(low) && pair.netToPar === sum(net) - sum(PAR) && own && own.gross === sum(C[2]), `partners picked: the note is gone, the pair has low gross ${sum(low)} and low net ${sum(net)}, the third player his own ball`);
ok(!(await host(() => M.captureInfo(e).catch(() => ({})))).fmtNote, 'the scorecards page does not say otherwise');
// one ball: gross order with and without sides
e = await make('Chapman day', '2-man Pinehurst (Chapman)'); d = await host(() => M.holesInfo(e, 1)); L = await M.liveLeaderboard(e); ok(d.sides.want === '2-man Pinehurst, one ball' && L.fmtNote.order === 'gross', 'the one-ball Pinehurst: its own card, and the board says gross order');
// formats the side card does not work out
for (const [f, pick] of [['4-person best ball'], ['Stableford'], ['Sunday Mixer', { teach: { h: 'Two-man teams, add both scores on the back nine.', z: 2, b: 'own', w: 'low' } }]]) { e = await make('Day ' + f, f, pick); d = await host(() => M.holesInfo(e, 1)); await key(e); L = await M.liveLeaderboard(e); ok(d.sides.want === '' && /does not work out the winner/.test(L.fmtNote.says) && rows(L).every(r => r.pos === '' && r.netToPar === null), f + ': nothing is guessed, no places, and it says so');
  await host(() => M.holesSides(e, 1, [{ format: '2-man best ball', keys: [e + 'a', e + 'b'] }])); L = await M.liveLeaderboard(e); ok(L.fmtNote && rows(L).every(r => r.pos === '' && r.netToPar === null), f + ': nor after partners are picked on another card'); }
e = await make('Strokes', 'Stroke play'); await key(e); L = await M.liveLeaderboard(e); ok(!L.fmtNote && rows(L).every(r => r.pos !== ''), 'stroke play: ranked, as before');
done();
