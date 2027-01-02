// One group, more than one format (Kevin, Jan 1 2027): two partners on a 2-man Modified Pinehurst card, the third player on his own. Runs the site's real server
// code (holesInfo, holesSides, holesSave, holesSetTee, roundStart, roundSides, roundInfo, liveLeaderboard, teeShots) against an in-memory store
// with made-up players. Also: picking Pinehurst brings Pinehurst up, every other format says what it is, and nothing changes on a Sterling MGA event.
// usage: node --import ./tests/local/wixsim/register.mjs tests/local/play-sides.mjs
import { db } from './wixsim/store.mjs';
import { club, event, as, who, checker, card, PAR, SI, ORG } from './wixsim/mga-sample.mjs';
console.warn = console.error = () => {};
const { ok, done } = checker('one group, two formats');
const M = await import('../../src/backend/mga.web.js'), S = await import('../../src/backend/playSides.js'), H = await import('../../src/backend/handicaps.js');
const say = r => (r instanceof Error ? r.message : (r && r.say) || ''), tryIt = p => p.catch(e => e);
const GR = 'sample-golfer', EV = 'ev-practice', HOST = who.player(3), host = f => as(HOST, f);
/** A golfer's own game the way the games page makes one: three names, no member ids, "plays gross" until an index is typed. */
function game(format, extra) {
  db.put('Organizations', [{ _id: GR, title: 'Sam Dunn', type: 'individual golfer', settings: { games: true, notMGA: true, adminList: [{ name: 'Sam Dunn', email: HOST.email }] } }]);
  db.put('Events', [{ _id: EV, organizationId: GR, title: 'Sample practice', format, courseId: 'courses:sterling', courseName: 'Sample Course', teeName: 'White', status: 'open', season: 2027, startDate: new Date('2027-01-02T12:00:00Z'), endDate: new Date('2027-01-02T12:00:00Z'), ...extra }]);
  db.put('Entries', [['host', 'Sam Dunn'], ['lee', 'Lee Partner'], ['pat', 'Pat Ownball']].map(([p, n]) => ({ _id: 'kg-' + p, organizationId: GR, eventId: EV, memberId: null, playerName: null, guestName: n, isGuest: true, teamId: null, status: 'entered', tournamentHandicap: 0, guestNoHandicap: true, gamesPid: p })));
}
const pair = [{ format: '2-man Modified Pinehurst', keys: ['kg-host', 'kg-lee'] }];
const score = (k, i) => db.get('Scores', EV + '-d1-' + k), E = k => db.get('Entries', k);

// ---- the rules
ok(S.listedFormat('Pinehurst') === '2-man Modified Pinehurst' && S.listedFormat('2-Man Modified Pinehurst') === '2-man Modified Pinehurst' && S.listedFormat('Chapman') === '2-man Pinehurst, one ball', 'Pinehurst means the modified one the MGA plays; Chapman is the one-ball kind');
ok(S.listedFormat('2-person best ball') === '2-man best ball' && S.listedFormat('Shamble') === 'Shamble' && S.listedFormat('4-person scramble') === '4-man scramble' && S.listedFormat('3-person scramble') === '3-man scramble' && S.listedFormat("Captain's choice") === '4-man scramble' && S.listedFormat('Alternate shot') === 'Alternate shot', 'every other team format on the list is known by the words the event form uses');
ok(['Stroke play', '', null, 'Stableford', 'Open format'].every(f => S.listedFormat(f) === ''), 'stroke play and the like stay one card a player');
ok(S.SIDE_FORMATS.every(f => S.sideKind(f.name) === (/one ball|scramble|alternate/i.test(f.name) ? 'one' : 'own') && f.how), 'each format keys every score or one team score, and says how it is played');

