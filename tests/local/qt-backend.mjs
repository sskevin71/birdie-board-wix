// Runs the real /board server code for the phone Skins & Hole-in-One sign-up (boardQuickTickSheet, boardQuickTick,
// boardQuickTickState; Kevin, Dec 15 2026) against an in-memory store with made-up people, including two board members
// ticking at the same moment. usage: node --import ./tests/local/wixsim/register.mjs tests/local/qt-backend.mjs
import { db, als, jitter } from './wixsim/store.mjs';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const ORG = 'sterling-mga', EV = 'ev-sample-jan', FEB = 'ev-sample-feb', DEC = 'ev-sample-dec';
db.put('Members', [
  { _id: 'm-a', organizationId: ORG, wixMemberId: 'wm-a', firstName: 'Pat', lastName: 'Sample', role: 'admin', boardTitle: 'Secretary', boardAreas: ['money'] },
  { _id: 'm-b', organizationId: ORG, wixMemberId: 'wm-b', firstName: 'Lee', lastName: 'Tester', role: 'board', boardTitle: 'Treasurer', boardAreas: ['all'] },
  { _id: 'm-p', organizationId: ORG, wixMemberId: 'wm-p', firstName: 'Pro', lastName: 'Shop', role: 'admin', boardTitle: 'Director of Golf', boardAreas: ['all'] },
  { _id: 'm-f', organizationId: ORG, wixMemberId: 'wm-f', firstName: 'Field', lastName: 'Only', role: 'board', boardTitle: 'Rules', boardAreas: ['field'] },
  ...['Able', 'Baker', 'Cole', 'Dunn', 'Eads', 'Fox', 'Gray', 'Hale'].map((n, i) => ({ _id: 'm' + (i + 1), organizationId: ORG, firstName: 'Sam', lastName: n, role: 'member' }))
]);
db.put('ClubMoneySettings', [{ _id: 'cms', organizationId: ORG, skinsPerDay: 20, h1Fee: 5, h1On: true }]);
db.put('Events', [
  { _id: DEC, organizationId: ORG, title: 'Sample December Scramble', startDate: new Date('2026-12-12T15:00:00Z'), status: 'closed', details: {} },
  { _id: EV, organizationId: ORG, title: 'Sample 2-Man Modified Pinehurst', startDate: new Date('2027-01-09T15:00:00Z'), status: 'open', teamSize: 2, details: { skins: 'gross' } },
  { _id: FEB, organizationId: ORG, title: 'Sample Rust Buster', startDate: new Date('2027-02-13T15:00:00Z'), status: 'open', details: { skins: 'gross' } }
]);
const tees = ['8:00 AM', '8:00 AM', '8:10 AM', '8:10 AM', '8:20 AM', '8:20 AM', '8:30 AM', '8:30 AM'];
db.put('Entries', [...Array(8)].map((_, i) => ({ _id: 'e' + (i + 1), eventId: EV, memberId: 'm' + (i + 1), playerName: ['Able', 'Baker', 'Cole', 'Dunn', 'Eads', 'Fox', 'Gray', 'Hale'][i] + ', Sam', status: 'entered',
  flightNumber: i < 4 ? 1 : 2, teeTime: tees[i], startingHole: i < 4 ? 1 : 10, teamId: 't' + (Math.floor(i / 2) + 1) }))
  .concat([{ _id: 'g1', eventId: EV, memberId: null, isGuest: true, guestName: 'Guest, Sample', playerName: 'Guest, Sample', status: 'entered', flightNumber: 2, teeTime: '8:30 AM', startingHole: 10 },
    { _id: 'w1', eventId: EV, memberId: 'm8', playerName: 'Hale, Sam', status: 'WD' },
    { _id: 'f6', eventId: FEB, memberId: 'm6', playerName: 'Fox, Sam', status: 'entered', flightNumber: 1, teeTime: '9:00 AM' }]));
db.put('ClubCharges', [
  { _id: 'cm-skins-m3-' + EV + '-0', organizationId: ORG, memberId: 'm3', eventId: EV, forEventId: EV, type: 'skins', amount: 20, status: 'open', chargeKey: 'skins|m3|' + EV, createdBy: 'sign-up' },
  { _id: 'cm-h1_event_fee-m5-' + EV + '-0', organizationId: ORG, memberId: 'm5', eventId: DEC, eventTitle: 'Sample December Scramble', forEventId: EV, type: 'h1_event_fee', amount: 5, status: 'collected', chargeKey: 'h1_event_fee|m5|' + EV, createdBy: 'Lee Tester' }
]);
const B = await import('../../src/backend/board.web.js');
const as = (who, f) => als.run({ who }, f);
const lines = (q = {}) => db.all('ClubCharges').filter(l => Object.entries(q).every(([k, v]) => l[k] === v));
const err = async f => { try { await f(); return ''; } catch (e) { return e.message; } };

