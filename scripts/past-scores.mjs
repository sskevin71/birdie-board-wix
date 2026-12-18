// Repo-to-Wix: past results from the clubhouse results board, so they count and can be looked up (Kevin, Dec 18 2026: "Make sure
// the historical data I've given you gets put in the mga sterling so it can be referenced and calculated", after sending photos of
// the 2026 Club Championship and Turkey Trot boards). Run by scripts/data-sync.mjs for a data file
// { eventId, until, pastScores: { players, sidePrizes } }, only until `until`.
//   players[]    { name: 'Last, First' as the event's Results row (or the roster) has it, flight, days: [{ gross, net } | null], wd }
//                each round played gets one individual Scores row (id eventId-d<day>-<memberId>): gross, net, handicapUsed = gross - net,
//                flight, the event's format. A row already on the site is only changed where the board differs. The Results row of
//                the event fills an EMPTY gross / net (both days' totals) and flight; nothing an admin entered is overwritten.
//                A name that is not one roster member is left out and counted in the log (guests have no MGA handicap).
//   sidePrizes[] { type: 'Closest to the pin', hole, winner: 'Last, First' } -> one SidePrizes row per hole, added if missing.
// Names here are what the public results board shows; ids, GHIN numbers and scores are never written to the logs (public repo).
const API = 'https://www.wixapis.com/wix-data/v2/items';
const same = (a, b) => JSON.stringify(a == null ? null : a) === JSON.stringify(b == null ? null : b);
const key = s => String(s || '').toLowerCase().replace(/[^a-z,]/g, '');

/** Pure plan. live = { event, results, scores, side, members }. Returns { ops, notes, errors, left: [names] }. */
export function planPast(json, live, now) {
  const ops = [], notes = [], errors = [], left = [];
  const end = json && json.until ? new Date(json.until) : null;
  if (!end || isNaN(end)) return { ops, notes: ['pastScores needs an until date: left alone'], errors, left };
  if ((now || new Date()) >= end) return { ops, notes: ['pastScores ended ' + end.toISOString().slice(0, 10) + ': left alone'], errors, left };
  const EV = json.eventId, P = json.pastScores || {}, ev = live.event || {}, org = ev.organizationId || 'sterling-mga';
  const resBy = new Map(); for (const r of live.results || []) if (r.eventId === EV && r.memberId) resBy.set(key(r.playerName), r);
  const memBy = new Map(); for (const m of live.members || []) if ((m.organizationId || org) === org) { const k = key(m.lastName + ',' + m.firstName); memBy.set(k, memBy.has(k) ? null : m); }
  const who = n => { const r = resBy.get(key(n)); if (r) return { memberId: r.memberId, result: r }; const m = memBy.get(key(n)); return m ? { memberId: m._id, result: null } : null; };
  const scores = (live.scores || []).filter(s => s.eventId === EV);
  for (const p of P.players || []) {
    const w = who(p.name);
    if (!w) { left.push(p.name); continue; }
    const days = Array.isArray(p.days) ? p.days : [];
    days.forEach((d, i) => {
      if (!d || d.gross == null || d.net == null) return;
      const day = i + 1, id = EV + '-d' + day + '-' + w.memberId;
      const want = { gross: Number(d.gross), net: Number(d.net), handicapUsed: Number(d.gross) - Number(d.net), flightNumber: p.flight };
      const s = scores.find(x => x._id === id) || scores.find(x => x.memberId === w.memberId && (x.day || 1) === day && !x.teamId);
      if (!s) {
        ops.push({ op: 'insert', coll: 'Scores', id, what: 'round added', item: Object.assign({ _id: id, organizationId: org, eventId: EV, day, memberId: w.memberId, entryId: null, teamId: null,
          holes: null, format: ev.format || null, postedToGhin: false, enteredBy: P.setBy || 'results board (repo data file)' }, want) });
        return;
      }
      const set = {}; for (const k of Object.keys(want)) if (!same(s[k], want[k])) set[k] = want[k];
      if (Object.keys(set).length) ops.push({ op: 'patch', coll: 'Scores', id: s._id, set, what: 'round' });
    });
    if (w.result) {
      const played = days.filter(d => d && d.gross != null && d.net != null);
      const want = { flightNumber: p.flight };
      if (!p.wd && played.length === days.length && played.length) { want.gross = played.reduce((a, d) => a + Number(d.gross), 0); want.net = played.reduce((a, d) => a + Number(d.net), 0); }
      const set = {}; for (const k of Object.keys(want)) if (w.result[k] == null || w.result[k] === '') set[k] = want[k];
      if (Object.keys(set).length) ops.push({ op: 'patch', coll: 'Results', id: w.result._id, set, what: 'result' });
    }
  }
  const side = (live.side || []).filter(x => x.eventId === EV);
  for (const sp of P.sidePrizes || []) {
    const w = who(sp.winner);
    if (!w) { errors.push('a side prize winner is not one roster member (hole ' + sp.hole + '): left alone'); continue; }
    const type = sp.type || 'Closest to the pin';
    if (side.some(x => x.type === type && Number(x.hole) === Number(sp.hole))) continue;
    const id = EV + '-ctp-' + sp.hole;
    ops.push({ op: 'insert', coll: 'SidePrizes', id, what: 'side prize added', item: { _id: id, organizationId: org, eventId: EV, type, hole: Number(sp.hole), day: sp.day || 1,
      flightNumber: null, winnerMemberIds: [w.memberId], winnerNames: sp.winner, pot: null, amount: sp.amount == null ? null : Number(sp.amount) } });
  }
  if (left.length) notes.push(left.length + ' name(s) not on the roster (guests), left out');
  return { ops, notes, errors, left };
}

