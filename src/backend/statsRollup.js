// KS-003 (Kevin's plan for Katie Schaefer's player page, Dec 8 2026; docs/katie-player-queue.md): the numbers a stats round rolls up to.
// Pure arithmetic, no Wix imports, so tests/local/ks-stats.mjs can check every figure by hand.
// A round is { id, date, title, course, pars: [18 numbers] | null, holes: [18 scores | null], stats: [18 stat objects | null] }.
// A hole's stat object comes from the hole-by-hole screen (backend mga.web.js _hhStat):
//   putts, chips, sand, pen (counts); fw tee shot: hit | left | right | bl (bunker left) | br (bunker right) | pen | ob;
//   app approach: green | short | long | left | right | bunker; ud up-and-down, ss sand save (true / false); fpl first-putt length bucket.
// Definitions (the usual ones):
//   Fairways hit %   = tee shots on par 4s and 5s marked Fairway / tee shots marked on par 4s and 5s.
//   Greens in reg. % = holes where (score - putts) <= par - 2 / holes with a score, a par and putts; a hole with no putts keyed counts
//                      only when the approach was marked (Green = hit, anything else = missed).
//   Scrambling %     = missed greens where she made par or better / missed greens.
//   Sand saves %     = greenside bunker holes (Sand save tapped Yes or No, or approach in the bunker) where she got up and down (Yes, or par or better).
//   Putts per round  = putts / holes with putts keyed x 18.   Putts per GIR = putts on greens hit / greens hit (with putts keyed).
//   3-putts          = holes with 3 or more putts.  Penalty strokes = the penalty strokes keyed.
//   A round where the score was not her own ball (Pinehurst with a partner, a shamble, a scramble): teeOnly, so just her tee shots count (Kevin, Jan 1 2027).
//   Par 3 / 4 / 5 average = her average score on those holes.   Scoring average = average of rounds with all 18 holes scored.

export const FPL = ['0-3', '3-6', '6-10', '10-20', '20-35', '35+'];
const num = v => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));
const pct = (a, b) => (b > 0 ? Math.round((a / b) * 1000) / 10 : null);
const avg = (a, b, dp = 2) => (b > 0 ? Math.round((a / b) * 10 ** dp) / 10 ** dp : null);

function holeFacts(par, score, s) {
  s = s || {};
  const putts = num(s.putts);
  let gir = null;
  if (par !== null && score !== null && putts !== null) gir = score - putts <= par - 2;
  else if (s.app) gir = s.app === 'green';
  return { par, score, s, putts, gir };
}

