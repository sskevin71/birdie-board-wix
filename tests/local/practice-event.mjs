// A full practice event, start to finish, on made-up players (Kevin, Dec 29 2026, before the Jan 9 Sterling MGA event): the board sets it up,
// players sign up, flights and tee times are made, two people score at the same moment, the board publishes, then publishes again.
// Three of them: the 2-Man Modified Pinehurst (scores typed by hand from the cards, as on Jan 9, and some teams on two phones), an
// individual event and a 2-day event. Runs the site's real server code against an in-memory Wix store; nothing live is touched.
// Every total is worked out again here from the cards, apart from the site's own math, and compared.
// usage: node --import ./tests/local/wixsim/register.mjs tests/local/practice-event.mjs
import { db, jitter, conditions, fault } from './wixsim/store.mjs';
import { club, as, who, checker, card, HCP, SI, PAR } from './wixsim/mga-sample.mjs';
console.warn = console.error = () => {};
const { ok, done } = checker('full practice event');
const B = await import('../../src/backend/board.web.js'), M = await import('../../src/backend/mga.web.js');
const say = r => (r instanceof Error ? r.message : (r && (r.say || (r.ok === false && r.message))) || ''), tryIt = p => p.catch(e => e), sum = a => a.reduce((x, y) => x + y, 0);
const board = (p, f) => tryIt(as(p, f)), K = who.board1, L = who.board2, day = n => new Date(Date.now() + n * 864e5);
// ---- the golf, worked out here by hand rules: strokes by stroke index; a plus player gives strokes back on the easiest holes
const strokes = (h, i) => (h >= 0 ? Math.floor(h / 18) + (SI[i] <= h % 18 ? 1 : 0) : SI[i] > 18 + h ? -1 : 0);
const own = (c, h) => ({ gross: sum(c), net: sum(c) - h });
const pair = (a, ha, b, hb) => ({ gross: sum(a.map((v, i) => Math.min(v, b[i]))), net: sum(a.map((v, i) => Math.min(v - strokes(ha, i), b[i] - strokes(hb, i)))) });

