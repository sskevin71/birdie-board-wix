// The formats a group taught the site, and the web look-up for a format the site does not know (Kevin, Jan 1 2027). The list and the
// rules are in backend/golfFormats.js. One BBSStore row per group, bbsFormats~<group id>; what the platform owner teaches goes in
// bbsFormats~all, for every group. The public store paths cannot reach either (clients.web.js _stPath). Nothing here costs money or
// needs a key: the look-up reads Wikipedia, and only the words typed in the format box are sent there.
import wixData from 'backend/safeData';
import { fetch } from 'wix-fetch';
import { cleanFormat, knownFormat, readQuery } from 'backend/golfFormats';
const SA = { suppressAuth: true }, FRESH = { suppressAuth: true, consistentRead: true }, COLL = 'BBSStore', ALL = 'all';
const idOf = org => 'bbsFormats~' + org, MAX = 200, DAY_MAX = 80, WAIT = 4000;
const WIKI = 'https://en.wikipedia.org/w/api.php?format=json&formatversion=2&origin=*&action=query';

async function row(org) { const r = await wixData.get(COLL, idOf(org), FRESH).catch(() => null); const d = (r && r.data) || {}; return { list: (Array.isArray(d.list) ? d.list : []).map(cleanFormat).filter(Boolean), day: String(d.day || ''), n: Number(d.n) || 0 }; }
async function save(org, data, by) { await wixData.save(COLL, { _id: idOf(org), title: 'bbsFormats/' + org, path: 'bbsFormats/' + org, parent: 'bbsFormats', docId: org, scope: 'bbsFormats', data, updatedBy: String(by || '') }, SA); }

/** The formats this group can pick beside the site's own list: its own first, then the ones taught for everyone. */
export async function groupFormats(org) {
  const [own, all] = await Promise.all([row(org), row(ALL)]), has = new Set(own.list.map(f => f.n.toLowerCase()));
  return own.list.concat(all.list.filter(f => !has.has(f.n.toLowerCase())));
}
/** Keeps a taught or looked-up format. everyone: the platform owner taught it. A format the list already has is never replaced. */
export async function keepFormat(org, x, by, everyone) {
  const f = cleanFormat(x); if (!f) return null;
  const known = knownFormat(f.n); if (known) return known;
  const to = everyone ? ALL : org, d = await row(to);
  d.list = [f].concat(d.list.filter(o => o.n.toLowerCase() !== f.n.toLowerCase())).slice(0, MAX);
  await save(to, d, by);
  return f;
}

