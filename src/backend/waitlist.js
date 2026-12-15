// Wait list for every MGA event sign-up (Kevin, Dec 15 2026): "every event for the MGA, every event ever, make sure that
// there's an allow wait list option, and that if the field is full, the wait list activates, and then if it's a two-man
// event and two players sign up, then it adds another team. If it's a four-man event, then it adds four people. If it's
// a singles event, it adds one person as somebody drops off ... those should all be options."
//
// Settings live on the event row's details (the /board event form, Basics):
//   details.waitlist       false = no wait list (a full field refuses new sign-ups); anything else = wait list on
//   details.waitlistFill   'whole'   (default) a team comes off the wait list only with all its players; a short team
//                                    keeps its place and the next full team goes in
//                          'inOrder' strictly in wait list order, short teams included
//   details.fieldCounts    'teams'   (default for team events) the field size is a number of teams
//                          'players' the field size is a number of players (a 124 field = 62 two-man teams)
// Pure functions only: mga.web.js and board.web.js do the reading, writing and messages.

const LIVE = ['entered', 'waitlist'];

/** The event's wait list settings, with the defaults filled in. */
export function waitlistRules(ev) {
  const d = (ev && ev.details && typeof ev.details === 'object') ? ev.details : {};
  const teamSize = Math.max(1, Number(ev && ev.teamSize) || 1);
  const limit = Number(ev && ev.fieldLimit) > 0 ? Number(ev.fieldLimit) : null;
  return {
    on: d.waitlist !== false,
    fill: d.waitlistFill === 'inOrder' ? 'inOrder' : 'whole',
    counts: teamSize > 1 && d.fieldCounts === 'players' ? 'players' : (teamSize > 1 ? 'teams' : 'players'),
    teamSize, limit,
  };
}

/** Entries grouped by team (a single player, or a player with no team, is his own group), in sign-up order. */
export function groupsOf(entries) {
  const by = new Map();
  for (const e of entries || []) {
    if (!e || !LIVE.includes(e.status)) continue;
    const key = e.teamId || ('entry:' + e._id);
    if (!by.has(key)) by.set(key, { key, status: e.status, pos: null, signedUpAt: null, players: [] });
    const g = by.get(key);
    g.players.push(e);
    if (e.status === 'waitlist') g.status = 'waitlist';
    if (e.waitlistPosition != null && (g.pos == null || e.waitlistPosition < g.pos)) g.pos = Number(e.waitlistPosition);
    const t = e.signedUpAt ? new Date(e.signedUpAt).getTime() : null;
    if (t != null && (g.signedUpAt == null || t < g.signedUpAt)) g.signedUpAt = t;
  }
  for (const g of by.values()) g.size = g.players.length;
  return [...by.values()];
}

/** How much of the field one group takes: 1 team, or its players when the field counts players. */
function cost(g, r) { return r.counts === 'players' ? g.size : 1; }

/** How much of the field is taken now (teams or players, by the event's setting). */
export function fieldTaken(ev, entries) {
  const r = waitlistRules(ev);
  return groupsOf(entries).filter(g => g.status === 'entered').reduce((n, g) => n + cost(g, r), 0);
}

/** Spots left in the field (teams or players, as the field counts), or null when the event has no field size. */
export function spotsLeft(ev, entries) {
  const r = waitlistRules(ev);
  return r.limit ? Math.max(0, r.limit - fieldTaken(ev, entries)) : null;
}

/** The wait list in order: by position, then by when they signed up. */
export function waitGroups(entries) {
  return groupsOf(entries).filter(g => g.status === 'waitlist')
    .sort((a, b) => (a.pos ?? 1e9) - (b.pos ?? 1e9) || (a.signedUpAt ?? 0) - (b.signedUpAt ?? 0) || String(a.key).localeCompare(String(b.key)));
}

/** Would a new sign-up of `players` players (a new team or a single) go on the wait list?
 *  { full: true/false, refuse: message when the field is full and the event has no wait list } */
