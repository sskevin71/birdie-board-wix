// Birdie Board Solutions — flights, results, POY points and prize money (Velo backend, pure functions)
// Rules from the Master Functional Spec: "Player of the Year points", "Prize money",
// "Tees, flights, cancellations" and "Calculation rules (must match the workbook)".

import { strokesOnHole } from 'backend/handicaps';

export const DEFAULT_POINTS_TABLES = {
  Standard: [10, 7, 5, 3],
  Team: [8, 6, 4, 2],
  Major: [20, 14, 10, 6],
};

export const MATCH_PLAY_POINTS = {
  championship: { winner: 20, runnerUp: 14, semi: 10, quarter: 6, sweet16: 3, round2: 2 },
  consolation: { winner: 11, runnerUp: 8, semi: 6, quarter: 4, sweet16: 2, round2: 1 },
};

const PLAYED = ['played', 'WD', 'DQ']; // get participation points
const HAS_SCORE = ['played'];

export function round2(x) { return Math.round(x * 100) / 100; }

export function ordinal(n) {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

/** Default places paid for points: flights of 9 or fewer pay 1st–3rd; 10+ pay as if 12 (1st–4th). */
export function defaultPointsPlaces(flightSize) {
  return flightSize <= 9 ? 3 : 4;
}

/** Look up prize amounts by flight size (exact size, else the nearest smaller size, else smallest). */
export function prizeForFlightSize(prizeTable, flightSize) {
  // prizeTable: [{flightSize, place:1|2, gross, net}]
  if (!prizeTable || prizeTable.length === 0) return { gross: [], net: [] };
  const sizes = [...new Set(prizeTable.map(p => p.flightSize))].sort((a, b) => a - b);
  let size = sizes.filter(s => s <= flightSize).pop();
  if (size === undefined) size = sizes[0];
  const rows = prizeTable.filter(p => p.flightSize === size).sort((a, b) => a.place - b.place);
  return { gross: rows.map(r => r.gross), net: rows.map(r => r.net) };
}

/** Kevin, Dec 5 2026: an event can set its prize money as one amount per flight, split between the places (default 65% 1st,
 *  35% 2nd), paid for gross and for net alike. Returns null when the event has no amount, so the prize table is used. */
export function prizeFromPurse(details) {
  const d = details || {}, purse = Number(d.flightPurse);
  if (!(purse > 0)) return null;
  const split = (Array.isArray(d.payoutSplit) && d.payoutSplit.length ? d.payoutSplit : [65, 35]).map(Number).filter(x => x > 0);
  const amt = split.map(pct => Math.round(purse * pct) / 100);
  return { gross: amt.slice(), net: amt.slice() };
}

/**
 * Kevin, Dec 6 2026 (Sterling MGA: Santa's Revenge, Jan 9 2-Man Pinehurst): prize money is a pot per flight of
 * perPlayer dollars for every man signed up in the flight (entered, WD, DQ and no-shows, who still owe the fee),
 * shared between gross and net (grossShare %, default 50) and paid firstPct % to 1st and the rest to 2nd (default 65/35).
 * Returns prize amounts "each" (per player, as the prize table does: a team's prize is split among its players by
 * teamSize) plus the words for the flight note. pool: { perPlayer, firstPct?, grossShare? }; null when not set.
 */
export function poolPrize(pool, players, teamSize = 1) {
  const per = Number(pool && pool.perPlayer);
  if (!pool || !(per > 0) || !(players > 0)) return null;
  const first = pool.firstPct == null || pool.firstPct === '' ? 65 : Number(pool.firstPct);
  const gs = pool.grossShare == null || pool.grossShare === '' ? 50 : Number(pool.grossShare);
  const ts = Math.max(1, Number(teamSize) || 1);
  const total = per * players, g = total * gs / 100, n = total - g;
  const each = x => Math.round(x / ts * 100) / 100;
  const amounts = pot => [each(pot * first / 100), each(pot * (100 - first) / 100)];
  const $ = x => '$' + (Math.round(x * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: x % 1 ? 2 : 0, maximumFractionDigits: 2 });
  const team = ts > 1 ? ` (a team's prize shared by its ${ts} players)` : '';
  return {
    gross: gs > 0 ? amounts(g) : [], net: gs < 100 ? amounts(n) : [], total,
    note: `Prize money: ${$(per)} × ${players} signed up = ${$(total)}; gross ${$(g)} (1st ${$(g * first / 100)}, 2nd ${$(g * (100 - first) / 100)}), net ${$(n)} (1st ${$(n * first / 100)}, 2nd ${$(n * (100 - first) / 100)})${team}.`
  };
}

/* ---------------- Flights ---------------- */

/**
 * Suggest flights by Tournament Handicap.
 * @param {{id:string, name:string, tournamentHandicap:number}[]} players
 * @param {{targetSize?:number, flightCount?:number, maxSpread?:number}} opts
 */
export function suggestFlights(players, opts = {}) {
  const maxSpread = opts.maxSpread ?? 4;
  const sorted = [...players].sort((a, b) => (a.tournamentHandicap ?? 99) - (b.tournamentHandicap ?? 99)
    || String(a.name).localeCompare(String(b.name)));
  const n = sorted.length;
  if (n === 0) return [];
  const count = opts.flightCount || Math.max(1, Math.round(n / (opts.targetSize || 12)));
  const base = Math.floor(n / count);
  let extra = n % count;
  const flights = [];
  let i = 0;
  for (let f = 1; f <= count; f++) {
    const size = base + (extra > 0 ? 1 : 0);
    if (extra > 0) extra--;
    const members = sorted.slice(i, i + size);
    i += size;
    const hcps = members.map(m => m.tournamentHandicap).filter(h => h !== null && h !== undefined);
    const low = Math.min(...hcps);
    const high = Math.max(...hcps);
    flights.push({
      number: f,
      players: members,
      low, high,
      spread: high - low,
      spreadOk: high - low <= maxSpread,
    });
  }
  return flights;
}

/* ---------------- Ranking with ties ---------------- */

function holeSeq(unit, kind, strokeIndex) {
  // returns hole scores ordered by stroke index 1..18 (hardest first)
  const order = strokeIndex.map((si, i) => ({ si, i })).sort((a, b) => a.si - b.si).map(x => x.i);
  return order.map(i => {
    const g = unit.holes ? unit.holes[i] : null;
    if (g === null || g === undefined) return Infinity;
    if (kind === 'gross') return g;
    return g - strokesOnHole(unit.handicap ?? 0, strokeIndex[i], strokeIndex.length);
  });
}

function compareSeq(a, b) {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (a[i] !== b[i]) return a[i] - b[i];
  }
  return 0;
}