/* ---------- The look-up ---------- */
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const title = s => s.replace(/\b[a-z]/g, c => c.toUpperCase());
/** First whole sentences, up to max letters. */
export function sentences(t, max = 380) {
  const s = String(t || '').replace(/\[[^\]]{0,12}\]/g, '').replace(/\s+/g, ' ').trim();
  let out = ''; for (const m of s.match(/[^.!?]+[.!?]+(?=\s|$)|[^.!?]+$/g) || []) { if (out && (out + m).length > max) break; out += m; }
  out = out.trim(); return out.length > max ? out.slice(0, max).replace(/\s+\S*$/, '') + '…' : out;
}
/** The words searched: the name without its team size ("3-man bowmaker" is "bowmaker"). '' when too short to look up. */
export function searchWords(q) { const r = readQuery(String(q || '').slice(0, 80)); const w = r.t.filter(x => !(r.size && x === String(r.size))).filter(x => !/^(golf|format|game|tournament)$/.test(x)).join(' '); return w.replace(/ /g, '').length >= 3 ? w : ''; }
/** The part of Wikipedia's page on golf formats that is about this name, or ''. Only a line that is ABOUT it counts, not a passing mention. */
export function fromGamesPage(text, words) {
  const L = String(text || '').split('\n').map(s => s.trim()).filter(Boolean), W = words.split(' ').map(esc).join('[\\s\\-–,]+'), at = new RegExp('^(the\\s+)?' + W + '(s|es)?\\b', 'i'), head = new RegExp('^=+\\s*(the\\s+)?' + W + '(s|es)?(\\s+(golf|game|format|scramble|competitions?))?\\b[^=]{0,40}=+$', 'i');
  for (let i = 0; i < L.length; i++) if (head.test(L[i])) { const n = L[i + 1] || ''; if (n && n[0] !== '=') return n; }
  const named = new RegExp('\\b(also (known as|called)|called|known as|or)\\s+(a\\s+|an\\s+|the\\s+)?["“\']?' + W + '(s|es)?\\b', 'i');
  for (const l of L) if (l[0] !== '=' && l.length > 40 && (at.test(l) || named.test(l.slice(0, 160)))) return l;
  return '';
}
/** A page of its own counts only when its title is the name typed ("speed golf" is Speedgolf too) and it says it is about golf. */
const bare = s => String(s || '').replace(/\([^)]*\)/g, ' ').toLowerCase().replace(/[^a-z0-9]+/g, '').replace(/golf/g, '').replace(/s$/, '');
export function fromOwnPage(pages, words) {
  for (const p of pages || []) { const t = bare(p && p.title), x = String((p && p.extract) || ''); if (t && t === bare(words) && /\bgolf/i.test(x.slice(0, 400))) return { h: x, link: String(p.fullurl || '') }; }
  return null;
}
/** The page titles worth asking for: the name as typed, and with "golf" after it. */
export function pageTitles(words) { const w = words.toLowerCase(); return [...new Set([w, title(w), w + ' golf', w.replace(/ /g, '') + 'golf', w + ' (golf)'])]; }
const wait = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('too slow')), ms))]);
const read = async (get, u) => { const r = await get(u, { method: 'get', headers: { 'User-Agent': 'GolfFormatLookup/1.0', 'Api-User-Agent': 'GolfFormatLookup/1.0', Accept: 'application/json' } }); if (!r.ok) throw new Error('status ' + r.status); return ((await r.json()) || {}).query || {}; };
/** { state: 'found', format } | { state: 'none' } | { state: 'down' } (the web did not answer). get is swapped in tests. */
export async function lookUp(q, get = fetch) {
  const words = searchWords(q); if (!words) return { state: 'none' };
  const [a, b] = await Promise.all([
    wait(read(get, WIKI + '&prop=extracts&explaintext=1&redirects=1&titles=Variations_of_golf'), WAIT).catch(() => null),
    wait(read(get, WIKI + '&prop=extracts%7Cinfo&exintro=1&exlimit=max&explaintext=1&inprop=url&redirects=1&titles=' + pageTitles(words).map(encodeURIComponent).join('%7C')), WAIT).catch(() => null)
  ]);
  if (!a && !b) return { state: 'down' };
  const own = fromOwnPage(b && b.pages, words), page = ((a && a.pages) || [])[0] || {}, line = own ? '' : fromGamesPage(page.extract, words);
  const h = sentences(own ? own.h : line); if (h.length < 30) return { state: 'none' };
  const f = cleanFormat({ n: title(words), h, src: 'web', w: 'other', link: own ? own.link : 'https://en.wikipedia.org/wiki/Variations_of_golf' });
  return f ? { state: 'found', format: f } : { state: 'none' };
}
/** The look-up for one group, at most DAY_MAX a day, so a stuck page cannot keep asking. */
export async function groupLookUp(org, q, by, get) {
  const list = await groupFormats(org), known = knownFormat(q, list); if (known) return { state: 'known', format: known };
  const d = await row(org), day = new Date().toISOString().slice(0, 10), n = d.day === day ? d.n : 0;
  if (n >= DAY_MAX) return { state: 'none' };
  await save(org, { list: d.list, day, n: n + 1 }, by);
  return lookUp(q, get);
}