export function signupFull(ev, entries, players = 1) {
  const r = waitlistRules(ev);
  if (!r.limit) return { full: false };
  const need = r.counts === 'players' ? Math.max(1, players) : 1;
  // Someone already waiting who could take the spot goes in first: a new sign-up never jumps the wait list.
  const full = fieldTaken(ev, entries) + need > r.limit || whoComesOff(ev, entries, new Date(0)).length > 0;
  if (full && !r.on) return { full: true, refuse: 'The field is full, and this event has no wait list.' };
  return { full };
}

/** The wait list number for a new group: one after the last one waiting. */
export function nextWaitPos(entries) {
  const w = waitGroups(entries);
  return w.length ? Math.max(w.length, ...w.map(g => g.pos || 0)) + 1 : 1;
}

/** Who comes off the wait list now, in order, to fill the open spots (Kevin's fill rule: a singles event one player, a
 *  two-man event a team of two, a four-man event four players). Nobody comes off once the event day has started.
 *  Returns the groups to move into the field. */
export function whoComesOff(ev, entries, now = new Date()) {
  const r = waitlistRules(ev);
  if (ev && ev.startDate && now >= _dayStart(ev.startDate)) return [];
  let open = r.limit ? r.limit - fieldTaken(ev, entries) : Infinity;
  const out = [];
  for (const g of waitGroups(entries)) {
    if (open <= 0) break;
    if (r.teamSize > 1 && r.fill === 'whole' && g.size < r.teamSize) continue; // a short team keeps its place
    const c = cost(g, r);
    if (c > open) { if (r.fill === 'inOrder') break; continue; }
    out.push(g); open -= c;
  }
  return out;
}

/** New wait list numbers (1, 2, 3 ...) for the groups still waiting after `moved` came off: [{ id, pos }] for every entry
 *  whose number changes. */
export function renumber(entries, moved = []) {
  const gone = new Set(moved.map(g => g.key));
  const out = [];
  waitGroups(entries).filter(g => !gone.has(g.key)).forEach((g, i) => {
    for (const e of g.players) if (Number(e.waitlistPosition) !== i + 1) out.push({ id: e._id, pos: i + 1 });
  });
  return out;
}

/** The text and email to a player who came off the wait list. */
export function offWaitlistMessage(ev, o = {}) {
  const when = ev && ev.startDate ? new Date(ev.startDate).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'America/Chicago' }) : '';
  const start = ev && ev.startTime ? ` · ${/shotgun/i.test(String(ev.startType || '')) ? 'Shotgun ' : ''}${ev.startTime}` : '';
  const first = o.firstName ? `Hi ${o.firstName},` : 'Hi,';
  const mates = (o.teammates || []).filter(Boolean);
  const page = o.siteUrl ? ` See the field on the ${o.pageName || 'MGA page'}: ${o.siteUrl}` : '';
  const lines = [first, '', `A spot opened up and you're in the ${ev.title}${when ? ` on ${when}` : ''}${start}. You came off the wait list${mates.length ? ` with ${mates.join(', ')}` : ''}.`, '',
    `Can't play now? Cancel your sign-up on the ${o.pageName || 'MGA page'} so the next player on the wait list gets the spot.${page}`, '', o.signOff || 'Sterling Country Club MGA Board'];
  return {
    subject: `You're in: ${ev.title}${when ? ' — ' + when : ''}`,
    text: lines.join('\n'),
    sms: `${o.orgShort || 'MGA'}: a spot opened and you're in the ${ev.title}${when ? ' ' + when : ''}. Can't play? Cancel on the ${o.pageName || 'MGA page'} so the next player gets it.`,
  };
}

/** What a player who just went on the wait list is told. */
export function waitlistSignupText(pos) {
  return `The field is full. You are #${pos} on the wait list. If a spot opens, you'll be moved in and get a text and an email, so keep an eye on both.`;
}

function _dayStart(d) {
  // Midnight Central on the event's date (events are saved at noon Central).
  const day = new Date(d).toLocaleDateString('en-CA', { timeZone: 'America/Chicago' });
  return new Date(day + 'T00:00:00-06:00');
}
