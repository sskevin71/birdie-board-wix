// Repo-to-Wix data sync (Kevin, Dec 8 2026, item 8: "build the small sync step in the Publish site workflow ... then stop
// hand-writing rows"). Runs after every publish (and by hand with dry_run). Reads the repo's data files and fills ONLY
// EMPTY fields of the matching live CMS rows; it never overwrites what an admin entered on the site, never adds a row
// and never deletes anything. Logs field names only (this repo and its Action logs are public), never values.
//   data/<client>/*.json with { eventId, row }  -> Events row eventId: each top-level field of row that is empty on the site
//   data/<client>/*.json with { eventId, set, until, from } -> Events row eventId: each field of set (only the SETTABLE ones)
//                                                that differs on the site, only from the date `from` (if given) until `until`.
//                                                from "signupOpens" + untilDays N: from the event's own sign-up open time on the
//                                                site, for N days (Kevin, Dec 15 2026: events open on their date). This is the one way
//                                                the repo switches a value an admin already saved (Kevin, Dec 15 2026: "all
//                                                changes do go through the repo"). After `until` the file does nothing, so
//                                                an admin's later change on /board is never undone by a publish.
//   data/<client>/*.json with { eventId, rules: { field: { was, is } }, until } -> Events row eventId: an event's rules (RULE_FIELDS only,
//                                                details.<key> for the rules sheet), each one only while the site still has `was`, so a change
//                                                the board made since is kept (Kevin, Dec 29 2026: the 2027 rules match the 2026 set-ups).
//                                                with record: { by, where, title, organizationId, changes }: also a line in the event's change record.
//   data/<client>/*.json with { pointsTable, organizationId, places: { was, is }, until } -> PointsTables row: the points each place earns,
//                                                only while the site still has `was` (Kevin, Jan 1 2027: 10, 7, 5, 3 in every two-man event too).
//   data/<client>/*.json with { eventId, until, field } -> an event's field and team scores as played (scripts/field-sync.mjs;
//                                                Kevin, Dec 15 2026), only until `until`. Logs collection and field names only.
//   data/<client>/*.json with { recalc: 'mga-tournament-handicaps', asOf, until } -> the /board MGA Tournament Handicap recalculation
//                                                (scripts/hcp-recalc.mjs; Kevin, Dec 15 2026), only until `until`. Logs counts only.
//   data/<client>/*.json with { orgId, orgSet, from, until } -> Organizations row orgId: each ORG_SETTABLE setting in orgSet
//                                                (settings.<name>) that differs on the site, only from `from` until `until`
//                                                (Kevin, Dec 15 2026: test mode off on Dec 16 in the morning). Hourly run too.
//   data/<client>/*.json with { eventId, testEvent, until, sim, remove } -> a board test event: adds the event and its made-up test
//                                                players, scores a day for them, or removes it all (scripts/test-event.mjs; Kevin, Dec 17 2026).
//   data/<client>/*.json with { eventId, until, pastScores } -> past results from the clubhouse board: each player's rounds as
//                                                individual Scores rows, the Results row's empty totals, closest-to-the-pin rows
//                                                (scripts/past-scores.mjs; Kevin, Dec 18 2026), only until `until`.
//   data/<client>/*.json with { indexes: { organizationId, asOf, source, players }, until } -> GHIN Handicap Indexes for the
//                                                roster: a new Handicaps row per member whose index is not in yet (scripts/index-import.mjs;
//                                                Kevin, Dec 20 2026), names and indexes only, only until `until`. Logs counts only.
//   data/<client>/*.json with { renames: { organizationId, players: [{ from, to }] }, until } -> roster name fixes (scripts/name-sync.mjs;
//                                                Kevin, Dec 20 2026: MGA names match GHIN): only while the site still has the old name,
//                                                never one that changes a log-in last name; the member's Entries playerName follows. Names only.
//   data/<client>/*.json with { myEvents: { organizationId, players: [{ firstName, lastName, on, groups }] }, until } -> the My Events
//                                                setting on those members' roster rows (scripts/my-events.mjs; Kevin, Dec 31 2026).
//   data/<client>/*.json with { scoreFixes: { organizationId, scores, moves, tees }, until } -> corrections to stored handicap scores
//                                                (scripts/score-fix.mjs; Kevin, Dec 29 2026), each only while the row still holds the wrong
//                                                value, only until `until`. Logs counts only.
//   data/<client>/*.json with { eventId, orgId, rosterFix: { remove: ['Last, First'] }, until } -> takes a player off a client's event
//                                                roster he was put on by mistake (scripts/roster-fix.mjs; Kevin, Dec 30 2026): that one unused
//                                                Entries row, never a Sterling MGA event, only until `until`. Logs counts only.
//   data/sbs/hfd-2027-packet.json                -> Events row (desk packet, backend/deskSync.js mergeHfd rules)
//   data/sbs/brand.json                          -> Organizations row signature-brand-strategies (mergeBrand rules)
// usage: WIX_API_KEY=... node scripts/data-sync.mjs [--dry] [--switches]   (--switches: only the dated set files, for the hourly run)
import fs from 'fs'; import path from 'path'; import { runField } from './field-sync.mjs'; import { runMyEvents } from './my-events.mjs'; import { runRecalc } from './hcp-recalc.mjs'; import { runTestEvent } from './test-event.mjs'; import { runPast } from './past-scores.mjs'; import { runIndexes } from './index-import.mjs'; import { runRenames } from './name-sync.mjs'; import { runFixes } from './score-fix.mjs'; import { runRosterFix } from './roster-fix.mjs'; import { fileURLToPath, pathToFileURL } from 'url';

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(here, '..');
export const SITE_ID = 'd4c74191-75fd-4a99-9b0f-b807d3e5c836'; // My Site 3 (BUILD-AGENT.md)
const API = 'https://www.wixapis.com/wix-data/v2/items/';
const SYSTEM = new Set(['_id', '_owner', '_createdDate', '_updatedDate', 'id']);
/** Event fields a data file may switch with `set` (Kevin, Dec 15 2026: Jan 9 Pinehurst sign-up on through the repo). */
// countsForPOY: Kevin, Dec 18 2026: "practice events do not count toward money list and player of the year" (true/false only).
export const SETTABLE = new Set(['onlineSignup', 'status', 'guestsAllowed', 'countsForPOY']);
const STATUS = new Set(['draft', 'open', 'closed', 'complete']);
/** Organization settings a dated data file may switch with `orgSet` (settings.<name>, true/false only). */
export const ORG_SETTABLE = new Set(['testMode']);

