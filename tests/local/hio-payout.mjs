// Hole-in-One payout and year-end drawing (Sterling queue SA-6, approved by Kevin Dec 18 2026), from the posted rules:
// the pure rules in backend/hioClub.js, then the real /board and members server code against an in-memory store (made-up people).
// usage: node --import ./tests/local/wixsim/register.mjs tests/local/hio-payout.mjs
import { db, als } from './wixsim/store.mjs';
import { hioRule, hioRealEvents, hioPotByEvent, hioPotNow, hioCanWin, hioCanDraw, hioSplit } from '../../src/backend/hioClub.js';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const E = (id, title, date, x = {}) => ({ _id: id, organizationId: 'sterling-mga', title, startDate: new Date(date + 'T12:00:00Z'), status: 'draft', ...x });
const R = hioRule('sterling-mga', null);
const evs = hioRealEvents([E('jan', 'Pinehurst', '2027-01-09'), E('feb', 'Rust Buster', '2027-02-13'), E('mar', 'St. Patrick', '2027-03-13'), E('cc', 'Club Championship', '2027-09-11'), E('t', 'Test Masters', '2027-01-02', { testEvent: true, season: 9027 }), E('jan28', 'Pinehurst', '2028-01-08'), E('dec26', 'Old', '2026-12-12')], R);
ok(evs.map(e => e._id).join() === 'jan,feb,mar,jan28', 'qualifying events, over the new year, no club / test / 2026 events: ' + evs.map(e => e._id));
const L = (forE, at, x = {}) => ({ type: 'h1_event_fee', status: 'collected', amount: 5, forEventId: forE, eventId: at, season: '2027', ...x });
const lines = [L('jan', 'jan'), L('jan', 'jan'), L('feb', 'jan'), L('mar', 'jan'), L('jan', 'feb', { type: 'h1_back_pay' }), L('feb', 'feb'), L('feb', 'feb', { status: 'open' })];
let w = hioPotByEvent({ events: evs, lines, payouts: [], start: 2650 }).rows;
ok(w[0].pot === 2660 && w[1].pot === 2675 && w[2].pot === 2680 && w[3].carry === 2680, 'paid ahead waits for its own event, back pay goes in when it is paid, owed is not in the pot, no ace carries over ' + w.map(r => r.pot));
ok(hioPotNow({ events: evs, lines, payouts: [], start: 2650 }, '2026-12-18') === 2660, 'current pot before the season = the January pot');
ok(hioPotNow({ events: evs, lines: [], payouts: [], start: 2650 }, '2026-12-18') === 2650, 'nothing collected yet: $2,650, as on the home today');
const pay = [{ eventId: 'feb', winners: [{ amount: 2675 }] }];
w = hioPotByEvent({ events: evs, lines, payouts: pay, start: 2650 }).rows;
ok(w[1].left === 0 && w[2].pot === 5, 'after an ace the pot starts over: only money for the next event');
ok(hioPotNow({ events: evs, lines, payouts: pay, start: 2650 }, '2027-02-13') === 5, 'the day of the payout the current pot is the next event\'s');
ok(hioPotByEvent({ events: evs, lines, payouts: [{ ...pay[0], removed: true }], start: 2650 }).rows[2].pot === 2680, 'a payout taken back is not counted');
ok(hioPotByEvent({ events: evs, lines: [L('gone', 'gone', { collectedAt: '2027-02-01' })], payouts: [], start: 0 }).rows[1].added === 5, 'a line for an event that no longer counts stays in the pot');
const S = evs.slice(0, 3);
ok(hioCanWin([L('jan', 'jan')], S, 'jan').ok && !hioCanWin([], S, 'jan').ok && !hioCanWin([L('feb', 'feb')], S, 'feb').ok, 'to win: paid for this event and the missed ones');
ok(hioCanWin([L('feb', 'feb'), { type: 'h1_waived', status: 'waived', forEventId: 'jan' }], S, 'feb').ok, 'a missed event the board waived does not stop him');
ok(hioCanDraw([L('jan', 'jan'), L('feb', 'jan'), L('mar', 'jan')], S).ok && !hioCanDraw([L('jan', 'jan'), L('mar', 'jan')], S).ok, 'drawing: paid for every event');
ok(hioSplit(2650, 3).join() === '883.34,883.33,883.33' && hioSplit(5, 1)[0] === 5, 'split to the cent adds up');

// server
const ORG = 'sterling-mga', day = n => new Date(Date.now() + n * 864e5);
const y = day(0).getUTCFullYear();
db.put('ClubMoneySettings', [{ _id: 'cms', organizationId: ORG, h1Fee: 5, h1Starts: y + '-01-01', h1On: true, h1FeeBySeason: { [y]: 5 } }]);
// two past events and one today in this calendar year, so the last one is today's
const D = (m, d) => new Date(Date.UTC(y, m, d, 12));
const today = new Date(new Date().toLocaleDateString('en-CA', { timeZone: 'America/Chicago' }) + 'T12:00:00Z');
db.put('Events', [{ _id: 'e1', organizationId: ORG, title: 'Sample One', startDate: new Date(+today - 2000), status: 'closed', details: {} }, { _id: 'e2', organizationId: ORG, title: 'Sample Two', startDate: today, status: 'closed', details: {} }]);
db.put('Members', [{ _id: 'm-t', organizationId: ORG, wixMemberId: 'w-t', firstName: 'Lee', lastName: 'Tester', role: 'board', boardTitle: 'Treasurer', boardAreas: ['money'] },
  { _id: 'm-f', organizationId: ORG, wixMemberId: 'w-f', firstName: 'Field', lastName: 'Only', role: 'board', boardTitle: 'Rules', boardAreas: ['field'] },
  { _id: 'm-p', organizationId: ORG, wixMemberId: 'w-p', firstName: 'Pro', lastName: 'Shop', role: 'admin', boardTitle: 'Head Pro', boardAreas: ['all'] },
  ...['Able', 'Baker', 'Cole', 'Dunn'].map((n, i) => ({ _id: 'm' + (i + 1), organizationId: ORG, wixMemberId: 'wm' + (i + 1), firstName: 'Sam', lastName: n, role: 'member', active: n !== 'Dunn' }))]);
