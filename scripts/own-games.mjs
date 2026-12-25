// One golfer's own games (Kevin, Dec 25 2026: "Create the games on those dates"): adds a golfer's own group and his casual
// games to the site, through the repo. Run by .github/workflows/own-games.yml.
//
// THIS REPO IS PUBLIC. The real dates, places and names never go in a commit, a test or a log: together they say when a person
// is away from home. They are handed to the workflow as its `games` input; this script reads that input from the event file
// GitHub gives the job and logs counts only.
//
// What a game here is NOT: a Sterling MGA event. Its group is not the MGA, countsForPOY and countsForHandicap are false (a
// member's own-ball score in ANY group is read by mga.web.js _myHcpMath unless the event says countsForHandicap false), no
// entry fee, not on the public list, and no automatic emails (settings.autoEmailsFrom).
//
// Input: { group: { id, title }, games: [{ date: 'YYYY-MM-DD', time: '10:38 AM', end?: '3:00 PM', title?, course: 'sterling' | null, courseName,
//          location?, tee?, format?, spots, note? }], host?: { memberId, name } }
//   Only adds what is missing. A game that is on the site is never changed. remove: true takes the games off again, but never a
//   game that somebody other than the host has signed up for or that has a score.
//   mode set: changes only the format (setFormat) or the number of spots (setSpots) of games already on the site, for each game in
//   the input that has one (Kevin, Dec 25 2026: "leave the format open", "Raise it to 8"). dryrun says how many would change.
//   Spots stop when somebody is on the wait list: the games page moves people up, this script does not.
// usage: WIX_API_KEY=... node scripts/own-games.mjs dryrun|apply|remove|set
import fs from 'fs'; import { pathToFileURL } from 'url';
import { courseHandicap } from '../src/backend/handicaps.js';

const API = 'https://www.wixapis.com/wix-data/v2/items';
const SITE_ID = 'd4c74191-75fd-4a99-9b0f-b807d3e5c836'; // My Site 3 (BUILD-AGENT.md)
export const NO_AUTO_EMAILS = '2099-01-01';
const s = (v, n) => String(v == null ? '' : v).replace(/[<>]/g, ' ').trim().slice(0, n);

/** Problems with the input, in words that name no date or place (the log is public). */
export function problems(input) {
  const out = [], g = (input && input.group) || {}, games = (input && input.games) || [];
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(String(g.id || ''))) out.push('the group needs an id like first-last');
  if (/^sterling-/.test(String(g.id || ''))) out.push('a golfer\'s own games never go in a Sterling club group');
  if (!s(g.title, 80)) out.push('the group needs a title');
  if (!Array.isArray(games) || !games.length) out.push('no games');
  const seen = new Set();
  (Array.isArray(games) ? games : []).forEach((x, i) => {
    const n = 'game ' + (i + 1);
    const d = new Date(String(x.date) + 'T12:00:00Z');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(x.date || '')) || isNaN(d) || d.toISOString().slice(0, 10) !== x.date) out.push(n + ': date');
    if (!/^(1[0-2]|[1-9]):[0-5]\d (AM|PM)$/.test(String(x.time || ''))) out.push(n + ': time');
    if (x.end && !/^(1[0-2]|[1-9]):[0-5]\d (AM|PM)$/.test(String(x.end))) out.push(n + ': end time');
    if (!s(x.courseName, 120)) out.push(n + ': place');
    if (!(Number.isInteger(x.spots) && x.spots >= 1 && x.spots <= 144)) out.push(n + ': spots');
    if (x.setSpots != null && !(Number.isInteger(x.setSpots) && x.setSpots >= 2 && x.setSpots <= 24)) out.push(n + ': new spots');
    const id = gameId(g, x); if (seen.has(id)) out.push(n + ': same day and time as another'); seen.add(id);
  });
  if (/@|\b\d{3}[-. )]*\d{3}[-. ]*\d{4}\b/.test(JSON.stringify(input || {}))) out.push('an email or phone number is in the input: take it out');
  return out;
}

export const gameId = (group, x) => [group.id, x.date, String(x.time || '').toLowerCase().replace(/[^0-9apm]/g, '')].join('-');

/** The golfer's group is his one tile in My Event Center (My groups). settings.games turns its screen into the games page once that page is live. */
export function groupRow(input) {
  const g = input.group;
  return { _id: g.id, slug: g.id, title: s(g.title, 80), type: 'individual golfer', homeCourse: '', feeHandling: 'off-platform', rosterLogin: false,
    settings: { organizer: s(g.title, 80), notMGA: true, countsForPOY: false, games: true, adminList: [], pendingAdmins: [], autoEmailsFrom: NO_AUTO_EMAILS } };
}

