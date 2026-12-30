// Saving flights never loses the flights or a player's flight number (Kevin, Dec 29 2026, reliability item 1).
// Runs the site's real code (boardSaveFlights) against an in-memory Wix store with made-up players and stops it at every write in turn.
// usage: node --import ./tests/local/wixsim/register.mjs tests/local/flights-safe.mjs
import { db, jitter, fault, watch, conditions, kill, log } from './wixsim/store.mjs';
import { club, event, as, who, checker, wait } from './wixsim/mga-sample.mjs';
console.warn = console.error = () => {}; // the code notes each failure this test makes in the site's log
const { ok, done } = checker('saving flights');
const B = await import('../../src/backend/board.web.js'), M = await import('../../src/backend/mga.web.js');
const save = (p, id, fl) => as(p, () => B.boardSaveFlights(id, fl)).catch(e => e);
const refused = r => (r && r.say) || (r instanceof Error && r.message) || '';
const eid = (ev, i) => ev._id + '-e' + i;
/** n equal flights in player order; turn moves everyone along so each player's number changes. */
const plan = (ev, n, turn = 0) => Array.from({ length: n }, (_, k) => ({ number: k + 1, low: k, high: k + 1, published: true, players: Array.from({ length: 24 }, (_, i) => i + 1).filter(i => ((Math.floor((i - 1) / (24 / n)) + turn) % n) === k).map(i => ({ entryId: eid(ev, i) })) }));
/** What the board and members see: each flight with its players, from the Flights screen and the results preview. */
async function view(ev) { return as(who.board1, async () => { const p = await M.eventFlightPlan(ev._id), r = await M.publishResults(ev._id, true); return JSON.stringify([(p.saved ? p.saved.flights : []).map(f => [f.number, f.units ? f.units.map(u => u.name).sort() : f.players ? f.players.map(x => x.name).sort() : f.teams]), p.saved && p.saved.unplaced ? p.saved.unplaced.length : 0, r.flights.map(f => [f.flight, f.rows.map(x => x.name).sort()])]); }); }
const setup = (kind = 'single') => { fault(null); watch(null); conditions('throw'); jitter(0); club(); const ev = event(kind); log.length = 0; return ev; };
const same = (ev, fl) => fl.every(f => f.players.every(p => db.get('Entries', p.entryId).flightNumber === f.number)), rows = ev => db.all('Flights').filter(f => f.eventId === ev._id);
let clock = 0; const now = Date.now; Date.now = () => now() + clock;

{ const ev = setup(), fl = plan(ev, 3, 1), before = await view(ev), r = await save(who.board1, ev._id, fl), after = await view(ev);
  ok(!refused(r) && after !== before && rows(ev).length === 3 && same(ev, fl), '3 flights saved over 2: three flight rows and every player has the new number');
  const left = db.all('Entries').filter(e => e.flightNext).length + rows(ev).filter(f => f.swapIn || f.swapOut).length; ok(!left && !(db.get('Events', ev._id).flightsSaving), 'nothing is left half done');
  await save(who.board1, ev._id, fl); ok(rows(ev).length === 3 && await view(ev) === after, 'saved a second time: the same three flights'); }

{ const ev = setup(), before = await view(ev), seen = []; const look = async () => { watch(null); seen.push(await view(ev)); watch(look); }; watch(look); const r = await save(who.board1, ev._id, plan(ev, 3, 1)); watch(null); const after = await view(ev);
  const odd = seen.filter(s => s !== before && s !== after).length; ok(!odd && /^0+1+$/.test(seen.map(s => +(s === after)).join('')), 'looked after each of the ' + seen.length + ' writes: all old flights or all new ones' + (odd ? ' (' + odd + ' looks showed a mix)' : '')); }

