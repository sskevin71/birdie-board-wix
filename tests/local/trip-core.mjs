// Rules for running a golf trip (src/backend/tripCore.js, Kevin, Dec 31 2026). Made-up names and numbers only.
// usage: node tests/local/trip-core.mjs
import * as T from '../../src/backend/tripCore.js';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const no = (f, re) => { try { f(); return false; } catch (e) { return e instanceof T.TripSay && re.test(e.message); } }, J = JSON.stringify;

ok(T.tripKind({ gameSettings: { tripKind: 'guys' } }) === 'guys' && T.tripKind({ gameSettings: { tripKind: 'x' } }) === '' && T.tripKind({}) === '', 'guys, couples, or not picked');
const H = [{ _id: 'h1', rooms: [{ room: 'Bedroom 1', guests: ['Ann Sample', 'Bob Sample'], owes: 1061.55, paid: 200 }] }];
ok(J(T.dueOf({ name: 'Cal', owes: 1360, paid: 100 }, H)) === J({ by: 'person', owes: 1360, paid: 100, due: 1260 }), 'a balance on the person');
ok(T.dueOf({ name: 'bob sample' }, H).due === 861.55 && T.dueOf({ name: 'Bob Sample' }, H).by === 'room', 'a balance on the bedroom is shared by the people in it');
ok(T.dueOf({ name: 'Dee' }, H).due === 0 && T.dueOf({ name: 'Eve', owes: 100, paid: 150 }, []).due === 0, 'nothing owed, or overpaid, is never a minus');

const L = 'https://enroll.zellepay.com/qr-codes?data=eyJ0b2tlbiI6IjU1NTAxMDAxMDAifQ%3D%3D';
ok(T.zelleLink(L) === L && ['http://enroll.zellepay.com/qr-codes?data=x', 'https://enroll.zellepay.com.evil.example/qr-codes?data=x', 'https://zellepay.example/qr-codes?data=x', 'https://enroll.zellepay.com/qr-codes?data="><script>', 'javascript:alert(1)', ''].every(x => T.zelleLink(x) === ''), 'only a link from Zelle’s own code address is kept');
const P = { on: true, zelle: '(281) 555-0142', zelleName: 'Sample Organizer', venmo: '@Sample-Org-9', ping: 'Org@Example.com' };
ok(J(T.cleanPay({ ...P, link: L })) === J({ on: true, zelle: '281-555-0142', zelleName: 'Sample Organizer', link: L, qr: '', venmo: 'Sample-Org-9', ping: 'org@example.com', pingCell: '' }), 'the pay form is tidied');
ok(no(() => T.cleanPay({ ...P, zelle: '555' }), /10-digit/) && no(() => T.cleanPay({ ...P, link: 'https://example.com' }), /not a Zelle code/) && no(() => T.cleanPay({ on: true, ping: 'a@b.co' }), /where to pay/) && no(() => T.cleanPay({ ...P, ping: '' }), /payment alerts/) && no(() => T.cleanPay({ ...P, zelleName: '' }), /name your bank shows/), 'and refused in plain words when something is missing');
ok(T.cleanPay({ on: false }).on === false, 'it can be saved switched off and empty');
ok(T.cleanPay({ ...P, qr: 'data:image/png;base64,AAAA' }).qr && !T.cleanPay({ ...P, qr: 'data:image/svg+xml;base64,AAAA' }).qr && !T.cleanPay({ ...P, qr: 'https://example.com/x.png' }).qr, 'the code picture is a real picture, never a link or a drawing with code in it');
const n = T.payFromNote('Pat Sample · Venmo @PAT-SAMPLE-9 · Zelle 281-555-0142', 'Pat Sample');
ok(n.zelle === '281-555-0142' && n.venmo === 'PAT-SAMPLE-9' && n.zelleName === 'Pat Sample', 'an old "Pay to" line starts the form');
ok(T.payFromNote('Zelle pat@example.com', 'P').zelle === 'pat@example.com' && T.payFromNote('check or cash', 'P').zelle === '', 'with an email, or with neither');
ok(T.venmoLink('Sample-Org-9', 1260, 'Classic & more') === 'https://venmo.com/Sample-Org-9?txn=pay&amount=1260.00&note=Classic%20%26%20more', 'the Venmo link carries the amount');

