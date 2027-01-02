// A golfer's own games page (Kevin, Dec 25 2026): the reads and writes behind backend/games.web.js. Pure rules: backend/gamesCore.js.
// Only groups whose Organizations row has settings.games = true have the page. Sends nothing to anybody.
import wixData from 'backend/safeData'; // wix-data with writes that cannot lose anything (Kevin, Dec 29 2026)
import { currentMember } from 'wix-members-backend';
import { randomBytes } from 'crypto';
import { nameFix } from 'public/golferName';
import { PLATFORM_OWNER_ID, ownerRow, viewAsOf, auditIfOwner } from 'backend/owner';
import { Say, HOST, MAX_PEOPLE, keyOk, keyOrg, entryId, personId, cleanPerson, cleanGame, statusFixes, tagRows, gameView, upcoming, dayOf, to12 } from 'backend/gamesCore';

const SA = { suppressAuth: true };
const FRESH = { suppressAuth: true, consistentRead: true };
const COLL = 'BBSStore';
const lc = v => String(v || '').trim().toLowerCase();
const bookId = org => 'bbsGames~' + org;

/** The group's book: { host, key, people: [{ id, name, phone, email }] }. */
async function readBook(orgId) {
  const row = await wixData.get(COLL, bookId(orgId), FRESH).catch(() => null), d = (row && row.data) || {};
  return { host: String(d.host || ''), key: String(d.key || ''), people: Array.isArray(d.people) ? d.people.filter(p => p && p.id && p.name) : [] };
}
async function saveBook(orgId, b, by) {
  await wixData.save(COLL, { _id: bookId(orgId), title: 'bbsGames/' + orgId, path: 'bbsGames/' + orgId, parent: 'bbsGames', docId: orgId, scope: 'bbsGames', data: b, updatedBy: String(by || '') }, SA);
}
/** The signed-in person: { emails, owner } or null. While the owner is viewing as someone, he is that person here too. */
async function viewer() {
  const m = await currentMember.getMember({ fieldsets: ['FULL'] }).catch(() => null);
  if (!m || !m._id) return null;
  if (m._id === PLATFORM_OWNER_ID) { const as = viewAsOf(await ownerRow()); return as ? { emails: new Set([lc(as.email)]), owner: false } : { emails: new Set([lc(m.loginEmail)]), owner: true }; }
  const mine = (await wixData.query('Members').eq('wixMemberId', m._id).limit(20).find(SA).catch(() => ({ items: [] }))).items;
  return { emails: new Set([lc(m.loginEmail), ...mine.map(x => lc(x.email))].filter(Boolean)), owner: false };
}
/** board.web.js _gRole: is one of these emails on this group's invited list? (the group then shows under his My groups) */
export async function invitedByEmail(org, emails) {
  if (!org || !(org.settings || {}).games) return false;
  return (await readBook(org._id)).people.some(p => p.email && emails.has(lc(p.email)));
}
/** The golfers on these games pages, for an organizer adding someone (board.web.js golferFind decides which pages he runs). */
export async function gamesBooks(orgIds) { return Promise.all((orgIds || []).map(async org => ({ org, people: (await readBook(org)).people }))); }
const GONE = 'This link does not work any more. Ask for the new one.';
/** Who is asking, by log-in or by the private link. Throws in plain words when it is neither. */
async function ctx(q) {
  const x = q || {}, orgId = x.key ? keyOrg(x.key) : String(x.org || '');
  if (x.key && !keyOk(x.key)) throw new Say(GONE);
  const org = orgId ? await wixData.get('Organizations', orgId, SA).catch(() => null) : null;
  if (!org || !(org.settings || {}).games) throw new Say(x.key ? GONE : 'Group not found.');
  const book = await readBook(orgId), v = await viewer(), hostName = book.host || org.title || 'Host';
  const admin = !!v && (v.owner || ((org.settings.adminList || []).some(a => v.emails.has(lc(a.email)))));
  if (admin) return { org, book, hostName, role: 'host', me: HOST };
  const mine = v ? book.people.find(p => p.email && v.emails.has(lc(p.email))) : null;
  if (mine) return { org, book, hostName, role: 'player', me: mine.id };
  if (x.key && book.key && x.key === book.key) return { org, book, hostName, role: 'link', me: '' };
  throw new Say(x.key ? GONE : 'This page is for the golfers invited to these games.');
}
const eventsOf = async orgId => (await wixData.query('Events').eq('organizationId', orgId).ge('startDate', new Date(Date.now() - 2 * 864e5)).limit(200).find(FRESH)).items;
const entriesOf = async ids => {
  if (!ids.length) return [];
  let r = await wixData.query('Entries').hasSome('eventId', ids).limit(500).find(FRESH), out = r.items;
  while (r.hasNext()) { r = await r.next(); out = out.concat(r.items); }
  return out;
};