/** Event rules a data file may correct with `rules`: the ones on the rules sheet, and nothing else on the event. */
export const RULE_FIELDS = new Set(['fieldLimit', 'deadline', 'teeRule', 'format', 'minDrives', 'entryFee', 'handicapAllowance', 'participationPoints', 'pointsTable',
  ...['localRules', 'customRules', 'rulesCommittee', 'formatNotes', 'sideGames', 'teeSelection', 'teeBase', 'teeOptions', 'teesOffered', 'skins', 'skinsBuyIn', 'skinsEntry', 'payoutSplit',
    'teamHcpMethod', 'flighted', 'grossPrizes', 'netPrizes', 'moneyPlaces', 'poyPlaces', 'tieRule'].map(k => 'details.' + k),
  'gameSettings.tripKind']); // a golf trip's guys or couples choice (Kevin, Dec 31 2026: the Cox Classic is "all guys only"); nothing else in gameSettings
const canon = v => { if (v === undefined || v === '') return 'null'; if (v && v.$date) v = v.$date; if (typeof v === 'string' && /^\d{4}-\d\d-\d\dT/.test(v)) return JSON.stringify(new Date(v).toISOString());
  if (Array.isArray(v)) return '[' + v.map(canon).join() + ']'; return v && typeof v === 'object' ? '{' + Object.keys(v).sort().map(k => k + ':' + canon(v[k])).join() + '}' : JSON.stringify(v); };
