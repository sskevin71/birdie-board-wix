// Birdie Board Solutions — handicap calculations (Velo backend, pure functions)
// Rules from the Master Functional Spec, "Handicaps" (Sterling MGA values are defaults).

/** Round like Excel ROUND(x, 0): .5 rounds away from zero (-4.5 → -5, 2.5 → 3). Matches the MGA workbook. */
export function roundHalfUp(x) {
  const r = Math.round(Math.abs(x) + 1e-9) * Math.sign(x);
  return r === 0 ? 0 : r;
}

/**
 * A handicap or index as people write it, as a number (Kevin, Dec 9 2026, S-014: Kurt Lilley's +1.5). Golfers write a plus
 * handicap with a '+' sign: "+1.5" is stored as -1.5 (Number("+1.5") would give 1.5, a 1.5 handicap, the wrong side of zero).
 * "1.5" / 1.5 → 1.5; "-1.5" → -1.5; "−1.5" (minus sign) → -1.5; '' / null / junk → null.
 */
export function hcpNumber(v) {
  if (v === null || v === undefined) return null;
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  const s = String(v).trim().replace(/\u2212/g, '-').replace(/\s+/g, '');
  if (!s) return null;
  if (/^\+\d+(\.\d+)?$/.test(s) || /^\+\.\d+$/.test(s)) return -Number(s.slice(1));
  return /^-?(\d+(\.\d+)?|\.\d+)$/.test(s) ? Number(s) : null;
}

/** Plus handicaps as golfers write them: -2 → "+2", 3 → "3", null → "–". */
export function hcpText(x) {
  const n = hcpNumber(x);
  return n === null ? '–' : n < 0 ? '+' + Math.abs(n) : String(n);
}

/**
 * WHS Course Handicap = Index × (Slope ÷ 113) + (Course Rating − Par), rounded.
 * @param {number} index Handicap Index (GHIN, as of the Tuesday before the event)
 * @param {{slope:number, rating:number, par:number}} tee
 */
export function courseHandicap(index, tee) {
  if (index === null || index === undefined || isNaN(index)) return null;
  return roundHalfUp(index * (tee.slope / 113) + (tee.rating - tee.par));
}

/** Course Handicap for every tee of every course (dashboard / Handicaps page chips). */
export function courseHandicapsForTees(index, tees) {
  return tees.map(t => ({
    course: t.course,
    tee: t.tee,
    color: t.color || null,
    courseHandicap: courseHandicap(index, t),
  }));
}

/**
 * Strokes a player receives on a hole.
 * @param {number} ch course handicap (may be negative for plus handicaps)
 * @param {number} strokeIndex hole handicap 1..18
 */
export function strokesOnHole(ch, strokeIndex, holes = 18) {
  if (ch >= 0) {
    const base = Math.floor(ch / holes);
    const extra = strokeIndex <= ch % holes ? 1 : 0;
    return base + extra;
  }
  // plus handicap: give strokes back starting at the easiest hole (highest index)
  const plus = -ch;
  const base = Math.floor(plus / holes);
  const extra = strokeIndex > holes - (plus % holes) ? 1 : 0;
  return -(base + extra) || 0;
}

/**
 * Adjust a round's hole scores to net double bogey max per hole.
 * @param {number[]} holeScores gross hole scores (null/undefined = not played → counted as net par)
 * @param {number[]} pars
 * @param {number[]} strokeIndex
 * @param {number} ch course handicap for that round
 */
export function adjustedGrossScore(holeScores, pars, strokeIndex, ch) {
  let total = 0;
  for (let i = 0; i < pars.length; i++) {
    const strokes = strokesOnHole(ch, strokeIndex[i], pars.length);
    const max = pars[i] + 2 + strokes; // net double bogey
    const s = holeScores[i];
    if (s === null || s === undefined || s === '') {
      total += pars[i] + strokes; // unplayed hole = net par (WHS)
    } else {
      total += Math.min(Number(s), max);
    }
  }
  return total;
}

/**
 * The score a round counts as for the MGA Tournament Handicap (Kevin, Dec 7 2026: the November individual tournament, scored
 * on this site, had handicap scores and must count). The adjusted gross on file wins (imported from the club's workbook);
 * a round scored on this site has none, so: all 18 hole scores + the course's pars and stroke index = net double bogey per
 * hole (adjustedGrossScore) with the handicap the round was played to (handicapUsed, else gross − net); otherwise the gross.
 * Team rows (teamId) are not individual scores: null. The format check stays in competitionHandicap.
 * @returns {{value:number, how:'on file'|'net double bogey'|'gross'}|null}
 */