// ---- his round
club(); game('Pinehurst');
let d = await host(() => M.holesInfo(EV, 1));
ok(d.sides && d.sides.can && d.sides.want === '2-man Modified Pinehurst' && d.players.every(p => p.side === null), 'an event whose format is Pinehurst asks for the partners, starting on Modified Pinehurst');
await host(() => M.holesSetTee(EV, 'kg-host', 'White', '10', 1)); db.put('Entries', [{ ...E('kg-lee'), hhTee: 'White', hhIndex: 16 }]); // Lee's index was typed before this fix: it never counted
ok(E('kg-host').guestNoHandicap === false && E('kg-host').tournamentHandicap === 10, 'an index typed for a golfer added by name counts (it stayed "plays gross" before)');
let r = await host(() => M.holesSides(EV, 1, pair)); ok(r.ok, 'sides saved');
d = await host(() => M.holesInfo(EV, 1)); const P = k => d.players.find(p => p.key === k);
ok(P('kg-host').side.id === P('kg-lee').side.id && P('kg-host').side.format === '2-man Modified Pinehurst' && P('kg-pat').side.id === 'own', 'two share a Pinehurst card, the third has his own');
ok(P('kg-lee').hcp === 16 && P('kg-lee').gross === false, 'an index typed earlier counts once the sides are set');
const A = card(1), B = card(2), C = card(4);
const key = (h, rows) => host(() => M.holesSave(EV, 1, h, rows));
for (let h = 1; h <= 18; h++) await key(h, [{ key: 'kg-host', score: A[h - 1], was: '', stats: { fw: h % 3 ? 'left' : 'hit', putts: 2 } }, { key: 'kg-lee', score: B[h - 1], was: '', stats: { fw: 'right' } }, { key: 'kg-pat', score: C[h - 1], was: '' }]);
const low = A.map((v, i) => Math.min(v, B[i])), so = (hc, i) => H.strokesOnHole(hc, SI[i], 18), net = A.map((v, i) => Math.min(v - so(10, i), B[i] - so(16, i))), sum = a => a.reduce((x, y) => x + y, 0), sid = P('kg-host').side.id;
let t = score(sid), own = score('kg-pat');
ok(t && t.gross === sum(low) && t.net === sum(net) && JSON.stringify(t.holes) === JSON.stringify(low) && JSON.stringify(t.netHoles) === JSON.stringify(net), `the pair's card: low gross ${sum(low)} and low net ${sum(net)}, hole by hole, matches my own math (${t && t.gross}, ${t && t.net})`);
ok(t.players.length === 2 && JSON.stringify(t.players.find(p => p.entryId === 'kg-host').holes) === JSON.stringify(A) && JSON.stringify(E('kg-lee').holeScores) === JSON.stringify(B), 'every score of both partners is kept, counted or not');
ok(own && own.gross === sum(C) && own.holes.length === 18 && !own.players, 'the third player has his own total on his own card');
ok(!score('kg-host') && !score('kg-lee'), 'neither partner is also posted as an individual');
ok(t.sides && own.sides && !t.memberId, 'the round is marked so it never counts as an MGA handicap round');
const BM = await import('../../src/backend/birdieMania.js'); ok(BM.scoreForHandicap({ _id: 'x' }, { sides: true, gross: 80 }, 80, {}).skip, 'and the handicap math leaves it out');
const lb = await M.liveLeaderboard(EV);
ok(lb.flights.length === 2 && lb.flights.some(f => f.name === '2-man Modified Pinehurst' && f.rows.length === 1 && f.rows[0].name === 'Sam Dunn / Lee Partner' && f.rows[0].gross === sum(low) && f.rows[0].netToPar === sum(net) - sum(PAR)) && lb.flights.some(f => f.name === 'Own ball' && f.rows.length === 1 && f.rows[0].gross === sum(C)), 'live board: the pair on one line with its best ball, the third player in his own part');

// a hole cleared takes the pair's total down; back in, it returns
await key(18, [{ key: 'kg-lee', score: '', was: B[17] }]); ok(!score(sid) && score('kg-pat'), 'a hole cleared: no pair total until it is back'); await key(18, [{ key: 'kg-lee', score: B[17], was: '' }]); ok(score(sid) && score(sid).gross === sum(low), 'typed again: the total is back');
// changing his mind
r = await host(() => M.holesSides(EV, 1, [])); ok(r.ok && !score(sid) && score('kg-host').gross === sum(A) && score('kg-lee').gross === sum(B), 'everyone on his own ball: three own totals, the pair\'s is gone');
r = await host(() => M.holesSides(EV, 1, [{ format: '2-man scramble', keys: ['kg-host', 'kg-pat'] }])); ok(r.ok && !score('kg-host') && score('kg-lee'), 'a one-ball side waits until the partners\' scores agree, and posts no wrong total');
// refusals, in words
ok(/takes 2 players/.test(say(await host(() => M.holesSides(EV, 1, [{ format: '2-man Modified Pinehurst', keys: ['kg-host'] }])))) && /two sides/.test(say(await host(() => M.holesSides(EV, 1, [pair[0], { format: '2-man best ball', keys: ['kg-lee', 'kg-pat'] }])))) && /Pick a format/.test(say(await host(() => M.holesSides(EV, 1, [{ format: 'nope', keys: ['kg-host', 'kg-lee'] }])))), 'one player on a pair, a player on two sides and no format are refused in plain words');
db.put('Entries', [{ ...E('kg-pat'), guestName: 'Sam Eads' }]); ok(/organizer/.test(say(await as(who.player(4), () => M.holesSides(EV, 1, pair)))), 'a player who is not the organizer cannot change it');

