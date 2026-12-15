// Repo-to-Wix: an event's field and team scores as they were really played (Kevin, Dec 15 2026: "Make the changes", after
// "go with the results" and "all changes do go through the repo"). Run by scripts/data-sync.mjs for a data file
// { eventId, until, field: { teams, rename, add, cancel, moveScore, flights, teeTime, setBy } }, and only until `until`, so a
// board member's later change on /board is never undone by a publish.
//   teams[]   { team: 't9' (the site's team id, short), flight, tee, teamHcp, gross, net, players: [names as on the site] }
//             each named entry is set entered, on that team, flight and tee, with the board's team handicap (Entries.teamHcpSet,
//             as /board's own "set the team handicap" does); the team's Scores row gets the gross, the board's handicap and net.
//   rename    { 'name on the site': 'right name' }   add [names]: Sterling MGA roster members to enter (matched by name)
//   cancel    [names]: entries set 'cancelled' (the status /board uses), never deleted
//   moveScore { from, to }: a Scores row saved under another team id moves to `to` (holes kept), the old row is removed
//   flights[] { number, prizeGross, prizeNet }: the flight's prize money per team (backend/mga.web.js uses it over the pot)
// Names in the data file are what the public old-site results already show; ids, GHIN numbers and logins are never written
// to the repo or the logs. Logs say what changed by collection and field name only.
const API = 'https://www.wixapis.com/wix-data/v2/items';
const r2 = n => Math.round(Number(n) * 100) / 100;
const nameOf = e => String((e && (e.playerName || e.guestName)) || '').trim();
const same = (a, b) => JSON.stringify(a == null ? null : a) === JSON.stringify(b == null ? null : b);

