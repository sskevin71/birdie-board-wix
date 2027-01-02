// Made-up club, players and events for the reliability tests (publish-safe, flights-safe, two-phones, practice-event).
// Nothing here is a real member, score or event.
import { db, als } from './store.mjs';
export const ORG = 'sterling-mga';
const LAST = ['Able', 'Baker', 'Cole', 'Dunn', 'Eads', 'Fox', 'Gray', 'Hale', 'Ives', 'Jett', 'Kerr', 'Lamb', 'Moss', 'Nash', 'Orr', 'Pike', 'Quinn', 'Rush', 'Shaw', 'Tate', 'Upton', 'Vance', 'Webb', 'York'];
export const SI = [7, 13, 3, 15, 1, 11, 17, 5, 9, 8, 14, 4, 16, 2, 12, 18, 6, 10];
export const PAR = [4, 4, 5, 3, 4, 4, 3, 5, 4, 4, 4, 5, 3, 4, 4, 3, 5, 4];
/** Handicaps go from a plus 2 up; the last few are high. */
export const HCP = i => [-2, 3, 5, 6, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 18, 19, 20, 21, 22, 24, 26, 28, 30][i];
export const who = { board1: { who: 'wm-b1', email: 'b1@example.invalid' }, board2: { who: 'wm-b2', email: 'b2@example.invalid' }, player: i => ({ who: 'wm-m' + (i + 1), email: 'm' + (i + 1) + '@example.invalid' }) };
/** Runs fn as that person, as one server call. A fault may kill it. */
export const as = (p, fn) => als.run({ ...p }, fn);
/** A steady, made-up 18-hole card: par plus a few, different for every player and round. */
export function card(i, round = 1) { return PAR.map((p, h) => Math.max(2, p + (((i * 7 + h * 5 + round * 3) % 4) - (i % 3 === 0 && h % 5 === 0 ? 1 : 0)))); }
export function club() {
  db.clear();
  db.put('Organizations', [{ _id: ORG, title: 'Sample Country Club MGA', type: 'MGA/LGA', settings: { tieRule: 'countback', participationPoints: 2 } }]);
  db.put('Members', [
    { _id: 'b1', organizationId: ORG, wixMemberId: 'wm-b1', firstName: 'Pat', lastName: 'Sample', role: 'admin', boardTitle: 'President', boardAreas: ['all'], active: true },
    { _id: 'b2', organizationId: ORG, wixMemberId: 'wm-b2', firstName: 'Lee', lastName: 'Tester', role: 'admin', boardTitle: 'Secretary', boardAreas: ['all'], active: true },
    ...LAST.map((n, i) => ({ _id: 'm' + (i + 1), organizationId: ORG, wixMemberId: 'wm-m' + (i + 1), firstName: 'Sam', lastName: n, role: 'member', active: true, chosenTee: 'White' }))]);
  db.put('Handicaps', LAST.map((n, i) => ({ _id: 'h' + (i + 1), organizationId: ORG, memberId: 'm' + (i + 1), index: HCP(i), competitionHandicap: HCP(i), adjustment: 0, asOf: new Date('2027-01-05T12:00:00Z') })));
  db.put('Courses', [{ _id: 'sterling', title: 'Sample Course', holePars: PAR, mensHoleHandicaps: SI }]);
  db.put('Tees', [{ _id: 't-w', courseId: 'sterling', courseName: 'Sample Course', title: 'White', color: 'White', par: 72, rating: 72, slope: 113, sortOrder: 1 }]);
  db.put('PointsTables', [{ _id: 'standard', organizationId: ORG, title: 'Standard', places: [10, 7, 5, 3] }, { _id: 'team', organizationId: ORG, title: 'Team', places: [10, 7, 5, 3] }]);
}
export const EVENTS = {
  pinehurst: { _id: 'ev-pine', title: 'Sample 2-Man Modified Pinehurst', format: '2-Man Modified Pinehurst', teamSize: 2, pointsTable: 'team', startDate: new Date('2026-12-19T15:00:00Z') },
  single: { _id: 'ev-single', title: 'Sample Individual Stroke Play', format: 'Individual stroke play', teamSize: 1, pointsTable: 'standard', startDate: new Date('2026-12-19T15:00:00Z') },
  masters: { _id: 'ev-two', title: 'Sample Masters', format: 'Individual stroke play (2 days)', teamSize: 1, pointsTable: 'standard', startDate: new Date('2026-12-19T15:00:00Z'), endDate: new Date('2026-12-20T15:00:00Z') },
  scramble: { _id: 'ev-scr', title: 'Sample 2-Man Scramble', format: '2-man scramble', teamSize: 2, pointsTable: 'team', startDate: new Date('2026-12-19T15:00:00Z') }
};
/** One event with a full field of 24, in flights. opts: flights (default 2), scored (Scores rows in, default true). */
export function event(kind, opts = {}) {
  const ev = { ...EVENTS[kind], organizationId: ORG, season: 2026, startTime: '9:00 AM', startType: 'tee times', courseId: 'sterling', status: 'closed', countsForPOY: true, participationPoints: 2, entryFee: 60,
    details: { skins: 'both' }, scoringTime: { d1: { open: true, by: 'test' }, d2: { open: true, by: 'test' } }, ...(opts.ev || {}) };
  db.put('Events', [ev]);
  const nf = opts.flights || 2, per = Math.ceil(24 / nf), team = ev.teamSize > 1;
  const ents = LAST.map((n, i) => ({ _id: ev._id + '-e' + (i + 1), organizationId: ORG, eventId: ev._id, memberId: 'm' + (i + 1), playerName: n + ', Sam', status: 'entered', tournamentHandicap: HCP(i), flightNumber: opts.noFlights ? null : Math.floor(i / per) + 1,
    teamId: team ? ev._id + '-t' + (Math.floor(i / 2) + 1) : null, teeTime: '9:00 AM', teeChoice: 'White', skins: true, feeOwed: 60 }));
  db.put('Entries', ents);
  if (!opts.noFlights) db.put('Flights', Array.from({ length: nf }, (_, k) => ({ _id: ev._id + '-f' + (k + 1), organizationId: ORG, eventId: ev._id, number: k + 1, low: HCP(k * per), high: HCP(Math.min(23, (k + 1) * per - 1)), tieRule: 'countback', grossMoneyPlaces: 2, netMoneyPlaces: 2, published: true })));
  if (opts.scored !== false) {
    const days = kind === 'masters' ? 2 : 1, rows = [];
    for (let d = 1; d <= days; d++) for (const k of new Set(ents.map(e => e.teamId || e._id))) { const mine = ents.filter(e => (e.teamId || e._id) === k), i = ents.indexOf(mine[0]), h = card(i, d), g = h.reduce((a, b) => a + b, 0);
      rows.push({ _id: ev._id + '-d' + d + '-' + k, organizationId: ORG, eventId: ev._id, day: d, entryId: mine[0]._id, teamId: mine[0].teamId, memberId: mine[0].teamId ? null : mine[0].memberId, gross: g, net: g - HCP(i), handicapUsed: HCP(i), holes: h, format: ev.format }); }
    db.put('Scores', rows);
  }
  return ev;
}
/** Results already posted for the event, as the site held them before this work (no marks on them): `each` points a player. */
export function posted(ev, each = 4) {
  const ents = db.all('Entries').filter(e => e.eventId === ev._id);
  db.put('Results', ents.map((e, i) => ({ _id: 'old-' + ev._id + '-' + (i + 1), organizationId: ORG, eventId: ev._id, eventName: ev.title, eventDate: ev.startDate, season: ev.season, flightNumber: e.flightNumber || 1, unitId: e.teamId || e._id, unitName: e.playerName.split(',')[0], memberId: e.memberId, playerName: e.playerName, isGuest: false,
    status: 'played', gross: 80 + i, net: 70, placeKind: i < 4 ? 'Gross' : null, place: i < 4 ? i + 1 : null, placeText: i < 4 ? String(i + 1) : '', finishPoints: 0, participationPoints: each, points: each, prize: 0, was: 'old' })));
}
export function checker(name) { let bad = 0, n = 0; const ok = (c, t) => { n++; console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; return !!c; };
  return { ok, done: () => { console.log((bad ? 'FAIL ' + bad + ' of ' + n : 'PASS all ' + n) + ' checks: ' + name); process.exitCode = bad ? 1 : 0; } }; }
export const wait = ms => new Promise(r => setTimeout(r, ms));
