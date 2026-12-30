// The same finish on every client's event page (Kevin, Dec 29 2026: the other client pages brought up to the Sterling MGA build):
//  - the browser tab and a shared link say the event's own name, not "Golf Trip | Birdie Board Solutions";
//  - no empty gap between the site header and the event (meta bbs-clientpage, src/styles/global.css);
//  - client event pages stay out of search engines (Kevin's rule);
//  - signed out: a plain "Please sign in" note with a button (public/signInNote.js, blocks bbs-signin and bbs-clsignin), and the
//    page opens by itself after the sign-in. reset() lets the page forget what it loaded while signed out.
import wixSeoFrontend from 'wix-seo-frontend';
import { signInNote } from 'public/signInNote';
import { CLIENT_META, markClient } from 'public/clubLook';

export function clientPage(frame, title, reset) {
  const t = String(title || '').trim();
  markClient(frame);
  const ready = (async () => {
    try { if (t) await wixSeoFrontend.setTitle(t + ' | Birdie Board Solutions'); } catch (e) { }
    try { await wixSeoFrontend.setMetaTags([CLIENT_META, { name: 'robots', content: 'noindex, nofollow' }].concat(t ? [{ property: 'og:title', content: t }, { property: 'og:description', content: t }] : [])); } catch (e) { }
  })();
  const sign = signInNote({ postMessage: (m) => { if (m && m.type === 'bbs-signed' && reset) { try { reset(); } catch (e) { } } frame.postMessage(m); } });
  const handle = (m) => sign(m); // true when it took the message
  handle.ready = ready;
  return handle;
}
