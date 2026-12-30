// Birdie Board Solutions: writes that cannot lose anything (Kevin, Dec 29 2026, before the Jan 9 Sterling MGA event).
// Used in place of wix-data by the backend files that read or write entries, scores, events, results and flights.
//
// 1. A save sends only what changed. Wix's update replaces the whole row, so two saves of one player at nearly the same moment
//    used to leave only the second one's copy (a hole gone, a W/D undone). Rows read here remember how they looked, and update
//    sends just the fields that are different (Wix "patch"). Entries, TripMembers, Scores and Events only.
// 2. Results and flights are swapped in one step. Wix has no all-or-nothing write over many rows, so new rows go in unseen, the
//    event then says which set is live (one conditional write on one row), and only after that the old set is removed. Reads
//    here leave out rows that are not live, so members see all of the old set or all of the new one at every moment, also
//    when a save stops halfway.
// 3. changeRow: read a row, change it, write it only if nobody else did meanwhile, else read again and retry.
import raw from 'wix-data';
import { items } from '@wix/data';
import { auth } from '@wix/essentials';
import { Say } from 'backend/say';
export { Say, plain } from 'backend/say';

const SA = { suppressAuth: true }, FRESH = { suppressAuth: true, consistentRead: true }; // Wix reads can be a few seconds behind; FRESH is not
const ROWS = ['Entries', 'TripMembers', 'Scores', 'Events'];
export const LIVE = { Results: 'resultsLive', Flights: 'flightsLive' }; // the Events field that names the live set
const PATCH_MAX = 100, BULK_MAX = 1000;
const SNAP = Symbol('as read');
const nap = ms => new Promise(r => setTimeout(r, ms));
const chunk = (a, n) => { const out = []; for (let i = 0; i < a.length; i += n) out.push(a.slice(i, i + n)); return out; };
const has = v => v !== undefined && v !== null && v !== '';
export const newToken = () => Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);

/* ---------- one row: only the fields that changed ---------- */
const picture = row => { const o = {}; for (const k of Object.keys(row)) if (k[0] !== '_') o[k] = JSON.stringify(row[k]); return o; };
const remember = (coll, row) => { if (row && row._id) row[SNAP] = { coll, id: row._id, was: picture(row) }; return row; };
const setField = (k, v) => (v === undefined ? { fieldPath: k, action: 'REMOVE_FIELD' } : { fieldPath: k, action: 'SET_FIELD', value: v });
export const changedFields = row => { const s = row[SNAP], now = picture(row), out = [];
  for (const k of new Set([...Object.keys(s.was), ...Object.keys(now)])) if (now[k] !== s.was[k]) out.push(setField(k, now[k] === undefined ? undefined : row[k]));
  return out; };
const patchOne = auth.elevate(items.patch), patchMany = auth.elevate(items.bulkPatch);
const apply = (row, mods) => { for (const m of mods) if (m.action === 'REMOVE_FIELD') delete row[m.fieldPath]; else row[m.fieldPath] = m.value; return row; };
/** Sets fields on one row and leaves the rest of it alone, whatever happened to it meanwhile. */
async function patchRow(coll, id, mods) {
  const parts = chunk(mods, 100);
  try { for (const p of parts) await patchOne(coll, id, p); return; }
  catch (e) { if (/does not exist|WDE0073/.test(String(e && e.message))) throw e; console.warn('safeData: patch did not work on ' + coll + ', saving the row the old way: ' + String(e && e.message)); }
  const row = await raw.get(coll, id, FRESH); if (!row) throw new Error('WDE0073: ' + coll + ' ' + id + ' is gone');
  await raw.update(coll, apply(row, mods), SA);
}
async function update(coll, row, opts) {
  if (!ROWS.includes(coll)) return raw.update(coll, row, opts);
  const s = row && row[SNAP];
  if (!s || s.coll !== coll || s.id !== row._id) {
    if (coll === 'Events' && row && row._id) { const now = await raw.get(coll, row._id, FRESH).catch(() => null); if (now) for (const k of Object.values(LIVE)) if (has(now[k])) row[k] = now[k]; }
    return raw.update(coll, row, opts);
  }
  const mods = changedFields(row);
  if (coll === 'Entries' && mods.some(m => m.fieldPath === 'flightNumber') && row.flightNext) { delete row.flightNext; mods.push(setField('flightNext', undefined)); }
  if (mods.length) await patchRow(coll, row._id, mods);
  return remember(coll, row);
}
/** Wix takes 1,000 rows in one bulk call; a longer list goes in several calls and the answers are added up. */
const inParts = op => async (coll, rows, opts) => {
  const out = {};
  for (const part of rows.length ? chunk(rows, BULK_MAX) : [rows]) { const r = await raw[op](coll, part, opts) || {}; for (const k of Object.keys(r)) out[k] = Array.isArray(r[k]) ? (out[k] || []).concat(r[k]) : typeof r[k] === 'number' ? (out[k] || 0) + r[k] : r[k]; }
  return out;
};
const bulkInsert = inParts('bulkInsert'), bulkSave = inParts('bulkSave'), bulkRemove = inParts('bulkRemove'), wholeRows = inParts('bulkUpdate');
async function bulkUpdate(coll, rows, opts) {
  if (!ROWS.includes(coll)) return wholeRows(coll, rows, opts);
  const out = { updated: 0, inserted: 0, skipped: 0, errors: [], updatedItemIds: [] };
  for (const part of chunk(rows, 20)) await Promise.all(part.map(async r => { try { await update(coll, r, opts); out.updated++; out.updatedItemIds.push(r._id); } catch (e) { out.skipped++; out.errors.push({ message: String(e && e.message), item: r }); } }));
  return out;
}

