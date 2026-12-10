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

const ALLOWED = ['captureAccess', 'captureInfo', 'captureUpload', 'captureRead', 'captureSave', 'liveLeaderboard', 'setEntryHandicap', 'holesInfo', 'holesSave', 'roundCourses', 'roundsMine', 'roundStart', 'roundInfo', 'roundSave', 'roundAddPlayer', 'roundRemove', 'roundCourseInfo', 'roundSetTee', 'holesSetTee']; // Nov 27 2026: hole-by-hole scoring

$w.onReady(function () {
  const frame = $w('#html1');
  const eventId = String(wixLocation.query.event || '').slice(0, 100);
  // SBS-001 (Kevin, Dec 6 2026): the HFD Golf Classic live board carries its client's logo; every other event's page is unchanged (eventBrand answers null).
  const brandMsg = clientBrandPage($w, frame, eventId ? mga.eventBrand(eventId) : null);
  const init = () => frame.postMessage({ type: 'init', eventId, loggedIn: authentication.loggedIn(), view: String(wixLocation.query.view || ''), group: String(wixLocation.query.group || '').slice(0, 60), round: String(wixLocation.query.round || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 80), base: String(wixLocation.baseUrl || '') });
  frame.onMessage(async (event) => {
    const m = event.data || {};
    if (brandMsg(m)) return;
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
      if (!ALLOWED.includes(m.fn)) { frame.postMessage({ type: 'result', id: m.id, ok: false, error: 'Unknown action' }); return; }
      try {
        const data = await mga[m.fn](...(Array.isArray(m.args) ? m.args : []));
        frame.postMessage({ type: 'result', id: m.id, ok: true, data });
      } catch (e) {
        const msg = String((e && e.message) || e);
        frame.postMessage({ type: 'result', id: m.id, ok: false, error: /permission|forbidden|not logged/i.test(msg) ? 'Please sign in to Birdie Board Solutions.' : msg });
      }
    } else if (m.type === 'login') {
      authentication.promptLogin({ mode: 'login' }) /* Kevin, Nov 24 2026: open the log-in form first, not sign-up */.then(init).catch(() => {});
    } else if (m.type === 'back') {
      wixLocation.to('/dashboard');
    } else if (m.type === 'tell') {
      wixLocation.to('/contact');
    }
  });
  authentication.onLogin(() => init());
});
