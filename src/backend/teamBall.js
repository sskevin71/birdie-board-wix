// Birdie Board Solutions — team scores from every player's own card (Kevin, Dec 13 2026, site test).
// Kevin: "for any kind of team scoring, make sure that all scores are captured. If it's a 4-man scramble, or a 4-man
// shamble, make sure all 4 scores or all player scores are recorded, even though it may not be taken as the lowest score
// or best score. We still need to capture that."
// The site test found two problems with hole-by-hole team scoring (mga.web.js holesSave): the team's Scores row was
// written from whichever partner's card finished last, and a two-ball team format (Sterling's 2-Man Modified Pinehurst:
// "one best-ball gross and one best-ball net are recorded") was scored as one team total minus one team handicap.
// Rules here:
//   - Every player's own holes, gross and net are kept on the team row (players[]), counted or not.
//   - Own-ball formats (best ball, four-ball, shamble, Modified Pinehurst): on each hole the team takes the lowest gross
//     and, separately, the lowest net, each player's net using his own handicap and the hole's stroke index.
//   - One-ball formats (scramble, alternate shot, foursomes, Chapman, classic Pinehurst): every player keys the team's one
//     ball; the team card is the hole where they agree, and a hole where they differ is listed in mismatches.
// Pure (no Wix imports) so tests/local/team-score.mjs runs it in node.
import { strokesOnHole, roundHalfUp } from 'backend/handicaps';

/** 'own' when each player plays out his own ball and the team takes the best, 'one' when the team plays one ball. */
export function teamBallKind(format) {
  const f = String(format || '').toLowerCase();
  if (/modified\s*pinehurst|best\s*-?\s*ball|four\s*-?\s*ball|shamble|better\s*ball|low\s*ball/.test(f)) return 'own';
  if (/scramble|alternate|foursome|chapman|pinehurst|captain/.test(f)) return 'one';
  return 'own';
}

const num = (v) => (v === null || v === undefined || v === '' || isNaN(Number(v)) ? null : Number(v));

/**
 * @param {Array<{entryId:string, memberId?:string, name?:string, holes:Array<number|null>, hcp:number|null, status?:string}>} players
 * @param {{format?:string, si?:number[]|null, teamHcp?:number|null}} opts  si: the course's 18 stroke indexes;
 *        teamHcp: the one-ball team handicap (scrambles), used for the team net there.
 * @returns {{kind:'own'|'one', complete:boolean, holes:Array<number|null>, gross:number|null, netHoles:Array<number|null>,
 *            net:number|null, players:Array, mismatches:number[]}}
 */
export function teamScore(players, opts = {}) {
  const kind = teamBallKind(opts.format);
  const si = Array.isArray(opts.si) && opts.si.length === 18 ? opts.si.map(Number) : null;
  const playing = (players || []).filter((p) => !/^(WD|NS|no ?show)$/i.test(String(p.status || '')));
  const list = (players || []).map((p) => {
    const holes = Array.from({ length: 18 }, (_, i) => num((p.holes || [])[i]));
    const hcp = num(p.hcp);
    const done = holes.filter((h) => h != null).length;
    const gross = done === 18 ? holes.reduce((a, b) => a + b, 0) : null;
    const netHoles = holes.map((h, i) => (h == null || hcp == null || !si ? null : h - strokesOnHole(roundHalfUp(hcp), si[i], 18)));
    const net = gross != null && hcp != null ? Math.round((gross - hcp) * 10) / 10 : null;
    return { entryId: String(p.entryId || ''), memberId: p.memberId || null, name: p.name || '', status: p.status || 'entered', hcp, holes, thru: done, gross, net, netHoles };
  });
  const live = list.filter((p) => playing.some((q) => String(q.entryId || '') === p.entryId));
  const holes = [], netHoles = [], mismatches = [];
  for (let i = 0; i < 18; i++) {
    const g = live.map((p) => p.holes[i]).filter((h) => h != null);
    if (kind === 'one') {
      const v = g.length ? g[0] : null;
      if (g.some((h) => h !== v)) mismatches.push(i + 1);
      holes.push(g.length && !g.some((h) => h !== v) ? v : null);
      netHoles.push(null);
    } else {
      holes.push(g.length ? Math.min(...g) : null);
      const n = live.map((p) => p.netHoles[i]).filter((h) => h != null);
      netHoles.push(n.length ? Math.min(...n) : null);
    }
  }
  // Own ball: a hole counts once every player still playing has a score on it. One ball: once the players agree.
  const everyHole = (i) => live.length > 0 && live.every((p) => p.holes[i] != null);
  const complete = kind === 'own' ? holes.every((h, i) => h != null && everyHole(i)) : holes.every((h) => h != null);
  const gross = complete ? holes.reduce((a, b) => a + b, 0) : null;
  let net = null;
  if (complete) {
    if (kind === 'own') net = netHoles.every((h) => h != null) ? netHoles.reduce((a, b) => a + b, 0) : null;
    else net = num(opts.teamHcp) != null ? Math.round((gross - num(opts.teamHcp)) * 10) / 10 : null;
  }
  return { kind, complete, holes, gross, netHoles: kind === 'own' ? netHoles : null, net, mismatches,
    players: list.map(({ netHoles: nh, ...p }) => p) };
}
