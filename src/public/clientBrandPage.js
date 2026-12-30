// SBS-001 (Kevin, Dec 6 2026): a client's logo out front, the same treatment the Sterling MGA got (Members page brandPage):
// browser tab title and link-preview picture of the client, the header's Birdie Board Solutions logo picture hidden, and the
// brand handed to the app in the page's embed (block bbs-cbrand draws the logo at the top and "Powered by Birdie Board
// Solutions" at the foot). brandP is a promise of { id, title, logoUrl, primaryColor, accentColor } or null; null changes nothing.
// Kevin, Dec 21 2026: a Sterling MGA event (brand id "sterling-…") gets the whole Birdie Board Solutions header taken off
// (public/mgaHeader.js), and the app is told when there is no brand too, so its header words wait for the answer instead of
// showing "Birdie Board Solutions · A Higher Game" first.
import wixSeoFrontend from 'wix-seo-frontend';
import { authentication } from 'wix-members-frontend';
import { hideBbsLogo, hideBbsHeader, isMgaClub, MGA_META } from 'public/mgaHeader';
import { CLUB_META, CLIENT_META, brandMessage, setTags, startAtTop } from 'public/clubLook';

// Kevin, Dec 29 2026: a golf club or an MGA (brand club:true, e.g. Le Triomphe) also gets the whole site header strip dropped and one
// club bar at the top of its app with Log In / Log Off (public/clubLook.js, block bbs-clubbar). opts.reset() lets the page forget
// what it loaded while signed out.
export function clientBrandPage($w, frame, brandP, opts) {
  const p = Promise.resolve(brandP).then((b) => (b && b.title && (b.logoUrl || isMgaClub(b.id)) ? b : null)).catch(() => null);
  const signedIn = () => { try { return !!authentication.loggedIn(); } catch (e) { return true; } };
  const again = () => { try { if (opts && opts.reset) opts.reset(); frame.postMessage({ type: 'bbs-signed' }); } catch (e) { } }; // the app loads again
  const send = () => p.then((b) => {
    try {
      if (b) frame.postMessage(Object.assign({ type: 'bbs-brand', brand: brandMessage(b) }, b.club ? { loggedIn: signedIn() } : {}));
      else frame.postMessage({ type: 'bbs-brand', brand: null });
    } catch (e) { }
  });
  if (opts && opts.top) startAtTop();
  // A page that is one client's own (opts.client): the gap mark is set at once, before the brand arrives, so the server's copy of the
  // page already has it (these pages are kept out of search engines in the editor, and there a tag added later is not taken).
  if (opts && opts.client) setTags([CLIENT_META, { name: 'robots', content: 'noindex, nofollow' }]);
  const ready = p.then(async (b) => {
    if (!b) return null;
    // The header's Birdie Board Solutions logo picture (the same file the Members page hides for Sterling). A client keeps the
    // rest of the header strip; on an MGA page nothing of Birdie Board Solutions stays at the top.
    if (isMgaClub(b.id) || b.club) hideBbsHeader($w); else hideBbsLogo($w);
    if (b.club) { try { authentication.onLogin(again); } catch (e) { } }
    try { await wixSeoFrontend.setTitle(b.title); } catch (e) { }
    try {
      const tags = [{ property: 'og:title', content: b.title }, { property: 'og:description', content: b.title }];
      if (b.logoUrl) tags.push({ property: 'og:image', content: b.logoUrl });
      if (isMgaClub(b.id)) { tags.push(MGA_META(b.id)); await wixSeoFrontend.setMetaTags(tags); return b; }
      tags.push(b.club ? CLUB_META(b.id) : CLIENT_META, { name: 'robots', content: 'noindex, nofollow' }); // client event pages stay out of search engines
      await setTags(tags);
    } catch (e) { }
    return b;
  });
  // The app asks with {type:'bbs-brandq'} once it is drawn; the page answers. Call the returned function from onMessage.
  const handle = (m) => { if (m && m.type === 'bbs-brandq') { send(); return true; }
    if (m && m.type === 'bbs-clublog') {
      if (m.act === 'out') Promise.resolve().then(() => authentication.logout()).then(again).catch(() => { });
      else authentication.promptLogin({ mode: 'login' }).then(again).catch(() => { }); // log-in form first, not sign-up (Kevin, Nov 24 2026)
      return true;
    }
    return false;
  };
  handle.ready = ready; // resolves with the brand once the page is dressed (null: no brand, the page keeps its look)
  return handle;
}