/**
 * Rank units by score; returns groups [{start, end, units}] in place order.
 * Ties for 1st or 2nd follow tieRule ('playoff' = scorecard playoff from No.1 handicap hole; 'split').
 * Ties starting at 3rd or worse always stay tied (split).
 */
export function rankWithTies(units, kind, tieRule, strokeIndex) {
  const scoreOf = u => (kind === 'gross' ? u.gross : u.net);
  const sorted = [...units].sort((a, b) => scoreOf(a) - scoreOf(b));
  const groups = [];
  let place = 1;
  let i = 0;
  while (i < sorted.length) {
    let j = i;
    while (j + 1 < sorted.length && scoreOf(sorted[j + 1]) === scoreOf(sorted[i])) j++;
    const tied = sorted.slice(i, j + 1);
    if (tied.length > 1 && place <= 2 && tieRule === 'playoff' && strokeIndex && strokeIndex.length) {
      // scorecard playoff: order by hole scores, hardest hole first; identical cards stay tied
      const seqs = tied.map(u => ({ u, seq: holeSeq(u, kind, strokeIndex) }));
      seqs.sort((a, b) => compareSeq(a.seq, b.seq));
      let k = 0;
      let p = place;
      while (k < seqs.length) {
        let m = k;
        while (m + 1 < seqs.length && compareSeq(seqs[m + 1].seq, seqs[k].seq) === 0) m++;
        const sub = seqs.slice(k, m + 1).map(x => x.u);
        groups.push({ start: p, end: p + sub.length - 1, units: sub, playoff: sub.length < tied.length }); // identical cards (or no hole scores): not a playoff
        p += sub.length;
        k = m + 1;
      }
    } else {
      groups.push({ start: place, end: place + tied.length - 1, units: tied, playoff: false });
    }
    place += tied.length;
    i = j + 1;
  }
  return groups;
}

