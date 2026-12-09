// B117 — page code for the Wix page /charity-calculator (Kevin makes the empty page in the Wix Studio editor with ONE
// HTML embed, id #html1, holding the same embed loader file the client pages use; then this file goes in
// src/pages/<Charity Calculator page file>.js). The app is src/public/calcApp.js (CALC_HTML); it saves and sends nothing.
// "Send me this" copies the numbers and the page opens the contact page (/contact).
import wixLocation from 'wix-location';
import { CALC_HTML } from 'public/calcApp';

$w.onReady(function () {
  const frame = $w('#html1');
  frame.onMessage((event) => {
    const m = event.data || {};
    if (m.type === 'bbs-loader') return frame.postMessage({ type: 'bbs-app', html: CALC_HTML });
    if (m.type === 'calc-send') return wixLocation.to('/contact');
  });
});
