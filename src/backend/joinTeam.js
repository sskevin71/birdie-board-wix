// Birdie Board Solutions — join a team that still needs players (Kevin, Dec 8 2026).
// "These folks will be able to sign up online ... they should be able to pick any singles they want to play with ...
//  when they click on somebody his handicap information should pop up on the side of his name ... so folks can make sure
//  that they're only an 8-stroke differential away."
// Pure rules, no Wix imports: used by mga.web.js (teamPickInfo, _signUpCore) and tests/local/join-team.mjs.

const LIVE = ['entered', 'waitlist'];
const nameOf = e => String(e.playerName || e.guestName || 'Player').trim();
const num = v => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));

/** Teams in an event that still have room: [{ teamId, status, spots, players: [{ name, playsTo, guest }] }].
 *  A player signed up alone with no teamId is his own one-man team (teamId = his entry id, kind 'entry'). */
export function openTeams(entries, teamSize) {
  const size = Number(teamSize) || 1;
  if (size < 2) return [];
  const by = new Map();
  for (const e of entries || []) {
    if (!LIVE.includes(e.status)) continue;
    const key = e.teamId || ('entry:' + e._id);
    if (!by.has(key)) by.set(key, { teamId: key, status: e.status, players: [], memberIds: [] });
    const t = by.get(key);
    t.players.push({ name: nameOf(e), playsTo: num(e.tournamentHandicap), guest: !e.memberId });
    if (e.memberId) t.memberIds.push(e.memberId);
  }
  return [...by.values()].filter(t => t.players.length < size).map(t => ({ ...t, spots: size - t.players.length }))
    .sort((a, b) => b.players.length - a.players.length || a.players[0].name.localeCompare(b.players[0].name));
}

/** Member ids already in the event (any team, full or not): they are picked through their team, never as a new partner. */
export function enteredMemberIds(entries) {
  return new Set((entries || []).filter(e => LIVE.includes(e.status) && e.memberId).map(e => e.memberId));
}

/** Checks joining a team: room for me + my picks, and the handicap gap with the players already on it.
 *  mine: plays-to numbers of the new players (me first). Returns { ok, message?, gap?, limit? }. */
export function joinCheck(team, teamSize, addCount, minePlaysTo, limit = 8) {
  if (!team) return { ok: false, message: 'That team is no longer open. Pick another team or sign up alone.' };
  const room = (Number(teamSize) || 1) - team.players.length;
  if (addCount > room) return { ok: false, message: 'That team has room for ' + room + ' more player' + (room === 1 ? '' : 's') + '.' };
  const all = team.players.map(p => p.playsTo).concat(minePlaysTo || []).filter(v => v !== null && v !== undefined);
  if (all.length < 2) return { ok: true, gap: 0, limit };
  const gap = Math.max(...all) - Math.min(...all);
  return gap <= limit ? { ok: true, gap, limit } : { ok: false, gap, limit, message: 'Handicap gap would be ' + gap + ' strokes; this event allows ' + limit + '. Pick another team or sign up alone.' };
}

/** One line for a team in the picker: "Southern, Jon (9) · Empie, Robert (14) — 1 spot". */
export function teamLabel(t) {
  const ps = t.players.map(p => p.name + ' (' + (p.playsTo === null ? 'no hcp' : fmt(p.playsTo)) + ')').join(' · ');
  return ps + ' — ' + t.spots + ' spot' + (t.spots === 1 ? '' : 's') + (t.status === 'waitlist' ? ' · waitlist' : '');
}
export const fmt = v => (v === null || v === undefined ? '–' : v < 0 ? '+' + Math.abs(v) : String(v));
