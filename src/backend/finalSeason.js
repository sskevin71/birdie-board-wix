// Seasons that are closed: the MGA's own final money and points list is the record, whatever the event rows add up to.
// Kevin, Dec 31 2026, on the final 2026 list from the old site: "These are the final results. Whatever errors there are will be
// swallowed by 2026, and we'll start fresh with 2027." and "When someone looks up what they did last year, these are the results
// they need to see." The list is the MoneyList rows (data/sterling/money-list/money-list-2026.json, the same 198 lines).
// Every season total the site shows for a closed season comes from it, and nothing is ever added on top. Pure, no imports.
const CLOSED = { 'sterling-mga': [2026] };
const r2 = n => Math.round(Number(n || 0) * 100) / 100;

export const isFinalSeason = (orgId, season) => (CLOSED[orgId] || []).includes(Number(season));

/** MoneyList rows as Player of the Year standings, the same shape as results.js poyStandings; places, ties and totals as on the list. */
export function finalStandings(rows, cutoff = 24) {
  const list = (rows || []).slice().sort((a, b) => a.rank - b.rank || String(a.playerName).localeCompare(String(b.playerName)));
  const lead = list.length ? Number(list[0].points) : 0, cut = list.length >= cutoff ? Number(list[cutoff - 1].points) : 0;
  return list.map(r => ({ memberId: r.memberId || null, nameKey: r.nameKey, name: r.playerName, events: Number(r.events) || 0, money: r2(r.prize), points: r2(r.points),
    rank: r.rank, tied: !!r.tied, rankText: (r.tied ? 'T' : '') + r.rank, behindLeader: r2(lead - r.points), toCutoff: r.rank <= cutoff ? 0 : r2(cut - r.points), inHorseRace: r.rank <= cutoff }));
}