/** Share of a table across tied places start..end (places beyond the table pay 0). */
function shareOf(table, start, end, count) {
  let sum = 0;
  for (let p = start; p <= end; p++) sum += table[p - 1] || 0;
  return sum / count;
}

/**
 * Place one track the way the Sterling board does (verified against the 2026 Fall Classic flight sheets):
 * places are handed out in turn — 1st Gross, 1st Net, 2nd Gross, 2nd Net, 3rd Gross, 3rd Net, 4th Gross, 4th Net —
 * and a player can hold only one place. A tie group occupies as many places as it has players.
 * If a player tied for a place is the outright best for the next place of the other kind and that place pays money,
 * he takes it instead (2026 Fall Classic Flight 1: Clarke, tied for 1st Net, took 2nd Gross outright; Gilbert,
 * tied for 2nd Net, stayed there rather than take an unpaid 3rd Gross).
 * @returns {{placed: Map<string, any>}}
 */
function placeTrack(units, cfg, strokeIndex) {
  const placed = new Map();
  const unbroken = [];
  const taken = { Gross: new Set(), Net: new Set() };
  const limit = { Gross: cfg.grossPlaces, Net: cfg.netPlaces };
  const score = (u, kind) => (kind === 'Gross' ? u.gross : u.net);
  const order = [];
  for (let k = 1; k <= Math.max(limit.Gross, limit.Net); k++) { if (k <= limit.Gross) order.push(['Gross', k]); if (k <= limit.Net) order.push(['Net', k]); }
  const free = () => units.filter(u => !placed.has(u.id));
  const groups = (kind, k) => rankWithTies(free(), kind.toLowerCase(), k <= (cfg.playoffPlaces || 1) ? cfg.tieRule : 'split', strokeIndex);
  const nextSlot = (kind, after) => { for (let i = after + 1; i < order.length; i++) if (order[i][0] === kind && !taken[kind].has(order[i][1])) return order[i]; return null; };
  for (let i = 0; i < order.length; i++) {
    const [kind, k] = order[i];
    if (taken[kind].has(k)) continue;
    const other = kind === 'Gross' ? 'Net' : 'Gross';
    let g = groups(kind, k)[0];
    if (!g) break;
    let members = g.units;
    if (members.length > 1) {
      const os = nextSlot(other, i);
      if (os) {
        const og = groups(other, os[1])[0];
        const pays = os[1] <= ((cfg.moneyPlaces || {})[other] || 0);
        if (pays && og && og.units.length === 1 && members.includes(og.units[0])) members = members.filter(u => u !== og.units[0]);
      }
      if (members.length === 0) continue;
      if (members.length > 1 && cfg.tieRule === 'playoff' && k <= (cfg.playoffPlaces || 1) && strokeIndex && strokeIndex.length) {
        const sub = rankWithTies(members, kind.toLowerCase(), 'playoff', strokeIndex)[0];
        members = sub.units;
        g = { playoff: sub.playoff };
      }
    }
    const n = members.length;
    for (let p = k; p < k + n; p++) taken[kind].add(p);
    // P4 item 14 (Dec 2026): a tie the playoff should break but cannot (no hole-by-hole scores, or identical cards) is noted for the board
    const wanted = n > 1 && cfg.tieRule === 'playoff' && k <= (cfg.playoffPlaces || 1);
    const noHoles = wanted && (!strokeIndex || !strokeIndex.length || members.some(u => !Array.isArray(u.holes) || u.holes.filter(x => x != null && x !== '').length < (strokeIndex ? strokeIndex.length : 18)));
    if (wanted) unbroken.push({ kind, place: k, names: members.map(u => u.name || u.id), reason: noHoles ? 'no-holes' : 'same-card' });
    for (const u of members) placed.set(u.id, { kind, start: k, end: k + n - 1, tiedCount: n, playoff: !!g.playoff });
  }
  return { placed, unbroken };
}