/** Everything the page shows. Phones, emails and the link go to the host only. */
async function page(c) {
  const evs = upcoming(await eventsOf(c.org._id)), ents = await entriesOf(evs.map(e => e._id)), host = c.role === 'host';
  return { org: c.org._id, host: c.hostName, role: c.role, me: c.me,
    people: c.book.people.map(p => host ? { id: p.id, name: p.name, phone: p.phone || '', email: p.email || '' } : { id: p.id, name: p.name }),
    games: evs.map(e => gameView(e, ents.filter(x => x.eventId === e._id), c.book.people, c.hostName)),
    link: host ? c.book.key : '' };
}
export async function gamesRead(q) { return page(await ctx(q)); }

/** One person's answer for one game. The host answers for anybody; a signed-in golfer for himself; with the link, for the name he tapped. */
export async function gamesSetAnswer(q, eventId, pid, answer) {
  const c = await ctx(q), id = c.role === 'player' ? c.me : String(pid || '');
  if (!['yes', 'no', ''].includes(answer)) throw new Say('Pick I’m in or Can’t make it.');
  const person = id === HOST ? (c.role === 'host' ? { id: HOST, name: c.hostName } : null) : c.book.people.find(p => p.id === id);
  if (!person) throw new Say('Tap your name first.');
  const ev = await wixData.get('Events', String(eventId || ''), FRESH).catch(() => null);
  if (!ev || ev.organizationId !== c.org._id) throw new Say('That game is not on the list any more.');
  const g = gameView(ev, [], [], c.hostName);
  if (g.cancelled) throw new Say('That game was cancelled.');
  if (g.started && c.role !== 'host') throw new Say('That game has already started.');
  await putEntry(c, ev, HOST, c.hostName, null); // the host has a row too, so scoring finds him
  await putEntry(c, ev, person.id, person.name, answer);
  await settle(c, ev);
  return page(c);
}
/** One vote each for the simulator course, changeable until the host picks. Only a golfer who is in or waiting votes, and his vote stops counting if he drops out. */
export async function gamesSetVote(q, eventId, pid, opt) {
  const c = await ctx(q), id = c.role === 'player' ? c.me : String(pid || '');
  if (!(id === HOST ? c.role === 'host' : c.book.people.some(p => p.id === id))) throw new Say('Tap your name first.');
  const ev = await wixData.get('Events', String(eventId || ''), FRESH).catch(() => null), v = ev && ev.organizationId === c.org._id ? (ev.details || {}).vote : null;
  if (!v || !(v.opts || []).some(o => o.id === opt)) throw new Say('That vote is not on the list any more.');
  const g = gameView(ev, [], [], c.hostName);
  if (g.cancelled) throw new Say('That game was cancelled.');
  if (v.pick) throw new Say('The course is already picked.');
  if (g.started && c.role !== 'host') throw new Say('That game has already started.');
  if (id === HOST) await putEntry(c, ev, HOST, c.hostName, null);
  const row = (await rowsOf(c, ev._id)).find(e => e.gamesPid === id && (e.status === 'entered' || e.status === 'waitlist'));
  if (!row) throw new Say('Tap I’m in first, then vote.');
  if (row.gamesVote !== opt) { row.gamesVote = opt; await wixData.update('Entries', row, SA); }
  return page(c);
}
const rowsOf = async (c, eventId) => tagRows(await entriesOf([eventId]), c.book.people, c.hostName);
async function putEntry(c, ev, pid, name, answer, again) {
  const _id = entryId(ev._id, pid), cur = (await rowsOf(c, ev._id)).find(e => e.gamesPid === pid) || null, live = !!cur && (cur.status === 'entered' || cur.status === 'waitlist');
  if (answer === null && cur) return;
  const yes = answer === null || answer === 'yes';
  if (cur && ((yes && live) || (answer === 'no' && cur.gamesAnswer === 'no') || (answer === '' && !live && !cur.gamesAnswer))) return; // same answer again: his place in line stays
  const row = cur || { _id, organizationId: c.org._id, eventId: ev._id, memberId: null, playerName: null, guestName: name, isGuest: true, teamId: null, feeOwed: 0, feeCharged: false,
    tournamentHandicap: 0, guestNoHandicap: true, handicapSource: 'guest with no handicap: plays gross', gamesPid: pid };
  if (!row.playerName) row.guestName = name; row.gamesAnswer = yes ? 'yes' : answer; row.status = yes ? (cur && cur.status === 'entered' ? 'entered' : 'waitlist') : 'cancelled';
  if (yes) row.signedUpAt = new Date();
  // Two people answering at the same moment can both make the host's row (same id): the second one reads it again and carries on.
  try { await wixData.save('Entries', row, SA); }
  catch (e) { if (cur || again || !(await wixData.get('Entries', _id, FRESH).catch(() => null))) throw e; await putEntry(c, ev, pid, name, answer, true); }
}
/** The first `spots` who said yes are in, the rest wait: put every row's status right after any change. */
async function settle(c, ev) {
  for (const [row, status] of statusFixes(await rowsOf(c, ev._id), ev.fieldLimit)) { row.status = status; await wixData.update('Entries', row, SA); }
}

