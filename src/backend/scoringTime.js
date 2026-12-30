// Birdie Board Solutions — when scoring opens on an event (Sterling queue SA-18, APPROVED BY KEVIN Dec 21 2026, 8:27 PM Central,
// in his own chat: "Yes, put it live"). Kevin, Dec 21 2026, after the whole Test 2027 MGA Masters round was scored before the
// field was released: "You shouldn't even be able to click on the scoring at all until 9 a.m. or whatever the tee time is, maybe
// 5 minutes before ... a button for the tournament admin ... change scoring time ... so they're not locked in".
//
// Rules (Kevin's answers on the item):
//   - Scoring opens 5 minutes before the tee time on that day (Central time): Events.startTime, else the earliest group time on
//     that day's pairings, else 6:00 AM. Day 2 of a two-day event opens on its own date the same way.
//   - Scoring also stays shut while sign-up is still open (both locks apply).
//   - "Change scoring time" (a new time for that day) and "Open scoring now", set by the board or the event's admins, override
//     both locks. Kept on Events.scoringTime = { d1: { at, open, by, changedAt }, d2: ... }.
//   - Board test events (Events.testEvent true, e.g. the Test 2027 MGA Masters) are NOT locked.
//   - Only the Sterling MGA's own events are locked (the approval was for the Sterling MGA); every other client's events, and
//     events marked complete or cancelled, are unchanged.
// Pure (no imports) so tests/local/scoring-time.mjs runs it.

/** Same rule as backend/testEvent.js isBoardTest (kept inline: no imports). */
function isBoardTest(ev) { return !!(ev && ev.testEvent === true); }

export const LOCKED_ORGS = ['sterling-mga'];
export const LEAD_MINUTES = 5;
export const NO_TEE_MINUTES = 6 * 60; // 6:00 AM Central when no tee time is on file
const TZ = 'America/Chicago';

/** Minutes after midnight for "0900", "9:00 AM", "9 AM", "8:30", "13:10"; null when unreadable. A bare hour 1-5 is PM. */
export function teeMinutes(s) {
  const t = String(s == null ? '' : s).trim().toUpperCase().replace(/\./g, '');
  if (!t) return null;
  let m = t.match(/^(\d{1,2})(?::?(\d{2}))?\s*(AM|PM)?\b/);
  if (!m) return null;
  let h, mi;
  if (!m[2] && /^\d{3,4}$/.test(t.split(/\s/)[0])) { const d = t.split(/\s/)[0].padStart(4, '0'); h = Number(d.slice(0, 2)); mi = Number(d.slice(2)); }
  else { h = Number(m[1]); mi = Number(m[2] || 0); }
  const ap = m[3] || '';
  if (ap === 'PM' && h < 12) h += 12;
  if (ap === 'AM' && h === 12) h = 0;
  if (!ap && h >= 1 && h <= 5) h += 12; // "1:30" on a golf day is the afternoon
  if (!(h >= 0 && h <= 23 && mi >= 0 && mi <= 59)) return null;
  return h * 60 + mi;
}

