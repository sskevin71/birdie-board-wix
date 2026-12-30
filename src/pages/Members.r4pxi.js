// Members page — bridges the #portal embed to the MGA backend (backend/mga.web.js).
import { MEMBERS_HTML } from 'public/membersApp';
import * as mga from 'backend/mga.web';
// Kevin, Nov 22: any course + tee -> what you play to (from your GHIN index)
import { courseHandicapAt, groupCourseList, memberEventContests, ownerStatus } from 'backend/board.web';
import { askTheBoard } from 'backend/askBoard.web'; // Ask the Board button on every Sterling MGA screen (Kevin, Dec 15 2026)
import { askToJoinMga } from 'backend/joinAsk.web'; // "Not in the MGA? Want to be?" on the Sterling MGA log-in page (Kevin, Dec 16 2026)
const EXTRA = { courseHandicapAt, groupCourseList, memberEventContests, ownerStatus, askTheBoard, askToJoinMga }; // ownerStatus (Dec 1 2026): tells the owner's Clients tile whether to show; the Clients screen itself is on /dashboard and checked there
import { authentication } from 'wix-members-frontend';
import wixLocation from 'wix-location';
import wixSeoFrontend from 'wix-seo-frontend';
import { hideBbsHeader, within, isMgaClub, MGA_META } from 'public/mgaHeader';

// Club landing link (Sterling queue S-002, Kevin Dec 5 2026): /members?club=sterling-mga shows the club's own name and logo
// (block bbs-clubland in public/membersApp.js). Only ids starting "sterling-" count; anything else is ignored.
const clubParam = () => { const c = String(wixLocation.query.club || '').trim().toLowerCase().slice(0, 50); return /^sterling-[a-z0-9-]+$/.test(c) ? c : ''; };
// Branded mode: browser tab title and link-preview picture of the club, and the site's Birdie Board Solutions header strip hidden.
// Kevin, Dec 13 2026 (site test): "on load up, I did see that Birdie Board Solutions logo flash. We got to fix that."
// The header's Birdie Board Solutions logo picture used to be hidden only after the clubBrand server call came back, so it
// showed for a few seconds on every load of the club link. It is now hidden first, before any server call. The small
// Birdie Board Solutions menu at the top may stay (Kevin: "I'm fine with that being visible").
// Kevin, Dec 21 2026: "Every page under the MGA should not have Birdie Board Solutions, a higher game in a header or top of
// the page anywhere." That small menu no longer stays either: the site's Log In bar goes with the logo (public/mgaHeader.js).
function hideBbsLogo() { hideBbsHeader($w); }
async function brandPage(club) {
  if (!club) return;
  hideBbsLogo();
  let b = null;
  try { b = await mga.clubBrand(club); } catch (e) { b = null; }
  if (!b || !b.title) return;
  try { await wixSeoFrontend.setTitle(b.title); } catch (e) { }
  try {
    const tags = [{ property: 'og:title', content: b.title }, { name: 'description', content: b.title + ' member page: sign in with your last name and GHIN number.' }, { property: 'og:description', content: b.title + ' member page' }];
    if (b.logoUrl) tags.push({ property: 'og:image', content: b.logoUrl });
    if (isMgaClub(b.id || club)) tags.push(MGA_META(b.id || club));
    await wixSeoFrontend.setMetaTags(tags);
  } catch (e) { }
  // The header lives on the master page; hide it here only (other pages keep it). Each try is safe when the element is not there.
  for (const sel of ['Header', '#header', '#header1', '#SITE_HEADER', '#siteHeader']) {
    try { const els = $w(sel); if (els && typeof els.hide === 'function') els.hide(); if (els && typeof els.collapse === 'function') els.collapse(); } catch (e) { }
  }
  hideBbsLogo();
}

