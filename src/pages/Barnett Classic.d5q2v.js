// Birdie Board Solutions client page: barnett-classic. The embed #html1 shows the shared client app (public/clientApp.js);
// data and admin-only saves come from backend/clients.web.js.
import { clientData, clientSave } from 'backend/clients.web';
import { APP_HTML } from 'public/clientApp';
import wixLocation from 'wix-location';

const ORG = 'barnett-classic';

$w.onReady(function () {
  const frame = $w('#html1');
  let data = null;
  frame.onMessage(async (event) => {
    const m = event.data || {};
    if (m.type === 'bbs-view') { if (m.view) { wixLocation.queryParams.add(m.arg ? { view: String(m.view), arg: String(m.arg) } : { view: String(m.view) }); if (!m.arg) wixLocation.queryParams.remove(['arg']); } else { wixLocation.queryParams.remove(['view', 'arg']); } return; }
    if (m.type === 'bbs-navq') { const q = wixLocation.query || {}; frame.postMessage({ type: 'bbs-nav', view: q.view || '', arg: q.arg || '' }); return; }
    if (m.type === 'bbs-loader') {
      frame.postMessage({ type: 'bbs-app', html: APP_HTML });
    } else if (m.type === 'bbs-ready') {
      if (!data) {
        for (let i = 0; i < 3 && !data; i++) {
          try { data = await clientData(ORG); } catch (e) { if (i === 2) { frame.postMessage({ type: 'bbs-data', data: { ok: false, error: 'Could not load right now. Please refresh the page.' } }); return; } await new Promise(r => setTimeout(r, 1500)); }
        }
      }
      frame.postMessage({ type: 'bbs-data', data });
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
});
