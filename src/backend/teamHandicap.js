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
const half = x => Math.floor(x + 0.5 + 1e-9);
const fmt = x => { const r = Math.round(x * 10) / 10; return String(r); };

/** Does this event play to a team handicap? */
export function isTeamEvent(ev) {
  if (!ev) return false;
  return Number(ev.teamSize) >= 2 || String(ev.unit || '').toLowerCase() === 'team';
}

/** 'pct' or 'usga' (only when the event asked for it). */
export function teamHcpMethod(ev) {
  const d = (ev && ev.details) || {};
  return d.teamHcpMethod === 'usga' ? 'usga' : 'pct';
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
  let method = teamHcpMethod(ev);
  const missing = !list.length || list.some(h => h === null);
  const pct = ev && num(ev.handicapAllowance) != null && Number(ev.handicapAllowance) > 0 ? Number(ev.handicapAllowance) : 100;
  if (method === 'usga' && !USGA_SPLIT[list.length]) method = 'pct'; // a team of 1 or 5+ has no USGA split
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
  if (teamHcpMethod(ev) === 'usga') return 'Team handicap: USGA scramble split by player (4 players 25/20/15/10%, 3 players 30/20/10%, 2 players 35/15%, lowest handicap first).';
  const pct = ev && num(ev.handicapAllowance) != null && Number(ev.handicapAllowance) > 0 ? Number(ev.handicapAllowance) : 100;
  return `Team handicap: ${fmt(pct)}% of the team's total handicap.`;
}

/** Net for a team row: gross − team handicap (one decimal), null when the team needs a handicap. */
export function teamNet(gross, th) {
  if (gross == null || !th || th.value == null) return null;
  return Math.round((Number(gross) - th.value) * 10) / 10;
}
