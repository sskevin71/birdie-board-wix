// S-015 (Kevin, Dec 9 2026): src/backend/checkIn.js memberDues — hole-in-one back pay (through hioMemberYear), this event's
// hole-in-one and skins (no skins back pay: Kevin, 3:10 PM), waivers, the "why" line and the My Season banner. Made-up rows only.
// usage: node tests/local/check-in.mjs
import fs from 'fs'; import path from 'path'; import os from 'os'; import { fileURLToPath, pathToFileURL } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const hio = pathToFileURL(path.join(here, '../../src/backend/hioClub.js')).href;
const src = fs.readFileSync(path.join(here, '../../src/backend/checkIn.js'), 'utf8').replace("'backend/hioClub'", JSON.stringify(hio));
const tmp = path.join(os.tmpdir(), 'ci-test-' + process.pid + '.mjs'); fs.writeFileSync(tmp, src);
const C = await import(pathToFileURL(tmp).href); fs.unlinkSync(tmp);
const H = await import(hio);
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };

const rule = H.hioRule('sterling-mga');
const evs = [['p', '2027-01-09', 'Sample Pinehurst'], ['r', '2027-02-13', 'Sample Rust Buster'], ['s', '2027-03-13', 'Sample St Patrick'], ['m', '2027-04-10', 'Sample Masters']]
  .map(([id, d, t]) => ({ _id: id, title: t, startDate: d + 'T15:00:00Z' }));
const season = H.hioSeasonEvents(evs, '2027', rule);
const ev = id => evs.find(e => e._id === id);
const L = (type, id, status = 'collected', amount = 5) => ({ type, forEventId: id, eventId: id, status, amount });
const base = (target, charges, played) => C.memberDues({ seasonEvents: season, target: ev(target), charges, rule, h1Fee: 0, h1On: true, skinsAmount: () => 20, playedIds: played || [] });

// Kevin's example: Kurt missed 2 events.
const kurt = [L('h1_event_fee', 'p'), L('skins', 'p', 'collected', 20)];
let d = base('m', kurt, ['p']);
ok(d.hioBack.count === 2 && d.hioBack.amount === 10 && d.hioBack.events.map(e => e._id).join() === 'r,s', 'hole-in-one back pay: 2 missed, $10 (' + JSON.stringify(d.hioBack) + ')');
ok(d.skinsBack === undefined, 'no skins back pay (Kevin, Dec 9 3:10 PM)');
ok(d.thisHio === 5 && d.thisSkins === 20 && d.total === 35 && d.backTotal === 10, 'this event $5 + $20 + $10 back pay, total $35 (' + d.total + ')');
ok(d.why === 'missed 2 events: hole-in-one back pay $10', 'why line: ' + d.why);
const y = H.hioMemberYear(kurt, season, rule, 0, new Date('2027-04-10T12:00:00Z'));
ok(y.behind === d.hioBack.count, 'hioMemberYear behind = the named events (' + y.behind + ')');
ok(d.played === 1 && d.qualifying === 3, 'played 1 of 3 qualifying events before the Masters');
let t = C.duesSentence(d, ev('m'), true);
ok(t === "You've played 1 of 3 qualifying events. Next event (Sample Masters) you owe $10 back pay + this event's $5 hole-in-one and $20 skins.", 'banner: ' + t);

// Waivers: the board forgave the Rust Buster's hole-in-one and skins.
d = base('m', kurt.concat([L('h1_waived', 'r', 'waived', 0)]));
ok(d.hioBack.count === 1 && d.hioBack.amount === 5 && d.why === 'missed 1 event: hole-in-one back pay $5', 'a waived event is not owed again (' + d.why + ')');

// Paid back pay at check-in clears it.
d = base('m', kurt.concat([L('h1_back_pay', 'r'), L('h1_back_pay', 's')]));
ok(d.backTotal === 0 && d.total === 25 && d.why === '', 'back pay paid: only this event is owed ($' + d.total + ')');
// Paid this event too: owes nothing.
d = base('m', kurt.concat([L('h1_back_pay', 'r'), L('h1_back_pay', 's'), L('h1_event_fee', 'm'), L('skins', 'm', 'collected', 20)]), ['p', 'r', 's']);
ok(d.total === 0 && d.hioPaidHere && d.skinsPaidHere, 'all paid: owes nothing');
ok(/paid up/.test(C.duesSentence(d, ev('m'), true)), 'banner says paid up');

// Before the season (first event): nothing from before.
d = base('p', []);
ok(d.backTotal === 0 && d.total === 25, 'first event: $5 + $20, no back pay');
t = C.duesSentence(d, ev('p'), false);
ok(t === 'The season starts with Sample Pinehurst. Nothing owed yet. At Sample Pinehurst: $5 hole-in-one and $20 skins.', 'pre-season banner: ' + t);
// An event with no skins and outside the club: nothing owed.
const santa = { _id: 'santa', title: 'Sample Santa', startDate: '2026-12-12T15:00:00Z' };
d = C.memberDues({ seasonEvents: season, target: santa, charges: [], rule, h1Fee: 0, h1On: true, skinsAmount: () => 0 });
ok(d.total === 0 && !d.hioHere && !d.skinsHere, 'an event outside the club with no skins: nothing owed');
// Hole-in-One Club switched off.
d = C.memberDues({ seasonEvents: season, target: ev('m'), charges: kurt, rule, h1Fee: 0, h1On: false, skinsAmount: () => 20 });
ok(d.hioBack.amount === 0 && d.thisHio === 0 && d.total === 20, 'club off: only this event\'s skins');
ok(C.backWhy({ hioBack: { events: [{ _id: 'r' }], amount: 5 } }) === 'missed 1 event: hole-in-one back pay $5', 'one missed event wording');
ok(C.skinsDue({ details: { skins: 'gross' } }, 20) === 20 && C.skinsDue({ details: { skins: 'gross', skinsPerDay: 25 }, startDate: '2027-04-10T15:00:00Z', endDate: '2027-04-11T15:00:00Z' }, 20) === 50 && C.skinsDue({ details: { skins: 'none' } }, 20) === 0 && C.skinsDue({ title: 'MGA Horse Race', details: {} }, 20) === 0, 'skins: $20 a day, two-day event x2, none / horse race 0');
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
