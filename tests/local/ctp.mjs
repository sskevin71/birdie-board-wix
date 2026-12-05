// Checks src/backend/ctp.js (P2, Santa's Revenge Dec 12 2026): closest-to-the-hole holes and amount from the event text, units, rows.
// usage: node tests/local/ctp.mjs
import { ctpFromText, ctpUnits, ctpRows, CTP_TYPE } from '../../src/backend/ctp.js';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
let r = ctpFromText('Closest to the hole: two $150 team prizes, on the par 3 holes 8 and 13. Every team competes on both.');
ok(JSON.stringify(r) === JSON.stringify({ holes: [8, 13], amount: 150 }), "Santa's Revenge text: holes 8 and 13, $150 " + JSON.stringify(r));
ok(JSON.stringify(ctpFromText('Skins $10, closest to the pin on hole 3')) === JSON.stringify({ holes: [3], amount: 10 }), 'one hole');
ok(ctpFromText('Skins $20 gross').holes.length === 0 && ctpFromText('').amount === null, 'no closest: nothing');
ok(JSON.stringify(ctpFromText('Closest to the pin, holes 3, 7, 12 & 16').holes) === '[3,7,12,16]', 'four holes with commas and &');
const E = [{ _id: 'e1', teamId: 't1', memberId: 'm1', playerName: 'Able, A', status: 'entered', flightNumber: 1 }, { _id: 'e2', teamId: 't1', memberId: 'm2', playerName: 'Baker, B', status: 'entered' }, { _id: 'e3', teamId: 't1', guestName: 'Guest G', status: 'entered' },
  { _id: 'e4', teamId: 't2', memberId: 'm4', playerName: 'Cole, C', status: 'NS' }, { _id: 'e5', memberId: 'm5', playerName: 'Dunn, D', status: 'entered' }];
const U = ctpUnits(E);
ok(U.length === 2 && U[0].label === 'Able, A / Baker, B / Guest G' && U[0].memberIds.join() === 'm1,m2', 'units: a team of three (guest named, no id), a single; a no-show team left out ' + JSON.stringify(U.map(u => u.label)));
const rows = ctpRows([{ hole: 13, unit: 't1', amount: '150', note: "4' 2\"" }, { hole: 8, unit: 'e5', amount: 150 }, { hole: 17, unit: '' }], U, { orgId: 'o', eventId: 'ev' });
ok(rows.length === 2 && rows[0].hole === 8 && rows[1].hole === 13 && rows[1].type === CTP_TYPE && rows[1].amount === 150 && rows[1].winnerMemberIds.join() === 'm1,m2' && /\(4' 2"\)$/.test(rows[1].winnerNames), 'rows: by hole, team winners, amount, distance note; empty hole skipped');
const err = (f) => { try { f(); return ''; } catch (e) { return e.message; } };
ok(/1 to 18/.test(err(() => ctpRows([{ hole: 19, unit: 't1' }], U, {}))), 'hole 19 refused');
ok(/twice/.test(err(() => ctpRows([{ hole: 8, unit: 't1' }, { hole: 8, unit: 'e5' }], U, {}))), 'same hole twice refused');
ok(/not in the field/.test(err(() => ctpRows([{ hole: 8, unit: 't2' }], U, {}))), 'a no-show team cannot win');
ok(/sensible/.test(err(() => ctpRows([{ hole: 8, unit: 't1', amount: -5 }], U, {}))), 'negative prize refused');
console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0);
