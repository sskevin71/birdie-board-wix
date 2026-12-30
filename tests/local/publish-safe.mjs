// Publishing results never loses, doubles or half-shows anything (Kevin, Dec 29 2026, reliability item 1).
// Runs the site's real publish code (boardPublishResults) against an in-memory Wix store with made-up players, and stops it
// at every single write in turn: the write fails, part of it fails, its answer gets lost, or the server dies there. After
// each write a member's own screens are opened (event results and Player of the Year), so the check covers every moment.
// usage: node --import ./tests/local/wixsim/register.mjs tests/local/publish-safe.mjs
import { db, jitter, mirror, fault, watch, conditions, kill, Killed, log } from './wixsim/store.mjs';
import { club, event, posted, as, who, checker, wait, ORG } from './wixsim/mga-sample.mjs';
console.warn = console.error = () => {}; // the code notes each failure this test makes in the site's log
const { ok, done } = checker('publishing results');
const B = await import('../../src/backend/board.web.js'), M = await import('../../src/backend/mga.web.js');
const publish = (p, id) => as(p, () => B.boardPublishResults(id));
const sum = a => Math.round(a.reduce((x, y) => x + y, 0) * 100) / 100;
/** What a member sees right now: the event's results page and the season standings. */
async function member(ev) {
  const [r, p, mine] = await as(who.player(5), () => Promise.all([M.eventResults(ev._id), M.poy(2026), M.playerSeason('m6', 2026)]));
  return JSON.stringify({ gross: r.flights.map(f => f.gross.map(x => [x.unitId, x.placeText, x.points])), net: r.flights.map(f => f.net.map(x => [x.unitId, x.placeText, x.points])), poy: p.list.map(x => [x.memberId, x.events, x.points]).sort(), mine: (mine.events || mine.rows || []).length });
}
const points = s => sum(JSON.parse(s).poy.map(x => x[2])), events = s => Math.max(...JSON.parse(s).poy.map(x => x[1]));
function setup(kind = 'pinehurst') { fault(null); watch(null); conditions('throw'); mirror(0); jitter(0); club(); const ev = event(kind); posted(ev); log.length = 0; return ev; }
const refused = r => (r && r.say) || (r instanceof Error && r.message) || '';
const tryIt = p => p.catch(e => e);

// 1. the plain path, for a team event, an individual one and a 2-day one
let steps = 0;
for (const kind of ['pinehurst', 'single', 'masters']) {
  const ev = setup(kind), before = await member(ev); const r = await tryIt(publish(who.board1, ev._id)); await wait(0); steps = log.length;
  const now = await member(ev), rows = db.all('Results').filter(x => x.eventId === ev._id);
  ok(!refused(r) && now !== before && rows.length === 24 && !rows.some(x => x.was === 'old') && db.get('Events', ev._id).status === 'complete', kind + ': publishes, 24 result rows, one a player, the old ones gone, the event complete');
  const again = await tryIt(publish(who.board1, ev._id)); const now2 = await member(ev), rows2 = db.all('Results').filter(x => x.eventId === ev._id);
  ok(!refused(again) && now2 === now && rows2.length === 24, kind + ': published a second time, members see exactly the same and there are still 24 rows');
  ok(rows2.every(x => !x.swapIn && !x.swapOut), kind + ': nothing is left half done on the rows');
}

// 2. what a member sees after every single write while it publishes: the old results or the new ones, never a mix, never both
{ const ev = setup(), before = await member(ev); const seen = []; watch(async () => { watch(null); seen.push(await member(ev)); watch(again); }); const again = async () => { watch(null); seen.push(await member(ev)); watch(again); };
  await publish(who.board1, ev._id); watch(null); const after = await member(ev), odd = seen.filter(s => s !== before && s !== after);
  ok(seen.length >= 3 && !odd.length, 'looked after each of the ' + seen.length + ' writes: always the old results or the new ones' + (odd.length ? ' (' + odd.length + ' looks showed something else, points ' + odd.map(points).join(', ') + ' where old is ' + points(before) + ' and new is ' + points(after) + ')' : '')); 
  const flips = seen.map(s => (s === after ? 1 : 0)).join(''); ok(/^0*1*$/.test(flips), 'they change over once, and never back (' + flips + ')'); }

// 3. a failure at every write, in every way it can fail
const WAYS = { 'the write fails': () => { throw new Error('WDE0028: the database did not answer'); }, 'the server dies there': kill, 'Wix refuses one row': o => ({ refuse: (x, i) => i === 0 }), 'Wix skips one row without saying so': o => ({ refuse: (x, i) => i === 0, quiet: true }), 'it saves but the answer is lost': () => ({ lose: true }) };
for (const [way, f] of Object.entries(WAYS)) {
  let tried = 0; const bad = [];
  for (let at = 1; at <= 30; at++) {
    const ev = setup(), before = await member(ev); let n = 0, hit = null;
    fault(o => { if (++n === at) { hit = o; return f(o); } return null; });
    const seen = []; const look = async () => { watch(null); const s = await member(ev); seen.push(s); watch(look); }; watch(look);
    const r = await tryIt(publish(who.board1, ev._id)); watch(null); fault(null); if (!hit) break; tried++;
    const mid = await member(ev), evNow = db.get('Events', ev._id), said = refused(r), dead = f === kill;
    const again = await tryIt(publish(who.board1, ev._id)), after = await member(ev), rows = db.all('Results').filter(x => x.eventId === ev._id), where = 'write ' + at + ' (' + hit.op + ' ' + hit.coll + ')';
    if (mid !== before && mid !== after) bad.push(where + ': members were left with something else, points ' + points(mid) + ' (old ' + points(before) + ', new ' + points(after) + ')');
    if (seen.some(s => s !== before && s !== after)) bad.push(where + ': a member saw a mix on the way');
    if (mid === before && (evNow.status === 'complete' || evNow.resultsPublishedAt)) bad.push(where + ': marked complete or published although the old results stand');
    if (mid === before && !dead && !/nothing (has )?changed/i.test(said)) bad.push(where + ': the old results stand and the board was told "' + (said || 'published') + '"');
    if (mid === after && !dead && said) bad.push(where + ': the new results are up but the board was told "' + said + '"');
    if (refused(again) || rows.length !== 24) bad.push(where + ': publishing again gives ' + rows.length + ' rows' + (refused(again) ? ', refused: ' + refused(again) : ''));
  }
  ok(tried >= 3 && !bad.length, way + ', tried at each of ' + tried + ' writes: old results stand or new ones are up, and publishing again puts it right' + (bad.length ? '\n       ' + bad.slice(0, 6).join('\n       ') + (bad.length > 6 ? '\n       and ' + (bad.length - 6) + ' more' : '') : ''));
}