/** The rules to write: { field: value } where the live row still has `was`. A rule the board changed since is named in notes and left alone. */
export function ruleFields(live, rules, until, now) {
  const out = {}, notes = [];
  if (!until || isNaN(new Date(until))) return { out, notes: ['no until date: nothing changed'] };
  if (new Date(now || Date.now()) >= new Date(until)) return { out, notes: ['past its until date'] };
  for (const k of Object.keys(rules || {})) {
    const x = rules[k];
    if (!RULE_FIELDS.has(k) || !x || typeof x !== 'object' || !('is' in x) || !('was' in x)) { notes.push(k + ' cannot be set from the repo'); continue; }
    const cur = k.split('.').reduce((a, b) => (a == null ? undefined : a[b]), live);
    if (canon(cur) === canon(x.is)) continue;
    if (canon(cur) !== canon(x.was)) { notes.push(k + ' was changed on the site: left alone'); continue; }
    out[k] = x.is;
  }
  return { out, notes };
}

/** Fields of `set` to write: settable, a valid value, different on the site, and only before `until`. */
export function switchFields(live, set, until, now, from) {
  const out = {}, notes = [];
  const end = until ? new Date(until) : null, start = from ? new Date(from) : null;
  now = now || new Date();
  if (!end || isNaN(end)) return { out, notes: ['set needs an until date: left alone'] };
  if (start && isNaN(start)) return { out, notes: ['set has a from date the sync cannot read: left alone'] };
  if (now >= end) return { out, notes: ['set ended ' + end.toISOString().slice(0, 10) + ': left alone'] };
  if (start && now < start) return { out, notes: ['set starts ' + start.toISOString().slice(0, 16).replace('T', ' ') + ' UTC: left alone'] };
  for (const k of Object.keys(set || {})) {
    const v = set[k];
    if (!SETTABLE.has(k)) { notes.push(k + ' cannot be set from the repo'); continue; }
    if (k === 'status' ? !STATUS.has(v) : typeof v !== 'boolean') { notes.push(k + ' has a value the site does not take'); continue; }
    if ((live || {})[k] !== v) out[k] = v;
  }
  return { out, notes };
}

export const isEmpty = v => v == null || (typeof v === 'string' && !v.trim()) || (Array.isArray(v) && !v.length) || (typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length);

/** Fields of the repo row that are empty on the live row: { field: value } (top level only; system fields never). */
export function fillEmpty(live, row) {
  const out = {};
  for (const k of Object.keys(row || {})) {
    if (SYSTEM.has(k) || k.startsWith('_')) continue;
    if (isEmpty(row[k])) continue;
    if (isEmpty((live || {})[k])) out[k] = row[k];
  }
  return out;
}

