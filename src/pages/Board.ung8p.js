import { MGA_BOARD_HTML } from 'public/mgaBoardApp';
import wixLocation from 'wix-location';
// Board page — bridges the #board embed to backend/board.web.js (board admins only; checked on the server).
import * as board from 'backend/board.web';
import { authentication } from 'wix-members-frontend';

$w.onReady(function () {
  const el = $w('#board');
  // App HTML lives in GitHub (public/*App.js), served by backend http-functions get_bbsApp.
  // Switch the embed to it only if it answers, so the page never goes blank.
  (async () => { try { const u = String(wixLocation.baseUrl || '') + '/_functions/bbsApp/mgaboard'; const r = await fetch(u); if (r.ok) el.src = u; } catch (e) { } })();
  // App HTML comes from GitHub (public/mgaBoardApp.js) via backend http-functions get_bbsApp.
  const reply = (m) => el.postMessage(Object.assign({ bb: 1 }, m));
  reply({ type: 'init', loggedIn: authentication.loggedIn(), base: String(wixLocation.baseUrl || '') });
  el.onMessage(async (event) => {
    const m = event.data || {};
    // Embed loader: the app's HTML lives in public/ (GitHub) and is sent here on request.
    if (m.type === 'bbs-loader') { el.postMessage({ type: 'bbs-app', html: MGA_BOARD_HTML }); return; }
    if (!m.bb) return;
    // Navigation rule (same as /members): land at the top of the screen; keep the open screen in the address so a refresh reopens it.
    if (m.type === 'top') { try { el.scrollTo(); } catch (e) { } return; }
    if (m.type === 'view') { try { const add = {}, rem = []; [['view', m.view], ['arg', m.arg], ['ev', m.ev]].forEach(([k, v]) => { if (v === undefined || v === null || v === '') rem.push(k); else add[k] = String(v); }); if (Object.keys(add).length) wixLocation.queryParams.add(add); if (rem.length) wixLocation.queryParams.remove(rem); } catch (e) { } return; }
    if (m.type === 'navq') { const q = wixLocation.query || {}; reply({ type: 'navr', view: String(q.view || ''), arg: String(q.arg || ''), ev: String(q.ev || '') }); return; }
    if (m.type === 'ready') return reply({ type: 'init', loggedIn: authentication.loggedIn(), base: String(wixLocation.baseUrl || '') });
    if (m.type === 'nav' && ['/dashboard','/members'].includes(m.to)) { wixLocation.to(m.to); return; }
    if (m.type !== 'call' || !/^board[A-Z]/.test(m.fn) || typeof board[m.fn] !== 'function') return;
    try { reply({ type: 'result', id: m.id, ok: true, data: await board[m.fn](...(m.args || [])) }); }
    catch (e) { reply({ type: 'result', id: m.id, ok: false, error: String((e && e.message) || e) }); }
  });
});
