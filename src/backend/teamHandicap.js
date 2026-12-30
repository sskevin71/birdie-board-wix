// Birdie Board Solutions — team handicap for team events (Kevin, Dec 7 2026, HANDICAP ALLOWANCES items 2 and 2b).
// A team event (teamSize 2+ or unit 'team': scrambles, shambles, best ball, Pinehurst) plays to ONE team handicap the site works out,
// never typed: from each player's Plays-to handicap (Entries.tournamentHandicap) and the event's method:
//   'pct'  (default, as before): the event's handicapAllowance % of the team total, e.g. Santa's Revenge 25% of 52 = 13.
//   'usga' (client option): USGA scramble split by player, lowest to highest handicap in the team:
//          4 players 25/20/15/10 %, 3 players 30/20/10 %, 2 players 35/15 %; team handicap = the sum, rounded.
// Rounding: .5 up (as applyAllowance). A player with no handicap: no number, text 'needs a handicap'.
// Before Dec 7 2026 every Scores save took ONE entry's handicap (x the allowance) for the whole team (found by item 2's check).
// Pure (no Wix imports) so tests/local/team-hcp.mjs runs it in node. The method is kept on the event as details.teamHcpMethod.

export const USGA_SPLIT = { 4: [25, 20, 15, 10], 3: [30, 20, 10], 2: [35, 15] };
export const TEAM_HCP_METHODS = [
  { id: 'pct', label: '% of team total' },
  { id: 'usga', label: 'USGA scramble split by player' },
];

const num = x => (x === null || x === undefined || x === '' || isNaN(Number(x)) ? null : Number(x));
// Handicap math audit (Kevin, Dec 8 2026): .5 away from zero, the same as handicaps.js roundHalfUp (plus teams: -1.5 is -2).
const half = x => { const r = Math.round(Math.abs(x) + 1e-9) * Math.sign(x); return r === 0 ? 0 : r; };
const fmt = x => { const r = Math.round(x * 10) / 10; return String(r); };

/** Does this event play to a team handicap? */
export function isTeamEvent(ev) {
  if (!ev) return false;
  return Number(ev.teamSize) >= 2 || String(ev.unit || '').toLowerCase() === 'team';
}

/**
 * Pairs and teams where every player plays his own ball to his own handicap (Modified Pinehurst, best ball, four-ball, shamble,
 * Member-Member): the team's gross is the lowest gross on each hole and its net is the lowest net on each hole, so there is no
 * one team number. The 2026 results show it: a pair's net was worked out hole by hole, about half of the two handicaps added up.
 * Before Dec 29 2026 a team score typed as a total, or read from a card photo, took 100% of BOTH handicaps off. An event that
 * sets a team percentage or the USGA split keeps its one team handicap.
 */
export function ownHandicaps(ev) {
  if (!isTeamEvent(ev) || teamHcpMethod(ev) === 'usga') return false;
  if (num(ev.handicapAllowance) != null && Number(ev.handicapAllowance) > 0) return false;
  return /modified\s*(pinehurst|chapman)|best\s*-?\s*ball|better\s*ball|four\s*-?\s*ball|low\s*ball|shamble|member\s*-?\s*member/i.test(String(ev.format || ''));
}
/** Does the site show one team handicap for this event? */
export function showsTeamHandicap(ev) { return isTeamEvent(ev) && !ownHandicaps(ev); }
export const OWN_HCP_WORDS = 'Each player uses his own MGA Competition Handicap. On each hole the lowest gross score and the lowest net score count for the team; both can be the same player\'s.';

/** 'pct' or 'usga' (only when the event asked for it). */
export function teamHcpMethod(ev) {
  const d = (ev && ev.details && typeof ev.details === 'object') ? ev.details : {};
  // My Event Center events may keep their details as text, so their choice sits on the row itself (teamHcpMethod).
  const m = d.teamHcpMethod != null ? d.teamHcpMethod : (ev && ev.teamHcpMethod);
  return m === 'usga' ? 'usga' : 'pct';
}

/** Normalise what an event form sends: 'usga' or 'pct'. */
export function normTeamHcpMethod(x) { return x === 'usga' ? 'usga' : 'pct'; }

/**
 * @param {Array<number|null>} hcps  each player's Plays-to handicap
 * @param {object} ev  Events row (handicapAllowance, details.teamHcpMethod)
 * @returns {{value:number|null, total:number|null, method:'pct'|'usga', pct:number|null, hcps:Array, text:string, missing:boolean}}
 */
