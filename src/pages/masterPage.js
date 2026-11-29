// Runs on every page. Shares who is signed in with the site-wide Tell Kevin button.
import { local } from 'wix-storage-frontend';
import wixWindowFrontend from 'wix-window-frontend';
import { authentication } from 'wix-members-frontend';
import { tellToken } from 'backend/mga.web';
import { organizerHome, myTrips } from 'backend/board.web';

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
    const nav = { t: Date.now(), ec: true, mga: !!(trips && trips.me && trips.me.mga), admin: !!(home && home.limited === false) };
    local.setItem('bbsNav', JSON.stringify(nav));
  } catch (e) { }
}

$w.onReady(function () {
  shareTellIdentity();
  authentication.onLogin(() => shareTellIdentity());
  authentication.onLogout(() => shareTellIdentity());
  shareNavTiles(false);
  authentication.onLogin(() => shareNavTiles(true));
  authentication.onLogout(() => shareNavTiles(true));
});

// B107 (Nov 28 2026): legal footer on every page — Privacy, Terms, contact, copyright and the USGA marks line.
// Sets the shared footer text (#text2) so it is server-rendered on every page.
const BBS_FOOTER_HTML = "<p style=\"font-family:helvetica,arial,sans-serif;font-size:14px;line-height:1.6;color:#0d1b2a;text-align:center;margin:0\">© 2026 Birdie Board Solutions LLC · Houston, Texas · Charity events · Clubs &amp; leagues · Golf groups</p><p style=\"font-family:helvetica,arial,sans-serif;font-size:14px;line-height:1.6;color:#0d1b2a;text-align:center;margin:0\"><a href=\"https://www.birdieboardsolutions.com/faq\" style=\"color:#7a5c1e;text-decoration:underline\">FAQ</a> · <a href=\"https://www.birdieboardsolutions.com/privacy\" style=\"color:#7a5c1e;text-decoration:underline\">Privacy Policy</a> · <a href=\"https://www.birdieboardsolutions.com/terms\" style=\"color:#7a5c1e;text-decoration:underline\">Terms of Service</a> · <a href=\"mailto:events@birdieboardsolutions.com\" style=\"color:#7a5c1e;text-decoration:underline\">events@birdieboardsolutions.com</a> · <a href=\"tel:+18323646039\" style=\"color:#7a5c1e;text-decoration:underline\">(832) 364-6039</a></p><p style=\"font-family:helvetica,arial,sans-serif;font-size:12px;line-height:1.6;color:#0d1b2a;text-align:center;margin:0\">GHIN®, Handicap Index®, Course Rating™ and Slope Rating® are marks of the United States Golf Association. Birdie Board Solutions is not affiliated with or endorsed by the USGA.</p>";
$w.onReady(function () {
  try { $w('#text2').html = BBS_FOOTER_HTML; } catch (e) { }
});
