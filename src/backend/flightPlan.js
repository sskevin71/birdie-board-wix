// Flights screen plan (Kevin, Dec 15 2026): "under the mga admin side when i go to flights the first thing that should show up
// is the current number of those signed up and then the app should suggest a flight size based on those signed up. for
// example if 80 signed up then we wouldnt suggest 10 flights right. we can assume 12 but suggest accordingly then they can
// manually change if required. also the tee and hole should be suggested already also and change based on the manual input
// of flight size with a refresh button".
//
// Pure functions only (no Wix imports), so tests run in node and the board's sample-data harness can run the same code.
//  - fieldCount: who is signed up, counted the way the event's field counts (teams or players, waitlist.js rules);
//    wait-listed sign-ups are shown apart and never counted.
//  - flightUnits: the field as flight units. A team event keeps each team together (one unit per team, flighted by its
//    team handicap); a singles event has one unit per player.
//  - suggestSize: how many flights and how big, aiming at TARGET (12) per flight and spreading the field evenly, so 80 is
//    7 flights of 11-12, never 10 small ones. A field smaller than about 1.5 flights stays one flight.
//  - buildFlights: units by handicap, low to high, cut into that many flights.
//  - assignStarts: a starting hole (shotgun) or a tee time for every unit, flight 1 first. A group is four players, or two
//    teams (two-man and three-man teams, as Sterling's old sheets put two 3-man teams on a tee), or one four-man team.
//    Shotgun: holes 1A-18A, then a second group on hole 1 (1B), hole 2 (2B) and on up, as the Santa's Revenge sheet did.
//    Tee times: from the event's start time, every `gap` minutes (9 unless the board types another).

export const TARGET = 12;
const LIVE = ['entered', 'waitlist'];

const num = x => (x === null || x === undefined || x === '' || !isFinite(Number(x)) ? null : Number(x));
const nameOf = e => String((e && (e.playerName || e.guestName)) || 'Player').trim();

/** Teams (or single players) of the given entries, in the order they first appear. */
export function groupEntries(entries, statuses = LIVE) {
  const by = new Map();
  for (const e of entries || []) {
    if (!e || !statuses.includes(e.status)) continue;
    const key = e.teamId || ('entry:' + e._id);
    if (!by.has(key)) by.set(key, { key, status: e.status, entries: [] });
    const g = by.get(key);
    g.entries.push(e);
    if (e.status === 'waitlist') g.status = 'waitlist';
  }
  return [...by.values()];
}

/** How the event's field is counted: 'teams' or 'players' (same rule as waitlist.js). */
export function countsBy(ev) {
  const d = (ev && ev.details && typeof ev.details === 'object') ? ev.details : {};
  const ts = Math.max(1, Number(ev && ev.teamSize) || 1);
  return ts > 1 && d.fieldCounts !== 'players' ? 'teams' : 'players';
}

/** The sign-up count shown first on Flights. */
export function fieldCount(entries, ev) {
  const teamSize = Math.max(1, Number(ev && ev.teamSize) || 1);
  const groups = groupEntries(entries);
  const inG = groups.filter(g => g.status === 'entered'), waitG = groups.filter(g => g.status === 'waitlist');
  const players = inG.reduce((n, g) => n + g.entries.length, 0), waitPlayers = waitG.reduce((n, g) => n + g.entries.length, 0);
  const counts = countsBy(ev);
  const short = teamSize > 1 ? inG.filter(g => g.entries.length < teamSize).length : 0;
  return {
    teamSize, counts, players, teams: teamSize > 1 ? inG.length : players,
    units: teamSize > 1 ? inG.length : players, // flights are made of teams in a team event, players otherwise
    unitWord: teamSize > 1 ? 'teams' : 'players',
    shortTeams: short,
    waitPlayers, waitTeams: teamSize > 1 ? waitG.length : waitPlayers,
    limit: num(ev && ev.fieldLimit) > 0 ? Number(ev.fieldLimit) : null,
  };
}

/**
 * The field as flight units, each with the handicap it is flighted by.
 * @param teamHcp  function(list of team-mates' handicaps) -> team handicap (the event's own team handicap rule);
 *                 defaults to the sum. Only used in a team event.
 */