export function roundAdjustedGross(s, course) {
  if (!s) return null;
  if (s.adjustedGross !== null && s.adjustedGross !== undefined && s.adjustedGross !== '' && !isNaN(Number(s.adjustedGross))) return { value: Number(s.adjustedGross), how: 'on file' };
  if (s.teamId || s.gross === null || s.gross === undefined || s.gross === '' || isNaN(Number(s.gross))) return null;
  const holes = Array.isArray(s.holes) && s.holes.length === 18 && s.holes.every(x => x !== null && x !== undefined && x !== '' && !isNaN(Number(x))) ? s.holes.map(Number) : null;
  const pars = course && Array.isArray(course.holePars) && course.holePars.length === 18 ? course.holePars.map(Number) : null;
  const si = course && Array.isArray(course.mensHoleHandicaps) && course.mensHoleHandicaps.length === 18 ? course.mensHoleHandicaps.map(Number) : null;
  const ch = s.handicapUsed !== null && s.handicapUsed !== undefined && s.handicapUsed !== '' ? Number(s.handicapUsed) : (s.net !== null && s.net !== undefined ? Number(s.gross) - Number(s.net) : null);
  if (holes && pars && si && ch !== null && !isNaN(ch)) return { value: adjustedGrossScore(holes, pars, si, roundHalfUp(ch)), how: 'net double bogey' };
  return { value: Number(s.gross), how: 'gross' };
}

/**
 * The date of one round of an event: the event's start date for day 1, the next day for day 2 (Kevin, Dec 15 2026, plus-handicap
 * check: two backup recalculations gave both days of a 2-day event the start date, so "the last 5" could keep the older day and drop
 * the newer one; Chapie Chapman's MGA Tournament Handicap came out +5 there and +4 on /board's Recalculate, which dates each day).
 */
export function roundDate(startDate, day) {
  const d = new Date(startDate);
  if (isNaN(d)) return d;
  d.setDate(d.getDate() + (Number(day) || 1) - 1);
  return d;
}

const INELIGIBLE_FORMATS = ['scramble', 'shamble', 'pinehurst', 'modified pinehurst', 'match play', 'alternate shot', 'best ball', 'ryder cup', 'member-member', 'abc draft',
  'test event']; // a board test event's scores never count (backend/testEvent.js, Kevin Dec 17 2026)

/** Individual own-ball rounds only count toward the MGA Competition Handicap. */
export function isEligibleFormat(format) {
  if (!format) return false;
  const f = String(format).toLowerCase();
  if (INELIGIBLE_FORMATS.some(x => f.includes(x))) return false;
  return f.includes('stroke') || f.includes('individual');
}

/**
 * MGA Competition Handicap per the Sterling MGA Tournament Handicap Procedure (bylaws rules 3-7). Formerly:
 * minus par, rounded like Excel. Fewer than 5 scores: best 2 of what there is; one score: that score.
 * This is how the 2026 Directory HC sheet computes it. The written policy also says no score older than
 * 12 months (opts.months, default 12); the workbook does not apply that cutoff, so imports pass months: null.
 * @param {{date:Date|string, adjustedGross:number, format?:string, eligible?:boolean}[]} rounds
 * @param {{asOf?:Date|string, par?:number, recent?:number, best?:number, months?:number}} opts
 * @returns {{handicap:number|null, used:object[], counted:object[]}}
 */
export function competitionHandicap(rounds, opts = {}) {
  const par = opts.par ?? 72;
  const recentN = opts.recent ?? 5;
  const bestN = opts.best ?? 2;
  const months = opts.months === undefined ? 12 : opts.months;
  const asOf = opts.asOf ? new Date(opts.asOf) : new Date();
  const cutoff = new Date(asOf);
  if (months) cutoff.setMonth(cutoff.getMonth() - months); else cutoff.setFullYear(1900);

  const eligible = (rounds || [])
    .filter(r => (r.eligible !== undefined ? r.eligible : isEligibleFormat(r.format)))
    .filter(r => r.adjustedGross !== null && r.adjustedGross !== undefined)
    .filter(r => { const d = new Date(r.date); return d >= cutoff && d <= asOf; })
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  const recent = eligible.slice(0, recentN);
  if (recent.length === 0) return { handicap: null, used: [], counted: [] };

  const byScore = [...recent].sort((a, b) => a.adjustedGross - b.adjustedGross);
  // bylaws rule 7: fewer than 5 eligible scores in 12 months -> the lowest one; opts.fewerRule = 'best2' reproduces the old sheet formula
  const counted = recent.length < recentN && (opts.fewerRule || 'lowest') === 'lowest' ? byScore.slice(0, 1) : byScore.slice(0, Math.min(bestN, byScore.length));
  const avg = counted.reduce((s, r) => s + r.adjustedGross, 0) / counted.length;
  return { handicap: roundHalfUp(avg - par), used: recent, counted };
}

