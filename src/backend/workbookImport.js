// Birdie Board Solutions — MGA results-workbook importer.
// parseWorkbook(XLSX, workbook, opts) is pure: it turns the Sterling MGA season workbook
// ("2026 Fall Classic rev1" layout) into collection rows plus a review report.
// Runs in Node (tests) and in Velo (backend/mgaAdmin.web.js passes the SheetJS module in).

const ORG = 'sterling-mga';

/* ---------- name matching ---------- */
const clean = s => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
const norm = s => clean(s).toLowerCase().replace(/^(mr|dr|mrs)\.?\s+/, '').replace(/\(.*?\)/g, '').replace(/[^a-z, ]/g, '').replace(/\s+/g, ' ').trim();
function splitName(raw) {
  const s = clean(raw).replace(/^(Mr|Dr|Mrs)\.?\s+/i, '');
  if (s.includes(',')) { const [l, f] = s.split(','); return { last: clean(l).replace(/\(.*?\)/g, '').trim(), first: clean(f) }; }
  const parts = s.split(' ');
  return { last: parts.slice(-1)[0] || '', first: parts.slice(0, -1).join(' ') };
}
const keyOf = (last, first) => norm(`${last}, ${first}`);
export const slug = s => norm(s).replace(/[ ,]+/g, '-');

class Roster {
  // strict (default since Dec 7 2026): GHIN, exact name or a NameAliases title only; anything else is reported, never
  // guessed from a last name and never added as an x- placeholder member. legacy: the old behaviour (opts.legacyNames).
  constructor(opts = {}) {
    this.byKey = new Map(); this.byGhin = new Map(); this.byLast = new Map(); this.members = []; this.aliases = []; this.review = [];
    this.legacy = !!opts.legacyNames; this.aliasKey = new Map();
    for (const a of opts.aliases || []) if (a && a.memberId && a.title) this.aliasKey.set(norm(a.title), a.memberId);
  }
  add(m) {
    this.members.push(m);
    this.byKey.set(keyOf(m.lastName, m.firstName), m);
    if (m.ghin) this.byGhin.set(String(m.ghin), m);
    const l = norm(m.lastName);
    if (!this.byLast.has(l)) this.byLast.set(l, []);
    this.byLast.get(l).push(m);
  }
  find(raw, ghin, source) {
    if (ghin && this.byGhin.has(String(ghin).replace(/\D/g, ''))) return this.byGhin.get(String(ghin).replace(/\D/g, ''));
    const { last, first } = splitName(raw);
    if (!last) return null;
    const k = keyOf(last, first);
    if (this.byKey.has(k)) return this.byKey.get(k);
    if (!this.legacy) {
      const aid = this.aliasKey.get(norm(raw)) || this.aliasKey.get(k);
      const am = aid && this.members.find(x => x._id === aid);
      if (am) return am;
      if (!this.review.some(r => r.name === clean(raw) && r.source === source)) this.review.push({ name: clean(raw), source, action: 'unmatched: no member with this GHIN or exact name and no name alias; not imported' });
      return null;
    }
    // nickname / first-name variant: unique last name, or same last name and same first initial
    const same = this.byLast.get(norm(last)) || [];
    let hit = null;
    if (same.length === 1) hit = same[0];
    else hit = same.find(m => norm(m.firstName)[0] && norm(m.firstName)[0] === norm(first)[0] && (norm(m.firstName).startsWith(norm(first)) || norm(first).startsWith(norm(m.firstName)))) || null;
    if (hit) { this.alias(hit, raw, source); return hit; }
    // not on the current roster: add as a former member so history is kept
    const m = { _id: 'x-' + slug(`${last}, ${first}`), organizationId: ORG, lastName: last, firstName: first, active: false, approvedForPartnerList: false, role: 'member', ghin: ghin ? String(ghin).replace(/\D/g, '') : null };
    this.add(m);
    this.review.push({ name: clean(raw), source, action: 'added as former member (not on Current MGA Members)' });
    return m;
  }
  alias(m, raw, source) {
    const t = clean(raw);
    if (keyOf(m.lastName, m.firstName) === norm(t) || this.aliases.some(a => a._id === `${m._id}-${slug(t)}`)) return;
    this.aliases.push({ _id: `${m._id}-${slug(t)}`, organizationId: ORG, memberId: m._id, title: t, source });
  }
}

/* ---------- sheet helpers ---------- */
const rowsOf = (XLSX, wb, name) => (wb.Sheets[name] ? XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, raw: true, defval: null }) : null);
const num = v => (v === null || v === undefined || v === '' || isNaN(Number(v)) ? null : Number(v));
const status = v => { const s = clean(v).toUpperCase(); return s === 'W/D' || s === 'WD' ? 'WD' : s === 'DQ' ? 'DQ' : s === 'NS' ? 'NS' : null; };
const flightNo = v => { const n = num(String(v == null ? '' : v).replace(/\D/g, '')); return n || null; };
const d = (y, m, day) => new Date(Date.UTC(y, m - 1, day, 17, 0, 0)); // noon Central

/* ---------- event catalogue (dates from the Directory HC sheet headers) ---------- */
export const EVENTS = [
  // 2025 season
  { _id: '2025-masters', season: 2025, title: 'MGA Masters', start: d(2025, 4, 12), end: d(2025, 4, 13), pointsTable: 'major', participationPoints: 2, countsForPOY: true, format: 'Individual stroke play (2 days)' },
  { _id: '2025-senior', season: 2025, title: 'Senior Club Championship', start: d(2025, 5, 3), end: d(2025, 5, 4), countsForPOY: false, format: 'Individual stroke play (2 days)' },
  { _id: '2025-heat', season: 2025, title: 'Heat Classic', start: d(2025, 6, 28), pointsTable: 'standard', countsForPOY: true, format: 'Individual stroke play', sheet: '2025 Heat Results' },
  { _id: '2025-club-champ', season: 2025, title: 'Club Championship', start: d(2025, 9, 13), end: d(2025, 9, 14), countsForPOY: false, format: 'Individual stroke play (2 days)', sheet: '2025 Club championship' },
  { _id: '2025-fall-classic', season: 2025, title: 'Fall Classic', start: d(2025, 9, 27), pointsTable: 'standard', countsForPOY: true, format: 'Individual stroke play', sheet: '2025 Fall Classic' },
  { _id: '2025-turkey-trot', season: 2025, title: 'Turkey Trot', start: d(2025, 11, 8), pointsTable: 'standard', countsForPOY: true, format: 'Individual stroke play', sheet: '2025 Trot' },
  // 2026 season
  { _id: '2026-rust-buster', season: 2026, title: 'Rust Buster', start: d(2026, 2, 14), pointsTable: 'standard', countsForPOY: true, format: 'Individual stroke play', sheet: '2026 Rust Bust Scores', poyCol: [28, 30] },
  { _id: '2026-st-patrick', season: 2026, title: "St. Patrick's Day Classic", start: d(2026, 3, 14), pointsTable: 'standard', countsForPOY: true, format: 'Individual stroke play', sheet: '2026 St Pats Scores', poyCol: [17, 19] },
  { _id: '2026-masters', season: 2026, title: 'MGA Masters', start: d(2026, 4, 11), end: d(2026, 4, 12), pointsTable: 'major', participationPoints: 4, countsForPOY: true, format: 'Individual stroke play (2 days)', sheet: '2026 Masters Scores', poyCol: [11, 13] },
  { _id: '2026-senior', season: 2026, title: 'Senior Club Championship', start: d(2026, 5, 2), end: d(2026, 5, 3), countsForPOY: false, format: 'Individual stroke play (2 days)' },
  { _id: '2026-birdie-mania', season: 2026, title: 'Birdie Mania', start: d(2026, 5, 9), pointsTable: 'standard', countsForPOY: true, format: 'Individual stroke play', sheet: '2026 Birdie Mania', poyCol: [33, 35] },
  { _id: '2026-modified-pinehurst', season: 2026, title: '2-Man Modified Pinehurst', start: d(2026, 1, 10), pointsTable: 'team', countsForPOY: true, format: '2-man Modified Pinehurst', teamSize: 2, sheet: '2026 Pinehurst Scores', poyCol: [23, 25], dateToConfirm: true },
  { _id: '2026-member-member', season: 2026, title: 'Member-Member Championship', start: d(2026, 6, 13), pointsTable: 'major', participationPoints: 4, countsForPOY: true, format: 'Member-Member (2 days)', teamSize: 2, sheet: '2026 Member Member Scores', poyCol: [38, 40], dateToConfirm: true },
  { _id: '2026-666', season: 2026, title: 'Hotter than Hell 6-6-6', start: d(2026, 8, 8), pointsTable: 'team', countsForPOY: true, format: '2-man 6-6-6', teamSize: 2, sheet: '2026 666 Scores', poyCol: [43, 45], dateToConfirm: true },
  { _id: '2026-red-white-blue', season: 2026, title: 'Red White & Blue Shamble', start: d(2026, 7, 11), pointsTable: 'team', countsForPOY: true, format: '2-man shamble', teamSize: 2, sheet: '2026 RedWhiteBlue Scores', poyCol: [49, 51], dateToConfirm: true },
  { _id: '2026-fall-classic', season: 2026, title: 'Fall Classic', start: d(2026, 9, 27), pointsTable: 'standard', countsForPOY: true, format: 'Individual stroke play', sheet: '2026 Fall Classic Scores', poyCol: [55, 57] },
  { _id: '2026-turkey-trot', season: 2026, title: 'Turkey Trot', start: d(2026, 11, 14), pointsTable: 'standard', countsForPOY: true, format: 'Individual stroke play', upcoming: true, open: true,
    signupOpens: new Date(Date.UTC(2026, 8, 28, 5)), deadline: new Date(Date.UTC(2026, 10, 11, 23)) },
  { _id: '2026-christmas-scramble', season: 2026, title: 'Christmas Scramble', start: d(2026, 12, 12), countsForPOY: false, format: '4-person scramble', teamSize: 4, upcoming: true, guests: true, dateToConfirm: true },
  { _id: '2026-ryder-cup', season: 2026, title: 'Bill Henry Ryder Cup', start: null, pointsTable: 'ryder-cup', countsForPOY: true, format: 'Ryder Cup (Red vs Blue)', teamSize: 2, dateToConfirm: true, upcoming: true },
];

