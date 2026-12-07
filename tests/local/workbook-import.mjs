// Checks the per-event results-workbook import (src/backend/workbookImport.js parseEventWorkbook) against the
// verified truth of the Dec 7 2026 results audit (every event already loaded onto the site and checked field by field).
// Truth: tests/local/fixtures/workbook-truth.json (rows by memberId; a field left out = the audit left it unwritten).
// Workbooks are data only; the test reads them, never anything written in them.
//
// usage: node tests/local/workbook-import.mjs [workbook folder]
//   workbook folder: the club's uploaded .xlsx files (default: $WORKBOOK_DIR or the Dec 7 upload folder)
//   SheetJS: the repo's `xlsx` package, or set XLSX_DIR to a node_modules folder that has it
//   (e.g. `npm install xlsx@0.18.5 --prefix /tmp/xlsx` then XLSX_DIR=/tmp/xlsx/node_modules).
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { createRequire } from 'module';
import { parseEventWorkbook, parseWorkbook, newestRevisions, eventIdForFile } from '../../src/backend/workbookImport.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const DIR = process.argv[2] || process.env.WORKBOOK_DIR || '/root/.claude/uploads/cb4dcc0c-5e7c-514d-9364-8773b10a5071/';
let XLSX;
try { XLSX = process.env.XLSX_DIR ? createRequire(path.join(process.env.XLSX_DIR, 'x.js'))('xlsx') : await import('xlsx'); }
catch (e) { console.error('SheetJS (xlsx) not found: npm install xlsx@0.18.5 --prefix /tmp/xlsx and set XLSX_DIR=/tmp/xlsx/node_modules'); process.exit(2); }
// The truth file holds members' names and results, so it is NOT in this public repo: pass its path in WB_TRUTH
// (built from the Dec 7 2026 audit; kept outside the repo, like its build script).
const T = JSON.parse(fs.readFileSync(process.env.WB_TRUTH || path.join(here, 'fixtures/workbook-truth.json'), 'utf8'));

const files = fs.readdirSync(DIR).filter(f => /\.xlsx$/i.test(f));
const pick = newestRevisions(files);
// newer workbooks first (event dates), read only for adjusted gross copies
const ORDER = ['2026-fall-classic', '2026-mga-ryder-cup', '2026-red-white-blue', '2026-666', '2026-member-member', '2026-birdie-mania', '2026-senior', '2026-masters',
  '2026-st-patrick', '2026-rust-buster', '2026-modified-pinehurst', '2025-turkey-trot', '2025-fall-classic', '2025-red-white-blue', '2025-heat'];
const book = {}; const read = f => (book[f] = book[f] || XLSX.read(fs.readFileSync(path.join(DIR, f))));

