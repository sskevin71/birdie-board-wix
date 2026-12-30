// Birdie Board Solutions — the MGA Tournament Handicap recalculation (Kevin, Dec 29 2026: "Check everyone ... Make sure it's right").
// One plan used by the board's Recalculate button (mgaAdmin.web recalcHandicapsBylaws) and by the daily handicap job
// (handicapSync jobDaily), so the number on file never waits for someone to press the button after a tournament or when a
// round passes 12 months. Bylaws: last 5 eligible individual stroke play rounds in 12 months, best 2 averaged minus par, .5
// away from zero; fewer than 5: the lowest one. Same rule and rounds as scripts/hcp-recalc.mjs and the member's own working
// (mga.web _myHcpMath).
import wixData from 'wix-data';
import { competitionHandicap, roundAdjustedGross, roundDate } from 'backend/handicaps';
import { scoreForHandicap, needsEntryTee } from 'backend/birdieMania';

const SA = { suppressAuth: true };
const all = async (q) => { let r = await q.limit(1000).find(SA), items = r.items; while (r.hasNext()) { r = await r.next(); items = items.concat(r.items); } return items; };
export const RULE = 'bylaws: last 5 in 12 months, best 2; fewer than 5 = lowest';

/** Pure plan. live = { scores, events, hcps, courses, tees, bmEntries, teeOf (member id -> his own tee) }. One line per Handicaps row: { h, was, handicap, used, same }. */
export function planHandicaps(live, asOf) {
  const evById = new Map(live.events.map(e => [e._id, e]));
  const hBy = new Map(); for (const h of live.hcps) { if (!hBy.has(h.memberId)) hBy.set(h.memberId, []); hBy.get(h.memberId).push(h); }
  const enById = new Map((live.bmEntries || []).map(e => [e._id, e]));
  const enByMem = new Map((live.bmEntries || []).filter(e => e.memberId).map(e => [e.eventId + '|' + e.memberId, e]));
  const courses = new Map((live.courses || []).map(c => [c._id, c]));
  const byMember = new Map();
  for (const s of live.scores) {
    const ev = evById.get(s.eventId); if (!ev || !s.memberId) continue;
    // Kevin, Dec 7 2026: a round scored on this site has no adjustedGross; it counts too (handicaps roundAdjustedGross).
    const a = roundAdjustedGross(s, courses.get(ev.courseId || 'sterling')); if (!a) continue;
    const v = scoreForHandicap(ev, s, a.value, { tees: live.tees || [], handicapRows: hBy.get(s.memberId) || [], entry: enById.get(s.entryId) || enByMem.get(s.eventId + '|' + s.memberId) || null, chosenTee: live.teeOf ? live.teeOf.get(s.memberId) : null });
    if (v.skip) continue;
    if (!byMember.has(s.memberId)) byMember.set(s.memberId, []);
    byMember.get(s.memberId).push({ date: roundDate(ev.startDate, s.day), adjustedGross: v.value, format: s.format || ev.format });
  }
  return live.hcps.map(h => {
    const res = competitionHandicap(byMember.get(h.memberId) || [], { asOf });
    const used = res.used.map(u => u.adjustedGross), was = h.competitionHandicap ?? null;
    return { h, was, handicap: res.handicap, used, same: res.handicap === was && JSON.stringify(used) === JSON.stringify(h.competitionScoresUsed || []) };
  });
}

/** Reads the live rows (one organization, or all of them) and works the plan out. */
export async function loadPlan(asOf, orgId = null) {
  const [scores, events, hcps, courses] = await Promise.all([all(wixData.query('Scores')), all(wixData.query('Events')), all(wixData.query('Handicaps')), all(wixData.query('Courses'))]);
  // Kevin, Dec 6 2026 (backend/birdieMania.js): a 2027+ Birdie Mania score counts, moved to the White tee; older ones do not.
  const bmIds = events.filter(needsEntryTee).map(e => e._id);
  const [tees, bmEntries] = bmIds.length ? await Promise.all([all(wixData.query('Tees')), all(wixData.query('Entries').hasSome('eventId', bmIds))]) : [[], []];
  let mine = hcps;
  const mems = await all(orgId ? wixData.query('Members').eq('organizationId', orgId) : wixData.query('Members'));
  if (orgId) { const ids = new Set(mems.map(m => m._id)); mine = hcps.filter(h => ids.has(h.memberId)); }
  return planHandicaps({ scores, events, hcps: mine, courses, tees, bmEntries, teeOf: new Map(mems.map(m => [m._id, m.chosenTee])) }, asOf);
}

/** Puts one plan line on its Handicaps row (kept: the number it had before the first change). */
export function applyLine(p, asOf) {
  const h = p.h;
  if (p.handicap !== p.was) h.workbookCompetitionHandicap = h.workbookCompetitionHandicap ?? p.was;
  h.competitionHandicap = p.handicap; h.competitionScoresUsed = p.used; h.competitionAsOf = asOf; h.competitionRule = RULE;
  return h;
}

/** The daily recalculation: writes only the rows whose number or scores used changed. Returns counts. */
export async function dailyRecalc(orgId = 'sterling-mga', asOf = new Date()) {
  const plan = await loadPlan(asOf, orgId), rows = plan.filter(p => !p.same).map(p => applyLine(p, asOf));
  for (let i = 0; i < rows.length; i += 500) await wixData.bulkUpdate('Handicaps', rows.slice(i, i + 500), SA);
  return { rows: plan.length, changed: rows.length, numbers: plan.filter(p => p.handicap !== p.was).length };
}