/* ---------- reads: only the live set of results and flights ---------- */
const eventsOf = rows => [...new Set(rows.map(r => r.eventId).filter(Boolean))];
const livesOf = async (ids, field) => new Map(await Promise.all(ids.map(async id => { const e = await raw.get('Events', id, FRESH); return [id, (e && e[field]) || '']; })));
/** Rows still being swapped carry swapIn or swapOut; only then does the event have to be asked which set is live. */
export const isLive = (row, live) => !(row.swapIn || row.swapOut) || (row.batch || '') === (live || '');
const swapping = (coll, rows) => (coll === 'Entries' ? rows.filter(r => r.flightNext) : rows.filter(r => r.swapIn || r.swapOut));
const settle = (coll, rows, lives) => { if (coll === 'Entries') { for (const r of rows) if (r.flightNext && r.flightNext.id === lives.get(r.eventId)) r.flightNumber = r.flightNext.n; return rows; } return rows.filter(r => isLive(r, lives.get(r.eventId))); };
async function pages(q, opts) { let p = await q.find(opts), rows = p.items; const total = p.totalCount; while (p.hasNext()) { p = await p.next(); rows = rows.concat(p.items); }
  const seen = new Set(), one = rows.filter(r => !seen.has(r._id) && seen.add(r._id)); return { rows: one, whole: total == null || one.length === total }; }
const liveField = coll => LIVE[coll] || (coll === 'Entries' ? 'flightsLive' : '');
async function find(coll, q, opts, lim) {
  const page = await q.find(opts), field = liveField(coll), big = lim >= BULK_MAX;
  let rows = page.items, whole = false;
  // A long list (a season's results) is read to its end here, so rows coming or going between two pages are not missed.
  if (LIVE[coll] && big && page.hasNext()) { for (let i = 0; i < 6; i++) { const r = await pages(q, opts); rows = r.rows; if (r.whole) break; await nap(60 * (i + 1)); } whole = true; }
  if (field && swapping(coll, rows).length) {
    // Which set is live, the rows, and which is live again: the same before and after means the rows belong together.
    let before = await livesOf(eventsOf(swapping(coll, rows)), field);
    for (let i = 0; i < 6; i++) {
      const f = { ...(opts || {}), consistentRead: true }, again = big ? await pages(q, f) : { rows: (await q.find(f)).items, whole: true };
      rows = again.rows; const now = await livesOf([...new Set([...eventsOf(swapping(coll, rows)), ...before.keys()])], field);
      const steady = again.whole && [...now].every(([k, v]) => before.get(k) === v); before = now; if (steady) break; await nap(40 * (i + 1));
    }
    rows = settle(coll, rows, before); whole = whole || big;
  }
  return wrap(coll, page, rows, whole);
}
const wrap = (coll, page, rows, whole) => { if (ROWS.includes(coll)) rows.forEach(r => remember(coll, r));
  return { items: rows, length: rows.length, totalCount: whole ? rows.length : page.totalCount, pageSize: page.pageSize, currentPage: page.currentPage, totalPages: page.totalPages, hasPrev: () => (page.hasPrev ? page.hasPrev() : false), prev: () => page.prev(), hasNext: () => (whole ? false : page.hasNext()),
    next: async () => { const p = await page.next(), mixed = liveField(coll) && swapping(coll, p.items); return wrap(coll, p, mixed && mixed.length ? settle(coll, p.items, await livesOf(eventsOf(mixed), liveField(coll))) : p.items, false); } }; };
