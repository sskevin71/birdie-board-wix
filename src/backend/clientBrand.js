// Client brand for a page's top (Sterling queue S-002 for "sterling-…" clubs; SBS queue SBS-001, Kevin Dec 6 2026, for
// Signature Brand Strategies and the HFD Golf Classic). Pure: the caller passes a getter for Organizations rows.
// Answers only the club / client ids below, and only title, logo address and two colours (plus the id).
export const CLIENT_BRANDS = ['signature-brand-strategies', 'hfd-golf-classic', 'le-triomphe'];
// LT-001 (Kevin, Dec 6 2026): Le Triomphe's brand out front. The Organizations row wins field by field; any field it leaves empty
// comes from this repo default (the club's arch mark from the old page, served by /_functions/ltLogo, and its green and gold).
// A real logo file from the club replaces the default once it is on the row's logoUrl.
export const BRAND_DEFAULTS = {
  'le-triomphe': { title: 'Le Triomphe Golf & Country Club', logoUrl: 'https://www.birdieboardsolutions.com/_functions/ltLogo', primaryColor: '#002B1D', accentColor: '#A9A277', club: true },
};

export const brandImg = (u) => { const s = String(u || '').trim(); if (/^https:\/\//i.test(s)) return s; const m = /^wix:image:\/\/v1\/([^/#?]+)/.exec(s); return m ? 'https://static.wixstatic.com/media/' + m[1] : ''; };
// Kevin, Dec 29 2026: for MGAs and golf clubs the Birdie Board Solutions logo is not the main logo on top; the club's is. A club
// is known by its Organizations type (MGA, LGA, golf club, country club, club ...), so a new one gets the look by itself once
// its row has a logo. Its brand carries club:true (public/clubLook.js). The Sterling MGA has its own look and never gets the mark.
export const isClubType = (t) => /\b(mga|lga|wga|golf clubs?|country clubs?|clubs?)\b/i.test(String(t || ''));

const col = (c) => { const s = String(c || '').trim(); return /^#[0-9a-fA-F]{6}$/.test(s) ? s : null; };

/** getOrg(id) -> Organizations row or null. Sterling clubs: as before (S-002). SBS-001 clients: only when the row (or the
 *  client it is run by, one step) has a logo; no logo = null, so the page keeps today's look. */
export async function brandFor(orgId, getOrg, hop = 0) {
  const id = String(orgId || '').trim().toLowerCase();
  const sterling = /^sterling-[a-z0-9-]{1,40}$/.test(id);
  if (!sterling && !/^[a-z0-9-]{1,50}$/.test(id)) return null;
  const listed = CLIENT_BRANDS.includes(id);
  const def = BRAND_DEFAULTS[id];
  const org = (await Promise.resolve(getOrg(id)).catch(() => null)) || (def ? {} : null);
  if (!org) return null;
  const club = !sterling && isClubType(org.type) ? { club: true } : (def && def.club ? { club: true } : {});
  if (!sterling && !listed && !club.club) return null; // golf trips, groups and golfers keep the Birdie Board Solutions logo
  if (def) return { id, title: String(org.title || '') || def.title, logoUrl: brandImg(org.logoUrl || org.logo) || def.logoUrl, primaryColor: col(org.primaryColor) || def.primaryColor, accentColor: col(org.accentColor) || def.accentColor, ...club };
  if (sterling) return { id, title: String(org.title || ''), logoUrl: brandImg(org.logoUrl) || null, primaryColor: org.primaryColor || null, accentColor: org.accentColor || null };
  const logo = brandImg(org.logoUrl || org.logo);
  if (!logo) {
    const rb = String((org.settings && org.settings.runBy) || '').trim().toLowerCase();
    return (hop === 0 && rb && rb !== id && CLIENT_BRANDS.includes(rb)) ? brandFor(rb, getOrg, 1) : null;
  }
  return { id, title: String(org.title || ''), logoUrl: logo, primaryColor: col(org.primaryColor), accentColor: col(org.accentColor), ...club };
}

/** An MGA club id ("sterling-…"). Kevin, Dec 21 2026: every page under the MGA shows no Birdie Board Solutions name,
 *  tagline or logo at the top. */
export const isMgaOrg = (id) => /^sterling-[a-z0-9-]{1,40}$/.test(String(id || '').trim().toLowerCase());

/** Brand of the client that owns an event (SBS-001: the HFD live board on /scorecards). Kevin, Dec 21 2026: a Sterling MGA
 *  event's /scorecards page (live board, Clubhouse TV, hole by hole) carries the club's brand too, never Birdie Board
 *  Solutions. Other clubs: null (their scorecards pages are unchanged). getEvent(id) -> Events row or null. */
export async function eventBrandFor(eventId, getEvent, getOrg) {
  const e = String(eventId || '').trim().slice(0, 100);
  if (!e) return null;
  const ev = await Promise.resolve(getEvent(e)).catch(() => null);
  const oid = ev && String(ev.organizationId || '').toLowerCase();
  if (!oid) return null; // brandFor answers null for a client that is neither listed nor a club
  return brandFor(oid, getOrg);
}
