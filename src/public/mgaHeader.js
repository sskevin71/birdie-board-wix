// Kevin, Dec 21 2026: "Every page under the MGA should not have Birdie Board Solutions, a higher game in a header or top of
// the page anywhere." On the Sterling MGA pages (/members in the club look, /board, and /scorecards for a Sterling MGA event)
// the site header strip shows nothing of Birdie Board Solutions: its logo picture (Birdie Board Solutions · A Higher Game)
// and its Log In bar (which opens the Birdie Board Solutions email log-in and, signed in, the Birdie Board Solutions account
// menu) are hidden. The Sterling MGA apps carry their own Log In and Log Off. Each step is safe when the element is not there.
// The logo picture is the same file every page checks for (880f585108ee42d68fa83674e5af5e49).

export const BBS_LOGO_FILE = /880f585108ee42d68fa83674e5af5e49/;
export const isMgaClub = (id) => /^sterling-[a-z0-9-]{1,40}$/.test(String(id || '').trim().toLowerCase());

/** The header's Birdie Board Solutions logo picture only (client pages such as Signature Brand Strategies keep the strip). */
export function hideBbsLogo($w) {
  try { $w('Image').forEach((img) => { try { if (BBS_LOGO_FILE.test(String(img.src || ''))) img.hide(); } catch (e) { } }); } catch (e) { }
}

/** Shows the logo picture again (a non-MGA event on /scorecards). Does nothing when it is already showing. */
export function showBbsLogo($w) {
  try { $w('Image').forEach((img) => { try { if (BBS_LOGO_FILE.test(String(img.src || ''))) img.show(); } catch (e) { } }); } catch (e) { }
}

/** Everything Birdie Board Solutions at the top of an MGA page: the logo picture and the site's Log In bar. */
export function hideBbsHeader($w) {
  hideBbsLogo($w);
  for (const sel of ['AccountNavBar', 'LoginButton', '#accountNavBar1', '#loginSocialBar1', '#loginBar1', '#login1']) {
    try { const els = $w(sel); if (els && typeof els.hide === 'function') els.hide(); } catch (e) { }
  }
}

/** Resolves with the promise's value, or with null after ms (so a slow server call never holds a page back). */
export function within(p, ms) {
  return Promise.race([Promise.resolve(p).catch(() => null), new Promise((r) => setTimeout(() => r(null), ms))]);
}

// Kevin, Dec 21 2026 (no blank band, no Tell Kevin on MGA pages): every Sterling MGA page carries <meta name="bbs-club">.
// src/styles/global.css keys on it to drop the empty site header strip (the white band where the Birdie Board Solutions logo
// and Log In bar were) and the site-wide floating "Tell Kevin" button. On MGA screens the header's own "Ask the Board" button
// takes its place and emails the board at mgasccinfo@gmail.com (backend/askBoard.js; Kevin, Dec 15 2026). Other pages are untouched.
export const MGA_META = (id) => ({ name: 'bbs-club', content: String(id || '').trim().toLowerCase() });