/** Pure plan. live = { entries, scores, flights, members, event }. Returns { ops: [{ op, coll, id, set|item, what }], notes, errors }. */
export function planField(json, live, now) {
  const ops = [], notes = [], errors = [];
  const end = json && json.until ? new Date(json.until) : null;
  if (!end || isNaN(end)) return { ops, notes: ['field needs an until date: left alone'], errors };
  if ((now || new Date()) >= end) return { ops, notes: ['field ended ' + end.toISOString().slice(0, 10) + ': left alone'], errors };
  const F = json.field || {}, EV = json.eventId, at = { $date: (now || new Date()).toISOString() };
  const tid = t => /^t\d+$/.test(String(t)) ? EV + '-' + t : String(t);
  const rename = F.rename || {}, add = new Set(F.add || []), cancel = new Set(F.cancel || []);
  const entries = (live.entries || []).filter(e => e.eventId === EV);
  const byName = new Map(), dup = new Set();
  for (const e of entries) { const n = rename[nameOf(e)] || nameOf(e); if (byName.has(n)) dup.add(n); byName.set(n, e); }
  const placed = new Set(), teamRows = new Map();
  for (const t of F.teams || []) {
    const teamId = tid(t.team), rows = [];
    for (const p of t.players || []) {
      if (dup.has(p)) { errors.push('two entries share one name on a team (' + t.team + '): left alone'); continue; }
      let e = byName.get(p);
      if (!e && add.has(p)) {
        const [last, first] = p.split(',').map(s => s.trim());
        const m = (live.members || []).filter(x => x.organizationId === (live.event && live.event.organizationId || 'sterling-mga') && x.active !== false
          && String(x.lastName || '').toLowerCase() === String(last || '').toLowerCase() && String(x.firstName || '').toLowerCase() === String(first || '').toLowerCase());
        if (m.length !== 1) { errors.push('a player to add is not one roster member (' + t.team + ', ' + m.length + ' found): left alone'); continue; }
        const id = EV + '-' + m[0]._id;
        e = { _id: id, eventId: EV, organizationId: m[0].organizationId, memberId: m[0]._id, playerName: p, isGuest: false, status: 'entered', partnerPending: false,
          teamId, flightNumber: t.flight, startingHole: t.tee, teeTime: F.teeTime || null, teamHcpSet: r2(t.teamHcp), teamHcpSetBy: F.setBy || 'results board', teamHcpSetAt: at,
          tournamentHandicap: null, addedByBoard: true, addedBy: F.setBy || 'results board', addedFrom: 'Results board (repo data file)', feeOwed: (live.event && live.event.entryFee) || null, feeCharged: false, signedUpAt: at };
        ops.push({ op: 'insert', coll: 'Entries', id, item: e, what: 'entry added' });
        rows.push(e); placed.add(id); continue;
      }
      if (!e) { errors.push('a player is not on the site (' + t.team + '): left alone'); continue; }
      const want = { status: 'entered', teamId, flightNumber: t.flight, startingHole: t.tee, teamHcpSet: r2(t.teamHcp) };
      if (F.teeTime) want.teeTime = F.teeTime;
      if (rename[nameOf(e)]) want[e.playerName ? 'playerName' : 'guestName'] = rename[nameOf(e)];
      const set = {};
      for (const k of Object.keys(want)) if (!same(e[k], want[k])) set[k] = want[k];
      if ('teamHcpSet' in set) { set.teamHcpSetBy = F.setBy || 'results board'; set.teamHcpSetAt = at; }
      if (Object.keys(set).length) ops.push({ op: 'patch', coll: 'Entries', id: e._id, set, what: 'entry' });
      rows.push(Object.assign({}, e, set)); placed.add(e._id);
    }
    teamRows.set(teamId, rows);
  }
  for (const e of entries) if (cancel.has(nameOf(e)) && !placed.has(e._id) && e.status !== 'cancelled') ops.push({ op: 'patch', coll: 'Entries', id: e._id, set: { status: 'cancelled' }, what: 'entry cancelled' });
  const left = entries.filter(e => e.status === 'entered' && !placed.has(e._id) && !cancel.has(nameOf(e)));
  if (left.length) notes.push(left.length + ' entered player(s) on no team in the file: left as they are');
  // Team scores
  const scores = (live.scores || []).filter(s => s.eventId === EV);
  const mv = F.moveScore || null, fromId = mv ? tid(mv.from) : null, toId = mv ? tid(mv.to) : null;
  for (const t of F.teams || []) {
    if (t.gross == null) continue;
    const teamId = tid(t.team), rows = teamRows.get(teamId) || [], id = EV + '-d1-' + teamId;
    const hcps = rows.map(e => (e.tournamentHandicap == null || e.tournamentHandicap === '' ? null : Number(e.tournamentHandicap)));
    const known = hcps.filter(h => h !== null);
    const th = { value: r2(t.teamHcp), total: known.length ? r2(known.reduce((a, b) => a + b, 0)) : null, method: 'set', pct: null, hcps, text: 'Set by the board: ' + r2(t.teamHcp) };
    const want = { gross: Number(t.gross), net: r2(t.net), handicapUsed: r2(t.teamHcp), flightNumber: t.flight, teamHandicap: th };
    let s = scores.find(x => x._id === id) || scores.find(x => x.teamId === teamId && (x.day || 1) === 1);
    if (mv && toId === teamId) {
      // the old team id as written, or with the event in front (the site keeps both forms)
      const froms = new Set([fromId, EV + '-' + mv.from]);
      const old = scores.find(x => x !== s && (froms.has(x.teamId) || [...froms].some(f => x._id === EV + '-d1-' + f)));
      if (old && !s) {
        const item = Object.assign({}, old, want, { _id: id, teamId, entryId: (rows[0] && rows[0]._id) || old.entryId });
        for (const k of ['_owner', '_createdDate', '_updatedDate']) delete item[k];
        ops.push({ op: 'insert', coll: 'Scores', id, item, what: 'team score moved' }, { op: 'delete', coll: 'Scores', id: old._id, what: 'old team score row' });
        continue;
      }
      if (old && s) { // moved already: keep the card's holes on the new row, take the old row away
        if (!(Array.isArray(s.holes) && s.holes.length) && Array.isArray(old.holes) && old.holes.length) ops.push({ op: 'patch', coll: 'Scores', id: s._id, set: { holes: old.holes }, what: 'team score holes' });
        ops.push({ op: 'delete', coll: 'Scores', id: old._id, what: 'old team score row' });
      }
    }
    if (!s) {
      ops.push({ op: 'insert', coll: 'Scores', id, what: 'team score added', item: Object.assign({ _id: id, organizationId: (live.event && live.event.organizationId) || 'sterling-mga', eventId: EV, day: 1,
        entryId: rows[0] ? rows[0]._id : null, teamId, memberId: null, holes: null, format: (live.event && live.event.format) || null, enteredBy: F.setBy || 'results board', postedToGhin: false }, want) });
      continue;
    }
    const set = {};
    for (const k of Object.keys(want)) if (!same(k === 'teamHandicap' ? s[k] && { value: s[k].value, method: s[k].method } : s[k], k === 'teamHandicap' ? { value: want[k].value, method: want[k].method } : want[k])) set[k] = want[k];
    if (Object.keys(set).length) ops.push({ op: 'patch', coll: 'Scores', id: s._id, set, what: 'team score' });
    const holes = Array.isArray(s.holes) ? s.holes.map(Number).filter(n => isFinite(n)) : [];
    if (holes.length === 18 && holes.reduce((a, b) => a + b, 0) !== Number(t.gross)) notes.push('a team card\'s holes add to a different gross than the board (' + t.team + '): the board\'s gross is used, the holes are kept');
  }
  // Flights: prize money per team
  const fl = (live.flights || []).filter(f => f.eventId === EV);
  for (const f of F.flights || []) {
    const row = fl.find(x => Number(x.number) === Number(f.number));
    const want = { prizeGross: f.prizeGross || null, prizeNet: f.prizeNet || null };
    if (!row) {
      const d = (live.event && live.event.details) || {};
      ops.push({ op: 'insert', coll: 'Flights', id: EV + '-f' + f.number, what: 'flight added', item: Object.assign({ _id: EV + '-f' + f.number, organizationId: (live.event && live.event.organizationId) || 'sterling-mga', eventId: EV,
        number: Number(f.number), tieRule: d.tieRule || 'playoff', grossMoneyPlaces: d.moneyPlaces || 2, netMoneyPlaces: d.moneyPlaces || 2, published: true }, want) });
      continue;
    }
    const set = {};
    for (const k of Object.keys(want)) if (!same(row[k], want[k])) set[k] = want[k];
    if (Object.keys(set).length) ops.push({ op: 'patch', coll: 'Flights', id: row._id, set, what: 'flight' });
  }
  return { ops, notes, errors };
}

