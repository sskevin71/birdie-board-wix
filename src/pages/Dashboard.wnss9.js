// Organizer Dashboard page (My Event Center) — one tile per event or group. Bridges the #board embed (the dashboard UI)
// to backend/board.web.js organizerHome (board admins only). Owner tools (All sites, View as, owner log) build OWN-1:
// every owner call is checked on the server against Kevin's Wix member ID; this page only passes messages along.
import { EVENT_CENTER_HTML } from 'public/eventCenterApp';
import { TRIP_DESK_JS } from 'public/tripDeskApp'; // Kevin, Dec 31 2026: running a golf trip (people, payments, hotel or house, golf days, cost)
import { QR_READ_JS } from 'public/qrReadApp';
import { consultantDesk } from 'backend/clients.web'; // SBS-004 step 3: consultant desk tile
import { playerStatsMine } from 'backend/playerStats.web'; // KS-003: My Stats on a player page (her own stats rounds only)
import { playerCalGet, playerCalSave, playerPrepCourse, playerTrophyRead } from 'backend/playerCal.web'; // KS-004: My Events calendar on a player page (her own picks only)
import { organizerHome, organizerSaveGroupAdmins, organizerUploadScorecard, organizerPrintSheet, groupScorecards, groupSaveCardPrefs, myTrips, publicEvents, myGroups, groupPage, groupSaveEvent, groupSetupLog, groupUploadImage, groupCourseSearch, groupCourseList, courseHandicapAt, groupPlayingTo, groupAddEvent, tripRooms, tripSetPublicBalances, groupPickRoommate, groupUnpairRoom, groupContests, groupSaveContests, groupPairings, groupSavePairings, groupGuests, groupAddGuest, groupSetGuestHcp, groupRemoveGuest, groupSetGuestContact, groupImportPreview, groupImportApply, groupCopyEvent, groupFormatList, groupFormatLookup, groupFind, groupAsk, groupAsks, groupAskAnswer,
  ownerStatus, ownerSites, ownerViewAs, ownerAsMyGroups, ownerAsGroupPage, ownerAsTripRooms, ownerAuditList, ownerSetShowOwner,
  ownerClient, ownerBoardCheck, consultantViewAs, consultantAsMyGroups, consultantAsGroupPage, consultantAsTripRooms, tripDesk, tripDo, myEventsAllowed, ownerAsTripDesk, consultantAsTripDesk } from 'backend/board.web'; // OWN-2 (Dec 1 2026): the owner's Clients tile; both are checked on the server against Kevin's Wix member ID
import { gamesPage, gamesAnswer, gamesVote, gamesHost } from 'backend/games.web'; // Kevin, Dec 25 2026: a golfer's own games page; every call is checked on the server
import { clubBrand } from 'backend/mga.web';
import { within } from 'public/mgaHeader';
import { mgaDoor, leftMga, directLink, MGA_HOME } from 'public/mgaDoor'; // Kevin, Dec 30 2026: the MGA log-in shows MGA things only
import { clubView, markPage } from 'public/clubLook'; // Kevin, Dec 29 2026: a golf club's screens here wear the club's look, not the Birdie Board Solutions header
import { holeMap } from 'public/holeMapPage'; // the Hole map button on an event or game at a course with a map (Kevin, Dec 31 2026)
import { authentication } from 'wix-members-frontend';
import wixSeoFrontend from 'wix-seo-frontend';
import wixLocation from 'wix-location';
import wixData from 'wix-data';
import wixWindowFrontend from 'wix-window-frontend';
import { session } from 'wix-storage-frontend';

// Where each tile goes on this site
const ROUTES = { board: '/board', members: '/members' };
// Client pages the owner's All sites list can open
const CLIENT_PATHS = ['/board', '/members', '/cox-classic', '/willett-2man', '/le-triomphe-club', '/ryder-cup', '/santas-revenge', '/member-guest', '/golf-trip', '/group-game-day', '/bill-henrys-rack', '/bill-henry', '/hfd-golf-classic', '/barnett-classic', '/signature-brand-strategies', '/scorecards'];
// bbs-grouphome (Nov 25 2026, Kevin's order): a group whose real home is its own client page opens that page instead of the bare group screen.
// Add a group here as  'group id': '/its-page'.  Only the group screen itself (no event picked) is sent on.
const GROUP_HOMES = { 'le-triomphe': '/le-triomphe-club', 'willett-2man': '/willett-2man', 'bill-henry-ryder-cup': '/bill-henry', 'hfd-golf-classic': '/hfd-golf-classic' }; // Nov 28 2026: Willett and the Bill Henry Ryder Cup open their full event pages
function bbsGroupHome(view) {
  let v = String(view || '');
  try { v = decodeURIComponent(v); } catch (e) { }
  const p = v.split('~');
  return (p[0] === 'g' && p[1] && !p[2] && GROUP_HOMES[p[1]]) || '';
}
const decodeSafe = (v) => { try { return decodeURIComponent(String(v || '')); } catch (e) { return String(v || ''); } };
const VA_KEY = 'bbsViewAs';
// While viewing as an admin, saves still go through as Kevin; this is where each save takes the "viewing as" note for the owner log
const VA_ARG = { groupSaveEvent: 3, groupAddEvent: 2, groupPickRoommate: 4, groupUnpairRoom: 3, groupSaveContests: 3, groupSavePairings: 3, groupAddGuest: 4, groupSetGuestHcp: 4, groupRemoveGuest: 3, groupSetGuestContact: 4, groupImportApply: 5, groupCopyEvent: 3, tripDo: 4 };