/** Everything one set of rounds rolls up to. */
export function rollUp(rounds) {
  const t = {
    rounds: 0, rounds18: 0, holes: 0, scoreSum18: 0, toParSum18: 0, toParRounds: 0,
    fwOpp: 0, fwHit: 0, girOpp: 0, girHit: 0, scrOpp: 0, scrMade: 0, sandOpp: 0, sandSaved: 0,
    puttHoles: 0, putts: 0, girPutts: 0, girPuttHoles: 0, three: 0, pen: 0,
    par: { 3: [0, 0], 4: [0, 0], 5: [0, 0] },
    tee: { left: 0, right: 0, bl: 0, br: 0, pen: 0, ob: 0 },
    app: { short: 0, long: 0, left: 0, right: 0, bunker: 0 },
    fpl: {},
  };
  const list = [];
  for (const r of Array.isArray(rounds) ? rounds : []) {
    const holes = Array.from({ length: 18 }, (_, i) => num(Array.isArray(r.holes) ? r.holes[i] : null));
    const pars = Array.isArray(r.pars) && r.pars.length === 18 && r.pars.every(p => num(p) > 0) ? r.pars.map(Number) : null;
    const played = holes.filter(h => h !== null && h > 0).length;
    if (!played) continue;
    t.rounds++;
    const one = { id: r.id || '', date: r.date || null, title: r.title || '', course: r.course || '', holes: played, score: null, toPar: null, fwHit: 0, fwOpp: 0, girHit: 0, girOpp: 0, putts: 0, puttHoles: 0 };
    let sum = 0, parSum = 0;
    if (r.teeOnly) { for (let i = 0; i < 18; i++) { const s = (Array.isArray(r.stats) ? r.stats[i] : null) || {}; if (!s.fw || (pars && pars[i] === 3)) continue; t.fwOpp++; one.fwOpp++; if (s.fw === 'hit') { t.fwHit++; one.fwHit++; } else if (t.tee[s.fw] !== undefined) t.tee[s.fw]++; } list.push(one); continue; }
    for (let i = 0; i < 18; i++) {
      const score = holes[i];
      if (score === null || score <= 0) continue;
      t.holes++;
      sum += score;
      const par = pars ? pars[i] : null;
      if (par !== null) parSum += par;
      const f = holeFacts(par, score, (Array.isArray(r.stats) ? r.stats[i] : null));
      const s = f.s;
      if (par !== null && t.par[par]) { t.par[par][0] += score; t.par[par][1]++; }
      if (s.fw && (par === null || par > 3)) {
        t.fwOpp++; one.fwOpp++;
        if (s.fw === 'hit') { t.fwHit++; one.fwHit++; } else if (t.tee[s.fw] !== undefined) t.tee[s.fw]++;
      }
      if (s.app && s.app !== 'green' && t.app[s.app] !== undefined) t.app[s.app]++;
      if (f.gir !== null) {
        t.girOpp++; one.girOpp++;
        if (f.gir) { t.girHit++; one.girHit++; }
        else if (par !== null) { t.scrOpp++; if (score <= par) t.scrMade++; }
      }
      const inSand = s.ss === true || s.ss === false || s.app === 'bunker';
      if (inSand) { t.sandOpp++; if (s.ss === true || (s.ss !== false && par !== null && score <= par)) t.sandSaved++; }
      if (f.putts !== null) {
        t.puttHoles++; t.putts += f.putts; one.putts += f.putts; one.puttHoles++;
        if (f.putts >= 3) t.three++;
        if (f.gir === true) { t.girPutts += f.putts; t.girPuttHoles++; }
      }
      const pen = num(s.pen);
      if (pen !== null) t.pen += pen;
      if (s.fpl && FPL.includes(s.fpl)) t.fpl[s.fpl] = (t.fpl[s.fpl] || 0) + 1;
    }
    if (played === 18) {
      t.rounds18++; t.scoreSum18 += sum; one.score = sum;
      if (pars) { one.toPar = sum - parSum; t.toParSum18 += one.toPar; t.toParRounds++; }
    }
    list.push(one);
  }
  const most = o => { const e = Object.entries(o).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]); return e.length ? e[0][0] : null; };
  const teeLeft = t.tee.left + t.tee.bl, teeRight = t.tee.right + t.tee.br;
  return {
    rounds: t.rounds, rounds18: t.rounds18, holes: t.holes,
    scoringAvg: avg(t.scoreSum18, t.rounds18, 1), toParAvg: avg(t.toParSum18, t.toParRounds, 1),
    fairwaysPct: pct(t.fwHit, t.fwOpp), fairways: [t.fwHit, t.fwOpp],
    girPct: pct(t.girHit, t.girOpp), gir: [t.girHit, t.girOpp],
    scramblingPct: pct(t.scrMade, t.scrOpp), scrambling: [t.scrMade, t.scrOpp],
    sandSavePct: pct(t.sandSaved, t.sandOpp), sandSaves: [t.sandSaved, t.sandOpp],
    puttsPerRound: t.puttHoles ? Math.round((t.putts / t.puttHoles) * 18 * 10) / 10 : null,
    puttsPerGir: avg(t.girPutts, t.girPuttHoles, 2),
    threePutts: t.three, threePuttsPerRound: t.puttHoles ? Math.round((t.three / t.puttHoles) * 18 * 10) / 10 : null,
    penalties: t.pen, penaltiesPerRound: t.holes ? Math.round((t.pen / t.holes) * 18 * 10) / 10 : null,
    par3Avg: avg(t.par[3][0], t.par[3][1]), par4Avg: avg(t.par[4][0], t.par[4][1]), par5Avg: avg(t.par[5][0], t.par[5][1]),
    teeMiss: { left: teeLeft, right: teeRight, bunker: t.tee.bl + t.tee.br, penalty: t.tee.pen, ob: t.tee.ob, side: teeLeft > teeRight ? 'left' : teeRight > teeLeft ? 'right' : null },
    approachMiss: { ...t.app, most: most(t.app) },
    firstPutt: t.fpl,
    list: list.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0)),
  };
}

/** Trends: the same roll-up grouped by month (YYYY-MM), by course and by event / round title, newest month first. */
export function trends(rounds) {
  const by = (keyFn) => {
    const m = new Map();
    for (const r of Array.isArray(rounds) ? rounds : []) { const k = keyFn(r); if (!k) continue; if (!m.has(k)) m.set(k, []); m.get(k).push(r); }
    return [...m.entries()].map(([k, rs]) => { const x = rollUp(rs); return { key: k, rounds: x.rounds, scoringAvg: x.scoringAvg, fairwaysPct: x.fairwaysPct, girPct: x.girPct, puttsPerRound: x.puttsPerRound }; }).filter(x => x.rounds);
  };
  const month = r => { const d = r.date ? new Date(r.date) : null; return d && !isNaN(d.getTime()) ? d.toISOString().slice(0, 7) : ''; };
  return {
    byMonth: by(month).sort((a, b) => (a.key < b.key ? 1 : -1)),
    byCourse: by(r => r.course || '').sort((a, b) => b.rounds - a.rounds || a.key.localeCompare(b.key)),
    byEvent: by(r => r.title || '').sort((a, b) => b.rounds - a.rounds || a.key.localeCompare(b.key)),
  };
}
