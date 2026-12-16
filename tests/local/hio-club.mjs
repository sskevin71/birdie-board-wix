// Checks src/backend/hioClub.js (P4 item 15, Sterling MGA board decision Dec 3 2026): Hole-in-One Club ledger rules.
// usage: node tests/local/hio-club.mjs
import { hioRule, hioFee, hioEligible, hioSeasonEvents, hioMemberYear, hioCheckInPlan } from '../../src/backend/hioClub.js';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const E = (id, title, date, x = {}) => ({ _id: id, title, startDate: date + 'T12:00:00Z', endDate: date + 'T12:00:00Z', status: 'draft', ...x });
// the 2027 Sterling MGA schedule as it is in the CMS (Dec 5 2026), plus Santa's Revenge 2026 and a practice event
const ALL = [
  E('santa26', "Santa's Revenge 3-Man Scramble", '2026-12-12', { status: 'open', countsForPOY: false }),
  E('pine', '2-Man Modified Pinehurst', '2027-01-09'), E('prac', 'Practice: Client Setup (Individual Stroke Play)', '2027-01-09'),
  E('rust', 'Rust Buster', '2027-02-13'), E('stpat', "St. Patrick's Day Classic", '2027-03-13'), E('masters', 'MGA Masters', '2027-04-10'),
  E('senior', 'Senior Club Championship', '2027-05-01', { countsForPOY: false }), E('bm', 'Birdie Mania', '2027-05-08'), E('mm', 'Member-Member Championship', '2027-06-12'),
  E('666', 'Hotter than Hell 6-6-6', '2027-06-26'), E('rwb', 'Red White & Blue Shamble', '2027-07-10'), E('ryder', 'Sterling MGA Ryder Cup', '2027-08-07'),
  E('cc', 'SCC Club Championship', '2027-09-11', { countsForPOY: false }), E('fall', 'Fall Classic', '2027-09-25'), E('mg', 'Member Guest', '2027-10-07', { countsForPOY: false }),
  E('vet', 'Veterans Classic', '2027-11-13'), E('horse', 'MGA Horse Race', '2027-11-21', { format: 'Horse Race (elimination)', countsForPOY: false }),
  E('santa27', "Santa's Revenge 3-Man Scramble", '2027-12-11', { countsForPOY: false }),
];
const R = hioRule('sterling-mga', null);
ok(R.starts === '2027-01-09' && R.fees['2027'] === 5 && R.mgaOnly, 'Sterling rule: starts Jan 9 2027, $5 in 2027, MGA tournaments only');
ok(!hioEligible(ALL[0], R), "Santa's Revenge Dec 12 2026: before the start, no Hole-in-One Club");
ok(hioEligible(ALL[1], R), 'Jan 9 2027 Pinehurst counts');
const Y = hioSeasonEvents(ALL, 2027, R);
ok(Y.map(e => e._id).join() === 'pine,rust,stpat,masters,bm,mm,666,rwb,ryder,fall,vet,santa27', '2027: 12 MGA tournaments (no club events, no horse race, no practice) ' + Y.map(e => e._id).join());
ok(hioFee(Y[0], R, 3) === 5 && hioFee(ALL[0], R, 3) === 3, '2027 fee $5; other seasons the club fee');
ok(hioEligible({ ...ALL[16], h1Eligible: true }, R) && !hioEligible({ ...Y[1], h1Eligible: false }, R), "the board's switch on an event wins (horse race on, Rust Buster off)");
const O = hioRule('other-club', null);
ok(!O.starts && !O.mgaOnly && hioEligible(ALL[13], O) && hioFee(ALL[1], O, 3) === 3, 'another club: no start date, club events count, club fee');
const R2 = hioRule('sterling-mga', { h1Starts: '2027-02-01', h1FeeBySeason: { 2027: 6 } });
ok(!hioEligible(ALL[1], R2) && hioFee(Y[1], R2, 3) === 6, 'a settings row can move the start and the fee');

// check-in: pay as he goes, then pay ahead for the rest of the year
let lines = [];
let p = hioCheckInPlan(lines, Y, 'pine', 1, R, 3);
ok(p.add.length === 1 && p.add[0].forEventId === 'pine' && p.add[0].amount === 5 && p.total === 5 && !p.mark.length, 'pay as he goes: $5 for this event');
lines = [{ _id: 'l1', type: 'h1_event_fee', forEventId: 'pine', status: 'collected', amount: 5 }, { _id: 'l2', type: 'h1_event_fee', forEventId: 'rust', status: 'open', amount: 5 }, { _id: 'l3', type: 'skins', forEventId: 'rust', status: 'open', amount: 20 }];
p = hioCheckInPlan(lines, Y, 'rust', 1, R, 3);
ok(p.mark.join() === 'l2' && !p.add.length && p.total === 5, 'charged at sign-up: the open line is marked paid, not charged twice; skins untouched');
p = hioCheckInPlan(lines, Y, 'pine', 99, R, 3);
ok(p.skip.join() === 'pine' && p.mark.join() === 'l2' && p.add.length === 10 && p.total === 55, 'pay the rest of the year from Jan 9 with Jan 9 paid: 11 events, $55 ' + JSON.stringify([p.events, p.total]));
p = hioCheckInPlan([], Y, 'pine', 12, R, 3);
ok(p.events === 12 && p.total === 60, 'the whole 2027 year up front: 12 events, $60 (the board said 13 events / $65: see Waiting on Kevin)');
let err = ''; try { hioCheckInPlan([], Y, 'senior', 1, R, 3); } catch (e) { err = e.message; }
ok(/does not count/.test(err), 'a club event cannot be paid at check-in');

