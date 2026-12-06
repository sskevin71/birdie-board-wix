// Client brand for a page's top (Sterling queue S-002 for "sterling-…" clubs; SBS queue SBS-001, Kevin Dec 6 2026, for
// Signature Brand Strategies and the HFD Golf Classic). Pure: the caller passes a getter for Organizations rows.
// Answers only the club / client ids below, and only title, logo address and two colours (plus the id).
export const CLIENT_BRANDS = ['signature-brand-strategies', 'hfd-golf-classic'];

export const brandImg = (u) => { const s = String(u || '').trim(); if (/^https:\/\//i.test(s)) return s; const m = /^wix:image:\/\/v1\/([^/#?]+)/.exec(s); return m ? 'https://static.wixstatic.com/media/' + m[1] : ''; };
const col = (c) => { const s = String(c || '').trim(); return /^#[0-9a-fA-F]{6}$/.test(s) ? s : null; };

/** getOrg(id) -> Organizations row or null. Sterling clubs: as before (S-002). SBS-001 clients: only when the row (or the
 *  client it is run by, one step) has a logo; no logo = null, so the page keeps today's look. */
export async function brandFor(orgId, getOrg, hop = 0) {
  const id = String(orgId || '').trim().toLowerCase();
  const sterling = /^sterling-[a-z0-9-]{1,40}$/.test(id);
  if (!sterling && !CLIENT_BRANDS.includes(id)) return null;
  const org = await Promise.resolve(getOrg(id)).catch(() => null);
  if (!org) return null;
  if (sterling) return { id, title: String(org.title || ''), logoUrl: brandImg(org.logoUrl) || null, primaryColor: org.primaryColor || null, accentColor: org.accentColor || null };
  const logo = brandImg(org.logoUrl || org.logo);
  if (!logo) {
    const rb = String((org.settings && org.settings.runBy) || '').trim().toLowerCase();
    return (hop === 0 && rb && rb !== id && CLIENT_BRANDS.includes(rb)) ? brandFor(rb, getOrg, 1) : null;
  }
  return { id, title: String(org.title || ''), logoUrl: logo, primaryColor: col(org.primaryColor), accentColor: col(org.accentColor) };
}

/** Brand of the client that owns an event (SBS-001: the HFD live board on /scorecards). Sterling and other clubs: null
 *  (their scorecards pages are unchanged). getEvent(id) -> Events row or null. */
export async function eventBrandFor(eventId, getEvent, getOrg) {
  const e = String(eventId || '').trim().slice(0, 100);
  if (!e) return null;
  const ev = await Promise.resolve(getEvent(e)).catch(() => null);
  const oid = ev && String(ev.organizationId || '').toLowerCase();
  if (!oid || !CLIENT_BRANDS.includes(oid)) return null;
  return brandFor(oid, getOrg);
}
