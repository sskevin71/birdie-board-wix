// Board test event from the repo (Kevin, Dec 17 2026: "create the Test 2027 MGA Masters ... 124 players ... us 7 board
// members will do our own score, and also the score of each of an opponent ... you take care of the rest in the simulation").
// Called by scripts/data-sync.mjs for a data file with { eventId, testEvent: {...} }. Only touches rows of that one event, and
// only ids that start with "test-". Logs counts and field names only (this repo and its Action logs are public).
//   setup (always, until `until`): the Events row (testEvent: true, its own season 9000 + year) when it is not on the site,
//          and every test player (guest entries "Test Player 001" ...) that is missing. Never changes a row that is there.
//   sim: { day: N } : hole-by-hole scores for day N for every entered test player who has no score that day, except the
//          board members' opponents (in each starting group, one test player per board member is left for the board to mark).
//   remove: true    : deletes every row of the event (Entries, Scores, Results, Flights, SidePrizes, EventMessages, ClubCharges,
//          ProReviews, NoShowLog, ScorecardPhotos, BoardChat, SignupLog) and then the event. Board members' own rows elsewhere stay.
const API = 'https://www.wixapis.com/wix-data/v2/items';

/** Small seeded random numbers, so a run is the same every time. */
export function rng(seed) { let s = (Number(seed) || 1) >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

/** The test players: n guests with made-up names and Handicap Indexes spread like a men's club field (about 2 to 30). */
export function testPlayers(eventId, n, seed) {
  const r = rng(seed || 2027), out = [];
  for (let i = 1; i <= n; i++) {
    const u = (r() + r() + r()) / 3; // bell-ish
    const idx = Math.round((1.5 + u * 28) * 10) / 10;
    const num = String(i).padStart(3, '0');
    out.push({ _id: `${eventId}-tp${num}`, name: `Test Player ${num}`, index: idx, skins: r() < 0.6 });
  }
  return out;
}

/** Course handicap from an index on the event's base tee (White 70.6 / 127 style numbers are on the site; here a plain
 *  slope 125 / rating = par, enough for made-up players). */
export const playHcp = idx => Math.round(Number(idx) * 125 / 113);

/** One made-up round: 18 hole scores near par + handicap. */
export function simRound(pars, si, hcp, r) {
  const holes = pars.map((p, i) => {
    const strokes = hcp >= si[i] ? 1 : 0;
    const extra = hcp >= 18 + si[i] ? 1 : 0;
    const x = r(), luck = x < 0.07 ? -1 : x < 0.80 ? 0 : x < 0.95 ? 1 : 2;
    return Math.max(2, p + strokes + extra + luck - (r() < 0.25 ? 1 : 0) * (strokes ? 1 : 0));
  });
  return holes;
}

/** Which test players the board marks: in each starting group, one test player per board member there. */
export function reservedOpponents(entries, boardIds) {
  const groups = new Map();
  for (const e of entries) { const k = String(e.startingHole || '') + '|' + String(e.teeTime || ''); if (!e.startingHole && !e.teeTime) continue; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(e); }
  const keep = new Set();
  for (const list of groups.values()) {
    const board = list.filter(e => e.memberId && boardIds.has(e.memberId)).length;
    list.filter(e => e.isGuest && String(e._id).includes('-tp')).sort((a, b) => String(a._id).localeCompare(String(b._id))).slice(0, board).forEach(e => keep.add(e._id));
  }
  return keep;
}

export function eventRow(json) {
  const t = json.testEvent || {};
  return Object.assign({}, t.event || {}, { _id: json.eventId, testEvent: true, testRouteTo: t.routeTo || null });
}

export async function runTestEvent({ json, req, dry, now, tag }) {
  const lines = []; let done = 0, failed = 0;
  now = now || new Date();
  const end = json && json.until ? new Date(json.until) : null;
  const EV = String((json && json.eventId) || '');
  if (!/^test-/.test(EV)) { failed++; lines.push('FAIL ' + tag + ': a test event id must start with test-'); return { lines, done, failed }; }
  if (!end || isNaN(end) || now >= end) { lines.push('same ' + tag + ': ' + (end && !isNaN(end) ? 'ended ' + end.toISOString().slice(0, 10) : 'needs an until date') + ': left alone'); return { lines, done, failed }; }
  const query = async (coll, filter) => {
    const out = []; let offset = 0;
    for (;;) {
      const r = await req('POST', API + '/query', { dataCollectionId: coll, query: { filter, paging: { limit: 100, offset } }, consistentRead: true });
      const items = ((r && r.dataItems) || []).map(i => i.data);
      out.push(...items); if (items.length < 100) break; offset += 100;
    }
    return out;
  };
  const get = (coll, id) => req('GET', API + '/' + encodeURIComponent(id) + '?dataCollectionId=' + coll + '&consistentRead=true').then(r => (r && r.dataItem && r.dataItem.data) || null).catch(e => { if (/404|not.?found/i.test(String(e.message || e))) return null; throw e; });
  const write = async (op, coll, id, data) => {
    if (dry) { done++; return; }
    try {
      if (op === 'insert') await req('POST', API, { dataCollectionId: coll, dataItem: { id, data } });
      else if (op === 'patch') await req('PATCH', API + '/' + encodeURIComponent(id), { dataCollectionId: coll, patch: { dataItemId: id, fieldModifications: Object.keys(data).map(k => ({ fieldPath: k, action: 'SET_FIELD', setFieldOptions: { value: data[k] } })) } });
      else if (op === 'delete') await req('DELETE', API + '/' + encodeURIComponent(id) + '?dataCollectionId=' + coll);
      done++;
    } catch (e) { failed++; lines.push('FAIL ' + tag + ': ' + coll + ' ' + op + ': ' + String(e.message || e).slice(0, 120)); }
  };

  if (json.remove === true) {
    const colls = ['Entries', 'Scores', 'Results', 'Flights', 'SidePrizes', 'EventMessages', 'ProReviews', 'NoShowLog', 'ScorecardPhotos', 'BoardChat', 'SignupLog'];
    for (const c of colls) {
      let rows = []; try { rows = await query(c, { eventId: { $eq: EV } }); } catch (e) { lines.push('note ' + tag + ': ' + c + ' not read'); continue; }
      for (const r of rows) await write('delete', c, r._id);
      if (rows.length) lines.push((dry ? 'would delete ' : 'deleted ') + tag + ': ' + c + ' x' + rows.length);
    }
    let ch = []; try { ch = (await query('ClubCharges', { forEventId: { $eq: EV } })).concat(await query('ClubCharges', { eventId: { $eq: EV } })); } catch (e) {}
    const seen = new Set(); for (const r of ch) if (!seen.has(r._id)) { seen.add(r._id); await write('delete', 'ClubCharges', r._id); }
    if (seen.size) lines.push((dry ? 'would delete ' : 'deleted ') + tag + ': ClubCharges x' + seen.size);
    if (await get('Events', EV)) { await write('delete', 'Events', EV); lines.push((dry ? 'would delete ' : 'deleted ') + tag + ': the event'); }
    else lines.push('same ' + tag + ': the event is not on the site');
    return { lines, done, failed };
  }

  // setup
  let ev = await get('Events', EV);
  if (!ev) { ev = eventRow(json); await write('insert', 'Events', EV, ev); lines.push((dry ? 'would add ' : 'added ') + tag + ': the event'); }
  else lines.push('same ' + tag + ': the event is on the site (not changed)');
  const t = json.testEvent || {};
  const players = testPlayers(EV, Number(t.players) || 0, t.seed);
  const entries = await query('Entries', { eventId: { $eq: EV } }).catch(() => []);
  const have = new Set(entries.map(e => e._id));
  let added = 0;
  const fee = (ev && ev.entryFee) || 0;
  for (const p of players) {
    if (have.has(p._id)) continue;
    const row = { organizationId: ev.organizationId || 'sterling-mga', eventId: EV, teamId: null, memberId: null, playerName: null, guestName: p.name, isGuest: true,
      guestFrom: 'Test player (made up, no email or phone)', guestIndex: p.index, signedUpAt: { $date: now.toISOString() }, partnerPending: false, status: 'entered', waitlistPosition: null,
      feeOwed: fee, feeCharged: false, tournamentHandicap: playHcp(p.index), handicapSource: 'Test player: made-up Handicap Index ' + p.index, skins: p.skins, testPlayer: true,
      addedFrom: 'test player from the repo (scripts/test-event.mjs)' };
    await write('insert', 'Entries', p._id, row); added++;
  }
  lines.push((added ? (dry ? 'would add ' : 'added ') : 'same ') + tag + ': test players ' + (added ? 'x' + added : 'all there') + ' (' + players.length + ' in the file)');

  // simulation of one day's scores
  const day = Number(json.sim && json.sim.day) || 0;
  if (day >= 1 && day <= 2) {
    const course = await get('Courses', ev.courseId || 'sterling');
    const pars = (course && course.holePars) || [], si = (course && course.mensHoleHandicaps) || [];
    if (pars.length !== 18 || si.length !== 18) { failed++; lines.push('FAIL ' + tag + ': the course has no pars / hole handicaps'); return { lines, done, failed }; }
    const live = await query('Entries', { eventId: { $eq: EV } });
    const scores = await query('Scores', { eventId: { $eq: EV } });
    const board = await query('Members', { organizationId: { $eq: ev.organizationId || 'sterling-mga' }, role: { $eq: 'admin' } });
    const boardIds = new Set(board.map(m => m._id));
    const keep = reservedOpponents(live, boardIds);
    const scored = new Set(scores.filter(s => Number(s.day || 1) === day).map(s => s.entryId));
    const r = rng((Number(t.seed) || 2027) * 10 + day);
    let n = 0;
    for (const e of live) {
      if (!e.testPlayer || e.status !== 'entered' || keep.has(e._id) || scored.has(e._id)) continue;
      const hcp = e.tournamentHandicap == null ? null : Number(e.tournamentHandicap);
      const holes = simRound(pars, si, hcp || 0, r);
      const gross = holes.reduce((a, b) => a + b, 0);
      const patch = day === 1 ? { holeScores: holes } : { holeRounds: Object.assign({}, e.holeRounds || {}, { d2: { holes, stats: [], by: 'test simulation', at: new Date() } }) };
      await write('patch', 'Entries', e._id, patch);
      await write('insert', 'Scores', `${EV}-d${day}-${e._id}`, { organizationId: e.organizationId, eventId: EV, day, entryId: e._id, teamId: null, memberId: null, flightNumber: e.flightNumber || null,
        gross, net: hcp == null ? null : gross - hcp, handicapUsed: hcp, holes, format: ev.format, enteredBy: 'test simulation', postedToGhin: false });
      n++;
    }
    lines.push((dry ? 'would score ' : 'scored ') + tag + ': day ' + day + ' x' + n + ' (left for the board: ' + keep.size + ' opponents)');
  }
  return { lines, done, failed };
}
