// Kevin, Dec 13 2026: "for a scramble format, don't ask for each player's score. Only ask for the team score."
// A scramble has one ball and one score a team, so the scorecard photo flow (Add cards) works with one row a team.
// Only a scramble: every other team format (shamble, best ball, ...) keeps a score for every player.
// Pure helpers (no Wix calls) so they can be tested with node: tests/local/team-score.mjs.

const nm = e => String((e && (e.playerName || e.guestName)) || '').replace(/\s+/g, ' ').trim();
const hasHoles = e => Array.isArray(e && e.holeScores) && e.holeScores.some(h => h != null);

/** One score for the whole team? True for a scramble only. */
export function teamScoreFormat(ev) { return !!ev && /scramble/i.test(String(ev.format || '')); }

/**
 * Teams of an event from its Entries rows. The captain is the row that stands for the team on the card screens:
 * the first entered player by name (then id); with nobody entered, the first row.
 * @returns {{ capOf: Map<string,string>, teams: Map<string,{ cap: object, members: object[] }> }} capOf: entry id -> captain's entry id; teams: by captain's entry id.
 */
export function teamUnits(entries) {
  const by = new Map();
  for (const e of entries || []) { if (!e || !e.teamId) continue; const k = String(e.teamId); if (!by.has(k)) by.set(k, []); by.get(k).push(e); }
  const capOf = new Map(), teams = new Map();
  const ord = (a, b) => nm(a).localeCompare(nm(b)) || String(a._id).localeCompare(String(b._id));
  for (const list of by.values()) {
    const members = list.slice().sort(ord);
    const cap = members.find(m => m.status === 'entered') || members[0];
    teams.set(cap._id, { cap, members });
    for (const m of members) capOf.set(m._id, cap._id);
  }
  return { capOf, teams };
}

/** The team's name on the card screens: every entered player (all of them when nobody is entered). */
export function teamLabel(team) {
  const ent = team.members.filter(m => m.status === 'entered');
  return (ent.length ? ent : team.members).map(nm).filter(Boolean).join(' / ');
}

/**
 * captureInfo players of one group -> one row a team (players with no team stay as they are).
 * @param {Array<object>} players rows as captureInfo builds them ({ entryId, status, name, hcp, holes, ... })
 * @param {{ capOf: Map, teams: Map }} units from teamUnits()
 * @param {Map<string, number|null>} [teamHcp] team handicap by captain's entry id
 * @param {(holes: any) => Array<number|null>} holesOf turns an Entries.holeScores into 18 values
 */
export function collapseToTeams(players, units, teamHcp, holesOf) {
  const out = [], done = new Set();
  for (const p of players || []) {
    const capId = units.capOf.get(p.entryId);
    if (!capId) { out.push(p); continue; }
    if (done.has(capId)) continue;
    done.add(capId);
    const t = units.teams.get(capId);
    const scored = t.members.find(hasHoles);
    out.push({ entryId: capId, status: t.members.some(m => m.status === 'entered') ? 'entered' : (t.cap.status || 'entered'), name: teamLabel(t),
      hcp: teamHcp && teamHcp.has(capId) ? teamHcp.get(capId) : null, tee: '', flight: t.cap.flightNumber || null, holes: holesOf(scored ? scored.holeScores : null, scored), guest: false, guestGross: false, team: true, size: t.members.length });
  }
  return out;
}

/** Entry ids a photo or a read names -> their captains, each once, in order. Ids with no team stay. */
export function toCaptains(ids, units) { const seen = new Set(), out = []; for (const id of ids || []) { const c = units.capOf.get(String(id)) || String(id); if (!seen.has(c)) { seen.add(c); out.push(c); } } return out; }

/** Teammates who take the captain's holes when a team card is posted: entered players of the team, not the row itself, not rows posted in the same save. */
export function teamFanOut(e, mates, postedIds) { const skip = new Set((postedIds || []).map(String)); return (mates || []).filter(m => m && m._id !== e._id && m.status === 'entered' && !skip.has(String(m._id))); }
