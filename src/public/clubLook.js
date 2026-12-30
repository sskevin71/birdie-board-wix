// Kevin, Dec 29 2026: "for MGA's and Golf Clubs the BBS logo is not the main logo on top." A golf club's or an MGA's pages (its
// brand from backend/clientBrand.js carries club:true) drop the site header strip, as the Sterling MGA's do, and the club's own
// logo, name and colours lead at the top (blocks bbs-clubbar in the apps, bbs-ecclub in My Event Center). The site header's Log In
// goes with the strip, so the club's own bar has Log In / Log Off. Tell Kevin stays (the club has no board inbox of its own).
// src/styles/global.css keys on a class that markPage puts on the page; taking it off puts the normal header back (My Event Center home).
// The Sterling MGA is not part of this: its pages use public/mgaHeader.js and their own marker.
import wixSeoFrontend from 'wix-seo-frontend';
import wixWindow from 'wix-window';

/**
 * Marks the page for src/styles/global.css: 'bbs-clubtop' = a club's page (the site header strip is gone), 'bbs-clientpage' = a client's
 * page that keeps the strip (only the empty gap under it is closed). A class on the page itself, not a meta tag: on the pages kept out
 * of search engines in the editor (My Event Center, Signature Brand Strategies, HFD, Willett) Wix does not change meta tags once the
 * page is open, so the strip neither went away nor came back. The mark leaves with the page.
 */
export function markPage($w, name, on) {
  for (const sel of ['Page', 'Section']) {
    try { $w(sel).forEach((el) => { try { if (on) el.customClassList.add(name); else el.customClassList.remove(name); } catch (e) { } }); } catch (e) { }
  }
}

/** A client page opened from a tile low on another page starts at its top, not halfway down. Call it once, first thing. */
export function startAtTop() { try { Promise.resolve(wixWindow.scrollTo(0, 0, { scrollAnimation: false })).catch(() => { }); } catch (e) { } }

/** What an app gets about its brand. */
export const brandMessage = (b) => (b ? Object.assign({ id: String(b.id || ''), title: b.title, logoUrl: b.logoUrl || '', primaryColor: b.primaryColor, accentColor: b.accentColor }, b.club ? { club: true } : {}) : null);

const orgOf = (view) => { let v = String(view || ''); try { v = decodeURIComponent(v); } catch (e) { } const p = v.split('~'); return p[0] === 'g' && /^[a-z0-9-]{1,50}$/.test(p[1] || '') ? p[1] : ''; };

/**
 * My Event Center: while a club's group screen is open (view g~<club>~<event>), the page wears the club's look; back on the My
 * Event Center home, or on any other client's screen, everything is as before. getBrand(id) -> brand or null; send(msg) -> the app.
 */
export function clubView($w, getBrand, send) {
  const known = {};
  let cur = null, now = null, title = '';
  const tell = () => send({ type: 'clubview', brand: brandMessage(now) });
  const dress = async (b) => {
    const was = now; now = b; markPage($w, 'bbs-clubtop', !!b); tell();
    if (!b && !was) return;
    try { if (!title) title = String(wixSeoFrontend.title || '') || 'My Event Center | Birdie Board Solutions'; } catch (e) { }
    try { await wixSeoFrontend.setTitle(b ? b.title : title); } catch (e) { }
  };
  return {
    tell,
    async show(view) {
      const id = orgOf(view);
      if (id === cur) return;
      cur = id;
      if (id && known[id] === undefined) known[id] = await Promise.resolve(getBrand(id)).then((b) => (b && b.club && b.title && b.logoUrl ? b : null)).catch(() => null);
      if (cur !== id) return; // moved on while the answer was on its way
      await dress(id ? known[id] : null);
    },
  };
}
