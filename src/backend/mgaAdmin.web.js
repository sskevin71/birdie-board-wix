/* global globalThis */
// Birdie Board Solutions — MGA admin web methods (site admins only).
// importWorkbook: reads the season workbook (.xlsx uploaded to the Media Manager), parses it with
// backend/workbookImport.js and upserts every collection. Re-importing replaces rows by _id.
import { Permissions, webMethod } from 'wix-web-module';
import wixData from 'wix-data';
import * as XLSX from 'xlsx';
import { parseWorkbook, parseEventWorkbook, eventIdForFile } from 'backend/workbookImport';
import { poyStandings } from 'backend/results';
import { competitionHandicap, roundAdjustedGross } from 'backend/handicaps';
import { scoreForHandicap, birdieManiaCounts } from 'backend/birdieMania';
import { mediaManager } from 'wix-media-backend';

const SA = { suppressAuth: true };
const ORDER = ['Members', 'NameAliases', 'Handicaps', 'Events', 'Flights', 'PrizeTables', 'Entries', 'Scores', 'Results'];

/** Spreadsheets in the Media Manager, newest first (so the board can pick the uploaded workbook by name). */
export const findWorkbookFiles = webMethod(Permissions.Admin, async (nameContains = '') => {
  const files = await mediaManager.listFiles({}, { order: 'desc', field: '_createdDate' }, { limit: 100 });
  return files.filter(f => /\.xlsx?$/i.test(f.originalFileName || '') && (f.originalFileName || '').toLowerCase().includes(String(nameContains).toLowerCase()))
    .map(f => ({ name: f.originalFileName, url: f.fileUrl, size: f.sizeInBytes, created: f._createdDate }));
});

async function resolveUrl(urlOrName) {
  if (/^https?:/i.test(urlOrName)) return urlOrName;
  const files = await mediaManager.listFiles({}, { order: 'desc', field: '_createdDate' }, { limit: 100 });
  const f = files.find(x => (x.originalFileName || '').toLowerCase().includes(String(urlOrName || '').toLowerCase()) && /\.xlsx?$/i.test(x.originalFileName || ''));
  if (!f) throw new Error(`No workbook named like "${urlOrName}" in the Media Manager`);
  return f.fileUrl.startsWith('wix:') ? await mediaManager.getDownloadUrl(f.fileUrl) : f.fileUrl;
}

async function load(urlOrName) {
  const url = await resolveUrl(urlOrName);
  const res = await globalThis.fetch(url); // runtime fetch: gives the binary body
  if (!res.ok) throw new Error(`Could not download the workbook (${res.status})`);
  const buf = Buffer.from(await res.arrayBuffer());
  return XLSX.read(buf, { type: 'buffer' });
}

/**
 * @param {string} url   https URL of the .xlsx (Media Manager file URL)
 * @param {{dryRun?: boolean, only?: string[], fileName?: string}} opts
 */
/** Preview: parse the workbook and report counts and differences without saving anything. */
export const previewWorkbookImport = webMethod(Permissions.Admin, async (url) => JSON.stringify(await runImport(url, { dryRun: true })));

/** Import one collection (e.g. "Results"), or all of them when collection is empty. */
export const importWorkbook = webMethod(Permissions.Admin, async (url, collection) => JSON.stringify(await runImport(url, collection ? { only: [collection] } : {})));

