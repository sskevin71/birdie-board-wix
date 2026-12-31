// Birdie Board Solutions — skins games (pure functions, no Wix imports, so Node can test them).
// A skin goes to the one player with the lowest score on a hole. A tie means no skin on that hole — or, with
// carryovers, the skin rides to the next hole. The pot (buy-in × players in the game) is split evenly per skin won.
// Net skins: each player's score less the strokes he gets on that hole (stroke index), at the game's allowance.
import { strokesOnHole, applyAllowance } from 'backend/handicaps';

export const SKIN_KINDS = { gross: 'Gross skins', net: 'Net skins' };

/** Games an event runs from its settings: none | gross | net | both. */
export function skinGames(setting) {
  if (setting === 'both') return ['gross', 'net'];
  if (setting === 'gross' || setting === 'net') return [setting];
  return [];
}

/**
 * Team skins (2026 skins sheets: a pair wins a hole outright, $40 a team in the pot): on a team event the rows of one team become one
 * row in the game. Own-ball formats take the team's lowest gross on the hole; one-ball formats (scramble) the score the partners keyed.
 * @param rows every player in the field: {id, memberId, name, teamId, flight, inSkins, holes, days}
 * @param kind 'own' | 'one'
 * @returns one row per team with a player in the skins (a player with no team stays on his own); count = players who paid in.
 */
export function skinTeams(rows, kind) {
  const by = new Map();
  for (const r of rows || []) { const k = r.teamId || 'p:' + r.id; if (!by.has(k)) by.set(k, []); by.get(k).push(r); }
  const best = lists => Array.from({ length: 18 }, (_, i) => {
    const v = lists.map(h => (Array.isArray(h) ? h[i] : null)).filter(x => x !== null && x !== undefined && x !== '' && Number(x) > 0).map(Number);
    if (!v.length) return null;
    return kind === 'one' && v.some(x => x !== v[0]) ? null : Math.min(...v);
  });
  const out = [];
  for (const list of by.values()) {
    const paid = list.filter(r => r.inSkins);
    if (!paid.length) continue;
    const first = paid[0], days = {};
    for (const d of new Set(list.flatMap(r => Object.keys(r.days || {})))) days[d] = best(list.map(r => (r.days || {})[d]));
    out.push({ id: first.id, memberId: first.memberId, memberIds: list.map(r => r.memberId).filter(Boolean), name: list.map(r => r.name).filter(Boolean).join(' / '), handicap: null,
      holes: best(list.map(r => r.holes)), days, flight: first.flight, count: paid.length, pays: Math.round(paid.reduce((t, r) => t + (Number(r.pays) || 0), 0) * 100) / 100 });
  }
  return out;
}

const cents = x => Math.floor(Math.round(x * 1000) / 10) / 100; // round down to the cent (the club keeps the odd penny)

/**
 * @param players [{id, name, holes:number[18] (null/'' for not played), handicap}]
 * @param o {kind:'gross'|'net', strokeIndex:number[18], carryover:boolean, buyIn:number, allowance:number (percent, net only)}
 */
export function computeSkins(players, o = {}) {
  const kind = o.kind || 'gross';
  const si = o.strokeIndex;
  const n = 18;
  if (kind === 'net' && !(Array.isArray(si) && si.length === n)) return { kind, error: 'Net skins need the hole stroke index for this course (Handicaps tab → Course holes).' };
  const allowance = o.allowance ? Number(o.allowance) : 100;
  const inGame = players.filter(p => Array.isArray(p.holes) && p.holes.some(v => v !== null && v !== '' && v !== undefined));
  const play = inGame.map(p => {
    const ph = p.handicap === null || p.handicap === undefined || p.handicap === '' ? 0 : applyAllowance(Number(p.handicap), allowance); // audit Dec 8 2026: same rounding as handicaps.js
    const scores = Array.from({ length: n }, (_, i) => {
      const g = p.holes[i];
      if (g === null || g === undefined || g === '' || !(Number(g) > 0)) return null;
      return kind === 'net' ? Number(g) - strokesOnHole(ph, Number(si[i]), n) : Number(g);
    });
    return { id: p.id, name: p.name, playing: ph, scores };
  });
  const holes = [];
  let carry = 0;
  for (let i = 0; i < n; i++) {
    const s = play.filter(p => p.scores[i] !== null);
    if (!s.length) { holes.push({ hole: i + 1, winner: null, score: null, skins: 0, tied: 0, carried: carry, played: 0 }); continue; }
    const low = Math.min(...s.map(p => p.scores[i]));
    const at = s.filter(p => p.scores[i] === low);
    if (at.length === 1) {
      holes.push({ hole: i + 1, winner: { id: at[0].id, name: at[0].name }, score: low, skins: 1 + carry, tied: 0, carried: 0, played: s.length });
      carry = 0;
    } else {
      if (o.carryover) carry++;
      holes.push({ hole: i + 1, winner: null, score: low, skins: 0, tied: at.length, carried: o.carryover ? carry : 0, played: s.length });
    }
  }
  const totalSkins = holes.reduce((t, h) => t + h.skins, 0);
  const buyIn = Number(o.buyIn) || 0;
  const pot = o.pot != null ? Number(o.pot) || 0 : Math.round(buyIn * (o.entrants != null ? o.entrants : inGame.length) * 100) / 100; // o.pot: what the players really paid
  const value = totalSkins ? cents(pot / totalSkins) : 0;
  const byWinner = new Map();
  for (const h of holes) if (h.winner) {
    const w = byWinner.get(h.winner.id) || { id: h.winner.id, name: h.winner.name, skins: 0, holes: [] };
    w.skins += h.skins; w.holes.push(h.hole); byWinner.set(h.winner.id, w);
  }
  const winners = [...byWinner.values()].map(w => ({ ...w, money: Math.round(w.skins * value * 100) / 100 })).sort((a, b) => b.skins - a.skins || a.name.localeCompare(b.name));
  const paid = winners.reduce((t, w) => t + w.money, 0);
  return { kind, label: SKIN_KINDS[kind], players: inGame.length, pot, value, totalSkins, holes, winners, unclaimed: carry, leftover: Math.round((pot - paid) * 100) / 100,
    note: !totalSkins && inGame.length ? 'No skins were won — every hole was tied.' : null };
}