/**
 * Compute one flight's results.
 * @param {object[]} units players or teams:
 *   {id, name, members?:[{memberId,name,isGuest}], memberId?, isGuest?, status, gross, net, handicap, holes?:number[18]}
 * @param {object} cfg
 *   {pointsTable:[10,7,5,3], grossPointsPlaces?, netPointsPlaces?, grossMoneyPlaces?=2, netMoneyPlaces?=2,
 *    prize:{gross:[182,100], net:[182,100]}, tieRule:'playoff'|'split', participation:2,
 *    countsForPOY:true, finishPoints:true, strokeIndex:number[18]}
 */
export function computeFlightResults(units, cfg) {
  const members = u => (u.members && u.members.length ? u.members : [{ memberId: u.memberId ?? u.id, name: u.name, isGuest: !!u.isGuest }]);
  const isGuestUnit = u => members(u).every(m => m.isGuest);
  const scored = units.filter(u => HAS_SCORE.includes(u.status ?? 'played') && u.gross !== null && u.gross !== undefined);
  const flightSize = scored.length;

  const pointsPlaces = cfg.finishPoints === false ? 0 : (cfg.pointsPlaces ?? defaultPointsPlaces(flightSize));
  const gpp = cfg.grossPointsPlaces ?? pointsPlaces;
  const npp = cfg.netPointsPlaces ?? pointsPlaces;
  const prize = cfg.prize || { gross: [], net: [] };
  const gmp = cfg.grossMoneyPlaces ?? prize.gross.length ?? 2;
  const nmp = cfg.netMoneyPlaces ?? prize.net.length ?? 2;
  const table = cfg.pointsTable || DEFAULT_POINTS_TABLES.Standard;
  const si = cfg.strokeIndex;
  const tieRule = cfg.tieRule || 'playoff';

  // Track A (everyone incl. guests) decides places and money; Track B (no guests) decides points.
  const exclusionPlaces = Math.max(gpp, gmp);
  const moneyPlaces = { Gross: prize.gross.length ? gmp : 0, Net: prize.net.length ? nmp : 0 };
  // P4 item 14 (Sterling MGA board, Dec 3 2026): money and points can play off a different number of places
  // (money: 1st and 2nd; POY points: 1st to 4th). Without them both use playoffPlaces (default 1st only).
  const moneyPO = cfg.moneyPlayoffPlaces ?? cfg.playoffPlaces;
  const pointsPO = cfg.pointsPlayoffPlaces ?? cfg.playoffPlaces;
  const trackA = placeTrack(scored, { tieRule, grossPlaces: exclusionPlaces, netPlaces: Math.max(npp, nmp), moneyPlaces, playoffPlaces: moneyPO }, si);
  const nonGuests = scored.filter(u => !isGuestUnit(u));
  const trackB = placeTrack(nonGuests, { tieRule, grossPlaces: exclusionPlaces, netPlaces: Math.max(npp, nmp), moneyPlaces, playoffPlaces: pointsPO }, si);

  const rows = [];
  for (const u of units) {
    const status = u.status ?? 'played';
    const a = trackA.placed.get(u.id);
    const b = trackB.placed.get(u.id);
    let money = 0;
    if (a) {
      const amounts = a.kind === 'Gross' ? prize.gross.slice(0, gmp) : prize.net.slice(0, nmp);
      money = shareOf(amounts, a.start, a.end, a.tiedCount);
    }
    let finish = 0;
    if (b && cfg.countsForPOY !== false) {
      const limit = b.kind === 'Gross' ? gpp : npp;
      finish = shareOf(table.slice(0, limit), b.start, b.end, b.tiedCount);
    }
    const place = a || null;
    const placeText = place
      ? `${place.tiedCount > 1 ? 'Tied ' : ''}${ordinal(place.start)} ${place.kind}`
      : '';
    for (const m of members(u)) {
      const participation = cfg.countsForPOY === false || m.isGuest ? 0 : (PLAYED.includes(status) ? (cfg.participation ?? 2) : 0);
      const fin = m.isGuest ? 0 : finish;
      rows.push({
        unitId: u.id,
        unitName: u.name,
        memberId: m.memberId,
        name: m.name,
        isGuest: !!m.isGuest,
        status,
        gross: u.gross ?? null,
        net: u.net ?? null,
        placeKind: place ? place.kind : null,
        place: place ? place.start : null,
        tied: place ? place.tiedCount > 1 : false,
        decidedByPlayoff: place ? place.playoff : false,
        placeText,
        pointsPlaceKind: b ? b.kind : null,
        pointsPlace: b ? b.start : null,
        pointsTied: b ? b.tiedCount > 1 : false,
        pointsByPlayoff: b ? b.playoff : false,
        finishPoints: round2(fin),
        participationPoints: participation,
        points: round2(fin + participation),
        pointsExact: fin + participation,
        money: round2(money),
        moneyExact: money,
      });
    }
  }

  return {
    flightSize,
    places: { grossPoints: gpp, netPoints: npp, grossMoney: gmp, netMoney: nmp },
    rows,
    notes: playoffNotes(trackA.unbroken, trackB.unbroken, rows),
    balance: balanceCheck(units, rows, { table, gpp, npp, prize, gmp, nmp, cfg, nonGuests, scored, members, exclusionPlaces }),
  };
}