async function runImport(url, opts) {
  opts = opts || {};
  const started = Date.now();
  const wb = await load(url);
  const out = parseWorkbook(XLSX, wb, {});
  const counts = Object.fromEntries(Object.entries(out.collections).map(([k, v]) => [k, v.length]));
  const saved = {};
  if (!opts.dryRun) {
    for (const coll of ORDER.filter(c => !opts.only || opts.only.includes(c))) {
      const rows = out.collections[coll] || [];
      let inserted = 0, updated = 0, errors = [];
      for (let i = 0; i < rows.length; i += 500) {
        const r = await wixData.bulkSave(coll, rows.slice(i, i + 500), SA);
        inserted += r.inserted; updated += r.updated; errors = errors.concat((r.errors || []).slice(0, 3).map(e => String(e.message || e)));
      }
      saved[coll] = { inserted, updated, errors: errors.length, sampleErrors: errors.slice(0, 3) };
    }
    await wixData.save('Imports', {
      _id: 'import-' + new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-'), organizationId: 'sterling-mga', title: opts.fileName || url.split('/').pop(),
      date: new Date(), sheetsFound: Object.keys(out.report.sheets), rowsImported: Object.values(counts).reduce((a, b) => a + b, 0),
      differences: out.report.differences.concat(out.report.nameReview.map(n => ({ kind: 'name review', member: n.name, source: n.source, note: n.action }))),
      status: opts.only ? 'partial' : 'complete', report: { sheets: out.report.sheets, notes: out.report.notes, counts, saved },
    }, SA);
  }
  return { dryRun: !!opts.dryRun, seconds: Math.round((Date.now() - started) / 100) / 10, counts, saved, notes: out.report.notes, differences: out.report.differences.length, nameReview: out.report.nameReview.length };
}

/* ---------- one event's own results workbook (Kevin, Dec 7 2026: exact accuracy) ---------- */
const allRows = async (q) => { let r = await q.limit(1000).find(SA), items = r.items; while (r.hasNext()) { r = await r.next(); items = items.concat(r.items); } return items; };

async function runEventImport(urlOrName, opts) {
  opts = opts || {};
  const wb = await load(urlOrName);
  const fileName = opts.fileName || String(urlOrName).split('/').pop();
  const eventId = opts.eventId || eventIdForFile(fileName);
  if (!eventId) throw new Error(`Which event is "${fileName}"? Pass the event id.`);
  const [members, aliases] = await Promise.all([
    allRows(wixData.query('Members').eq('organizationId', 'sterling-mga')),
    allRows(wixData.query('NameAliases').eq('organizationId', 'sterling-mga')),
  ]);
  // newer workbooks (newest first) are read only for this event's adjusted gross copies
  const agsBooks = [];
  for (const n of opts.agsFrom || []) agsBooks.push({ fileName: String(n).split('/').pop(), wb: await load(n) });
  const out = parseEventWorkbook(XLSX, wb, { eventId, fileName, members, aliases, agsBooks });
  const r = out.report;
  const summary = { eventId, fileName, rows: out.rows.length, sidePrizes: out.sidePrizes.length, matchedBy: r.matchedBy,
    unmatched: r.unmatched, notImported: r.notImported, contradictions: r.contradictions, notes: r.notes, saved: null };
  if (opts.dryRun) return summary;
  const ev = await wixData.get('Events', eventId, SA);
  if (!ev) throw new Error(`No event ${eventId} on the site`);
  const byId = new Map(members.map(m => [m._id, m]));
  const saved = {};
  for (const coll of ['Entries', 'Scores', 'Results', 'SidePrizes']) {
    let rows = out.collections[coll];
    if (coll === 'Results') rows = rows.map(x => Object.assign(x, { eventName: ev.title, eventDate: ev.startDate, season: ev.season, isGuest: false, override: true },
      byId.get(x.memberId) ? { playerName: `${byId.get(x.memberId).lastName}, ${byId.get(x.memberId).firstName}` } : {}));
    // merge onto what is stored: a value the workbook does not give is left as it is, never blanked
    const merged = [];
    for (const x of rows) { const old = await wixData.get(coll, x._id, SA); merged.push(Object.assign(old || {}, x)); }
    let inserted = 0, updated = 0, errors = [];
    for (let i = 0; i < merged.length; i += 500) {
      const res = await wixData.bulkSave(coll, merged.slice(i, i + 500), SA);
      inserted += res.inserted; updated += res.updated; errors = errors.concat((res.errors || []).slice(0, 3).map(e => String(e.message || e)));
    }
    saved[coll] = { inserted, updated, errors: errors.length, sampleErrors: errors.slice(0, 3) };
  }
  await wixData.save('Imports', { _id: 'import-' + new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-'), organizationId: 'sterling-mga', title: fileName, date: new Date(),
    differences: r.unmatched.map(u => ({ kind: 'unmatched name', member: u.name, source: u.where, note: u.reason }))
      .concat(r.notImported.map(u => ({ kind: 'not imported', member: u.name, source: u.where, note: u.reason })))
      .concat(r.contradictions.map(u => ({ kind: 'contradiction', member: u.name || '', source: u.where, note: u.issue }))),
    status: 'complete', report: { eventId, notes: r.notes, matchedBy: r.matchedBy, saved } }, SA);
  return Object.assign(summary, { saved });
}

