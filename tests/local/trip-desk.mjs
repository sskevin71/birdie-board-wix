// Running a golf trip (Kevin, Dec 31 2026): the real server code (backend/tripDesk.js, tripCore.js, board.web.js) against an
// in-memory store with made-up people. Every email is caught, none is sent.
// usage: node --import ./tests/local/wixsim/register.mjs tests/local/trip-desk.mjs
import { db, als, jitter } from './wixsim/store.mjs';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const mails = [], base = globalThis.__WIX.named;
globalThis.__WIX.named = (m, k) => {
  if (k === 'emailTransmissions') return { sendEmailTransmission: async e => { mails.push({ to: e.toRecipients[0].emailAddress, subject: e.emailSubject || '', all: JSON.stringify(e) }); return { status: 'ACCEPTED' }; } };
  if (k === 'auth') return { elevate: f => f };
  return base(m, k);
};
const QR = 'https://enroll.zellepay.com/qr-codes?data=eyJ0b2tlbiI6IjU1NTAxMDAxMDAifQ%3D%3D', ORG = 'sample-trip', T = '2027-sample', R = [{ day: 'Thu Apr 22', course: 'Sample Links', tees: 'White / Gold (seniors)' }, { day: 'Fri Apr 23', course: 'Sample Bear', tees: 'Brown' }];
const who = (id, name, x) => ({ _id: id, tripId: T, organizationId: ORG, name, golfer: true, email: '', phone: '', owes: 1360, paid: 0, golfDays: ['THU APR 22 · Sample Links', 'FRI APR 23 · Sample Bear'], sortOrder: Number(id.slice(1)), ...x });
function fresh() {
  mails.length = 0; db.clear();
  db.put('Organizations', [{ _id: ORG, title: 'Sample Classic', type: 'golf trip (away)', settings: { testMode: false, organizer: 'Olan Organizer', adminList: [{ name: 'Olan Organizer', email: 'olan@example.invalid' }] } }, { _id: 'other-trip', title: 'Other Trip', type: 'golf trip', settings: { adminList: [{ email: 'x@example.invalid' }] } }, { _id: 'sterling-mga', title: 'Sample MGA', settings: { testMode: false } }]);
  db.put('Events', [{ _id: T, organizationId: ORG, title: 'Sample Classic 13', status: 'upcoming', startDate: new Date('2027-04-21T17:00:00Z'), endDate: new Date('2027-04-25T23:00:00Z'), gameSettings: { rounds: R, tripCost: 1360, deposit: 100, payTo: 'Olan Organizer · Venmo @OLAN-SAMPLE-1 · Zelle 281-555-0142', pairings: { rules: {}, couples: [], ladies: [], days: { d1: { groups: [{ players: ['Ann Sample', 'Bob Sample'], scorer: 'Ann Sample' }], out: [] } } } } },
    { _id: '2026-sample', organizationId: ORG, title: 'Sample Classic 12', status: 'complete', startDate: new Date('2026-04-21T17:00:00Z') }, { _id: 'o1', organizationId: 'other-trip', title: 'Not his', startDate: new Date('2027-05-01T17:00:00Z') }]);
  db.put('TripMembers', [who('m1', 'Ann Sample', { email: 'ann@example.invalid', paid: 100, house: 'Sample Inn', room: 'Room 1' }), who('m2', 'Bob Sample', { email: 'bob@example.invalid', notes: 'Deposit not paid' }), who('m3', 'Olan Organizer', { email: 'olan@example.invalid' }), { ...who('m9', 'Old Friend', { phone: '281-555-0109', email: 'old@example.invalid' }), tripId: '2026-sample' }]);
  db.put('TripHouses', [{ _id: 'h1', tripId: T, organizationId: ORG, name: 'Sample Inn', kind: 'Hotel', rooms: [{ room: 'Room 1', guests: ['Ann Sample'], bed: 'Two queens', owes: null, paid: null, due: null }, { room: 'Room 2', guests: [], owes: null, paid: null, due: null }], sortOrder: 1 }]);
}
fresh();
const B = await import('../../src/backend/board.web.js');
const as = (w, e, f) => als.run({ who: w, email: e }, f), olan = f => as('wm-o', 'olan@example.invalid', f), ann = f => as('wm-a', 'ann@example.invalid', f), bob = f => as('wm-b', 'bob@example.invalid', f);
const read = p => p(() => B.tripDesk(ORG, T)), run = (p, what, x) => p(() => B.tripDo(ORG, T, what, x)), man = (d, n) => d.people.find(m => m.name === n), row = n => db.all('TripMembers').find(m => m.name === n && m.tripId === T), ev = () => db.all('Events').find(e => e._id === T);
let d;

