// Birdie Board Solutions client home: signature-brand-strategies. The embed #html1 shows the client home app (HOME_HTML in public/clientApp.js);
// data and admin-only saves come from backend/clients.web.js (clientHome, clientHomeSave).
import { clientHome, clientHomeSave, consultantHome, consultantClient, consultantClientAddEvent, consultantClientCopyEvent, consultantAddClient, consultantLibrary, consultantLibraryLoad, consultantClientStage, consultantClientProposal, consultantClientOutreach } from 'backend/clients.web';
import { HOME_HTML } from 'public/clientApp';
import wixLocation from 'wix-location';
import { session } from 'wix-storage-frontend';
import { clubBrand } from 'backend/mga.web';
import { clientBrandPage } from 'public/clientBrandPage';
import { signInNote } from 'public/signInNote';

const ORG = 'signature-brand-strategies';

$w.onReady(function () {
  const frame = $w('#html1');
  // SBS-001 (Kevin, Dec 6 2026): Sheldra's logo out front (tab title, link picture, header logo hidden, logo in the app).
  const brandMsg = clientBrandPage($w, frame, clubBrand(ORG), { client: true, top: true });
  let data = null;
  let loading = null;
  const signIn = signInNote({ postMessage: (m) => { if (m.type === 'bbs-signed') data = null; frame.postMessage(m); } }); // Sign in button when signed out
  frame.onMessage(async (event) => {
    const m = event.data || {};
    if (brandMsg(m) || signIn(m)) return;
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
    } else if (m.type === 'bbs-cons-client') {
      // SBS-005 piece 2: a client's own screen inside the desk (backend checks she is a consultant of that client)
      const org = String(m.org || '');
      let r; try { r = await consultantClient(org); } catch (e) { r = { ok: false, error: 'Could not open this client. Please try again.' }; }
      frame.postMessage({ type: 'bbs-cons-client', org, data: r || { ok: false, error: 'Could not open this client.' } });
    } else if (m.type === 'bbs-cons-add' || m.type === 'bbs-cons-copy') {
      const org = String(m.org || ''), copy = m.type === 'bbs-cons-copy';
      let r; try { r = copy ? await consultantClientCopyEvent(org, String(m.event || ''), String(m.date || '')) : await consultantClientAddEvent(org, m.patch || {}); } catch (e) { r = { ok: false, error: 'Could not save. Please try again.' }; }
      data = null; // the desk counts change: reload them on the next visit
      frame.postMessage({ type: 'bbs-cons-done', what: copy ? 'copy' : 'add', ok: !!(r && r.ok), error: r && r.error, eventId: r && r.eventId });
    } else if (m.type === 'bbs-cons-addclient') {
      // SBS-006: Add client (backend checks she is a consultant of this consultancy; nothing is sent)
      let r; try { r = await consultantAddClient(ORG, m.patch || {}); } catch (e) { r = { ok: false, error: 'Could not add the client. Please try again.' }; }
      data = null;
      frame.postMessage({ type: 'bbs-cons-added', ok: !!(r && r.ok), error: r && r.error, id: r && r.id, title: r && r.title, eventId: r && r.eventId });
    } else if (m.type === 'bbs-cons-lib') {
      // DESK-004 step 1a (Dec 7 2026): the consultants-only Library (backend checks Kevin or a consultant of this company; read only)
      const o = m.opts || {};
      let r; try { r = await consultantLibrary(ORG, { q: String(o.q || '').slice(0, 80), tab: String(o.tab || ''), contact: !!o.contact, type: String(o.type || '').slice(0, 80), ind: String(o.ind || '').slice(0, 80) }); } catch (e) { r = { ok: false, error: 'Could not open the Library. Please try again.' }; }
      frame.postMessage({ type: 'bbs-cons-lib', data: r || { ok: false, error: 'Could not open the Library.' } });
    } else if (m.type === 'bbs-cons-libload') {
      // DESK-004 step 1b (K-SBS-9): Kevin loads the desk's Library file, one part a message (backend: Kevin only)
      let r; try { r = await consultantLibraryLoad(ORG, Array.isArray(m.rows) ? m.rows.slice(0, 300) : []); } catch (e) { r = { ok: false, error: 'Could not load this part. Please try again.' }; }
      frame.postMessage({ type: 'bbs-cons-libloaded', part: m.part, data: r || { ok: false, error: 'Could not load this part.' } });
    } else if (m.type === 'bbs-cons-prop') {
      // DESK-004 step 3 (Dec 9 2026): save the proposal draft / mark it sent (backend checks she is a consultant of that client; nothing is sent)
      const org = String(m.org || '');
      let r; try { r = await consultantClientProposal(org, m.patch || null, m.sent === true ? true : m.sent === false ? false : undefined); } catch (e) { r = { ok: false, error: 'Could not save. Please try again.' }; }
      data = null;
      frame.postMessage({ type: 'bbs-cons-proped', org, ok: !!(r && r.ok), error: r && r.error, proposal: r && r.proposal, stage: r && r.stage, sent: m.sent });
    } else if (m.type === 'bbs-cons-out') {
      // DESK-004 step 2b (Dec 9 2026): add a Library sponsor to a client's outreach list, or take one off (backend checks she is a consultant of that client; nothing is sent)
      const org = String(m.org || ''), action = m.action === 'remove' ? 'remove' : 'add';
      let r; try { r = await consultantClientOutreach(org, action, String(m.libId || '').slice(0, 200)); } catch (e) { r = { ok: false, error: 'Could not save. Please try again.' }; }
      frame.postMessage({ type: 'bbs-cons-outed', org, action, ok: !!(r && r.ok), error: r && r.error, outreach: r && r.outreach, name: r && r.name });
    } else if (m.type === 'bbs-cons-stage') {
      // DESK-004 step 4 (Dec 7 2026): Pipeline stage and next step for one client (backend checks she is a consultant of it)
      const org = String(m.org || '');
      let r; try { r = await consultantClientStage(org, { stage: String(m.stage || ''), nextStep: String(m.nextStep || '').slice(0, 200) }); } catch (e) { r = { ok: false, error: 'Could not save. Please try again.' }; }
      frame.postMessage({ type: 'bbs-cons-staged', org, ok: !!(r && r.ok), error: r && r.error, stage: r && r.stage, nextStep: r && r.nextStep });
    } else if (m.type === 'bbs-cons-viewas') {
      // SBS-007 (Dec 7 2026): View as an admin of her client: My Event Center opens as that person (Viewing as bar, Exit).
      // Kept for this browser session only; every My Event Center call re-checks on the server (consultantViewAs).
      const org = String(m.org || ''), email = String(m.email || '').trim().toLowerCase();
      if (/^[a-z0-9-]{1,80}$/i.test(org) && /^[^@\s]{1,100}@[^@\s]{1,100}$/.test(email)) {
        try { session.setItem('bbsViewAs', JSON.stringify(m.owner ? { name: String(m.name || '').slice(0, 80), email } : { name: String(m.name || '').slice(0, 80), email, orgId: org, cons: 1 })); } catch (e) { }
        wixLocation.to('/dashboard');
      }
    } else if (m.type === 'bbs-cons-page') {
      const pg = String(m.page || '');
      if (/^\/[a-z0-9-]+$/i.test(pg)) wixLocation.to(pg);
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
