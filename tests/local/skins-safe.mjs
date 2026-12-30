// Posting skins again never lists a skin twice and never loses the ones posted before (found by the practice event, Dec 29 2026: names like
// "Flight 1 skins" were not cleared, so every second post doubled every skin and its money). Real server code, made-up players.
// usage: node --import ./tests/local/wixsim/register.mjs tests/local/skins-safe.mjs
import { db, jitter, conditions, fault } from './wixsim/store.mjs';
import { club, event, as, who, checker, card, PAR } from './wixsim/mga-sample.mjs';
console.warn = console.error = () => {};
const { ok, done } = checker('posting skins'), B = await import('../../src/backend/board.web.js'), say = r => (r instanceof Error ? r.message : (r && r.say) || ''), tryIt = p => p.catch(e => e);
const start = (flights, details = { skins: 'gross', skinsBuyIn: 20 }) => { fault(null); conditions('throw'); jitter(0); club(); const ev = event('single', { flights, ev: { details } }); if (!flights) { db.put('Entries', db.all('Entries').map(e => ({ ...e, flightNumber: null }))); }
  db.put('Entries', db.all('Entries').map((e, i) => { const c = card(i); if (i % 5 === 2) c[(i * 3) % 18] = PAR[(i * 3) % 18] - 2; return { ...e, holeScores: c }; }));
  db.put('SidePrizes', [{ _id: 'ctp1', eventId: ev._id, organizationId: ev.organizationId, type: 'Closest to the pin', hole: 4, winnerNames: 'Able, Sam', amount: 50 }]); return ev; };
const list = ev => db.all('SidePrizes').filter(x => x.eventId === ev._id && /skins/i.test(x.type)), pic = ev => JSON.stringify(list(ev).map(x => [x.type, x.hole, x.day, x.flight, x.winnerNames, x.amount]).sort()), post = (ev, p = who.board1) => tryIt(as(p, () => B.boardPublishSkins(ev._id)));
for (const [name, fl, det] of [['skins by flight', 2], ['gross and net skins', 2, { skins: 'both', skinsBuyIn: 20 }]]) {
  const ev = start(fl, det), r = await post(ev), a = pic(ev), n = list(ev).length; await post(ev); await post(ev);
  ok(!say(r) && n > 0 && pic(ev) === a, name + ': posted three times, the same ' + n + ' lines' + (list(ev).length === n ? '' : ' (now ' + list(ev).length + ')')); ok(db.get('SidePrizes', 'ctp1').amount === 50, name + ': closest to the pin is left alone');
}
{ const ev = start(2); jitter(4); await Promise.all([post(ev), post(ev, who.board2)]); jitter(0); const n = list(ev).length; await post(ev); ok(n > 0 && list(ev).length === n, 'two people post at the same moment: nothing twice (' + n + ' lines)'); }
{ const ev = start(2); await post(ev); const n = list(ev).length; db.put('SidePrizes', list(ev).map((x, i) => ({ ...x, _id: 'twice' + i }))); await post(ev); ok(list(ev).length === n, 'skins that were already listed twice are put right by posting again'); }
{ const ev = start(2); await post(ev); const a = pic(ev), e = db.all('Entries').find(x => x.eventId === ev._id), c = [...e.holeScores]; c[1] = 1; db.put('Entries', [{ ...e, holeScores: c }]); let n = 0, bad = [];
  for (const [way, f] of [['the write fails', () => { throw new Error('WDE0028'); }], ['Wix refuses one row', () => ({ refuse: (x, i) => i === 0 })]]) { fault(o => (o.coll === 'SidePrizes' && n++ === 0 ? f(o) : null)); const r = await post(ev); fault(null); n = 0; if (pic(ev) !== a || !/nothing changed/.test(say(r))) bad.push(way + ': ' + say(r)); }
  ok(!bad.length, 'a save that fails partway leaves the skins as they were and says nothing changed ' + bad.join('; ')); await post(ev); ok(pic(ev) !== a, 'posting again then puts the new skins up'); }
{ const ev = start(2); await post(ev); const a = pic(ev); await tryIt(as(who.board1, () => B.boardSendSkinResults(ev._id))); ok(pic(ev) === a, 'sending the skins results after posting them does not list them again'); }
done();
