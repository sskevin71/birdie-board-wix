// Birdie Board Solutions — Birdie Mania counts toward the MGA Tournament Handicap (pure functions).
// Sterling MGA board, Dec 3 2026 (P4 item 16), Kevin's rule of Dec 6 2026: from the 2027 Birdie Mania (May 8 2027,
// red tees) the score counts toward the MGA Tournament Handicap, moved to the White tees the GHIN way:
//   counts as = gross + (Course Handicap on the White tee − Course Handicap on the tee played),
// both Course Handicaps from the player's Handicap Index (Index x Slope / 113 + (Rating − Par), rounded to whole strokes).
// Kevin's example: a 10 index who shoots 70 from the reds plays like a 4 from the reds; delta 6, so it counts as 76.
// Birdie Mania events before 2027 keep the old rule: they do not count.
import { courseHandicap } from 'backend/handicaps';

export const BIRDIE_MANIA_COUNTS_FROM = '2027-01-01';

export function isBirdieMania(ev) {
  return !!ev && /birdie\s*-?\s*mania/i.test(ev.title || '');
}

/** Does this Birdie Mania event count toward the MGA Tournament Handicap? (false for any other event) */
export function birdieManiaCounts(ev) {
  if (!isBirdieMania(ev)) return false;
  const d = new Date(ev.startDate || 0);
  return !isNaN(d) && d >= new Date(BIRDIE_MANIA_COUNTS_FROM + 'T00:00:00Z');
}

/** The Handicap Index on file on a date: the newest Handicaps row on or before it, else the oldest one after it. */
export function indexOn(rows, date) {
  const t = new Date(date || Date.now()).getTime();
  const ok = (rows || []).filter(r => r && r.index != null && !isNaN(Number(r.index)));
  const before = ok.filter(r => new Date(r.asOf || 0).getTime() <= t).sort((a, b) => new Date(b.asOf || 0) - new Date(a.asOf || 0));
  if (before.length) return Number(before[0].index);
  const after = ok.sort((a, b) => new Date(a.asOf || 0) - new Date(b.asOf || 0));
  return after.length ? Number(after[0].index) : null;
}

/**
 * The score moved to the White tee. playedTee / whiteTee: {slope, rating, par}.
 * Returns { countsAs, delta, chWhite, chPlayed } or null when the index or a tee is missing.
 */
export function moveToWhite(gross, index, playedTee, whiteTee) {
  if (gross == null || isNaN(Number(gross)) || index == null || !playedTee || !whiteTee) return null;
  const chWhite = courseHandicap(Number(index), whiteTee), chPlayed = courseHandicap(Number(index), playedTee);
  if (chWhite == null || chPlayed == null || isNaN(chWhite) || isNaN(chPlayed)) return null;
  const delta = chWhite - chPlayed;
  return { countsAs: Number(gross) + delta, delta, chWhite, chPlayed };
}

/** The tee a score was played from: the score's teeId, else the entry's tee on the event's course, else Red (Birdie Mania). */
export function playedTeeOf(ev, score, entry, tees) {
  const course = (ev && ev.courseId) || 'sterling';
  const byId = score && score.teeId ? (tees || []).find(t => t._id === score.teeId) : null;
  if (byId) return byId;
  const want = (entry && entry.teeChoice) || 'Red';
  return (tees || []).find(t => t.courseId === course && String(t.title).toLowerCase() === String(want).toLowerCase()) || null;
}

export function whiteTeeOf(ev, tees) {
  const course = (ev && ev.courseId) || 'sterling';
  return (tees || []).find(t => t.courseId === course && String(t.title).toLowerCase() === 'white') || null;
}

/**
 * What a stored score adds to the MGA Tournament Handicap.
 * ctx: { tees, handicapRows (that member's Handicaps rows), entry }
 * Returns { skip: true } (does not count), or { value, gross, countsAs?, delta? }.
 * A 2027+ Birdie Mania score that cannot be moved (no index or tee on file) is skipped rather than counted unmoved.
 */
/**
 * Events that never count whatever format they are labelled: a match-play team event (the MGA Ryder Cup is stored with an
 * "Individual stroke play (2 days)" format) and a practice event. Bylaws: only stroke play tournament rounds with his own ball,
 * no match play (Kevin, Dec 29 2026: "based on their individual stroke play events").
 */
export function neverCounts(ev) {
  return !!ev && /\bryder\s*cup\b|\bmatch\s*play\b|^\s*practice\b/i.test(ev.title || '');
}

export function scoreForHandicap(ev, score, gross, ctx = {}) {
  if (ev && (ev.countsForHandicap === false || ev.testEvent === true || (score && score.sides === true))) return { skip: true }; // a board test event never counts (Kevin, Dec 17 2026)
  if (neverCounts(ev)) return { skip: true };
  if (!isBirdieMania(ev)) return { value: gross, gross };
  if (!birdieManiaCounts(ev)) return { skip: true };
  const m = moveToWhite(gross, indexOn(ctx.handicapRows, ev.startDate), playedTeeOf(ev, score, ctx.entry, ctx.tees), whiteTeeOf(ev, ctx.tees));
  if (!m) return { skip: true, reason: 'no index or tee on file' };
  return { value: m.countsAs, gross, countsAs: m.countsAs, delta: m.delta };
}