const WATCHED = [...ROWS, ...Object.keys(LIVE)];
function query(coll) { return WATCHED.includes(coll) ? wrapQuery(coll, raw.query(coll), 50) : raw.query(coll); }
const INNER = Symbol('query');
function wrapQuery(coll, q, lim) {
  return new Proxy(q, { get(t, k) {
    if (k === INNER) return t;
    if (k === 'find') return opts => find(coll, t, opts, lim);
    const v = t[k]; if (typeof v !== 'function') return v;
    return (...a) => { const r = v.apply(t, a.map(x => (x && x[INNER]) || x)); return k === 'count' || k === 'distinct' || !r || typeof r.find !== 'function' ? r : wrapQuery(coll, r, k === 'limit' ? Number(a[0]) || lim : lim); };
  } });
}
async function get(coll, id, opts) {
  if (!ROWS.includes(coll)) return raw.get(coll, id, opts);
  const row = await raw.get(coll, id, { ...(opts || {}), consistentRead: true });
  if (row && coll === 'Entries' && row.flightNext) settle(coll, [row], await livesOf([row.eventId], 'flightsLive'));
  return row ? remember(coll, row) : row;
}
const kept = coll => async p => { const r = await p; return ROWS.includes(coll) ? remember(coll, r) : r; };
export default { query, get, update, bulkUpdate,
  insert: (c, x, o) => kept(c)(raw.insert(c, x, o)),
  save: (c, x, o) => (ROWS.includes(c) && x && x[SNAP] ? update(c, x, o) : kept(c)(raw.save(c, x, o))),
  remove: (c, id, o) => raw.remove(c, id, o),
  bulkInsert, bulkSave, bulkRemove,
  aggregate: c => raw.aggregate(c), filter: () => raw.filter(), sort: () => raw.sort(), truncate: (c, o) => raw.truncate(c, o) };

/* ---------- one row, only if nobody else changed it ---------- */
/** Writes only if `field` still holds `seen`. true = written, false = someone else was first. Decided by reading the row back, so it
 *  does not matter how Wix answers when the condition is not met, or whether its answer got lost. */
async function swapField(coll, id, field, seen, token, more) {
  const mods = [setField(field, token || undefined), ...more];
  for (let i = 0; i < 4; i++) {
    let why = null;
    try { await patchOne(coll, id, mods, { condition: has(seen) ? items.filter().eq(field, seen) : items.filter().isEmpty(field) }); } catch (e) { why = e; }
    const now = await readBack(coll, id);
    if (!now) throw new Error('WDE0073: ' + coll + ' ' + id + ' is gone');
    if ((now[field] || '') === token) return true;
    if ((now[field] || '') !== (seen || '')) return false;
    // nobody changed it, yet it is not written: the call itself failed. Try once more, then write the row the old way and look again.
    if (i >= 1) { console.warn('safeData: conditional write did not work on ' + coll + ': ' + String(why && why.message)); await raw.update(coll, apply(now, mods), SA).catch(() => {}); await nap(120); const then = await readBack(coll, id); if (then && (then[field] || '') === token) return true; if (then && (then[field] || '') !== (seen || '')) return false; }
    await nap(60 * (i + 1));
  }
  throw new Error('The write did not go through.');
}
/** The row could not be read back after a write, so it is not known whether the write went through. */
export class Unsure extends Error {}
async function readBack(coll, id) { for (let i = 0; ; i++) { try { return await raw.get(coll, id, FRESH); } catch (e) { if (i >= 3) throw new Unsure(String(e && e.message)); await nap(100 * (i + 1)); } } }
/** Reads the row fresh, lets change(row) alter it (or return false to leave it), and writes only the changed fields if no other
 *  change came in between; otherwise it reads again and does it over. Gives back the row as saved. */
export async function changeRow(coll, id, field, change) {
  for (let i = 0; i < 25; i++) {
    const row = await readBack(coll, id); if (!row) return null;
    if (coll === 'Entries' && row.flightNext) settle(coll, [row], await livesOf([row.eventId], 'flightsLive'));
    remember(coll, row); const seen = row[field] || '';
    if (await change(row) === false) return row;
    const mods = changedFields(row).filter(m => m.fieldPath !== field); if (!mods.length) return row;
    const token = newToken();
    let won; try { won = await swapField(coll, id, field, seen, token, mods); } catch (e) { console.error('changeRow ' + coll + ' ' + id + ': ' + String(e && e.message)); throw new Say('That did not save. Check your signal, then tap Save again.'); }
    if (won) { row[field] = token; return remember(coll, row); }
    await nap(Math.random() * 40 * Math.min(i + 1, 6));
  }
  throw new Say('Someone else is saving the same player right now. Tap Save again.');
}