// every team format, a pair of players: the card that comes up
for (const [f, kind] of [['2-person best ball', 'own'], ['Shamble', 'own'], ['2-person scramble', 'one'], ['Alternate shot', 'one'], ['Chapman', 'one'], ['Pinehurst', 'own']]) { club(); game(f); const x = await host(() => M.holesInfo(EV, 1)), w = x.sides.formats.find(q => q.name === x.sides.want); await host(() => M.holesSides(EV, 1, [{ format: w.name, keys: ['kg-host', 'kg-lee'] }])); for (let h = 1; h <= 18; h++) await key(h, [{ key: 'kg-host', score: A[h - 1], was: '' }, { key: 'kg-lee', score: kind === 'one' ? A[h - 1] : B[h - 1], was: '' }]); const row = score('s1'); ok(w.kind === kind && row && row.gross === (kind === 'one' ? sum(A) : sum(low)) && row.format === w.name, f + ': ' + (kind === 'own' ? 'both scores keyed, the lower counts' : 'one team score') + ' (' + (row && row.gross) + ')'); }
club(); game('Stroke play'); d = await host(() => M.holesInfo(EV, 1)); ok(d.sides.want === '' && !d.sides.mixed, 'stroke play asks nothing'); game('Stroke play', { gameSettings: { mixedFormats: true } }); d = await host(() => M.holesInfo(EV, 1)); ok(d.sides.mixed, 'an event built with "No, more than one format" says so');
for (let h = 1; h <= 18; h++) await key(h, [{ key: 'kg-host', score: A[h - 1], was: '' }]); ok(score('kg-host') && score('kg-host').gross === sum(A) && !score('kg-host').sides, 'an event where nobody set it scores exactly as before');

// ---- Play a round
club(); const CID = 'courses:sterling', ps = ['Sam Dunn', 'Lee Partner', 'Pat Ownball'].map(name => ({ name, tee: 'White', index: '12' }));
r = await host(() => M.roundStart({ courseId: CID, date: '2027-01-02', players: ps, sides: [{ format: '2-man Modified Pinehurst', names: ['Sam Dunn', 'lee partner'] }] })); ok(r.ok && r.id, 'a round starts with two formats');
d = await host(() => M.roundInfo(r.id)); ok(d.sides.can && d.players[0].side.id === d.players[1].side.id && d.players[2].side.id === 'own', 'it comes back with the pair together and the third on his own');
ok(/takes 2 players/.test(say(await host(() => M.roundStart({ courseId: CID, players: ps, sides: [{ format: '2-man Modified Pinehurst', names: ['Sam Dunn'] }] })))), 'a pair of one is refused before the round is made'); ok(new Set(db.all('PlayerRounds').map(x => x.roundId)).size === 1, 'and no half-made round is left');
await host(() => M.roundSave(r.id, 1, d.players.map((p, i) => ({ key: p.key, score: 4 + i, was: '', stats: { fw: ['left', 'hit', 'ob'][i] } })))); await host(() => M.roundSides(r.id, [{ format: '2-man best ball', keys: [d.players[1].key, d.players[2].key] }]));
const d2 = await host(() => M.roundInfo(r.id)); ok(d2.players[0].side.id === 'own' && d2.players[1].side.format === '2-man best ball' && d2.players[1].holes[0] === 5 && d2.players[1].stats[0].fw === 'hit', 'changing it mid-round keeps every score and tee shot');
const r0 = await host(() => M.roundStart({ courseId: CID, players: ps })); d = await host(() => M.roundInfo(r0.id)); ok(d.players.every(p => p.side === null), 'a round started without it is as before');

