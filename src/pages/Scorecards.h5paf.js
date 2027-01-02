// Birdie Board Solutions — Scorecards page (/scorecards?event=<eventId>) for ANY event, any organization.
// The embed #html1 shows the capture + live board app (public/captureApp.js). All reads/writes go through
// the existing scorecard functions in backend/mga.web.js, which check who may capture/edit on the server.
import { storeSterlingLookup, charityTvRaised } from 'backend/clients.web';
import * as mga from 'backend/mga.web';
import { APP_HTML } from 'public/captureApp';
import { authentication } from 'wix-members-frontend';
import wixLocation from 'wix-location';
import wixWindowFrontend from 'wix-window-frontend';
import { clientBrandPage } from 'public/clientBrandPage';
import { holeMap } from 'public/holeMapPage'; // the Hole map button on an event or game at a course with a map (Kevin, Dec 31 2026)
import { hideBbsLogo, showBbsLogo, isMgaClub, within } from 'public/mgaHeader';
import { askTheBoard } from 'backend/askBoard.web'; // Ask the Board on a Sterling MGA event's scores page (block bbs-askb-cap, Dec 21 2026)

const ALLOWED = ['captureAccess', 'captureScoringTime', 'captureInfo', 'captureUpload', 'captureRead', 'captureSave', 'liveLeaderboard', 'setEntryHandicap', 'holesInfo', 'holesSave', 'roundCourses', 'roundsMine', 'roundStart', 'roundInfo', 'roundSave', 'roundAddPlayer', 'roundRemove', 'roundCourseInfo', 'roundSetTee', 'holesSetTee', 'holesSides', 'roundSides', 'teeShots', 'golferIndex']; // Nov 27 2026: hole-by-hole scoring

