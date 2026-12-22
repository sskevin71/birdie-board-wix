// Sterling MGA event pages built on the shared event app (Member-Guest, Santa's Revenge, the MGA Ryder Cup).
// Kevin, Dec 21 2026: no Birdie Board Solutions at the top of any MGA page; Dec 15 2026: an "Ask the Board" button on each MGA
// page, the message going to mgasccinfo@gmail.com (backend/askBoard.web.js askTheBoard). Block bbs-mgaev in the app asks the
// page with {type:'bbs-mgaq'}; this answers with the club's logo, whether someone is signed in, and takes the app's
// "Ask the Board" and "Sign in" messages. Pages for other clients (Bill Henry's Ryder Cup, Willett) never call this, so their
// app gets no answer and the block does nothing there.
import wixLocation from 'wix-location';
import wixSeoFrontend from 'wix-seo-frontend';
import { authentication } from 'wix-members-frontend';
import { clubBrand } from 'backend/mga.web';
import { askTheBoard } from 'backend/askBoard.web';
import { within, MGA_META } from 'public/mgaHeader';

export const MGA_ORG = 'sterling-mga';
export const MGA_HOME = '/members?club=' + MGA_ORG; // MGA Home; Sterling members also sign in there (last name + GHIN)

export function mgaEventPage(frame, title) {
  const marked = Promise.all([
    wixSeoFrontend.setTitle(title).catch(() => null),
    wixSeoFrontend.setMetaTags([MGA_META(MGA_ORG)]).catch(() => null),
  ]);
  const brandP = clubBrand(MGA_ORG).catch(() => null);
  const answer = () => brandP.then((b) => {
    let loggedIn = false;
    try { loggedIn = !!authentication.loggedIn(); } catch (e) { }
    try { frame.postMessage({ type: 'bbs-mgaev', ev: { org: MGA_ORG, title: (b && b.title) || 'Sterling Country Club MGA', logoUrl: (b && b.logoUrl) || '', loggedIn } }); } catch (e) { }
  });
  // Returns true when it took the message.
  const handle = async (m) => {
    if (!m) return false;
    if (m.type === 'bbs-mgaq') { answer(); return true; }
    if (m.type === 'bbs-mgalogin') { wixLocation.to(MGA_HOME); return true; }
    if (m.bb && m.type === 'back') { wixLocation.to(MGA_HOME); return true; }
    if (m.type === 'bbs-askb' && m.id) {
      try {
        const f = Object.assign({}, m.form || {}, { club: MGA_ORG });
        const data = await askTheBoard(f);
        frame.postMessage({ type: 'bbs-askb-r', id: m.id, ok: true, data });
      } catch (e) { frame.postMessage({ type: 'bbs-askb-r', id: m.id, ok: false, error: String((e && e.message) || e) }); }
      return true;
    }
    return false;
  };
  handle.ready = within(marked, 2500);
  return handle;
}
