// Repo-to-Wix: takes a player off a client's event roster that he was put on by mistake (Kevin, Dec 30 2026, on Jason Travis in
// Bill Henry's Ryder Cup: "He's not in that"). The Nov 10 workbook load read the MGA's own Ryder Cup team sheet into that event.
// Run by scripts/data-sync.mjs for a data file
// { eventId, orgId, rosterFix: { remove: ['Last, First'] }, until }, only until `until`.
// { eventId, orgId, rosterFix: { unlink: [{ row: 'Last', member: 'First Last' }] }, until } takes off only the site's last-name GUESS
//   (suggestedMemberId) that ties a line on a client's sign-up sheet to an MGA member; the line itself stays as it is.
//   Remove: deletes that one Entries row and nothing else. It never touches Members, Results, Scores or Handicaps, and:
//   - never works on a Sterling MGA event: the event must belong to orgId, and orgId may not be a sterling- group;
//   - the name must be exactly one row of that event;
//   - a row somebody used (a sign-up, a score, a tee time, money, a partner) or a player with a score in the event is refused.
// This repo is PUBLIC: names only in the data file, never row ids (they hold GHIN numbers). Logs counts only.
import { pathToFileURL } from 'url';
const API = 'https://www.wixapis.com/wix-data/v2/items';
const t = (s) => String(s == null ? '' : s).trim();
/** All a row from the workbook load holds. Any other filled field means somebody has used the row since. */
export const LOADED = new Set(['_id', '_owner', '_createdDate', '_updatedDate', 'organizationId', 'eventId', 'memberId', 'playerName', 'teamId', 'status']);
const used = (e) => Object.keys(e).some(k => !LOADED.has(k) && e[k] !== null && e[k] !== undefined && e[k] !== '' && e[k] !== false);

/** Pure plan. live = { event, entries, scores, results }. Returns { ids, counts, error }. */
export function planRosterFix(json, live) {
  const F = (json && json.rosterFix) || {}, names = Array.isArray(F.remove) ? F.remove.map(t).filter(Boolean) : [], ids = [];
  const counts = { asked: names.length, toRemove: 0, notThere: 0, twoRows: 0, used: 0 };
  const no = (error) => ({ ids: [], counts, error });
  const ev = live.event, org = t(json && json.orgId);
  if (!names.length) return no('no names');
  if (!org || /^sterling-/.test(org)) return no('needs the client\'s own group; an MGA event is never changed here');
  if (!ev) return { ...no('the event is not on the site'), missing: true };
  if (ev._id !== json.eventId || ev.organizationId !== org) return no('the event does not belong to that group');
  const mine = (live.entries || []).filter(e => e.eventId === ev._id);
  const played = new Set([...(live.scores || []), ...(live.results || [])].filter(x => x.eventId === ev._id).map(x => x.memberId).filter(Boolean));
  for (const n of new Set(names)) {
    const hit = mine.filter(e => t(e.playerName) === n);
    if (!hit.length) { counts.notThere++; continue; }
    if (hit.length > 1) { counts.twoRows++; continue; }
    if (used(hit[0]) || (hit[0].memberId && played.has(hit[0].memberId))) { counts.used++; continue; }
    ids.push(hit[0]._id); counts.toRemove++;
  }
  return { ids, counts, error: '' };
}

/** Pure plan for unlink: the ids of the lines whose guess points at that one member. */
export function planUnlink(json, live) {
  const want = ((json.rosterFix || {}).unlink || []).map(u => ({ row: t(u && u.row), member: t(u && u.member).toLowerCase() })).filter(u => u.row && u.member), ids = [];
  const counts = { asked: want.length, toUnlink: 0, notThere: 0, refused: 0 }, org = t(json && json.orgId), ev = live.event;
  if (!org || /^sterling-/.test(org)) return { ids, counts, error: 'needs the client\'s own group; an MGA event is never changed here' };
  if (!ev) return { ids, counts, error: 'the event is not on the site', missing: true };
  if (ev._id !== json.eventId || ev.organizationId !== org) return { ids, counts, error: 'the event does not belong to that group' };
  for (const u of want) {
    const who = (live.members || []).filter(m => (t(m.firstName) + ' ' + t(m.lastName)).toLowerCase() === u.member).map(m => m._id);
    const hit = (live.entries || []).filter(e => e.eventId === ev._id && t(e.playerName) === u.row && e.suggestedMemberId && who.includes(e.suggestedMemberId));
    if (!hit.length) { counts.notThere++; continue; }
    if (hit.length > 1 || hit[0].memberId) { counts.refused++; continue; } // a confirmed sign-up is his own: never here
    ids.push(hit[0]._id); counts.toUnlink++;
  }
  return { ids, counts, error: '' };
}

