// Runs the real server code for My Event Center's Print scorecards (groupScorecards, groupSaveCardPrefs; client parity,
// Kevin Dec 16 2026) and MGA Admin's boardScorecards against an in-memory store with made-up people.
// usage: node --import ./tests/local/wixsim/register.mjs tests/local/ec-cards-backend.mjs
import { db, als } from './wixsim/store.mjs';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const par = [4, 4, 3, 5, 4, 4, 3, 5, 4, 4, 4, 3, 5, 4, 4, 3, 5, 4], si = [7, 1, 15, 3, 11, 9, 17, 5, 13, 8, 2, 16, 4, 12, 10, 18, 6, 14];
db.put('Organizations', [
  { _id: 'sample-trip', title: 'Sample Trip Group', settings: { adminList: [{ email: 'org@example.invalid', name: 'Sample Organizer' }] } },
  { _id: 'sample-club', title: 'Sample Club Events', settings: { adminList: [{ email: 'club@example.invalid' }] } },
  { _id: 'sterling-mga', title: 'Sample MGA', settings: {} }
]);
db.put('Courses', [{ _id: 'sample-gc', title: 'Sample Golf Club', holePars: par, mensHoleHandicaps: si }, { _id: 'sterling', title: 'Sample Home Course', holePars: par, mensHoleHandicaps: si }]);
db.put('Tees', [{ _id: 't1', courseId: 'sample-gc', title: 'White', color: '#ffffff', rating: 70, slope: 125, holeYardages: par.map(p => p * 95), sortOrder: 1 },
  { _id: 't2', courseId: 'sterling', title: 'White', color: '#ffffff', rating: 70, slope: 125, holeYardages: par.map(p => p * 90), sortOrder: 1 }]);
db.put('Events', [
  { _id: 'ev-trip', organizationId: 'sample-trip', title: 'Sample Trip Round', courseId: 'courses:sample-gc', format: '2-man best ball', teamSize: 2, startDate: new Date('2027-04-21T14:00:00Z'), details: {} },
  { _id: 'ev-club', organizationId: 'sample-club', title: 'Sample Club Day', courseName: 'Sample Golf Club', format: 'Stroke play', startDate: new Date('2027-05-01T14:00:00Z'), details: {} },
  { _id: 'ev-mga', organizationId: 'sterling-mga', title: 'Sample MGA Day', format: 'Stroke play', startDate: new Date('2027-01-09T15:00:00Z'), details: {} }
]);
db.put('Entries', [...Array(8)].map((_, i) => ({ _id: 'e' + i, eventId: 'ev-trip', playerName: 'Player' + i + ', Sample', status: 'entered', tournamentHandicap: 5 + i, teamId: 'tm' + Math.floor(i / 2), teeChoice: 'White', startingHole: 1 + Math.floor(i / 4) }))
  .concat([...Array(3)].map((_, i) => ({ _id: 'c' + i, eventId: 'ev-club', playerName: 'Club' + i + ', Sample', status: 'entered', tournamentHandicap: 10, teeChoice: 'White' })))
  .concat([{ _id: 'x1', eventId: 'ev-trip', playerName: 'Gone, Sample', status: 'cancelled' }, { _id: 'm1', eventId: 'ev-mga', playerName: 'Member, Sample', status: 'entered', tournamentHandicap: 8 }]));
const B = await import('../../src/backend/board.web.js');
const as = (who, email, f) => als.run({ who, email }, f);
const err = async f => { try { await f(); return ''; } catch (e) { return e.message; } };

let d = await as('wm-org', 'org@example.invalid', () => B.groupScorecards('sample-trip', 'ev-trip'));
ok(d.orgId === 'sample-trip' && d.cards.length === 4 && d.cards.every(c => c.players.length === 2) && d.holes.par && d.holes.si && d.event.courseName === 'Sample Golf Club', 'a group admin gets the trip round: one team a card (Kevin, Dec 17), 4 cards of 2 on the event\'s course ("courses:" id) ' + JSON.stringify([d.cards.length, d.event.courseName]));
ok(d.cards[0].teams && d.cards[0].teams.length === 1 && d.cards[0].team === 'Team 1' && d.cards[0].tees[0].yards && d.event.format === '2-man best ball', 'team handicaps and tee yardages on each card, format sent for the layout');
d = await as('wm-org', 'org@example.invalid', () => B.groupScorecards(null, 'ev-trip'));
ok(d.orgId === 'sample-trip' && d.cards.length === 4, 'the event alone finds its group');
d = await as('wm-club', 'club@example.invalid', () => B.groupScorecards('sample-club', 'ev-club'));
ok(d.holes.par && d.cards.length === 3 && d.cards.every(c => c.players.length === 1) && d.notes.length === 0, 'an event with only a course name finds the course by name (Le Triomphe case) ' + JSON.stringify(d.notes));
ok(/not an admin/.test(await err(() => as('wm-org', 'org@example.invalid', () => B.groupScorecards('sample-club', 'ev-club')))), 'another group\'s admin is refused');
ok(/not found/i.test(await err(() => as('wm-org', 'org@example.invalid', () => B.groupScorecards('sample-club', 'ev-trip')))), 'a group and event that do not match are refused');
ok(/MGA Admin/.test(await err(() => as('wm-org', 'org@example.invalid', () => B.groupScorecards('sterling-mga', 'ev-mga')))), 'Sterling MGA cards stay on MGA Admin');
{ const m = await err(() => as('wm-x', 'nobody@example.invalid', () => B.groupScorecards('sample-trip', 'ev-trip'))); ok(m.length > 0, 'someone with no group is refused: ' + m); }
const p = await as('wm-org', 'org@example.invalid', () => B.groupSaveCardPrefs('sample-trip', { paper: 'legal', w: '4.25', h: '14', fill: true, yards: false }));
const org = db.all('Organizations').find(o => o._id === 'sample-trip');
ok(p.paper === 'legal' && org.settings.scorecard.h === 14 && org.settings.scorecard.yards === false && org.settings.adminList.length === 1, 'card size saved on the group, the rest of its settings kept');
d = await as('wm-org', 'org@example.invalid', () => B.groupScorecards('sample-trip', 'ev-trip'));
ok(d.prefs && d.prefs.paper === 'legal', 'the saved size comes back next time');
ok(/Group not found/.test(await err(() => as('wm-org', 'org@example.invalid', () => B.groupSaveCardPrefs('sterling-mga', {})))) && !(db.all('Organizations').find(o => o._id === 'sterling-mga').settings.scorecard), 'MGA card size is not changed from My Event Center');
console.log(bad ? 'FAIL ' + bad : 'PASS');
process.exit(bad ? 1 : 0);