db.put('Entries', ['e1', 'e2'].flatMap(e => [1, 2, 3, 4].map(i => ({ _id: e + i, eventId: e, memberId: 'm' + i, playerName: 'p' + i, status: 'entered' }))));
const C = (m, f, at, x = {}) => ({ _id: m + f, organizationId: ORG, memberId: m, season: String(y), type: 'h1_event_fee', amount: 5, status: 'collected', forEventId: f, eventId: at, ...x });
db.put('ClubCharges', [C('m1', 'e1', 'e1'), C('m1', 'e2', 'e1'), C('m2', 'e1', 'e1'), C('m2', 'e2', 'e2'), C('m3', 'e2', 'e2'), C('m4', 'e1', 'e1'), C('m4', 'e2', 'e2')]);
const B = await import('../../src/backend/board.web.js');
const as = (who, f) => als.run({ who }, f);
const err = async f => { try { await f(); return ''; } catch (e) { return e.message; } };
let d = await as('w-t', () => B.boardHioPayout('e1'));
ok(d.pot === 2665 && d.players.map(p => p.name + p.ok).join('|') === 'Able, Samtrue|Baker, Samtrue|Cole, Samfalse' && !d.last, 'event 1: pot $2,665; paid players can win, not-paid cannot, an inactive member is left out ' + JSON.stringify([d.pot, d.players]));
ok(/pro shop has no access/.test(await err(() => as('w-p', () => B.boardHioPayout('e1')))), 'the pro shop cannot see it');
ok(await err(() => as('w-f', () => B.boardHioPayoutSave('e1', { how: 'ace', pot: 2665, winners: [{ memberId: 'm1' }] }))) !== '' && db.all('MoneyBook').length === 0, 'a board member without the money area cannot record one');
const ace = (ev, pot, ...m) => as('w-t', () => B.boardHioPayoutSave(ev, { how: 'ace', pot, winners: m.map(id => ({ memberId: id, amount: 99999 })) }));
ok(!(await ace('e1', 2665, 'm3')).ok && !(await ace('e1', 2600, 'm1')).ok && !(await ace('e1', 2665)).ok, 'refused: not paid up, stale pot, nobody picked');
ok(!(await as('w-t', () => B.boardHioPayoutSave('e1', { how: 'drawing', pot: 2665, winners: [{ memberId: 'm1', amount: 2665 }] }))).ok, 'no drawing before the last tournament');
let r = await ace('e1', 2665, 'm1', 'm2');
ok(r.ok && db.all('MoneyBook')[0].winners.map(x => x.amount).join() === '1332.5,1332.5', 'two aces split the pot; amounts sent by the screen are ignored: ' + r.message);
ok(!(await ace('e1', 2665, 'm1')).ok && db.all('MoneyBook').length === 1, 'a second payout for the same tournament is refused');
d = await as('w-t', () => B.boardHioPayout('e2'));
ok(d.pot === 20 && d.carry === 0 && d.last && d.draw.map(x => x.memberId).join() === 'm1,m2' && d.history.length === 1, 'the pot started over ($20 for event 2); drawing list = active members paid for all ' + JSON.stringify([d.pot, d.draw]));
const cm = await as('w-t', () => B.boardClubMoney({}));
ok(cm.pot === 20, 'Club money card shows the same pot ' + cm.pot);
const ci = await as('w-t', () => B.boardH1CheckIn('e2'));
ok(ci.pot === 20, 'check-in screen shows the same pot ' + ci.pot);
const M = await import('../../src/backend/mga.web.js');
const mine = await as('wm1', () => M.clubMoneyMine(ORG));
ok(mine.potNow === 20 && mine.owed === 0 && mine.eventsPaid === 2, "members' Current HIO Pot is the same number; what he paid and owes is unchanged " + JSON.stringify([mine.potNow, mine.owed, mine.eventsPaid]));
const dr = (...a) => as('w-t', () => B.boardHioPayoutSave('e2', { how: 'drawing', pot: 20, winners: a.map(([memberId, amount]) => ({ memberId, amount })) }));
ok(!(await dr(['m1', 12], ['m2', 7])).ok && !(await dr(['m3', 20])).ok, 'drawing refused: amounts not adding up, a member not paid for all');
r = await dr(['m1', 12], ['m2', 8]);
ok(r.ok, 'drawing recorded: ' + r.message);
const pid = e => db.all('MoneyBook').find(p => p.eventId === e && !p.removed)._id;
ok(!(await as('w-t', () => B.boardHioPayoutUndo(pid('e1'), 'x'))).ok, 'an earlier payout cannot be taken back under a later one');
ok(!(await as('w-t', () => B.boardHioPayoutUndo(pid('e2'), ''))).ok && (await as('w-t', () => B.boardHioPayoutUndo(pid('e2'), 'wrong name'))).ok && (await dr(['m2', 20])).ok, 'take back needs a reason; then it can be recorded again');
ok(db.all('MoneyBook').length === 3 && db.all('ClubCharges').length === 7, 'nothing deleted, the ledger lines are untouched');
console.log(bad ? bad + ' FAILED' : 'PASS'); process.exit(bad ? 1 : 0);
