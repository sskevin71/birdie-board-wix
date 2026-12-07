// Birdie Board Solutions — sponsor tracking (Dec 1 list B113). Pure helpers (no Wix imports) so
// tests/local/sponsor-stats.mjs can run them in node.
// How it counts (real counts only, nothing made up):
//   - A page that shows a sponsor's logo or name sends, once per page load and placement, one small batch:
//     { eventId, viewer, placement, items: [{ sponsor, views, clicks }] }. `viewer` is a random id the browser keeps
//     (no name, email or member id), so "unique viewers" counts browsers, not people.
//   - The server keeps each batch as its own row (insert only, so two people at once never overwrite each other).
//   - The organizer screen and the sponsor report add the rows up per sponsor and placement.

export const PLACEMENTS = ['hole', 'leaderboard', 'tv', 'result', 'web'];
export const PLACEMENT_NAMES = { hole: 'Hole sign', leaderboard: 'Leaderboard', tv: 'Clubhouse TV', result: 'Result card', web: 'Event web page' };

const s = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
const n0 = (v, max) => { const x = Math.floor(Number(v)); return Number.isFinite(x) && x > 0 ? Math.min(x, max) : 0; };

/** Sponsor key: the company name as the organizer typed it, case and spacing ignored. */
export const sponsorKey = (name) => s(name, 160).toLowerCase().replace(/\s+/g, ' ');

/**
 * One batch from a browser, checked and trimmed: a known placement, a viewer id of 8-64 safe characters,
 * at most 60 sponsors, at most 500 views and 50 clicks per sponsor per batch (a page left open on a TV sends
 * a new batch every few minutes, so no single batch is large). Returns null when nothing is worth keeping.
 */
export function cleanBatch(b) {
  const x = b || {};
  const eventId = s(x.eventId, 100), viewer = s(x.viewer, 64), placement = s(x.placement, 20);
  if (!eventId || !/^[A-Za-z0-9_-]{8,64}$/.test(viewer) || !PLACEMENTS.includes(placement)) return null;
  const seen = new Map();
  for (const it of Array.isArray(x.items) ? x.items.slice(0, 60) : []) {
    const name = s(it && it.sponsor, 160); const k = sponsorKey(name);
    if (!k) continue;
    const views = n0(it.views, 500), clicks = n0(it.clicks, 50);
    if (!views && !clicks) continue;
    const o = seen.get(k) || { sponsor: name, views: 0, clicks: 0 };
    o.views = Math.min(o.views + views, 500); o.clicks = Math.min(o.clicks + clicks, 50);
    seen.set(k, o);
  }
  const items = [...seen.values()];
  return items.length ? { eventId, viewer, placement, items } : null;
}

/**
 * Adds up batch rows for one event. `sponsors` is the event's own list ([{ company, level, logoUrl }]) so a
 * sponsor with no views yet still shows with zeros, and a name-only sponsor (no logo) is counted the same way.
 * Rows naming a sponsor that is not (or no longer) on the list are kept under their own name.
 * Returns { sponsors: [{ sponsor, level, hasLogo, total: {views, viewers, clicks}, by: { placement: {views, viewers, clicks} } }],
 *           totals: {views, viewers, clicks}, placements: [placements that have any count] }.
 */
export function sponsorStats(rows, sponsors) {
  const list = new Map();
  for (const sp of sponsors || []) {
    const k = sponsorKey(sp && sp.company);
    if (k && !list.has(k)) list.set(k, { sponsor: s(sp.company, 160), level: s(sp.level, 60), hasLogo: !!(sp && sp.logoUrl), acc: {} });
  }
  const allViewers = new Set();
  for (const r of rows || []) {
    const b = cleanBatch(r);
    if (!b) continue;
    for (const it of b.items) {
      const k = sponsorKey(it.sponsor);
      if (!list.has(k)) list.set(k, { sponsor: it.sponsor, level: '', hasLogo: false, acc: {} });
      const a = list.get(k).acc;
      const p = a[b.placement] || (a[b.placement] = { views: 0, clicks: 0, viewers: new Set() });
      p.views += it.views; p.clicks += it.clicks; if (it.views) { p.viewers.add(b.viewer); allViewers.add(b.viewer); }
    }
  }
  const used = new Set();
  const totals = { views: 0, viewers: allViewers.size, clicks: 0 };
  const out = [...list.values()].map(e => {
    const by = {}; const all = new Set(); let views = 0, clicks = 0;
    for (const pl of PLACEMENTS) {
      const p = e.acc[pl];
      if (!p) continue;
      used.add(pl);
      by[pl] = { views: p.views, viewers: p.viewers.size, clicks: p.clicks };
      views += p.views; clicks += p.clicks; p.viewers.forEach(v => all.add(v));
    }
    totals.views += views; totals.clicks += clicks;
    return { sponsor: e.sponsor, level: e.level, hasLogo: e.hasLogo, total: { views, viewers: all.size, clicks }, by };
  });
  out.sort((a, b) => b.total.views - a.total.views || a.sponsor.localeCompare(b.sponsor));
  return { sponsors: out, totals, placements: PLACEMENTS.filter(p => used.has(p)) };
}

/**
 * The post-event sponsor report for one sponsor (or every sponsor when `only` is empty): plain lines for a printed
 * page. Event name, date and field size come from the event; numbers only from sponsorStats. Never a price.
 */
export function sponsorReport(stats, event, only) {
  const ev = event || {};
  const k = sponsorKey(only);
  const pick = (stats && stats.sponsors || []).filter(x => !k || sponsorKey(x.sponsor) === k);
  return pick.map(x => ({
    sponsor: x.sponsor,
    level: x.level,
    event: s(ev.title, 160),
    date: s(ev.date, 40),
    field: n0(ev.field, 100000) || null,
    lines: PLACEMENTS.filter(p => x.by[p]).map(p => ({ placement: PLACEMENT_NAMES[p], views: x.by[p].views, viewers: x.by[p].viewers, clicks: x.by[p].clicks })),
    total: x.total,
    note: x.total.views ? '' : 'No views counted yet for this sponsor.'
  }));
}

// B113 piece 2 (run 0236 Dec 7 2026): storing a batch. One browser (viewer id) may send at most RATE_MAX batches for one
// event in RATE_MINUTES (a page sends one per load and placement, and a TV every few minutes), so a script cannot flood it.
export const RATE_MINUTES = 10, RATE_MAX = 12;
export const rateOk = (recentFromThisViewer) => Number(recentFromThisViewer) < RATE_MAX;
/** The row kept in the SponsorViews collection (insert only; backend-only permissions) for a cleaned batch. */
export function viewRow(batch, now) {
  return { eventId: batch.eventId, viewer: batch.viewer, placement: batch.placement,
    items: batch.items.map(i => ({ sponsor: i.sponsor, views: i.views, clicks: i.clicks })), at: now instanceof Date ? now : new Date() };
}
