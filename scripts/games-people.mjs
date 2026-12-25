// Turns on a golfer's own games page and puts his first golfers on it (Kevin, Dec 25 2026: "Give the invitees to invite").
// Run by .github/workflows/games-people.yml after scripts/own-games.mjs has added his group and games.
// THIS REPO IS PUBLIC, and so are its logs: names are handed in as the workflow's `people` input and never printed; a phone or email is
// never in the input: `from` names the golfer's own group on the site and his contact details are copied from there on the server side.
// Input: { group: 'first-last', host: 'First Last', people: [{ name, from?: 'group-id' }] }
//   Adds only what is missing: people already on the list, their contact details and the private link stay as they are. Sends nothing.
//   Optional votes: [{ day: 'YYYY-MM-DD', opts: [{ name, where, par, yards, about, easy, img, credit }] }] puts a course vote on that day's game.
// usage: WIX_API_KEY=... node scripts/games-people.mjs dryrun|apply
import fs from 'fs'; import { randomBytes } from 'crypto'; import { pathToFileURL } from 'url';
import { cleanPerson, personId, keyOk, cleanVote, dayOf } from '../src/backend/gamesCore.js';
const API = 'https://www.wixapis.com/wix-data/v2/items', SITE_ID = 'd4c74191-75fd-4a99-9b0f-b807d3e5c836'; // My Site 3 (BUILD-AGENT.md)
const lc = v => String(v || '').trim().toLowerCase();

export async function runPeople({ input, req, mode }) {
  const x = input || {}, dry = mode !== 'apply', lines = [], fail = t => ({ lines: ['FAIL ' + t], done: 0, failed: 1 });
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(String(x.group || '')) || /^sterling-/.test(x.group)) return fail('the group needs an id like first-last');
  if (!String(x.host || '').trim() || !Array.isArray(x.people) || !x.people.length) return fail('the host and the people are needed');
  if (/@|\b\d{3}[-. )]*\d{3}[-. ]*\d{4}\b/.test(JSON.stringify(x))) return fail('an email or phone number is in the input: take it out');
  const byId = async (coll, id) => { const r = await req('POST', API + '/query', { dataCollectionId: coll, query: { filter: { _id: { $eq: id } }, paging: { limit: 1 } }, consistentRead: true }); const i = (r.dataItems || [])[0]; return i ? i.data : null; };
  const save = async (coll, row) => { if (!dry) await req('POST', API + '/save', { dataCollectionId: coll, dataItem: { id: row._id, data: row } }); };
  const org = await byId('Organizations', x.group);
  if (!org) return fail('that group is not on the site yet: run Own games first');
  if (org.type !== 'individual golfer') return fail('that group is another kind of client');
  const id = 'bbsGames~' + x.group, row = await byId('BBSStore', id), book = Object.assign({ host: String(x.host).trim(), key: '', people: [] }, (row && row.data) || {});
  let added = 0, phones = 0, done = 0, filled = 0;
  // phoneFromLead: true fills in a missing phone from that same person's own request on the site (Leads, found by the exact name; one number only).
  const leadPhone = async name => { const r = await req('POST', API + '/query', { dataCollectionId: 'Leads', query: { filter: { title: { $eq: name } }, paging: { limit: 50 } }, consistentRead: true });
    const t = [...new Set((r.dataItems || []).map(i => String((i.data || {}).phone || '').replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '')).filter(x => x.length === 10))]; return t.length === 1 ? t[0].replace(/^(\d{3})(\d{3})(\d{4})$/, '$1-$2-$3') : ''; };
  for (const p of x.people) {
    const old = book.people.find(y => lc(y.name) === lc(p.name));
    if (old && (old.phone || !p.phoneFromLead)) continue;
    if (old) { const n = await leadPhone(p.name); if (!n) return fail('no single phone number was found for a golfer in the site\'s requests'); old.phone = cleanPerson({ name: old.name, phone: n, email: old.email }, book.people, old.id).phone; filled++; continue; }
    const src = p.from ? await byId('Organizations', String(p.from)) : null, own = src && src.type === 'individual golfer' ? ((src.settings || {}).adminList || []).filter(a => a.addedBy) : [];
    const c = own.length === 1 ? own[0] : {};
    let one; try { one = cleanPerson({ name: p.name, phone: c.cell || c.phone || '', email: c.email || '' }, book.people); } catch (e) { return fail('a name or contact on the list is not usable'); }
    book.people.push({ id: personId(one.name, book.people), ...one }); added++; if (one.phone) phones++;
  }
  const newKey = !keyOk(book.key); if (newKey) book.key = x.group + '-' + randomBytes(10).toString('hex');
  if (added || newKey || filled) { await save('BBSStore', { _id: id, title: 'bbsGames/' + x.group, path: 'bbsGames/' + x.group, parent: 'bbsGames', docId: x.group, scope: 'bbsGames', data: book, updatedBy: 'repo' }); done++; }
  // votes: [{ day: 'YYYY-MM-DD', opts: [{ name, where, par, yards, about, easy, img, credit }] }] puts a course vote on that day's game. Votes already cast stay.
  for (const v of x.votes || []) {
    let opts; try { opts = cleanVote(v.opts); } catch (e) { return fail('a course vote on the input is not usable'); }
    const r = await req('POST', API + '/query', { dataCollectionId: 'Events', query: { filter: { organizationId: { $eq: x.group } }, paging: { limit: 200 } }, consistentRead: true });
    const evs = (r.dataItems || []).map(i => i.data).filter(e => dayOf(e.startDate) === v.day && !/^cancel/i.test(e.status || ''));
    if (evs.length !== 1) return fail('the course vote needs exactly one game on that day (found ' + evs.length + ')');
    const e = evs[0], old = (e.details || {}).vote || {}, vote = { opts, pick: opts.some(o => o.id === old.pick) ? old.pick : '' };
    if (JSON.stringify(old) !== JSON.stringify(vote)) { e.details = Object.assign({}, e.details, { vote }); await save('Events', e); done++; }
    lines.push((dry ? 'would put' : 'put') + ' on: course vote with ' + opts.length + ' courses');
  }
  if (!(org.settings || {}).games) { org.settings = Object.assign({}, org.settings, { games: true }); await save('Organizations', org); done++; lines.push((dry ? 'would turn' : 'turned') + ' on the games page'); }
  lines.push((dry ? 'would add' : 'added') + ': golfers x' + added + ', with a phone x' + phones + ', phone filled in x' + filled + ', on the list now x' + book.people.length + (newKey ? ', private link made' : ', private link kept'));
  return { lines, done, failed: 0 };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const mode = process.argv[2] || 'dryrun', key = process.env.WIX_API_KEY;
  if (!key) { console.log('::error::WIX_API_KEY is not set; nothing done.'); process.exit(1); }
  let input; try { input = JSON.parse(JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8')).inputs.people); } catch (e) { console.log('::error::The people input is not readable.'); process.exit(1); }
  const req = async (method, url, body) => { const r = await fetch(url, { method, headers: { Authorization: key, 'wix-site-id': SITE_ID, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); const t = await r.text(); if (!r.ok) throw new Error('the site answered ' + r.status); return t ? JSON.parse(t) : {}; };
  let out; try { out = await runPeople({ input, req, mode }); } catch (e) { console.log('::error::Stopped: ' + String(e.message || e).slice(0, 80)); process.exit(1); }
  out.lines.forEach(l => console.log(l)); console.log((mode === 'apply' ? '' : 'DRY RUN, nothing written. ') + 'rows: ' + out.done); process.exit(out.failed ? 1 : 0);
}