/** Preview one event's results workbook: what would be imported, and every unmatched name / contradiction. Saves nothing. */
export const previewEventWorkbook = webMethod(Permissions.Admin, async (urlOrName, eventId, agsFrom) => JSON.stringify(await runEventImport(urlOrName, { eventId, agsFrom, dryRun: true })));

/** Import one event's results workbook (newest revision). Unmatched names and contradictions are reported, not imported. */
export const importEventWorkbook = webMethod(Permissions.Admin, async (urlOrName, eventId, agsFrom) => JSON.stringify(await runEventImport(urlOrName, { eventId, agsFrom })));

/** Row counts per collection (check an import). */
export const importStatus = webMethod(Permissions.Admin, async () => {
  const out = {};
  for (const c of ORDER.concat(['Imports'])) out[c] = await wixData.query(c).count(SA);
  return JSON.stringify(out);
});

/** Set a roster member's login email and board role (board admins: Kevin, Kurt, Pete). */
export const setBoardMember = webMethod(Permissions.Admin, async (lastName, firstName, email, role) => {
  const r = await wixData.query('Members').eq('organizationId', 'sterling-mga').eq('lastName', lastName).find(SA);
  const m = r.items.find(x => !firstName || String(x.firstName).toLowerCase().startsWith(String(firstName).toLowerCase()));
  if (!m) return `No member ${lastName}, ${firstName}`;
  if (email) m.email = String(email).toLowerCase();
  if (role) m.role = role;
  await wixData.update('Members', m, SA);
  return `${m.lastName}, ${m.firstName} (${m._id}) email=${m.email || ''} role=${m.role}`;
});

/** Read-only: 2026 POY top 10 from the live Results collection, plus one player's line. */
export const poyCheck = webMethod(Permissions.Admin, async (lastName) => {
  let rows = [], r = await wixData.query('Results').eq('season', 2026).ne('isGuest', true).limit(1000).find(SA);
  rows = rows.concat(r.items); while (r.hasNext()) { r = await r.next(); rows = rows.concat(r.items); }
  const list = poyStandings(rows.map(x => ({ memberId: x.memberId, name: x.playerName, eventId: x.eventId, date: x.eventDate, points: x.points, money: x.prize })));
  const line = m => `${m.rankText} ${m.name} ${m.points}pts $${m.money} (${m.events} ev)`;
  return [list.length + ' players', ...list.slice(0, 10).map(line), '...', ...list.filter(m => m.name.startsWith(lastName || 'Squyres')).map(line)].join(' | ');
});

/**
 * Bylaws: recompute every member's MGA Competition Handicap from the stored eligible scores as of a date
 * (Tuesday of the tournament week). Last 5 eligible scores in 12 months, best 2 averaged minus 72; fewer than 5: lowest.
 * Returns how many changed versus the stored value.
 */
