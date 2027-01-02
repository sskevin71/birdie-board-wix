// A golfer's own games page ("Kevin's Games", Kevin, Dec 25 2026): his tee times as games, the friends he invites, and who is coming.
// Pure helpers only (no Wix calls), so tests/local/games-core.mjs checks them in Node. Reads and writes: backend/games.js.
// Kept where:
//   Events row        one per game: organizationId, title, startDate (that day), startTime '10:38 AM' (endTime the same when it has one), courseId, courseName,
//                     location, fieldLimit (spots, the host counted), status, description (the note everyone sees)
//   Entries row       one per answer, _id kg-<event>-<person>: status entered | waitlist (yes) or cancelled (no). So scoring, Make groups
//                     and printed cards find the players the same way as on any other event.
//   BBSStore row      bbsGames~<group>: the invited people (name, phone, email) and the private link's key. Readable by the server only.
//                     (Organizations rows can be read by anyone, so nothing private goes there.)
//   BBSStore row      bbsGameInv~<event>: who the host picked for that one game (Kevin, Jan 1 2027: "I only want to invite certain golfers on certain
//                     days"): { picks: { <golfer>: { at, t: { at, via: 'site' | 'phone', err } } } }. A golfer sees and answers only the games he is
//                     picked for. A golfer who already answered a game is on it without a pick, so no answer was lost when this came in.
/** A refusal in words meant for the golfer. The live site hides the text of any other error, so games.web.js answers these instead of throwing them. */
export class Say extends Error {}
export const HOST = 'host';
export const MAX_PEOPLE = 60, MAX_SPOTS = 24;
const str = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const lc = v => String(v || '').trim().toLowerCase();