export async function runRosterFix({ json, req, dry, now, tag }) {
  const lines = []; let done = 0, failed = 0;
  const end = json && json.until ? new Date(json.until) : null;
  if (!end || isNaN(end) || (now || new Date()) >= end) { lines.push('same ' + tag + ': ' + (end && !isNaN(end) ? 'roster fix ended ' + end.toISOString().slice(0, 10) : 'a roster fix needs an until date') + ': left alone'); return { lines, done, failed }; }
  const query = async (coll, filter) => {
    const out = [];
    for (let offset = 0; ; offset += 1000) {
      const r = await req('POST', API + '/query', { dataCollectionId: coll, query: { filter, paging: { limit: 1000, offset } }, consistentRead: true });
      const items = ((r && r.dataItems) || []).map(i => i.data);
      out.push(...items); if (items.length < 1000) return out;
    }
  };
  if (Array.isArray((json.rosterFix || {}).unlink)) {
    let p;
    try {
      const [events, entries, members] = await Promise.all([query('Events', { _id: { $eq: json.eventId } }), query('Entries', { eventId: { $eq: json.eventId } }), query('Members', { organizationId: { $eq: 'sterling-mga' } })]);
      p = planUnlink(json, { event: events[0], entries, members });
    } catch (e) { return { lines: ['FAIL ' + tag + ': could not read the live rows (' + t(e.message || e).slice(0, 120) + ')'], done, failed: 1 }; }
    if (p.missing) return { lines: ['skip ' + tag + ': the event is not on the site: left alone'], done, failed };
    if (p.error || p.counts.refused) return { lines: ['FAIL ' + tag + ': ' + (p.error || 'a line was refused (a confirmed sign-up, or two lines): look at it first')], done, failed: 1 };
    if (!p.ids.length) return { lines: ['same ' + tag + ': no guess to take off'], done, failed };
    if (dry) return { lines: ['would unlink ' + tag + ': Entries ' + p.ids.length + ' rows'], done, failed };
    for (const id of p.ids) {
      const patch = { dataItemId: id, fieldModifications: [{ fieldPath: 'suggestedMemberId', action: 'SET_FIELD', setFieldOptions: { value: '' } }] };
      try { await req('PATCH', API + '/' + encodeURIComponent(id), { dataCollectionId: 'Entries', patch }); done++; }
      catch (e) { failed++; lines.push('FAIL ' + tag + ': an Entries row (' + t(e.message || e).slice(0, 60) + ')'); }
    }
    lines.push('unlinked ' + tag + ': Entries ' + done + ' rows');
    return { lines, done, failed };
  }
  let plan;
  try {
    const of = { eventId: { $eq: json.eventId } };
    const [events, entries, scores, results] = await Promise.all([query('Events', { _id: { $eq: json.eventId } }), query('Entries', of), query('Scores', of), query('Results', of)]);
    plan = planRosterFix(json, { event: events[0], entries, scores, results });
  } catch (e) { return { lines: ['FAIL ' + tag + ': could not read the live rows (' + t(e.message || e).slice(0, 120) + ')'], done, failed: 1 }; }
  const c = plan.counts;
  if (plan.missing) return { lines: ['skip ' + tag + ': the event is not on the site: left alone'], done, failed };
  if (plan.error) return { lines: ['FAIL ' + tag + ': ' + plan.error], done, failed: 1 };
  lines.push('note ' + tag + ': ' + c.asked + ' to take off: ' + c.toRemove + ' to do, ' + c.notThere + ' not there (or done), ' + c.twoRows + ' on two rows, ' + c.used + ' in use (refused)');
  if (c.twoRows || c.used) { failed++; lines.push('FAIL ' + tag + ': a name was refused: look at the row first'); }
  if (!plan.ids.length) { if (!failed) lines.push('same ' + tag + ': nothing to take off'); return { lines, done, failed }; }
  if (dry) { lines.push('would remove ' + tag + ': Entries ' + plan.ids.length + ' rows'); return { lines, done, failed }; }
  for (const id of plan.ids) {
    try { await req('DELETE', API + '/' + encodeURIComponent(id) + '?dataCollectionId=Entries'); done++; }
    catch (e) { failed++; lines.push('FAIL ' + tag + ': an Entries row (' + t(e.message || e).slice(0, 60) + ')'); }
  }
  lines.push('removed ' + tag + ': Entries ' + done + ' rows');
  return { lines, done, failed };
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) console.log('Run through scripts/data-sync.mjs.');
