import { MGA_BOARD_HTML } from 'public/mgaBoardApp';
import wixLocation from 'wix-location';
// Board page — bridges the #board embed to backend/board.web.js (board admins only; checked on the server).
import * as board from 'backend/board.web';
import { authentication } from 'wix-members-frontend';
import wixSeoFrontend from 'wix-seo-frontend';
import { clubBrand } from 'backend/mga.web';
import { hideBbsHeader, within, MGA_META } from 'public/mgaHeader';
import { cameByMga, leftMga, mgaDoor } from 'public/mgaDoor'; // Kevin, Dec 30 2026: the MGA log-in shows MGA things only

const BBS_LOADER_ID = '9c35bb_13238a34ab8b9aa707d904093d73274d';
const BBS_LOADER_URL = 'https://www-birdieboardsolutions-com.filesusr.com/html/' + BBS_LOADER_ID + '.html';

$w.onReady(function () {
  const el = $w('#board');
  // Kevin, Dec 5 2026: MGA Admin looks like MGA Home (the club's look). The site header's Birdie Board Solutions logo picture
  // is hidden on this page, as on the Sterling MGA link of /members; the board is the Sterling MGA's only.
  // Kevin, Dec 21 2026: nothing of Birdie Board Solutions at the top of any MGA page: the logo picture and the site's Log In
  // bar are hidden (public/mgaHeader.js), and the browser tab reads "<club> Admin", not "Board | Birdie Board Solutions".
  hideBbsHeader($w);
  const brandP = clubBrand('sterling-mga').catch(() => null);
  const titled = brandP.then((b) => (b && b.title ? wixSeoFrontend.setTitle(b.title + ' Admin') : null)).catch(() => null);
  // The board is the Sterling MGA's only: mark the page so the site CSS drops the empty header band (public/mgaHeader.js MGA_META).
  const marked = wixSeoFrontend.setMetaTags([MGA_META('sterling-mga')]).catch(() => null);
  // The app shows the club's look signed out too (block bbs-clubhead): it gets the club's brand from here.
  const sendClub = () => brandP.then((b) => { if (b && b.title) { try { el.postMessage({ type: 'bbs-club', brand: { title: b.title, logoUrl: b.logoUrl || '', primaryColor: b.primaryColor, accentColor: b.accentColor } }); } catch (e) { } } });
  // Embed loader set from code (Dec 1 2026): the page's embed is pointed at the small loader file (the same file the client
  // pages' embeds use), which asks this page code for the app HTML kept in GitHub. A GitHub publish can put back an older
  // copy of the editor embed; this keeps the page on the GitHub app either way. Skipped when the embed is already the loader.
  try { if (!String(el.src || '').includes(BBS_LOADER_ID)) el.src = BBS_LOADER_URL; } catch (e) { }
  const reply = (m) => el.postMessage(Object.assign({ bb: 1 }, m));
  reply({ type: 'init', loggedIn: authentication.loggedIn(), base: String(wixLocation.baseUrl || ''), door: mgaDoor() ? 'mga' : '' });
  sendClub();
  el.onMessage(async (event) => {
    const m = event.data || {};
    // Embed loader: the app's HTML lives in public/ (GitHub) and is sent here on request.
    if (m.type === 'bbs-loader') { el.postMessage({ type: 'bbs-app', html: MGA_BOARD_HTML }); return; }
    if (!m.bb) return;
    // Navigation rule (same as /members): land at the top of the screen; keep the open screen in the address so a refresh reopens it.
    if (m.type === 'top') { try { el.scrollTo(); } catch (e) { } return; }
    if (m.type === 'view') { try { const add = {}, rem = []; [['view', m.view], ['arg', m.arg], ['ev', m.ev]].forEach(([k, v]) => { if (v === undefined || v === null || v === '') rem.push(k); else add[k] = String(v); }); if (Object.keys(add).length) wixLocation.queryParams.add(add); if (rem.length) wixLocation.queryParams.remove(rem); } catch (e) { } return; }
    if (m.type === 'navq') { const q = wixLocation.query || {}; reply({ type: 'navr', view: String(q.view || ''), arg: String(q.arg || ''), ev: String(q.ev || '') }); return; }
    if (m.type === 'ready') { sendClub(); return reply({ type: 'init', loggedIn: authentication.loggedIn(), base: String(wixLocation.baseUrl || ''), door: mgaDoor() ? 'mga' : '' }); }
    if (m.type === 'nav' && (/^\/ryder-cup\?cup=mga(&event=[A-Za-z0-9_-]{1,76})?$/.test(String(m.to)) || ['/dashboard','/members','/dashboard?view=c~list','/members?club=sterling-mga'].includes(m.to))) { wixLocation.to(m.to); return; } // the last one: owner's Clients tile
    // Kevin, Dec 7 2026 (no Birdie Board Solutions front door for Sterling MGA members): the board is the Sterling MGA's only,
    // so 'Log off and log in again' (block bbs-door) logs off and opens the Sterling MGA site (club link), never the home page.
    if (m.type === 'logout') { leftMga(); try { await authentication.logout(); } catch (e) { } wixLocation.to('/members?club=sterling-mga'); return; }
    // Pro shop log-in (Kevin, Dec 15 2026): pro shop staff type last name + email, get a 6-digit code by email, and are signed
    // in here (backend board.web.js boardProCodeSend / boardProCodeLogin; the list is on Board & roles). Then the page reloads.
    if (m.type === 'proCodeSend') { try { const r = await board.boardProCodeSend(m.lastName, m.email); reply({ type: 'proCodeResult', step: 'send', ok: !!r.ok, message: r.message }); } catch (e) { reply({ type: 'proCodeResult', step: 'send', ok: false, message: 'We could not send a code just now. Please try again.' }); } return; }
    if (m.type === 'proCodeLogin') {
      try {
        const r = await board.boardProCodeLogin(m.lastName, m.email, m.code);
        if (!r.ok) return reply({ type: 'proCodeResult', step: 'login', ok: false, message: r.message });
        cameByMga();
        await authentication.applySessionToken(r.sessionToken);
        reply({ type: 'proCodeResult', step: 'login', ok: true, message: 'Logged in.' });
        wixLocation.to(String(wixLocation.url || '/board'));
      } catch (e) { reply({ type: 'proCodeResult', step: 'login', ok: false, message: 'Log in failed. Please try again.' }); }
      return;
    }
    // ownerStatus (Dec 1 2026): tells the owner's Clients tile whether to show; it only answers owner yes/no for the signed-in member
    if (m.type !== 'call' || !(/^board[A-Z]/.test(m.fn) || m.fn === 'ownerStatus') || /^boardProCode/.test(m.fn) || typeof board[m.fn] !== 'function') return;
    // The live site hides the words of a thrown error, so a refusal comes back as { say: 'plain words' } (backend/say.js) and is shown as the message.
    try { const data = await board[m.fn](...(m.args || [])); reply(data && data.say ? { type: 'result', id: m.id, ok: false, error: String(data.say) } : { type: 'result', id: m.id, ok: true, data }); }
    catch (e) { reply({ type: 'result', id: m.id, ok: false, error: String((e && e.message) || e) }); }
  });
  return within(Promise.all([titled, marked]), 2500);
});