/** One line per tie the scorecard playoff should have broken but could not, and one per tie it did break. */
function playoffNotes(moneyTies, pointsTies, rows) {
  const out = [];
  const seen = new Set();
  const say = (t, what) => {
    const key = `${t.kind}|${t.place}|${t.names.join('/')}`;
    if (seen.has(key)) return; seen.add(key);
    const why = t.reason === 'no-holes' ? 'no hole-by-hole scores to play off' : 'the cards are the same hole by hole';
    out.push(`Tie for ${ordinal(t.place)} ${t.kind} (${what}): ${t.names.join(', ')} — not played off, ${why}. They tie and split.`);
  };
  moneyTies.forEach(t => say(t, 'money'));
  pointsTies.forEach(t => say(t, 'points'));
  const po = rows.filter(r => r.decidedByPlayoff || r.pointsByPlayoff);
  if (po.length) out.push(`Decided by scorecard playoff (hardest handicap hole first): ${[...new Set(po.map(r => r.unitName || r.name))].join(', ')}.`);
  return out;
}

/** Sterling MGA board policy of Dec 3 2026 (P4 item 14): scorecard playoff for 1st and 2nd money, gross and net, per flight;
 * POY points ties for 1st to 4th by scorecard playoff. For Sterling MGA events from Dec 4 2026 on, unless the event or club says otherwise. */
export const STERLING_PLAYOFF_FROM = '2026-12-04';
export function playoffPlacesFor(orgId, eventDate, details = {}, settings = {}) {
  const n = v => (v === null || v === undefined || v === '' || isNaN(Number(v)) ? null : Number(v));
  const d = details || {}, s = settings || {};
  const policy = /^sterling-mga/.test(String(orgId || '')) && eventDate && new Date(eventDate) >= new Date(STERLING_PLAYOFF_FROM + 'T00:00:00-06:00');
  const base = n(d.playoffPlaces) ?? n(s.playoffPlaces);
  const money = n(d.moneyPlayoffPlaces) ?? base ?? (policy ? 2 : 1);
  const points = n(d.pointsPlayoffPlaces) ?? n(s.pointsPlayoffPlaces) ?? (policy ? 4 : base ?? 1);
  return { money, points, policy: !!policy };
}

function balanceCheck(units, rows, ctx) {
  const { table, gpp, npp, prize, gmp, nmp, cfg, nonGuests, scored, members } = ctx;
  const teamSize = units.length ? members(units[0]).length : 1;
  const participants = rows.filter(r => !r.isGuest && PLAYED.includes(r.status)).length;
  // places are handed out in turn (G1, N1, G2, N2, ...) and each unit holds one, so only the first N slots can fill
  const slotSum = (gT, gN, nT, nN, available) => {
    const slots = [];
    for (let k = 1; k <= Math.max(gN, nN); k++) { if (k <= gN) slots.push(gT[k - 1] || 0); if (k <= nN) slots.push(nT[k - 1] || 0); }
    return slots.slice(0, available).reduce((a, b) => a + b, 0);
  };
  const pointsExpected = cfg.countsForPOY === false ? 0
    : (cfg.participation ?? 2) * participants + teamSize * slotSum(table, gpp, table, npp, nonGuests.length);
  const moneyExpected = slotSum(prize.gross, gmp, prize.net, nmp, scored.length);
  const pointsAwarded = rows.reduce((s, r) => s + r.pointsExact, 0);
  const unitMoney = new Map(); // team prize is "each"; count it once per team
  rows.forEach(r => unitMoney.set(r.unitId, r.moneyExact));
  const moneyPaid = [...unitMoney.values()].reduce((s, x) => s + x, 0);
  const pointsDiff = round2(pointsAwarded - pointsExpected);
  const moneyDiff = round2(moneyPaid - moneyExpected);
  const balanced = Math.abs(pointsDiff) < 0.01 && Math.abs(moneyDiff) < 0.01;
  return {
    pointsAwarded: round2(pointsAwarded), pointsExpected: round2(pointsExpected), pointsDiff,
    moneyPaid: round2(moneyPaid), moneyExpected: round2(moneyExpected), moneyDiff, balanced,
    label: balanced ? 'Balanced' : `Off by ${pointsDiff} points / $${moneyDiff}`,
  };
}