// who may see what
ok(/only for people/.test((await as('wm-z', 'z@example.invalid', () => B.tripDesk(ORG, T))).say) && /not a golf trip/.test((await olan(() => B.tripDesk('sterling-mga', 'x'))).say) && /not found/.test((await olan(() => B.tripDesk(ORG, 'o1'))).say), 'a stranger, a club and another client’s trip are all refused in plain words');
d = await read(ann); ok(d.role === 'player' && d.me.due === 1260 && d.pay === null && !d.people && !d.setup && !/555-0142|OLAN/.test(JSON.stringify(d)), 'a player sees his own balance only, and no pay details before the organizer saves them');
d = await read(olan); ok(d.role === 'admin' && d.people.length === 3 && d.setup.zelle === '281-555-0142' && d.setup.venmo === 'OLAN-SAMPLE-1' && d.setup.ping === 'olan@example.invalid' && !d.setup.saved && d.others.map(o => o.name).join() === 'Old Friend', 'the organizer’s form starts filled in from what is on file');
for (const w of ['payTo', 'cost', 'days', 'person', 'people', 'removePerson', 'putBack', 'house', 'removeHouse', 'room', 'gotIt', 'notYet', 'undoPay', 'markPaid', 'kind']) { const r = await run(ann, w, { id: 'm2', full: true, kind: 'guys' }); if (!/Only the organizers/.test(r.say || '')) ok(false, 'a player must not ' + w + ': ' + JSON.stringify(r).slice(0, 100)); }
ok(row('Bob Sample').paid === 0, 'a player can’t do any organizer step'); ok(/not something/.test((await run(olan, 'constructor', {})).say), 'an unknown step is refused');

// paying
ok(/not turned on/.test((await run(ann, 'iPaid', { amount: 100, method: 'Zelle' })).say), 'no payments before it is set up');
d = await run(olan, 'payTo', { on: true, zelle: '2815550142', zelleName: 'Olan Organizer', link: QR, venmo: '@olan-sample-1', ping: 'olan@example.invalid' });
ok(/can pay you now/.test(d.said) && d.pay.link === QR && ev().gameSettings.payTo === undefined && ev().gameSettings.tripCost === 1360, 'the organizer turns on payments; his details leave the row any signed-in person can read');
d = await read(ann); ok(d.pay.link === QR && d.pay.zelle === '281-555-0142' && d.me.left === 1260 && !d.setup, 'now a player on the trip has the Zelle link');
ok(/1,260/.test((await run(ann, 'iPaid', { amount: 5000, method: 'Zelle' })).say), 'more than the balance is refused');
const two = await Promise.all([run(ann, 'iPaid', { amount: 1260, method: 'Zelle', key: 'samekey12345' }), run(ann, 'iPaid', { amount: 1260, method: 'Zelle', key: 'samekey12345' })]);
d = await read(ann); ok(two.some(x => /has been told/.test(x.said || '')) && d.mine.length === 1 && d.mine[0].status === 'said' && d.me.left === 0 && row('Ann Sample').paid === 100, 'he says he paid: one entry even when the tap goes twice, and the balance waits for the organizer ' + JSON.stringify(two.map(x => x.said || x.say)));
ok(mails.length === 1 && mails[0].to === 'olan@example.invalid' && /Ann Sample says they paid \$1,260, paid in full/.test(mails[0].all), 'the organizer is emailed once: ' + mails.map(m => m.subject));
d = await read(olan); ok(d.pays.length === 1 && d.pays[0].status === 'said', 'and it waits on his list');
await Promise.all([run(olan, 'gotIt', { id: d.pays[0].id }), run(olan, 'gotIt', { id: d.pays[0].id })]);
ok(row('Ann Sample').paid === 1360 && (await read(ann)).me.due === 0, 'Yes, I got it: paid in full, counted once even when tapped twice');
ok(/already marked/.test((await run(ann, 'takeBack', { id: 'samekey12345' })).say), 'the player can’t take back a received payment');
d = await run(olan, 'undoPay', { id: 'samekey12345' }); ok(row('Ann Sample').paid === 100 && d.pays[0].status === 'said', 'undo puts the balance back');
await run(olan, 'notYet', { id: 'samekey12345' }); d = await read(ann); ok(d.mine[0].status === 'no' && d.me.left === 1260, 'not there yet: the player sees it and can pay again');
await run(ann, 'takeBack', { id: 'samekey12345' }); ok((await read(ann)).mine.length === 0, 'the player takes a wrong tap back');
ok(/any more/.test((await run(bob, 'takeBack', { id: 'samekey12345' })).say), 'but never somebody else’s');
await run(bob, 'iPaid', { amount: 200, method: 'Venmo', key: 'bobpart00001' }); d = await run(olan, 'gotIt', { id: 'bobpart00001' }); ok(man(d, 'Bob Sample').due === 1160 && row('Bob Sample').notes === '', 'a part payment leaves the rest, and "Deposit not paid" goes');
await run(bob, 'iPaid', { amount: 160, method: 'Zelle', key: 'bobpart00002' });
d = await run(olan, 'markPaid', { id: 'm2', full: true, method: 'Cash', key: 'bobfull00001' }); ok(/paid in full/.test(d.said) && man(d, 'Bob Sample').due === 0 && !d.pays.some(p => p.status === 'said'), '"Bob paid in full" in one tap; what he said he sent can’t be counted a second time');
ok(/already paid in full/.test((await run(olan, 'markPaid', { id: 'm2', full: true })).say), 'and not twice');
d = await run(olan, 'undoPay', { id: 'bobfull00001' }); ok(man(d, 'Bob Sample').due === 1160 && !d.pays.some(p => p.id === 'bobfull00001'), 'and it can be undone');

