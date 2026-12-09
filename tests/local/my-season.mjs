// S-014 item 7 (Kevin, Dec 9 2026): My Season — what I paid and what I owe (src/backend/mySeason.js seasonList), made-up rows.
import { seasonList } from '../../src/backend/mySeason.js';
import { hioMemberYear, hioRule, hioSeasonEvents } from '../../src/backend/hioClub.js';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const rule = hioRule('sterling-mga');
const evs = [['p', '2027-01-09', 'Sample 2-Man Pinehurst'], ['r', '2027-02-13', 'Sample Rust Buster'], ['s', '2027-03-13', 'Sample St Patrick'], ['m', '2027-04-10', 'Sample Masters'], ['x', '2027-02-01', 'Practice: sample']].map(([id, d, t]) => ({ _id: id, title: t, startDate: d + 'T15:00:00Z', details: { skins: id === 'p' ? 'gross' : 'none' } }));
const base = (now, entries, results, charges) => { const he = hioSeasonEvents(evs, '2027', rule); const y = hioMemberYear(charges, he, rule, 0, now);
  return seasonList({ events: evs, entries, results, charges, h1Eligible: e => e.title.indexOf('Practice') < 0, skinsOffered: e => e.details.skins !== 'none', hioYear: y, now }); };
const pre = base(new Date('2026-12-09T12:00:00Z'), [], [], []);
ok(pre.rows.length === 4 && pre.rows.every(r => !r.red) && /not started/.test(pre.owe), 'before Jan 9: the schedule, nothing owed, no red rows (' + pre.owe + ')');
ok(pre.rows.map(r => r.eventId).join() === 'p,r,s,m', 'one row per MGA tournament in date order, practice left out');
const now = new Date('2027-03-20T12:00:00Z');
const entries = [{ eventId: 'p', status: 'entered', signedUpAt: '2027-01-02' }, { eventId: 's', status: 'entered', signedUpAt: '2027-03-01' }];
const results = [{ eventId: 'p', status: 'played' }, { eventId: 's', status: 'NS' }];
const charges = [{ type: 'h1_event_fee', forEventId: 'p', status: 'collected', amount: 5 }, { type: 'skins', eventId: 'p', status: 'collected', amount: 20 }];
const r = base(now, entries, results, charges);
const by = Object.fromEntries(r.rows.map(x => [x.eventId, x]));
ok(by.p.played === 'yes' && by.p.hio === 'paid' && by.p.skins === 'paid' && by.p.paidText === '$25' && !by.p.red, 'played, paid Hole-in-One and skins, $25');
ok(by.r.played === 'skipped' && by.r.signedUp === null && by.r.red && by.r.hio === 'not paid' && by.r.skins === 'not offered', 'skipped and did not sign up: red');
ok(by.s.played === 'no show' && by.s.red && /Hole-in-One not paid/.test(by.s.why), 'no show, Hole-in-One not paid: red');
ok(by.m.played === 'coming up' && !by.m.red, 'a coming tournament is not red');
ok(/missed 2 tournaments — you now owe \$15 to stay in the Hole-in-One Club/.test(r.owe), 'owe sentence from hioMemberYear: 2 behind + the next ($15): ' + r.owe);

// S-015 (Kevin, Dec 9 2026): finish, POY points, money won, skins won, paid by kind, totals; red rows from the check-in dues.
{
  const now2 = new Date('2027-03-20T12:00:00Z');
  const res = [{ eventId: 'p', placeKind: 'Net', placeText: '1st', place: 1, points: 25, prize: 163 }, { eventId: 'p', placeKind: 'Gross', placeText: 'T3', place: 3, points: 25, prize: 0 }];
  const ch = [{ type: 'h1_event_fee', forEventId: 'p', eventId: 'p', status: 'collected', amount: 5 }, { type: 'skins', forEventId: 'p', eventId: 'p', status: 'collected', amount: 20 }, { type: 'h1_back_pay', forEventId: 'r', eventId: 's', status: 'collected', amount: 5 }, { type: 'skins_waived', forEventId: 'r', eventId: 's', status: 'waived', amount: 0 }];
  const dues = { total: 30, backTotal: 5, hioBack: { events: [{ _id: 's', fee: 5 }] }, skinsBack: { events: [] } };
  const out = seasonList({ events: evs, entries: [{ eventId: 'p', status: 'entered' }], results: res, charges: ch, h1Eligible: e => e.title.indexOf('Practice') < 0, skinsOffered: e => e.details.skins !== 'none', hioYear: null, now: now2,
    skinsWon: [{ eventId: 'p', amount: 40 }], dues });
  const p = out.rows.find(r => r.eventId === 'p'), r = out.rows.find(x => x.eventId === 'r'), s2 = out.rows.find(x => x.eventId === 's');
  ok(p.finish === 'Net 1st · Gross T3' && p.points === 25 && p.won === 163 && p.wonText === '$163' && p.skinsWon === 40 && p.hioPaid === 5 && p.skinsPaid === 20, 'S-015 row: finish, points, money, skins won, paid by kind ' + JSON.stringify([p.finish, p.points, p.won, p.skinsWon, p.hioPaid, p.skinsPaid]));
  ok(r.hioPaid === 5 && !r.red && r.waived && r.why === 'waived by the board', 'S-015: back pay paid later belongs to the event it pays for; a waived event is not red');
  ok(s2.red && /Hole-in-One \$5 not paid/.test(s2.why), 'S-015: red = owed from before (' + s2.why + ')');
  ok(out.totals.points === 25 && out.totals.won === 163 && out.totals.skinsWon === 40 && out.totals.owed === 30, 'S-015 totals ' + JSON.stringify(out.totals));
}
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
