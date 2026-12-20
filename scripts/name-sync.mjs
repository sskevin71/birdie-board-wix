// Repo-to-Wix: roster name fixes for a club (Kevin, Dec 20 2026: "ensure that the MGA names match the GHIN names").
// Each fix names the roster row by the name it has on the site now (`from`) and gives the name it should have (`to`).
// A fix is made only when exactly one ACTIVE row of the organization has exactly that first and last name, so a name an
// admin has already changed on the site is never pushed back, and a second run does nothing. The member's sign-up rows
// (Entries) that still carry his old name ("Last, First") get the new one, so pairings and leaderboards read the same.
//
// This repo is PUBLIC: the data file holds names only, never GHIN numbers, row ids (they hold GHIN numbers), emails or phones.
// Log-in is last name + GHIN with suffixes and punctuation ignored, so a fix that changes the log-in last name
// (backend/clubList.js lastKey) is refused here and counted: those wait for Kevin's word.
//
// Data file: { renames: { organizationId, players: [{ from: { firstName, lastName }, to: { firstName, lastName } }] }, until }
// Run by scripts/data-sync.mjs, only until `until`. Logs counts only, never names.
import { pathToFileURL } from 'url';

const API = 'https://www.wixapis.com/wix-data/v2/items';
const t = (s) => String(s == null ? '' : s).trim();
/** The log-in key of a last name: the site's own rule (src/backend/clubList.js lastKey). */
const _strip = s => String(s == null ? '' : s).replace(/\([^)]*\)/g, ' ').replace(/"[^"]*"/g, ' ');
export const loginKey = l => _strip(l).split(',')[0].toLowerCase().replace(/[^a-z ]/g, '').trim().replace(/\s+(jr|sr|ii|iii|iv)$/, '').replace(/ /g, '');
export const lastFirst = (m) => `${t(m.lastName)}, ${t(m.firstName)}`;

/** Pure plan. live = { members, entries } (entries of the matched members). Returns { members: [{ id, set }], entries: [{ id, set }], counts }. */
export function planRenames(json, live) {
  const cfg = (json && json.renames) || {};
  const org = cfg.organizationId || 'sterling-mga';
  const counts = { fixes: 0, toChange: 0, alreadyDone: 0, notFound: 0, twoRows: 0, loginChange: 0, bad: 0, entries: 0 };
  const act = (live.members || []).filter(m => (!m.organizationId || m.organizationId === org) && m.active !== false);
  const out = { members: [], entries: [], counts };
  for (const p of cfg.players || []) {
    counts.fixes++;
    const f = p && p.from, to = p && p.to;
    if (!f || !to || !t(f.lastName) || !t(f.firstName) || !t(to.lastName) || !t(to.firstName)) { counts.bad++; continue; }
    if (loginKey(f.lastName) !== loginKey(to.lastName)) { counts.loginChange++; continue; }
    const is = (m, n) => t(m.firstName) === t(n.firstName) && t(m.lastName) === t(n.lastName);
    const hits = act.filter(m => is(m, f));
    if (!hits.length) { if (act.some(m => is(m, to))) counts.alreadyDone++; else counts.notFound++; continue; }
    if (hits.length > 1) { counts.twoRows++; continue; }
    const m = hits[0], set = {};
    if (t(m.firstName) !== t(to.firstName)) set.firstName = t(to.firstName);
    if (t(m.lastName) !== t(to.lastName)) set.lastName = t(to.lastName);
    out.members.push({ id: m._id, set }); counts.toChange++;
    const oldLF = lastFirst(m), newLF = lastFirst({ firstName: to.firstName, lastName: to.lastName });
    for (const e of (live.entries || [])) if (e.memberId === m._id && t(e.playerName) === oldLF) { out.entries.push({ id: e._id, set: { playerName: newLF } }); counts.entries++; }
  }
  return out;
}

export async function runRenames({ json, req, dry, now, tag }) {
  const lines = []; let done = 0, failed = 0;
  const end = json && json.until ? new Date(json.until) : null;
  if (!end || isNaN(end) || (now || new Date()) >= end) { lines.push('same ' + tag + ': ' + (end && !isNaN(end) ? 'name fixes ended ' + end.toISOString().slice(0, 10) : 'name fixes need an until date') + ': left alone'); return { lines, done, failed }; }
  const org = (json.renames && json.renames.organizationId) || 'sterling-mga';
  const query = async (coll, filter) => {
    const out = []; let offset = 0;
    for (;;) {
      const r = await req('POST', API + '/query', { dataCollectionId: coll, query: { filter: filter || {}, paging: { limit: 1000, offset } }, consistentRead: true });
      const items = ((r && r.dataItems) || []).map(i => i.data);
      out.push(...items); if (items.length < 1000) break; offset += 1000;
    }
    return out;
  };
  let plan;
  try {
    const members = await query('Members', { organizationId: { $eq: org } });
    const first = planRenames(json, { members, entries: [] });
    const ids = first.members.map(m => m.id);
    const entries = ids.length ? await query('Entries', { memberId: { $in: ids } }) : [];
    plan = planRenames(json, { members, entries });
  } catch (e) { failed++; lines.push('FAIL ' + tag + ': could not read the live rows (' + String(e.message || e).slice(0, 120) + ')'); return { lines, done, failed }; }
  const c = plan.counts;
  lines.push('note ' + tag + ': ' + c.fixes + ' name fixes: ' + c.toChange + ' to make, ' + c.alreadyDone + ' already made, ' + c.notFound + ' not on the roster, ' + c.loginChange + ' would change a log-in (refused), ' + c.twoRows + ' on two rows, ' + c.bad + ' unreadable; ' + c.entries + ' sign-up rows carry an old name');
  if (c.twoRows || c.bad || c.loginChange) { failed++; lines.push('FAIL ' + tag + ': fix the file (two rows, unreadable or log-in changing entries)'); }
  const todo = plan.members.map(m => ['Members', m]).concat(plan.entries.map(e => ['Entries', e]));
  if (!todo.length) { lines.push('same ' + tag + ': the site already has these names'); return { lines, done, failed }; }
  if (dry) { lines.push('would change ' + tag + ': Members ' + plan.members.length + ' rows, Entries ' + plan.entries.length + ' rows'); return { lines, done, failed }; }
  for (const [coll, p] of todo) {
    const keys = Object.keys(p.set); if (!keys.length) continue;
    const body = { dataCollectionId: coll, patch: { dataItemId: p.id, fieldModifications: keys.map(k => ({ fieldPath: k, action: 'SET_FIELD', setFieldOptions: { value: p.set[k] } })) } };
    try { await req('PATCH', API + '/' + encodeURIComponent(p.id), body); done++; }
    catch (e) { failed++; if (failed <= 3) lines.push('FAIL ' + tag + ': a ' + coll + ' row (' + String(e.message || e).slice(0, 100) + ')'); }
  }
  lines.push('changed ' + tag + ': ' + done + ' rows (Members ' + plan.members.length + ', Entries ' + plan.entries.length + ')' + (failed ? ', ' + failed + ' failed' : ''));
  return { lines, done, failed };
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) console.log('Run through scripts/data-sync.mjs.');
