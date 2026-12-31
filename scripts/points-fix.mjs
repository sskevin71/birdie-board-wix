// Repo-to-Wix: points for playing missing from past results (Kevin, Dec 30 2026: "Last year, the winners did not finish with 8, they finished
// with 10. ... You were missing the 2 points for participation."). Run by scripts/data-sync.mjs for a data file
// { pointsFix: { organizationId, season, mark, expect, results, players }, until }, only until `until`.
//   results[] { eventId, was, finish, play, list }  -> every row of that event that still totals `was` becomes finish + play. list: true also
//            adds `play` to each of those players' season list (MoneyList); false when the list already counts it or needs no change.
//   players[] { name: 'Last, First', eventId, play, list } -> one player's row that totals 0 gets the points for playing (a W/D or DQ).
//   expect   { 'eventId:was': n } -> nothing at all is written unless the site has exactly that many rows (still at `was`, or already fixed).
// The season list's places are worked out again from the new points (same points, same place). A list row carries mark in `pointsFixed`, so a run
// that stopped half way finishes on the next one and nobody ever gets the points twice. Names only, never row ids (this repo is PUBLIC). Logs counts only.
const API = 'https://www.wixapis.com/wix-data/v2/items';
const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100, key = (s) => String(s || '').toLowerCase().replace(/[^a-z,]/g, '');

/** Pure plan. live = { results, list }. Returns { ops: [{ coll, id, set, was }], counts, stop }. */
export function planPoints(json, live) {
  const F = json.pointsFix, ops = [], counts = { results: 0, list: 0, places: 0, alreadyDone: 0 }, add = new Map(), stop = [];
  const due = (id, n, tag) => { if (!add.has(id)) add.set(id, new Map()); add.get(id).set(tag, n); };
  const row = (r, finish, play) => { const set = { finishPoints: finish, participationPoints: play, points: r2(finish + play) };
    ops.push({ coll: 'Results', id: r._id, set, was: { finishPoints: r.finishPoints ?? null, participationPoints: r.participationPoints ?? null, points: r.points ?? null } }); counts.results++; };
  for (const f of F.results || []) {
    const rows = live.results.filter(r => r.eventId === f.eventId && !r.isGuest), total = r2(f.finish + f.play);
    const fixed = (r) => Number(r.finishPoints) === f.finish && Number(r.participationPoints) === f.play && r2(r.points) === total, old = (r) => Number(r.points) === f.was && r.participationPoints == null;
    const mine = rows.filter(r => fixed(r) || old(r)), want = (F.expect || {})[f.eventId + ':' + f.was];
    if (want !== mine.length) { stop.push(f.eventId + ' has ' + mine.length + ' rows for ' + f.was + ', expected ' + want); continue; }
    for (const r of mine) { if (fixed(r)) counts.alreadyDone++; else row(r, f.finish, f.play); if (f.list) due(r.memberId, f.play, f.eventId); }
  }
  for (const p of F.players || []) {
    const hit = live.results.filter(r => r.eventId === p.eventId && key(r.playerName) === key(p.name)); if (hit.length !== 1) { stop.push('a named player has ' + hit.length + ' rows'); continue; }
    const r = hit[0]; if (r2(r.points) === p.play) counts.alreadyDone++; else if (!(Number(r.points) > 0) && ['WD', 'DQ'].includes(r.status)) row(r, 0, p.play); else { stop.push('a named player is not a W/D or DQ at 0'); continue; }
    if (p.list) due(r.memberId, p.play, p.eventId);
  }
  const list = live.list.map(m => ({ ...m, now: r2(m.points) }));
  for (const [id, tags] of add) {
    const m = list.filter(x => x.memberId === id); if (m.length !== 1) { stop.push('a player is on the season list ' + m.length + ' times'); continue; }
    if (m[0].pointsFixed === F.mark) { counts.alreadyDone++; continue; }
    m[0].now = r2(m[0].now + [...tags.values()].reduce((a, b) => a + b, 0)); m[0].up = true; counts.list++;
  }
  if (stop.length) return { ops: [], counts, stop };
  for (const m of list) {
    const rank = 1 + list.filter(x => x.now > m.now).length, tied = list.filter(x => x.now === m.now).length > 1, set = {};
    if (m.up) { set.points = m.now; set.pointsFixed = F.mark; } if (m.rank !== rank) { set.rank = rank; counts.places++; } if (!!m.tied !== tied) set.tied = tied;
    if (Object.keys(set).length) ops.push({ coll: 'MoneyList', id: m._id, set, was: { points: m.points, rank: m.rank, tied: !!m.tied } });
  }
  return { ops, counts, stop };
}

export async function runPoints({ json, req, dry, now, tag }) {
  const lines = []; let done = 0, failed = 0; const end = json.until ? new Date(json.until) : null, F = json.pointsFix;
  if (!end || isNaN(end) || (now || new Date()) >= end) { lines.push('same ' + tag + ': points fix is over or has no until date: left alone'); return { lines, done, failed }; }
  const query = async (coll, filter) => { const out = []; for (let offset = 0; ; offset += 1000) { const r = await req('POST', API + '/query', { dataCollectionId: coll, query: { filter, paging: { limit: 1000, offset } }, consistentRead: true });
    const items = ((r && r.dataItems) || []).map(i => i.data); out.push(...items); if (items.length < 1000) return out; } };
  let plan;
  try {
    const ids = [...new Set([...(F.results || []), ...(F.players || [])].map(x => x.eventId))];
    const [results, list] = await Promise.all([query('Results', { eventId: { $in: ids } }), query('MoneyList', { organizationId: { $eq: F.organizationId }, season: { $eq: F.season } })]);
    plan = planPoints(json, { results, list });
  } catch (e) { return { lines: ['FAIL ' + tag + ': could not read the live rows (' + String(e.message || e).slice(0, 120) + ')'], done, failed: 1 }; }
  if (plan.stop.length) return { lines: ['FAIL ' + tag + ': nothing changed, the site is not as expected (' + plan.stop.slice(0, 3).join('; ') + ')'], done, failed: 1 };
  const c = plan.counts; lines.push('note ' + tag + ': ' + c.results + ' results rows, ' + c.list + ' season totals, ' + c.places + ' places to correct; ' + c.alreadyDone + ' already done');
  if (dry) return { lines, done, failed };
  for (const o of plan.ops) {
    const body = { dataCollectionId: o.coll, patch: { dataItemId: o.id, fieldModifications: Object.keys(o.set).map(k => ({ fieldPath: k, action: 'SET_FIELD', setFieldOptions: { value: o.set[k] } })) } };
    try { await req('PATCH', API + '/' + encodeURIComponent(o.id), body); done++; } catch (e) { failed++; if (failed <= 3) lines.push('FAIL ' + tag + ': a ' + o.coll + ' row (' + String(e.message || e).slice(0, 100) + ')'); }
  }
  lines.push('updated ' + tag + ': ' + done + ' rows' + (failed ? ', ' + failed + ' failed' : '')); return { lines, done, failed };
}
