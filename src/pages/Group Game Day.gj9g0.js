// Birdie Board Solutions — Group Game Day and Fun Golf Association page (Nov 28 2026). The embed #html1 shows the full event page (public/groupsApp);
// its data calls come through STORE_FNS (backend/clients.web.js store functions, BBSStore). Members' rows elsewhere are never touched.
import { storeGet, storeList, storeSet, storeMerge, storeDelete, storeCanEdit, storeMe, storeIsOwner } from 'backend/clients.web';
import { GROUPS_HTML } from 'public/groupsApp';
import wixLocation from 'wix-location';
import { clientPage } from 'public/clientPage';
import { holeMap } from 'public/holeMapPage'; // the Hole map button on an event or game at a course with a map (Kevin, Dec 31 2026)

const STORE_FNS = { storeGet, storeList, storeSet, storeMerge, storeDelete, storeCanEdit, storeMe, storeIsOwner };
const clean = (v) => String(v || '').replace(/[^a-z0-9-]/gi, '').slice(0, 20);

$w.onReady(function () {
  const frame = $w('#html1');
  const map = holeMap($w, frame);
  const page = clientPage($w, frame, clean((wixLocation.query || {}).kind) === 'fga' ? 'Fun Golf Association' : 'Group Game Day'); // tab name, no gap under the header, plain sign-in note
  frame.onMessage(async (event) => {
    const m = event.data || {};
    if (map(m)) return;
    if (page(m)) return;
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
      frame.postMessage({ type: 'bbs-app', html: GROUPS_HTML.replace('"__BBS_Q__"', JSON.stringify({ kind: clean(q.kind) === 'fga' ? 'fga' : '', tab: clean(q.tab) })) });
      return;
    }
    if (m.type === 'bbs-scroll') { try { frame.scrollTo(); } catch (e) {} }
  });
  return page.ready;
});