/* ---------- main ---------- */
export function parseWorkbook(XLSX, wb, opts = {}) {
  const now = opts.now ? new Date(opts.now) : new Date();
  const R = new Roster(opts);
  // Event results come from each event's own workbook (parseEventWorkbook). The event tabs inside this season
  // workbook are copies (some misaligned, e.g. "2026 Birdie Mania" in later files), so they are read only on request.
  const eventSheets = !!opts.eventSheets;
  const report = { sheets: {}, notes: [], differences: [] };
  const seen = name => { report.sheets[name] = report.sheets[name] || { found: !!wb.Sheets[name], rows: 0 }; return report.sheets[name]; };
  wb.SheetNames.forEach(n => seen(n));

  // 1. Current MGA Members → Members + Handicaps (index)
  const handicaps = [];
  const cm = rowsOf(XLSX, wb, 'Current MGA Members') || [];
  for (const r of cm.slice(1)) {
    if (!r[0] && !r[1]) continue;
    const ghin = String(r[0] || '').replace(/\D/g, '');
    const m = { _id: 'm-' + ghin, organizationId: ORG, ghin, lastName: clean(r[1]).replace(/,?\s*\(.*?\)/g, '').trim(), firstName: clean(r[2]), active: true, approvedForPartnerList: true, role: 'member', activeSeasons: [2026] };
    if (/\(io\)/i.test(String(r[1]))) m.title = 'IO';
    R.add(m);
    if (num(r[3]) !== null) handicaps.push({ _id: `${m._id}-index-current`, organizationId: ORG, memberId: m._id, index: num(r[3]), asOf: opts.indexAsOf || d(2026, 9, 22), source: 'workbook: Current MGA Members' });
    seen('Current MGA Members').rows++;
  }

  // 2. Directory HC → tees, handicap procedure values, eligible MGA scores by date
  const scores = [];
  const dir = rowsOf(XLSX, wb, '2026 Directory HC ') || rowsOf(XLSX, wb, '2026 Directory HC') || [];
  const hdr = dir[16] || [];
  const dateCols = [];
  const dirDates = { 13: [d(2025, 4, 12), '2025-masters', 1], 14: [d(2025, 4, 13), '2025-masters', 2], 15: [d(2025, 5, 3), '2025-senior', 1], 16: [d(2025, 5, 4), '2025-senior', 2],
    17: [d(2025, 6, 28), '2025-heat', 1], 18: [d(2025, 9, 13), '2025-club-champ', 1], 19: [d(2025, 9, 14), '2025-club-champ', 2], 20: [d(2025, 9, 27), '2025-fall-classic', 1],
    21: [d(2025, 11, 8), '2025-turkey-trot', 1], 22: [d(2026, 2, 14), '2026-rust-buster', 1], 23: [d(2026, 3, 14), '2026-st-patrick', 1], 24: [d(2026, 4, 11), '2026-masters', 1],
    25: [d(2026, 4, 12), '2026-masters', 2], 26: [d(2026, 5, 2), '2026-senior', 1], 27: [d(2026, 5, 3), '2026-senior', 2], 28: [d(2026, 5, 9), '2026-birdie-mania', 1], 29: [d(2026, 9, 27), '2026-fall-classic', 1] };
  for (let c = 13; c < hdr.length; c++) if (hdr[c] && dirDates[c]) dateCols.push(c);
  const directoryHC = [];
  for (const r of dir.slice(17)) {
    if (!r || !r[0]) continue;
    const m = R.find(r[0], null, 'Directory HC');
    if (!m) continue;
    if (directoryHC.some(x => x.memberId === m._id)) { report.differences.push({ kind: 'Directory HC duplicate row', member: clean(r[0]), note: 'second row skipped' }); continue; }
    const row = { memberId: m._id, name: clean(r[0]), index: num(r[1]), tees: clean(r[2]) || null, rating: num(r[3]), slope: num(r[4]), courseHandicap: num(r[5]), rounds: num(r[6]), best2: num(r[7]), avgLessPar: num(r[8]), competition: num(r[6]) ? num(r[9]) : null, workbookCompetition: num(r[9]), tournament: num(r[10]), newFlag: clean(r[11]) || null, eligible: [] };
    for (const c of dateCols) {
      const v = num(r[c]);
      if (v === null) continue;
      const [date, eventId, day] = dirDates[c];
      row.eligible.push({ date, adjustedGross: v, eventId, day });
      scores.push({ _id: `${eventId}-d${day}-${m._id}`, organizationId: ORG, eventId, day, memberId: m._id, adjustedGross: v, format: 'Individual stroke play', postedToGhin: true, enteredBy: 'workbook: Directory HC' });
    }
    if (row.tees) m.chosenTee = row.tees;
    directoryHC.push(row);
    seen('2026 Directory HC ').rows++;
  }
  // Directory values become the current competition/tournament handicap rows
  for (const h of directoryHC) {
    const existing = handicaps.find(x => x.memberId === h.memberId);
    if (existing) { existing.competitionHandicap = h.competition; existing.competitionScoresUsed = h.eligible.map(e => e.adjustedGross); existing.adjustmentNote = h.newFlag ? `"${h.newFlag}" on Directory HC` : null; }
    else handicaps.push({ _id: `${h.memberId}-index-current`, organizationId: ORG, memberId: h.memberId, index: h.index, asOf: opts.indexAsOf || d(2026, 9, 22), competitionHandicap: h.competition, competitionScoresUsed: h.eligible.map(e => e.adjustedGross), source: 'workbook: Directory HC' });
  }

  // 3. POY points per 2026 event from 4v3 Comparison (4-place points include participation)
  const v43 = rowsOf(XLSX, wb, '4v3 Comparison') || [];
  const poyPoints = {}; // eventId -> memberId -> {p4, p3}
  const poyTotals = [];
  for (const ev of EVENTS.filter(e => e.poyCol)) {
    poyPoints[ev._id] = {};
    const [nc, pc] = ev.poyCol.map(x => x - 1);
    for (const r of v43.slice(2)) {
      if (!r || !r[nc]) continue;
      const p4 = num(r[pc]), p3 = num(r[pc + 2]);
      if (!p4 && !p3) continue;
      const m = R.find(r[nc], null, '4v3 Comparison');
      if (!m) continue;
      const prev = poyPoints[ev._id][m._id];
      if (prev) report.differences.push({ kind: '4v3 duplicate row', event: ev.title, member: clean(r[nc]), values: [prev.p4, p4 || 0], kept: Math.max(prev.p4, p4 || 0) });
      if (!prev || (p4 || 0) > prev.p4) poyPoints[ev._id][m._id] = { p4: p4 || 0, p3: p3 || 0 };
    }
  }
  for (const r of v43.slice(2)) {
    if (!r || !r[0]) continue;
    const m = R.find(r[0], null, '4v3 Comparison');
    if (!m) continue;
    poyTotals.push({ memberId: m._id, name: clean(r[0]), rank4: r[1], points4: num(r[2]) });
    seen('4v3 Comparison').rows++;
  }
  const v3 = v43.slice(2).filter(r => r && r[3]).map(r => ({ m: R.find(r[3], null, '4v3 Comparison'), rank3: r[4], points3: num(r[5]) })).filter(x => x.m).map(x => ({ memberId: x.m._id, rank3: x.rank3, points3: x.points3 }));

  // 4. Event sheets → Entries, Scores, Results
  const entries = [], results = [];
  const addResult = (ev, m, x) => {
    const pts = (poyPoints[ev._id] || {})[m._id];
    results.push({
      _id: `${ev._id}-${m._id}`, organizationId: ORG, eventId: ev._id, eventName: ev.title, eventDate: ev.start, season: ev.season,
      flightNumber: x.flight || null, unitId: x.teamId || m._id, unitName: x.unitName || `${m.lastName}, ${m.firstName}`, memberId: m._id,
      playerName: `${m.lastName}, ${m.firstName}`, isGuest: false, status: x.status || 'played', gross: x.gross ?? null, net: x.net ?? null,
      placeKind: /gross/i.test(x.place || '') ? 'Gross' : /net/i.test(x.place || '') ? 'Net' : null, place: x.place ? num(String(x.place).replace(/\D/g, '')) : null,
      tied: /tied/i.test(x.place || ''), placeText: x.place && x.place !== 0 && x.place !== '0' ? clean(x.place) : '',
      points: pts ? pts.p4 : (ev.countsForPOY && ev.season === 2026 ? 0 : null), pointsIf3Places: pts ? pts.p3 : null,
      participationPoints: pts && pts.p4 ? (ev.participationPoints || 2) : 0,
      finishPoints: pts ? Math.round((pts.p4 - (pts.p4 ? (ev.participationPoints || 2) : 0)) * 100) / 100 : null,
      prize: x.money ?? 0, override: false, overrideNote: 'imported from workbook',
    });
  };
  const addEntry = (ev, m, x) => entries.push({ _id: `${ev._id}-${m._id}`, organizationId: ORG, eventId: ev._id, memberId: m._id, playerName: `${m.lastName}, ${m.firstName}`, teamId: x.teamId || null, status: x.status === 'WD' ? 'WD' : x.status === 'DQ' ? 'DQ' : 'entered', flightNumber: x.flight || null, tournamentHandicap: x.gross != null && x.net != null ? Math.round((x.gross - x.net) * 10) / 10 : null, feeCharged: true });
  const addScore = (ev, m, day, x, extra = {}) => {
    if (x.gross == null && !x.status) return;
    const id = `${ev._id}-d${day}-${m._id}`;
    const s = scores.find(y => y._id === id);
    const row = Object.assign(s || { _id: id, organizationId: ORG, eventId: ev._id, day, memberId: m._id }, { teamId: x.teamId || null, flightNumber: x.flight || null, gross: x.gross ?? null, net: x.net ?? null, handicapUsed: x.gross != null && x.net != null ? Math.round((x.gross - x.net) * 10) / 10 : null, format: ev.format, enteredBy: s ? s.enteredBy + ' + ' + ev.sheet : 'workbook: ' + ev.sheet }, extra);
    if (!s) scores.push(row);
  };
  const ghinExtra = (r, h) => {
    const g = k => (h[k] !== undefined ? r[h[k]] : null);
    const e = {};
    if (num(g('AGS')) !== null) e.adjustedGross = num(g('AGS'));
    if (num(g('Handicap Index')) !== null) e.indexAtPosting = num(g('Handicap Index'));
    if (num(g('Differential')) !== null) e.differential = num(g('Differential'));
    if (num(g('Course Rating')) !== null) e.courseRating = num(g('Course Rating'));
    if (num(g('Slope Rating')) !== null) e.slope = num(g('Slope Rating'));
    if (g('GHIN Number')) e.postedToGhin = true;
    return e;
  };
  const headerMap = row => { const h = {}; (row || []).forEach((v, i) => { if (v != null && h[clean(v)] === undefined) h[clean(v)] = i; }); return h; };

  if (!eventSheets) report.notes.push('Event results not read from this season workbook (its event tabs are copies); import each event from its own results workbook (parseEventWorkbook).');
  for (const ev of EVENTS) {
    if (!ev.sheet || !eventSheets) continue;
    const rows = rowsOf(XLSX, wb, ev.sheet);
    if (!rows) { report.notes.push(`Sheet "${ev.sheet}" not found for ${ev.title}`); continue; }
    const h = headerMap(rows[0]);
    const S = seen(ev.sheet);
    const teamKeyCount = {};
    let prev = null;
    for (const r of rows.slice(1)) {
      if (!r) continue;
      let name, x = {};
      if (h['Name'] === 0 && h['Gross Score'] !== undefined) { // individual GHIN-style
        name = r[0]; x = { gross: num(r[1]), net: num(r[2]), flight: flightNo(r[3]), status: status(r[1]) };
      } else if (h['Name'] === 0 && h['Day 1 Gross Score'] !== undefined) { // two-day
        name = r[0]; x = { gross: num(r[1]), net: num(r[2]), gross2: num(r[3]), net2: num(r[4]), status: status(r[1]) };
      } else if (h['Name'] === 0 && h['Flight'] === 1) { // Pinehurst: Name|Flight|Gross|Net|Place
        name = r[0]; x = { flight: num(r[1]), gross: num(r[2]), net: num(r[3]), place: r[4] && r[4] !== 0 ? clean(r[4]) : '' };
      } else if (h['Flight'] === 0 && h['Name'] === 1) { // 666 / RWB / Fall Classic: Flight|Name|Place|Gross|...|Net
        name = r[1]; x = { flight: num(r[0]), place: clean(r[2]), gross: num(r[3]), status: status(r[3]) };
        if (h['AGS'] !== undefined) { x.ags = num(r[h['AGS']]); x.net = num(r[h['Net']]); x.money = num(r[h['Money ($)']]) || 0; }
        else x.net = num(r[4]);
      } else if (h['Name'] === 0) { // Club championship: name + GHIN export only
        name = r[0]; x = {};
      }
      if (!name || !clean(name) || /^(total|name)$/i.test(clean(name))) continue;
      const ghin = h['GHIN Number'] !== undefined ? r[h['GHIN Number']] : null;
      const m = R.find(name, ghin, ev.sheet);
      if (!m) continue;
      // team grouping: consecutive rows in the same flight with identical scores and place are one team
      if (ev.teamSize > 1) {
        const sig = [x.flight, x.gross, x.net, x.gross2, x.net2, x.place].join('|');
        if (prev && prev.sig === sig && prev.size < ev.teamSize) { x.teamId = prev.teamId; prev.size++; prev.names.push(m.lastName); }
        else { const t = `${ev._id}-t${Object.keys(teamKeyCount).length + 1}`; teamKeyCount[t] = 1; x.teamId = t; prev = { sig, teamId: t, size: 1, names: [m.lastName] }; }
        x.unitName = null; x._team = prev;
      }
      addEntry(ev, m, x);
      addScore(ev, m, 1, x, Object.assign(ghinExtra(r, h), x.ags != null ? { adjustedGross: x.ags } : {}));
      if (x.gross2 != null) addScore(ev, m, 2, { gross: x.gross2, net: x.net2, teamId: x.teamId, flight: x.flight });
      addResult(ev, m, Object.assign({}, x, x.gross2 != null ? { gross: (x.gross ?? 0) + x.gross2, net: (x.net ?? 0) + x.net2 } : {}));
      S.rows++;
    }
    // team names "Last/Last"
    if (ev.teamSize > 1) {
      const names = {};
      results.filter(z => z.eventId === ev._id).forEach(z => { (names[z.unitId] = names[z.unitId] || []).push(z.playerName.split(',')[0]); });
      results.filter(z => z.eventId === ev._id).forEach(z => { z.unitName = names[z.unitId].join('/'); });
    }
  }

  // POY points the 4v3 sheet gives a player who has no row on that event's score sheet (e.g. Birdie Mania winners)
  for (const [eventId, mp] of Object.entries(eventSheets ? poyPoints : {})) {
    const ev = EVENTS.find(e => e._id === eventId);
    for (const [memberId, p] of Object.entries(mp)) {
      if (!p.p4 || results.some(z => z.eventId === eventId && z.memberId === memberId)) continue;
      const m = R.members.find(x => x._id === memberId);
      addResult(ev, m, {});
      results[results.length - 1].overrideNote = 'points from 4v3 Comparison; no row on the event score sheet';
      report.differences.push({ kind: 'points without a score row', event: ev.title, member: `${m.lastName}, ${m.firstName}`, points: p.p4 });
    }
  }

  // 2025 Heat: place text lives in the side table (cols U..Z: #, Name, Place, Gross, Net)
  const heat = (eventSheets && rowsOf(XLSX, wb, '2025 Heat Results')) || [];
  for (const r of heat.slice(1)) {
    if (!r || !r[22]) continue;
    const m = R.find(r[22], null, '2025 Heat Results');
    if (!m) continue;
    const res = results.find(z => z.eventId === '2025-heat' && z.memberId === m._id);
    if (res && r[23]) { res.placeText = clean(r[23]); res.placeKind = /gross/i.test(r[23]) ? 'Gross' : /net/i.test(r[23]) ? 'Net' : null; res.place = num(String(r[23]).replace(/\D/g, '')); res.tied = /tied/i.test(r[23]); }
  }

  // Senior rounds (club event: scores for handicaps only)
  for (const [sheet, eventId, day] of [['Sr 2026 rnd1 Scores Posted', '2026-senior', 1], ['Sr 2026 rnd2 Scores Posted', '2026-senior', 2]]) {
    const rows = eventSheets && rowsOf(XLSX, wb, sheet); if (!rows) continue;
    const h = headerMap(rows[0]);
    for (const r of rows.slice(1)) {
      if (!r || !r[h['Golfer Name']]) continue;
      const m = R.find(r[h['Golfer Name']], r[h['GHIN Number']], sheet);
      if (!m) continue;
      const id = `${eventId}-d${day}-${m._id}`;
      const s = scores.find(y => y._id === id) || (scores.push({ _id: id, organizationId: ORG, eventId, day, memberId: m._id, format: 'Individual stroke play', enteredBy: 'workbook: ' + sheet }), scores[scores.length - 1]);
      Object.assign(s, { adjustedGross: num(r[h['AGS']]), gross: num(r[h['AGS']]), indexAtPosting: num(r[h['Handicap Index']]), differential: num(r[h['Differential']]), courseRating: num(r[h['Course Rating']]), slope: num(r[h['Slope Rating']]), postedToGhin: true });
      if (!entries.find(e => e._id === `${eventId}-${m._id}`)) entries.push({ _id: `${eventId}-${m._id}`, organizationId: ORG, eventId, memberId: m._id, playerName: `${m.lastName}, ${m.firstName}`, status: 'entered' });
      seen(sheet).rows++;
    }
  }

  // 5. Fall Classic 2026 flight sheets → Flights (prize table, places paid), workbook balance check
  const flights = [], prizeTables = [];
  for (let i = 1; i <= 9; i++) {
    const rows = rowsOf(XLSX, wb, `Flight ${i}`); if (!rows) continue;
    const players = rows.slice(3, 41).filter(r => r && r[1]);
    if (!players.length) continue;
    const p1 = num(rows[3] && rows[3][17]), p2 = num(rows[4] && rows[4][17]);
    flights.push({ _id: `2026-fall-classic-f${i}`, organizationId: ORG, eventId: '2026-fall-classic', number: i, grossPointsPlaces: 4, netPointsPlaces: 4, grossMoneyPlaces: 2, netMoneyPlaces: 2, tieRule: 'split', prizeGross: [p1, p2], prizeNet: [p1, p2], published: true,
      workbookBalance: { participation: num(rows[42] && rows[42][9]), points: num(rows[43] && rows[43][10]), needed: num(rows[44] && rows[44][10]), overUnder: num(rows[45] && rows[45][10]) } });
    const size = players.length; // prize table is set by entries (a W/D still counts): F1 12 entries incl. W/D paid $182, F2 11 paid $168
    if (p1 && !prizeTables.find(p => p.flightSize === size)) {
      prizeTables.push({ _id: `sterling-${size}-1`, organizationId: ORG, flightSize: size, place: 1, gross: p1, net: p1 }, { _id: `sterling-${size}-2`, organizationId: ORG, flightSize: size, place: 2, gross: p2, net: p2 });
    }
    seen(`Flight ${i}`).rows += players.length;
  }

  // 6. Ryder Cup teams (upcoming event) from the roster sheet
  const rc = rowsOf(XLSX, wb, '080826_13_roster (11)') || [];
  const ryder = [];
  for (const r of rc.slice(6)) {
    if (!r) continue;
    for (const [lc, team] of [[0, 'Red'], [3, 'Red'], [6, 'Blue'], [9, 'Blue']]) {
      if (!r[lc]) continue;
      const m = R.find(`${clean(r[lc])}, ${clean(r[lc + 1])}`, null, 'Ryder Cup roster');
      if (!m) continue;
      ryder.push({ _id: `2026-ryder-cup-${m._id}`, organizationId: ORG, eventId: '2026-ryder-cup', memberId: m._id, playerName: `${m.lastName}, ${m.firstName}`, teamId: `2026-ryder-cup-${team.toLowerCase()}`, status: 'entered' });
      seen('080826_13_roster (11)').rows++;
    }
  }
  for (const h of directoryHC) if (h.competition === null && h.workbookCompetition === -72) report.differences.push({ kind: 'no MGA scores', member: h.name, note: 'workbook shows -72 (formula with no scores); app leaves the competition handicap blank, so the tournament handicap is the course handicap' });
  report.notes.push('Ryder Cup Day 1, Day 2 and Results sheets are blank templates; team rosters loaded from "080826_13_roster (11)" (Team Lotton Red, Team Wade Blue).');
  for (const s of ['All Flights', 'Sheet1']) if (wb.Sheets[s]) report.notes.push(`"${s}" not imported (spec: broken helper / empty sheet).`);

  // 7. Events rows
  const eventRows = EVENTS.map(ev => ({
    _id: ev._id, organizationId: ORG, season: ev.season, title: ev.title, startDate: ev.start, endDate: ev.end || ev.start, courseId: 'sterling', courseName: 'Sterling',
    format: ev.format, teamSize: ev.teamSize || 1, unit: (ev.teamSize || 1) > 1 ? 'team' : 'player', pointsTable: ev.pointsTable || null,
    participationPoints: ev.countsForPOY ? (ev.participationPoints || 2) : 0, countsForPOY: !!ev.countsForPOY, onlineSignup: !!ev.open, guestsAllowed: !!ev.guests,
    signupOpens: ev.signupOpens || null, deadline: ev.deadline || null, feeHandling: 'club account',
    status: ev.open ? 'open' : ev.upcoming ? 'draft' : 'complete', resultsPublishedAt: ev.upcoming ? null : (results.some(r => r.eventId === ev._id && (r.points || r.placeText)) ? now : null),
    visibility: 'members', liveBoard: 'members', partnerHandicapLimit: 8,
    description: ev.dateToConfirm ? (ev.start ? 'Provisional date (second Saturday) — not in the workbook; board to confirm.' : 'Date not set yet — board to confirm.') : null,
  }));

  return {
    collections: {
      Members: R.members, NameAliases: R.aliases, Handicaps: handicaps, Events: eventRows, Entries: entries.concat(ryder), Scores: scores,
      Results: results, Flights: flights, PrizeTables: prizeTables,
    },
    check: { directoryHC, poyTotals, poy3: v3, poyPoints },
    report: Object.assign(report, { nameReview: R.review }),
  };
}

