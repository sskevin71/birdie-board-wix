// Birdie Board Solutions client page: willett-2man. The embed #html1 shows the shared client app (public/clientApp.js);
// data and admin-only saves come from backend/clients.web.js.
import { clientData, clientSave, storeGet, storeList, storeSet, storeMerge, storeDelete, storeCanEdit, storeMe } from 'backend/clients.web';
// Full Willett event page (Nov 28 2026): the embed shows the full app unless ?classic=1; the full app's data calls come through STORE_FNS.
const STORE_FNS = { storeGet, storeList, storeSet, storeMerge, storeDelete, storeCanEdit, storeMe };
import { APP_HTML } from 'public/clientApp';
import { WILLETT_HTML } from 'public/willettApp';
import wixLocation from 'wix-location';
import { clientPage } from 'public/clientPage';
import { holeMap, withHoleMap } from 'public/holeMapPage'; // the Hole map button on an event or game at a course with a map (Kevin, Dec 31 2026)

const ORG = 'willett-2man';

$w.onReady(function () {
  const frame = $w('#html1');
  let data = null;
  let loading = null;
  const page = clientPage($w, frame, 'Willett 2-Man Challenge', () => { data = null; }); // tab name, no gap under the header, plain sign-in note
  const map = holeMap($w, frame);
  frame.onMessage(async (event) => {
    const m = event.data || {};
    if (map(m)) return;
    if (page(m)) return;
    if (m.type === 'bbs-view') { if (m.view) { wixLocation.queryParams.add(m.arg ? { view: String(m.view), arg: String(m.arg) } : { view: String(m.view) }); if (!m.arg) wixLocation.queryParams.remove(['arg']); } else { wixLocation.queryParams.remove(['view', 'arg']); } return; }
    if (m.type === 'bbs-navq') { const q = wixLocation.query || {}; frame.postMessage({ type: 'bbs-nav', view: q.view || '', arg: q.arg || '' }); return; }
    if (m.bb && m.type === 'call') {
      const fn = STORE_FNS[m.fn];
      if (!fn) { frame.postMessage({ type: 'result', id: m.id, ok: false, error: 'Unknown action' }); return; }
      try { const data = await fn(...(Array.isArray(m.args) ? m.args : [])); frame.postMessage({ type: 'result', id: m.id, ok: true, data }); }
      catch (e) { frame.postMessage({ type: 'result', id: m.id, ok: false, error: String((e && e.message) || e) }); }
      return;
    }
    if (m.bb && m.type === 'back') { wixLocation.to('/willett-2man?classic=1'); return; }
    if (m.type === 'bbs-loader') { const classic = String((wixLocation.query || {}).classic || '') === '1'; frame.postMessage({ type: 'bbs-app', html: classic ? APP_HTML : WILLETT_HTML.replace('"__BBS_Q__"', JSON.stringify({ tab: String((wixLocation.query || {}).tab || '').replace(/[^a-z]/g, '').slice(0, 20) })) }); } else if (m.type === 'bbs-ready') {
      // bbs-askdata: the app asks again until data arrives; share one load, give up on a hung call after 15 s, never answer with nothing.
      if (!data) {
        if (!loading) loading = (async () => {
          for (let i = 0; i < 3 && !data; i++) {
            try { const r = await Promise.race([clientData(ORG), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 15000))]); if (r) data = r; } catch (e) { /* try again */ }
            if (!data && i < 2) await new Promise(r => setTimeout(r, 1500));
          }
        })().finally(() => { loading = null; });
        await loading;
      }
      frame.postMessage({ type: 'bbs-data', data: withHoleMap(data) || { ok: false, error: 'Could not load right now. Please refresh the page.' } });
    } else if (m.type === 'bbs-save') {
      let r;
      try { r = await clientSave(ORG, m.collection, m.id, m.patch); } catch (e) { r = { ok: false, error: String(e && e.message ? e.message : e) }; }
      data = null;
      frame.postMessage({ type: 'bbs-saved', reqId: m.reqId, ok: !!(r && r.ok), error: r && r.error });
    } else if (m.type === 'bbs-back') {
      wixLocation.to('/');
    } else if (m.type === 'bbs-tell') {
      wixLocation.to('/contact');
    } else if (m.type === 'bbs-scroll') {
      frame.scrollTo();
    }
  });
  return page.ready;
});