const ALLOWED = ['handicapsLoaded', 'myHandicapMath', 'mySeasonList', 'electionInfo', 'electionNominateMembers', 'electionRespondNomination', 'electionCastVote', 'myTeeTimes', 'myLinks', 'getDashboard', 'listSignups', 'partnerOptions', 'teamPickInfo', 'openPartnerOptions', 'signUp', 'cancelSignup', 'changeMyTee', 'setMySkins', 'chatSend', 'chatMine', 'chatUnread', 'resultSeasons', 'whosPlaying', 'seasonResults', 'eventResults',
  'poy', 'playerSeason', 'moneyListHistory', 'moneyListPlayers', 'handicapList', 'directory', 'myAccount', 'updateMyAccount', 'newsList', 'calendar', 'contacts', 'submitHelp',
  'joinInfo', 'joinSubmit', 'membershipReview', 'membershipDecide', 'proPairingsReview', 'proPairingsDecide', 'captureAccess', 'captureInfo', 'captureUpload', 'captureRead', 'captureIdentify', 'captureSave', 'liveLeaderboard', 'eventDayEvents', 'setEntryHandicap', 'winningsSheet', 'subList', 'setMySub', 'removeSub', 'eventRecap', 'saveEventRecap', 'addEventPhoto', 'removeEventPhoto', 'handicapExplain', 'rulesHelp', 'clubMoneyQuote', 'clubMoneyUpdate', 'clubMoneyMine', 'clubBrand', 'tournamentScores', 'mgaBusiness', 'howToVideos', 'howToVideoLink', 'howToLoginVideo', 'howToJoinVideo'];

// Personal sign-in links: /members?ln=Smith&gh=1234567 fills in the login form (the member still taps Log In).
const prefill = () => ({ ln: String(wixLocation.query.ln || '').slice(0, 40), gh: String(wixLocation.query.gh || '').replace(/\D/g, '').slice(0, 10),
  join: !!wixLocation.query.join, mr: String(wixLocation.query.mr || '').slice(0, 64), vote: /^(yes|no)$/.test(String(wixLocation.query.vote || '')) ? String(wixLocation.query.vote) : '',
  pr: String(wixLocation.query.pr || '').slice(0, 64), video: String(wixLocation.query.video || '').replace(/[^a-z-]/g, '').slice(0, 20) });

const initMsg = () => ({ type: 'init', loggedIn: authentication.loggedIn(), view: String(wixLocation.query.view || ''), viewEvent: String(wixLocation.query.event || ''), prefill: prefill(), base: String(wixLocation.baseUrl || ''), club: clubParam() });

let brandDone = false;
let brandClub = '';
const BBS_LOADER_ID = '9c35bb_13238a34ab8b9aa707d904093d73274d';
const BBS_LOADER_URL = 'https://www-birdieboardsolutions-com.filesusr.com/html/' + BBS_LOADER_ID + '.html';

