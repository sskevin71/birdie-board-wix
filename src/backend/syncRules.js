// Birdie Board Solutions — GHIN handicap sync rules (pure functions, no Wix imports, so Node can test them).
//
// Platform rule (every organization, not just Sterling MGA):
//   * every active roster member of any organization, and every player entered in any upcoming event,
//     has their GHIN Index and posted scores pulled as often as GHIN allows;
//   * Tuesday at 11:30 AM Central is the official pull: everyone is pulled fresh, and at noon Central each event that week
//     locks its tournament handicaps (Monday and Thursday pulls are required too, to keep everyone current);
//   * players in an event in the next 7 days are pulled every hour, so a score posted in GHIN shows up the same day;
//   * a player plays to the LOWER of his GHIN Course Handicap and his MGA Competition Handicap.
import { courseHandicap, tournamentHandicap, tuesdayBefore } from 'backend/handicaps';

export const HOUR = 3600e3, DAY = 24 * HOUR;
export const EVENT_WEEK_DAYS = 7;
export const STALE_HOURS = { daily: 20, required: 3, eventWeek: 0.75 };

/** Day of week in US Central time (0 Sun … 6 Sat), so Monday/Thursday mean the golfers' Monday/Thursday. */
export function centralDay(date) {
  return new Date(new Date(date).toLocaleString('en-US', { timeZone: 'America/Chicago' })).getDay();
}
export const isRequiredPullDay = (date) => [1, 2, 4].includes(centralDay(date));

/** The UTC instant of a wall-clock time in Central (handles CST/CDT). */
export function centralTime(y, m, d, h = 12, min = 0) {
  const guess = new Date(Date.UTC(y, m, d, h, min));
  const shown = new Date(guess.toLocaleString('en-US', { timeZone: 'America/Chicago' }));
  const asUtc = new Date(guess.toLocaleString('en-US', { timeZone: 'UTC' }));
  return new Date(guess.getTime() + (asUtc - shown));
}
/** Calendar date (y, m, d) of an instant in Central. */
function centralDate(date) {
  const c = new Date(new Date(date).toLocaleString('en-US', { timeZone: 'America/Chicago' }));
  return [c.getFullYear(), c.getMonth(), c.getDate(), c.getDay()];
}

/** Clean a GHIN number to digits ('' when there is none). */
export const ghinKey = (g) => String(g == null ? '' : g).replace(/\D/g, '');

const upcoming = (ev, now, days) => {
  const start = new Date(ev.startDate), end = new Date(ev.endDate || ev.startDate);
  return end.getTime() + DAY >= now.getTime() && (days == null || start.getTime() - now.getTime() <= days * DAY);
};
const LIVE_ENTRY = ['entered', 'waitlist'];

/**
 * Who to pull, by GHIN number, highest priority first.
 * @param {{members:object[], entries:object[], events:object[], status:object[], now:Date, kind:'eventWeek'|'daily'|'required'}} a
 * status = GhinStatus rows ({_id: ghin, lastSyncedAt}); kind sets how old a pull may be before it is repeated.
 * @returns {{ghin:string, memberIds:string[], reason:string, eventSoon:boolean}[]}
 */