// 1. the sheet
let s = await as('wm-a', () => B.boardQuickTickSheet(EV));
ok(s.players.length === 9 && s.skins === 20 && s.hioOn && s.hioFee === 5, 'sheet: 9 entered players (WD left out), skins $20, Hole-in-One $5 ' + JSON.stringify([s.players.length, s.skins, s.hioOn, s.hioFee]));
const p3 = s.players.find(p => p.entryId === 'e3'), p5 = s.players.find(p => p.entryId === 'e5'), g = s.players.find(p => p.guest);
ok(p3.flight === 1 && p3.tee === '8:10 AM' && p3.hole === 1 && p3.state.skOnline && !p3.state.sk, 'each row has flight, tee time, hole; an online sign-up shows as not paid yet ' + JSON.stringify(p3));
ok(p5.state.hio === 'ahead' && /December/.test(p5.state.hioBy), 'paid ahead at an earlier event shows as ahead ' + JSON.stringify(p5.state));
ok(g && g.skinsHere && !g.hioHere, 'guest: skins box only');

// 2. tick and untick skins
let r = await as('wm-a', () => B.boardQuickTick(EV, 'e1', 'skins', true));
ok(r.ok && r.state.sk && r.state.skBy === 'Pat' && lines({ memberId: 'm1', type: 'skins', status: 'collected' }).length === 1 && db.get('Entries', 'e1').skins === true, 'skins tick: one collected ledger line, entry in the skins game: ' + r.message);
r = await as('wm-a', () => B.boardQuickTick(EV, 'e1', 'skins', true));
ok(r.ok && lines({ memberId: 'm1', type: 'skins' }).length === 1, 'a second tick (double tap) writes nothing new');
r = await as('wm-a', () => B.boardQuickTick(EV, 'e1', 'skins', false));
ok(r.ok && !r.state.sk && lines({ memberId: 'm1', type: 'skins', status: 'void' }).length === 1 && /Unticked at check-in by Pat Sample/.test(lines({ memberId: 'm1', type: 'skins' })[0].voidReason) && db.get('Entries', 'e1').skins === false, 'untick: line voided with a reason, entry out of the skins game');
r = await as('wm-a', () => B.boardQuickTick(EV, 'e1', 'skins', true));
ok(r.ok && lines({ memberId: 'm1', type: 'skins', status: 'collected' }).length === 1 && lines({ memberId: 'm1', type: 'skins' }).length === 2, 'tick again after an untick: a new collected line (the void one stays for the ledger)');
// 3. online sign-up line
r = await as('wm-a', () => B.boardQuickTick(EV, 'e3', 'skins', true));
ok(r.ok && lines({ memberId: 'm3', type: 'skins' }).length === 1 && lines({ memberId: 'm3', type: 'skins' })[0].status === 'collected', 'online sign-up line is marked collected, not charged twice');
r = await as('wm-a', () => B.boardQuickTick(EV, 'e3', 'skins', false));
ok(r.ok && lines({ memberId: 'm3', type: 'skins' })[0].status === 'open' && r.state.skOnline, 'untick puts the online sign-up line back to open');
// 4. HIO
r = await as('wm-a', () => B.boardQuickTick(EV, 'e2', 'hio', true));
ok(r.ok && r.state.hio === true && lines({ memberId: 'm2', type: 'h1_event_fee', status: 'collected', forEventId: EV }).length === 1 && db.get('Entries', 'e2').checkIn.hioPaid === true, 'HIO tick: this event\'s Hole-in-One line collected: ' + r.message);
r = await as('wm-a', () => B.boardQuickTick(EV, 'e5', 'hio', false));
ok(!r.ok && /ahead/.test(r.message) && lines({ memberId: 'm5', status: 'collected' }).length === 1, 'paid-ahead HIO cannot be unticked here: ' + r.message);
r = await as('wm-a', () => B.boardQuickTick(EV, 'g1', 'hio', true));
ok(!r.ok && /Guests/.test(r.message), 'guest HIO refused');
r = await as('wm-a', () => B.boardQuickTick(EV, 'g1', 'skins', true));
ok(r.ok && r.state.sk && db.get('Entries', 'g1').skins === true && !lines({ memberId: null }).length, 'guest skins: entry in the game, no member ledger line');
// back pay at a later event
r = await as('wm-b', () => B.boardQuickTick(FEB, 'f6', 'hio', true));
ok(r.ok && lines({ memberId: 'm6', type: 'h1_event_fee', forEventId: FEB, status: 'collected' }).length === 1 && lines({ memberId: 'm6', type: 'h1_back_pay', forEventId: EV, status: 'collected' }).length === 1 && /back pay \$5/.test(r.message), 'HIO at a later event also collects the missed event\'s back pay: ' + r.message);
r = await as('wm-b', () => B.boardQuickTick(FEB, 'f6', 'hio', false));
ok(r.ok && !lines({ memberId: 'm6', status: 'collected' }).length, 'untick there takes off both lines');
// 5. who may
ok(/pro shop/i.test(await err(() => as('wm-p', () => B.boardQuickTick(EV, 'e4', 'skins', true)))), 'pro shop refused');
ok(/can't change money/.test(await err(() => as('wm-f', () => B.boardQuickTick(EV, 'e4', 'skins', true)))), 'a board member without the money area cannot tick');
ok(/log in/i.test(await err(() => as(null, () => B.boardQuickTick(EV, 'e4', 'skins', true)))), 'signed out refused');
r = await as('wm-a', () => B.boardQuickTick(EV, 'w1', 'skins', true));
ok(!r.ok, 'a withdrawn player cannot be ticked');

// 6. two board members at once, with random delays on every read and write
jitter(60);
const jobs = [];
for (const id of ['e4', 'e6', 'e7', 'e8']) { jobs.push(as('wm-a', () => B.boardQuickTick(EV, id, 'skins', true))); jobs.push(as('wm-b', () => B.boardQuickTick(EV, id, 'hio', true))); }
jobs.push(as('wm-a', () => B.boardQuickTick(EV, 'e2', 'skins', true)));
const res = await Promise.all(jobs);
ok(res.every(x => x.ok), 'two board members, 9 ticks at once: all saved ' + res.filter(x => !x.ok).map(x => x.message).join('; '));
let fine = true;
for (const id of ['e4', 'e6', 'e7', 'e8']) { const e = db.get('Entries', id), m = e.memberId;
  if (!(e.skins === true && e.checkIn.skinsPaid === true && e.checkIn.hioPaid === true)) fine = false;
  if (lines({ memberId: m, type: 'skins', status: 'collected' }).length !== 1 || lines({ memberId: m, type: 'h1_event_fee', forEventId: EV, status: 'collected' }).length !== 1) fine = false; }
ok(fine, 'same player, skins by one and HIO by the other at the same moment: neither tick lost, one ledger line each');
const st = await as('wm-a', () => B.boardQuickTickState(EV));
ok(st.rows.e4.sk && st.rows.e4.hio === true && st.rows.e4.skBy === 'Pat' && st.rows.e4.hioBy === 'Lee' && !st.rows.w1, 'the light 5-second read shows the other board member\'s ticks with who ticked ' + JSON.stringify(st.rows.e4));
// same box, both at once (double tap by two people)
const both = await Promise.all([as('wm-a', () => B.boardQuickTick(EV, 'e5', 'skins', true)), as('wm-b', () => B.boardQuickTick(EV, 'e5', 'skins', true))]);
ok(both.every(x => x.ok) && lines({ memberId: 'm5', type: 'skins' }).length === 1, 'both tick the same box at once: one line, not two');
// many rounds
let lost = 0;
for (let k = 0; k < 6; k++) {
  for (const id of ['e1', 'e2', 'e3', 'e4']) { await as('wm-a', () => B.boardQuickTick(EV, id, 'skins', false)); await as('wm-a', () => B.boardQuickTick(EV, id, 'hio', false)); }
  await Promise.all(['e1', 'e2', 'e3', 'e4'].flatMap(id => [as('wm-a', () => B.boardQuickTick(EV, id, 'skins', true)), as('wm-b', () => B.boardQuickTick(EV, id, 'hio', true))]));
  for (const id of ['e1', 'e2', 'e3', 'e4']) { const e = db.get('Entries', id); if (!(e.skins && e.checkIn.skinsPaid && e.checkIn.hioPaid)) lost++; }
}
ok(!lost, '6 more rounds of untick + tick at once on 4 players: nothing lost (' + lost + ')');
const dupes = {}; for (const l of db.all('ClubCharges').filter(l => l.status === 'collected')) { const k = l.chargeKey; dupes[k] = (dupes[k] || 0) + 1; }
ok(Object.values(dupes).every(n => n === 1), 'never two collected lines for one charge');
// nothing else touched
ok(!db.all('Results').length && !db.all('Scores').length, 'results and scores untouched');
console.log(bad ? bad + ' FAILED' : 'PASS'); process.exit(bad ? 1 : 0);
