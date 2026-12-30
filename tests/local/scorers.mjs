// Only the board and the scorers it picks can enter scores for an event (Kevin, Dec 30 2026, for the Jan 9 Pinehurst: "only from a
// board perspective or a handful of people that we select to do scoring"). Runs the site's real server code against an in-memory
// Wix store with made-up players. Board member 1 is Pat, player 3 (m3) is picked as a scorer, players 1 and 2 are in the event.
// usage: node --import ./tests/local/wixsim/register.mjs tests/local/scorers.mjs
import { db, jitter, conditions, fault } from './wixsim/store.mjs';
import { club, event, as, who, checker, card } from './wixsim/mga-sample.mjs';
console.warn = console.error = () => {};
const { ok, done } = checker('who can enter scores');
const B = await import('../../src/backend/board.web.js'), M = await import('../../src/backend/mga.web.js');
const tryIt = p => p.catch(e => e), said = r => (r instanceof Error ? r.message : (r && r.say) || '');
const start = (kind = 'pinehurst', ev = {}) => { fault(null); conditions('throw'); jitter(0); club(); return event(kind, { scored: false, ev }); };
const eid = (ev, i) => ev._id + '-e' + i, hole = (ev, i, h) => (db.get('Entries', eid(ev, i)).holeScores || [])[h - 1] ?? null;
const HH = (p, ev, i, v) => tryIt(as(p, () => M.holesSave(ev._id, 1, 5, [{ key: eid(ev, i), score: v, was: '' }])));
const CARD = (p, ev, i) => tryIt(as(p, () => M.captureSave(ev._id, 'Group', [{ entryId: eid(ev, i), status: 'entered', holes: card(2) }], null, 1)));
const S = (p, ev, ch) => tryIt(as(p, () => B.boardScorers(ev._id, ch)));
const LINE = /board and the scorers it picked/i;

// as today, until the board switches it on
{ const ev = start(); const v = await S(who.board1, ev); ok(v && v.only === false && Array.isArray(v.people) && !v.people.length, 'an event starts with everyone in it able to score, nobody picked');
  await HH(who.player(0), ev, 1, 4); ok(hole(ev, 1, 5) === 4, 'switched off: a player in the event still scores'); }

// switched on
{ const ev = start(); let v = await S(who.board1, ev, { only: true }); ok(v.only === true && db.get('Events', ev._id).scorersOnly === true, 'the board switches it on, and it is saved on the event');
  let r = await HH(who.player(0), ev, 1, 4); ok(LINE.test(said(r)) && hole(ev, 1, 5) === null, 'a player in the event cannot save a hole, and is told who can');
  r = await CARD(who.player(0), ev, 1); ok(LINE.test(said(r)) && !db.get('Entries', eid(ev, 1)).holeScores, 'nor a card on the scorecard screen');
  r = await tryIt(as(who.player(0), () => M.captureInfo(ev._id))); ok(LINE.test(said(r)), 'nor open the scorecard screen');
  r = await tryIt(as(who.player(0), () => M.holesInfo(ev._id, 1))); ok(LINE.test(said(r)), 'nor open hole by hole');
  await HH(who.board1, ev, 1, 4); ok(hole(ev, 1, 5) === 4, 'a board member still can');
  v = await S(who.board1, ev, { add: 'm3' }); ok(v.people.length === 1 && v.people[0].id === 'm3' && /Cole/.test(v.people[0].name), 'the board picks a scorer');
  await HH(who.player(2), ev, 2, 5); ok(hole(ev, 2, 5) === 5, 'the picked scorer saves a hole for someone else');
  r = await CARD(who.player(2), ev, 9); ok(!said(r) && (db.get('Entries', eid(ev, 9)).holeScores || []).length === 18, 'and a full card');
  r = await tryIt(as(who.player(2), () => B.boardScorers(ev._id, { add: 'm4' }))); ok(r instanceof Error || said(r), 'a scorer who is not on the board cannot pick scorers');
  v = await S(who.board1, ev, { add: 'm3' }); ok(v.people.length === 1, 'picking the same person twice keeps one');
  v = await S(who.board1, ev, { add: 'nobody' }); ok(said(v) && (db.get('Events', ev._id).captureMembers || []).length === 1, 'someone who is not on the roster is refused');
  v = await S(who.board1, ev, { remove: 'm3' }); ok(!v.people.length, 'the board takes a scorer off');
  r = await HH(who.player(2), ev, 4, 5); ok(LINE.test(said(r)) && hole(ev, 4, 5) === null, 'who then cannot score');
  v = await S(who.board1, ev, { only: false }); await HH(who.player(0), ev, 6, 4); ok(v.only === false && hole(ev, 6, 5) === 4, 'switched back off: players score again'); }

// two board members picking at the same moment, and a save from the event form
{ let bad = 0; for (let i = 0; i < 30; i++) { const ev = start(); jitter(4); await Promise.all([S(who.board1, ev, { add: 'm3' }), S(who.board2, ev, { add: 'm4' }), S(who.board1, ev, { only: true })]); const e = db.get('Events', ev._id); if (e.scorersOnly !== true || [...(e.captureMembers || [])].sort().join() !== 'm3,m4') bad++; } jitter(0); ok(!bad, 'two board members picking scorers at the same moment, 30 times: both picks kept' + (bad ? ' (went wrong ' + bad + ' times)' : '')); }

// the board's event has live scoring off for members, as the Jan 9 Pinehurst does
{ const ev = start('pinehurst', { liveBoard: 'off' }); await S(who.board1, ev, { only: true }); await S(who.board1, ev, { add: 'm3' });
  await HH(who.player(2), ev, 2, 5); ok(hole(ev, 2, 5) === 5, 'live scoring off for members: the picked scorer still scores hole by hole');
  let L = await as(who.player(2), () => M.liveLeaderboard(ev._id)); ok(!L.liveOff && L.flights.length, 'and sees the live board');
  L = await as(who.player(0), () => M.liveLeaderboard(ev._id)); ok(L.liveOff === true, 'a player does not, until results are posted'); }

// the event-day buttons on the members page
{ const ev = start('pinehurst', { liveBoard: 'off', startDate: new Date() }); await S(who.board1, ev, { only: true }); await S(who.board1, ev, { add: 'm3' });
  const d = async p => (await as(p, () => M.eventDayEvents())).find(x => x.id === ev._id);
  let x = await d(who.player(0)); ok(x && x.canCapture === false && x.canScore === false && x.liveOff === true, 'event day: a player gets no score buttons');
  x = await d(who.player(2)); ok(x && x.canCapture === true && x.canScore === true && x.liveOff === false, 'event day: the picked scorer gets them');
  x = await d(who.board1); ok(x && x.canCapture === true && x.canScore === true, 'and so does the board'); }

// before the tee time nobody scores, picked or not
{ const ev = start('pinehurst', { scoringTime: {}, startDate: new Date(Date.now() + 5 * 864e5) }); await S(who.board1, ev, { only: true }); await S(who.board1, ev, { add: 'm3' });
  const r = await HH(who.player(2), ev, 2, 5); ok(/Scoring opens/.test(said(r)) && hole(ev, 2, 5) === null, 'the picked scorer still waits for scoring to open'); }
done();
