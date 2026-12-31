// Runs on every page. Shares who is signed in with the site-wide Tell Kevin button.
import { local } from 'wix-storage-frontend';
import wixWindowFrontend from 'wix-window-frontend';
import wixLocationFrontend from 'wix-location-frontend';
import { authentication } from 'wix-members-frontend';
import { tellToken } from 'backend/mga.web';
import { organizerHome, myTrips } from 'backend/board.web';
import { mgaDoor, otherLogin, leftMga } from 'public/mgaDoor'; // Kevin, Dec 30 2026: the MGA log-in shows MGA things only

async function shareTellIdentity() {
  try {
    if (!authentication.loggedIn()) {
      local.removeItem('bbsTellTok');
      try { wixWindowFrontend.postMessage({ bbsTellTok: '' }); } catch (e) {}
      return;
    }
    const t = await tellToken();
    if (t) {
      local.setItem('bbsTellTok', t);
      try { wixWindowFrontend.postMessage({ bbsTellTok: t }); } catch (e) {}
    }
  } catch (e) {}
}

// bbs-navtiles (Nov 25 2026, Kevin's order): "my tiles on every page". Works out which tiles this member has
// (My Event Center for every signed-in member; MGA Home for a Sterling MGA member; Admin for a board admin) and shares that
// with the site-wide "BBS my tiles" bar (Settings -> Custom Code), the same way the Tell Kevin button gets its identity.
// Looked up at most once every 6 hours per browser, and again at each sign-in.
async function shareNavTiles(force) {
  try {
    if (!authentication.loggedIn()) { local.removeItem('bbsNav'); return; }
    let old = null;
    try { old = JSON.parse(local.getItem('bbsNav') || 'null'); } catch (e) { old = null; }
    if (!force && old && old.t && (Date.now() - old.t) < 6 * 3600 * 1000) return;
    const [trips, home] = await Promise.all([myTrips().catch(() => null), organizerHome().catch(() => null)]);
    const owner = !!(home && home.limited === false && !home.boardOnly);
    const nav = { t: Date.now(), ec: owner || !mgaDoor() || !!(trips && trips.me && trips.me.myEvents), mga: !!(trips && trips.me && trips.me.mga), admin: !!(home && home.limited === false) };
    local.setItem('bbsNav', JSON.stringify(nav));
  } catch (e) { }
}

$w.onReady(function () {
  authentication.onLogin(() => otherLogin());
  authentication.onLogout(() => leftMga());
  shareTellIdentity();
  authentication.onLogin(() => shareTellIdentity());
  authentication.onLogout(() => shareTellIdentity());
  shareNavTiles(false);
  authentication.onLogin(() => shareNavTiles(true));
  authentication.onLogout(() => shareNavTiles(true));
});

// B107 (Nov 28 2026): legal footer on every page — Privacy, Terms, contact, copyright and the USGA marks line.
// Kevin, Dec 15 2026: the site menu (Home, How It Works, ... Contact) left the header (global.css bbs-nomenu) and is the
// footer's second line now, beside the other Birdie Board Solutions links.
// Sets the shared footer text (#text2) so it is server-rendered on every page.
const BBS_FOOTER_HTML = "<p style=\"font-family:helvetica,arial,sans-serif;font-size:14px;line-height:1.6;color:#0d1b2a;text-align:center;margin:0\">© 2026 Birdie Board Solutions LLC · Houston, Texas · Charity events · Clubs &amp; leagues · Golf groups</p><p style=\"font-family:helvetica,arial,sans-serif;font-size:14px;line-height:1.6;color:#0d1b2a;text-align:center;margin:0\"><a href=\"https://www.birdieboardsolutions.com\" style=\"color:#7a5c1e;text-decoration:underline;white-space:nowrap\">Home</a> · <a href=\"https://www.birdieboardsolutions.com/how-it-works\" style=\"color:#7a5c1e;text-decoration:underline;white-space:nowrap\">How It Works</a> · <a href=\"https://www.birdieboardsolutions.com/for-charity-events\" style=\"color:#7a5c1e;text-decoration:underline;white-space:nowrap\">For Charity Events</a> · <a href=\"https://www.birdieboardsolutions.com/for-clubs-leagues\" style=\"color:#7a5c1e;text-decoration:underline;white-space:nowrap\">For Clubs &amp; Leagues</a> · <a href=\"https://www.birdieboardsolutions.com/for-golfers\" style=\"color:#7a5c1e;text-decoration:underline;white-space:nowrap\">For Golfers</a> · <a href=\"https://www.birdieboardsolutions.com/about\" style=\"color:#7a5c1e;text-decoration:underline;white-space:nowrap\">About</a> · <a href=\"https://www.birdieboardsolutions.com/contact\" style=\"color:#7a5c1e;text-decoration:underline;white-space:nowrap\">Contact</a></p><p style=\"font-family:helvetica,arial,sans-serif;font-size:14px;line-height:1.6;color:#0d1b2a;text-align:center;margin:0\"><a href=\"https://www.birdieboardsolutions.com/faq\" style=\"color:#7a5c1e;text-decoration:underline\">FAQ</a> · <a href=\"https://www.birdieboardsolutions.com/privacy\" style=\"color:#7a5c1e;text-decoration:underline\">Privacy Policy</a> · <a href=\"https://www.birdieboardsolutions.com/terms\" style=\"color:#7a5c1e;text-decoration:underline\">Terms of Service</a> · <a href=\"mailto:events@birdieboardsolutions.com\" style=\"color:#7a5c1e;text-decoration:underline\">events@birdieboardsolutions.com</a> · <a href=\"tel:+18323646039\" style=\"color:#7a5c1e;text-decoration:underline\">(832) 364-6039</a></p><p style=\"font-family:helvetica,arial,sans-serif;font-size:12px;line-height:1.6;color:#0d1b2a;text-align:center;margin:0\">GHIN®, Handicap Index®, Course Rating™ and Slope Rating® are marks of the United States Golf Association. Birdie Board Solutions is not affiliated with or endorsed by the USGA.</p>";
$w.onReady(function () {
  try { $w('#text2').html = BBS_FOOTER_HTML; } catch (e) { }
});

// Kevin, Dec 13 2026 (site test): no Birdie Board Solutions logo flash on the Sterling MGA club link. Once the header's
// Birdie Board Solutions logo picture is set to "Hidden on load" in the editor, this shows it again on every page except
// the club link (/members?club=sterling-…), so it never appears there at all, not even for a moment. Until that editor
// tick is made this does nothing (showing a picture that is already showing changes nothing).
$w.onReady(function () {
  try {
    const path = String(wixLocationFrontend.path && wixLocationFrontend.path.join ? wixLocationFrontend.path.join('/') : '').toLowerCase();
    const club = String((wixLocationFrontend.query && wixLocationFrontend.query.club) || '').toLowerCase();
    const sterlingLink = /^members/.test(path) && /^sterling-[a-z0-9-]+$/.test(club);
    if (sterlingLink) return;
    // Kevin, Dec 21 2026 (no Birdie Board Solutions at the top of any MGA page): /board is the Sterling MGA's only, and
    // /scorecards decides for itself once it knows whose event it is (public/mgaHeader.js), so neither is shown here.
    if (/^board(\/|$)/.test(path) || /^scorecards(\/|$)/.test(path)) return;
    $w('Image').forEach((img) => { try { if (/880f585108ee42d68fa83674e5af5e49/.test(String(img.src || ''))) img.show(); } catch (e) { } });
  } catch (e) { }
});