/**
 * The tee a player's MGA Competition Handicap was earned on: his chosen tee at the home course (White if none).
 */
export function baseTee(allTees, chosenTee, homeCourseId) {
  const lc = (x) => String(x || '').toLowerCase().trim();
  const all = (allTees || []).filter((t) => t && t.slope && t.rating !== undefined && t.rating !== null);
  const home = homeCourseId ? all.filter((t) => t.courseId === homeCourseId) : [];
  const first = all.length ? all.filter((t) => t.courseId === all[0].courseId) : [];
  const list = home.length ? home : first;
  return list.find((t) => lc(t.title) === lc(chosenTee)) || list.find((t) => lc(t.title) === 'white') || null;
}

/**
 * Move an MGA Competition Handicap from the tee it was earned on (base) to another tee, using slope and rating:
 * implied index = (comp - (baseRating - basePar)) x 113 / baseSlope; comp on tee = index x slope / 113 + (rating - par).
 */
export function competitionForTee(comp, tee, base) {
  if (comp === null || comp === undefined || isNaN(comp) || !tee || !base || !tee.slope || !base.slope) return comp;
  const bp = base.par || 72, tp = tee.par || 72;
  if (Number(tee.slope) === Number(base.slope) && Number(tee.rating) === Number(base.rating) && tp === bp) return comp;
  const implied = (comp - (base.rating - bp)) * 113 / base.slope;
  return roundHalfUp(implied * (tee.slope / 113) + (tee.rating - tp));
}

/**
 * Tournament Handicap = the lower of the WHS Course Handicap and the MGA Competition Handicap,
 * then any board adjustment.
 */
export function tournamentHandicap(courseHcp, competitionHcp, adjustment = 0, tee = null, compBaseTee = null) {
  competitionHcp = competitionForTee(competitionHcp, tee, compBaseTee);
  let base;
  if (courseHcp === null || courseHcp === undefined) base = competitionHcp;
  else if (competitionHcp === null || competitionHcp === undefined) base = courseHcp;
  else base = Math.min(courseHcp, competitionHcp);
  if (base === null || base === undefined) return null;
  return base + (adjustment || 0);
}

/**
 * One player's handicap numbers on one tee, all on that same tee (Sterling MGA board meeting, Dec 3 2026: some
 * screens showed the MGA Competition Handicap from the tee it was earned on beside a Tournament Handicap worked out
 * on another tee or course, so Tournament could read higher than Competition, "the wrong way round").
 * ch = WHS Course Handicap on the tee; comp = MGA Competition Handicap moved to the tee; lower = the lower of the two;
 * play = lower + board adjustment (the Tournament Handicap, the pro shop's HCP column).
 */
export function handicapOnTee(index, competitionHcp, adjustment, tee, compBaseTee) {
  const num = (x) => (x === null || x === undefined || x === '' || isNaN(Number(x)) ? null : Number(x));
  const ch = tee ? num(courseHandicap(num(index), tee)) : null;
  const comp = num(competitionForTee(num(competitionHcp), tee, compBaseTee));
  const lower = num(tournamentHandicap(ch, num(competitionHcp), 0, tee, compBaseTee));
  const play = num(tournamentHandicap(ch, num(competitionHcp), Number(adjustment) || 0, tee, compBaseTee));
  return { ch, comp, lower, play };
}

/** Apply a handicap allowance (e.g. 70% for a shamble), rounded .5 up. */
export function applyAllowance(hcp, percent) {
  if (hcp === null || hcp === undefined) return null;
  return roundHalfUp(hcp * (percent / 100));
}

/** Partner handicap check for team events (8 strokes default, 10 optional). */
export function partnerGapCheck(handicaps, limit = 8) {
  const vals = handicaps.filter(h => h !== null && h !== undefined);
  if (vals.length < 2) return { ok: true, gap: 0, limit };
  const gap = Math.max(...vals) - Math.min(...vals);
  return { ok: gap <= limit, gap, limit };
}

/** Tee eligibility by age: ≤64 White; 65+ may choose Gold; 80+ may choose Red. */
export function eligibleTees(age) {
  if (age >= 80) return ['White', 'Gold', 'Red'];
  if (age >= 65) return ['White', 'Gold'];
  return ['White'];
}

/** The Tuesday before an event date (GHIN index as-of date). */
export function tuesdayBefore(eventDate) {
  const d = new Date(eventDate);
  const day = d.getDay(); // 0 Sun .. 6 Sat
  let back = (day - 2 + 7) % 7;
  if (back === 0) back = 7;
  d.setDate(d.getDate() - back);
  return d;
}
