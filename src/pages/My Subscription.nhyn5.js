// Birdie Board Solutions — My Subscription page. The embed #html1 loads SUB_HTML; Stripe calls run in backend/stripe.web.js.
import wixLocation from 'wix-location';
import { SUB_HTML } from 'public/subscriptionApp';
import { startGolferCheckout, openBillingPortal, mySubscription } from 'backend/stripe.web';

$w.onReady(function () {
  const frame = $w('#html1');
  async function sendState() {
    const q = wixLocation.query || {};
    let state;
    try { state = await mySubscription(); } catch (e) { state = { ok: false, error: 'Please sign in to Birdie Board Solutions.' }; }
    frame.postMessage({ type: 'state', state, checkout: q.checkout || '' });
  }
  frame.onMessage(async (event) => {
    const m = event.data || {};
    if (m.type === 'bbs-loader') return frame.postMessage({ type: 'bbs-app', html: SUB_HTML });
    if (m.type === 'ready') return sendState();
    if (m.type === 'home') return wixLocation.to('/');
    let res;
    try {
      if (m.type === 'subscribe') res = await startGolferCheckout(m.interval);
      if (m.type === 'manage') res = await openBillingPortal();
    } catch (e) { res = { ok: false, error: 'Something went wrong. Please try again.' }; }
    if (res && res.ok && res.url) wixLocation.to(res.url);
    else if (res) frame.postMessage({ type: 'error', error: res.error });
  });
});
