// An in-memory stand-in for wix-data (and the few other Wix modules backend code calls), with small random delays on every
// read and write so that two calls running at once can interleave as they do on the live site.
// Dec 29 2026 (reliability tests): also the bulk calls with Wix's own limits, partial-field writes with a condition
// (@wix/data items.patch / bulkPatch), reads from a mirror that is a moment behind (mirror(ms), as Wix documents under
// "eventual consistency"), and faults: fault(fn) sees every write before it happens and can fail it, fail part of it,
// or kill the call that made it (kill() = the server stops there and nothing after it runs).
import { AsyncLocalStorage } from 'node:async_hooks';
export const als = new AsyncLocalStorage();
const DB = new Map();
const col = n => { if (!DB.has(n)) DB.set(n, new Map()); return DB.get(n); };
const clone = x => x === undefined ? undefined : JSON.parse(JSON.stringify(x), (k, v) => (typeof v === 'string' && /^\d{4}-\d\d-\d\dT[\d:.]+Z$/.test(v) ? new Date(v) : v));
let JIT = 0; export function jitter(ms) { JIT = ms; }
const wait = () => new Promise(r => setTimeout(r, JIT ? Math.floor(Math.random() * JIT) : 0));
let LAG = 0; const MIR = new Map(); export function mirror(ms) { LAG = ms; MIR.clear(); if (ms) for (const [n, m] of DB) MIR.set(n, new Map(m)); }
let FAULT = null, WATCH = null, COND = 'throw';
export const fault = f => { FAULT = f; }; export const watch = f => { WATCH = f; };
/** How the conditional write answers when its condition is not met: 'throw' an error, 'quiet' (answers the row as it stands), or 'off' (the call does not work at all). */
export const conditions = m => { COND = m; };
export class Killed extends Error {} export const kill = () => { throw new Killed('the server stopped here'); };
export const log = []; // every write that reached the store: { op, coll, n }
const alive = () => { const s = als.getStore(); if (s && s.dead) throw new Killed('the server stopped here'); };
async function before(op, coll, rows) { alive(); await wait(); alive(); if (!FAULT) return null;
  try { return await FAULT({ op, coll, rows, n: rows.length }) || null; } catch (e) { if (e instanceof Killed) { const s = als.getStore(); if (s) s.dead = true; } throw e; } }