export const isDay = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s + 'T12:00:00Z'));
/** '10:38 AM' (how events keep it) or '10:38' as '10:38' on a 24-hour clock; '' when it is no time. */
export function to24(v) { const m = String(v || '').trim().match(/^(\d{1,2}):([0-5]\d)\s*([AP]M)?$/i); if (!m) return ''; let h = +m[1]; if (m[3]) { if (h < 1 || h > 12) return ''; h = h % 12 + (/p/i.test(m[3]) ? 12 : 0); } return h > 23 ? '' : String(h).padStart(2, '0') + ':' + m[2]; }
export function to12(t) { const h = +String(t).slice(0, 2); return t ? (h % 12 || 12) + ':' + String(t).slice(3) + (h < 12 ? ' AM' : ' PM') : ''; }
export const isTime = s => typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
export function dayOf(d) { if (!d) return ''; const x = new Date(d && d.$date ? d.$date : d); return isNaN(x) ? '' : x.toISOString().slice(0, 10); }
/** Now on the clock in Houston: { day: 'YYYY-MM-DD', time: 'HH:MM' }. */
export function centralNow(now) {
  const p = {};
  new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
    .formatToParts(now || new Date()).forEach(x => { p[x.type] = x.value; });
  return { day: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
}
export function keyOk(k) { return /^[a-z0-9-]{2,60}-[a-f0-9]{20}$/.test(String(k || '')); }
/** The group a link belongs to: the part of its key before the last dash. */
export function keyOrg(k) { return keyOk(k) ? String(k).replace(/-[a-f0-9]{20}$/, '') : ''; }
export function entryId(eventId, pid) { return 'kg-' + eventId + '-' + pid; }

/** A new person's id from the name ("sample-player", then "sample-player-2"). */
export function personId(name, people) {
  const base = lc(name).normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'golfer';
  const used = new Set((people || []).map(p => p.id).concat(HOST));
  let id = base, n = 2; while (used.has(id)) id = base + '-' + n++;
  return id;
}
/** Checks what the host typed for a person. Returns { name, phone, email } or throws in plain words. */
export function cleanPerson(f, people, exceptId) {
  const name = str(f && f.name, 60), phone = str(f && f.phone, 24), email = lc(str(f && f.email, 120));
  if (name.length < 2) throw new Say('Type the golfer’s name.');
  if (phone && phone.replace(/\D/g, '').length < 10) throw new Say('That phone number looks short. Use 10 digits, or leave it blank.');
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw new Say('Check the email address, or leave it blank.');
  if ((people || []).some(p => p.id !== exceptId && lc(p.name) === lc(name))) throw new Say(name + ' is already on your list.');
  return { name, phone, email };
}
/** Checks what the host picked for a game. Returns the Events fields or throws in plain words. */
export function cleanGame(f) {
  const x = f || {}, course = str(x.course, 120), spots = Number(x.spots);
  if (!isDay(x.day)) throw new Say('Pick the day.');
  if (!isTime(x.start)) throw new Say('Pick the tee time.');
  if (x.end && (!isTime(x.end) || x.end <= x.start)) throw new Say('The end time has to be after the start time.');
  if (course.length < 2) throw new Say('Pick the course.');
  if (!Number.isInteger(spots) || spots < 2 || spots > MAX_SPOTS) throw new Say('Pick how many can play, you included.');
  return { startDate: new Date(x.day + 'T12:00:00Z'), season: Number(x.day.slice(0, 4)), startTime: to12(x.start), endTime: to12(x.end || ''), courseId: str(x.courseId, 200), courseName: course,
    location: str(x.where, 160), fieldLimit: spots, description: str(x.note, 300) };
}

/** Whose answer a saved row is. Rows made on other screens have no gamesPid: the host's own spot (isHost) and names on the list are matched. */
export function tagRows(entries, people, hostName) {
  return (entries || []).map(e => {
    if (!e || e.gamesPid) return e;
    const n = lc(e.guestName || e.playerName), p = e.isHost || n === lc(hostName) ? { id: HOST } : (people || []).find(x => lc(x.name) === n);
    return p ? Object.assign({}, e, { gamesPid: p.id }) : e;
  });
}
/** Everyone who said yes, first answer first (the host is always first). Only the first `cap` have a spot; the rest wait in that order. */
export function rank(entries, cap) {
  const at = e => { const t = e.signedUpAt ? new Date(e.signedUpAt.$date || e.signedUpAt).getTime() : 0; return isNaN(t) ? 0 : t; };
  const yes = (entries || []).filter(e => e && (e.status === 'entered' || e.status === 'waitlist'))
    .sort((a, b) => (b.gamesPid === HOST) - (a.gamesPid === HOST) || at(a) - at(b) || String(a._id).localeCompare(String(b._id)));
  const n = Number(cap) > 0 ? Number(cap) : yes.length;
  return { in: yes.slice(0, n), wait: yes.slice(n) };
}
/** Which saved rows have the wrong status now (a spot opened or filled): [[row, 'entered' | 'waitlist']]. */
export function statusFixes(entries, cap) {
  const r = rank(entries, cap);
  return r.in.filter(e => e.status !== 'entered').map(e => [e, 'entered']).concat(r.wait.filter(e => e.status !== 'waitlist').map(e => [e, 'waitlist']));
}
const slug = n => String(n || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
/** The course vote on a simulator game (Kevin, Dec 25 2026: "make that a voting option ... click on it and see what kind of game it is, see where it's played").
 *  Lives in Events.details.vote = { opts: [...], pick }. Each golfer who is in or waiting has one vote, kept on his own Entries row (gamesVote). */
export function cleanVote(opts) {
  if (!Array.isArray(opts) || opts.length < 2 || opts.length > 8) throw new Say('A vote needs 2 to 8 courses.');
  const seen = new Set();
  return opts.map(o => {
    const x = o || {}, name = str(x.name, 80), id = slug(name), img = str(x.img, 300);
    if (name.length < 3 || !id || seen.has(id)) throw new Say('Each course needs its own name.');
    seen.add(id);
    return { id, name, where: str(x.where, 80), par: Number(x.par) > 0 ? Number(x.par) : null, yards: str(x.yards, 80), about: str(x.about, 300), easy: str(x.easy, 200), img: /^https:\/\//.test(img) ? img : '', credit: str(x.credit, 120) };
  });
}
function voteView(ev, live, who) {
  const v = (ev.details || {}).vote; if (!v || !Array.isArray(v.opts) || !v.opts.length) return null;
  return { pick: v.opts.some(o => o.id === v.pick) ? v.pick : '', opts: v.opts.map(o => ({ ...o, votes: live.filter(e => e.gamesPid && e.gamesVote === o.id).map(who) })) };
}
/** Does this saved row say something (in, waiting or can't make it)? A cleared answer does not. */
const answered = e => e.status !== 'cancelled' || e.gamesAnswer === 'no';
/** Is this golfer on this game: picked for it by the host, or already answered? `rows` = the game's tagged rows. */
export function onGame(pid, picks, rows) { return !!(picks || {})[pid] || (rows || []).some(e => e.gamesPid === pid && answered(e)); }
/** The "are you in?" text for one game, with {first} and {link} to fill in. Plain letters only, so it stays a one-cent part each. fromSite: it comes
 *  from the business number, so it says who is asking. */
export function askText(g, hostName, fromSite) {
  const day = new Date(g.day + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' });
  return 'Hi {first}' + (fromSite ? ", it's " + hostName + '. Are' : ', are') + ' you in for golf on ' + day + (g.start ? ' at ' + to12(g.start) : '') + (g.course ? ', ' + g.course : '') + '? Tap here to say if you are in or not: {link}';
}
/** One game as the page shows it. `people` = the host's golfers; `entries` = this game's rows (players added on other screens count too); `picks` = who the
 *  host picked for it. quiet = picked and not answered yet; a golfer who was not picked is not on the game at all. */
export function gameView(ev, entries, people, hostName, picks, now) {
  const rows = tagRows(entries, people, hostName), start = to24(ev.startTime), end = to24(ev.endTime);
  if (!rows.some(e => e.gamesPid === HOST)) rows.push({ _id: entryId(ev._id, HOST), gamesPid: HOST, guestName: hostName, status: 'entered' });
  const cap = Number(ev.fieldLimit) > 0 ? Number(ev.fieldLimit) : null, r = rank(rows, cap), byId = new Map((people || []).map(p => [p.id, p.name]));
  const who = e => ({ id: e.gamesPid || '', name: e.gamesPid === HOST ? hostName : (byId.get(e.gamesPid) || str(e.guestName || e.playerName, 60)) });
  const out = rows.filter(e => e.status === 'cancelled' && e.gamesPid && e.gamesAnswer === 'no' && (e.gamesPid === HOST || byId.has(e.gamesPid))).map(who);
  const said = new Set(rows.filter(answered).map(e => e.gamesPid).filter(Boolean)), asked = picks || {};
  const day = dayOf(ev.startDate), t = centralNow(now), cancelled = /^cancel/i.test(String(ev.status || ''));
  return { id: ev._id, title: str(ev.title, 120), day, start, end, course: str(ev.courseName, 120), courseId: str(ev.courseId, 200), where: str(ev.location, 160),
    note: str(typeof ev.description === 'string' ? ev.description.replace(/<[^>]+>/g, ' ') : '', 300), spots: cap, left: cap == null ? null : Math.max(0, cap - r.in.length),
    in: r.in.map(who), wait: r.wait.map(who), out, quiet: (people || []).filter(p => asked[p.id] && !said.has(p.id)).map(p => ({ id: p.id, name: p.name })),
    vote: voteView(ev, r.in.concat(r.wait), who), cancelled, started: day < t.day || (day === t.day && !!start && start <= t.time) };
}
/** Games to show: today and later, soonest first. */
export function upcoming(events, now) {
  const today = centralNow(now).day;
  return (events || []).filter(e => { const d = dayOf(e.startDate); return d && d >= today && String(e.status || '') !== 'draft'; })
    .sort((a, b) => dayOf(a.startDate).localeCompare(dayOf(b.startDate)) || to24(a.startTime).localeCompare(to24(b.startTime)));
}
