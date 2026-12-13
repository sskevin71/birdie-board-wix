// Kevin, Dec 13 2026: a sign-up with no tee takes the member's assigned tee. usage: node tests/local/tee-fill.mjs
import { memberTeeFill, importTee } from '../../src/backend/teeFill.js';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const M = new Map([['m1', { _id: 'm1', chosenTee: 'Gold' }], ['m2', { _id: 'm2', chosenTee: 'White' }], ['m3', { _id: 'm3' }], ['m4', { _id: 'm4', chosenTee: 'gold ' }], ['m5', { _id: 'm5', chosenTee: 'Red' }]]);
const TEES = [{ title: 'White' }, { title: 'Gold' }, { title: 'Blue' }];
const E = [
  { _id: 'a', memberId: 'm1', status: 'entered' },
  { _id: 'b', memberId: 'm2', status: 'entered', teeChoice: '' },
  { _id: 'c', memberId: 'm3', status: 'entered' },
  { _id: 'd', memberId: 'm1', status: 'entered', teeChoice: 'White' },
  { _id: 'e', memberId: 'm4', status: 'waitlist', teeLocked: true },
  { _id: 'f', memberId: 'm1', status: 'cancelled' },
  { _id: 'g', memberId: null, guestName: 'Sample Guest', status: 'entered' },
  { _id: 'h', memberId: 'm5', status: 'entered' },
];
const R = memberTeeFill(E, M, TEES);
const got = Object.fromEntries(R.map(x => [x.entry._id, x.tee]));
ok(got.a === 'Gold' && got.e === 'Gold', 'a gold-tee member with no tee on his sign-up is marked Gold (also on the waitlist, also when the tee is locked)');
ok(got.b === 'White', 'a white-tee member is marked White');
ok(!('c' in got), 'a member with no assigned tee on file is left alone');
ok(!('d' in got), 'a tee already on the sign-up is never changed');
ok(!('f' in got) && !('g' in got), 'removed sign-ups and guests are left alone');
ok(!('h' in got), 'a tee this event does not offer (Red here) is not set');
ok(R.length === 3, 'three sign-ups to mark in all (' + R.length + ')');
ok(importTee('Blue', { chosenTee: 'Gold' }) === 'Blue' && importTee('', { chosenTee: 'Gold' }) === 'Gold' && importTee(null, {}) === null && importTee('', null) === null, 'a list import keeps the list\'s tee, else the member\'s assigned tee, else none');
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
