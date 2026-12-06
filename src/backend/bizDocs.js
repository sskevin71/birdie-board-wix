// Birdie Board Solutions — Sterling queue S-004 (Dec 5 2026), documents part of MGA Business.
// The board files documents (monthly statements, meeting agendas, meeting minutes, other papers) as MoneyBook rows of
// kind 'bizdoc'. Each has a "Show to members" switch that starts OFF; members get only rows switched on and not taken
// down. A document is an uploaded file, an https link, or a link to a Minutes row (its final minutes are shown).
// Pure helpers (no Wix imports) so tests/local/biz-docs.mjs can run them in node.
export const BIZ_KIND = 'bizdoc';
export const BIZ_SECTIONS = [
  { key: 'statement', label: 'Monthly statements', area: 'money' },
  { key: 'agenda', label: 'Meeting agendas', area: 'minutes' },
  { key: 'minutes', label: 'Meeting minutes', area: 'minutes' },
  { key: 'other', label: 'Other documents', area: 'minutes' }
];
const SEC = Object.fromEntries(BIZ_SECTIONS.map(s => [s.key, s]));
/** Which board area may file or switch a document of this section (statements: money; the rest: minutes). */
export function bizArea(section) { return (SEC[section] || SEC.other).area; }
export function bizSection(section) { return SEC[section] ? section : 'other'; }
/** YYYY-MM-DD (or a Date) → { date: 'YYYY-MM-DD', year }; anything else → null. */
export function bizDate(v) {
  if (v instanceof Date && !isNaN(v)) v = v.toISOString().slice(0, 10);
  const s = String(v || '').slice(0, 10);
  if (!/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(s)) return null;
  return { date: s, year: Number(s.slice(0, 4)) };
}
/** Check and tidy what the board typed. Throws a plain-words error. */
export function cleanBizDoc(d) {
  d = d || {};
  const section = bizSection(String(d.section || ''));
  const title = String(d.title || '').trim().slice(0, 140);
  if (!title) throw new Error('Give the document a title.');
  const dt = bizDate(d.date);
  if (!dt) throw new Error('Pick the date of the document.');
  const fileUrl = String(d.fileUrl || '').trim(), url = String(d.url || '').trim(), minutesId = String(d.minutesId || '').trim();
  if (fileUrl && !/^wix:(document|image|video|audio):\/\//.test(fileUrl)) throw new Error('Upload the file again.');
  if (url && !/^https:\/\/\S+$/i.test(url)) throw new Error('A link must start with https://');
  if (!fileUrl && !url && !minutesId) throw new Error(section === 'minutes' ? 'Choose a file, paste a link or pick a meeting.' : 'Choose a file or paste a link.');
  return { section, title, date: dt.date, year: dt.year, fileUrl: fileUrl.slice(0, 600), fileName: String(d.fileName || '').slice(0, 160),
    url: url.slice(0, 600), minutesId: minutesId.slice(0, 80), note: String(d.note || '').trim().slice(0, 300) };
}
/** The final minutes part of a Minutes row's notes (what boardMeetingFinal writes), or ''. */
export function finalMinutesText(notes) {
  const s = String(notes || ''), i = s.indexOf('=== FINAL MINUTES');
  if (i < 0) return '';
  const j = s.indexOf('\n', i);
  return (j < 0 ? '' : s.slice(j + 1)).trim();
}
/** Rows members may see: switched on, not taken down, of this group. Newest date first. */
export function shownBizDocs(rows, orgId) {
  return (rows || []).filter(r => r && r.kind === BIZ_KIND && r.organizationId === orgId && r.show === true && !r.removed)
    .sort((a, b) => (String(b.date) > String(a.date) ? 1 : String(b.date) < String(a.date) ? -1 : 0));
}
/** Members' view: sections in order, each with its years newest first. `open(row)` gives { url } or { text } for a row (or null to leave it out). */
export function membersBizView(rows, open) {
  const out = [];
  for (const s of BIZ_SECTIONS) {
    const docs = [];
    for (const r of rows.filter(x => bizSection(x.section) === s.key)) {
      const o = open(r); if (!o || (!o.url && !o.text)) continue;
      docs.push({ id: r._id, title: r.title, date: r.date, year: r.year, note: r.note || '', url: o.url || '', text: o.text || '', fileName: r.fileName || '' });
    }
    if (!docs.length) continue;
    const years = [];
    for (const d of docs) { let y = years.find(x => x.year === d.year); if (!y) { y = { year: d.year, docs: [] }; years.push(y); } y.docs.push(d); }
    years.sort((a, b) => b.year - a.year);
    out.push({ key: s.key, label: s.label, count: docs.length, years });
  }
  return out;
}