/* =====================================================================================================
 * Per-event results workbooks (one .xlsx per tournament, e.g. "2026_Masters_Results.xlsx").
 * Kevin, Dec 7 2026: the site must match the club's workbooks exactly. Rules (from the Dec 7 results audit):
 *  - An event is read only from ITS OWN workbook's "Flight N" tabs (left block: Name, Place, Gross, Net,
 *    gross Money/Points, net Money/Points; 2-day events Day 1, Day 2 and total Gross/Net), cross-checked with
 *    its own score tab. Copies of other events' tabs inside a workbook are never read as results.
 *  - The newest revision file wins (rev2 over rev1 over none) and, in a revision file, its Flight tabs win over
 *    the (older) score tab.
 *  - Place text is kept as written (ties included), never re-ranked. Non-placers keep their flight.
 *  - Players are matched by GHIN (m-<GHIN>) first, then an exact name or a NameAliases title; anything else is
 *    reported as unmatched and NOT imported (no x- placeholder members).
 *  - Never guess: #VALUE!, a contradiction between tabs or a missing value is reported, and the value is left out.
 * parseEventWorkbook is pure; mgaAdmin.web.js supplies the Members and NameAliases rows.
 * ===================================================================================================== */

/** Which per-event workbook belongs to which site event (file names as the club sends them). */
export const EVENT_BOOKS = {
  '2025-heat': { file: /2025.*heat/i, title: /heat/i, scoreTab: /^2025 Heat Results$/, agsTab: /^2025 Heat Results$/ },
  '2025-fall-classic': { file: /2025.*fall.?classic/i, title: /fall classic/i, scoreTab: /^2025 Fall Classic$/, agsTab: /^2025 Fall Classic$/ },
  '2025-turkey-trot': { file: /2025.*(turkey|trot)/i, title: /trot/i, scoreTab: /^2025 Trot$/, agsTab: /^2025 Trot$/ },
  '2025-red-white-blue': { file: /2025.*red.?white/i, title: /red white/i, teamSize: 2 },
  '2026-modified-pinehurst': { file: /2026.*pinehurst/i, title: /pinehurst/i, scoreTab: /^(2026 )?Pinehurst Scores$/, teamSize: 2 },
  '2026-rust-buster': { file: /2026.*rust/i, title: /rust/i, scoreTab: /^(2026 )?Rust Bust (Gross )?Scores$/, agsTab: /^(2026 )?Rust Bust Scores$/ },
  '2026-st-patrick': { file: /2026.*st.?pat/i, title: /st\.? pat/i, scoreTab: /^(2026 )?St Pats (Gross )?Scores$/, agsTab: /^(2026 )?St Pats Scores$/ },
  '2026-masters': { file: /2026.*masters/i, title: /masters/i, scoreTab: /^(2026 )?Masters Scores$/, agsTab: /^(2026 )?Masters Scores$/, days: 2 },
  '2026-senior': { file: /2026.*(sr.?club|senior)/i, title: /senior/i, ghinTabs: [/^Sr 2026 rnd1 Scores Posted$/, /^Sr 2026 rnd2 Scores Posted$/], days: 2 },
  '2026-birdie-mania': { file: /2026.*birdie.?mania/i, title: /birdie mania/i, scoreTab: /^2026 Birdie Mania$/ },
  '2026-member-member': { file: /2026.*member.?member/i, title: /member/i, scoreTab: /^2026 Member Member Scores$/, agsTab: /^2026 Member Member Scores$/, days: 2, teamSize: 2 },
  '2026-666': { file: /2026.*6.?6.?6/i, title: /6-6-6|666/i, scoreTab: /^2026 666 Scores$/, teamSize: 2 },
  '2026-red-white-blue': { file: /2026.*red.?white/i, title: /red white/i, scoreTab: /^2026 RedWhiteBlue Scores$/, teamSize: 2 },
  '2026-fall-classic': { file: /2026.*fall.?classic/i, title: /fall classic/i, scoreTab: /^2026 Fall Classic Scores$/, agsTab: /^2026 Fall Classic Scores$/ },
  '2026-mga-ryder-cup': { file: /2026.*ryder/i, title: /ryder/i, layout: 'ryder', teamSize: 2 },
};