async function after(op, coll, n) { log.push({ op, coll, n }); if (WATCH) await WATCH({ op, coll, n }); }
const put = (n, o) => { col(n).set(o._id, o); lagged(n, o._id, o); }, del = (n, id) => { col(n).delete(id); lagged(n, id, null); };
function lagged(n, id, o) { if (!LAG) return; setTimeout(() => { if (!MIR.has(n)) MIR.set(n, new Map()); if (o) MIR.get(n).set(id, o); else MIR.get(n).delete(id); }, LAG); }
const src = (n, o) => (LAG && !(o && o.consistentRead) ? (MIR.has(n) ? MIR.get(n) : new Map()) : col(n));
const over = (list, max, what) => { if (list.length > max) throw new Error('WDE0006: Failed to ' + what + '. Cannot send more than ' + max + ' items in one request.'); };
let seq = 0;
const cmp = (a, b) => (a instanceof Date ? a.getTime() : a) < (b instanceof Date ? b.getTime() : b) ? -1 : (a instanceof Date ? a.getTime() : a) > (b instanceof Date ? b.getTime() : b) ? 1 : 0;
const get = (o, f) => o[f];
function Q(name, preds = [], sort = [], lim = 50, sk = 0) {
  const add = p => Q(name, preds.concat([p]), sort, lim, sk);
  const tv = v => (v instanceof Date ? v.getTime() : v);
  return {
    eq: (f, v) => add(o => tv(get(o, f)) === tv(v)), ne: (f, v) => add(o => tv(get(o, f)) !== tv(v)),
    hasSome: (f, vs) => add(o => { const x = get(o, f); return Array.isArray(x) ? x.some(y => vs.includes(y)) : vs.includes(x); }),
    hasAll: (f, vs) => add(o => { const x = get(o, f) || []; return vs.every(v => x.includes(v)); }),
    ge: (f, v) => add(o => get(o, f) != null && cmp(get(o, f), v) >= 0), gt: (f, v) => add(o => get(o, f) != null && cmp(get(o, f), v) > 0),
    le: (f, v) => add(o => get(o, f) != null && cmp(get(o, f), v) <= 0), lt: (f, v) => add(o => get(o, f) != null && cmp(get(o, f), v) < 0),
    contains: (f, v) => add(o => String(get(o, f) || '').toLowerCase().includes(String(v).toLowerCase())),
    startsWith: (f, v) => add(o => String(get(o, f) || '').toLowerCase().startsWith(String(v).toLowerCase())),
    isEmpty: f => add(o => get(o, f) == null || get(o, f) === ''), isNotEmpty: f => add(o => !(get(o, f) == null || get(o, f) === '')),
    or: other => Q(name, [o => preds.every(p => p(o)) || other.__preds.every(p => p(o))], sort, lim, sk),
    ascending: (...f) => Q(name, preds, sort.concat(f.map(x => [x, 1])), lim, sk), descending: (...f) => Q(name, preds, sort.concat(f.map(x => [x, -1])), lim, sk),
    limit: n => Q(name, preds, sort, n, sk), skip: n => Q(name, preds, sort, lim, n),
    __preds: preds,
    async find(o) { alive(); await wait(); let all = [...src(name, o).values()].filter(o => preds.every(p => p(o)));
      for (const [f, d] of sort.slice().reverse()) all.sort((a, b) => d * cmp(get(a, f) ?? '', get(b, f) ?? ''));
      const pageAt = (start) => { const items = clone(all.slice(start, start + lim)); return { items, totalCount: all.length, length: items.length, hasNext: () => start + lim < all.length, next: async () => pageAt(start + lim) }; };
      return pageAt(sk); },
    async count() { await wait(); return [...col(name).values()].filter(o => preds.every(p => p(o))).length; }
  };
}
const setPath = (o, m) => { if (m.action === 'REMOVE_FIELD') delete o[m.fieldPath]; else if (m.action === 'SET_FIELD') o[m.fieldPath] = clone(m.value); else if (m.action === 'INCREMENT_FIELD') o[m.fieldPath] = (Number(o[m.fieldPath]) || 0) + m.value; else throw new Error('patch action not in the stand-in: ' + m.action); };
const stamp = o => { o._updatedDate = new Date(); return o; };
/** Bulk writes answer what Wix answers: how many went in, how many were skipped, and the errors. A fault may name some rows to refuse: { refuse: row => true }. */
async function bulk(op, n, list, max, one) {
  over(list, max, op + ' items into ' + n); const f = await before(op, n, list); const r = { inserted: 0, updated: 0, removed: 0, skipped: 0, errors: [], insertedItemIds: [], updatedItemIds: [], removedItemIds: [] };
  list.forEach((x, i) => { if (f && f.refuse && f.refuse(x, i)) { if (f.quiet) r.skipped++; else r.errors.push({ message: 'WDE0009: refused', code: 'WDE0009', originalIndex: i, item: x }); return; } one(x, i, r); });
  await after(op, n, list.length); if (f && f.lose) throw new Error('the answer was lost on the way back'); return r;
}
export const wixData = {
  query: n => Q(n),
  async get(n, id, o) { alive(); await wait(); return clone(src(n, o).get(id)) || null; },
  async insert(n, item) { await before('insert', n, [item]); const o = clone(item); o._id = o._id || 'id' + (++seq); if (col(n).has(o._id)) throw new Error('WDE0074: duplicate id ' + o._id); o._createdDate = new Date(); put(n, stamp(o)); await after('insert', n, 1); return clone(o); },
  async update(n, item) { await before('update', n, [item]); if (!col(n).has(item._id)) throw new Error('WDE0073: not found ' + item._id); const o = clone(item); if (!o._createdDate) o._createdDate = col(n).get(item._id)._createdDate; put(n, stamp(o)); await after('update', n, 1); return clone(o); },
  async save(n, item) { return col(n).has(item && item._id) ? wixData.update(n, item) : wixData.insert(n, item); },
  async remove(n, id) { await before('remove', n, [id]); del(n, id); await after('remove', n, 1); return null; },
  bulkInsert: (n, list) => bulk('bulkInsert', n, list, 1000, (x, i, r) => { const o = clone(x); o._id = o._id || 'id' + (++seq); if (col(n).has(o._id)) { r.skipped++; return; } o._createdDate = o._createdDate || new Date(); put(n, stamp(o)); r.inserted++; r.insertedItemIds.push(o._id); }),
  bulkUpdate: (n, list) => bulk('bulkUpdate', n, list, 1000, (x, i, r) => { if (!col(n).has(x._id)) { r.skipped++; return; } put(n, stamp(clone(x))); r.updated++; r.updatedItemIds.push(x._id); }),
  bulkSave: (n, list) => bulk('bulkSave', n, list, 1000, (x, i, r) => { const o = clone(x); o._id = o._id || 'id' + (++seq); if (col(n).has(o._id)) r.updated++; else r.inserted++; put(n, stamp(o)); }),
  bulkRemove: (n, ids) => bulk('bulkRemove', n, ids, 1000, (id, i, r) => { if (!col(n).has(id)) { r.skipped++; return; } del(n, id); r.removed++; r.removedItemIds.push(id); }),
};
// @wix/data items: partial-field writes. The check of the condition and the write happen in one step, as on the server.
const meets = (o, c) => !c || (c.__preds || []).every(p => p(o));
export const items = {
  filter: () => Q('(filter)'),
  async patch(n, id, mods, o) { if (!Array.isArray(mods)) throw new Error('the stand-in takes the list form of patch'); const f = await before('patch', n, [{ _id: id, mods }]);
    if (COND === 'off') throw new Error('patch is not available'); const cur = col(n).get(id); if (!cur) throw new Error('WDE0073: Item [' + id + '] does not exist in collection [' + n + '].');
    if (!meets(cur, o && o.condition)) { if (COND === 'quiet') return clone(cur); throw new Error('WDE0073: Item [' + id + '] does not exist in collection [' + n + '].'); }
    const x = clone(cur); mods.forEach(m => setPath(x, m)); put(n, stamp(x)); await after('patch', n, 1); if (f && f.lose) throw new Error('the answer was lost on the way back'); return clone(x); },
  bulkPatch: (n, ids, mods, o) => { if (COND === 'off') return Promise.reject(new Error('patch is not available')); return bulk('bulkPatch', n, ids, 100, (id, i, r) => { const cur = col(n).get(id); if (!cur || !meets(cur, o && o.condition)) { r.skipped++; return; } const x = clone(cur); mods.forEach(m => setPath(x, m)); put(n, stamp(x)); r.updated++; r.updatedItemIds.push(id); }); },
};
export const db = { clear: () => { DB.clear(); MIR.clear(); }, put: (n, rows) => rows.forEach(r => { col(n).set(r._id, clone(r)); if (LAG) { if (!MIR.has(n)) MIR.set(n, new Map()); MIR.get(n).set(r._id, clone(r)); } }), all: n => clone([...col(n).values()]), get: (n, id) => clone(col(n).get(id)) };
const named = {
  'wix-web-module': { Permissions: { Anyone: 'Anyone', SiteMember: 'SiteMember', Admin: 'Admin' }, webMethod: (p, f) => f },
  'wix-members-backend': { currentMember: { getMember: async () => { const s = als.getStore(); return s && s.who ? { _id: s.who, loginEmail: s.email || '' } : null; }, getRoles: async () => [] }, authentication: {} },
  'wix-secrets-backend': { getSecret: async n => (globalThis.__secrets || {})[n] || '' },
  'wix-fetch': { fetch: async () => { throw new Error('no network in tests'); } },
  'wix-auth': { elevate: f => f }, '@wix/data': { items }, '@wix/essentials': { auth: { elevate: f => f } }
};
globalThis.__WIX = {
  mod: n => (n === 'wix-data' ? wixData : {}),
  named: (m, k) => { const v = (named[m] || {})[k]; if (v !== undefined) return v; return new Proxy(function () {}, { get: () => () => { throw new Error(m + '.' + k + ' is not stubbed'); }, apply: () => { throw new Error(m + '.' + k + ' is not stubbed'); } }); }
};
