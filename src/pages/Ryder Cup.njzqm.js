// Birdie Board Solutions — Ryder Cup page (Nov 28 2026). The embed #html1 shows the full event page (public/ryderApp);
// its data calls come through STORE_FNS (backend/clients.web.js store functions, BBSStore). Members' rows elsewhere are never touched.
import { storeGet, storeList, storeSet, storeMerge, storeDelete, storeCanEdit, storeMe, storeIsOwner } from 'backend/clients.web';
import { RYDER_HTML } from 'public/ryderApp';
import wixLocation from 'wix-location';
import { mgaEventPage } from 'public/mgaEventPage';
import { clientPage } from 'public/clientPage';
import { cupSwap, cupNamed } from 'public/cupPage';

const STORE_FNS = { storeGet, storeList, storeSet, storeMerge, storeDelete, storeCanEdit, storeMe, storeIsOwner };
const clean = (v) => String(v || '').replace(/[^a-z0-9-]/gi, '').slice(0, 20);

$w.onReady(function () {
  const frame = $w('#html1');
  // Sterling MGA event (Kevin, Dec 21 2026: no Birdie Board Solutions in the header or at the top of any MGA page): the marker
  // lets the site CSS hide the site header, the blank band and the floating Tell Kevin; the club logo, Ask the Board, a plain
  // sign-in note and Back to MGA Home come from public/mgaEventPage.js and block bbs-mgaev in the app.
  const isMga = String((wixLocation.query || {}).cup || '') === 'mga';
  // Kevin, Dec 31 2026: another Ryder Cup made on the board has its own page data, name, points and money (?event=<event id>, public/cupPage.js).
  const cup = cupSwap(isMga ? (wixLocation.query || {}).event : '');
  const titleP = cup.id ? storeGet(cup.doc).catch(() => null) : Promise.resolve(null);
  const mga = isMga ? mgaEventPage(frame, cup.id ? 'MGA Ryder Cup' : 'Sterling MGA Ryder Cup') : null;
  // Bill Henry's Ryder Cup (Kevin, Dec 25 2026): signed out, a plain sign-in note instead of the red load error (block bbs-signin).
  // Dec 29 2026: with its own tab name and no gap under the header, as every client event page (public/clientPage.js).
  const signIn = mga ? null : clientPage($w, frame, 'Bill Henry Ryder Cup');
  frame.onMessage(async (event) => {
    const m = event.data || {};
    if (mga && await mga(m)) return;
    if (signIn && signIn(m)) return;
    if (m.bb && m.type === 'call') {
      const fn = STORE_FNS[m.fn];
      if (!fn) { frame.postMessage({ type: 'result', id: m.id, ok: false, error: 'Unknown action' }); return; }
      try { const data = cup.swap(await fn(...cup.swap(Array.isArray(m.args) ? m.args : []))); frame.postMessage({ type: 'result', id: m.id, ok: true, data }); }
      catch (e) { frame.postMessage({ type: 'result', id: m.id, ok: false, error: String((e && e.message) || e) }); }
      return;
    }
    if (m.bb && m.type === 'back') { wixLocation.to(String((wixLocation.query || {}).cup || '') === 'mga' ? '/dashboard' : '/bill-henry'); return; }
    if (m.type === 'bbs-loader') {
      const q = wixLocation.query || {};
      const html = cup.id ? cupNamed(RYDER_HTML, ...(await titleP.then((d) => [d && d.name, d && d.course]))) : RYDER_HTML;
      frame.postMessage({ type: 'bbs-app', html: html.replace('"__BBS_Q__"', JSON.stringify({ cup: clean(q.cup) === 'mga' ? 'mga' : '', tab: clean(q.tab) })) });
      return;
    }
    if (m.type === 'bbs-scroll') { try { frame.scrollTo(); } catch (e) {} }
  });
  return mga ? mga.ready : signIn.ready;
});