function viewAs() { try { const v = session.getItem(VA_KEY); return v ? JSON.parse(v) : null; } catch (e) { return null; } }

const BBS_LOADER_ID = '9c35bb_13238a34ab8b9aa707d904093d73274d';
const BBS_LOADER_URL = 'https://www-birdieboardsolutions-com.filesusr.com/html/' + BBS_LOADER_ID + '.html';

$w.onReady(function () {
  // A games link (sent by text) shows its own name in the message and stays out of search engines.
  if ((wixLocation.query || {}).games) { try { wixSeoFrontend.setTitle('Golf games: who is in? | Birdie Board Solutions'); wixSeoFrontend.setMetaTags([{ name: 'robots', content: 'noindex, nofollow' }, { property: 'og:title', content: 'Golf games: who is in?' }]); } catch (e) { } }
  const ui = $w('#board');
  // Embed loader set from code (Dec 1 2026): the page's embed is pointed at the small loader file (the same file the client
  // pages' embeds use), which asks this page code for the app HTML kept in GitHub. A GitHub publish can put back an older
  // copy of the editor embed; this keeps the page on the GitHub app either way. Skipped when the embed is already the loader.
  try { if (!String(ui.src || '').includes(BBS_LOADER_ID)) ui.src = BBS_LOADER_URL; } catch (e) { }
  const map = holeMap($w, ui);
  const send = (msg) => ui.postMessage(Object.assign({ bb: 1 }, msg));
  const club = clubView($w, clubBrand, send);
  const dressed = club.show((wixLocation.query || {}).view);
  // Kevin, Dec 30 2026: "MGA members that sign in with the MGA login should only see MGA stuff." Whoever came in by the MGA log-in
  // goes to MGA Home from here, whatever button or link led here. Not the platform owner, and not a link to one group he was sent.
  let ownP = null;
  const toMga = async () => {
    if (!mgaDoor() || directLink(wixLocation.query)) return false;
    ownP = ownP || ownerStatus().catch(() => ({}));
    const o = await ownP;
    if (o && (o.owner || o.viewAs)) return false;
    if (await myEventsAllowed().catch(() => false)) return false; // Kevin, Dec 31 2026: a member whose roster row has My Events on (backend/oneLogin.js)
    wixLocation.to(MGA_HOME);
    return true;
  };
  const load = async () => {
    if (!authentication.loggedIn()) return send({ type: 'data', ok: false, needLogin: true });
    if (await toMga()) return;
    let va = viewAs();
    // View as follows the owner from page to page (Dec 3 2026): it is kept on the server, so coming back here from the MGA or
    // MGA admin page (or opening a new tab) is still "viewing as" until he taps Exit.
    let own = await ownerStatus().catch(() => ({ owner: false }));
    if (!va && own && own.viewAs) { va = { name: String(own.viewAs.name || ''), email: String(own.viewAs.email || '') }; try { session.setItem(VA_KEY, JSON.stringify(va)); } catch (e) { } }
    if (va && va.cons) { // SBS-007: a consultant viewing as an admin of her client (the server checks every call)
      try { const data = await consultantViewAs(va); return send({ type: 'data', ok: true, data }); }
      catch (e) { session.removeItem(VA_KEY); va = null; }
    }
    if (va) {
      try { const data = await ownerViewAs(va); return send({ type: 'data', ok: true, data }); }
      catch (e) { session.removeItem(VA_KEY); own = await ownerStatus({ exit: true }).catch(() => ({ owner: false })); } // not the owner (or the admin is gone): back to his own page
    }
    // Trip pages for players: everyone signed in gets their own trips; organizers also get their tiles.
    const trips = await myTrips().catch(() => ({ trips: [] }));
    const ownerInfo = own && own.owner ? { build: own.build } : null;
    try {
      const data = await organizerHome();
      data.myTrips = trips.trips || [];
      data.mga = (trips.me && trips.me.mga) || null;
      data.ownerInfo = ownerInfo;
      data.consDesk = ownerInfo ? null : await consultantDesk().catch(() => null);
      send({ type: 'data', ok: true, data });
    } catch (e) {
      const consDesk = ownerInfo ? null : await consultantDesk().catch(() => null);
      return send({ type: 'data', ok: true, data: { me: trips.me, limited: true, traveler: true, myOrgs: [], capture: [], groupAdmins: {}, myTrips: trips.trips, mga: (trips.me && trips.me.mga) || null, ownerInfo, consDesk } });
    }
  };
  // backend/games.web.js answers a refusal as { say }, because the live site hides the words of a thrown error.
  const said = (f) => async (...a) => { const r = await f(...a).catch(() => { throw new Error('That did not go through. Try again.'); }); if (r && r.say) throw new Error(r.say); return r; };
  const gfn = (fn, args) => {
    const va = viewAs();
    if (va && va.cons) {
      if (fn === 'myGroups') return consultantAsMyGroups(va);
      if (fn === 'groupPage') return consultantAsGroupPage(va, ...args);
      if (fn === 'tripRooms') return consultantAsTripRooms(va, ...args);
      if (fn === 'tripDesk') return consultantAsTripDesk(va, ...args);
      if (VA_ARG[fn] !== undefined) { args = args.slice(0, VA_ARG[fn]); while (args.length < VA_ARG[fn]) args.push(undefined); args.push(va.name || va.email); }
    } else if (va) {
      if (fn === 'myGroups') return ownerAsMyGroups(va);
      if (fn === 'groupPage') return ownerAsGroupPage(va, ...args);
      if (fn === 'tripRooms') return ownerAsTripRooms(va, ...args);
      if (fn === 'tripDesk') return ownerAsTripDesk(va, ...args);
      if (VA_ARG[fn] !== undefined) { args = args.slice(0, VA_ARG[fn]); while (args.length < VA_ARG[fn]) args.push(undefined); args.push(va.name || va.email); }
    }
    const F = { myGroups, groupPage, groupScorecards, groupSaveCardPrefs, groupSaveEvent, groupSetupLog, groupUploadImage, groupCourseSearch, groupCourseList, courseHandicapAt, groupPlayingTo, groupAddEvent, tripRooms, tripDesk, tripDo, tripDeskApp: async () => TRIP_DESK_JS, qrReader: async () => QR_READ_JS, tripSetPublicBalances, groupPickRoommate, groupUnpairRoom, groupContests, groupSaveContests, groupPairings, groupSavePairings, groupGuests, groupAddGuest, groupSetGuestHcp, groupRemoveGuest, groupSetGuestContact, groupImportPreview, groupImportApply, groupCopyEvent, groupFormatList, groupFormatLookup, groupFind, groupAsk, groupAsks, groupAskAnswer, ownerSites, ownerAuditList, ownerSetShowOwner, ownerClient, ownerBoardCheck, playerStatsMine, playerCalGet, playerCalSave, playerPrepCourse, playerTrophyRead, gamesPage: said(gamesPage), gamesAnswer: said(gamesAnswer), gamesVote: said(gamesVote), gamesHost: said(gamesHost) }[fn];
    return F ? F(...args) : Promise.reject(new Error('Unknown action'));
  };
  ui.onMessage((event) => {
    const m = event.data || {};
    // Embed loader: the app's HTML lives in public/ (GitHub) and is sent here on request.
    if (m.type === 'bbs-loader') { ui.postMessage({ type: 'bbs-app', html: EVENT_CENTER_HTML }); return; }
    if (map(m)) return;
    if (!m.bb) return;
    if (m.type === 'clubviewq') { club.tell(); return; }
    // Navigation rule (same as /members): land at the top of the screen; keep the open screen in the address so a refresh reopens it.
    if (m.type === 'top') { try { ui.scrollTo(); } catch (e) { } return; }
    // bbs-grouphome: tile tap (view message) or arrival by link / QR / refresh (navq) for such a group goes to its client page.
    if (m.type === 'view' && bbsGroupHome(m.view)) { wixLocation.to(bbsGroupHome(m.view)); return; }
    if (m.type === 'navq' && bbsGroupHome(wixLocation.query && wixLocation.query.view)) { const to = bbsGroupHome(wixLocation.query.view); try { wixLocation.queryParams.remove(['view']); } catch (e) { } wixLocation.to(to); return; }
    if (m.type === 'view') { club.show(m.view); try { if (m.view) wixLocation.queryParams.add({ view: String(m.view) }); else wixLocation.queryParams.remove(['view']); } catch (e) { } return; }
    // bbs-games: the private link of a golfer's games page (/dashboard?games=<key>&p=<golfer>). No log-in needed.
    if (m.type === 'gamesq') { const q = wixLocation.query || {}; send({ type: 'gamesKey', key: String(q.games || '').slice(0, 90), p: String(q.p || '').slice(0, 60), signed: authentication.loggedIn() }); return; }
    if (m.type === 'gamesHome') { try { wixLocation.queryParams.remove(['games', 'p']); } catch (e) { } return; }
    if (m.type === 'gamesMe') { try { if (m.p) wixLocation.queryParams.add({ p: String(m.p) }); else wixLocation.queryParams.remove(['p']); } catch (e) { } return; }
    if (m.type === 'navq') { send({ type: 'nav', view: String((wixLocation.query && wixLocation.query.view) || '') }); return; }
    // QR code per group: the embed asks for this site's address so the code it draws opens this same page.
    if (m.type === 'siteq') { send({ type: 'site', base: String(wixLocation.baseUrl || '') }); return; }
    if (m.type === 'ready') load();
    else if (m.type === 'go' && ROUTES[m.to]) wixLocation.to(ROUTES[m.to]);
    else if (m.type === 'goPath' && CLIENT_PATHS.includes(m.path)) wixLocation.to(m.path);
    else if (m.type === 'viewAs' && m.admin) { session.setItem(VA_KEY, JSON.stringify({ name: String(m.admin.name || ''), email: String(m.admin.email || '') })); load(); }
    else if (m.type === 'exitViewAs') { session.removeItem(VA_KEY); ownerStatus({ exit: true }).catch(() => null).then(load); }
    else if (m.type === 'playRound') wixLocation.to('/scorecards'); // Nov 27 2026: play a round now (no event): the Scorecards page with no event picked
else if (m.type === 'openCapture') { const id = String(m.event || ''); const live = m.view === 'live'; wixData.get('Events', id).then((ev) => !(ev && ev.organizationId === 'sterling-mga')).catch(() => true).then((neutral) => wixLocation.to(neutral || m.view === 'holes' ? '/scorecards?event=' + encodeURIComponent(id) + (live ? '&view=live' : m.view === 'holes' ? '&view=holes' : '') : '/members?view=' + (live ? 'live' : 'capture') + '&event=' + encodeURIComponent(id))); } // non-MGA events open the neutral Scorecards page (capture + live board)
    else if (m.type === 'gcall') gfn(m.fn, m.args || []).then((d) => { if (m.fn === 'tripDesk') markPage($w, 'bbs-bigtell', !!d && d.role === 'admin'); return d; }).then((d) => send({ type: 'gresult', id: m.id, ok: true, data: d })).catch((e) => send({ type: 'gresult', id: m.id, ok: false, error: String((e && e.message) || e) }));
    else if (m.type === 'geo') wixWindowFrontend.getCurrentGeolocation().then((p) => send({ type: 'geo', ok: true, lat: p.coords.latitude, lng: p.coords.longitude })).catch(() => send({ type: 'geo', ok: false }))
    else if (m.type === 'publicEvents') publicEvents().then((d) => send({ type: 'publicEvents', ok: true, data: d })).catch((e) => send({ type: 'publicEvents', ok: false, error: String((e && e.message) || e) }))
    else if (m.type === 'login') authentication.promptLogin({ mode: 'login' }) /* Kevin, Nov 24 2026: open the log-in form first, not sign-up */.then(() => { leftMga(); return load(); }).catch(() => null);
    else if (m.type === 'printSheet') organizerPrintSheet(m.eventId)
      .then((r) => send({ type: 'printData', ok: true, kind: m.kind, sheet: r }))
      .catch((e) => send({ type: 'printData', ok: false, error: String((e && e.message) || e) }));
    else if (m.type === 'uploadScorecard') organizerUploadScorecard(m.eventId, m.name, m.mime, m.data)
      .then((r) => send({ type: 'scorecardResult', ok: true, eventId: m.eventId, cards: r.cards, ref: m.ref }))
      .catch((e) => send({ type: 'scorecardResult', ok: false, eventId: m.eventId, ref: m.ref, error: String((e && e.message) || e) }));
    else if (m.type === 'saveAdmins') { const va = viewAs(); organizerSaveGroupAdmins(m.orgId, m.admins, va ? (va.name || va.email) : undefined)
      .then(() => { send({ type: 'adminsResult', ok: true }); return load(); })
      .catch((e) => send({ type: 'adminsResult', ok: false, error: String((e && e.message) || e) })); }
  });
  load();
  // A link straight to a club's screen waits (at most 2 s) for the club, so the Birdie Board Solutions header never shows first.
  return /^g~/.test(decodeSafe((wixLocation.query || {}).view)) ? within(dressed, 2000) : undefined;
});
