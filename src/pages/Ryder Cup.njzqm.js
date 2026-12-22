// Birdie Board Solutions — Ryder Cup page (Nov 28 2026). The embed #html1 shows the full event page (public/ryderApp);
// its data calls come through STORE_FNS (backend/clients.web.js store functions, BBSStore). Members' rows elsewhere are never touched.
import { storeGet, storeList, storeSet, storeMerge, storeDelete, storeCanEdit, storeMe, storeIsOwner } from 'backend/clients.web';
import { RYDER_HTML } from 'public/ryderApp';
import wixLocation from 'wix-location';
import wixSeoFrontend from 'wix-seo-frontend';
import { within, MGA_META } from 'public/mgaHeader';

const STORE_FNS = { storeGet, storeList, storeSet, storeMerge, storeDelete, storeCanEdit, storeMe, storeIsOwner };
const clean = (v) => String(v || '').replace(/[^a-z0-9-]/gi, '').slice(0, 20);

$w.onReady(function () {
  // Sterling MGA event (Kevin, Dec 21 2026: no Birdie Board Solutions in the header or at the top of any MGA page). The marker
  // lets the site CSS hide the site header, the blank band and the floating Tell Kevin (public/mgaHeader.js MGA_META).
  const mga = String((wixLocation.query || {}).cup || '') === 'mga';
  const marked = mga ? Promise.all([
    wixSeoFrontend.setTitle("Sterling MGA Ryder Cup").catch(() => null),
    wixSeoFrontend.setMetaTags([MGA_META('sterling-mga')]).catch(() => null),
  ]) : null;
  const frame = $w('#html1');
  frame.onMessage(async (event) => {
    const m = event.data || {};
    if (m.bb && m.type === 'call') {
      const fn = STORE_FNS[m.fn];
      if (!fn) { frame.postMessage({ type: 'result', id: m.id, ok: false, error: 'Unknown action' }); return; }
      try { const data = await fn(...(Array.isArray(m.args) ? m.args : [])); frame.postMessage({ type: 'result', id: m.id, ok: true, data }); }
      catch (e) { frame.postMessage({ type: 'result', id: m.id, ok: false, error: String((e && e.message) || e) }); }
      return;
    }
    if (m.bb && m.type === 'back') { wixLocation.to(String((wixLocation.query || {}).cup || '') === 'mga' ? '/dashboard' : '/bill-henry'); return; }
    if (m.type === 'bbs-loader') {
      const q = wixLocation.query || {};
      frame.postMessage({ type: 'bbs-app', html: RYDER_HTML.replace('"__BBS_Q__"', JSON.stringify({ cup: clean(q.cup) === 'mga' ? 'mga' : '', tab: clean(q.tab) })) });
      return;
    }
    if (m.type === 'bbs-scroll') { try { frame.scrollTo(); } catch (e) {} }
  });
  return marked ? within(marked, 2500) : undefined;
});