export const recalcHandicapsBylaws = webMethod(Permissions.Admin, async (asOfDate) => {
  const asOf = asOfDate ? new Date(asOfDate) : new Date();
  const all = async (q) => { let r = await q.limit(1000).find(SA), items = r.items; while (r.hasNext()) { r = await r.next(); items = items.concat(r.items); } return items; };
  const [scores, events, hcps] = await Promise.all([all(wixData.query('Scores')), all(wixData.query('Events')), all(wixData.query('Handicaps'))]);
  const evById = new Map(events.map(e => [e._id, e]));
  const dayDate = (ev, day) => { const d = new Date(ev.startDate); d.setDate(d.getDate() + (day || 1) - 1); return d; };
  // Kevin, Dec 6 2026 (backend/birdieMania.js): a 2027+ Birdie Mania score counts, moved to the White tee; older ones do not.
  const bmIds = events.filter(birdieManiaCounts).map(e => e._id);
  const [allTees, bmEntries] = bmIds.length ? await Promise.all([all(wixData.query('Tees')), all(wixData.query('Entries').hasSome('eventId', bmIds))]) : [[], []];
  const hBy = new Map(); for (const h of hcps) { if (!hBy.has(h.memberId)) hBy.set(h.memberId, []); hBy.get(h.memberId).push(h); }
  const enById = new Map(bmEntries.map(e => [e._id, e])), enByMem = new Map(bmEntries.filter(e => e.memberId).map(e => [e.eventId + '|' + e.memberId, e]));
  const byMember = new Map();
  // Kevin, Dec 7 2026: a round scored on this site has no adjustedGross; it counts too (backend/handicaps roundAdjustedGross).
  const courses = new Map((await all(wixData.query('Courses'))).map(c => [c._id, c]));
  for (const s of scores) {
    const ev = evById.get(s.eventId); if (!ev || !s.memberId) continue;
    const a = roundAdjustedGross(s, courses.get(ev.courseId || 'sterling')); if (!a) continue;
    const v = scoreForHandicap(ev, s, a.value, { tees: allTees, handicapRows: hBy.get(s.memberId) || [], entry: enById.get(s.entryId) || enByMem.get(s.eventId + '|' + s.memberId) || null });
    if (v.skip) continue;
    if (!byMember.has(s.memberId)) byMember.set(s.memberId, []);
    byMember.get(s.memberId).push({ date: dayDate(ev, s.day), adjustedGross: v.value, format: s.format || ev.format });
  }
  let changed = 0; const sample = [];
  for (const h of hcps) {
    const res = competitionHandicap(byMember.get(h.memberId) || [], { asOf });
    if (res.handicap !== (h.competitionHandicap ?? null)) {
      changed++; if (sample.length < 15) sample.push(`${h.memberId}: ${h.competitionHandicap ?? '—'} → ${res.handicap ?? '—'}`);
      h.workbookCompetitionHandicap = h.workbookCompetitionHandicap ?? h.competitionHandicap ?? null;
    }
    h.competitionHandicap = res.handicap; h.competitionScoresUsed = res.used.map(u => u.adjustedGross);
    h.competitionAsOf = asOf; h.competitionRule = 'bylaws: last 5 in 12 months, best 2; fewer than 5 = lowest';
  }
  for (let i = 0; i < hcps.length; i += 500) await wixData.bulkUpdate('Handicaps', hcps.slice(i, i + 500), SA);
  return JSON.stringify({ asOf, members: hcps.length, changed, sample });
});

/** Bylaws: a W/D or DQ (showed up, did not finish) still gets the participation points; a no-show gets none. */
export const applyWdParticipation = webMethod(Permissions.Admin, async () => {
  const r = await wixData.query('Results').hasSome('status', ['WD', 'DQ']).limit(1000).find(SA);
  const evs = new Map((await wixData.query('Events').limit(1000).find(SA)).items.map(e => [e._id, e]));
  const fixed = [];
  for (const x of r.items) {
    const ev = evs.get(x.eventId);
    if (!ev || !ev.countsForPOY || x.isGuest) continue;
    const part = ev.participationPoints || 2;
    if ((x.participationPoints || 0) >= part) continue;
    x.participationPoints = part; x.points = Math.round(((x.finishPoints || 0) + part) * 100) / 100;
    x.overrideNote = 'bylaws: W/D still gets participation points (workbook gave 0)';
    await wixData.update('Results', x, SA); fixed.push(`${x.playerName} (${ev.title} ${ev.season})`);
  }
  return JSON.stringify({ fixed });
});
