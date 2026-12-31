// Birdie Board Solutions client page: barnett-classic. The embed #html1 shows the shared client app (public/clientApp.js);
// data and admin-only saves come from backend/clients.web.js.
import { clientData, clientSave } from 'backend/clients.web';
import { APP_HTML } from 'public/clientApp';
import wixLocation from 'wix-location';
import { clientPage } from 'public/clientPage';
import { holeMap, withHoleMap } from 'public/holeMapPage'; // the Hole map button on an event or game at a course with a map (Kevin, Dec 31 2026)
import { tripDeskPage } from 'public/tripDeskPage'; // Kevin, Dec 31 2026: pay by Zelle, and the organizer's people, rooms, golf days and cost

const ORG = 'barnett-classic';

$w.onReady(function () {
  const frame = $w('#html1');
  let data = null;
  let loading = null;
  const map = holeMap($w, frame);
  const page = clientPage($w, frame, 'Barnett Classic', () => { data = null; }); // tab name, no gap under the header, plain sign-in note
  const desk = tripDeskPage($w, frame, ORG, () => { data = null; });
  frame.onMessage(async (event) => {
    const m = event.data || {};
    if (page(m) || desk(m) || map(m)) return;
    if (m.type === 'bbs-view') { if (m.view) { wixLocation.queryParams.add(m.arg ? { view: String(m.view), arg: String(m.arg) } : { view: String(m.view) }); if (!m.arg) wixLocation.queryParams.remove(['arg']); } else { wixLocation.queryParams.remove(['view', 'arg']); } return; }
    if (m.type === 'bbs-navq') { const q = wixLocation.query || {}; frame.postMessage({ type: 'bbs-nav', view: q.view || '', arg: q.arg || '' }); return; }
    if (m.type === 'bbs-loader') {
      frame.postMessage({ type: 'bbs-app', html: APP_HTML });
    } else if (m.type === 'bbs-ready') {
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
      frame.postMessage({ type: 'bbs-data', data: data ? { ...withHoleMap(data), desk: true } : { ok: false, error: 'Could not load right now. Please refresh the page.' } });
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