// ---- where the drives go
if (M.teeShots) {
  game('Pinehurst'); await host(() => M.holesSides(EV, 1, pair)); for (let h = 1; h <= 4; h++) await key(h, [{ key: 'kg-host', score: 4, was: '', stats: { fw: 'left' } }, { key: 'kg-lee', score: 4, was: '', stats: { fw: 'hit' } }, { key: 'kg-pat', score: 5, was: '', stats: { fw: 'pen' } }]);
  const ts = await host(() => M.teeShots()), g = n => ts.people.find(p => p.name === n), shots = n => (g(n) ? g(n).rounds.flatMap(x => x.tee.filter(Boolean)) : []);
  ok(ts.people.length === 3 && ts.people[0].name === 'Sam Dunn' && ts.people[0].me, 'tee shots: everyone he played with, himself first');
  ok(shots('Sam Dunn').filter(x => x === 'left').length === 4 + 1 - (PAR[3] === 3 ? 1 : 0) && shots('Lee Partner').every(x => x === 'hit') && shots('Pat Ownball').includes('pen') && shots('Pat Ownball').includes('ob'), 'events and rounds together, each player\'s own drives, par 3s left out');
  const other = await as(who.player(9), () => M.teeShots()); ok(!other.people.length, 'somebody who was not there sees none of it');
}

// ---- My Stats: a score made on a partner's tee shot is not his own ball, so only the tee shot counts
{ const U = await import('../../src/backend/statsRollup.js'), P2 = await import('../../src/backend/playerStats.web.js'); const rd = { id: 'a', pars: PAR, holes: A, stats: A.map(() => ({ fw: 'left', putts: 2 })) }, x = U.rollUp([{ ...rd, teeOnly: true }]), y = U.rollUp([rd]), n = PAR.filter(p => p > 3).length; ok(x.scoringAvg === null && x.gir[1] === 0 && x.fairways[1] === n && x.teeMiss.left === n && y.scoringAvg === sum(A), 'My Stats: a Pinehurst round counts the drives and leaves the scoring average alone');
  club(); const nm = await host(() => M.roundsMine()).then(q => q.me.name); const mk = async sd => { const q = await host(() => M.roundStart({ courseId: CID, players: [{ name: nm, tee: 'White', index: '12' }, { name: 'Lee Partner', tee: 'White', index: '12' }], sides: sd })); const inf = await host(() => M.roundInfo(q.id)); for (let h = 1; h <= 18; h++) await host(() => M.roundSave(q.id, h, [{ key: inf.players[0].key, score: 5, was: '', stats: { fw: 'hit' } }])); };
  await mk([{ format: '2-man Modified Pinehurst', names: [nm, 'Lee Partner'] }]); let z = await host(() => P2.playerStatsMine()); ok(z.summary.scoringAvg === null && z.summary.fairways[0] === n, 'on the page too'); await mk([{ format: 'Alternate shot', names: [nm, 'Lee Partner'] }]); await mk([]); z = await host(() => P2.playerStatsMine()); ok(z.summary.scoringAvg === 90 && z.summary.rounds18 === 1 && z.summary.fairways[0] === 2 * n, 'own-ball rounds count in full, a one-ball round not at all'); }

// ---- the Sterling MGA's events: nothing of this
club(); const ev = event('pinehurst', { scored: false }); d = await as(who.board1, () => M.holesInfo(ev._id, 1)); ok(!('sides' in d) && d.players.every(p => p.side === null), 'an MGA event never asks'); ok(/board sets/.test(say(await as(who.board1, () => M.holesSides(ev._id, 1, [])))) && !db.all('Entries').some(e => e.playSides), 'and refuses it');
db.put('Entries', db.all('Entries').filter(e => e.eventId === ev._id).slice(0, 2).map(e => ({ ...e, playSides: { d1: { id: 'own', format: 'Own ball' } } }))); const k1 = ev._id + '-e1', k2 = ev._id + '-e2'; for (let h = 1; h <= 18; h++) await as(who.board1, () => M.holesSave(ev._id, 1, h, [{ key: k1, score: A[h - 1], was: '' }, { key: k2, score: B[h - 1], was: '' }])); const mt = db.get('Scores', ev._id + '-d1-' + ev._id + '-t1'); ok(mt && mt.gross === sum(low) && !mt.sides, 'even with a stray setting on a row, an MGA pair scores by the board\'s set-up');
done();
