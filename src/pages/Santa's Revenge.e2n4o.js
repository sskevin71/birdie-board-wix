// Birdie Board Solutions — Santa's Revenge 3-Man Scramble page (Nov 28 2026). The embed #html1 shows the full event page (public/santaApp);
// its data calls come through STORE_FNS (backend/clients.web.js store functions, BBSStore). Members' rows elsewhere are never touched.
import { storeGet, storeList, storeSet, storeMerge, storeDelete, storeCanEdit, storeMe, storeIsOwner } from 'backend/clients.web';
import { SANTA_HTML } from 'public/santaApp';
import wixLocation from 'wix-location';
import { mgaEventPage } from 'public/mgaEventPage';

const STORE_FNS = { storeGet, storeList, storeSet, storeMerge, storeDelete, storeCanEdit, storeMe, storeIsOwner };
const clean = (v) => String(v || '').replace(/[^a-z0-9-]/gi, '').slice(0, 20);

$w.onReady(function () {
  const frame = $w('#html1');
  // Sterling MGA event (Kevin, Dec 21 2026: no Birdie Board Solutions in the header or at the top of any MGA page): the marker
  // lets the site CSS hide the site header, the blank band and the floating Tell Kevin; the club logo, Ask the Board, a plain
  // sign-in note and Back to MGA Home come from public/mgaEventPage.js and block bbs-mgaev in the app.
  const mga = true ? mgaEventPage(frame, "Santa's Revenge · Sterling MGA") : null;
  frame.onMessage(async (event) => {
    const m = event.data || {};
    if (mga && await mga(m)) return;
    if (m.bb && m.type === 'call') {
      const fn = STORE_FNS[m.fn];
      if (!fn) { frame.postMessage({ type: 'result', id: m.id, ok: false, error: 'Unknown action' }); return; }
      try { const data = await fn(...(Array.isArray(m.args) ? m.args : [])); frame.postMessage({ type: 'result', id: m.id, ok: true, data }); }
      catch (e) { frame.postMessage({ type: 'result', id: m.id, ok: false, error: String((e && e.message) || e) }); }
      return;
    }
    if (m.bb && m.type === 'back') { wixLocation.to('/dashboard'); return; }
    if (m.type === 'bbs-loader') {
      const q = wixLocation.query || {};
      frame.postMessage({ type: 'bbs-app', html: SANTA_HTML.replace('"__BBS_Q__"', JSON.stringify({ tab: clean(q.tab) })) });
      return;
    }
    if (m.type === 'bbs-scroll') { try { frame.scrollTo(); } catch (e) {} }
  });
  return mga ? mga.ready : undefined;
});
