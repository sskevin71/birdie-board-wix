// Sterling queue S-012 (Kevin, Dec 8 2026): loads the old sterlingmga.org sign-up statistics
// (data/sterling/old-site-signup-stats) into the CMS collection SignupStats (Admin-only; made by the build agent with the
// Wix connector, run 0236 Dec 9). INSERT ONLY: a row that is already there is left as it is, nothing is updated or
// removed, and no other collection is touched. Logs counts only (this repo's Action logs are public), never names.
//   kind 'season' : one row per season (summary + byMonth), _id ss-s-<season>
//   kind 'event'  : one row per old event (events.json), _id ss-e-<hash of its id>, key = its id
//   kind 'member' : one row per member per season (members-by-season.json), _id ss-m-<hash> (a name listed twice in a season: both kept)
// usage: WIX_API_KEY=... node scripts/old-site-signup-stats/load.mjs dryrun|apply
import fs from 'fs'; import path from 'path'; import crypto from 'crypto'; import { fileURLToPath } from 'url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const DIR = path.join(here, '..', '..', 'data', 'sterling', 'old-site-signup-stats');
export const SITE_ID = 'd4c74191-75fd-4a99-9b0f-b807d3e5c836';
export const COLL = 'SignupStats';
const ORG = 'sterling-mga';
const h = s => crypto.createHash('sha1').update(String(s)).digest('hex').slice(0, 20);

export function buildRows(dir = DIR) {
  const read = f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  const stats = read('stats.json'), events = read('events.json'), members = read('members-by-season.json');
  const rows = [];
  for (const y of Object.keys(stats.years).sort()) {
    const s = stats.years[y];
    rows.push({ _id: 'ss-s-' + y, kind: 'season', organizationId: ORG, oldSite: true, key: String(y), season: Number(y), title: y + ' season', data: { summary: s.summary || {}, byMonth: s.byMonth || [] } });
  }
  for (const e of events) {
    rows.push({ _id: 'ss-e-' + h(e.id), kind: 'event', organizationId: ORG, oldSite: true, key: e.id, season: e.season, family: e.family || '', title: e.title || '', date: e.date || '', data: e });
  }
  const seen = {}; // the old site lists a few names twice in a season (two accounts): both rows are kept, numbered in file order
  for (const m of members) {
    const k0 = m.season + '|' + m.name, n = seen[k0] = (seen[k0] || 0) + 1;
    rows.push({ _id: 'ss-m-' + h(n > 1 ? k0 + '|' + n : k0), kind: 'member', organizationId: ORG, oldSite: true, key: m.season + '|' + m.name, season: m.season, name: m.name, last: m.last || '', data: { first: m.first || '', events: m.events || 0, web: m.web || 0, proShop: m.proShop || 0 } });
  }
  return rows;
}

async function api(method, p, body) {
  const r = await fetch('https://www.wixapis.com' + p, { method, headers: { Authorization: process.env.WIX_API_KEY, 'wix-site-id': SITE_ID, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text();
  if (!r.ok) throw new Error('Wix API ' + method + ' ' + p + ' -> ' + r.status + ' ' + t.slice(0, 300));
  return t ? JSON.parse(t) : {};
}

async function existingIds() {
  const ids = new Set();
  for (let off = 0; off < 100000; off += 1000) {
    const r = await api('POST', '/wix-data/v2/items/query', { dataCollectionId: COLL, query: { paging: { limit: 1000, offset: off } } });
    const items = r.dataItems || [];
    for (const it of items) ids.add(it.id || (it.data && it.data._id));
    if (items.length < 1000) break;
  }
  return ids;
}

export async function main(mode) {
  if (!['dryrun', 'apply'].includes(mode)) throw new Error('mode must be dryrun or apply');
  const rows = buildRows();
  const count = k => rows.filter(r => r.kind === k).length;
  console.log('rows from the repo: season ' + count('season') + ', event ' + count('event') + ', member ' + count('member'));
  if (!process.env.WIX_API_KEY) throw new Error('WIX_API_KEY is not set');
  const have = await existingIds();
  const todo = rows.filter(r => !have.has(r._id));
  console.log('already in ' + COLL + ': ' + have.size + '; to insert: ' + todo.length);
  if (mode !== 'apply') { console.log('dryrun: nothing written'); return; }
  let ok = 0, failed = 0;
  for (let i = 0; i < todo.length; i += 200) {
    const chunk = todo.slice(i, i + 200);
    const r = await api('POST', '/wix-data/v2/bulk/items/insert', { dataCollectionId: COLL, dataItems: chunk.map(x => ({ id: x._id, data: x })) });
    const m = r.bulkActionMetadata || {}; ok += m.totalSuccesses || 0; failed += m.totalFailures || 0;
  }
  console.log('inserted ' + ok + ', failed ' + failed);
  const after = await existingIds();
  console.log('now in ' + COLL + ': ' + after.size + ' (repo rows ' + rows.length + ')');
  if (failed) process.exitCode = 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv[2]).catch(e => { console.error(String(e.message || e)); process.exit(1); });
