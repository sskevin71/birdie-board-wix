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
// Kevin, Dec 18 2026, 6:50 PM Central: live at all times, keeps totaling until someone wins, $0 after a win, stays in 2027.
const k = [E('j', '2027-01-09'), E('f', '2027-02-13'), E('m', '2027-03-13')];
const kl = [L('a', 'j'), L('b', 'j'), L('a', 'f'), L('b', 'f')];
const kr = { potStart: 2650, starts: '2027-01-09' };
ok(hioPotRun(k, kl, [], kr, { today: '2027-03-01' }).next.pot === 2670, 'nobody has won: Jan + Feb keep totaling on top of the $2,650 ($2,670 going into March)');
ok(hioPotRun(k, kl, [{ eventId: 'f', memberId: 'a', name: 'A' }], kr, { today: '2027-03-01' }).next.pot === 0, 'won at the Rust Buster: March shows $0');
ok(hioPotRun(k, kl.concat([L('c', 'm')]), [{ eventId: 'f', memberId: 'a', name: 'A' }], kr, { today: '2027-03-14' }).rows[2].pot === 5, 'March builds again from its own entries');
const n28 = hioPotRun([E('j8', '2028-01-08')], [L('a', 'j8')], [], kr, { today: '2028-01-01' });
ok(n28.rows[0].carriedIn === 0 && n28.next.pot === 5, '2028 starts at $0: the $2,650 and 2027 money never carry over');
import { hioRule } from '../../src/backend/hioClub.js';
ok(hioRule('sterling-mga').potStart === 0, 'Sterling 2027 pot starts at $0 (Kevin, Dec 18 2026: "0 is at 2027, not 2650")');
// SA-15 (APPROVED BY KEVIN Dec 22 2026). Fix 1: back pay goes into the pot of the event where it was paid.
{
  const ev3 = [E('jan', '2027-01-09'), E('feb', '2027-02-13'), E('mar', '2027-03-13')];
  const base = [L('a', 'jan'), L('a', 'feb'), L('b', 'jan'), L('b', 'feb')];
  const back = { ...L('c', 'jan'), collectedAt: '2027-03-13T14:00:00Z' }, back2 = { ...L('c', 'feb'), collectedAt: '2027-03-13T14:00:00Z' };
  let q = hioPotRun(ev3, base.concat([back, back2, L('c', 'mar')]), [{ eventId: 'feb', memberId: 'a', name: 'A' }], { potStart: 0 }, { today: '2027-03-20' });
  ok(q.rows[1].winners[0].amount === 20 && q.rows[1].pot === 20, 'Feb ace pays $20; $10 back pay taken in March does not raise it ' + JSON.stringify(q.rows[1].winners));
  ok(q.rows[2].paidIn === 15 && q.rows[2].pot === 15, 'the $10 back pay lands in the March pot ($5 + $10)');
  q = hioPotRun(ev3, base.concat([{ ...L('c', 'jan'), collectedAt: '2027-01-10T23:30:00Z' }]), [], { potStart: 0 }, { today: '2027-03-01' });
  ok(q.rows[0].paidIn === 15, 'cash typed in the evening after the event (UTC next day) stays in its own event');
  q = hioPotRun(ev3, base.concat([{ ...L('c', 'mar'), collectedAt: '2027-01-09T14:00:00Z' }]), [], { potStart: 0 }, { today: '2027-03-01' });
  ok(q.rows[2].paidIn === 5 && q.rows[0].paidIn === 10, 'paid ahead in January still sits in March');
  q = hioPotRun(ev3, base.concat([{ ...L('c', 'jan'), eventId: 'feb' }]), [], { potStart: 0 }, { today: '2027-03-01' });
  ok(q.rows[1].paidIn === 15 && q.rows[0].paidIn === 10, 'a January fee written at the February check-in goes into February');
  q = hioPotRun(ev3, base.concat([{ ...L('c', 'feb'), collectedAt: '2027-05-01T14:00:00Z' }]), [], { potStart: 0 }, { today: '2027-05-02' });
  ok(q.rows[2].paidIn === 5 && q.rows[2].carriedOut === 25, 'back pay after the last event goes into the last pot');
  // Fix 2: a member who paid this event but owes back pay for an earlier one: payout held until collected or waived.
  const miss = [L('a', 'jan'), L('a', 'feb'), L('a', 'mar'), L('c', 'feb'), L('c', 'mar')];
  q = hioPotRun(ev3, miss, [{ eventId: 'mar', memberId: 'c', name: 'C', hole: 4 }], { potStart: 0, fees: { 2027: 5 } }, { today: '2027-03-20' });
  let w = q.rows[2].winners[0];
  ok(w && w.amount === 0 && w.held === 25 && w.owesBackPay && w.owesBackPay.events === 1 && w.owesBackPay.amount === 5, 'owes January: listed with the pot held, no payout ' + JSON.stringify(w));
  ok(q.paidOut === 0 && q.held === 25 && q.rows[2].carriedOut === 0, 'his share is held, not carried over and not paid out');
  q = hioPotRun(ev3, miss.concat([{ ...L('c', 'jan'), status: 'waived' }]), [{ eventId: 'mar', memberId: 'c', name: 'C' }], { potStart: 0 }, { today: '2027-03-20' });
  ok(q.rows[2].winners[0].amount === 25 && !q.rows[2].winners[0].owesBackPay, 'board waives January: he is paid the pot');
  q = hioPotRun(ev3, miss.concat([{ ...L('c', 'jan'), collectedAt: '2027-03-25T14:00:00Z' }]), [{ eventId: 'mar', memberId: 'c', name: 'C' }], { potStart: 0 }, { today: '2027-03-26' });
  ok(q.rows[2].winners[0].amount === 30 && !q.rows[2].winners[0].owesBackPay, 'board collects the back pay after the ace: he is paid (March pot incl. that $5)');
  q = hioPotRun(ev3, miss, [{ eventId: 'mar', memberId: 'a', name: 'A' }, { eventId: 'mar', memberId: 'c', name: 'C' }], { potStart: 0 }, { today: '2027-03-20' });
  ok(q.rows[2].winners.find(x => x.memberId === 'a').amount === 12.5 && q.rows[2].winners.find(x => x.memberId === 'c').held === 12.5, 'two aces: the paid-up member gets his half, the other half is held');
}
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
