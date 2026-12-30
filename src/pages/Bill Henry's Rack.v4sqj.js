// Birdie Board Solutions — Bill Henry's Weekend Rack page (Nov 28 2026). The embed #html1 shows the full event page (public/rackApp);
// its data calls come through STORE_FNS (backend/clients.web.js store functions, BBSStore). Members' rows elsewhere are never touched.
import { storeGet, storeList, storeSet, storeMerge, storeDelete, storeCanEdit, storeMe, storeIsOwner, storeSterlingLookup } from 'backend/clients.web';
import { RACK_HTML } from 'public/rackApp';
import wixLocation from 'wix-location';
import { clientPage } from 'public/clientPage';

const STORE_FNS = { storeGet, storeList, storeSet, storeMerge, storeDelete, storeCanEdit, storeMe, storeIsOwner, storeSterlingLookup };
const clean = (v) => String(v || '').replace(/[^a-z0-9-]/gi, '').slice(0, 20);

$w.onReady(function () {
  const frame = $w('#html1');
  const page = clientPage($w, frame, "Bill Henry's Weekend Rack"); // tab name, no gap under the header, plain sign-in note
  frame.onMessage(async (event) => {
    const m = event.data || {};
    if (page(m)) return;
    if (m.bb && m.type === 'call') {
      const fn = STORE_FNS[m.fn];
      if (!fn) { frame.postMessage({ type: 'result', id: m.id, ok: false, error: 'Unknown action' }); return; }
      try { const data = await fn(...(Array.isArray(m.args) ? m.args : [])); frame.postMessage({ type: 'result', id: m.id, ok: true, data }); }
      catch (e) { frame.postMessage({ type: 'result', id: m.id, ok: false, error: String((e && e.message) || e) }); }
      return;
    }
    if (m.bb && m.type === 'back') { wixLocation.to('/bill-henry'); return; }
    if (m.type === 'bbs-loader') {
      const q = wixLocation.query || {};
      frame.postMessage({ type: 'bbs-app', html: RACK_HTML.replace('"__BBS_Q__"', JSON.stringify({ tab: clean(q.tab) })) });
      return;
    }
    if (m.type === 'bbs-scroll') { try { frame.scrollTo(); } catch (e) {} }
  });
  return page.ready;
});
