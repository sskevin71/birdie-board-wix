// Birdie Board Solutions — Charity golf tournament organizer page (Nov 28 2026). First event: the 2027 Houston Firefighters
// Charity Golf Classic (Sheldra). The embed #html1 shows the organizer page (public/charityApp): Add sponsor, sponsor levels,
// who's signed up, fees, extras, contests, donations and money. Data: Events.gameSettings.charity through charityGet / charitySave
// (organizers only can change anything). Nothing is sent or charged from this page.
import { charityGet, charitySave, storeSterlingLookup, charitySponsorStats, charitySponsorRequest, charitySponsorAnswer } from 'backend/clients.web';
import { CHARITY_HTML } from 'public/charityApp';
import wixLocation from 'wix-location';
import { clubBrand } from 'backend/mga.web';
import { clientBrandPage } from 'public/clientBrandPage';
import { holeMap } from 'public/holeMapPage'; // the Hole map button on an event or game at a course with a map (Kevin, Dec 31 2026)

const FNS = { charityGet, charitySave, storeSterlingLookup, charitySponsorStats, charitySponsorRequest, charitySponsorAnswer };
const clean = (v) => String(v || '').replace(/[^a-z0-9-]/gi, '').slice(0, 60);

$w.onReady(function () {
  const frame = $w('#html1');
  // SBS-001 (Kevin, Dec 6 2026): the HFD page carries Signature Brand Strategies' logo (HFD is run by SBS and has no logo of its own).
  const brandMsg = clientBrandPage($w, frame, clubBrand('hfd-golf-classic'), { client: true, top: true });
  const map = holeMap($w, frame);
  frame.onMessage(async (event) => {
    const m = event.data || {};
    if (map(m)) return;
    if (brandMsg(m)) return;
    if (m.bb && m.type === 'call') {
      const fn = FNS[m.fn];
      if (!fn) { frame.postMessage({ type: 'result', id: m.id, ok: false, error: 'Unknown action' }); return; }
      try { const data = await fn(...(Array.isArray(m.args) ? m.args : [])); frame.postMessage({ type: 'result', id: m.id, ok: true, data }); }
      catch (e) { frame.postMessage({ type: 'result', id: m.id, ok: false, error: String((e && e.message) || e) }); }
      return;
    }
    if (m.bb && m.type === 'back') { wixLocation.to('/dashboard'); return; }
    if (m.type === 'bbs-loader') {
      const q = wixLocation.query || {};
      frame.postMessage({ type: 'bbs-app', html: CHARITY_HTML.replace('"__BBS_Q__"', JSON.stringify({ event: clean(q.event) || '2027-hfd-golf-classic', tab: clean(q.tab), count: q.bbscount === '1' ? 1 : undefined, page: '/' + (wixLocation.path || []).join('/') })) });
      return;
    }
    if (m.type === 'bbs-scroll') { try { frame.scrollTo(); } catch (e) {} }
  });
});
