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
  constructor() { this.byKey = new Map(); this.byGhin = new Map(); this.byLast = new Map(); this.members = []; this.aliases = []; this.review = []; }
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
// S-014 (Dec 9 2026): "+1.5" in a sheet is a plus handicap (-1.5); Number("+1.5") gave 1.5. Same rule as handicaps.js hcpNumber.
const num = v => { if (v === null || v === undefined || v === '') return null; if (typeof v === 'string' && /^\s*\+\s*\d/.test(v)) { const n = Number(v.replace(/[\s+]/g, '')); return isNaN(n) ? null : -n; } return isNaN(Number(v)) ? null : Number(v); };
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
  const R = new Roster();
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
      const prev = poyPoints[ev._id][m._id];
      if (prev) report.differences.push({ kind: '4v3 duplicate row', event: ev.title, member: clean(r[nc]), values: [prev.p4, p4 || 0], kept: Math.max(prev.p4, p4 || 0) });
      if (!prev || (p4 || 0) > prev.p4) poyPoints[ev._id][m._id] = { p4: p4 || 0, p3: p3 || 0 };
    }
  }
  for (const r of v43.slice(2)) {
    if (!r || !r[0]) continue;
    const m = R.find(r[0], null, '4v3 Comparison');
    poyTotals.push({ memberId: m._id, name: clean(r[0]), rank4: r[1], points4: num(r[2]) });
    seen('4v3 Comparison').rows++;
  }
  const v3 = v43.slice(2).filter(r => r && r[3]).map(r => ({ memberId: R.find(r[3], null, '4v3 Comparison')._id, rank3: r[4], points3: num(r[5]) }));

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

  for (const ev of EVENTS) {
    if (!ev.sheet) continue;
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
  for (const [eventId, mp] of Object.entries(poyPoints)) {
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
  const heat = rowsOf(XLSX, wb, '2025 Heat Results') || [];
  for (const r of heat.slice(1)) {
    if (!r || !r[22]) continue;
    const m = R.find(r[22], null, '2025 Heat Results');
    const res = results.find(z => z.eventId === '2025-heat' && z.memberId === m._id);
    if (res && r[23]) { res.placeText = clean(r[23]); res.placeKind = /gross/i.test(r[23]) ? 'Gross' : /net/i.test(r[23]) ? 'Net' : null; res.place = num(String(r[23]).replace(/\D/g, '')); res.tied = /tied/i.test(r[23]); }
  }

  // Senior rounds (club event: scores for handicaps only)
  for (const [sheet, eventId, day] of [['Sr 2026 rnd1 Scores Posted', '2026-senior', 1], ['Sr 2026 rnd2 Scores Posted', '2026-senior', 2]]) {
    const rows = rowsOf(XLSX, wb, sheet); if (!rows) continue;
    const h = headerMap(rows[0]);
    for (const r of rows.slice(1)) {
      if (!r || !r[h['Golfer Name']]) continue;
      const m = R.find(r[h['Golfer Name']], r[h['GHIN Number']], sheet);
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
