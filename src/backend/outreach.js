// DESK-004 step 2, second half (Dec 9 2026, SBS queue): the desk's sponsor outreach list on the live site (pure rules; no Wix imports).
// A consultant picks a sponsor in the Library (ConsultantLibrary, kind 'sponsor') and adds it to one client's outreach
// list: a draft line kept on that client's Organizations row (settings.consultOutreach), shown only on her desk's client
// screen. Same line as the desk's own useSponsor(): name, industry, contact route, where it was seen, source, status
// 'Draft · not contacted'. Nothing is ever sent from it. Library rows never go in this repo: tests use made-up rows only.

export const OUTREACH_MAX = 200;
export const OUTREACH_STATUS = 'Draft · not contacted';
const clip = (s, n) => String(s == null ? '' : s).slice(0, n);

/** The draft line for one Library sponsor row ({ _id, kind, name, data }). Throws for anything that is not a sponsor. */
export function outreachLine(row, now) {
  if (!row || row.kind !== 'sponsor' || !row._id) throw new Error('Only a sponsor from the Library can go on the outreach list.');
  const d = row.data && typeof row.data === 'object' ? row.data : {};
  const src = [].concat(d.src || []).filter(u => /^https:\/\//i.test(String(u))).slice(0, 3).map(u => clip(u, 300));
  return {
    libId: clip(row._id, 200), name: clip(row.name || d.n, 160), ind: clip(d.ind, 80), route: clip(d.route, 300),
    seen: [d.tier, d.evs].filter(Boolean).map(x => clip(x, 160)).join(' · '), src,
    status: OUTREACH_STATUS, addedAt: new Date(now || Date.now()).toISOString()
  };
}

/** A saved list cleaned for the screen (bad entries dropped, newest last as the desk keeps it). */
export function outreachList(saved) {
  return (Array.isArray(saved) ? saved : []).filter(o => o && o.libId && o.name).slice(0, OUTREACH_MAX).map(o => ({
    libId: clip(o.libId, 200), name: clip(o.name, 160), ind: clip(o.ind, 80), route: clip(o.route, 300), seen: clip(o.seen, 340),
    src: (Array.isArray(o.src) ? o.src : []).filter(u => /^https:\/\//i.test(String(u))).slice(0, 3).map(u => clip(u, 300)),
    status: clip(o.status || OUTREACH_STATUS, 60), addedAt: clip(o.addedAt, 40), by: clip(o.by, 80)
  }));
}

/** Add (or refresh) a line: the same sponsor is never listed twice. */
export function outreachAdd(saved, line, by) {
  const list = outreachList(saved).filter(o => o.libId !== line.libId);
  if (list.length >= OUTREACH_MAX) throw new Error('The outreach list is full (' + OUTREACH_MAX + '). Remove some first.');
  list.push({ ...line, by: clip(by, 80) });
  return list;
}

/** Take one line off. */
export function outreachRemove(saved, libId) {
  return outreachList(saved).filter(o => o.libId !== String(libId || ''));
}