/** Reads the live rows, plans and (unless dry) writes. req(method, url, body) -> json. Returns { lines, done, failed }. */
export async function runPast({ json, req, dry, now, tag }) {
  const lines = []; let done = 0, failed = 0;
  const end = json && json.until ? new Date(json.until) : null;
  if (!end || isNaN(end) || (now || new Date()) >= end) { lines.push('same ' + tag + ': ' + (end && !isNaN(end) ? 'pastScores ended ' + end.toISOString().slice(0, 10) : 'pastScores needs an until date') + ': left alone'); return { lines, done, failed }; }
  const EV = json.eventId;
  const query = async (coll, filter) => {
    const out = []; let offset = 0;
    for (;;) {
      const r = await req('POST', API + '/query', { dataCollectionId: coll, query: { filter, paging: { limit: 100, offset } }, consistentRead: true });
      const items = ((r && r.dataItems) || []).map(i => i.data);
      out.push(...items); if (items.length < 100) break; offset += 100;
    }
    return out;
  };
  let live;
  try {
    const ev = await req('GET', API + '/' + encodeURIComponent(EV) + '?dataCollectionId=Events&consistentRead=true').then(r => (r && r.dataItem && r.dataItem.data) || null).catch(() => null);
    if (!ev) { lines.push('skip ' + tag + ': the event is not on the site'); return { lines, done, failed }; }
    const [results, scores, side, members] = await Promise.all([query('Results', { eventId: { $eq: EV } }), query('Scores', { eventId: { $eq: EV } }), query('SidePrizes', { eventId: { $eq: EV } }),
      query('Members', { organizationId: { $eq: ev.organizationId || 'sterling-mga' } })]);
    live = { event: ev, results, scores, side, members };
  } catch (e) { failed++; lines.push('FAIL ' + tag + ': could not read the live rows (' + String(e.message || e).slice(0, 120) + ')'); return { lines, done, failed }; }
  const plan = planPast(json, live, now);
  plan.errors.forEach(x => { failed++; lines.push('FAIL ' + tag + ': ' + x); });
  plan.notes.forEach(x => lines.push('note ' + tag + ': ' + x));
  if (!plan.ops.length) { lines.push('same ' + tag + ': the site already matches'); return { lines, done, failed }; }
  const count = {};
  for (const o of plan.ops) {
    const k = o.coll + ' ' + o.op + (o.set ? ' (' + Object.keys(o.set).sort().join(', ') + ')' : '');
    if (dry) { count[k] = (count[k] || 0) + 1; continue; }
    try {
      if (o.op === 'patch') await req('PATCH', API + '/' + encodeURIComponent(o.id), { dataCollectionId: o.coll, patch: { dataItemId: o.id, fieldModifications: Object.keys(o.set).map(f => ({ fieldPath: f, action: 'SET_FIELD', setFieldOptions: { value: o.set[f] } })) } });
      else await req('POST', API, { dataCollectionId: o.coll, dataItem: { id: o.id, data: o.item } });
      done++; count[k] = (count[k] || 0) + 1;
    } catch (e) { failed++; lines.push('FAIL ' + tag + ': ' + o.coll + ' ' + o.op + ': ' + String(e.message || e).slice(0, 140)); }
  }
  for (const k of Object.keys(count)) lines.push((dry ? 'would ' : 'done ') + tag + ': ' + k + ' x' + count[k]);
  return { lines, done, failed };
}
