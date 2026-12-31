// Birdie Board Solutions client page: le-triomphe. The embed #html1 shows the shared client app (public/clientApp.js);
// data and admin-only saves come from backend/clients.web.js.
import { clientData, clientSave } from 'backend/clients.web';
import { APP_HTML } from 'public/clientApp';
import wixLocation from 'wix-location';
import { clubBrand } from 'backend/mga.web';
import { clientBrandPage } from 'public/clientBrandPage';
import { within } from 'public/mgaHeader';
import { signInNote } from 'public/signInNote';
import { holeMap, withHoleMap } from 'public/holeMapPage'; // the hole map of the club's own course (Kevin, Dec 31 2026)

const ORG = 'le-triomphe';

$w.onReady(function () {
  const frame = $w('#html1');
  let data = null;
  let loading = null;
  // LT-001 (Kevin, Dec 6 2026): Le Triomphe's logo out front, as SBS-001 (tab title, link preview, header logo picture hidden, bbs-cbrand).
  const brandMsg = clientBrandPage($w, frame, clubBrand(ORG), { top: true, reset: () => { data = null; } }); // Dec 29 2026: the club's own bar leads (public/clubLook.js)
  const signIn = signInNote({ postMessage: (m) => { if (m.type === 'bbs-signed') data = null; frame.postMessage(m); } }); // Sign in button when signed out
  const map = holeMap($w, frame);
  frame.onMessage(async (event) => {
    const m = event.data || {};
    if (brandMsg(m) || signIn(m) || map(m)) return;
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
      frame.postMessage({ type: 'bbs-data', data: withHoleMap(data) || { ok: false, error: 'Could not load right now. Please refresh the page.' } });
    } else if (m.type === 'bbs-save') {
      let r;
      try { r = await clientSave(ORG, m.collection, m.id, m.patch); } catch (e) { r = { ok: false, error: String(e && e.message ? e.message : e) }; }
      data = null;
      frame.postMessage({ type: 'bbs-saved', reqId: m.reqId, ok: !!(r && r.ok), error: r && r.error });
    } else if (m.type === 'bbs-manage') {
      // LT-003 (Dec 7 2026): an admin opens a Le Triomphe event (the 2027 Cajun Four Ball, cfb-2027) in My Event Center
      const ev = String(m.event || '');
      if (/^[a-z0-9-]+$/i.test(ev)) wixLocation.to('/dashboard?view=' + encodeURIComponent('g~le-triomphe~' + ev));
    } else if (m.type === 'bbs-back') {
      wixLocation.to('/');
    } else if (m.type === 'bbs-tell') {
      wixLocation.to('/contact');
    } else if (m.type === 'bbs-scroll') {
      frame.scrollTo();
    }
  });
  return within(brandMsg.ready, 2500); // first drawn with the club's top, never the Birdie Board Solutions header
});
