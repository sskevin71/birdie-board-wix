// Every Wix bulk call stays within Wix's limits (Kevin, Dec 29 2026, reliability item 2): 100 rows for a bulk patch, 1,000 for a
// bulk insert, update, save or remove. (Remove: "Bulk operations are limited to 1000 items per function call", Wix's
// bulkRemove page, and dataItemIds maxItems 1000 in the REST page, both read Dec 29 2026.) A call over its limit is refused whole.
// Reads src/ and scripts/ and fails for any bulk call whose list is not cut to size in the code around it.
// Backend files that take wixData from backend/safeData are fine for insert, update, save and remove: it cuts every list itself (tried here).
// usage: node --import ./tests/local/wixsim/register.mjs tests/local/bulk-limits.mjs [folder]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), '../..'));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
export const LIMIT = { patch: 100, insert: 1000, update: 1000, save: 1000, remove: 1000 };
const CALL = /\b([\w$.]*?)\.?\b(?:bulk(Insert|Update|Save|Remove|Patch)|(patchMany))\s*\(|bulk\/items\/(insert|update|save|remove|patch)\b/g;
/** The text of the call from its opening bracket to the closing one. */
const args = (s, i) => { let d = 0; for (let k = i; k < s.length; k++) { if (s[k] === '(') d++; else if (s[k] === ')' && --d === 0) return s.slice(i + 1, k); } return s.slice(i + 1, i + 2000); };
const num = (s, x) => { if (/^\d[\d_]*$/.test(x)) return Number(x.replace(/_/g, '')); const m = s.match(new RegExp('\\b' + x.replace(/\$/g, '\\$') + '\\s*=\\s*(\\d[\\d_]*)')); return m ? Number(m[1].replace(/_/g, '')) : null; };
/** How many rows at most go in one call, read from the code: a slice in the call itself, or the line that made the list it sends. */
export function mostRows(s, a, before) {
  const cuts = t => [...t.matchAll(/\.slice\(\s*(\w+)\s*,\s*\1\s*\+\s*([\w$]+)\s*\)|\[\s*(\w+)\s*:\s*\3\s*\+\s*(\w+)\s*\]|\bchunks?\([^()]*(?:\([^()]*\)[^()]*)*,\s*([\w$]+)\s*\)/g)].map(m => num(s, m[2] || m[4] || m[5]));
  const here = cuts(a); if (here.length) return here[0];
  for (const w of new Set(a.match(/[A-Za-z_$][\w$]*/g) || [])) { // the variable sent: find the nearest line above that made it
    const at = [...before.matchAll(new RegExp('(?:\\b' + w.replace(/\$/g, '\\$') + '\\s*(?:=|of|in)\\s|\\.map\\(async ' + w.replace(/\$/g, '\\$') + '\\s*=>)', 'g'))].pop();
    if (at) { const line = before.slice(before.lastIndexOf('\n', at.index) + 1, (before + '\n').indexOf('\n', at.index)); const c = cuts(line); if (c.length) return c[0]; }
  }
  return null;
}
export function scan(name, text) {
  const out = [], s = text.replace(/^[ \t]*(\/\/|#(?!!)|\*).*$/gm, m => ' '.repeat(m.length)), safe = /from 'backend\/safeData'/.test(s) && !/from 'wix-data'/.test(s), itself = /(^|\/)safeData\.js$/.test(name); // safeData's own three bulk calls are cut by inParts, tried below
  for (const m of s.matchAll(CALL)) {
    const op = (m[2] || (m[3] && 'patch') || m[4]).toLowerCase(), line = s.slice(0, m.index).split('\n').length, src = text.split('\n')[line - 1].trim();
    if (/^(async )?function |^const \w+ = .*elevate\(/.test(src) && !m[4]) continue; // where a helper is made, not a call
    const open = m[4] ? s.lastIndexOf('(', m.index) : m.index + m[0].length - 1, a = args(s, open);
    if ((safe || itself) && op !== 'patch' && !m[4]) { out.push({ name, line, op, most: LIMIT[op], how: 'cut to size by safeData', ok: true }); continue; }
    const most = mostRows(s, a, s.slice(Math.max(0, m.index - 1500), m.index));
    out.push({ name, line, op, most, ok: most != null && most <= LIMIT[op], how: most == null ? 'nothing in the code limits how many rows it sends (Wix takes ' + LIMIT[op] + ')' : most + ' rows a call (Wix takes ' + LIMIT[op] + ')' });
  }
  return out;
}
const files = []; const walk = d => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) { if (!/node_modules|__pycache__/.test(f.name)) walk(p); } else if (/\.(m?js|cjs|jsw|py|sh|ts)$/.test(f.name) && fs.statSync(p).size < 3e6) files.push(p); } };
for (const d of ['src/backend', 'src/pages', 'scripts']) if (fs.existsSync(path.join(root, d))) walk(path.join(root, d));

// the check itself: it has to catch these
const T = (t, want, why) => { const r = scan('x.js', t); ok(r.length === 1 && r[0].ok === want, 'the check ' + (want ? 'passes ' : 'catches ') + why); };
T("await wixData.bulkInsert('A', rows, SA);", false, 'a list sent whole');
T("for (let i = 0; i < r.length; i += 2000) await wixData.bulkSave('A', r.slice(i, i + 2000), SA);", false, '2,000 rows at a time in a bulk save');
T("for (let i = 0; i < r.length; i += 500) await wixData.bulkRemove('A', r.slice(i, i + 500), SA);", true, '500 rows at a time in a bulk remove');
T("for (let i = 0; i < r.length; i += 500) await api('POST', '/wix-data/v2/bulk/items/patch', { patches: r.slice(i, i + 500) });", false, '500 rows at a time in a bulk patch');
T("    api('POST', '/wix-data/v2/bulk/items/remove', {'dataItemIds': ids})", false, "a Python script's remove that is not split (relink.py before this)");
T("for i in range(0, len(ids), 500):\n    api('POST', '/wix-data/v2/bulk/items/remove', {'dataItemIds': ids[i:i + 500]})", true, "a Python script's remove, 500 at a time");
T("const MAX = 100;\nfor (const part of chunk(ids, MAX)) await items.bulkPatch('A', part, mods);", true, 'a bulk patch cut by a named limit of 100');

const found = files.flatMap(f => scan(path.relative(root, f), fs.readFileSync(f, 'utf8')));
for (const r of found.filter(x => !x.ok)) ok(false, r.name + ':' + r.line + ' bulk ' + r.op + ': ' + r.how);
ok(found.length > 0 && found.every(r => r.ok), found.length + ' bulk calls in src/ and scripts/ (' + files.length + ' files), each within its limit');
ok(found.some(r => /^scripts\//.test(r.name)) && found.some(r => /^src\//.test(r.name)), 'both src/ and scripts/ were read');

// A new backend file must save entries, events, scores and trip players through safeData too: a whole-row save elsewhere could undo a hole, a W/D or a publish.
const SAFE = /\bwixData\.(?:update|save|bulkUpdate|bulkSave)\(\s*'(?:Entries|Events|Scores|TripMembers|Results|Flights)'/, rawFiles = files.filter(f => /src\/backend\//.test(f) && !/safeData\.js$/.test(f)).filter(f => { const t = fs.readFileSync(f, 'utf8'); return /from 'wix-data'/.test(t) && SAFE.test(t); }).map(f => path.relative(root, f));
ok(!rawFiles.length, 'every backend file that changes entries, events, scores or trip players does it through safeData ' + rawFiles.join(', '));

// safeData cuts long lists itself, tried on 2,500 rows against the stand-in that refuses more than 1,000
if (globalThis.__WIX && fs.existsSync(path.join(root, 'src/backend/safeData.js'))) {
  const { db, log } = await import('./wixsim/store.mjs'); const D = (await import('../../src/backend/safeData.js')).default; const rows = Array.from({ length: 2500 }, (_, i) => ({ _id: 'r' + i, n: i }));
  const a = await D.bulkInsert('Big', rows, {}), b = await D.bulkSave('Big', rows, {}), c = await D.bulkUpdate('Big', rows.map(r => ({ ...r, n: 1 })), {}); const mid = db.all('Big').filter(r => r.n === 1).length, d = await D.bulkRemove('Big', rows.map(r => r._id), {});
  ok(a.inserted === 2500 && b.updated === 2500 && c.updated === 2500 && mid === 2500 && d.removed === 2500 && !db.all('Big').length && log.every(x => x.n <= 1000), '2,500 rows inserted, saved, updated and removed through safeData, never more than 1,000 in one call');
}
console.log(bad ? 'FAIL ' + bad : 'PASS bulk limits'); process.exitCode = bad ? 1 : 0;