ok(T.leftToSay(1260, [{ status: 'said', amount: 500 }, { status: 'ok', amount: 100 }, { status: 'no', amount: 40 }]) === 760, 'what already waits on the organizer can’t be said twice');
ok(T.checkAmount('$1,260', 1260) === 1260 && T.checkAmount('100.50', 1260) === 100.5 && no(() => T.checkAmount('0', 10), /amount/) && no(() => T.checkAmount('abc', 10), /amount/) && no(() => T.checkAmount(-5, 10), /amount/) && no(() => T.checkAmount(1261, 1260), /1,260/), 'an amount is more than nothing and never over the balance');

ok(T.tripDates('2027-04-21T17:00:00Z', '2027-04-25T23:00:00Z') === 'April 21-25, 2027' && T.tripDates('2027-04-29T17:00:00Z', '2027-05-02T17:00:00Z') === 'April 29 to May 2, 2027' && T.tripDates('2027-04-21T17:00:00Z') === 'April 21, 2027' && T.tripDates(null) === '', 'trip dates in words');
const D = T.tripDays('2027-04-21T17:00:00Z', '2027-04-25T23:00:00Z');
ok(D.length === 5 && T.dayName(D[1]) === 'Thu Apr 22' && T.roundDate({ day: 'Thu Apr 22' }, D) === '2027-04-22', 'the days of the trip, and a saved round finds its own');
ok(J(T.teesOf('White / Gold (seniors)')) === J({ tee: 'White', senior: 'Gold' }) && T.teesText('White', 'Gold') === 'White / Gold (seniors)' && T.teesText('Blue', '') === 'Blue', 'tees split and joined the way they are saved');
const R = T.cleanRounds([{ date: '2027-04-23', course: 'Sample Bear', tee: 'Brown' }, { date: '2027-04-22', course: 'Sample Links', tee: 'White', senior: 'Gold', time: '08:30' }]);
ok(R[0].day === 'Thu Apr 22' && R[0].tees === 'White / Gold (seniors)' && R[0].time === '08:30' && R[1].course === 'Sample Bear' && no(() => T.cleanRounds([{ date: '2027-04-22', course: '' }]), /course for Thu Apr 22/), 'golf days are put in order');
const old = [{ day: 'Thu Apr 22', course: 'A' }, { day: 'Fri Apr 23', course: 'B' }], saved = ['THU APR 22 · Sample Links', 'FRI APR 23 · Sample Bear'];
ok(J(T.playsOn(saved, old)) === '[0,1]' && J(T.playsOn(['FRI JULY 23 · X'], [{ day: 'Fri Jul 23', course: 'X' }])) === '[0]' && J(T.playsOn(['Thu'], [{ day: 'Thu', course: 'X' }, { day: 'Fri', course: 'Y' }])) === '[0]', 'who plays which day, from the lines already on file');
ok(J(T.moveDays(saved, old, R)) === J(['THU APR 22 · Sample Links', 'FRI APR 23 · Sample Bear']) && T.moveDays([saved[0]], old, R).length === 1 && T.moveDays([], old, R).length === 0, 'new golf days: all-days players get them all, others keep theirs');

