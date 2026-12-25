// A plain "Please sign in" note on a client's event page, in place of the red "Couldn't load the event" (Kevin, Dec 25 2026,
// for Bill Henry's Ryder Cup). The event data needs a sign-in, and Wix hides the server's "Please sign in" text from the page.
// Block bbs-signin in the app asks {bb:1, type:'bbs-signq'}; this answers whether someone is signed in. Its button opens the
// Birdie Board Solutions log-in form, and after a sign-in (here or from the site header) the app loads again.
// Sterling MGA pages have their own note (public/mgaEventPage.js): their members sign in on MGA Home, never here.
import { authentication } from 'wix-members-frontend';

export function signInNote(frame) {
  const signedIn = () => { try { return !!authentication.loggedIn(); } catch (e) { return true; } }; // not known: leave the page as it is
  const done = () => { try { frame.postMessage({ type: 'bbs-signed' }); } catch (e) { } };
  try { authentication.onLogin(done); } catch (e) { }
  // Returns true when it took the message.
  return (m) => {
    if (!m || !m.bb) return false;
    if (m.type === 'bbs-signq') { try { frame.postMessage({ type: 'bbs-signa', loggedIn: signedIn() }); } catch (e) { } return true; }
    if (m.type === 'bbs-signgo') { authentication.promptLogin({ mode: 'login' }).then(done).catch(() => { }); return true; } // log-in form first, not sign-up (Kevin, Nov 24 2026)
    return false;
  };
}