/** The plan for one data file: [{ collection, id, set: { field: value }, notes: [] }] given the live rows. */
export async function planFile(file, json, getLive, now, switchesOnly) {
  const base = path.basename(file);
  if (!switchesOnly && json && json.eventId && json.rules && typeof json.rules === 'object') {
    const live = await getLive('Events', json.eventId);
    if (!live) return [{ collection: 'Events', id: json.eventId, missing: true, set: {}, notes: ['not on the site: left alone'] }];
    const f = ruleFields(live, json.rules, json.until, now);
    return [{ collection: 'Events', id: json.eventId, set: f.out, notes: f.notes, record: json.record }];
  }
  if (!switchesOnly && json && json.pointsTable && json.places && typeof json.places === 'object') { // the points each place earns in one points table (Kevin, Jan 1 2027)
    const live = await getLive('PointsTables', json.pointsTable), id = json.pointsTable;
    if (!live || live.organizationId !== json.organizationId) return [{ collection: 'PointsTables', id, missing: true, set: {}, notes: ['not on the site: left alone'] }];
    const open = json.until && new Date(now || Date.now()) < new Date(json.until), cur = canon(live.places);
    if (!open || cur === canon(json.places.is)) return [{ collection: 'PointsTables', id, set: {}, notes: open ? [] : ['past its until date'] }];
    return [{ collection: 'PointsTables', id, set: cur === canon(json.places.was) ? { places: json.places.is } : {}, notes: cur === canon(json.places.was) ? [] : ['places was changed on the site: left alone'] }];
  }
  const hasRow = !switchesOnly && json && json.row && typeof json.row === 'object', hasSet = json && json.set && typeof json.set === 'object';
  if (json && json.eventId && (hasRow || hasSet)) {
    const live = await getLive('Events', json.eventId);
    if (!live) return [{ collection: 'Events', id: json.eventId, missing: true, set: {}, notes: ['not on the site: left alone (the sync never adds rows)'] }];
    const set = hasRow ? fillEmpty(live, json.row) : {}, notes = [];
    if (hasSet) {
      // from "signupOpens": the event's own sign-up open time on the site, so a date the board moves is followed;
      // untilDays: how long after that the switch may still act (a missed hourly run is caught by the next one).
      let from = json.from, until = json.until;
      if (from === 'signupOpens') { const so = live.signupOpens && (live.signupOpens.$date || live.signupOpens); from = so || null; if (!so) notes.push('no sign-up open date on the site'); }
      if (from && !until && Number(json.untilDays) > 0) until = new Date(new Date(from).getTime() + Number(json.untilDays) * 864e5).toISOString();
      const sw = (json.from === 'signupOpens' && !from) ? { out: {}, notes: [] } : switchFields(live, json.set, until, now, from);
      Object.assign(set, sw.out); notes.push(...sw.notes);
    }
    return [{ collection: 'Events', id: json.eventId, set, notes }];
  }
  if (json && json.orgId && json.orgSet && typeof json.orgSet === 'object') {
    const live = await getLive('Organizations', json.orgId);
    if (!live) return [{ collection: 'Organizations', id: json.orgId, missing: true, set: {}, notes: ['not on the site: left alone'] }];
    const ls = live.settings || {}, cur = {}, want = {}, notes = [];
    for (const k of Object.keys(json.orgSet)) {
      if (!ORG_SETTABLE.has(k)) { notes.push(k + ' cannot be set from the repo'); continue; }
      if (typeof json.orgSet[k] !== 'boolean') { notes.push(k + ' has a value the site does not take'); continue; }
      want[k] = json.orgSet[k]; cur[k] = ls[k];
    }
    // switchFields checks the dates; its SETTABLE list is for events, so compare here and only borrow the date rules
    const dates = switchFields({ status: 'x' }, { status: 'open' }, json.until, now, json.from);
    const set = {};
    if (Object.keys(dates.out).length) for (const k of Object.keys(want)) { if (cur[k] !== want[k]) set['settings.' + k] = want[k]; }
    return [{ collection: 'Organizations', id: json.orgId, set, notes: notes.concat(dates.notes) }];
  }
  if (switchesOnly) return [];
  if (base === 'hfd-2027-packet.json' && json && json.eventId) {
    const { mergeHfd } = await import(pathToFileURL(path.join(ROOT, 'src/backend/deskSync.js')).href);
    const live = await getLive('Events', json.eventId);
    if (!live) return [{ collection: 'Events', id: json.eventId, missing: true, set: {}, notes: ['not on the site'] }];
    const m = mergeHfd(live, json);
    const set = { ...m.eventPatch };
    // only the charity keys the merge filled (empty on the site before), each as its own nested field: nothing else is rewritten
    const lc = ((live.gameSettings || {}).charity) || {}, mc = (m.gameSettings || {}).charity || {};
    for (const k of Object.keys(mc)) if (!isEmpty(mc[k]) && (isEmpty(lc[k]) || (k === 'tiers' && m.changes.some(c => /^charity\.tiers/.test(c))))) set['gameSettings.charity.' + k] = mc[k];
    return [{ collection: 'Events', id: json.eventId, set, notes: m.changes.map(c => c.split(':')[0]).concat(m.notes.map(n => n.split(':')[0])) }];
  }
  if (base === 'brand.json' && path.basename(path.dirname(file)) === 'sbs') {
    const { mergeBrand } = await import(pathToFileURL(path.join(ROOT, 'src/backend/deskSync.js')).href);
    const live = await getLive('Organizations', 'signature-brand-strategies');
    if (!live) return [{ collection: 'Organizations', id: 'signature-brand-strategies', missing: true, set: {}, notes: ['not on the site'] }];
    const m = mergeBrand(live, json);
    const set = { ...m.patch }; // the tagline as its own nested field, never the whole settings object
    if (set.settings) { set['settings.home.tagline'] = ((set.settings || {}).home || {}).tagline; delete set.settings; }
    return [{ collection: 'Organizations', id: 'signature-brand-strategies', set, notes: [] }];
  }
  return [];
}

