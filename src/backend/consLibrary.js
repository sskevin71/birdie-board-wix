// DESK-004 step 1a (Dec 7 2026, SBS queue): the consultants-only Library on the live site (pure rules; no Wix imports).
// Rows live in the CMS collection ConsultantLibrary, one row a club / course / tournament / sponsor / person:
//   { consultancyId, kind, name, city, state, data: { ...the desk's own lib fields for that kind } }
// Who may read: Kevin (the owner) and a consultant of that consultancy only. Everyone else gets an error, never an empty list.
// The collection is filled in step 1b (waits on Kevin, K-SBS-9); until then the screen says the Library is being moved.
// Library rows and their contacts never go in this repo: tests use made-up rows only.

export const LIB_KINDS = ['club', 'course', 'tournament', 'sponsor', 'person'];
// Tabs as the desk has them (LIB_TABS): courses and clubs share a tab.
export const LIB_TABS = [['clubs', 'Courses & clubs', ['club', 'course']], ['people', 'Coordinators & staff', ['person']], ['events', 'Tournaments', ['tournament']], ['sponsors', 'Sponsors & donors', ['sponsor']]];
const MAX_ROWS = 300;

/** Throws unless the viewer may read this consultancy's Library. v: { loggedIn, owner, consultancyId }. */
export function libraryAccess(v, orgId, isConsultancy) {
  if (!v || !v.loggedIn) throw new Error('Please log in.');
  if (!isConsultancy) throw new Error('The Library belongs to a consulting company.');
  if (v.owner) return true;
  if (v.consultancyId && String(v.consultancyId) === String(orgId || '')) return true;
  throw new Error('The Library is for this company\'s consultants only.');
}

const norm = s => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const tabOf = kind => (LIB_TABS.find(t => t[2].includes(kind)) || [])[0] || '';
/** One row as the screen gets it (only the fields the desk's Library shows; nothing else on the CMS row). */
function shape(r) {
  const d = (r && typeof r.data === 'object' && r.data) ? r.data : {};
  return { id: String(r._id || ''), kind: String(r.kind || ''), tab: tabOf(r.kind), name: String(r.name || d.n || ''), city: String(r.city || d.c || ''), state: String(r.state || d.s || ''), data: d };
}
function hay(x) { const d = x.data || {}; return norm([x.name, x.city, x.state, d.m, d.ac, d.t, d.org, d.ev, d.g, d.crs, d.ben, d.ty, d.fmt, d.ind, d.evs, d.tier, (d.cs || []).map(c => c && c.n).join(' '), (d.sp || []).join(' ')].join(' ')); }
export function hasContact(x) { const d = x.data || {}; if (x.kind === 'sponsor') return !!d.route && !/to confirm/i.test(d.route); return !!(d.e || d.p || d.ph); }

/** The screen's answer: counts per tab (after search and filters), the open tab's rows (up to 300), filter choices. */
export function libraryAnswer(rows, opts) {
  const o = opts || {}, q = norm(o.q).trim(), tab = LIB_TABS.some(t => t[0] === o.tab) ? o.tab : 'clubs';
  const all = (Array.isArray(rows) ? rows : []).filter(r => r && LIB_KINDS.includes(r.kind)).map(shape);
  const pass = x => (!q || hay(x).includes(q)) && (!o.contact || hasContact(x))
    && (!o.type || x.kind !== 'tournament' || norm((x.data || {}).ty) === norm(o.type))
    && (!o.ind || x.kind !== 'sponsor' || (x.data || {}).ind === o.ind);
  const hit = all.filter(pass);
  const counts = {}; LIB_TABS.forEach(t => { counts[t[0]] = hit.filter(x => x.tab === t[0]).length; });
  const list = hit.filter(x => x.tab === tab).sort((a, b) => a.name.localeCompare(b.name));
  const uniq = a => Array.from(new Set(a.filter(Boolean).map(String))).sort();
  return {
    ok: true, empty: all.length === 0, total: all.length, tab, counts,
    rows: list.slice(0, MAX_ROWS), more: Math.max(0, list.length - MAX_ROWS),
    types: uniq(all.filter(x => x.kind === 'tournament').map(x => (x.data || {}).ty)),
    industries: uniq(all.filter(x => x.kind === 'sponsor').map(x => (x.data || {}).ind))
  };
}