export function flightUnits(entries, ev, teamHcp) {
  const teamSize = Math.max(1, Number(ev && ev.teamSize) || 1);
  const groups = groupEntries(entries, ['entered']);
  const units = [];
  for (const g of groups) {
    const list = teamSize > 1 ? [g] : g.entries.map(e => ({ key: 'entry:' + e._id, entries: [e] }));
    for (const u of list) {
      const es = u.entries.slice().sort((a, b) => nameOf(a).localeCompare(nameOf(b)));
      const hs = es.map(e => num(e.tournamentHandicap));
      let th;
      if (teamSize > 1) th = hs.some(h => h === null) ? null : (teamHcp ? num(teamHcp(hs)) : Math.round(hs.reduce((a, b) => a + b, 0) * 10) / 10);
      else th = hs[0];
      units.push({ key: u.key, entryIds: es.map(e => e._id), names: es.map(nameOf), th, size: es.length,
        flight: num(es[0].flightNumber), hole: es.map(e => e.startingHole).find(Boolean) || '', time: es.map(e => e.teeTime).find(Boolean) || '' });
    }
  }
  return units;
}

/** Flights for `n` units: the count and the smallest / largest flight. `size` is the flight size the board typed. */
export function suggestSize(n, size) {
  const want = num(size) > 0 ? Math.max(2, Math.round(Number(size))) : TARGET;
  if (!n) return { size: want, count: 0, low: 0, high: 0 };
  const count = Math.max(1, Math.min(n, Math.round(n / want)));
  return { size: want, count, low: Math.floor(n / count), high: Math.ceil(n / count) };
}

const byHcp = (a, b) => (a.th ?? 999) - (b.th ?? 999) || String(a.names[0]).localeCompare(String(b.names[0]));

/** Units by handicap, low to high, cut into `count` flights as evenly as possible (bigger flights first). */
export function buildFlights(units, count, maxSpread = 4) {
  const sorted = units.slice().sort(byHcp);
  const n = sorted.length; if (!n) return [];
  const c = Math.max(1, Math.min(n, count || 1));
  const base = Math.floor(n / c); let extra = n % c, i = 0;
  const out = [];
  for (let f = 1; f <= c; f++) {
    const k = base + (extra > 0 ? 1 : 0); if (extra > 0) extra--;
    out.push(flightOf(f, sorted.slice(i, i + k), maxSpread)); i += k;
  }
  return out;
}

export function flightOf(number, units, maxSpread = 4) {
  const hs = units.map(u => u.th).filter(h => h !== null && h !== undefined);
  const low = hs.length ? Math.min(...hs) : null, high = hs.length ? Math.max(...hs) : null;
  return { number, units, low, high, spread: hs.length ? high - low : null, spreadOk: hs.length ? high - low <= maxSpread : true };
}

/** Saved flights as they stand: units grouped by their flight number; units with no flight come back apart. */
export function savedFlights(units, maxSpread = 4) {
  const by = new Map(), none = [];
  for (const u of units) { if (u.flight) { if (!by.has(u.flight)) by.set(u.flight, []); by.get(u.flight).push(u); } else none.push(u); }
  const flights = [...by.keys()].sort((a, b) => a - b).map(n => flightOf(n, by.get(n).slice().sort(byHcp), maxSpread));
  return { flights, unplaced: none };
}

/** Units in one group (one starting hole or one tee time). */
export function perGroup(teamSize) {
  const t = Math.max(1, Number(teamSize) || 1);
  return t === 1 ? 4 : t <= 3 ? 2 : 1;
}

