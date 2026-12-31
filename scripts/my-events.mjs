// Repo-to-Wix: the My Events setting on one member's roster row (Kevin, Dec 31 2026: "let's make his MGA login, and then he'll see his
// my events"). An exception for the named members only; every other MGA log-in shows MGA things only. Rules: src/backend/oneLogin.js.
//
// This repo is PUBLIC: the data file holds a name and group ids only, never a GHIN number, row id, email or phone.
// Data file: { myEvents: { organizationId, players: [{ firstName, lastName, on: true | false, groups: ['cox-classic'] }] }, until }
// Written only when exactly one ACTIVE row of the organization has exactly that name. Nothing else on the row is touched, so his MGA
// email stays as it is. on: false takes it away again. Run by scripts/data-sync.mjs, only until `until`. Logs counts only.
import { pathToFileURL } from 'url';
const API = 'https://www.wixapis.com/wix-data/v2/items';
const t = s => String(s == null ? '' : s).trim();
/** Pure plan: { set: [{ id, value }], counts }. */
export function planMyEvents(json, rows) {
  const cfg = (json && json.myEvents) || {}, org = cfg.organizationId || 'sterling-mga', set = [], counts = { people: 0, toChange: 0, same: 0, notFound: 0, bad: 0 };
  for (const p of cfg.players || []) {
    counts.people++;
    const groups = Array.isArray(p && p.groups) ? p.groups.map(t) : [];
    if (!p || !t(p.firstName) || !t(p.lastName) || typeof p.on !== 'boolean' || groups.some(g => !/^[a-z0-9-]+$/.test(g) || /^sterling-/.test(g))) { counts.bad++; continue; }
    const hits = (rows || []).filter(m => m.organizationId === org && m.active !== false && t(m.firstName) === t(p.firstName) && t(m.lastName) === t(p.lastName));
    if (hits.length > 1) { counts.bad++; continue; }
    if (!hits.length) { counts.notFound++; continue; }
    const value = { on: p.on, groups }, cur = hits[0].myEvents || {};
    if (cur.on === value.on && JSON.stringify(cur.groups || []) === JSON.stringify(groups)) { counts.same++; continue; }
    set.push({ id: hits[0]._id, value }); counts.toChange++;
  }
  return { set, counts };
}
export async function runMyEvents({ json, req, dry, now, tag }) {
  const lines = []; let done = 0, failed = 0;
  const end = json && json.until ? new Date(json.until) : null;
  if (!end || isNaN(end) || (now || new Date()) >= end) { lines.push('same ' + tag + ': My Events setting ' + (end && !isNaN(end) ? 'ended ' + end.toISOString().slice(0, 10) : 'needs an until date') + ': left alone'); return { lines, done, failed }; }
  let plan;
  try {
    const rows = []; let offset = 0;
    for (;;) {
      const r = await req('POST', API + '/query', { dataCollectionId: 'Members', query: { filter: { organizationId: { $eq: json.myEvents.organizationId || 'sterling-mga' } }, paging: { limit: 1000, offset } }, consistentRead: true });
      const items = ((r && r.dataItems) || []).map(i => i.data); rows.push(...items); if (items.length < 1000) break; offset += 1000;
    }
    plan = planMyEvents(json, rows);
  } catch (e) { failed++; lines.push('FAIL ' + tag + ': could not read the roster (' + String(e.message || e).slice(0, 120) + ')'); return { lines, done, failed }; }
  const c = plan.counts;
  if (c.bad || c.notFound) { failed++; lines.push('FAIL ' + tag + ': ' + c.bad + ' unreadable or on two rows, ' + c.notFound + ' not on the roster'); }
  if (!plan.set.length) { lines.push('same ' + tag + ': My Events is already set (' + c.same + ')'); return { lines, done, failed }; }
  if (dry) { lines.push('would change ' + tag + ': My Events on ' + plan.set.length + ' roster row(s)'); return { lines, done, failed }; }
  for (const x of plan.set) {
    try { await req('PATCH', API + '/' + encodeURIComponent(x.id), { dataCollectionId: 'Members', patch: { dataItemId: x.id, fieldModifications: [{ fieldPath: 'myEvents', action: 'SET_FIELD', setFieldOptions: { value: x.value } }] } }); done++; }
    catch (e) { failed++; lines.push('FAIL ' + tag + ': a roster row (' + String(e.message || e).slice(0, 100) + ')'); }
  }
  lines.push('changed ' + tag + ': My Events on ' + done + ' roster row(s)');
  return { lines, done, failed };
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) console.log('Run through scripts/data-sync.mjs.');
