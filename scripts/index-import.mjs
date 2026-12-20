// Repo-to-Wix: a GHIN Handicap Index list for a club's roster, run from the repo (Kevin, Dec 20 2026: "here are the latest
// GHIN HCI's for the 234 MGA members"). Same row as the /board pro shop CSV import (backend/mga.web.js importIndexes) and the
// GHIN sync (backend/handicapSync.js pullOne): one NEW Handicaps row per member, asOf the list's date, carrying the member's
// MGA Tournament Handicap, scores used and board adjustment over from his latest row, so the site's lookups (MGA Competition
// Handicap per tee, Course Handicap per tee) and the hourly entry refresh use the new index. Never edits or deletes a row.
//
// This repo is PUBLIC: the data file holds names and indexes only, never GHIN numbers (half of each member's log-in). The
// names are the roster's own (Members lastName / firstName), matched by the person who made the file against GHIN numbers.
// Here a name matches an ACTIVE roster row of the organization by last name (before any comma, letters only, any case) and
// first name (letters only, any case); a name that matches no row or more than one is left out and counted, never guessed.
//
// Data file: { indexes: { organizationId, asOf, source, players: [{ name: 'Last, First', index }] }, until }
// Run by scripts/data-sync.mjs, only until `until`. Logs counts only, never names or numbers.
import { pathToFileURL } from 'url';

const API = 'https://www.wixapis.com/wix-data/v2/items';
const D = (x) => (x && x.$date ? new Date(x.$date) : x == null ? null : new Date(x));
const letters = (s) => String(s || '').toLowerCase().replace(/[^a-z]/g, '');
/** 'Demko, II' -> 'demko'; 'OCallaghan' -> 'ocallaghan'. */
export const lastKey = (s) => letters(String(s || '').split(',')[0]);
/** The roster key of a name written 'Last, First' (the last part after the LAST comma is the first name: 'Demko, II, Rick'). */
export function nameKey(name) {
  const s = String(name || ''), i = s.lastIndexOf(',');
  if (i < 0) return null;
  const last = lastKey(s.slice(0, i)), first = letters(s.slice(i + 1));
  return last && first ? last + '|' + first : null;
}
const memberKey = (m) => (lastKey(m.lastName) && letters(m.firstName) ? lastKey(m.lastName) + '|' + letters(m.firstName) : null);
/** An index as a number: plus indexes are negative on the site (-1.5 = +1.5); "+1.5" text is read the same way. */
export function indexNumber(v) {
  if (typeof v === 'number') return Number.isFinite(v) && v >= -10 && v <= 54 ? v : null;
  const s = String(v == null ? '' : v).trim().replace(/\u2212/g, '-');
  if (/^\+\d+(\.\d+)?$/.test(s)) return -Number(s.slice(1));
  if (!/^-?\d+(\.\d+)?$/.test(s)) return null;
  const n = Number(s); return n >= -10 && n <= 54 ? n : null;
}
const sameDay = (a, b) => a && b && a.toISOString().slice(0, 10) === b.toISOString().slice(0, 10);