/* ---------------- Flat awards ---------------- */

/** Ryder Cup flat team award (2026: winners 8 pts + $140 each, losers 3 pts; plus participation). */
export function ryderCupAward(players, winningTeam, cfg = {}) {
  const win = cfg.winPoints ?? 8, lose = cfg.losePoints ?? 3, money = cfg.winMoney ?? 140, part = cfg.participation ?? 2;
  return players.map(p => {
    const won = p.team === winningTeam;
    const finish = won ? win : lose;
    return { memberId: p.memberId, name: p.name, team: p.team, finishPoints: finish, participationPoints: part, points: finish + part, money: won ? money : 0 };
  });
}

/** Match play points by bracket and finish (adds to the event's 4 participation points). */
export function matchPlayAward(bracket, finish, participation = 4) {
  const t = MATCH_PLAY_POINTS[bracket];
  const finishPts = t ? (t[finish] || 0) : 0;
  return { finishPoints: finishPts, participationPoints: participation, points: finishPts + participation };
}

/* ---------------- Season (Player of the Year) ---------------- */

/**
 * POY standings from result rows across the season.
 * @param {{memberId, name, eventId, date, points, money}[]} rows
 * @param {{cutoff?:number}} opts  Horse Race cutoff (top 24)
 */
export function poyStandings(rows, opts = {}) {
  const cutoff = opts.cutoff ?? 24;
  const byMember = new Map();
  for (const r of rows) {
    if (!byMember.has(r.memberId)) byMember.set(r.memberId, { memberId: r.memberId, name: r.name, events: new Set(), points: 0, money: 0 });
    const m = byMember.get(r.memberId);
    if (r.eventId !== undefined) m.events.add(r.eventId);
    m.points += r.points || 0;
    m.money += r.money || 0;
  }
  const list = [...byMember.values()].map(m => ({ ...m, events: m.events.size, points: round2(m.points), money: round2(m.money) }));
  list.sort((a, b) => b.points - a.points || String(a.name).localeCompare(String(b.name)));
  let rank = 0;
  list.forEach((m, i) => {
    if (i === 0 || m.points !== list[i - 1].points) rank = i + 1;
    m.rank = rank;
  });
  list.forEach(m => {
    const tiedCount = list.filter(x => x.rank === m.rank).length;
    m.tied = tiedCount > 1;
    m.rankText = m.tied ? `T${m.rank}` : String(m.rank);
  });
  const leader = list.length ? list[0].points : 0;
  const cutoffPoints = list.length >= cutoff ? list[cutoff - 1].points : 0;
  list.forEach(m => {
    m.behindLeader = round2(leader - m.points);
    m.toCutoff = m.rank <= cutoff ? 0 : round2(cutoffPoints - m.points);
    m.inHorseRace = m.rank <= cutoff;
  });
  return list;
}

/** "27.3 points out of 1st · 8 points to make the Horse Race" */
export function standingGapText(m) {
  const parts = [];
  parts.push(m.behindLeader === 0 ? 'Leading' : `${m.behindLeader} points out of 1st`);
  parts.push(m.inHorseRace ? 'In the Horse Race' : `${m.toCutoff} points to make the Horse Race`);
  return parts.join(' · ');
}

/** "rank 32" or "tied for 32" */
export function rankPhrase(m) {
  return m.tied ? `tied for ${m.rank}` : `${ordinal(m.rank)}`;
}