// member's year
let y = hioMemberYear([{ type: 'h1_event_fee', forEventId: 'pine', status: 'collected', amount: 5 }, { type: 'h1_event_fee', forEventId: 'rust', status: 'collected', amount: 5 }, { type: 'h1_event_fee', forEventId: 'masters', status: 'collected', amount: 5 }, { type: 'h1_event_fee', forEventId: 'bm', status: 'open', amount: 5 }], Y, R, 3, new Date('2027-02-20'));
ok(y.paidThrough && y.paidThrough._id === 'rust' && y.paid === 3, 'paid through Rust Buster (St. Patrick\'s not paid breaks the run) ' + JSON.stringify(y.paidThrough));
ok(y.owed === 5 && y.owedEvents === 1 && y.yearFee === 60 && y.events === 12, 'owes $5, year $60, 12 events');
ok(y.restOfYear.events === 9 && y.restOfYear.amount === 45, 'rest of the year from Feb 20: 9 unpaid events, $45 ' + JSON.stringify(y.restOfYear));
y = hioMemberYear([{ type: 'h1_event_fee', forEventId: 'rust', status: 'void', amount: 5 }], Y, R, 3, new Date('2027-01-01'));
ok(!y.paidThrough && y.owed === 0 && y.paid === 0, 'a void line counts for nothing');
// S-009 (Kurt Lilley, Dec 7 2026): Eligible tournament # N of M · Paid · Behind · Balance to continue participation
const L = (ids, st = 'collected') => ids.map(id => ({ type: 'h1_event_fee', forEventId: id, status: st, amount: 5 }));
let k = hioMemberYear(L(['pine', 'rust', 'stpat']), Y, R, 3, new Date('2027-05-01T15:00:00Z'));
ok(k.next === 5 && k.events === 12 && k.paid === 3 && k.behind === 1 && k.balance === 10, "Kurt's example: 4 played, 3 paid, $5 fee: # 5 of 12, Paid 3, Behind 1, Balance $10 " + JSON.stringify([k.next, k.paid, k.behind, k.balance]));
k = hioMemberYear(L(['pine', 'rust', 'stpat', 'masters']), Y, R, 3, new Date('2027-05-01T15:00:00Z'));
ok(k.next === 5 && k.behind === 0 && k.balance === 5, 'paid up: Behind 0, Balance = the next one $5');
k = hioMemberYear(L(['pine', 'rust', 'stpat', 'masters', 'bm']), Y, R, 3, new Date('2027-05-01T15:00:00Z'));
ok(k.behind === 0 && k.balance === 0, 'next one paid ahead: Balance $0');
k = hioMemberYear([], Y, R, 3, new Date('2027-05-01T15:00:00Z'));
ok(k.next === 5 && k.paid === 0 && k.behind === 4 && k.balance === 25, 'never paid: Behind 4, Balance $25');
k = hioMemberYear(L(['pine']), Y, R, 3, new Date('2027-12-20T15:00:00Z'));
ok(k.next === 12 && k.seasonOver && k.behind === 11 && k.balance === 55, 'season over: # 12 of 12, only what is behind');
k = hioMemberYear(L(['pine', 'rust', 'stpat']), Y, R, 3, new Date('2027-04-10T13:00:00Z'));
ok(k.next === 4 && k.behind === 0 && k.balance === 5, "today is a tournament day (Masters Apr 10): today's counts as next " + JSON.stringify([k.next, k.behind, k.balance]));
// Kurt Lilley's sketch (Dec 16 2026): Events | Entry | Paid | Owed rows. Paid event 1, missed event 2, event 3 next:
// owed $0, $5, $10; paid $5, $0, blank; nothing owed after the next event.
k = hioMemberYear(L(['pine']), Y, R, 3, new Date('2027-03-01T15:00:00Z'));
const rw = k.rows || [];
ok(rw.length === 12 && rw.map(r => r.fee).join() === '5,5,5,5,5,5,5,5,5,5,5,5', 'rows: 12 events at $5 entry');
ok(JSON.stringify(rw.slice(0, 4).map(r => [r.n, r.paid, r.owed, r.next])) === JSON.stringify([[1, 5, 0, false], [2, 0, 5, false], [3, null, 10, true], [4, null, null, false]]), "rows match Kurt's sketch: " + JSON.stringify(rw.slice(0, 4).map(r => [r.n, r.paid, r.owed, r.next])));
ok(rw[2].owed === k.balance, 'the next row owes the balance');
k = hioMemberYear(L(['pine', 'rust', 'stpat', 'masters', 'bm']), Y, R, 3, new Date('2027-03-01T15:00:00Z'));
ok(k.rows[2].next && k.rows[2].owed === 0 && k.rows[4].paid === 5 && k.rows[4].owed === null, 'paid ahead: next owes $0, a later paid event shows paid and no owed');
k = hioMemberYear(L(['pine']), Y, R, 3, new Date('2027-12-20T15:00:00Z'));
ok(k.rows[11].owed === 55 && k.rows[11].paid === 0 && !k.rows.some(r => r.next), 'season over: every row owed, last row = balance');
k = hioMemberYear([], Y, R, 3, new Date('2026-12-16T15:00:00Z'));
ok(k.rows[0].next && k.rows[0].owed === 5 && k.rows[0].paid === null && k.rows[1].owed === null, 'before the season: event 1 is next, $5, nothing else owed');
console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0);
