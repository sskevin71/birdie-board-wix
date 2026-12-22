// SBS-001 (Kevin, Dec 6 2026): a client's logo out front, the same treatment the Sterling MGA got (Members page brandPage):
// browser tab title and link-preview picture of the client, the header's Birdie Board Solutions logo picture hidden, and the
// brand handed to the app in the page's embed (block bbs-cbrand draws the logo at the top and "Powered by Birdie Board
// Solutions" at the foot). brandP is a promise of { id, title, logoUrl, primaryColor, accentColor } or null; null changes nothing.
// Kevin, Dec 21 2026: a Sterling MGA event (brand id "sterling-…") gets the whole Birdie Board Solutions header taken off
// (public/mgaHeader.js), and the app is told when there is no brand too, so its header words wait for the answer instead of
// showing "Birdie Board Solutions · A Higher Game" first.
import wixSeoFrontend from 'wix-seo-frontend';
import { hideBbsLogo, hideBbsHeader, isMgaClub, MGA_META } from 'public/mgaHeader';

export function clientBrandPage($w, frame, brandP) {
  const p = Promise.resolve(brandP).then((b) => (b && b.title && (b.logoUrl || isMgaClub(b.id)) ? b : null)).catch(() => null);
  const send = () => p.then((b) => {
    try {
      if (b) frame.postMessage({ type: 'bbs-brand', brand: { id: String(b.id || ''), title: b.title, logoUrl: b.logoUrl || '', primaryColor: b.primaryColor, accentColor: b.accentColor } });
      else frame.postMessage({ type: 'bbs-brand', brand: null });
    } catch (e) { }
  });
  const ready = p.then(async (b) => {
    if (!b) return null;
    // The header's Birdie Board Solutions logo picture (the same file the Members page hides for Sterling). A client keeps the
    // rest of the header strip; on an MGA page nothing of Birdie Board Solutions stays at the top.
    if (isMgaClub(b.id)) hideBbsHeader($w); else hideBbsLogo($w);
    try { await wixSeoFrontend.setTitle(b.title); } catch (e) { }
    try {
      const tags = [{ property: 'og:title', content: b.title }, { property: 'og:description', content: b.title }];
      if (b.logoUrl) tags.push({ property: 'og:image', content: b.logoUrl });
      if (isMgaClub(b.id)) tags.push(MGA_META(b.id));
      await wixSeoFrontend.setMetaTags(tags);
    } catch (e) { }
    return b;
  });
  // The app asks with {type:'bbs-brandq'} once it is drawn; the page answers. Call the returned function from onMessage.
  const handle = (m) => { if (m && m.type === 'bbs-brandq') { send(); return true; } return false; };
  handle.ready = ready; // resolves with the brand once the page is dressed (null: no brand, the page keeps its look)
  return handle;
}
