// Repo-to-Wix: corrections to stored handicap scores that the MGA Tournament Handicap is worked out from (Kevin, Dec 29 2026:
// "Check everyone, all their scores that we have. Make sure it's correct"). Run by scripts/data-sync.mjs for a data file
// { scoreFixes: { organizationId, scores, moves, tees }, until }, only until `until`.
//   scores[] { name: 'Last, First', eventId, day, from, to } -> that round's adjustedGross, only while it is still `from`
//            (null = empty) and only when `to` is not above the gross on the row (a capped score never is).
//   moves[]  { name, eventId, day } -> a round that sits only on the player's second, switched-off roster row moves to his
//            active one; left alone when the active row already has that round.
//   tees[]   { name, tee } -> the active row's chosen tee, only while it is blank.
// A name must be exactly one ACTIVE roster row. This repo is PUBLIC: names and scores only, never GHIN numbers or row ids.
// Logs counts only.
const API = 'https://www.wixapis.com/wix-data/v2/items';
const t = (s) => String(s == null ? '' : s).trim();
const key = (s) => t(s).toLowerCase().replace(/[^a-z,]/g, '');
const bare = (m) => key(t(m.lastName).split(',')[0].replace(/\s+(jr|sr|ii|iii|iv)\.?$/i, '') + ',' + t(m.firstName)); // name endings left off
const val = (v) => (v === undefined || v === null || v === '' ? null : Number(v));

/** Pure plan. live = { members, scores }. Returns { ops: [{ coll, id, set }], counts }. */
export function planFixes(json, live) {
  const F = (json && json.scoreFixes) || {}, org = F.organizationId || 'sterling-mga';
  const counts = { scores: 0, moves: 0, tees: 0, alreadyDone: 0, notFound: 0, refused: 0 }, ops = [];
  const mem = (live.members || []).filter(m => !m.organizationId || m.organizationId === org);
  const active = (n) => { const hit = mem.filter(m => m.active !== false && key(m.lastName + ',' + m.firstName) === key(n)); return hit.length === 1 ? hit[0] : null; };
  const round = (id, f) => (live.scores || []).filter(s => s.memberId === id && s.eventId === f.eventId && Number(s.day || 1) === Number(f.day || 1) && !s.teamId);
  for (const f of F.scores || []) {
    const m = active(f.name), rs = m ? round(m._id, f) : [];
    if (rs.length !== 1) { counts.notFound++; continue; }
    const s = rs[0], now = val(s.adjustedGross), to = val(f.to);
    if (now === to) { counts.alreadyDone++; continue; }
    if (now !== val(f.from) || to === null || (val(s.gross) !== null && to > val(s.gross))) { counts.refused++; continue; }
    ops.push({ coll: 'Scores', id: s._id, set: { adjustedGross: to } }); counts.scores++;
  }
  for (const f of F.moves || []) {
    const m = active(f.name); if (!m) { counts.notFound++; continue; }
    if (round(m._id, f).length) { counts.alreadyDone++; continue; }
    const olds = mem.filter(x => x.active === false && bare(x) === bare(m)), rs = olds.flatMap(x => round(x._id, f));
    if (rs.length !== 1) { counts.notFound++; continue; }
    ops.push({ coll: 'Scores', id: rs[0]._id, set: { memberId: m._id } }); counts.moves++;
  }
  for (const f of F.tees || []) {
    const m = active(f.name); if (!m || !['White', 'Gold', 'Red'].includes(f.tee)) { counts.notFound++; continue; }
    if (t(m.chosenTee)) { counts.alreadyDone++; continue; }
    ops.push({ coll: 'Members', id: m._id, set: { chosenTee: f.tee } }); counts.tees++;
  }
  return { ops, counts };
}

export async function runFixes({ json, req, dry, now, tag }) {
  const lines = []; let done = 0, failed = 0;
  const end = json && json.until ? new Date(json.until) : null;
  if (!end || isNaN(end) || (now || new Date()) >= end) { lines.push('same ' + tag + ': ' + (end && !isNaN(end) ? 'score fixes ended ' + end.toISOString().slice(0, 10) : 'score fixes need an until date') + ': left alone'); return { lines, done, failed }; }
  const F = json.scoreFixes, org = F.organizationId || 'sterling-mga';
  const query = async (coll, filter) => {
    const out = []; let offset = 0;
    for (;;) {
      const r = await req('POST', API + '/query', { dataCollectionId: coll, query: { filter, paging: { limit: 1000, offset } }, consistentRead: true });
      const items = ((r && r.dataItems) || []).map(i => i.data);
      out.push(...items); if (items.length < 1000) break; offset += 1000;
    }
    return out;
  };
  let plan;
  try {
    const evs = [...new Set([...(F.scores || []), ...(F.moves || [])].map(f => f.eventId))];
    const [members, scores] = await Promise.all([query('Members', { organizationId: { $eq: org } }), evs.length ? query('Scores', { eventId: { $in: evs } }) : []]);
    plan = planFixes(json, { members, scores });
  } catch (e) { failed++; lines.push('FAIL ' + tag + ': could not read the live rows (' + String(e.message || e).slice(0, 120) + ')'); return { lines, done, failed }; }
  const c = plan.counts;
  lines.push('note ' + tag + ': ' + c.scores + ' scores to correct, ' + c.moves + ' rounds to move, ' + c.tees + ' tees to fill; ' + c.alreadyDone + ' already done, ' + c.notFound + ' not found, ' + c.refused + ' refused');
  if (dry) return { lines, done, failed };
  for (const o of plan.ops) {
    const body = { dataCollectionId: o.coll, patch: { dataItemId: o.id, fieldModifications: Object.keys(o.set).map(k => ({ fieldPath: k, action: 'SET_FIELD', setFieldOptions: { value: o.set[k] } })) } };
    try { await req('PATCH', API + '/' + encodeURIComponent(o.id), body); done++; } catch (e) { failed++; if (failed <= 3) lines.push('FAIL ' + tag + ': a ' + o.coll + ' row (' + String(e.message || e).slice(0, 100) + ')'); }
  }
  lines.push('updated ' + tag + ': ' + done + ' rows' + (failed ? ', ' + failed + ' failed' : ''));
  return { lines, done, failed };
}