function _parts(d) {
  const p = new Intl.DateTimeFormat('en-US', { timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(d);
  const g = k => Number((p.find(x => x.type === k) || {}).value);
  return { y: g('year'), m: g('month'), d: g('day'), h: g('hour') % 24, mi: g('minute') };
}
/** The Central calendar day of a date, as { y, m, d }. */
export function centralYmd(date) { const p = _parts(new Date(date)); return { y: p.y, m: p.m, d: p.d }; }
/** A Central wall-clock time on a day, as a real Date. */
export function centralToUtc(y, m, d, minutes) {
  const want = Date.UTC(y, m - 1, d, 0, minutes);
  let t = want + 6 * 3600e3;
  for (let i = 0; i < 3; i++) { const p = _parts(new Date(t)); const got = Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi); t += want - got; }
  return new Date(t);
}

/** The Central calendar day of day N of an event (day 1 = the start date). */
export function eventDayYmd(ev, day = 1) {
  if (!ev || !ev.startDate) return null;
  const s = centralYmd(ev.startDate);
  const u = new Date(Date.UTC(s.y, s.m - 1, s.d + (Math.max(1, Number(day) || 1) - 1)));
  return { y: u.getUTCFullYear(), m: u.getUTCMonth() + 1, d: u.getUTCDate() };
}

/** The tee time for day N in minutes: Events.startTime, else the earliest group time on that day's pairings, else null. */
export function dayTeeMinutes(ev, day = 1) {
  const st = teeMinutes(ev && ev.startTime);
  if (st != null) return st;
  const days = (((ev || {}).gameSettings || {}).pairings || {}).days || {};
  const g = (days['d' + day] && Array.isArray(days['d' + day].groups)) ? days['d' + day].groups : [];
  const ts = g.map(x => teeMinutes(x && x.time)).filter(x => x != null);
  return ts.length ? Math.min(...ts) : null;
}

/** Whether online sign-up is still open (the board has not closed it). With no deadline, it counts as open until the event day. */
export function signupStillOpen(ev, now = new Date()) {
  if (!ev || !ev.onlineSignup) return false;
  if (ev.deadline) return now <= new Date(ev.deadline);
  const ymd = eventDayYmd(ev, 1);
  return ymd ? now < centralToUtc(ymd.y, ymd.m, ymd.d, 0) : false;
}

/** Whether this event's scoring is ever locked. */
export function lockApplies(ev) {
  if (!ev || !LOCKED_ORGS.includes(ev.organizationId)) return false;
  if (isBoardTest(ev)) return false;
  if (['complete', 'cancelled'].includes(String(ev.status || ''))) return false;
  return !!ev.startDate;
}

export function whenText(date) {
  const d = new Date(date);
  const time = d.toLocaleTimeString('en-US', { timeZone: TZ, hour: 'numeric', minute: '2-digit' });
  const dayS = d.toLocaleDateString('en-US', { timeZone: TZ, weekday: 'short', month: 'short', day: 'numeric' });
  return time + ' on ' + dayS;
}

/** The admins' setting for day N: { at, open, by, changedAt } or null. */
export function override(ev, day = 1) {
  const o = ev && ev.scoringTime && typeof ev.scoringTime === 'object' ? ev.scoringTime['d' + (Math.max(1, Number(day) || 1))] : null;
  return o && (o.open || o.at) ? o : null;
}

/**
 * Scoring state for day N at `now`:
 *   { applies, open, opensAt (Date|null), why ('open'|'time'|'signup'|'override'), label, override }
 * label is the line every screen and every refused save shows, e.g. "Scoring opens at 8:55 AM on Sat, Jan 9."
 */
export function scoringState(ev, day = 1, now = new Date()) {
  day = Math.max(1, Number(day) || 1);
  if (!lockApplies(ev)) return { applies: false, open: true, opensAt: null, why: 'open', label: '', override: null };
  const ymd = eventDayYmd(ev, day);
  const tee = dayTeeMinutes(ev, day);
  const teeAt = centralToUtc(ymd.y, ymd.m, ymd.d, tee == null ? NO_TEE_MINUTES : tee);
  const auto = tee == null ? teeAt : new Date(teeAt.getTime() - LEAD_MINUTES * 60e3);
  const ov = override(ev, day);
  if (ov && ov.open) return { applies: true, open: true, opensAt: null, why: 'override', label: 'Scoring was opened by ' + (ov.by || 'an admin') + '.', override: ov, autoAt: auto };
  if (ov && ov.at) {
    const at = new Date(ov.at);
    const open = now >= at;
    return { applies: true, open, opensAt: at, why: open ? 'override' : 'time', label: open ? '' : 'Scoring opens at ' + whenText(at) + '.', override: ov, autoAt: auto };
  }
  if (signupStillOpen(ev, now)) return { applies: true, open: false, opensAt: auto, why: 'signup', label: 'Scoring opens once sign-up is closed, at ' + whenText(auto) + '.', override: null, autoAt: auto };
  const open = now >= auto;
  return { applies: true, open, opensAt: auto, why: open ? 'open' : 'time', label: open ? '' : 'Scoring opens at ' + whenText(auto) + '.', override: null, autoAt: auto };
}

/** Throws the screen's line when scoring for day N is not open yet. */
export function assertScoringOpen(ev, day = 1, now = new Date()) {
  const s = scoringState(ev, day, now);
  if (!s.open) throw Object.assign(new Error(s.label || 'Scoring is not open yet.'), { say: true }); // say: the page may show these words (backend/say.js)
  return s;
}

/**
 * A new admin setting for day N. change: { open: true } (Open scoring now), { time: '8:00 AM' } (Change scoring time to that time
 * on that day), or { reset: true } (back to the automatic time). Returns the new Events.scoringTime object (the caller saves it).
 */
export function applyChange(ev, day, change, byName, now = new Date()) {
  day = Math.max(1, Number(day) || 1);
  const all = Object.assign({}, (ev && ev.scoringTime && typeof ev.scoringTime === 'object') ? ev.scoringTime : {});
  const c = change || {};
  if (c.reset) { delete all['d' + day]; return all; }
  if (c.open) { all['d' + day] = { open: true, at: null, by: String(byName || ''), changedAt: now }; return all; }
  const mins = teeMinutes(c.time);
  if (mins == null) throw new Error('Pick a time, for example 8:00 AM.');
  const ymd = eventDayYmd(ev, day);
  if (!ymd) throw new Error('This event has no date.');
  all['d' + day] = { open: false, at: centralToUtc(ymd.y, ymd.m, ymd.d, mins), by: String(byName || ''), changedAt: now };
  return all;
}