/* ---------- a whole set of rows, swapped in one step ---------- */
/** Same fields on many rows, 100 at a time (Wix's limit for a bulk patch). Throws unless every row took it. */
export async function patchAll(coll, ids, mods) {
  await Promise.all(chunk(ids, PATCH_MAX).map(async part => {
    let done = 0;
    try { const r = await patchMany(coll, part, mods); done = Number(r && r.updated) || 0; } catch (e) { console.warn('safeData: bulk patch on ' + coll + ': ' + String(e && e.message)); }
    if (done === part.length) return;
    const rows = (await raw.query(coll).hasSome('_id', part).limit(BULK_MAX).find(FRESH)).items, off = rows.filter(r => mods.some(m => JSON.stringify(r[m.fieldPath]) !== JSON.stringify(m.action === 'REMOVE_FIELD' ? undefined : m.value)));
    if (rows.length !== part.length) throw new Error('Some ' + coll + ' rows are gone');
    if (ROWS.includes(coll)) { await Promise.all(off.map(r => patchRow(coll, r._id, mods))); return; }
    if (off.length) { const r = await wholeRows(coll, off.map(x => apply(x, mods)), SA); if (Number(r && r.updated) !== off.length) throw new Error('Some ' + coll + ' rows did not save'); }
  }));
}
const removeAll = async (coll, ids) => { if (ids.length) await bulkRemove(coll, ids, SA); };
const rowsOf = async (coll, eventId) => { for (let i = 0; ; i++) { const r = await pages(raw.query(coll).eq('eventId', eventId).limit(BULK_MAX), FRESH); if (r.whole || i > 4) return r.rows; await nap(60); } };
/** Someone else published in between; the caller works it out again from what is saved now. */
export class Beaten extends Error {}

/** Puts `fresh` rows in place of the event's rows in `coll`, all at once. `more` = fields set on the event in that same single write.
 *  before(token) runs while the new rows are still unseen. If anything fails before the switch, the old rows stand and it throws.
 *  start = await swapStart(...) taken before the new rows were worked out, so a publish that came in between is noticed. */
export const swapStart = async (coll, eventId) => { const ev = await readBack('Events', eventId); if (!ev) throw new Error('The event is gone'); return { seen: ev[LIVE[coll]] || '' }; };
export async function swapRows(coll, eventId, fresh, start, more = {}, before = null) {
  const field = LIVE[coll], seen = start.seen, token = newToken(), ids = fresh.map((r, i) => token + '-' + i);
  let flipped = false, unsure = false, showing = [], left = [];
  try {
    // 1. the new rows go in unseen, and every one of them is checked
    const r = fresh.length ? await bulkInsert(coll, fresh.map((x, i) => ({ ...x, _id: ids[i], batch: token, swapIn: token })), SA) : { inserted: 0 };
    if (Number(r.inserted) !== fresh.length || (r.errors && r.errors.length)) throw new Error('Wix saved ' + (r.inserted || 0) + ' of ' + fresh.length + ' ' + coll + ' rows');
    const there = await rowsOf(coll, eventId);
    if (there.filter(r => r.batch === token).length !== fresh.length) throw new Error('Not every ' + coll + ' row is there');
    // 2. which rows members see now, read while the event still names the same set
    if ((await swapStart(coll, eventId)).seen !== seen) throw new Beaten('someone else was first');
    showing = there.filter(r => r.batch !== token && isLive(r, seen)).map(r => r._id); left = there.filter(r => r.batch !== token && !isLive(r, seen)).map(r => r._id);
    if (before) await before(token);
    // 3. they are marked as the set that is about to go (still seen)
    if (showing.length) await patchAll(coll, showing, [setField('swapOut', true), setField('batch', seen || undefined)]);
    // 4. the switch: one write on the event
    try { flipped = await swapField('Events', eventId, field, seen, token, Object.keys(more).map(k => setField(k, more[k]))); } catch (e) { unsure = e instanceof Unsure; throw e; }
    if (!flipped) throw new Beaten('someone else was first');
  } catch (e) {
    if (!unsure) await removeAll(coll, ids).catch(() => {});
    if (!(e instanceof Beaten) && !unsure && (await swapStart(coll, eventId)).seen !== seen) throw new Beaten('someone else was first'); // rows it was working on are gone because the other save finished
    throw e;
  }
  // 5. the new set is live. What is left is tidying: if it stops here nobody sees a difference, and the next save finishes it.
  try { await removeAll(coll, [...showing, ...left]); await patchAll(coll, ids, [setField('swapIn', undefined)]); } catch (e) { console.warn('safeData: tidying ' + coll + ' for ' + eventId + ' stopped: ' + String(e && e.message)); }
  return token;
}