export function gameRow(input, x) {
  const g = input.group, when = x.date + 'T12:00:00Z'; // the site keeps a game's day at 12:00 UTC
  return { _id: gameId(g, x), organizationId: g.id, title: s(x.title || x.courseName, 120), season: Number(x.date.slice(0, 4)),
    startDate: { $date: when }, endDate: null, startTime: x.time, endTime: s(x.end, 8), startType: 'Tee times',
    courseId: x.course ? 'courses:' + s(x.course, 100) : '', courseName: s(x.courseName, 120), location: s(x.location, 160), teeName: x.course ? s(x.tee || 'White', 60) : '',
    format: s(x.format || 'Stroke play', 300), description: s(x.note, 4000), teamSize: 1, fieldLimit: x.spots, status: 'open',
    entryFee: 0, onlineSignup: false, guestsAllowed: true, publicListing: false, countsForPOY: false, countsForHandicap: false,
    details: { waitlist: true, waitlistFill: 'inOrder' } }; // a full game takes a wait list; the first one waiting gets a spot that opens (Kevin, Dec 25 2026)
}

/** The host's own spot. His handicap is the plain Course Handicap from the game's tee, never the MGA Competition Handicap (Kevin, Dec 15 2026),
 *  and it is locked so the hourly handicap job (which would use the MGA one) leaves it. No course card = no handicap yet. */
export function hostRow(input, x, tee, index, now) {
  const has = tee && index != null && isFinite(Number(index));
  const ch = has ? courseHandicap(Number(index), tee) : null;
  const id = gameId(input.group, x);
  return { _id: id + '-host', organizationId: input.group.id, eventId: id, teamId: null, memberId: input.host.memberId, playerName: s(input.host.name, 120), guestName: null,
    isGuest: false, isHost: true, status: 'entered', signedUpAt: { $date: now.toISOString() }, feeOwed: 0, feeCharged: false, partnerPending: false, waitlistPosition: null,
    tournamentHandicap: ch, courseHandicapUsed: ch, indexUsed: has ? Number(index) : null, handicapSource: ch == null ? 'no course card' : 'Course Handicap', handicapLocked: true, handicapLockedAt: { $date: now.toISOString() } };
}