/** The host's own changes: people, games and the link. */
export async function gamesHostDo(q, action, f) {
  const c = await ctx(q), x = /Person$/.test(action) && f && f.name !== undefined ? { ...f, name: nameFix(f.name) } : f || {}, b = c.book;
  if (c.role !== 'host') throw new Say('Only the host can change this.');
  const by = c.hostName;
  const ownGame = async () => { const e = await wixData.get('Events', String(x.id || ''), FRESH).catch(() => null); if (!e || e.organizationId !== c.org._id) throw new Say('That game is not on the list any more.'); return e; };
  if (action === 'addPerson') {
    if (b.people.length >= MAX_PEOPLE) throw new Say('The list is full (' + MAX_PEOPLE + ' golfers).');
    const p = cleanPerson(x, b.people); b.people.push({ id: personId(p.name, b.people), ...p }); await saveBook(c.org._id, b, by);
  } else if (action === 'editPerson') {
    const p = b.people.find(y => y.id === x.id); if (!p) throw new Say('That golfer is not on your list any more.');
    Object.assign(p, cleanPerson(x, b.people, p.id)); await saveBook(c.org._id, b, by);
  } else if (action === 'removePerson') {
    const id = String(x.id || ''); if (!b.people.some(y => y.id === id)) throw new Say('That golfer is not on your list any more.');
    for (const e of upcoming(await eventsOf(c.org._id))) { const r = (await rowsOf(c, e._id)).find(y => y.gamesPid === id && y.status !== 'cancelled'); if (r) { r.status = 'cancelled'; r.gamesAnswer = ''; await wixData.update('Entries', r, SA); await settle(c, e); } }
    b.people = b.people.filter(y => y.id !== id); await saveBook(c.org._id, b, by);
  } else if (action === 'saveGame') {
    const g = cleanGame(x);
    if (x.id) { const e = await ownGame(); await wixData.update('Events', Object.assign(e, g), SA); await settle(c, e); }
    else {
      const same = (await eventsOf(c.org._id)).some(e => dayOf(e.startDate) === x.day && e.startTime === to12(x.start) && lc(e.courseName) === lc(g.courseName) && !/^cancel/i.test(e.status || ''));
      if (same) throw new Say('That game is already on your list.');
      await wixData.insert('Events', { organizationId: c.org._id, title: new Date(x.day + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' }) + ' at ' + g.courseName, status: 'open', format: 'Stroke play', startType: 'Tee times', teamSize: 1,
        entryFee: 0, onlineSignup: false, guestsAllowed: true, publicListing: false, countsForPOY: false, countsForHandicap: false, details: { waitlist: true, waitlistFill: 'inOrder' }, ...g } /* the same settings as scripts/own-games.mjs: never an MGA event */, SA);
    }
  } else if (action === 'votePick') { // the host picks the course (closes the vote); no course opens it again
    const e = await ownGame(), v = (e.details || {}).vote, o = String(x.opt || '');
    if (!v || (o && !v.opts.some(y => y.id === o))) throw new Say('That vote is not on the list any more.');
    e.details = { ...e.details, vote: { ...v, pick: o } }; await wixData.update('Events', e, SA);
  } else if (action === 'cancelGame') { const e = await ownGame(); e.status = x.undo ? 'open' : 'cancelled'; await wixData.update('Events', e, SA);
  } else if (action === 'newLink') { b.key = c.org._id + '-' + randomBytes(10).toString('hex'); await saveBook(c.org._id, b, by);
  } else throw new Say('Unknown action');
  await auditIfOwner('Games page: ' + action, c.org._id, String(x.name || x.course || x.id || ''));
  return page(c);
}