$w.onReady(function () {
  const portal = $w('#portal');
  // Embed loader set from code (Dec 1 2026): the page's embed is pointed at the small loader file (the same file the client
  // pages' embeds use), which asks this page code for the app HTML kept in GitHub. A GitHub publish can put back an older
  // copy of the editor embed; this keeps the page on the GitHub app either way. Skipped when the embed is already the loader.
  try { if (!String(portal.src || '').includes(BBS_LOADER_ID)) portal.src = BBS_LOADER_URL; } catch (e) { }
  const reply = (msg) => portal.postMessage(Object.assign({ bb: 1 }, msg));
  if (clubParam()) brandDone = true;
  let dressed = brandPage(clubParam());
  // Kevin, Dec 21 2026: a signed-in Sterling MGA member on plain /members (no ?club) gets the club look before the page is
  // drawn, not after the app has loaded (the Birdie Board Solutions header used to show until then).
  if (!clubParam() && authentication.loggedIn()) {
    dressed = mga.myClubBrand().then((b) => { if (b && b.id && !brandDone) { brandDone = true; brandClub = String(b.id); return brandPage(String(b.id)); } return null; }).catch(() => null);
  }

  reply(initMsg());
  portal.onMessage(async (event) => {
    const m = event.data || {};
    // Embed loader: the app's HTML lives in public/ (GitHub) and is sent here on request.
    if (m.type === 'bbs-loader') { portal.postMessage({ type: 'bbs-app', html: MEMBERS_HTML }); return; }
    if (!m.bb) return;
    if (m.type === 'brand') {
      // Kevin, Dec 5 2026: a signed-in Sterling MGA member without ?club in the address gets the club look too
      // (the app says so once it knows; only "sterling-…" ids count, as for ?club).
      const c = String(m.club || '').trim().toLowerCase().slice(0, 50);
      if (/^sterling-[a-z0-9-]+$/.test(c)) brandClub = c; // Dec 7 2026: Log Off brings a Sterling member back to the club link
      if (!brandDone && /^sterling-[a-z0-9-]+$/.test(c)) { brandDone = true; brandPage(c); }
      return;
    }
    if (m.type === 'ready') {
      reply(initMsg());
    } else if (m.type === 'nav') {
      // Event Center button: only known pages on this site
      if (['/dashboard', '/board', '/dashboard?view=c~list'].includes(m.to)) wixLocation.to(m.to); // the last one: owner's Clients tile
    } else if (m.type === 'holes') {
// Kevin, Nov 27 2026: hole-by-hole scoring for every event lives on the Scorecards page
// Kevin, Dec 21 2026: a Sterling MGA member's "play a round now" keeps the club look there too (?club=, see Scorecards page).
wixLocation.to(m.event ? '/scorecards?event=' + encodeURIComponent(String(m.event).slice(0, 100)) + '&view=holes' : '/scorecards' + ((clubParam() || brandClub) ? '?club=' + (clubParam() || brandClub) : '')); // no event = play a round now
} else if (m.type === 'top') {
      // After a scorecard is posted: bring the page back up to the group list
      portal.scrollTo().catch(() => {});
    } else if (m.type === 'view') {
// Kevin, Nov 21: keep the member's screen in the address bar so a refresh stays on it
try {
if (m.view) { wixLocation.queryParams.add({ view: String(m.view).slice(0, 32) }); if (m.arg) wixLocation.queryParams.add({ event: String(m.arg).slice(0, 64) }); else wixLocation.queryParams.remove(['event']); }
else wixLocation.queryParams.remove(['view', 'event']);
} catch (e) {}
} else if (m.type === 'call') {
      if (!ALLOWED.includes(m.fn) && !EXTRA[m.fn]) return reply({ type: 'result', id: m.id, ok: false, error: 'Unknown action' });
      try {
        const data = await (EXTRA[m.fn] || mga[m.fn])(...(m.args || []));
        // The live site hides the words of a thrown error, so a refusal comes back as { say: 'plain words' } (backend/say.js) and is shown as the message (Dec 30 2026).
        reply(data && data.say ? { type: 'result', id: m.id, ok: false, error: String(data.say) } : { type: 'result', id: m.id, ok: true, data });
      } catch (e) {
        const msg = String((e && e.message) || e);
        reply({ type: 'result', id: m.id, ok: false, error: /permission|forbidden|not logged/i.test(msg) ? 'Please log in again.' : msg });
      }
    } else if (m.type === 'login') {
      try {
        const r = await mga.rosterLogin(m.lastName, m.ghin, undefined, m.email);
        if (!r.ok) return reply({ type: 'loginResult', ok: false, needEmail: !!r.needEmail, message: r.message });
        await authentication.applySessionToken(r.sessionToken);
        reply({ type: 'loginResult', ok: true });
      } catch (e) {
        reply({ type: 'loginResult', ok: false, message: 'Log in failed. Please try again or use "Having trouble logging in?"' });
      }
    } else if (m.type === 'codeSend') {
      // Email-code log-in for members with no GHIN number on file (Kevin, Dec 15 2026)
      try { const r = await mga.loginCodeSend(m.lastName, m.email); reply({ type: 'codeSendResult', ok: !!r.ok, message: r.message }); }
      catch (e) { reply({ type: 'codeSendResult', ok: false, message: 'We could not send a code just now. Please try again.' }); }
    } else if (m.type === 'codeLogin') {
      try {
        const r = await mga.loginCodeVerify(m.lastName, m.email, m.code, m.ghin);
        if (!r.ok) return reply({ type: 'loginResult', ok: false, message: r.message });
        await authentication.applySessionToken(r.sessionToken);
        reply({ type: 'loginResult', ok: true });
      } catch (e) {
        reply({ type: 'loginResult', ok: false, message: 'Log in failed. Please try again or use "Having trouble logging in?"' });
      }
    } else if (m.type === 'logout') {
      authentication.logout();
      // Club link, or a signed-in Sterling MGA member on plain /members (Kevin, Dec 7 2026: never back to a Birdie Board
      // Solutions page): back to the club's own sign-in.
      const club = clubParam() || brandClub;
      wixLocation.to(club ? '/members?club=' + club : '/members');
    }
  });
  // Waits (at most 2.5 s) for the club look, so the page is first drawn without the Birdie Board Solutions header.
  return within(dressed, 2500);
});
