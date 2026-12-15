// An in-memory stand-in for wix-data (and the few other Wix modules backend code calls), with small random delays on every
// read and write so that two calls running at once can interleave as they do on the live site.
import { AsyncLocalStorage } from 'node:async_hooks';
export const als = new AsyncLocalStorage();
const DB = new Map();
const col = n => { if (!DB.has(n)) DB.set(n, new Map()); return DB.get(n); };
const clone = x => x === undefined ? undefined : JSON.parse(JSON.stringify(x), (k, v) => (typeof v === 'string' && /^\d{4}-\d\d-\d\dT[\d:.]+Z$/.test(v) ? new Date(v) : v));
let JIT = 0; export function jitter(ms) { JIT = ms; }
const wait = () => new Promise(r => setTimeout(r, JIT ? Math.floor(Math.random() * JIT) : 0));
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
    async find() { await wait(); let all = [...col(name).values()].filter(o => preds.every(p => p(o)));
      for (const [f, d] of sort.slice().reverse()) all.sort((a, b) => d * cmp(get(a, f) ?? '', get(b, f) ?? ''));
      const pageAt = (start) => { const items = clone(all.slice(start, start + lim)); return { items, totalCount: all.length, length: items.length, hasNext: () => start + lim < all.length, next: async () => pageAt(start + lim) }; };
      return pageAt(sk); },
    async count() { await wait(); return [...col(name).values()].filter(o => preds.every(p => p(o))).length; }
  };
}
export const wixData = {
  query: n => Q(n),
  async get(n, id) { await wait(); return clone(col(n).get(id)) || null; },
  async insert(n, item) { await wait(); const o = clone(item); o._id = o._id || 'id' + (++seq); if (col(n).has(o._id)) throw new Error('WDE0074: duplicate id ' + o._id); o._createdDate = new Date(); o._updatedDate = new Date(); col(n).set(o._id, o); return clone(o); },
  async update(n, item) { await wait(); if (!col(n).has(item._id)) throw new Error('WDE0073: not found ' + item._id); const o = clone(item); o._updatedDate = new Date(); col(n).set(o._id, o); return clone(o); },
  async save(n, item) { return col(n).has(item && item._id) ? wixData.update(n, item) : wixData.insert(n, item); },
  async remove(n, id) { await wait(); col(n).delete(id); return null; }
};
export const db = { put: (n, rows) => rows.forEach(r => col(n).set(r._id, clone(r))), all: n => clone([...col(n).values()]), get: (n, id) => clone(col(n).get(id)) };
const named = {
  'wix-web-module': { Permissions: { Anyone: 'Anyone', SiteMember: 'SiteMember', Admin: 'Admin' }, webMethod: (p, f) => f },
  'wix-members-backend': { currentMember: { getMember: async () => { const s = als.getStore(); return s && s.who ? { _id: s.who, loginEmail: s.email || '' } : null; }, getRoles: async () => [] }, authentication: {} },
  'wix-secrets-backend': { getSecret: async () => '' },
  'wix-fetch': { fetch: async () => { throw new Error('no network in tests'); } },
  'wix-auth': { elevate: f => f }
};
globalThis.__WIX = {
  mod: n => (n === 'wix-data' ? wixData : {}),
  named: (m, k) => { const v = (named[m] || {})[k]; if (v !== undefined) return v; return new Proxy(function () {}, { get: () => () => { throw new Error(m + '.' + k + ' is not stubbed'); }, apply: () => { throw new Error(m + '.' + k + ' is not stubbed'); } }); }
};