const WAYS = { 'the write fails': () => { throw new Error('WDE0028: the database did not answer'); }, 'the server dies there': kill, 'Wix refuses one row': () => ({ refuse: (x, i) => i === 0 }), 'Wix skips one row without saying so': () => ({ refuse: (x, i) => i === 0, quiet: true }), 'it saves but the answer is lost': () => ({ lose: true }) };
for (const [way, f] of Object.entries(WAYS)) { let tried = 0; const bad = [];
  for (let at = 1; at <= 60; at++) { const ev = setup(), before = await view(ev), fl = plan(ev, 3, 1); let n = 0, hit = null; fault(o => { if (++n === at) { hit = o; return f(o); } return null; });
    const r = await save(who.board1, ev._id, fl); fault(null); if (!hit) break; tried++; const mid = await view(ev), said = refused(r), dead = f === kill, where = 'write ' + at + ' (' + hit.op + ' ' + hit.coll + ')';
    clock += 60000; const again = await save(who.board1, ev._id, fl), after = await view(ev);
    if (mid !== before && mid !== after) bad.push(where + ': left with a mix of old and new flights');
    if (mid === before && !dead && !/nothing (has )?changed/i.test(said)) bad.push(where + ': the old flights stand and the board was told "' + (said || 'saved') + '"');
    if (mid === after && !dead && said) bad.push(where + ': the new flights are in but the board was told "' + said + '"');
    if (refused(again) || rows(ev).length !== 3 || !same(ev, fl)) bad.push(where + ': saving again gives ' + rows(ev).length + ' flights' + (refused(again) ? ', refused: ' + refused(again) : '')); }
  ok(tried >= 3 && !bad.length, way + ', tried at each of ' + tried + ' writes: old flights stand or new ones are in, and saving again puts it right' + (bad.length ? '\n       ' + bad.slice(0, 5).join('\n       ') + (bad.length > 5 ? '\n       and ' + (bad.length - 5) + ' more' : '') : '')); }

{ const bad = []; for (let i = 0; i < 40; i++) { const ev = setup(); jitter(5); const a = plan(ev, 3, 1), b = plan(ev, 4, 2); const rs = await Promise.all([save(who.board1, ev._id, a), (async () => { await wait(Math.random() * 10); return save(who.board2, ev._id, b); })()]); jitter(0);
    const n = rows(ev).length, fine = (n === 3 && same(ev, a)) || (n === 4 && same(ev, b)); if (!fine || rs.every(refused)) bad.push(n + ' flight rows, numbers ' + (same(ev, a) ? 'from the first' : same(ev, b) ? 'from the second' : 'mixed') + (rs.every(refused) ? ', both refused: ' + refused(rs[0]) : '')); }
  ok(!bad.length, 'two board members save different flights at the same moment, 40 times: one set, rows and players matching' + (bad.length ? ' (' + bad.length + ' went wrong, e.g. ' + bad[0] + ')' : '')); }
{ const bad = []; for (let i = 0; i < 40; i++) { const ev = setup(); jitter(5); const a = plan(ev, 3, 1); await Promise.all([save(who.board1, ev._id, a), save(who.board1, ev._id, a)]); jitter(0); if (rows(ev).length !== 3 || !same(ev, a)) bad.push(rows(ev).length + ' flight rows'); }
  ok(!bad.length, 'Save flights tapped twice, 40 times: three flights each time' + (bad.length ? ' (' + bad.length + ' went wrong, e.g. ' + bad[0] + ')' : '')); }
{ const ev = setup(), before = await view(ev), fl = plan(ev, 3, 1); fl[1].players.push({ entryId: 'gone' }); const r = await save(who.board1, ev._id, fl); ok(/nothing changed/i.test(refused(r)) && await view(ev) === before, 'a player who is no longer in the event: told so, and the old flights stand'); }
{ const ev = setup(); const f = db.get('Flights', ev._id + '-f1'); db.put('Flights', [{ ...f, prizeGross: [200, 100], prizeNet: [150, 75] }]); await save(who.board1, ev._id, plan(ev, 2, 0)); const x = rows(ev).find(y => y.number === 1); ok(x && JSON.stringify([x.prizeGross, x.prizeNet]) === '[[200,100],[150,75]]', 'a flight\'s own prize money is still there after saving flights again'); }
{ const bad = []; for (let i = 0; i < 30; i++) { const ev = setup(); jitter(5); const a = plan(ev, 3, 1); await Promise.all([save(who.board1, ev._id, a), (async () => { await wait(Math.random() * 25); return as(who.board2, () => B.boardUpdateEntry(eid(ev, 5), { status: 'WD' })); })()]); jitter(0); const e = db.get('Entries', eid(ev, 5)); if (e.status !== 'WD' || e.flightNumber !== a.find(f => f.players.some(p => p.entryId === e._id)).number) bad.push('status ' + e.status + ', flight ' + e.flightNumber); }
  ok(!bad.length, 'a player marked W/D while flights save, 30 times: both are kept' + (bad.length ? ' (' + bad.length + ' went wrong, e.g. ' + bad[0] + ')' : '')); }
for (const mode of ['quiet', 'off']) { const ev = setup(), fl = plan(ev, 3, 1); conditions(mode); const r = await save(who.board1, ev._id, fl); ok(!refused(r) && rows(ev).length === 3 && same(ev, fl), 'conditional writes ' + (mode === 'off' ? 'not available' : 'answering quietly') + ': still saved once'); }
done();