export function playersToSync({ members, entries, events, status, now, kind }) {
  now = new Date(now);
  const evById = new Map(events.map(e => [e._id, e]));
  const memberById = new Map(members.map(m => [m._id, m]));
  const last = new Map((status || []).map(s => [String(s._id), s.lastSyncedAt ? new Date(s.lastSyncedAt).getTime() : 0]));
  const want = new Map(); // ghin -> {memberIds:Set, reasons:Set, eventSoon}
  const add = (m, reason, soon) => {
    const g = ghinKey(m && m.ghin); if (!g) return;
    if (!want.has(g)) want.set(g, { ghin: g, memberIds: new Set(), reasons: new Set(), eventSoon: false });
    const w = want.get(g); w.memberIds.add(m._id); w.reasons.add(reason); w.eventSoon = w.eventSoon || !!soon;
  };
  for (const e of entries) {
    if (!LIVE_ENTRY.includes(e.status) || !e.memberId) continue;
    const ev = evById.get(e.eventId); if (!ev || !upcoming(ev, now, null)) continue;
    add(memberById.get(e.memberId), 'entered in an event', upcoming(ev, now, EVENT_WEEK_DAYS));
  }
  if (kind !== 'eventWeek') for (const m of members) if (m.active !== false) add(m, 'roster member');

  const maxAge = (kind === 'eventWeek' ? STALE_HOURS.eventWeek : kind === 'required' ? STALE_HOURS.required : STALE_HOURS.daily) * HOUR;
  return [...want.values()]
    .filter(w => (kind === 'eventWeek' ? w.eventSoon : true) && now.getTime() - (last.get(w.ghin) || 0) >= maxAge)
    .sort((a, b) => (b.eventSoon - a.eventSoon) || ((last.get(a.ghin) || 0) - (last.get(b.ghin) || 0)))
    .map(w => ({ ghin: w.ghin, memberIds: [...w.memberIds], reason: [...w.reasons].join(', '), eventSoon: w.eventSoon }));
}

export const LOCK_DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

/** The cutoff an event will use: its own setting, else the organization's default, else Tuesday 12:00 (Central). */
export function lockRuleFor(ev, org) {
  const os = (org && org.settings) || {};
  const own = ev.handicapLockRule && ev.handicapLockRule !== 'default';
  const rule = String((own ? ev.handicapLockRule : os.handicapLock) || 'tuesday').toLowerCase();
  const time = String((own && ev.handicapLockTime) || os.handicapLockTime || '12:00');
  return { rule, time, from: own ? 'event' : (os.handicapLock ? 'organization' : 'default') };
}

/**
 * When an event's tournament handicaps lock (its handicap cutoff), set by the tournament admin:
 *   a weekday of tournament week ('monday' … 'friday') at a time (Central, default 12:00) — the last such weekday
 *     before the first day of play;
 *   'event'  — keep updating until the event starts;
 *   'custom' — the exact date and time in ev.handicapLockDate.
 * Events use 'default' to follow the organization's setting (org.settings.handicapLock / handicapLockTime).
 */
export function lockDateFor(ev, org) {
  const { rule, time } = lockRuleFor(ev, org);
  if (rule === 'custom' && ev.handicapLockDate) return new Date(ev.handicapLockDate);
  if (rule === 'event' || rule === 'custom') return new Date(ev.startDate);
  const target = LOCK_DAYS.indexOf(rule) >= 0 ? LOCK_DAYS.indexOf(rule) : 2;
  const [hh, mm] = time.split(':').map(Number);
  const [y, m, d, dow] = centralDate(ev.startDate);
  const back = (dow - target + 7) % 7 || 7;
  return centralTime(y, m, d - back, isNaN(hh) ? 12 : hh, isNaN(mm) ? 0 : mm);
}

/**
 * New tournament handicap for one entry after a pull: the player plays to the LOWER of his GHIN Course Handicap
 * (Index converted for the tee he plays) and his MGA Competition Handicap; if he has only one, that one.
 * Returns {tournamentHandicap, indexUsed, lock} — lock=true means the lock date has passed: freeze these values.
 * A locked entry (entry.handicapLocked) is never changed.
 */
export function refreshEntryHandicap({ entry, ev, org, handicap, tee, now, compBaseTee = null }) {
  if (entry.handicapLocked) return null;
  if (!handicap) return null;
  const ch = tee ? courseHandicap(handicap.index, tee) : null;
  const th = tournamentHandicap(ch, handicap.competitionHandicap, handicap.adjustment || 0, tee, compBaseTee);
  const lock = new Date(now).getTime() >= lockDateFor(ev, org).getTime();
  return { tournamentHandicap: th, indexUsed: handicap.index, courseHandicapUsed: ch, lock };
}

/** Posted scores not seen before (by GHIN score id). */
export function newScores(fetched, knownIds) {
  const known = new Set((knownIds || []).map(String));
  return (fetched || []).filter(s => s && s.id != null && !known.has(String(s.id)));
}

export { tuesdayBefore };