/** Reads the live rows, plans and (unless dry) writes. req(method, url, body) -> json. Returns { lines, done, failed }. */
export async function runField({ json, req, dry, now, tag }) {
  const lines = []; let done = 0, failed = 0;
  const end = json && json.until ? new Date(json.until) : null;
  if (!end || isNaN(end) || (now || new Date()) >= end) { lines.push('same ' + tag + ': ' + (end && !isNaN(end) ? 'field ended ' + end.toISOString().slice(0, 10) : 'field needs an until date') + ': left alone'); return { lines, done, failed }; }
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
    const [entries, scores, flights] = await Promise.all([query('Entries', { eventId: { $eq: EV } }), query('Scores', { eventId: { $eq: EV } }), query('Flights', { eventId: { $eq: EV } })]);
    const members = [];
    for (const n of (json.field && json.field.add) || []) { const [last, first] = n.split(',').map(s => s.trim()); members.push(...await query('Members', { lastName: { $eq: last }, firstName: { $eq: first } })); }
    live = { event: ev, entries, scores, flights, members };
  } catch (e) { failed++; lines.push('FAIL ' + tag + ': could not read the live rows (' + String(e.message || e).slice(0, 120) + ')'); return { lines, done, failed }; }
  const plan = planField(json, live, now);
  plan.errors.forEach(x => { failed++; lines.push('FAIL ' + tag + ': ' + x); });
  plan.notes.forEach(x => lines.push('note ' + tag + ': ' + x));
  if (plan.errors.length) { lines.push('skip ' + tag + ': nothing written while the file does not match the site'); return { lines, done, failed }; }
  if (!plan.ops.length) { lines.push('same ' + tag + ': the site already matches'); return { lines, done, failed }; }
  const count = {};
  for (const o of plan.ops) {
    const key = o.coll + ' ' + o.op + (o.set ? ' (' + Object.keys(o.set).sort().join(', ') + ')' : '');
    if (dry) { count[key] = (count[key] || 0) + 1; continue; }
    try {
      if (o.op === 'patch') await req('PATCH', API + '/' + encodeURIComponent(o.id), { dataCollectionId: o.coll, patch: { dataItemId: o.id, fieldModifications: Object.keys(o.set).map(k => ({ fieldPath: k, action: 'SET_FIELD', setFieldOptions: { value: o.set[k] } })) } });
      else if (o.op === 'insert') await req('POST', API, { dataCollectionId: o.coll, dataItem: { id: o.id, data: o.item } });
      else if (o.op === 'delete') await req('DELETE', API + '/' + encodeURIComponent(o.id) + '?dataCollectionId=' + encodeURIComponent(o.coll));
      done++; count[key] = (count[key] || 0) + 1;
    } catch (e) { failed++; lines.push('FAIL ' + tag + ': ' + o.coll + ' ' + o.op + ': ' + String(e.message || e).slice(0, 140)); }
  }
  for (const k of Object.keys(count)) lines.push((dry ? 'would ' : 'done ') + tag + ': ' + k + ' x' + count[k]);
  return { lines, done, failed };
}
