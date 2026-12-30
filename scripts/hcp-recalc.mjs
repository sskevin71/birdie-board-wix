// Repo-to-Wix: the /board "Recalculate MGA Tournament Handicaps" button, run from the repo (Kevin, Dec 15 2026: "Run it", after
// the plus-handicap check found Kurt Lilley's number on file still +1 from the Nov 14 recalculation, before .5 rounded away from
// zero; the scores give +2). Same rule and rounds as backend/mgaAdmin.web.js recalcHandicapsBylaws: one round per event day (its
// own date), adjusted gross on file or worked out (handicaps.js roundAdjustedGross), Birdie Mania rule (birdieMania.js), last 5
// eligible in 12 months, best 2 (fewer than 5: the lowest), minus 72, .5 away from zero.
// Run by scripts/data-sync.mjs for a data file { recalc: 'mga-tournament-handicaps', organizationId, asOf, until }, only until
// `until`. Writes only Handicaps rows whose number or scores used differ. Logs counts only (public repo), never names or numbers.
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const API = 'https://www.wixapis.com/wix-data/v2/items';
const RULE = 'bylaws: last 5 in 12 months, best 2; fewer than 5 = lowest';

/** The backend's pure modules, with their Wix import paths ('backend/x') pointed at the files, for node. */
export async function backend() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bbs-hcp-'));
  const load = (f) => { const s = fs.readFileSync(path.join(ROOT, 'src/backend', f + '.js'), 'utf8').replace(/from 'backend\/(\w+)'/g, (m, x) => "from '" + pathToFileURL(path.join(dir, x + '.mjs')).href + "'"); fs.writeFileSync(path.join(dir, f + '.mjs'), s); };
  load('handicaps'); load('birdieMania');
  const H = await import(pathToFileURL(path.join(dir, 'handicaps.mjs')).href);
  const B = await import(pathToFileURL(path.join(dir, 'birdieMania.mjs')).href);
  return { ...H, scoreForHandicap: B.scoreForHandicap, needsEntryTee: B.needsEntryTee };
}

const D = (x) => (x && x.$date ? new Date(x.$date) : x == null ? null : new Date(x));
const same = (a, b) => JSON.stringify(a == null ? null : a) === JSON.stringify(b == null ? null : b);

/** Pure plan: live = { scores, events, hcps, courses, tees, bmEntries }. Returns [{ id, set }] for rows that change. */
export function planRecalc(live, asOf, F) {
  const evById = new Map(live.events.map(e => [e._id, { ...e, startDate: D(e.startDate) }]));
  const hBy = new Map(); for (const h of live.hcps) { if (!hBy.has(h.memberId)) hBy.set(h.memberId, []); hBy.get(h.memberId).push({ ...h, asOf: D(h.asOf) }); }
  const enById = new Map(live.bmEntries.map(e => [e._id, e])), enByMem = new Map(live.bmEntries.filter(e => e.memberId).map(e => [e.eventId + '|' + e.memberId, e]));
  const courses = new Map(live.courses.map(c => [c._id, c]));
  const byMember = new Map();
  for (const s of live.scores) {
    const ev = evById.get(s.eventId); if (!ev || !s.memberId) continue;
    const a = F.roundAdjustedGross(s, courses.get(ev.courseId || 'sterling')); if (!a) continue;
    const v = F.scoreForHandicap(ev, s, a.value, { tees: live.tees, handicapRows: hBy.get(s.memberId) || [], entry: enById.get(s.entryId) || enByMem.get(s.eventId + '|' + s.memberId) || null, chosenTee: live.teeOf ? live.teeOf.get(s.memberId) : null });
    if (v.skip) continue;
    if (!byMember.has(s.memberId)) byMember.set(s.memberId, []);
    byMember.get(s.memberId).push({ date: F.roundDate(ev.startDate, s.day), adjustedGross: v.value, format: s.format || ev.format });
  }
  const out = [];
  for (const h of live.hcps) {
    const res = F.competitionHandicap(byMember.get(h.memberId) || [], { asOf });
    const used = res.used.map(u => u.adjustedGross), was = h.competitionHandicap ?? null;
    if (res.handicap === was && same(used, h.competitionScoresUsed || [])) continue;
    const set = { competitionHandicap: res.handicap, competitionScoresUsed: used, competitionAsOf: { $date: asOf.toISOString() }, competitionRule: RULE };
    if (res.handicap !== was && h.workbookCompetitionHandicap == null && was != null) set.workbookCompetitionHandicap = was;
    out.push({ id: h._id, memberId: h.memberId, was, now: res.handicap, set });
  }
  return out;
}

export async function runRecalc({ json, req, dry, now, tag }) {
  const lines = []; let done = 0, failed = 0;
  const end = json && json.until ? new Date(json.until) : null;
  if (!end || isNaN(end) || (now || new Date()) >= end) { lines.push('same ' + tag + ': ' + (end && !isNaN(end) ? 'recalc ended ' + end.toISOString().slice(0, 10) : 'recalc needs an until date') + ': left alone'); return { lines, done, failed }; }
  const asOf = new Date(json.asOf || now || new Date());
  const org = json.organizationId || 'sterling-mga';
  const query = async (coll, filter) => {
    const out = []; let offset = 0;
    for (;;) {
      const r = await req('POST', API + '/query', { dataCollectionId: coll, query: { filter: filter || {}, paging: { limit: 1000, offset } }, consistentRead: true });
      const items = ((r && r.dataItems) || []).map(i => i.data);
      out.push(...items); if (items.length < 1000) break; offset += 1000;
    }
    return out;
  };
  let live;
  try {
    const F = await backend();
    const [scores, events, hcps, courses, tees, members] = await Promise.all([query('Scores'), query('Events'), query('Handicaps'), query('Courses'), query('Tees'), query('Members', { organizationId: { $eq: org } })]);
    const mine = new Set(members.map(m => m._id));
    const bmIds = events.filter(e => F.needsEntryTee({ ...e, startDate: D(e.startDate) })).map(e => e._id);
    const bmEntries = bmIds.length ? await query('Entries', { eventId: { $in: bmIds } }) : [];
    live = { scores, events, hcps: hcps.filter(h => mine.has(h.memberId)), courses, tees, bmEntries, teeOf: new Map(members.map(m => [m._id, m.chosenTee])) };
    const plan = planRecalc(live, asOf, F);
    lines.push('note ' + tag + ': ' + live.hcps.length + ' Handicaps rows read, ' + plan.length + ' to change (' + new Set(plan.map(p => p.memberId)).size + ' members)');
    if (dry) { lines.push('would update ' + tag + ': Handicaps ' + plan.length + ' rows (competitionHandicap, competitionScoresUsed, competitionAsOf, competitionRule)'); return { lines, done, failed }; }
    for (const p of plan) {
      const body = { dataCollectionId: 'Handicaps', patch: { dataItemId: p.id, fieldModifications: Object.keys(p.set).map(k => ({ fieldPath: k, action: 'SET_FIELD', setFieldOptions: { value: p.set[k] } })) } };
      try { await req('PATCH', API + '/' + encodeURIComponent(p.id), body); done++; } catch (e) { failed++; if (failed <= 3) lines.push('FAIL ' + tag + ': a Handicaps row (' + String(e.message || e).slice(0, 100) + ')'); }
    }
    lines.push('updated ' + tag + ': Handicaps ' + done + ' rows' + (failed ? ', ' + failed + ' failed' : ''));
  } catch (e) { failed++; lines.push('FAIL ' + tag + ': could not read the live rows (' + String(e.message || e).slice(0, 120) + ')'); }
  return { lines, done, failed };
}