/** Pure plan. live = { members, hcps } of the organization. Returns { inserts: [{ memberId, data }], counts }. */
export function planIndexes(json, live) {
  const cfg = (json && json.indexes) || {};
  const org = cfg.organizationId || 'sterling-mga', asOf = new Date(cfg.asOf), source = String(cfg.source || 'GHIN list from the repo');
  const counts = { players: 0, matched: 0, noName: 0, notOnRoster: 0, twoOnRoster: 0, badIndex: 0, alreadyIn: 0, toAdd: 0, changed: 0, sameIndex: 0, first: 0 };
  if (isNaN(asOf)) return { inserts: [], counts, error: 'indexes.asOf is not a date' };
  const byKey = new Map();
  for (const m of live.members) {
    if (m.organizationId && m.organizationId !== org) continue;
    if (m.active === false) continue;
    const k = memberKey(m); if (!k) continue;
    if (!byKey.has(k)) byKey.set(k, []); byKey.get(k).push(m);
  }
  const latest = new Map();
  for (const h of [...live.hcps].sort((a, b) => (D(b.asOf) || 0) - (D(a.asOf) || 0))) if (!latest.has(h.memberId)) latest.set(h.memberId, h);
  const rowsBy = new Map(); for (const h of live.hcps) { if (!rowsBy.has(h.memberId)) rowsBy.set(h.memberId, []); rowsBy.get(h.memberId).push(h); }
  const inserts = [], done = new Set();
  for (const p of cfg.players || []) {
    counts.players++;
    const k = nameKey(p && p.name); if (!k) { counts.noName++; continue; }
    const hits = byKey.get(k) || [];
    if (!hits.length) { counts.notOnRoster++; continue; }
    if (hits.length > 1) { counts.twoOnRoster++; continue; }
    const m = hits[0], idx = indexNumber(p.index);
    if (idx === null) { counts.badIndex++; continue; }
    if (done.has(m._id)) { counts.twoOnRoster++; continue; }
    done.add(m._id); counts.matched++;
    const h = latest.get(m._id) || null;
    // already loaded (any run before), or the site has a newer index than the list (GHIN sync / a later list): leave it
    if ((rowsBy.get(m._id) || []).some(r => sameDay(D(r.asOf), asOf) && Number(r.index) === idx) || (h && D(h.asOf) > asOf && !sameDay(D(h.asOf), asOf))) { counts.alreadyIn++; continue; }
    if (!h) counts.first++; else if (Number(h.index) === idx) counts.sameIndex++; else counts.changed++;
    inserts.push({ memberId: m._id, data: {
      organizationId: org, memberId: m._id, index: idx, asOf: { $date: asOf.toISOString() }, source,
      competitionHandicap: h && h.competitionHandicap != null ? h.competitionHandicap : null,
      competitionScoresUsed: h && Array.isArray(h.competitionScoresUsed) ? h.competitionScoresUsed : [],
      ...(h && h.competitionAsOf ? { competitionAsOf: h.competitionAsOf } : {}), ...(h && h.competitionRule ? { competitionRule: h.competitionRule } : {}),
      adjustment: h ? Number(h.adjustment) || 0 : 0, adjustmentNote: h && h.adjustmentNote ? h.adjustmentNote : null,
    } });
  }
  counts.toAdd = inserts.length;
  return { inserts, counts };
}

export async function runIndexes({ json, req, dry, now, tag }) {
  const lines = []; let done = 0, failed = 0;
  const end = json && json.until ? new Date(json.until) : null;
  if (!end || isNaN(end) || (now || new Date()) >= end) { lines.push('same ' + tag + ': ' + (end && !isNaN(end) ? 'index list ended ' + end.toISOString().slice(0, 10) : 'index list needs an until date') + ': left alone'); return { lines, done, failed }; }
  const org = (json.indexes && json.indexes.organizationId) || 'sterling-mga';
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
    const [members, hcps] = await Promise.all([query('Members', { organizationId: { $eq: org } }), query('Handicaps', { organizationId: { $eq: org } })]);
    plan = planIndexes(json, { members, hcps });
  } catch (e) { failed++; lines.push('FAIL ' + tag + ': could not read the live rows (' + String(e.message || e).slice(0, 120) + ')'); return { lines, done, failed }; }
  if (plan.error) { failed++; lines.push('FAIL ' + tag + ': ' + plan.error); return { lines, done, failed }; }
  const c = plan.counts;
  lines.push('note ' + tag + ': ' + c.players + ' names, ' + c.matched + ' on the roster (' + c.changed + ' new index, ' + c.sameIndex + ' same index, ' + c.first + ' first index, ' + c.alreadyIn + ' already in or newer on the site); left out: ' + c.notOnRoster + ' not on the roster, ' + c.twoOnRoster + ' more than one roster match, ' + c.badIndex + ' no index, ' + c.noName + ' no name');
  if (c.twoOnRoster) { failed++; lines.push('FAIL ' + tag + ': ' + c.twoOnRoster + ' name(s) match more than one roster row: fix the file'); }
  if (!plan.inserts.length) { lines.push('same ' + tag + ': the site already has this list'); return { lines, done, failed }; }
  if (dry) { lines.push('would add ' + tag + ': Handicaps ' + plan.inserts.length + ' rows'); return { lines, done, failed }; }
  for (const ins of plan.inserts) {
    try { await req('POST', API, { dataCollectionId: 'Handicaps', dataItem: { data: ins.data } }); done++; }
    catch (e) { failed++; if (failed <= 3) lines.push('FAIL ' + tag + ': a Handicaps row (' + String(e.message || e).slice(0, 100) + ')'); }
  }
  lines.push('added ' + tag + ': Handicaps ' + done + ' rows' + (failed ? ', ' + failed + ' failed' : ''));
  return { lines, done, failed };
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) console.log('Run through scripts/data-sync.mjs.');