export async function runOwnGames({ input, req, mode, now }) {
  const lines = [], bad = problems(input); let done = 0, failed = 0; now = now || new Date();
  if (bad.length) return { lines: bad.map(b => 'FAIL ' + b), done, failed: bad.length };
  const dry = mode !== 'apply' && mode !== 'remove' && mode !== 'set', removing = mode === 'remove' || (dry && input.remove === true);
  const query = async (coll, filter) => { const out = []; for (let offset = 0; ; offset += 100) { const r = await req('POST', API + '/query', { dataCollectionId: coll, query: { filter, paging: { limit: 100, offset } }, consistentRead: true }); const it = ((r && r.dataItems) || []).map(i => i.data); out.push(...it); if (it.length < 100) return out; } };
  const byId = async (coll, id) => (await query(coll, { _id: { $eq: id } }))[0] || null;
  const insert = async (coll, row) => { if (!dry) await req('POST', API, { dataCollectionId: coll, dataItem: { id: row._id, data: row } }); done++; };
  const del = async (coll, id) => { if (!dry) await req('DELETE', API + '/' + encodeURIComponent(id) + '?dataCollectionId=' + coll); done++; };
  const verb = dry ? 'would ' : '';

  const ids = input.games.map(x => gameId(input.group, x));
  if (removing) {
    let off = 0, kept = 0;
    for (const id of ids) {
      if (!(await byId('Events', id))) continue;
      const ents = await query('Entries', { eventId: { $eq: id } }), scores = await query('Scores', { eventId: { $eq: id } });
      if (scores.length || ents.some(e => !e.isHost) || ents.some(e => Array.isArray(e.holeScores) && e.holeScores.some(h => h != null))) { kept++; continue; }
      for (const e of ents) await del('Entries', e._id);
      await del('Events', id); off++;
    }
    lines.push(verb + 'remove: games x' + off + (kept ? ', left alone because someone signed up or scored x' + kept : ''));
    return { lines, done, failed };
  }

  if (mode === 'set' || (dry && input.games.some(x => x.setFormat || x.setSpots))) {
    let set = 0, same = 0;
    for (const x of input.games) {
      if (!x.setFormat && !x.setSpots) continue;
      const cur = await byId('Events', gameId(input.group, x)), to = {};
      if (!cur || cur.organizationId !== input.group.id) { failed++; lines.push('FAIL a game to change is not on the site'); continue; }
      if (x.setFormat && cur.format !== s(x.setFormat, 300)) to.format = s(x.setFormat, 300);
      if (x.setSpots && cur.fieldLimit !== x.setSpots) {
        if ((await query('Entries', { eventId: { $eq: cur._id } })).some(e => e.waitlistPosition != null || /wait/i.test(String(e.status || '')))) { failed++; lines.push('FAIL somebody is on the wait list: change the spots on the games page'); continue; }
        to.fieldLimit = x.setSpots;
      }
      if (!Object.keys(to).length) { same++; continue; }
      if (!dry) await req('PATCH', API + '/' + encodeURIComponent(cur._id), { dataCollectionId: 'Events', patch: { dataItemId: cur._id, fieldModifications: Object.keys(to).map(k => ({ fieldPath: k, action: 'SET_FIELD', setFieldOptions: { value: to[k] } })) } });
      set++; done++;
    }
    lines.push(verb + 'change: games x' + set + (same ? ', already right x' + same : ''));
    return { lines, done, failed };
  }

  const org = await byId('Organizations', input.group.id);
  if (org && org.type !== 'individual golfer') return { lines: ['FAIL that group id is already another kind of client'], done, failed: 1 };
  if (!org) { await insert('Organizations', groupRow(input)); lines.push(verb + 'add: the golfer\'s own group'); } else lines.push('same: the golfer\'s own group is on the site (not changed)');
  if (org && !((org.settings || {}).autoEmailsFrom)) lines.push('note: automatic emails are not switched off on that group');

  let index = null; const tees = new Map();
  if (input.host) {
    const m = await byId('Members', input.host.memberId); if (!m) return { lines: lines.concat('FAIL the host is not on the site'), done, failed: 1 };
    const hs = (await query('Handicaps', { memberId: { $eq: input.host.memberId } })).filter(h => h.index != null && h.index !== '').sort((a, b) => new Date((b.asOf || {}).$date || b.asOf || 0) - new Date((a.asOf || {}).$date || a.asOf || 0));
    index = hs[0] ? Number(hs[0].index) : null;
  }
  let games = 0, there = 0, hosts = 0;
  for (const x of input.games) {
    const row = gameRow(input, x), cur = await byId('Events', row._id);
    if (x.course && !tees.has(x.course)) {
      if (!(await byId('Courses', x.course))) { failed++; lines.push('FAIL a game\'s course is not on the site'); continue; }
      tees.set(x.course, await query('Tees', { courseId: { $eq: x.course } }));
    }
    const tee = x.course ? tees.get(x.course).find(t => t.title === row.teeName) : null;
    if (x.course && !tee) { failed++; lines.push('FAIL a game\'s tee is not on the course card'); continue; }
    if (cur) there++; else { await insert('Events', row); games++; }
    if (input.host) { const mine = await query('Entries', { eventId: { $eq: row._id }, memberId: { $eq: input.host.memberId } }); if (!mine.length) { await insert('Entries', hostRow(input, x, tee, index, now)); hosts++; } }
  }
  lines.push(verb + 'add: games x' + games + (there ? ' (already there and not changed x' + there + ')' : '') + (input.host ? ', the host\'s own spot x' + hosts : ''));
  return { lines, done, failed };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const mode = process.argv[2] || 'dryrun', key = process.env.WIX_API_KEY;
  if (!key) { console.log('::error::WIX_API_KEY is not set; nothing done.'); process.exit(1); }
  let input; // read from the event file, never from an env value or an argument: GitHub prints those in the public log
  try { input = JSON.parse(JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8')).inputs.games); } catch (e) { console.log('::error::The games input is not readable.'); process.exit(1); }
  const req = async (method, url, body) => {
    const r = await fetch(url, { method, headers: { Authorization: key, 'wix-site-id': SITE_ID, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    const t = await r.text(); if (!r.ok) throw new Error('the site answered ' + r.status); // never the body: it can repeat the row
    return t ? JSON.parse(t) : {};
  };
  let out; try { out = await runOwnGames({ input, req, mode }); } catch (e) { console.log('::error::Stopped: ' + String(e.message || e).slice(0, 80)); process.exit(1); }
  out.lines.forEach(l => console.log(l));
  console.log((['apply', 'remove', 'set'].includes(mode) ? '' : 'DRY RUN, nothing written. ') + 'rows: ' + out.done + ', failures: ' + out.failed);
  process.exit(out.failed ? 1 : 0);
}