/** "0900", "9:00", "9:00 AM", "13:30" -> minutes after midnight (null when it cannot be read). */
export function clockMinutes(t) {
  const s = String(t || '').trim().toUpperCase(); if (!s) return null;
  let m = s.match(/^(\d{1,2})(?::?(\d{2}))?\s*(AM|PM)?$/);
  if (!m && /^\d{3,4}$/.test(s)) m = [s, s.slice(0, -2), s.slice(-2), null];
  if (!m) return null;
  let h = Number(m[1]), mi = Number(m[2] || 0);
  if (m[3] === 'PM' && h < 12) h += 12; if (m[3] === 'AM' && h === 12) h = 0;
  if (h > 23 || mi > 59) return null;
  return h * 60 + mi;
}
export function clockText(min) {
  if (min === null || min === undefined) return '';
  const h = Math.floor(min / 60) % 24, mi = min % 60, ap = h >= 12 ? 'PM' : 'AM', h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(mi).padStart(2, '0')} ${ap}`;
}

/** The shotgun starting holes for `groups` groups: 1A..18A, then 1B, 2B.. (then 1C..), listed hole by hole. */
export function shotgunSlots(groups) {
  const per = Math.max(1, Math.ceil(groups / 18));
  const letters = 'ABCDEF'.slice(0, per).split('');
  const slots = [];
  for (let h = 1; h <= 18; h++) for (let li = 0; li < letters.length; li++) {
    const nth = li * 18 + h; // 1A..18A are groups 1-18, 1B..18B groups 19-36, …
    if (nth <= groups) slots.push(h + letters[li]);
  }
  return slots;
}

/** Is it a shotgun start? */
export function isShotgun(ev) {
  return String((ev && ev.startType) || '').toLowerCase() === 'shotgun' || (!(ev && ev.startType) && /shotgun/i.test(String((ev && ev.format) || '')));
}

/**
 * Gives every unit of the flights a starting hole or tee time (unit.slot), flight 1 first, by handicap within a flight.
 * Groups run on from one flight into the next, so at most one group in the field is short.
 * @returns {{type:'shotgun'|'tee times', perGroup:number, groups:number, timeText:string, gap:number, doubled:number, over:boolean}}
 */
export function assignStarts(flights, ev, opts = {}) {
  const shotgun = isShotgun(ev);
  const pg = perGroup(ev && ev.teamSize);
  const all = flights.flatMap(f => f.units);
  const groups = Math.ceil(all.length / pg);
  const startMin = clockMinutes(opts.time != null && opts.time !== '' ? opts.time : ev && ev.startTime);
  const gap = Math.max(1, Math.min(30, Math.round(num(opts.gap) || 9)));
  const slots = shotgun ? shotgunSlots(groups) : [];
  all.forEach((u, i) => {
    const g = Math.floor(i / pg);
    if (shotgun) u.slot = slots[g] || '';
    else u.slot = startMin === null ? '' : clockText(startMin + g * gap);
  });
  return { type: shotgun ? 'shotgun' : 'tee times', perGroup: pg, groups, timeText: clockText(startMin), gap,
    doubled: shotgun ? Math.max(0, groups - 18) : 0, over: shotgun && groups > 36,
    lastTime: !shotgun && startMin !== null && groups ? clockText(startMin + (groups - 1) * gap) : '' };
}

/** The whole plan for the Flights screen. */
export function flightPlan(entries, ev, opts = {}) {
  const field = fieldCount(entries, ev);
  const units = flightUnits(entries, ev, opts.teamHcp);
  const sz = suggestSize(units.length, opts.size);
  const flights = buildFlights(units, sz.count, opts.maxSpread || 4);
  const start = assignStarts(flights, ev, { time: opts.time, gap: opts.gap });
  return { field, size: sz, start, flights };
}

/** The saved flights, with their saved holes / tee times, for when the board already saved flights. */
export function savedPlan(entries, ev, opts = {}) {
  const field = fieldCount(entries, ev);
  const units = flightUnits(entries, ev, opts.teamHcp);
  const s = savedFlights(units, opts.maxSpread || 4);
  for (const f of s.flights) for (const u of f.units) u.slot = isShotgun(ev) ? (u.hole || u.time || '') : (u.time || u.hole || '');
  const sizes = s.flights.map(f => f.units.length);
  return { field, flights: s.flights, unplaced: s.unplaced.map(u => ({ names: u.names })),
    size: { size: sizes.length ? Math.max(...sizes) : TARGET, count: s.flights.length, low: sizes.length ? Math.min(...sizes) : 0, high: sizes.length ? Math.max(...sizes) : 0 } };
}

/** What the board sees for a unit (no entry rows sent to the screen). */
export function unitOut(u) { return { entryIds: u.entryIds, names: u.names, th: u.th, slot: u.slot || '' }; }
export function flightOut(f) { return { number: f.number, low: f.low, high: f.high, spreadOk: f.spreadOk, units: f.units.map(unitOut) }; }