/** Site event id for a workbook file name, or null. */
export function eventIdForFile(fileName) {
  const f = String(fileName || '');
  for (const [id, b] of Object.entries(EVENT_BOOKS)) if (b.file.test(f)) return id;
  return null;
}
/** Revision number written in a file name ("_rev2" -> 2; none -> 0). */
export const revisionOf = fileName => { const m = /rev\s*(\d+)/i.exec(String(fileName || '')); return m ? Number(m[1]) : 0; };
/** From a list of file names, the newest revision per event: { eventId: fileName, superseded: [...] }. */
export function newestRevisions(fileNames) {
  const out = {}, superseded = [];
  for (const f of fileNames) {
    const id = eventIdForFile(f); if (!id) continue;
    if (!out[id] || revisionOf(f) > revisionOf(out[id])) { if (out[id]) superseded.push(out[id]); out[id] = f; } else superseded.push(f);
  }
  return Object.assign(out, { superseded });
}

/* ---------- cells ---------- */
// Absolute-column grid (a tab whose used range starts at column B still has Name in column B, index 1).
function gridOf(XLSX, ws) {
  if (!ws || !ws['!ref']) return [];
  const rg = XLSX.utils.decode_range(ws['!ref']); const g = [];
  for (const k of Object.keys(ws)) {
    if (k[0] === '!') continue;
    const a = XLSX.utils.decode_cell(k), c = ws[k];
    if (a.r > rg.e.r || a.c > rg.e.c) continue;
    (g[a.r] = g[a.r] || [])[a.c] = c.t === 'e' ? { error: c.w || '#ERROR' } : c.v;
  }
  for (let r = 0; r < g.length; r++) g[r] = g[r] || [];
  return g;
}
const isErr = v => v && typeof v === 'object' && v.error;
const STATUS_TEXT = { WD: 'WD', 'W/D': 'WD', DQ: 'DQ', NS: 'NS', 'N/S': 'NS' };
// A score cell: number, null (blank / 0 / ''), a status word, an error, or unreadable text.
function scoreCell(v) {
  if (v === null || v === undefined || v === '') return { v: null };
  if (isErr(v)) return { v: null, error: v.error };
  if (typeof v === 'number') return { v: v === 0 ? null : v };
  const s = clean(v);
  if (!s) return { v: null };
  if (STATUS_TEXT[s.toUpperCase()]) return { v: null, status: STATUS_TEXT[s.toUpperCase()] };
  if (!isNaN(Number(s))) return { v: Number(s) || null };
  return { v: null, text: s };
}
const moneyCell = v => (typeof v === 'number' ? v : (typeof v === 'string' && v.trim() && !isNaN(Number(v)) ? Number(v) : null));
const r2 = x => (x === null || x === undefined ? x : Math.round(x * 100) / 100);
const PLACE_RE = /^(Tied\s+)?(\d+)(?:st|nd|rd|th)\s+(Gross|Net)$/i;