export function teamHandicap(hcps, ev) {
  const list = (hcps || []).map(num);
  // Set by the board (Kevin, Dec 13 2026): a team handicap typed on the card screen wins over the worked-out one. It rides on
  // the list as .set (teamHcps() below builds the list from the team's Entries rows) and keeps two decimals.
  const set = hcps && hcps.set != null && hcps.set !== '' && isFinite(Number(hcps.set)) ? round2(Number(hcps.set)) : null;
  if (set !== null) { const known = list.filter(h => h !== null); return { value: set, total: known.length ? round2(known.reduce((a, b) => a + b, 0)) : null, method: 'set', pct: null, hcps: list, text: `Set by the board: ${set}`, missing: false }; }
  let method = teamHcpMethod(ev);
  const missing = !list.length || list.some(h => h === null);
  const pct = ev && num(ev.handicapAllowance) != null && Number(ev.handicapAllowance) > 0 ? Number(ev.handicapAllowance) : 100;
  if (method === 'usga' && !USGA_SPLIT[list.length]) method = 'pct'; // a team of 1 or 5+ has no USGA split
  if (!missing && ownHandicaps(ev)) return { value: null, total: Math.round(list.reduce((a, b) => a + b, 0) * 10) / 10, method: 'own', pct: null, hcps: list, text: 'Each player uses his own handicap', missing: false, own: true };
  if (missing) return { value: null, total: null, method, pct: method === 'pct' ? pct : null, hcps: list, text: 'needs a handicap', missing: true };
  const total = Math.round(list.reduce((a, b) => a + b, 0) * 10) / 10;
  if (method === 'usga') {
    const sorted = [...list].sort((a, b) => a - b);
    const split = USGA_SPLIT[sorted.length];
    const raw = sorted.reduce((a, h, i) => a + (h * split[i]) / 100, 0);
    const value = half(raw);
    const parts = sorted.map((h, i) => `${split[i]}% of ${fmt(h)}`).join(' + ');
    return { value, total, method, pct: null, hcps: list, text: `USGA split: ${parts} = ${fmt(raw)}${fmt(raw) === String(value) ? '' : ' → ' + value}`, missing: false };
  }
  const value = half((total * pct) / 100);
  return { value, total, method, pct, hcps: list, text: `${fmt(pct)}% of team total ${fmt(total)} = ${value}`, missing: false };
}

/** Rules-sheet / form words for the event's choice. */
export function teamHcpWords(ev) {
  if (!isTeamEvent(ev)) return '';
  if (ownHandicaps(ev)) return OWN_HCP_WORDS;
  if (teamHcpMethod(ev) === 'usga') return 'Team handicap: USGA scramble split by player (4 players 25/20/15/10%, 3 players 30/20/10%, 2 players 35/15%, lowest handicap first).';
  const pct = ev && num(ev.handicapAllowance) != null && Number(ev.handicapAllowance) > 0 ? Number(ev.handicapAllowance) : 100;
  return `Team handicap: ${fmt(pct)}% of the team's total handicap.`;
}

/** Net for a team row: gross − team handicap (two decimals, Kevin Dec 13 2026; was one), null when the team needs a handicap. */
export function teamNet(gross, th) {
  if (gross == null || !th || th.value == null) return null;
  return round2(Number(gross) - th.value);
}

/** Two decimals (Kevin, Dec 13 2026: 'fix that so I have 2 decimals'). */
export function round2(x) { const r = Math.round((Number(x) + (Number(x) >= 0 ? 1e-9 : -1e-9)) * 100) / 100; return r === 0 ? 0 : r; }

/** The handicaps of a team's Entries rows for teamHandicap(), carrying the board's own team handicap (Entries.teamHcpSet) when one is set. */
export function teamHcps(rows, pick) {
  const list = (rows || []).map(pick || (r => r.tournamentHandicap));
  const withSet = (rows || []).find(r => r && r.teamHcpSet != null && r.teamHcpSet !== '' && isFinite(Number(r.teamHcpSet)));
  if (withSet) list.set = Number(withSet.teamHcpSet);
  return list;
}

/**
 * My Event Center forms (Add event, Edit event, charity Set up / edit event): 'Team handicap' box (HANDICAP ALLOWANCES item 2,
 * Kevin Dec 7 2026). The form sends { size: 1-4, allowance: '' | 1-100, method: 'pct' | 'usga' } only when the organizer
 * changed the box. Returns the clean values or throws a message for the organizer.
 */
export function teamHcpForm(x) {
  if (!x || typeof x !== 'object') return null;
  const size = Math.round(Number(x.size));
  if (!(size >= 1 && size <= 4)) throw new Error('Pick how many players are on a team (1 to 4).');
  let allowance = null;
  if (x.allowance !== '' && x.allowance != null) {
    const a = Number(x.allowance);
    if (isNaN(a) || a <= 0 || a > 100) throw new Error('Handicap allowance is a percent from 1 to 100 (leave it blank for 100%).');
    allowance = Math.round(a * 10) / 10;
  }
  return { size, allowance, method: size >= 2 ? normTeamHcpMethod(x.method) : 'pct' };
}

/** Puts a clean teamHcpForm onto an Events row (changes only these fields). */
export function applyTeamHcpForm(ev, f) {
  if (!ev || !f) return ev;
  ev.teamSize = f.size;
  ev.unit = f.size >= 2 ? 'team' : 'player';
  ev.handicapAllowance = f.allowance;
  if (ev.details && typeof ev.details === 'object') { ev.details = Object.assign({}, ev.details, { teamHcpMethod: f.method }); if ('teamHcpMethod' in ev) ev.teamHcpMethod = f.method; }
  else ev.teamHcpMethod = f.method;
  return ev;
}