/* ---------- flights: the flight rows and every player's flight number, together ---------- */
/** Each player's coming flight waits on the entry as flightNext { id, n }; it counts from the moment the event names that set of
 *  flights as the live one, so rows and numbers change over in the same write. One save at a time per event (Events.flightsSaving). */
const HOLD_MS = 20000; // longer than Wix lets a web method run, so a hold this old was left by a save that stopped
export async function swapFlights(eventId, rows, places) {
  const mine = newToken(), hold = v => Number(String(v || '').split('~')[1]) || 0; let held = '';
  for (let i = 0; ; i++) {
    const ev = await readBack('Events', eventId); if (!ev) throw new Error('The event is gone');
    const cur = ev.flightsSaving || '';
    if (!cur || Date.now() - hold(cur) > HOLD_MS) { const t = mine + '~' + Date.now(); if (await swapField('Events', eventId, 'flightsSaving', cur, t, [])) { held = t; break; } }
    if (i >= 20) throw new Say('Someone else is saving the flights right now, so nothing changed. Wait half a minute, then tap Save again.');
    await nap(150 + Math.random() * 150);
  }
  try {
    const start = await swapStart('Flights', eventId);
    await settleNumbers(eventId, start.seen);
    const token = await swapRows('Flights', eventId, rows, start, {}, t => Promise.all([...places].map(([n, ids]) => patchAll('Entries', ids, [setField('flightNext', { id: t, n })]))));
    try { await settleNumbers(eventId, token); } catch (e) { console.warn('safeData: flight numbers for ' + eventId + ' wait for the next save: ' + String(e && e.message)); }
  } finally { try { await swapField('Events', eventId, 'flightsSaving', held, '', []); } catch (e) { /* it runs out by itself */ } }
}
/** Writes the waiting numbers of the live flights into flightNumber. Reads already count them, so this is only tidying. */
async function settleNumbers(eventId, live) {
  const by = new Map(), rows = (await pages(raw.query('Entries').eq('eventId', eventId).limit(BULK_MAX), FRESH)).rows.filter(e => e.flightNext);
  for (const e of rows) { const on = e.flightNext.id === live, k = on ? String(e.flightNext.n) : ''; if (!by.has(k)) by.set(k, { n: on ? e.flightNext.n : undefined, on, ids: [] }); by.get(k).ids.push(e._id); }
  await Promise.all([...by.values()].map(g => patchAll('Entries', g.ids, [...(g.on ? [setField('flightNumber', g.n)] : []), setField('flightNext', undefined)])));
}

/* ---------- a short list that is posted again (skins): written over the old rows, never beside them ---------- */
/** Puts `fresh` in place of `old` rows: the new ones take the old rows' ids, so nothing is ever listed twice, then any old row left over
 *  goes. idOf(i) names a row there was no old one for, the same name every time, so two people posting at once write the same rows. */
export async function replaceRows(coll, old, fresh, idOf) {
  const ids = [...new Set([...old.map(r => r._id).sort(), ...fresh.map((x, i) => idOf(i))])].slice(0, fresh.length), used = new Set(ids);
  try {
    const r = fresh.length ? await bulkSave(coll, fresh.map((x, i) => ({ ...x, _id: ids[i] })), SA) : {};
    if ((Number(r.inserted) || 0) + (Number(r.updated) || 0) !== fresh.length || (r.errors && r.errors.length)) throw new Error('Not every ' + coll + ' row was saved');
  } catch (e) {
    const was = new Set(old.map(r => r._id)); // back to what was posted before
    await (old.length ? bulkSave(coll, old, SA) : Promise.resolve()).then(() => removeAll(coll, ids.filter(id => !was.has(id)))).catch(() => {});
    throw e;
  }
  await removeAll(coll, old.filter(r => !used.has(r._id)).map(r => r._id));
}