$w.onReady(function () {
  const frame = $w('#html1');
  const eventId = String(wixLocation.query.event || '').slice(0, 100);
  // SBS-001 (Kevin, Dec 6 2026): the HFD Golf Classic live board carries its client's logo; every other event's page is unchanged (eventBrand answers null).
  // Kevin, Dec 21 2026: /scorecards?club=sterling-… (a Sterling MGA member's "play a round now", no event) carries the club look.
  const club = String(wixLocation.query.club || '').trim().toLowerCase().slice(0, 50);
  const brandMsg = clientBrandPage($w, frame, eventId ? mga.eventBrand(eventId) : (isMgaClub(club) ? mga.clubBrand(club) : null));
  // Kevin, Dec 21 2026: no Birdie Board Solutions at the top of a Sterling MGA event's page. The header's logo picture is
  // hidden until the event's brand is known (masterPage leaves this page alone), then shown again only for other events.
  // Back, Sign in and the sign-in message on an MGA event go to the Sterling MGA's own pages, never Birdie Board Solutions ones.
  let mgaClub = '';
  if (eventId || isMgaClub(club)) hideBbsLogo($w);
  const dressed = brandMsg.ready.then((b) => { mgaClub = b && isMgaClub(b.id) ? String(b.id).toLowerCase() : ''; if (!b) showBbsLogo($w); return b; });
  const init = () => frame.postMessage({ type: 'init', eventId, loggedIn: authentication.loggedIn(), view: String(wixLocation.query.view || ''), group: String(wixLocation.query.group || '').slice(0, 60), mgaClub: isMgaClub(club), round: String(wixLocation.query.round || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 80), base: String(wixLocation.baseUrl || '') });
  const map = holeMap($w, frame);
  frame.onMessage(async (event) => {
    const m = event.data || {};
    if (brandMsg(m)) return;
    if (map(m)) return;
    // Navigation rule: land at the top of the embed and keep the open tab in the address (?view=live).
    // Play a round now (Nov 27 2026): the open round's id is kept in the address (?round=<id>), so a refresh stays on it and the link can be shared.
if (m.bb && m.type === 'round') { try { const id = String(m.id || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 80); if (id) wixLocation.queryParams.add({ round: id }); else wixLocation.queryParams.remove(['round']); } catch (e) {} return; }
if (m.bb && m.type === 'top') { try { frame.scrollTo(); } catch (e) {} return; }
    // Clubhouse TV: keep ?view=tv in the address, and tell the embed how tall the visitor's screen is.
    if (m.bb && m.type === 'view' && m.view === 'tv') { try { wixLocation.queryParams.add({ view: 'tv' }); } catch (e) {} return; }
    if (m.bb && m.type === 'tv-size') { try { wixWindowFrontend.getBoundingRect().then((r) => frame.postMessage({ type: 'tv-size', h: r.window.height, w: r.window.width })).catch(() => {}); } catch (e) {} return; }
    // Refresh keeps "Check the scores": the open group number is kept in the address (?review=<n>) and handed back to the embed when it asks.
    if (m.bb && m.type === 'review') { try { const n = String(m.n == null ? '' : m.n).replace(/[^0-9]/g, '').slice(0, 3); if (n) wixLocation.queryParams.add({ review: n }); else wixLocation.queryParams.remove(['review']); } catch (e) {} return; }
    if (m.bb && m.type === 'review-get') { try { frame.postMessage({ type: 'bbs-review', n: String(wixLocation.query.review || '').replace(/[^0-9]/g, '').slice(0, 3) }); } catch (e) {} return; }
    if (m.bb && m.type === 'view') { try { if (m.view === 'live') wixLocation.queryParams.add({ view: 'live' }); else wixLocation.queryParams.remove(['view']); } catch (e) {} return; }
    if (m.type === 'bbs-loader') {
      frame.postMessage({ type: 'bbs-app', html: APP_HTML });
    } else if (m.type === 'ready') {
      init();
    } else if (m.type === 'call') {
      // Sterling member look-up (Nov 28 2026): type a name on the new-round screen, pick the member, his index fills in.
      if (m.fn === 'storeSterlingLookup') { try { const data = await storeSterlingLookup(...(Array.isArray(m.args) ? m.args : [])); frame.postMessage({ type: 'result', id: m.id, ok: true, data }); } catch (e) { frame.postMessage({ type: 'result', id: m.id, ok: false, error: String((e && e.message) || e) }); } return; }
      // B115 TV part (Dec 10 2026): raised so far on a charity event's Clubhouse TV (read only; answers {charity:false} for other events).
      if (m.fn === 'charityTvRaised') { try { const data = await charityTvRaised(...(Array.isArray(m.args) ? m.args.slice(0, 1) : [])); frame.postMessage({ type: 'result', id: m.id, ok: true, data }); } catch (e) { frame.postMessage({ type: 'result', id: m.id, ok: false, error: String((e && e.message) || e) }); } return; }
      // Ask the Board (Dec 21 2026): only on a Sterling MGA page; the note goes to the board's inbox (mgasccinfo@gmail.com).
      if (m.fn === 'askTheBoard') { try { const f = Object.assign({}, (Array.isArray(m.args) ? m.args[0] : null) || {}); if (!mgaClub) throw new Error('Unknown action'); f.club = mgaClub; const data = await askTheBoard(f); frame.postMessage({ type: 'result', id: m.id, ok: true, data }); } catch (e) { frame.postMessage({ type: 'result', id: m.id, ok: false, error: String((e && e.message) || e) }); } return; }
      if (!ALLOWED.includes(m.fn)) { frame.postMessage({ type: 'result', id: m.id, ok: false, error: 'Unknown action' }); return; }
      try {
        const data = await mga[m.fn](...(Array.isArray(m.args) ? m.args : []));
        // The live site hides the words of a thrown error, so a refusal comes back as { say: 'plain words' } (backend/say.js) and is shown as the message.
        frame.postMessage(data && data.say ? { type: 'result', id: m.id, ok: false, error: String(data.say) } : { type: 'result', id: m.id, ok: true, data });
      } catch (e) {
        const msg = String((e && e.message) || e);
        frame.postMessage({ type: 'result', id: m.id, ok: false, error: /permission|forbidden|not logged/i.test(msg) ? (mgaClub ? 'Please sign in.' : 'Please sign in to Birdie Board Solutions.') : msg });
      }
    } else if (m.type === 'login') {
      // A Sterling MGA member signs in on the club's own page (last name + GHIN), never the Birdie Board Solutions log-in.
      if (mgaClub) { wixLocation.to('/members?club=' + mgaClub); return; }
      authentication.promptLogin({ mode: 'login' }) /* Kevin, Nov 24 2026: open the log-in form first, not sign-up */.then(init).catch(() => {});
    } else if (m.type === 'back') {
      wixLocation.to(mgaClub ? '/members?club=' + mgaClub : '/dashboard'); // an MGA event: back to MGA Home
    } else if (m.type === 'tell') {
      wixLocation.to('/contact');
    }
  });
  authentication.onLogin(() => init());
  if (!eventId && !isMgaClub(club)) showBbsLogo($w);
  // Waits (at most 2.5 s) for the event's brand, so the page is first drawn without the Birdie Board Solutions header.
  return within(dressed, 2500);
});