// people
d = await run(olan, 'people', { names: 'Cal Sample 281-555-0103\nDee Sample dee@example.invalid\nAnn Sample' }); ok(/2 people/.test(d.said) && man(d, 'Cal Sample').owes === 1360 && man(d, 'Cal Sample').days.length === 2 && man(d, 'Cal Sample').phone === '281-555-0103' && d.people.length === 5, 'names pasted in: new ones added with the trip cost and every golf day');
d = await run(olan, 'people', { pick: ['Old Friend'] }); ok(man(d, 'Old Friend').phone === '281-555-0109' && !d.others.length, 'a person from last year is picked, with cell and email');
d = await run(olan, 'person', { name: 'Eve Sample', days: [1], owes: '900' }); ok(man(d, 'Eve Sample').owes === 900 && man(d, 'Eve Sample').days.join() === '1', 'one person with her own amount and one golf day');
ok(/already on/.test((await run(olan, 'person', { name: 'eve  sample' })).say), 'no double names');
d = await run(olan, 'person', { id: 'm1', name: 'Annie Sample', email: 'ann@example.invalid', owes: 1360, days: [0, 1] }); ok(d.stay[0].rooms[0].guests[0] === 'Annie Sample' && ev().gameSettings.pairings.days.d1.groups[0].scorer === 'Annie Sample', 'a new name follows into the rooms and groups');
d = await run(olan, 'removePerson', { id: 'm1' }); ok(!man(d, 'Annie Sample') && !d.stay[0].rooms[0].guests.length && d.gone[0].name === 'Annie Sample' && !JSON.stringify(ev().gameSettings.pairings.days).includes('Annie'), 'taken off the trip, the room and the groups');
d = await run(olan, 'putBack', { id: 'm1' }); ok(man(d, 'Annie Sample').paid === 100 && !d.gone.length, 'put back with what was paid');
d = await run(olan, 'people', { names: 'Hal Pair\nJoy Pair', couple: true }); ok(ev().gameSettings.pairings.couples.some(q => q.join() === 'Hal Pair,Joy Pair'), 'a couple is added together');

