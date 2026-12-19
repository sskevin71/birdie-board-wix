// SA-6 (Kevin, Dec 18 2026): src/backend/hioClub.js hioPotRun, the Hole-in-One pot by the posted HIO Club rules. Made-up rows only.
// usage: node tests/local/hio-pot.mjs
import { hioPotRun } from '../../src/backend/hioClub.js';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const E = (id, d) => ({ _id: id, title: 'Event ' + id, startDate: d + 'T15:00:00Z' });
const evs = [E('jan', '2027-01-09'), E('feb', '2027-02-13'), E('mar', '2027-03-13'), E('dec', '2027-12-11')];
const L = (m, ev, st = 'collected', amt = 5) => ({ type: 'h1_event_fee', memberId: m, forEventId: ev, status: st, amount: amt, season: '2027' });
const lines = [];
['a', 'b', 'c', 'd'].forEach(m => lines.push(L(m, 'jan')));
['a', 'b'].forEach(m => ['feb', 'mar', 'dec'].forEach(e => lines.push(L(m, e)))); // a and b paid the year up front
lines.push(L('c', 'feb')); lines.push(L('d', 'feb', 'open')); lines.push(L('c', 'mar', 'void'));
const rule = { potStart: 2650 };
let r = hioPotRun(evs, lines, [], rule, { today: '2027-03-01' });
ok(r.rows[0].carriedIn === 2650 && r.rows[0].paidIn === 20 && r.rows[0].pot === 2670, 'January: $2,650 on hand + 4 x $5 = $2,670');
ok(r.rows[1].carriedIn === 2670 && r.rows[1].paidIn === 15 && r.rows[1].pot === 2685, 'no ace: carries over; February adds only paid fees (open and void left out)');
ok(r.rows[2].paidIn === 10, 'paid-ahead money sits in its own event, not January');
ok(r.next && r.next._id === 'mar' && r.next.pot === 2695, 'next event pot shown: $2,695');
r = hioPotRun(evs, lines, [{ eventId: 'feb', memberId: 'c', name: 'C', hole: 8 }], rule, { today: '2027-03-01' });
ok(r.rows[1].winners.length === 1 && r.rows[1].winners[0].amount === 2685 && r.rows[1].carriedOut === 0, 'an ace by a paid member wins the whole event pot');
ok(r.rows[2].carriedIn === 0 && r.rows[2].pot === 10, 'the pot starts over in the next event');
r = hioPotRun(evs, lines, [{ eventId: 'jan', memberId: 'a', name: 'A' }, { eventId: 'jan', memberId: 'b', name: 'B' }, { eventId: 'jan', memberId: 'x', name: 'X' }], rule, { today: '2027-03-01' });
ok(r.rows[0].winners.length === 2 && r.rows[0].winners[0].amount === 1335 && r.rows[0].carriedOut === 0, 'two aces split the pot: $1,335 each');
ok(r.rows[0].notInClub.length === 1 && r.rows[0].notInClub[0].name === 'X', 'an ace by a member who did not pay in wins nothing and is listed');
const odd = hioPotRun([E('jan', '2027-01-09')], [L('a', 'jan'), L('b', 'jan')], [{ eventId: 'jan', memberId: 'a' }, { eventId: 'jan', memberId: 'b' }, { eventId: 'jan', memberId: 'a2' }], { potStart: 0.01 }, { today: '2027-02-01' });
ok(odd.rows[0].pot === 10.01 && odd.rows[0].winners[0].amount === 5 && odd.rows[0].carriedOut === 0.01, 'an odd cent carries over');
r = hioPotRun(evs, lines, [], rule, { today: '2027-12-12', drawNames: 2, names: { a: 'Able, A', b: 'Baker, B' } });
ok(r.drawing.due && r.drawing.pot === 2705 && r.drawing.each === 1352.5, 'no ace by December: the balance incl. December entries goes to the drawing ($1,352.50 for 2 names)');
ok(JSON.stringify(r.drawing.eligible.map(x => x.name)) === '["Able, A","Baker, B"]', 'only members paid for every qualifying event can be drawn');
r = hioPotRun(evs, lines, [{ eventId: 'dec', memberId: 'a', name: 'A' }], rule, { today: '2027-12-12' });
ok(!r.drawing.due && r.drawing.pot === 0, 'an ace in December: no drawing');
ok(hioPotRun([], [], [], rule).rows.length === 0, 'no events: nothing');
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
