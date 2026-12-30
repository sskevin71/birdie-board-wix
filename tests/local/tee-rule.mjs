// Sterling MGA tees by age, as the bylaws have them (Kevin, Dec 30 2026): 64 and under White, Gold from 65, Red from 80, and a player
// who moves up stays there for the rest of the year. The rule by itself, then the site's real sign-up over made-up players.
// usage: node --import ./tests/local/wixsim/register.mjs tests/local/tee-rule.mjs
import fs from 'fs';
import { db, jitter, conditions, fault } from './wixsim/store.mjs';
import { club, as, who, checker } from './wixsim/mga-sample.mjs';
console.warn = console.error = () => {};
const { ok, done } = checker('tees by age');
const T = await import('../../src/backend/teeRule.js'), M = await import('../../src/backend/mga.web.js'), { buildSheet } = await import('../../src/backend/tournamentSheet.js');
const ALL3 = ['White', 'Gold', 'Red'], opts = [{ tee: 'Gold', age: 65 }, { tee: 'Red', age: 80 }];
const ev = (id, date, more = {}) => ({ _id: id, organizationId: 'sterling-mga', season: 2027, title: 'Sample ' + id, startDate: date + 'T15:00:00Z', teeRule: 'by age', status: 'open', countsForPOY: true, details: { teeBase: 'White', teeOptions: opts, teesOffered: ALL3 }, ...more });
const A = ev('a', '2027-02-13'), Bq = ev('b', '2027-03-13'), MA = ev('ma', '2027-04-10', { title: 'MGA Masters' }), C = ev('c', '2027-09-25');
const may = (e, m, h = null, off = ALL3) => (T.teesForMember(e, m, off, h) || { titles: ['none'] }).titles.join('/');
ok(may(A, { birthdate: '1970-01-01' }) === 'White', 'under 65: White only');
ok(may(A, { birthdate: '1962-02-13' }) === 'White/Gold' && may(A, { birthdate: '1962-02-14' }) === 'White', 'Gold opens on the 65th birthday, counted on the day of the event');
ok(may(A, { birthdate: '1947-02-13' }) === 'White/Gold/Red' && may(A, { birthdate: '1947-02-14' }) === 'White/Gold', 'Red opens at 80');
ok(may(A, { birthdate: '1970-01-01', chosenTee: 'Gold' }) === 'White', 'a birthday on file decides, not the tee on the member row');
ok(may(A, { chosenTee: 'Gold' }) === 'White/Gold' && may(A, { chosenTee: 'Red' }) === 'White/Gold/Red' && may(A, { chosenTee: 'White' }) === 'White' && may(A, {}) === 'White', 'no birthday on file: the tee the board has for him stands in for his age');
ok(/Add your birthday/.test(T.teesForMember(A, {}, ALL3, null).note), 'no birthday and White: he is told how to open the Gold tees');
ok(may(A, { birthdate: '1950-01-01' }, null, ['Black', 'Blue', ...ALL3]) === 'White/Gold', 'Black and Blue are never offered by age');
const yr = (...e) => ({ events: [A, Bq, MA, C], entries: e.map(([id, tee, status = 'entered']) => ({ memberId: 'x', eventId: id, teeChoice: tee, status })) });
const old = { birthdate: '1955-01-01', chosenTee: 'White' }, h = (e, ...x) => T.heldTee(e, 'x', yr(...x));
ok(h(Bq, ['a', 'Gold']).tee === 'Gold' && may(Bq, old, h(Bq, ['a', 'Gold'])) === 'Gold', 'moved up in February: Gold only in March, no going back');
ok(may(Bq, old, h(Bq, ['a', 'White'])) === 'White/Gold', 'played White so far: he may still move up');
ok(h(Bq, ['a', 'Gold', 'cancelled']) === null && h(A, ['b', 'Gold']) === null, 'a cancelled entry and a later event do not count');
ok(may(MA, old, h(MA, ['a', 'Gold'])) === 'White/Gold' && h(C, ['a', 'Gold'], ['ma', 'White']).tee === 'Gold' && T.teesForMember(C, old, ALL3, h(C, ['a', 'Gold'], ['ma', 'White'])).def === 'Gold', 'the Masters: White for the overall title is allowed and does not change his tee');
ok(T.heldTee({ ...Bq, season: 2028, startDate: '2028-01-08T15:00:00Z' }, 'x', yr(['a', 'Gold'])) === null, 'a new year starts fresh');
ok(T.teesForMember({ ...A, teeRule: 'composite' }, {}, ALL3, null) === null && T.teesForMember({ ...A, teeRule: 'fixed' }, {}, ALL3, null) === null && T.teesForMember({ ...A, organizationId: 'some-club' }, {}, ALL3, null) === null, 'composite tees, one tee for everyone and every other club: left alone');
ok(h({ ...Bq, title: 'Red White & Blue Shamble' }, ['a', 'Gold']) === null, 'Red White & Blue sets its own tees: nothing is held');
const lines = e => buildSheet(e).rows.find(r => r.label === 'Tees').lines.join(' ');
ok(/may elect to play from the Gold Tees\..*stays on it for the rest of the year/.test(lines(A)) && !/rest of the year/.test(lines({ ...A, organizationId: 'some-club' })) && !/rest of the year/.test(lines({ ...A, teeRule: 'composite' })), 'the rules sheet says it, for the MGA only');

