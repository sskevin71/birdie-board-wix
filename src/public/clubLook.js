// Kevin, Dec 29 2026: "for MGA's and Golf Clubs the BBS logo is not the main logo on top." A golf club's or an MGA's pages (its
// brand from backend/clientBrand.js carries club:true) drop the site header strip, as the Sterling MGA's do, and the club's own
// logo, name and colours lead at the top (blocks bbs-clubbar in the apps, bbs-ecclub in My Event Center). The site header's Log In
// goes with the strip, so the club's own bar has Log In / Log Off. Tell Kevin stays (the club has no board inbox of its own).
// src/styles/global.css keys on the meta tag; content "off" puts the normal header back (My Event Center home).
// The Sterling MGA is not part of this: its pages use public/mgaHeader.js and their own marker.
import wixSeoFrontend from 'wix-seo-frontend';
import wixLocation from 'wix-location';
import wixWindow from 'wix-window';

export const CLUB_META = (id) => ({ name: 'bbs-clubtop', content: String(id || '').trim().toLowerCase() || 'off' });
// A client page that keeps the Birdie Board Solutions header: only the empty gap between the header and the app is closed.
export const CLIENT_META = { name: 'bbs-clientpage', content: 'on' };
/** Meta tags for a client page. A page kept out of search engines in the editor sometimes drops tags set while it is still loading: they are set again. */
export async function setTags(tags) {
  const put = async () => { try { await wixSeoFrontend.setMetaTags(tags); } catch (e) { } };
  const where = () => { try { return (wixLocation.path || []).join('/'); } catch (e) { return ''; } };
  const here = where();
  await put();
  [1500, 4000].forEach((ms) => setTimeout(() => { if (where() === here) put(); }, ms)); // never on a page opened meanwhile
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
// TEMPORARY PROBE (branch only): which site element takes a class from page code.
function probeMark($w, on) {
  for (const sel of ['Header', 'Section', 'Page', 'Document', 'Image', 'AccountNavBar', 'LoginButton', 'Box', 'Container', 'Column', 'HtmlComponent', '#header1', '#board']) {
    try { const e = $w(sel); const k = 'bbs-m-' + sel.replace(/[^a-z0-9]/gi, '').toLowerCase();
      let how = 'none'; try { if (e && e.customClassList) { on ? e.customClassList.add(k) : e.customClassList.remove(k); how = 'list'; } } catch (x) { how = 'err ' + x; }
      let n = 0; try { e.forEach((i) => { n++; try { if (i.customClassList) { on ? i.customClassList.add(k + '-e') : i.customClassList.remove(k + '-e'); } } catch (x) { } }); } catch (x) { }
      console.log('PROBE ' + sel + ' ' + how + ' n=' + n + ' type=' + (e && e.type) + ' id=' + (e && e.id)); } catch (x) { console.log('PROBE ' + sel + ' fail ' + x); }
  }
}
export function clubView(getBrand, send, $w) {
  const known = {};
  let cur = null, now = null, title = '';
  const tell = () => send({ type: 'clubview', brand: brandMessage(now) });
  const dress = async (b) => {
    const was = now; now = b; tell(); probeMark($w, !!b);
    if (!b && !was) return;
    try { if (!title) title = String(wixSeoFrontend.title || '') || 'My Event Center | Birdie Board Solutions'; } catch (e) { }
    try { await wixSeoFrontend.setMetaTags([CLUB_META(b && b.id)]); } catch (e) { }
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