for (const kind of ['pinehurst', 'individual', 'two days']) {
  const team = kind === 'pinehurst', days = kind === 'two days' ? 2 : 1, tag = { pinehurst: '2-Man Modified Pinehurst', individual: 'Individual', 'two days': '2-day' }[kind] + ': ', say1 = (c, t) => ok(c, tag + t);
  fault(null); conditions('throw'); club(); jitter(3);

  // 1. set it up on /board
  const form = { title: 'Sample ' + kind, season: 2027, startDate: day(10), ...(days > 1 ? { endDate: day(11) } : {}), courseId: 'sterling', courseName: 'Sample Course', startType: 'tee times', startTime: '8:30 AM', entryFee: 50, fieldLimit: 72, teamSize: team ? 2 : 1,
    format: team ? '2-Man Modified Pinehurst' : days > 1 ? 'Individual stroke play (2 days)' : 'Individual stroke play', partnerHandicapLimit: 8, signupOpens: day(-1), deadline: day(5), pointsTable: team ? 'team' : 'standard', participationPoints: 2, countsForPOY: true, onlineSignup: true, status: 'open', details: { skins: 'gross', skinsBuyIn: 20, tieRule: 'countback' } };
  const made = await board(K, () => B.boardSaveEvent(form)), id = made && made._id, EV = () => db.get('Events', id);
  say1(!say(made) && id && EV().status === 'open', 'the board sets it up and sign-up opens' + (say(made) ? ' (' + say(made) + ')' : ''));

  // 2. players sign up, all at once; one is signed up by the board
  const N = 24, ups = [];
  if (team) for (let i = 0; i < N; i += 2) ups.push(i === 22 ? board(K, () => B.boardSignUpMember(id, 'm23', ['m24'], null, { skins: true })) : tryIt(as(who.player(i), () => M.signUp(id, ['m' + (i + 2)], undefined, null, { skins: true }))));
  else for (let i = 0; i < N; i++) ups.push(i === 23 ? board(K, () => B.boardSignUpMember(id, 'm24', [], null, {})) : tryIt(as(who.player(i), () => M.signUp(id, [], undefined, null, { skins: true }))));
  const said = (await Promise.all(ups)).map(say).filter(Boolean), field = () => db.all('Entries').filter(e => e.eventId === id), en = i => field().find(e => e.memberId === 'm' + (i + 1));
  say1(!said.length && field().length === N && field().every((e, i, a) => a.findIndex(x => x.memberId === e.memberId) === i), 'everyone signs up at the same moment: 24 players in, nobody twice' + (said.length ? ' (' + said[0] + ')' : ' (' + field().length + ')'));
  const again = await tryIt(as(who.player(0), () => M.signUp(id, team ? ['m2'] : []))); say1(field().length === N && !!say(again), 'signing up a second time is refused: "' + say(again) + '"');
  say1(field().every(e => e.tournamentHandicap === HCP(Number(e.memberId.slice(1)) - 1)) && en(0).tournamentHandicap === -2, 'handicaps are right, the plus 2 included');
  await board(K, () => B.boardSaveEvent({ _id: id, deadline: day(-0.01), status: 'closed' }));

  // 3. flights and tee times, saved, then saved again with a different size
  const plan = await board(K, () => B.boardFlightPlan(id, 8)), fl = plan.flights || [];
  const toSave = p => p.flights.map(f => ({ ...f, players: f.units.flatMap(u => u.entryIds).map(entryId => ({ entryId })) }));
  const s1 = await board(K, () => B.boardSaveFlights(id, toSave(plan))), n1 = db.all('Flights').filter(f => f.eventId === id).length;
  const plan2 = await board(K, () => B.boardFlightPlan(id, 12)), s2 = await board(K, () => B.boardSaveFlights(id, toSave(plan2))), flights = db.all('Flights').filter(f => f.eventId === id);
  const together = !team || field().every(e => field().filter(x => x.teamId === e.teamId).every(x => x.flightNumber === e.flightNumber));
  say1(!say(plan) && !say(s1) && !say(s2) && n1 === fl.length && flights.length === plan2.flights.length && field().every(e => flights.some(f => f.number === e.flightNumber)) && together, 'flights saved twice with different sizes: ' + n1 + ' then ' + flights.length + ' flights, no leftovers, every player in one' + (team ? ', partners together' : ''));
  const st = await board(K, () => B.boardSaveStarts(id, field().map((e, i) => ({ entryId: e._id, start: '8:' + String(30 + Math.floor(i / 4) * 5).padStart(2, '0') + ' AM' })))); say1(!say(st) && field().every(e => /AM/.test(e.teeTime || '')), 'tee times are in');

  // 4. scoring: closed until the board opens it, then two people at the same moment
  const early = await board(K, () => B.boardSaveScores(id, [{ entryId: en(0)._id, gross: 80 }])); say1(/Scoring opens/.test(say(early)), 'too early, and it says so: "' + say(early) + '"');
  for (let d = 1; d <= days; d++) await board(K, () => B.boardScoringTime(id, { day: d, open: true }));
  const C = (i, d) => { const c = card(i, d + (team ? 4 : 0)); if (i % 5 === 2) c[(i * 3 + d) % 18] = PAR[(i * 3 + d) % 18] - 2; return c; }, out = team ? 20 : 17, clash = []; // the player (and his partner) who withdraws
  const phone = async (p, group, d, from, was) => { for (let k = 0; k < 18; k++) { const h = (from + k) % 18 + 1; const rows = group.map(i => ({ key: en(i)._id, score: C(i, d)[h - 1], was: was ? was(i, h) : '' })); const r = await tryIt(as(p, () => M.holesSave(id, d, h, rows))); if (say(r)) throw new Error(say(r)); if ((r.conflicts || []).length) clash.push(...r.conflicts); } };
  const scored = i => i !== out && !(team && i === out + 1);
  for (let d = 1; d <= days; d++) {
    const work = [], phones = team ? [12, 14, 16, 18, 22] : [...Array(N).keys()].filter(i => i % 4 === 0);
    // two phones on the same group, one starting on hole 1 and one on hole 10, both with the right scores: they meet in the middle
    for (const g of phones) { const group = (team ? [g, g + 1] : [g, g + 1, g + 2, g + 3]).filter(scored); work.push(phone(K, group, d, 0), phone(L, group, d, 9)); }
    if (d === days) work.push((async () => { for (const i of team ? [out, out + 1] : [out]) { const r = await board(K, () => B.boardUpdateEntry(en(i)._id, { status: 'WD' })); if (say(r)) throw new Error(say(r)); } })());
    if (team) { // Jan 9: typed by hand from the paper cards. Two people have the same screen open and each types half; every box on the screen is sent
      const teams = [0, 2, 4, 6, 8, 10].map(i => ({ entryId: en(i)._id, day: 1, ...pair(C(i, d), HCP(i), C(i + 1, d), HCP(i + 1)) }));
      const half = (p, mine) => board(p, () => B.boardSaveScores(id, teams.filter(mine).map(t => ({ ...t, was: '', wasNet: '' }))));
      work.push(half(K, (t, i) => i < 3), half(L, (t, i) => i >= 3));
    }
    const rs = (await Promise.all(work)).map(say).filter(Boolean); say1(!rs.length, (days > 1 ? 'day ' + d + ': ' : '') + (team ? '6 teams typed by hand by two people at once, 5 teams on two phones each' : 'every group scored on two phones at once') + (rs.length ? ' (' + rs[0] + ')' : ''));
  }
  say1(!clash.length, 'two phones with the same scores are never asked which is right');
  const holes = (e, d) => (d === 1 ? e.holeScores : ((e.holeRounds || {})['d' + d] || {}).holes) || [], keyed = [...Array(N).keys()].filter(i => scored(i) && (!team || i >= 12));
  say1(keyed.every(i => [...Array(days).keys()].every(x => JSON.stringify(holes(en(i), x + 1)) === JSON.stringify(C(i, x + 1)))), 'all 18 holes of all ' + keyed.length + ' players on phones are there' + (days > 1 ? ', both days' : '') + (team ? ', counted or not' : ''));
  // one hole read wrong off a card: the second phone is shown both, picks, and the total follows
  const w = team ? 12 : 4, h = 7, right = C(w, 1)[h - 1], wrong = right + 1; await as(L, () => M.holesSave(id, 1, h, [{ key: en(w)._id, score: wrong, was: right }]));
  const q = await as(K, () => M.holesSave(id, 1, h, [{ key: en(w)._id, score: right + 2, was: right }])); say1((q.conflicts || []).length === 1 && q.conflicts[0].theirs === wrong, 'two different scores for one hole: both are shown');
  await as(K, () => M.holesSave(id, 1, h, [{ key: en(w)._id, score: right, was: wrong }])); say1(holes(en(w), 1)[h - 1] === right, 'the right one is picked and saved');

  if (team) { // the skins need every hole: the typed teams' cards go in on the Skins screen, and the typed totals must come out the same
    const typed = [...Array(12).keys()], r = await board(K, () => B.boardSaveHoleScores(id, typed.map(i => ({ entryId: en(i)._id, day: 1, holes: C(i, 1), was: Array(18).fill(null) })))); say1(!say(r) && typed.every(i => JSON.stringify(holes(en(i), 1)) === JSON.stringify(C(i, 1))), 'the paper cards are typed hole by hole on the Skins screen'); }

  // 5. the totals, against the ones worked out here
  const units = team ? [...Array(12).keys()].map(k => k * 2).filter(scored) : [...Array(N).keys()].filter(scored), want = new Map(units.map(i => { const p = [...Array(days).keys()].map(x => (team ? pair(C(i, x + 1), HCP(i), C(i + 1, x + 1), HCP(i + 1)) : own(C(i, x + 1), HCP(i)))); return [i, { gross: sum(p.map(x => x.gross)), net: sum(p.map(x => x.net)) }]; }));
  const list = await board(K, () => B.boardScores(id)), line = i => list.find(u => u.entryId === en(i)._id || (u.players || []).some(p => p.entryId === en(i)._id)), off = units.filter(i => !line(i) || line(i).gross !== want.get(i).gross || line(i).net !== want.get(i).net);
  say1(!off.length, 'gross and net of all ' + units.length + (team ? ' teams' : ' players') + ' match the totals worked out by hand' + (off.length ? ': wrong for ' + off.map(i => i + ' ' + JSON.stringify(line(i) && [line(i).gross, line(i).net]) + ' want ' + JSON.stringify(want.get(i))).slice(0, 3).join(', ') : ''));
  if (!team) say1(want.get(0).net === want.get(0).gross + 2 * days && line(0).net === want.get(0).net, 'the plus 2 gives his strokes back: gross ' + want.get(0).gross + ', net ' + want.get(0).net);

  // 6. publish, then again, then twice at the same moment
  const member = async () => { const [r, p] = await as(who.player(5), () => Promise.all([M.eventResults(id), M.poy(2027)])); return JSON.stringify({ g: r.flights.map(f => f.gross.map(x => [x.unitId, x.placeText, x.points, x.prize, x.score])), n: r.flights.map(f => f.net.map(x => [x.unitId, x.placeText, x.points, x.prize, x.score])), p: p.list.map(x => [x.memberId, x.events, x.points, x.money]).sort() }); };
  const pv = await board(K, () => B.boardPreviewResults(id)); say1(!say(pv) && pv.flights.every(f => f.balance.balanced), 'the preview balances in every flight' + (say(pv) ? ' (' + say(pv) + ')' : ''));
  const p1 = await board(K, () => B.boardPublishResults(id)), a = await member(), rows = () => db.all('Results').filter(r => r.eventId === id);
  say1(!say(p1) && rows().length === N && EV().status === 'complete', 'results published: ' + rows().length + ' lines, one a player' + (say(p1) ? ' (' + say(p1) + ')' : ''));
  const bad = units.filter(i => { const r = rows().find(x => x.memberId === 'm' + (i + 1)); return !r || r.gross !== want.get(i).gross || r.net !== want.get(i).net; }); say1(!bad.length && rows().filter(r => r.status === 'WD').length === (team ? 2 : 1), 'every published gross and net is right, and the W/D shows as a W/D');
  const firsts = flights.every(f => { const u = units.filter(i => en(i).flightNumber === f.number), r = rows().filter(x => x.flightNumber === f.number), g1 = r.find(x => x.placeKind === 'Gross' && x.place === 1), used = new Set(r.filter(x => x.placeKind === 'Gross').map(x => x.memberId)), n1 = r.find(x => x.placeKind === 'Net' && x.place === 1); return g1 && n1 && g1.gross === Math.min(...u.map(i => want.get(i).gross)) && n1.net === Math.min(...u.filter(i => !used.has('m' + (i + 1))).map(i => want.get(i).net)); });
  say1(firsts, 'the low gross and the low net win in every flight');
  const p2 = await board(K, () => B.boardPublishResults(id)), b = await member(); say1(!say(p2) && b === a && rows().length === N, 'published again: members see exactly the same, still ' + rows().length + ' lines');
  const pp = await Promise.all([board(K, () => B.boardPublishResults(id)), board(L, () => B.boardPublishResults(id))]), c = await member(); say1(!pp.map(say).filter(Boolean).length && c === a && rows().length === N, 'two people tap Publish at the same moment: still the same, ' + rows().length + ' lines');
  const sk = await board(K, () => B.boardPublishSkins(id)), sp = () => JSON.stringify(db.all('SidePrizes').filter(x => x.eventId === id).map(x => [x.hole, x.winnerNames, x.amount, x.flight, x.day]).sort()), k1 = sp(); await board(K, () => B.boardPublishSkins(id)); say1(!say(sk) && sp() === k1 && JSON.parse(k1).length > 0, 'skins published twice: the same ' + JSON.parse(k1).length + ' lines' + (say(sk) ? ' (' + say(sk) + ')' : ''));
}
done();