// ---- the real sign-up
fault(null); conditions('throw'); club(); jitter(0);
const day = n => new Date(Date.now() + n * 864e5), put = (c, r) => db.put(c, [r]);
put('Tees', { ...db.get('Tees', 't-w'), _id: 't-g', title: 'Gold', color: 'Gold', rating: 69, slope: 110, sortOrder: 2 }); put('Tees', { ...db.get('Tees', 't-w'), _id: 't-r', title: 'Red', color: 'Red', rating: 66.5, slope: 105, sortOrder: 3 });
const row = (id, n, more = {}) => ({ ...ev(id, '2027-01-01', more), startDate: day(n), deadline: day(n - 3), signupOpens: day(-1), courseId: 'sterling', onlineSignup: true, teamSize: 1, fieldLimit: 72, format: 'Individual stroke play', details: { teeBase: 'White', teeOptions: opts, teesOffered: ALL3 } });
const tryIt = p => p.catch(e => ({ ok: false, message: e.message }));
const E1 = row('t1', 10), E2 = row('t2', 40); put('Events', E1); put('Events', E2);
const set = (i, f) => put('Members', { ...db.get('Members', 'm' + (i + 1)), ...f });
set(0, { birthdate: '1980-05-05' }); set(1, { birthdate: '1955-05-05' });
const up = (i, id, tee) => tryIt(as(who.player(i), () => M.signUp(id, [], undefined, tee, {}))), list = i => as(who.player(i), () => M.listSignups()), en = (i, id) => db.all('Entries').find(e => e.memberId === 'm' + (i + 1) && e.eventId === id);
let r = await up(0, 't1', 'Gold'); ok(!r.ok && /65 and over|not open to you/.test(r.message) && !en(0, 't1'), 'a player under 65 who asks for Gold is refused: "' + r.message + '"');
r = await up(0, 't1', 'White'); ok(r.ok && en(0, 't1').teeChoice === 'White', 'and signs up from White');
r = await up(1, 't1', 'Gold'); ok(r.ok && en(1, 't1').teeChoice === 'Gold', 'a player over 65 signs up from Gold');
let l = (await list(1)).find(e => e._id === 't2'); ok(l.tees.map(t => t.title).join('/') === 'Gold' && l.defaultTee === 'Gold' && /stay there/.test(l.teeNote), 'his next event offers Gold only, and says why');
r = await up(1, 't2', 'White'); ok(!r.ok && !en(1, 't2'), 'White is refused there: "' + r.message + '"');
r = await up(1, 't2', null); ok(r.ok && en(1, 't2').teeChoice === 'Gold', 'signed up with no tee picked: Gold');
r = await tryIt(as(who.player(0), () => M.changeMyTee('t1', 'Red'))); ok(!r.ok && en(0, 't1').teeChoice === 'White', 'changing his tee later follows the same rule: "' + r.message + '"');
l = (await list(0)).find(e => e._id === 't1'); ok(l.tees.map(t => t.title).join('/') === 'White' && !l.teeNote, 'the player under 65 sees White only');
// ---- the data files, and points for playing
const f = n => JSON.parse(fs.readFileSync(new URL('../../data/sterling/' + n + '.json', import.meta.url), 'utf8'));
ok(['tees-2027-veterans', 'tees-2027-horse-race'].every(n => f(n).rules['details.teesOffered'].is.join() === ALL3.join() && Object.keys(f(n).rules).length === 1), 'Veterans Classic and Horse Race: White, Gold and Red, and nothing else changes');
done();