ok(J(T.parseNames('1. Ann Sample 281-555-0101\nBob Sample bob@example.com\n\nann sample\nCal O’Sample')) === J([{ name: 'Ann Sample', email: '', phone: '281-555-0101' }, { name: 'Bob Sample', email: 'bob@example.com', phone: '' }, { name: 'Cal O’Sample', email: '', phone: '' }]), 'a pasted list: numbers, cells and emails sorted out, repeats dropped');
ok(T.parseNames('Ann Sample, Bob Sample').length === 2 && T.parseNames('').length === 0, 'names with commas');
const p = T.cleanPerson({ name: ' Ann   Sample ', phone: '2815550101', hci: '+1.2', owes: '$900', days: [0] }, R);
ok(p.name === 'Ann Sample' && p.phone === '281-555-0101' && p.hci === -1.2 && p.owes === 900 && J(p.golfDays) === J(['THU APR 22 · Sample Links']), 'one person tidied; a plus handicap is kept as a plus');
ok(no(() => T.cleanPerson({ name: '' }), /name/) && no(() => T.cleanPerson({ name: 'Ann S', phone: '12' }), /10 digits/) && no(() => T.cleanPerson({ name: 'Ann S', email: 'x' }), /email/) && no(() => T.cleanPerson({ name: 'Ann S', hci: '99' }), /handicap/) && no(() => T.cleanPerson({ name: 'Ann S', owes: '-5' }), /owes/), 'and refused in plain words');
ok(T.personRowId('t', 'Ann Sample', new Set(['t-ann-sample'])) === 't-ann-sample-2', 'a row id is never taken twice');
ok(T.cleanHouse({ name: 'Sample Inn', url: 'www.example.com/x' }).url === 'https://www.example.com/x' && no(() => T.cleanHouse({ name: 'Sample Inn', url: 'javascript:alert(1)' }), /link/) && no(() => T.cleanHouse({ kind: 'House' }), /house/), 'hotel or house');
const pr = { rules: {}, couples: [['Ann S', 'Bob S']], ladies: ['Ann S'], days: { d1: { groups: [{ players: ['Ann S', 'Cal S'], scorer: 'Ann S' }, { players: ['Ann S'] }], out: [] } } };
const r2 = T.renameInPairings(pr, 'Ann S', 'Ann T'), r3 = T.renameInPairings(pr, 'Ann S', '');
ok(r2.couples[0][0] === 'Ann T' && r2.days.d1.groups[0].scorer === 'Ann T' && r3.couples.length === 0 && r3.days.d1.groups.length === 1 && T.renameInPairings(pr, 'Zed', 'Q') === pr && pr.couples[0][0] === 'Ann S', 'a new name or a person who left reaches the groups');

const e = (id, s, x) => ({ _id: id, startDate: s, ...x }), now = Date.parse('2026-12-31T18:00:00Z');
ok(T.tripOrder([e('couples', '2027-05-06'), e('classic', '2027-04-21'), e('last', '2026-04-20', { status: 'complete' }), e('older', '2025-04-20')], now).map(x => x._id).join() === 'classic,couples,last,older', 'a client with two trips opens on the next one');
const m = T.paidEmail({ who: 'Pat Sample', amt: 1260, how: 'Zelle', trip: 'Sample Classic', due: 1260, link: 'https://example.com/x' });
ok(m.subject === 'Pat Sample says they paid $1,260, paid in full · Sample Classic' && /Yes, I got it/.test(m.body) && /leaves \$760/.test(T.paidEmail({ who: 'P', amt: 500, how: 'Zelle', trip: 'S', due: 1260, link: '' }).body), 'the email that tells the organizer');
{ const { ruleFields, planFile } = await import('../../scripts/data-sync.mjs'), fs = await import('fs'), j = JSON.parse(fs.readFileSync(new URL('../../data/cox-classic/trip-kind-2026-12-31.json', import.meta.url))), at = new Date('2027-01-01'), f = gs => ruleFields({ gameSettings: gs }, j.rules, j.until, at).out;
  const plan = await planFile('x.json', j, async () => ({ gameSettings: { rounds: [1] } }), at); ok(plan[0].id === '2027-cox-classic' && JSON.stringify(plan[0].set) === '{"gameSettings.tripKind":"guys"}', 'a publish makes the Cox Classic a guys trip, and touches nothing else on it'); ok(!Object.keys(f({ tripKind: 'couples' })).length && !Object.keys(f({ tripKind: 'guys' })).length, 'and never changes a choice made on the site'); }
console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0);