// 4. Publish tapped twice at the same moment, and by two board members at once
{ const odd = []; let runs = 0;
  for (let i = 0; i < 150; i++) { const ev = setup(i % 2 ? 'pinehurst' : 'single'); db.put('Entries', [{ ...db.get('Entries', ev._id + '-e24'), status: 'NS' }]); jitter(6); runs++;
    const rs = await Promise.all([tryIt(publish(who.board1, ev._id)), (async () => { await wait(Math.random() * 12); return tryIt(publish(i % 3 ? who.board1 : who.board2, ev._id)); })()]); jitter(0);
    const rows = db.all('Results').filter(x => x.eventId === ev._id), perM = new Map(); rows.forEach(x => perM.set(x.memberId, (perM.get(x.memberId) || 0) + 1));
    const s = await member(ev), ns = db.all('NoShowLog').filter(x => x.eventId === ev._id).length;
    if ([...perM.values()].some(v => v !== 1) || events(s) !== 1 || rs.some(refused) || ns !== 1) odd.push(rows.length + ' rows, a player with ' + Math.max(0, ...perM.values()) + ' rows, ' + ns + ' no-show lines' + (rs.map(refused).filter(Boolean)[0] ? ', told: ' + rs.map(refused).filter(Boolean)[0] : '')); }
  ok(!odd.length, 'two Publish taps at the same moment, ' + runs + ' times: one set of results each time' + (odd.length ? ' (' + odd.length + ' went wrong, e.g. ' + odd[0] + ')' : '')); }

// 5. reads that are a few moments behind (Wix's mirrors), looked at all through a publish
{ const bad = []; for (let i = 0; i < 6; i++) { const ev = setup(); mirror(25); jitter(4); await wait(40); const before = await member(ev); let on = true; const seen = []; const looker = (async () => { while (on) seen.push(await member(ev)); })();
    await publish(who.board1, ev._id); await wait(60); on = false; await looker; const after = await member(ev); mirror(0); jitter(0); const odd = seen.filter(s => s !== before && s !== after);
    // a season page may be read a beat after the event page: each part must be all old or all new
    const part = (s, k) => JSON.stringify(JSON.parse(s)[k]); const real = odd.filter(s => ['gross', 'net', 'poy', 'mine'].some(k => part(s, k) !== part(before, k) && part(s, k) !== part(after, k))); if (real.length) bad.push(real.length + ' of ' + seen.length + ' looks, points ' + points(real[0])); }
  ok(!bad.length, 'a member refreshing without stop while it publishes, with Wix\'s mirrors a moment behind: never a mix' + (bad.length ? ' (' + bad.join('; ') + ')' : '')); }

// 6. if Wix's conditional write answers another way, or is not there at all, it still publishes once
for (const mode of ['quiet', 'off']) { const ev = setup(); conditions(mode); const r = await tryIt(publish(who.board1, ev._id)), r2 = await tryIt(publish(who.board1, ev._id)); const n = db.all('Results').filter(x => x.eventId === ev._id).length, s = await member(ev);
  ok(!refused(r) && !refused(r2) && n === 24 && events(s) === 1, 'conditional writes ' + (mode === 'off' ? 'not available' : 'answering quietly') + ': still 24 rows, once each' + (refused(r) ? ' (' + refused(r) + ')' : '')); }

// 7. a board change to the event made while it publishes is kept
{ const ev = setup(); let doneIt = false; watch(async () => { if (doneIt) return; doneIt = true; const e = db.get('Events', ev._id); e.description = 'changed by the board meanwhile'; db.put('Events', [e]); }); await publish(who.board1, ev._id); watch(null);
  ok(db.get('Events', ev._id).description === 'changed by the board meanwhile' && db.get('Events', ev._id).status === 'complete', 'a change to the event saved while it publishes is still there'); }
// 8. no scores, or a day missing: the board reads why, in words the live site can show
{ const ev = setup('masters'); db.put('Scores', []); const s2 = db.all('Scores').filter(s => s.day === 2 && s.entryId === ev._id + '-e1')[0]; db.put('Scores', [{ ...s2, gross: null, net: null }]); const before = await member(ev), r = await tryIt(publish(who.board1, ev._id));
  ok(r && r.say && /Day 2/.test(r.say) && await member(ev) === before, 'a player with day 2 missing: the board is told which day and who, and the old results stand'); }
done();