// place, golf days, cost, kind
d = await run(olan, 'house', { name: 'Sample Lodge', kind: 'House', rooms: 3 }); const L = d.stay.find(h => h.name === 'Sample Lodge'); ok(L.rooms.map(r => r.room).join() === 'Bedroom 1,Bedroom 2,Bedroom 3', 'a house with bedrooms');
d = await run(olan, 'room', { house: L.id, op: 'put', room: 'Bedroom 1', person: 'm2' }); ok(d.stay[1].rooms[0].guests[0] === 'Bob Sample' && row('Bob Sample').room === 'Bedroom 1' && /already has a room/.test((await run(olan, 'room', { house: 'h1', op: 'put', room: 'Room 2', person: 'm2' })).say), 'a person goes in one bed only');
d = await run(olan, 'room', { house: L.id, op: 'edit', room: 'Bedroom 1', to: 'Loft', bed: 'One king' }); ok(d.stay[1].rooms[0].room === 'Loft' && row('Bob Sample').room === 'Loft', 'a room gets a new name');
d = await run(olan, 'house', { id: L.id, name: 'Big Lodge', kind: 'House' }); ok(row('Bob Sample').house === 'Big Lodge' && d.stay[1].rooms.length === 3, 'a house gets a new name and keeps its rooms');
d = await run(olan, 'room', { house: L.id, op: 'take', room: 'Loft', name: 'Bob Sample' }); await run(olan, 'room', { house: L.id, op: 'add' }); d = await run(olan, 'room', { house: L.id, op: 'remove', room: 'Bedroom 2' }); ok(d.stay[1].rooms.length === 3 && row('Bob Sample').room === '', 'rooms added and taken away');
d = await run(olan, 'removeHouse', { id: L.id }); ok(d.stay.length === 1, 'a house is removed');
const RD = [{ date: '2027-04-22', course: 'Sample Links', tee: 'White', senior: 'Gold' }, { date: '2027-04-23', course: 'Sample Bear', tee: 'Brown' }, { date: '2027-04-24', course: 'Sample Preserve', courseId: 'courses:sample', tee: 'Blue', time: '09:00', where: 'Sampletown' }];
d = await run(olan, 'days', { rounds: RD }); ok(d.rounds.length === 3 && man(d, 'Bob Sample').days.join() === '0,1,2' && man(d, 'Eve Sample').days.join() === '1' && db.all('TripPlaces').some(p => p.name === 'Sample Preserve'), 'a third golf day: those who play every day get it, others keep theirs');
d = await run(olan, 'days', { rounds: RD.slice(0, 2) }); ok(!db.all('TripPlaces').some(p => p.name === 'Sample Preserve') && man(d, 'Bob Sample').days.length === 2, 'and it can go again');
d = await run(olan, 'cost', { cost: '1500', deposit: '200', covers: 'Room and golf', payBy: '2027-04-01', everyone: true }); ok(man(d, 'Bob Sample').owes === 1500 && d.trip.cost === 1500 && d.trip.deposit === 200 && /can’t be more/.test((await run(olan, 'cost', { cost: 10, deposit: 20 })).say), 'the cost, for everyone at once');
d = await run(olan, 'kind', { kind: 'guys' }); ok(d.kind === 'guys' && ev().gameSettings.tripCost === 1500 && (await olan(() => B.groupPairings(ORG, T))).tripKind === 'guys', 'guys trip: the page and Make groups both know');

// a note to Kevin
mails.length = 0; d = await run(olan, 'tell', { text: 'Can the rooms list show floors?', where: 'Rooms' }); ok(/Kevin has it/.test(d.said) && db.all('BoardChat').some(r => r.memberId === 'feedback' && /rooms list show floors/.test(r.text)) && /first/.test((await run(olan, 'tell', { text: ' ' })).say), 'feedback lands on Kevin’s list (' + mails.length + ' email)');
ok(!/555-0142|OLAN|olan-sample|zellepay/i.test(JSON.stringify(db.all('Events'))), 'nothing about how to pay is on the public row');

// a new trip from My Event Center
const add = p => olan(() => B.groupAddEvent(ORG, { title: 'Sample Spring', startDate: '2027-06-10', endDate: '2027-06-12', ...p })); let e1 = ''; try { await add({}); } catch (e) { e1 = e.message; }
const nw = await add({ tripKind: 'couples' }); ok(/Guys trip or Couples trip/.test(e1) && db.all('Events').some(e => e.title === 'Sample Spring' && e.gameSettings.tripKind === 'couples'), 'a new trip asks guys or couples ' + JSON.stringify(nw).slice(0, 80));
console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0);