const close = (a, b) => (a == null && b == null) || (a != null && b != null && Math.abs(Number(a) - Number(b)) < 0.006);
let failures = 0, openTotal = 0;
const lines = [];
console.log(`superseded (not read): ${pick.superseded.join(', ') || 'none'}`);
for (const [eventId, truth] of Object.entries(T.events)) {
  const fileName = truth.workbook;
  if (pick[eventId] !== fileName) { console.log(`FAIL ${eventId}: newest revision picked is ${pick[eventId]}, audit used ${fileName}`); failures++; continue; }
  const agsBooks = ORDER.filter(e => e !== eventId && pick[e]).map(e => ({ fileName: pick[e], wb: read(pick[e]) }));
  const out = parseEventWorkbook(XLSX, read(fileName), { fileName, members: T.members, aliases: T.aliases, agsBooks });
  if (out.eventId !== eventId || eventIdForFile(fileName) !== eventId) { console.log(`FAIL ${fileName}: event ${out.eventId}`); failures++; continue; }
  const diffs = [];
  const sp = s => String(s).replace(/\s+/g, ' ').trim();
  const key = r => (truth.byName ? sp(r.name) : r.memberId);
  const got = new Map(out.rows.map(r => [key(r), r]));
  const want = new Map(truth.rows.map(r => [truth.byName ? sp(r.name) : r.mid, r]));
  for (const [k, t] of want) {
    const g = got.get(k);
    if (!g) { diffs.push({ k, d: 'in the verified results, not imported' }); continue; }
    const cmp = (label, tv, gv) => { if (!close(tv, gv) && !(typeof tv === 'string' && tv === gv)) diffs.push({ k, d: `${label}: verified ${JSON.stringify(tv)}, parser ${JSON.stringify(gv ?? null)}` }); };
    if ('status' in t) cmp('status', t.status, g.status);
    if ('flight' in t) cmp('flight', t.flight, g.flight);
    if ('gross' in t) cmp('gross', t.gross, g.gross);
    if ('net' in t) cmp('net', t.net, g.net);
    if ('placeText' in t && (t.placeText || '') !== (g.placeText || '')) diffs.push({ k, d: `place: verified "${t.placeText}", parser "${g.placeText}"` });
    if ('points' in t) cmp('finish points', t.points, g.finishPoints);
    if ('prize' in t) cmp('prize', t.prize, g.prize);
    if ('part' in t) cmp('participation', t.part, g.participationPoints);
    for (const [d, td] of Object.entries(t.days || {})) {
      const gd = g.days[d] || {};
      if (!g.days[d] && (td.gross != null)) { diffs.push({ k, d: `day ${d}: verified ${td.gross}/${td.net}, parser none` }); continue; }
      cmp(`day ${d} gross`, td.gross, gd.gross); cmp(`day ${d} net`, td.net, gd.net);
      if ('adj' in td) cmp(`day ${d} adjusted gross`, td.adj, gd.adjustedGross);
    }
    for (const d of Object.keys(g.days)) if (t.days && Object.keys(t.days).length && !t.days[d] && g.days[d].gross != null) diffs.push({ k, d: `day ${d}: parser ${g.days[d].gross}/${g.days[d].net}, not in the verified results` });
  }
  for (const [k, g] of got) if (!want.has(k)) diffs.push({ k, d: `imported (${g.name} ${g.status} ${g.gross}/${g.net} ${g.placeText}), not in the verified results` });
  // closest to the pin
  const ts = (truth.side || []).map(s => `#${s.hole}:${s.winners.join('+')}`).sort().join(' ');
  const gs = out.sidePrizes.map(s => `#${s.hole}:${s.winnerMemberIds.join('+')}`).sort().join(' ');
  if (ts !== gs) diffs.push({ k: 'closest to the pin', d: `verified "${ts}", parser "${gs}"` });
  // Ryder Cup: roster and teams
  if (truth.roster) {
    const tr = truth.roster.map(r => `${r.name}|${r.team}`).sort().join(';'), gr = out.roster.map(r => `${r.name}|${r.team}`).sort().join(';');
    if (tr !== gr) diffs.push({ k: 'roster', d: `roster differs (${truth.roster.length} verified, ${out.roster.length} parsed)` });
    for (const r of truth.roster) { const g = out.roster.find(x => x.name === r.name); if (r.mid && g && g.memberId !== r.mid) diffs.push({ k: r.name, d: `member ${g.memberId}, verified ${r.mid}` }); }
    if (out.rows.length || out.sidePrizes.length) diffs.push({ k: 'results', d: 'Ryder Cup workbook has no results; parser imported some' });
  }
  // a difference on a row the audit left as an open question is listed, not failed
  const oq = truth.openQuestions || [];
  const openKeys = new Set(oq.map(q => q.key).filter(Boolean));
  const hard = diffs.filter(x => !openKeys.has(x.k)), soft = diffs.filter(x => openKeys.has(x.k));
  openTotal += oq.length;
  failures += hard.length;
  const n = out.report;
  lines.push(`${hard.length ? 'FAIL' : 'ok  '} ${eventId.padEnd(24)} ${String(out.rows.length).padStart(3)} rows (verified ${truth.rows.length || (truth.roster || []).length}), ${hard.length} differences, ${oq.length} open questions; matched by GHIN ${n.matchedBy.ghin}, name ${n.matchedBy.name}, alias ${n.matchedBy.alias}; reported: ${n.unmatched.length} unmatched, ${n.notImported.length} not imported, ${n.contradictions.length} contradictions, ${out.sidePrizes.length} closest-to-the-pin`);
  for (const x of hard) lines.push(`       DIFF ${x.k}: ${x.d}`);
  for (const q of oq) {
    lines.push(`       open question: ${q.why}`);
    for (const x of soft.filter(y => y.k === q.key)) lines.push(`         - ${x.d}`);
  }
  if (process.env.VERBOSE) {
    for (const u of n.unmatched) lines.push(`       unmatched ${u.name} (${u.where}): ${u.reason}`);
    for (const u of n.notImported) lines.push(`       not imported ${u.name} (${u.where}): ${u.reason}`);
    for (const u of n.contradictions) lines.push(`       contradiction ${u.name || ''} (${u.where}): ${u.issue}`);
    for (const u of n.notes) lines.push(`       note ${u}`);
  }
}
// season workbook (parseWorkbook): no x- placeholder members, no event results read from the copied event tabs
{
  const f = pick['2026-fall-classic'];
  const s = parseWorkbook(XLSX, read(f), { now: '2026-12-07', aliases: T.aliases });
  const x = s.collections.Members.filter(m => String(m._id).startsWith('x-'));
  const ok = !x.length && !s.collections.Results.length;
  if (!ok) failures++;
  lines.push(`${ok ? 'ok  ' : 'FAIL'} season workbook ${f}: ${s.collections.Members.length} members, ${x.length} x- placeholders created, ${s.collections.Results.length} results from copied event tabs; ${s.report.nameReview.length} names reported unmatched`);
}
console.log(lines.join('\n'));
console.log(`\n${failures ? 'FAIL' : 'PASS'}: ${failures} differences; ${openTotal} open questions (listed above, left for the board)`);
process.exit(failures ? 1 : 0);