/* ---------- names ---------- */
const SUFFIXES = new Set(['ii', 'iii', 'iv', 'jr', 'sr']);
const letters = s => String(s || '').toLowerCase().replace(/[^a-z]/g, '');
/** Exact-name keys "last|first" for a name written "Last, First" or "First Last" (case, spaces, punctuation and Jr/II ignored). */
export function nameKeys(raw) {
  const s = clean(raw).replace(/\(.*?\)/g, ' ').replace(/^(mr|dr|mrs)\.?\s+/i, '');
  if (!s) return [];
  if (s.includes(',')) {
    const parts = s.split(',').map(clean).filter(p => p && !SUFFIXES.has(letters(p)));
    return parts.length ? [`${letters(parts[0])}|${letters(parts.slice(1).join(' '))}`] : [];
  }
  const t = s.split(' ').filter(p => p && !SUFFIXES.has(letters(p)));
  if (t.length === 1) return [`${letters(t[0])}|`];
  const keys = [`${letters(t.slice(1).join(''))}|${letters(t[0])}`];
  if (t.length > 2) keys.push(`${letters(t[t.length - 1])}|${letters(t.slice(0, -1).join(''))}`);
  return keys;
}

class StrictRoster {
  constructor(members, aliases) {
    this.byId = new Map(); this.byKey = new Map(); this.aliasByKey = new Map(); this.dir = new Map();
    for (const m of members || []) {
      this.byId.set(m._id, m);
      for (const k of nameKeys(`${m.lastName || ''}, ${m.firstName || ''}`)) this.push(this.byKey, k, m._id);
    }
    for (const a of aliases || []) if (a && a.memberId && a.title) for (const k of nameKeys(a.title)) this.push(this.aliasByKey, k, a.memberId);
  }
  push(map, k, v) { if (!map.has(k)) map.set(k, new Set()); map.get(k).add(v); }
  /** A GHIN list inside the same workbook (directory tab, GHIN posting tab): exact name -> GHIN. */
  addDirectory(name, ghin) { const g = String(ghin == null ? '' : ghin).replace(/\D/g, ''); if (!g) return; for (const k of nameKeys(name)) this.push(this.dir, k, g); }
  memberForGhin(g) { return g ? this.byId.get('m-' + String(g).replace(/\D/g, '')) || null : null; }
  /** -> { member, by: 'ghin'|'name'|'alias' } or { member: null, reason } */
  resolve(raw, ghin) {
    const keys = nameKeys(raw);
    const direct = this.memberForGhin(ghin);
    if (direct) return { member: direct, by: 'ghin' };
    const viaDir = new Set(), named = new Set(), aliased = new Set();
    for (const k of keys) {
      for (const g of this.dir.get(k) || []) { const m = this.memberForGhin(g); if (m) viaDir.add(m._id); }
      for (const id of this.byKey.get(k) || []) named.add(id);
      for (const id of this.aliasByKey.get(k) || []) aliased.add(id);
    }
    if (viaDir.size === 1) { // GHIN first: the workbook's own GHIN list beats a name match (e.g. an old x- placeholder row with the same name)
      const id = [...viaDir][0];
      return { member: this.byId.get(id), by: 'ghin', note: named.size && !named.has(id) ? `name also matches ${[...named].join(', ')}; GHIN used` : null };
    }
    if (viaDir.size > 1) return { member: null, reason: `name is on the workbook's GHIN list more than once (${[...viaDir].join(', ')})` };
    const any = new Set([...named, ...aliased]);
    if (any.size === 1) { const id = [...any][0]; return { member: this.byId.get(id) || { _id: id }, by: named.size ? 'name' : 'alias' }; }
    // two Members rows carry the name (e.g. a real member and an old x- placeholder): a NameAliases row the board confirmed decides
    if (any.size > 1 && aliased.size === 1) { const id = [...aliased][0]; return { member: this.byId.get(id) || { _id: id }, by: 'alias' }; }
    if (any.size > 1) return { member: null, reason: `name matches more than one member (${[...any].join(', ')})` };
    return { member: null, reason: 'no member with this GHIN or exact name, and no name alias' };
  }
}

