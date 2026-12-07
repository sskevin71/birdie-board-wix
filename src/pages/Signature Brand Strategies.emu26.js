// Birdie Board Solutions client home: signature-brand-strategies. The embed #html1 shows the client home app (HOME_HTML in public/clientApp.js);
// data and admin-only saves come from backend/clients.web.js (clientHome, clientHomeSave).
import { clientHome, clientHomeSave, consultantHome } from 'backend/clients.web';
import { HOME_HTML } from 'public/clientApp';
import wixLocation from 'wix-location';
import { clubBrand } from 'backend/mga.web';
import { clientBrandPage } from 'public/clientBrandPage';

const ORG = 'signature-brand-strategies';

$w.onReady(function () {
  const frame = $w('#html1');
  // SBS-001 (Kevin, Dec 6 2026): Sheldra's logo out front (tab title, link picture, header logo hidden, logo in the app).
  const brandMsg = clientBrandPage($w, frame, clubBrand(ORG));
  let data = null;
  let loading = null;
  frame.onMessage(async (event) => {
    const m = event.data || {};
    if (brandMsg(m)) return;
    if (m.type === 'bbs-view') { if (m.view) { wixLocation.queryParams.add(m.arg ? { view: String(m.view), arg: String(m.arg) } : { view: String(m.view) }); if (!m.arg) wixLocation.queryParams.remove(['arg']); } else { wixLocation.queryParams.remove(['view', 'arg']); } return; }
    if (m.type === 'bbs-navq') { const q = wixLocation.query || {}; frame.postMessage({ type: 'bbs-nav', view: q.view || '', arg: q.arg || '' }); return; }
    if (m.type === 'bbs-loader') {
      frame.postMessage({ type: 'bbs-app', html: HOME_HTML });
    } else if (m.type === 'bbs-ready') {
      // bbs-askdata: the app asks again until data arrives; share one load, give up on a hung call after 15 s, never answer with nothing.
      if (!data) {
        if (!loading) loading = (async () => {
          for (let i = 0; i < 3 && !data; i++) {
            try { const r = await Promise.race([clientHome(ORG), new Promise((_, no) => setTimeout(() => no(new Error('timeout')), 15000))]); if (r) data = r; } catch (e) { /* try again */ }
            // SBS-004 (Dec 7 2026): the consultant bar (block bbs-cons1) for a consultant of SBS or the owner; null for everyone else.
            if (data && data.ok && data.cons === undefined) { try { data.cons = await Promise.race([consultantHome(ORG), new Promise(ok => setTimeout(() => ok(null), 10000))]); } catch (e) { data.cons = null; } }
            if (!data && i < 2) await new Promise(r => setTimeout(r, 1500));
          }
        })().finally(() => { loading = null; });
        await loading;
      }
      frame.postMessage({ type: 'bbs-data', data: data || { ok: false, error: 'Could not load right now. Please refresh the page.' } });
    } else if (m.type === 'bbs-home-save') {
      let r;
      try { r = await clientHomeSave(ORG, m.patch); } catch (e) { r = { ok: false, error: String(e && e.message ? e.message : e) }; }
      data = null;
      frame.postMessage({ type: 'bbs-saved', reqId: m.reqId, ok: !!(r && r.ok), error: r && r.error, org: r && r.org, home: r && r.home });
    } else if (m.type === 'bbs-cons-go') {
      // SBS-004: a consultant's event opens in My Event Center (its group page, that event); Clients / desk tiles to their screens
      const org = String(m.org || ''), ev = String(m.event || '');
      if (/^[a-z0-9-]+$/i.test(org)) wixLocation.to('/dashboard?view=' + encodeURIComponent('g~' + org + '~' + (/^[a-z0-9-]+$/i.test(ev) ? ev : '')));
    } else if (m.type === 'bbs-manage') {
      wixLocation.to('/dashboard?view=' + encodeURIComponent('g~' + ORG + '~'));
    } else if (m.type === 'bbs-back') {
      wixLocation.to('/');
    } else if (m.type === 'bbs-tell') {
      wixLocation.to('/contact');
    } else if (m.type === 'bbs-scroll') {
      frame.scrollTo();
    }
  });
});