export function dataFiles(dir) {
  const out = [];
  for (const client of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!client.isDirectory()) continue;
    for (const f of fs.readdirSync(path.join(dir, client.name), { withFileTypes: true })) if (f.isFile() && f.name.endsWith('.json')) out.push(path.join(dir, client.name, f.name));
  }
  return out.sort();
}

/** Runs the sync. req(method, url, body) -> json. Returns { lines, filled, failed }. */
/** One line in an event's change record, the same row src/backend/setupLog.js writes when the form is saved. */
export function recordRow(eventId, r, now) {
  const at = new Date(now || Date.now()).toISOString(), id = `bbsEventLog~${eventId}~${at.replace(/\D/g, '')}-sync`;
  return { dataCollectionId: 'BBSStore', dataItem: { id, data: { _id: id, title: `${r.title || eventId}: set-up change`, path: id.replace(/~/g, '/'), parent: 'bbsEventLog', docId: String(eventId), scope: String(eventId), updatedBy: r.by || '',
    data: { at, by: r.by || '', where: r.where || '', made: false, title: r.title || '', organizationId: r.organizationId || '', changes: r.changes || [] } } } };
}
export async function run({ dir, req, dry, now, switchesOnly }) {
  const getLive = async (collection, id) => {
    try { const r = await req('GET', API + encodeURIComponent(id) + '?dataCollectionId=' + encodeURIComponent(collection) + '&consistentRead=true'); return (r && r.dataItem && r.dataItem.data) || null; }
    catch (e) { if (/404|not.?found/i.test(String(e.message || e))) return null; throw e; }
  };
  const lines = []; let filled = 0, failed = 0;
  for (const file of dataFiles(dir)) {
    let json; try { json = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { lines.push('skip ' + path.relative(dir, file) + ': not JSON'); continue; }
    if (!switchesOnly && json && json.recalc === 'mga-tournament-handicaps') { // the /board handicap recalculation, from the repo (scripts/hcp-recalc.mjs)
      const r = await runRecalc({ json, req, dry, now, tag: path.relative(dir, file) });
      lines.push(...r.lines); filled += r.done; failed += r.failed; continue;
    }
    if (!switchesOnly && json && json.indexes && typeof json.indexes === 'object') { // a GHIN index list for the roster (scripts/index-import.mjs; Kevin, Dec 20 2026)
      const r = await runIndexes({ json, req, dry, now, tag: path.relative(dir, file) });
      lines.push(...r.lines); filled += r.done; failed += r.failed; continue;
    }
    if (!switchesOnly && json && json.renames && typeof json.renames === 'object') { // roster name fixes (scripts/name-sync.mjs; Kevin, Dec 20 2026)
      const r = await runRenames({ json, req, dry, now, tag: path.relative(dir, file) });
      lines.push(...r.lines); filled += r.done; failed += r.failed; continue;
    }
    if (!switchesOnly && json && json.myEvents && typeof json.myEvents === 'object') { // My Events for one MGA member (scripts/my-events.mjs; Kevin, Dec 31 2026)
      const r = await runMyEvents({ json, req, dry, now, tag: path.relative(dir, file) });
      lines.push(...r.lines); filled += r.done; failed += r.failed; continue;
    }
    if (!switchesOnly && json && json.scoreFixes && typeof json.scoreFixes === 'object') { // stored handicap score corrections (scripts/score-fix.mjs; Kevin, Dec 29 2026)
      const r = await runFixes({ json, req, dry, now, tag: path.relative(dir, file) });
      lines.push(...r.lines); filled += r.done; failed += r.failed; continue;
    }
    if (!switchesOnly && json && json.eventId && json.rosterFix && typeof json.rosterFix === 'object') { // a player on a client's roster by mistake (scripts/roster-fix.mjs; Kevin, Dec 30 2026)
      const r = await runRosterFix({ json, req, dry, now, tag: path.relative(dir, file) });
      lines.push(...r.lines); filled += r.done; failed += r.failed; continue;
    }
    if (!switchesOnly && json && json.eventId && json.testEvent && typeof json.testEvent === 'object') { // a board test event (scripts/test-event.mjs; Kevin, Dec 17 2026)
      const r = await runTestEvent({ json, req, dry, now, tag: path.relative(dir, file) });
      lines.push(...r.lines); filled += r.done; failed += r.failed; continue;
    }
    if (!switchesOnly && json && json.eventId && json.pastScores && typeof json.pastScores === 'object') { // past results board (scripts/past-scores.mjs)
      const r = await runPast({ json, req, dry, now, tag: path.relative(dir, file) });
      lines.push(...r.lines); filled += r.done; failed += r.failed; continue;
    }
    if (!switchesOnly && json && json.eventId && json.field && typeof json.field === 'object') { // an event's field as played (scripts/field-sync.mjs)
      const r = await runField({ json, req, dry, now, tag: path.relative(dir, file) });
      lines.push(...r.lines); filled += r.done; failed += r.failed; continue;
    }
    let plan;
    try { plan = await planFile(file, json, getLive, now, switchesOnly); } catch (e) { failed++; lines.push('FAIL ' + path.relative(dir, file) + ': could not read the live row (' + String(e.message || e).slice(0, 120) + ')'); continue; }
    for (const p of plan) {
      const keys = Object.keys(p.set);
      const tag = path.relative(dir, file) + ' -> ' + p.collection + ' ' + p.id;
      if (p.missing) { lines.push('skip ' + tag + ': ' + p.notes.join('; ')); continue; }
      if (!keys.length) { lines.push('same ' + tag + ': nothing empty to fill' + (p.notes.length ? ' (' + p.notes.join(', ') + ')' : '')); continue; }
      if (dry) { lines.push('would fill ' + tag + ': ' + keys.join(', ')); continue; }
      const body = { dataCollectionId: p.collection, patch: { dataItemId: p.id, fieldModifications: keys.map(k => ({ fieldPath: k, action: 'SET_FIELD', setFieldOptions: { value: p.set[k] } })) } };
      try { await req('PATCH', API + encodeURIComponent(p.id), body); filled += keys.length; lines.push('filled ' + tag + ': ' + keys.join(', ')); }
      catch (e) { failed++; lines.push('FAIL ' + tag + ': ' + String(e.message || e).slice(0, 160)); continue; }
      if (p.record) try { await req('POST', API.replace(/\/$/, ''), recordRow(p.id, p.record, now)); lines.push('recorded ' + tag); } // the event's change record, as a save on the form does
      catch (e) { failed++; lines.push('FAIL ' + tag + ': changed, but not in the change record: ' + String(e.message || e).slice(0, 120)); }
    }
  }
  return { lines, filled, failed };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const key = process.env.WIX_API_KEY, dry = process.argv.includes('--dry'), switchesOnly = process.argv.includes('--switches');
  if (!key) { console.log('::error::WIX_API_KEY is not set; nothing synced.'); process.exit(1); }
  const req = async (method, url, body) => {
    const r = await fetch(url, { method, headers: { Authorization: key, 'wix-site-id': SITE_ID, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    const t = await r.text();
    if (!r.ok) throw new Error(r.status + ' ' + t.replace(/\s+/g, ' ').slice(0, 140));
    return t ? JSON.parse(t) : {};
  };
  const out = await run({ dir: path.join(ROOT, 'data'), req, dry, switchesOnly });
  out.lines.forEach(l => console.log(l));
  console.log((dry ? 'DRY RUN, nothing written. ' : '') + 'fields filled: ' + out.filled + ', failures: ' + out.failed);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, '### Data sync' + (dry ? ' (dry run)' : '') + '\n' + out.lines.map(l => '- ' + l).join('\n') + '\n\nfields filled: ' + out.filled + ', failures: ' + out.failed + '\n');
  process.exit(out.failed ? 1 : 0);
}