/* ---------- Flight tabs ---------- */
function readFlightTab(grid, flight, tabName) {
  const out = { flight, tab: tabName, rows: [], participation: null, notes: [] };
  const h = grid.slice(0, 6).findIndex(r => r && r.some(v => v === 'Name'));
  if (h < 0) { out.notes.push(`${tabName}: no "Name" header`); return out; }
  const labels = grid[h], above = grid[h - 1] || [];
  const c = labels.indexOf('Name');
  const col = { place: null, gn: [], mp: [] };
  for (let j = c + 1; j < Math.min(labels.length, c + 13); j++) {
    const L = labels[j];
    if (L === 'Name') break; // right-hand block ("Points to 3rd place")
    if (L === 'Place') col.place = j;
    else if (L === 'Gross' && labels[j + 1] === 'Net') col.gn.push(j);
    else if (L === 'Money' && labels[j + 1] === 'Points') col.mp.push(j);
  }
  // which Money/Points pair is gross and which net: the labels above them, else left = gross
  const kindOf = j => (/gross/i.test(String(above[j] || '')) ? 'gross' : /net/i.test(String(above[j] || '')) ? 'net' : null);
  let gmp = col.mp[0], nmp = col.mp[1];
  if (col.mp.length === 2 && kindOf(col.mp[0]) === 'net' && kindOf(col.mp[1]) === 'gross') { gmp = col.mp[1]; nmp = col.mp[0]; }
  out.twoDay = col.gn.length === 3;
  let team = null;
  for (let i = h + 1; i < grid.length; i++) {
    const r = grid[i] || [];
    const nm = r[c];
    if (c > 0 && typeof r[c - 1] === 'string' && /^team\b/i.test(r[c - 1].trim())) team = clean(r[c - 1]);
    if (typeof nm === 'string' && /partip|particip/i.test(nm)) {
      const vals = r.slice(c + 1).filter(v => typeof v === 'number');
      const x = /x\s*(\d+(?:\.\d+)?)/i.exec(nm);
      out.participation = { label: clean(nm), each: x ? Number(x[1]) : null, total: vals.length ? vals[0] : null };
      break;
    }
    if (typeof nm !== 'string' || !clean(nm)) continue;
    if (/^total\b|needs to be|over\/\(?under/i.test(clean(nm))) break;
    const cell = j => (j === null || j === undefined ? undefined : r[j]);
    const row = { flight, tab: tabName, row: i + 1, name: clean(nm), team, place: cell(col.place) };
    if (out.twoDay) {
      row.d1 = [scoreCell(cell(col.gn[0])), scoreCell(cell(col.gn[0] + 1))];
      row.d2 = [scoreCell(cell(col.gn[1])), scoreCell(cell(col.gn[1] + 1))];
      row.tot = [scoreCell(cell(col.gn[2])), scoreCell(cell(col.gn[2] + 1))];
    } else if (col.gn.length) row.tot = [scoreCell(cell(col.gn[0])), scoreCell(cell(col.gn[0] + 1))];
    else row.tot = [{ v: null }, { v: null }];
    row.money = { gm: gmp != null ? moneyCell(cell(gmp)) : null, gp: gmp != null ? moneyCell(cell(gmp + 1)) : null, nm: nmp != null ? moneyCell(cell(nmp)) : null, np: nmp != null ? moneyCell(cell(nmp + 1)) : null };
    out.rows.push(row);
  }
  return out;
}

/* ---------- score tabs ---------- */
function headerCols(row) { const h = {}; (row || []).forEach((v, i) => { if (typeof v === 'string' && h[clean(v)] === undefined) h[clean(v)] = i; }); return h; }
function readScoreTab(grid) {
  const h = headerCols(grid[0]); const rows = [];
  if (h.Name === undefined) return null;
  const gi = h['Gross Score'] ?? h.Gross, ni = h['Net Score'] ?? h.Net, fi = h.Flight;
  for (const r of grid.slice(1)) {
    if (!r || typeof r[h.Name] !== 'string' || !clean(r[h.Name])) continue;
    const x = { name: clean(r[h.Name]) };
    if (h['Day 1 Gross Score'] !== undefined) {
      x.d1 = [scoreCell(r[h['Day 1 Gross Score']]).v, scoreCell(r[h['Day 1 Net Score']]).v];
      x.d2 = [scoreCell(r[h['Day 2 Gross Score']]).v, scoreCell(r[h['Day 2 Net Score']]).v];
      if (h['Round 1'] !== undefined) x.ags = [moneyCell(r[h['Round 1']]), moneyCell(r[h['Round 2']])];
    } else {
      x.gross = gi !== undefined ? scoreCell(r[gi]).v : null; x.net = ni !== undefined ? scoreCell(r[ni]).v : null;
      if (h.AGS !== undefined) x.ags = [moneyCell(r[h.AGS])];
    }
    if (x.d1 && x.d2[0] == null) { x.gross = x.d1[0]; x.net = x.d1[1]; } // one-day event on the 2-day template (Birdie Mania)
    if (fi !== undefined) x.flight = num(String(r[fi] == null ? '' : r[fi]).replace(/\D/g, ''));
    rows.push(x);
  }
  return rows;
}

/* ---------- main: one event workbook ---------- */
/**
 * @param XLSX SheetJS module
 * @param wb   workbook of ONE event (newest revision)
 * @param opts { eventId?, fileName, members: Members rows, aliases: NameAliases rows,
 *               agsBooks?: [{ fileName, wb }] newer workbooks, newest first, read ONLY for this event's adjusted gross }
 * @returns { eventId, rows, sidePrizes, roster, collections: {Results, Scores, Entries, SidePrizes}, report }
 */
export function parseEventWorkbook(XLSX, wb, opts = {}) {
  const fileName = opts.fileName || '';
  const eventId = opts.eventId || eventIdForFile(fileName);
  const spec = EVENT_BOOKS[eventId];
  const report = { eventId, fileName, revision: revisionOf(fileName), unmatched: [], notImported: [], contradictions: [], notes: [], matchedBy: { ghin: 0, name: 0, alias: 0 } };
  if (!spec) { report.notes.push(`No event for workbook "${fileName}"`); return finish(eventId, {}, [], [], [], report, fileName); }
  const R = new StrictRoster(opts.members, opts.aliases);
  const tab = re => wb.SheetNames.find(n => re.test(n));
  const G = name => gridOf(XLSX, wb.Sheets[name]);
  // GHIN lists inside this workbook (data only)
  for (const n of wb.SheetNames) {
    if (/^Current MGA Members$|^\d{6}_directory$/i.test(n)) for (const r of G(n).slice(1)) { if (r && typeof r[0] === 'number' && r[1] && r[2]) R.addDirectory(`${clean(r[1])}, ${clean(r[2])}`, r[0]); }
  }
  for (const re of spec.ghinTabs || []) { const n = tab(re); if (n) for (const r of G(n).slice(1)) if (r && r[0] && r[1]) R.addDirectory(r[1], r[0]); }
  const resolve = (name, where) => {
    const res = R.resolve(name);
    if (res.member) { report.matchedBy[res.by]++; if (res.note) report.notes.push(`${name} -> ${res.member._id}: ${res.note}`); }
    else if (!report.unmatched.some(u => u.name === name)) report.unmatched.push({ name, where, reason: res.reason });
    return res.member;
  };

  if (spec.layout === 'ryder') return parseRyder(wb, eventId, spec, G, tab, resolve, report);

  // own score tab (for the cross-check)
  const scoreName = spec.scoreTab ? tab(spec.scoreTab) : null;
  const score = scoreName ? readScoreTab(G(scoreName)) : null;
  if (spec.scoreTab && !score) report.notes.push('No score tab found for the cross-check');
  const scoreByKey = new Map();
  for (const s of score || []) for (const k of nameKeys(s.name)) scoreByKey.set(k, s);
  const scoreFor = name => { for (const k of nameKeys(name)) if (scoreByKey.has(k)) return scoreByKey.get(k); return null; };

  // Flight tabs
  const tabs = wb.SheetNames.filter(n => /^Flight \d+$/.test(n)).map(n => readFlightTab(G(n), Number(n.replace(/\D/g, '')), n));
  const twoDay = (spec.days || 1) === 2;
  const revised = revisionOf(fileName) > 0;
  // A Flight tab on which two or more players (and at least a fifth of them) contradict this workbook's own score
  // tab is a leftover copy of another event (2025 Fall Classic "Flight 8" = Heat Flight 8): none of it is read.
  // In a revision file the Flight tabs are the newer data, so they are not judged by the older score tab.
  const usable = tabs.filter(t => {
    if (!score || !t.rows.length || twoDay || revised) return true;
    let checked = 0, agree = 0;
    for (const x of t.rows) {
      const s = scoreFor(x.name); if (!s || x.tot[0].v == null) continue;
      checked++; if (s.gross === x.tot[0].v && s.net === x.tot[1].v && (s.flight == null || s.flight === t.flight)) agree++;
    }
    if (checked - agree >= 2 && (checked - agree) / checked >= 0.2) {
      report.contradictions.push({ where: t.tab, issue: `${checked - agree} of ${checked} players on this tab contradict the score tab "${scoreName}" (scores or flight); the tab looks copied from another event and is not read` });
      return false;
    }
    return true;
  }).filter(t => {
    // 2-man events: partners are listed together with the same score and place. A tab where most rows have no
    // partner is an individual event's tab left in the file (2025 Red White & Blue "Flight 6-10" = the Heat's): not read.
    if ((spec.teamSize || 1) < 2 || t.rows.length < 4) return true;
    const sig = x => [x.tot[0].v, x.tot[1].v, x.tot[0].status, typeof x.place === 'string' ? clean(x.place) : ''].join('|');
    let paired = 0;
    for (let i = 0; i < t.rows.length; i++) if ((i > 0 && sig(t.rows[i - 1]) === sig(t.rows[i])) || (i + 1 < t.rows.length && sig(t.rows[i + 1]) === sig(t.rows[i]))) paired++;
    if (paired / t.rows.length < 0.5) {
      report.contradictions.push({ where: t.tab, issue: `only ${paired} of ${t.rows.length} players share a score with a partner; not a 2-man results tab (looks copied from an individual event) and not read` });
      return false;
    }
    return true;
  });
  for (const t of tabs) t.notes.forEach(n => report.notes.push(n));

  const rows = []; const seen = new Map();
  for (const t of usable) {
    // participation points per player: the "x N" written in the tab's "Participation Points (Number in Flight x N)" line
    let part = null;
    if (t.participation && t.participation.each !== null) {
      part = t.participation.each;
      const listed = t.rows.length;
      if (listed && t.participation.total !== null && Math.abs(part * listed - t.participation.total) >= 0.01) report.notes.push(`${t.tab}: "${t.participation.label}" total is ${t.participation.total} for ${listed} listed players; ${part} each used`);
    } else if (t.participation) report.contradictions.push({ where: t.tab, issue: `"${t.participation.label}": no "x N" in the label; participation points not read` });
    for (const x of t.rows) {
      const where = `${t.tab} row ${x.row}`;
      const fail = why => report.notImported.push({ name: x.name, where, reason: why });
      const cells = [...(x.d1 || []), ...(x.d2 || []), ...x.tot];
      const st = cells.find(c => c.status);
      const status = st ? st.status : 'played';
      const errs = cells.filter(c => c.error).map(c => c.error);
      const texts = cells.filter(c => c.text).map(c => c.text);
      if (texts.length) { fail(`score cell reads "${texts[0]}"`); continue; }
      if (errs.length && status === 'played') { fail(`score cell shows ${errs[0]}`); continue; }
      const placeText = typeof x.place === 'string' ? clean(x.place) : '';
      if (typeof x.place === 'number' && x.place !== 0) { fail(`place cell is the number ${x.place}`); continue; }
      const pm = placeText ? PLACE_RE.exec(placeText) : null;
      if (placeText && !pm) { fail(`place text "${placeText}" unreadable`); continue; }
      const out = { name: x.name, flight: t.flight, team: x.team, status, placeText, place: pm ? Number(pm[2]) : null, placeKind: pm ? pm[3][0].toUpperCase() + pm[3].slice(1).toLowerCase() : null, tied: !!(pm && pm[1]), source: where, days: {} };
      if (twoDay || x.d1) {
        const d1 = x.d1 || [{ v: null }, { v: null }], d2 = x.d2 || [{ v: null }, { v: null }];
        if (status === 'played') {
          if (d1[0].v == null && d2[0].v == null && x.tot[0].v == null) { fail('listed with no score and no WD/NS mark'); continue; }
          if (d1[0].v == null || d2[0].v == null) { fail(`day ${d1[0].v == null ? 1 : 2} score blank with no WD mark`); continue; }
          if (x.tot[0].v !== r2(d1[0].v + d2[0].v) || x.tot[1].v !== r2(d1[1].v + d2[1].v)) { fail(`total ${x.tot[0].v}/${x.tot[1].v} is not day 1 + day 2`); continue; }
          out.gross = x.tot[0].v; out.net = x.tot[1].v;
        }
        if (d1[0].v != null) out.days[1] = { gross: d1[0].v, net: d1[1].v };
        if (d2[0].v != null) out.days[2] = { gross: d2[0].v, net: d2[1].v };
      } else {
        if (status === 'played' && x.tot[0].v == null) { fail('listed with no score and no WD/NS mark'); continue; }
        if (status === 'played') { out.gross = x.tot[0].v; out.net = x.tot[1].v; out.days[1] = { gross: out.gross, net: out.net }; }
      }
      // money and points
      const { gm, gp, nm, np } = x.money;
      const anyMoney = [gm, gp, nm, np].some(v => v);
      out.grossMoney = gm; out.grossPoints = gp; out.netMoney = nm; out.netPoints = np;
      if (status !== 'played' && (placeText || anyMoney)) { fail(`marked ${status} but has a place, points or money`); continue; }
      if (!placeText && anyMoney) {
        report.contradictions.push({ name: x.name, where, issue: `points/money (${[gm, gp, nm, np].map(v => v || 0).join('/')}) with no place text; points and prize not read` });
        out.finishPoints = null; out.prize = null;
      } else {
        out.finishPoints = r2((gp || 0) + (np || 0)); out.prize = r2((gm || 0) + (nm || 0));
        if (pm && !out.tied && out.finishPoints % 1 !== 0) {
          report.contradictions.push({ name: x.name, where, issue: `"${placeText}" (not tied) but ${out.finishPoints} points, a tie split; finish points not read` });
          out.finishPoints = null;
        }
      }
      out.participationPoints = part;
      // cross-check with the score tab
      const s = score ? scoreFor(x.name) : null;
      if (s && status === 'played') {
        const diffs = [];
        if (twoDay && s.d1) { if (s.d1[0] !== out.days[1]?.gross || s.d1[1] !== out.days[1]?.net || s.d2[0] !== out.days[2]?.gross || s.d2[1] !== out.days[2]?.net) diffs.push(`days ${s.d1}/${s.d2} vs ${out.days[1]?.gross},${out.days[1]?.net}/${out.days[2]?.gross},${out.days[2]?.net}`); }
        else if (!twoDay) { if (s.gross !== out.gross || s.net !== out.net) diffs.push(`gross/net ${s.gross}/${s.net} vs ${out.gross}/${out.net}`); }
        if (s.flight != null && s.flight !== t.flight) diffs.push(`flight ${s.flight} vs ${t.flight}`);
        if (diffs.length) {
          if (revised) report.notes.push(`${x.name}: score tab "${scoreName}" differs from ${t.tab} (${diffs.join('; ')}); revision file, Flight tab used`);
          else { report.contradictions.push({ name: x.name, where, issue: `score tab "${scoreName}" says ${diffs.join('; ')}; not imported` }); continue; }
        }
      }
      // member
      const m = resolve(x.name, where);
      if (!m) continue;
      out.memberId = m._id;
      if (seen.has(m._id)) {
        const first = seen.get(m._id);
        const sx = scoreFor(x.name);
        // listed twice: keep the listing the score tab agrees with; if the score tab cannot decide, import neither
        const fits = o => sx && sx.gross === o.gross && sx.net === o.net && (sx.flight == null || sx.flight === o.flight);
        const keep = fits(first) && !fits(out) ? first : (!fits(first) && fits(out) ? out : null);
        report.contradictions.push({ name: x.name, where, issue: `${m._id} is listed twice (${first.source} ${first.gross}/${first.net} ${first.placeText || 'no place'}; ${where} ${out.gross}/${out.net} ${out.placeText || 'no place'}); ${keep ? keep.source + ' kept (matches the score tab)' : 'neither imported'}` });
        if (keep !== first && rows.includes(first)) rows.splice(rows.indexOf(first), 1);
        if (keep === out) { seen.set(m._id, out); rows.push(out); }
        continue;
      }
      seen.set(m._id, out); rows.push(out);
    }
  }
  // players on the score tab but on no usable Flight tab: scores only, place/points/prize unknown
  if (score && !twoDay) {
    for (const s of score) {
      if (s.gross == null) continue;
      const sk = nameKeys(s.name);
      const onTab = usable.some(t => t.rows.some(x => nameKeys(x.name).some(k => sk.includes(k))));
      if (onTab) continue;
      report.contradictions.push({ name: s.name, where: scoreName, issue: `on the score tab (flight ${s.flight}, ${s.gross}/${s.net}) but on no usable Flight tab; scores imported, place/points/prize not read` });
      const m = resolve(s.name, `${scoreName} (score tab)`);
      if (!m || rows.some(o => o.memberId === m._id)) continue;
      rows.push({ name: s.name, memberId: m._id, flight: s.flight, status: 'played', placeText: '', place: null, placeKind: null, tied: false, gross: s.gross, net: s.net,
        finishPoints: null, prize: null, participationPoints: null, source: `${scoreName} (score tab)`, days: { 1: { gross: s.gross, net: s.net } } });
    }
  }

  applyAdjustedGross(XLSX, wb, opts, spec, rows, R, report, fileName);
  const sidePrizes = readClosestToPin(wb, spec, G, tab, rows, R, resolve, report);
  return finish(eventId, spec, rows, sidePrizes, [], report, fileName);
}

// Adjusted gross: the event's own tab first, else the newest later workbook holding a copy of this event's score tab.
function applyAdjustedGross(XLSX, wb, opts, spec, rows, R, report, fileName) {
  const days = spec.days || 1;
  if (spec.ghinTabs) { // Senior: one GHIN posting tab per round, matched on the GHIN in column A
    spec.ghinTabs.forEach((re, i) => {
      const n = wb.SheetNames.find(x => re.test(x)); if (!n) return;
      const grid = gridOf(XLSX, wb.Sheets[n]); const h = headerCols(grid[0]); const byGhin = new Map();
      for (const r of grid.slice(1)) {
        if (!r || !r[0]) continue;
        const g = String(r[0]).replace(/\D/g, '');
        if (byGhin.has(g)) report.contradictions.push({ where: n, issue: `GHIN ${g} posted twice` });
        byGhin.set(g, moneyCell(r[h.AGS]));
      }
      for (const o of rows) {
        if (!o.days[i + 1]) continue;
        const m = R.byId.get(o.memberId); const g = String((m && m.ghin) || (/^m-\d+$/.test(o.memberId) ? o.memberId.slice(2) : '')).replace(/\D/g, '');
        if (g && byGhin.has(g)) setAgs(o, i + 1, byGhin.get(g), n, report);
      }
    });
    return;
  }
  if (!spec.agsTab) return;
  for (const b of [{ fileName, wb }].concat(opts.agsBooks || [])) {
    const n = b.wb.SheetNames.find(x => spec.agsTab.test(x)); if (!n) continue;
    const st = readScoreTab(gridOf(XLSX, b.wb.Sheets[n]));
    if (!st || !st.some(s => s.ags && s.ags.some(v => v != null))) continue;
    if (days === 2 && !st.some(s => s.ags && s.ags.length === 2)) continue; // a 2-day event needs Round 1 / Round 2 columns
    const by = new Map(), byMember = new Map();
    for (const s of st) { for (const k of nameKeys(s.name)) by.set(k, s); const res = R.resolve(s.name); if (res.member) byMember.set(res.member._id, s); }
    const src = `${b.fileName === fileName ? '' : b.fileName + ' / '}${n}`;
    for (const o of rows) {
      let s = null; for (const k of nameKeys(o.name)) if (by.has(k)) s = by.get(k);
      if (!s) s = byMember.get(o.memberId) || null; // same member written differently in the copy
      if (!s || !s.ags) continue;
      if (days === 1 && s.gross != null && o.gross != null && s.gross !== o.gross) { report.contradictions.push({ name: o.name, where: src, issue: `this copy has gross ${s.gross}, the Flight tab ${o.gross}; adjusted gross not read` }); continue; }
      for (let d = 1; d <= days; d++) if (o.days[d]) setAgs(o, d, s.ags[d - 1], src, report);
    }
    report.notes.push(`Adjusted gross read from ${b.fileName === fileName ? 'this workbook' : b.fileName} / "${n}"`);
    return;
  }
}
function setAgs(o, day, v, src, report) {
  const d = o.days[day];
  if (v === null || v === undefined) return;
  if (d.gross != null && v > d.gross) { report.contradictions.push({ name: o.name, where: src, issue: `day ${day} adjusted gross ${v} is above the gross ${d.gross}; not read` }); return; }
  d.adjustedGross = v;
}

function readClosestToPin(wb, spec, G, tab, rows, R, resolve, report) {
  const n = tab(/^Posted Tournament results$/i); if (!n) return [];
  const grid = G(n); const title = clean((grid[0] || [])[0]);
  if (!spec.title.test(title)) { report.notes.push(`"${n}" is titled "${title}" (another event); its closest-to-the-pin block is not read`); return []; }
  const out = [];
  for (const r of grid) {
    if (!r) continue;
    for (let c = 0; c < r.length; c++) {
      const m = typeof r[c] === 'string' && /closest to the pin on\s*#\s*(\d+)/i.exec(r[c]);
      if (!m) continue;
      const who = [r[c + 1], r[c + 2], r[c + 3]].find(v => typeof v === 'string' && clean(v));
      if (!who) continue;
      const hole = Number(m[1]); const w = clean(who);
      let ids = null;
      if (w.includes('/')) { // a team written "Last/Last": the one team in this event with exactly those last names
        const want = w.split('/').map(letters).sort().join('|');
        const teams = new Map(); for (const o of rows) if (o.team) { const k = `${o.flight}|${o.team}`; if (!teams.has(k)) teams.set(k, []); teams.get(k).push(o); }
        const hits = [...teams.values()].filter(t => t.map(o => letters((R.byId.get(o.memberId) || {}).lastName || o.name.split(',')[0])).sort().join('|') === want);
        if (hits.length === 1) ids = hits[0].map(o => o.memberId);
        else report.contradictions.push({ where: n, issue: `closest to the pin #${hole} "${w}": ${hits.length} teams match; not read` });
      } else { const mm = resolve(w, `${n} closest to the pin #${hole}`); if (mm) ids = [mm._id]; }
      if (ids) out.push({ type: 'Closest to the pin', hole, winnerMemberIds: ids.slice().sort(), winnerText: w });
    }
  }
  return out;
}

function parseRyder(wb, eventId, spec, G, tab, resolve, report) {
  const roster = [];
  const rn = tab(/_roster/i);
  if (rn) {
    const grid = G(rn); const hdr = grid.findIndex(r => r && r.some(v => typeof v === 'string' && /team/i.test(v)));
    const teamOf = c => { const t = clean((grid[hdr] || [])[c < 6 ? 0 : 6] || ''); return /red/i.test(t) ? 'Red' : /blue/i.test(t) ? 'Blue' : t; };
    for (const r of grid.slice(hdr + 1)) {
      if (!r) continue;
      for (const lc of [0, 3, 6, 9]) {
        if (!r[lc] || !r[lc + 1]) continue;
        const name = `${clean(r[lc])}, ${clean(r[lc + 1])}`; const m = resolve(name, rn);
        roster.push({ name, team: teamOf(lc), memberId: m ? m._id : null });
      }
    }
  }
  const res = tab(/Ryder Cup Results$/i);
  if (res && !G(res).slice(3).some(r => r && ((typeof r[0] === 'string' && clean(r[0])) || typeof r[2] === 'number'))) report.notes.push(`"${res}" has no players or points filled in: no results to import`);
  if (wb.SheetNames.some(n => /^Flight \d+$/.test(n))) report.notes.push('Flight tabs in this workbook are not Ryder Cup results (copied from another event); not read');
  if (tab(/^Posted Tournament results$/i)) report.notes.push('"Posted Tournament results" here belongs to another event; its closest-to-the-pin block is not read');
  return finish(eventId, spec, [], [], roster, report, '');
}

function finish(eventId, spec, rows, sidePrizes, roster, report, fileName) {
  const note = `workbook: ${fileName || eventId}`;
  const known = (k, v) => (v === null || v === undefined ? {} : { [k]: v }); // unknown values are left out, never written as blank
  const Results = [], Scores = [], Entries = [];
  for (const o of rows) {
    Results.push(Object.assign({ _id: `${eventId}-${o.memberId}`, organizationId: ORG, eventId, memberId: o.memberId, status: o.status, flightNumber: o.flight,
      gross: o.gross ?? null, net: o.net ?? null, place: o.place, placeKind: o.placeKind, tied: o.tied, placeText: o.placeText, overrideNote: note },
    known('finishPoints', o.finishPoints), known('prize', o.prize), known('participationPoints', o.participationPoints),
    o.finishPoints != null && o.participationPoints != null ? { points: r2(o.finishPoints + o.participationPoints) } : {}));
    Entries.push({ _id: `${eventId}-${o.memberId}`, organizationId: ORG, eventId, memberId: o.memberId, status: o.status === 'played' ? 'entered' : o.status, flightNumber: o.flight });
    for (const [day, d] of Object.entries(o.days)) {
      Scores.push(Object.assign({ _id: `${eventId}-d${day}-${o.memberId}`, organizationId: ORG, eventId, day: Number(day), memberId: o.memberId, flightNumber: o.flight,
        gross: d.gross, net: d.net, handicapUsed: d.gross != null && d.net != null ? r2(d.gross - d.net) : null, enteredBy: note }, known('adjustedGross', d.adjustedGross)));
    }
  }
  for (const p of roster) if (p.memberId) Entries.push({ _id: `${eventId}-${p.memberId}`, organizationId: ORG, eventId, memberId: p.memberId, teamId: `${eventId}-${p.team.toLowerCase()}`, status: 'entered' });
  const SidePrizes = sidePrizes.map(s => ({ _id: `${eventId}-ctp-${s.hole}`, organizationId: ORG, eventId, type: s.type, hole: s.hole, winnerMemberIds: s.winnerMemberIds, winnerNames: s.winnerText, note }));
  return { eventId, rows, sidePrizes, roster, collections: { Results, Scores, Entries, SidePrizes }, report };
}
