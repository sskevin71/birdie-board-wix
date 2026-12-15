// Checks src/backend/waitlist.js (wait list on every MGA event, Kevin Dec 15 2026). usage: node tests/local/waitlist.mjs
import { waitlistRules, groupsOf, fieldTaken, spotsLeft, signupFull, nextWaitPos, whoComesOff, renumber, offWaitlistMessage, waitlistSignupText } from '../../src/backend/waitlist.js';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const NOW = new Date('2027-01-02T12:00:00-06:00');
const EV = (o = {}) => ({ _id: 'ev', title: 'Rust Buster', startDate: new Date('2027-01-09T12:00:00-06:00'), startType: 'shotgun', startTime: '9:00 AM', teamSize: 1, fieldLimit: 3, ...o });
let n = 0;
const P = (status, team, pos, extra = {}) => ({ _id: 'e' + (++n), memberId: 'm' + n, playerName: 'Player ' + n, teamId: team, status, waitlistPosition: pos ?? null, signedUpAt: new Date(2026, 11, 1, 8, n), ...extra });

// --- settings
let r = waitlistRules(EV());
ok(r.on && r.fill === 'whole' && r.counts === 'players' && r.limit === 3, 'singles default: wait list on, whole, counts players');
r = waitlistRules(EV({ teamSize: 2, details: {} }));
ok(r.counts === 'teams', 'two-man default: field counts teams (as before)');
r = waitlistRules(EV({ teamSize: 2, details: { waitlist: false, waitlistFill: 'inOrder', fieldCounts: 'players' } }));
ok(!r.on && r.fill === 'inOrder' && r.counts === 'players', 'settings read from details');
ok(waitlistRules(EV({ fieldLimit: null })).limit === null, 'no field size: no limit');

// --- singles: full field, wait list, one in per drop
n = 0;
let es = [P('entered'), P('entered'), P('entered')];
ok(fieldTaken(EV(), es) === 3 && spotsLeft(EV(), es) === 0, 'singles: 3 of 3 taken');
ok(signupFull(EV(), es).full === true && !signupFull(EV(), es).refuse, 'singles full: new sign-up goes on the wait list');
ok(/no wait list/.test(signupFull(EV({ details: { waitlist: false } }), es).refuse || ''), 'wait list off: a full field refuses the sign-up');
ok(signupFull(EV(), es.slice(0, 2)).full === false, 'room left: signed straight in');
es.push(P('waitlist', null, 1), P('waitlist', null, 2));
ok(nextWaitPos(es) === 3, 'next wait list number is 3');
es[0].status = 'cancelled'; // one drops
let off = whoComesOff(EV(), es, NOW);
ok(off.length === 1 && off[0].players[0].waitlistPosition === 1, 'singles: one drop lets #1 in, one player');
ok(JSON.stringify(renumber(es, off)) === JSON.stringify([{ id: es[4]._id, pos: 1 }]), 'old #2 becomes #1');
ok(whoComesOff(EV(), es, new Date('2027-01-09T07:00:00-06:00')).length === 0, 'nobody comes off on the event day');
es[1].status = 'cancelled';
ok(whoComesOff(EV(), es, NOW).length === 2, 'two drops let two in');
ok(whoComesOff(EV({ fieldLimit: 5 }), es.slice(0, 3).concat(es.slice(3)), NOW).length === 2, 'board raises the field to 5: both waiting come in');

// --- two-man event, field counts teams
n = 0;
const T2 = EV({ teamSize: 2, fieldLimit: 2, title: '2-Man Pinehurst' });
es = [P('entered', 'A'), P('entered', 'A'), P('entered', 'B'), P('entered', 'B'),
  P('waitlist', 'S', 1), /* short team: 1 of 2 */ P('waitlist', 'C', 2), P('waitlist', 'C', 2), P('waitlist', 'D', 3), P('waitlist', 'D', 3)];
ok(fieldTaken(T2, es) === 2, 'two-man: 2 teams taken');
ok(groupsOf(es).length === 5, '5 groups');
es[0].status = es[1].status = 'cancelled'; // team A drops
off = whoComesOff(T2, es, NOW);
ok(off.length === 1 && off[0].key === 'C' && off[0].size === 2, 'two-man, whole teams: a team of two comes in (C), the short team keeps its place');
ok(JSON.stringify(renumber(es, off).map(x => x.pos)) === JSON.stringify([2, 2]), 'renumber: short team stays #1, both D players become #2');
off = whoComesOff({ ...T2, details: { waitlistFill: 'inOrder' } }, es, NOW);
ok(off.length === 1 && off[0].key === 'S', 'in order: the short team at #1 comes in');
ok(signupFull(T2, es, 2).full === true, 'a new team waits behind team C (C can take the spot)');

// --- two-man event, field counts players (a 4-player field = 2 teams)
const T2p = { ...T2, fieldLimit: 4, details: { fieldCounts: 'players' } };
ok(fieldTaken(T2p, es) === 2 && spotsLeft(T2p, es) === 2, 'counts players: 2 of 4 taken after A dropped');
off = whoComesOff(T2p, es, NOW);
ok(off.length === 1 && off[0].key === 'C', 'counts players: two open spots let one team of two in');
ok(whoComesOff({ ...T2p, details: { fieldCounts: 'players', waitlistFill: 'inOrder' } }, es, NOW).map(g => g.key).join() === 'S', 'in order, players: short team (1) then C (2) does not fit in 1 spot: stops');

// --- four-man event
n = 0;
const T4 = EV({ teamSize: 4, fieldLimit: 1 });
es = [1, 2, 3, 4].map(() => P('entered', 'A')).concat([1, 2, 3, 4].map(() => P('waitlist', 'B', 1)));
ok(signupFull(T4, es, 4).full, 'four-man full');
es.slice(0, 4).forEach(e => { e.status = 'cancelled'; });
off = whoComesOff(T4, es, NOW);
ok(off.length === 1 && off[0].size === 4, 'four-man: a whole team of four comes in');

// --- no field size
ok(signupFull(EV({ fieldLimit: null }), es).full === false, 'no field size: never full');

// --- messages
const m = offWaitlistMessage(EV(), { firstName: 'Kurt', teammates: ['Lashbrook, James'], pageName: 'Sterling MGA page', orgShort: 'Sterling MGA' });
ok(/you're in the Rust Buster on Saturday, January 9 · Shotgun 9:00 AM/.test(m.text) && /with Lashbrook, James/.test(m.text), 'email: ' + m.text.split('\n')[2]);
ok(m.sms.length < 200 && /Cancel on the Sterling MGA page/.test(m.sms), 'text: ' + m.sms);
ok(/^The field is full\. You are #2 on the wait list\..*text and an email/.test(waitlistSignupText(2)), 'sign-up note: ' + waitlistSignupText(2));
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
