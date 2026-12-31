// Birdie Board Solutions — Bill Henry's events home (Nov 28 2026, Kevin's order): when Bill lands on his event
// home he sees his two events — the Bill Henry Ryder Cup (/ryder-cup) and the Weekend Rack (/bill-henrys-rack).
// The embed #html1 shows the small page below; tapping a tile opens that event's page.
import wixLocation from 'wix-location';
import { clientPage } from 'public/clientPage';

const HUB_HTML = "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>Bill Henry's events</title><style>\nhtml,body{margin:0;background:#f6f5ef;color:#16202a;font:17px/1.45 -apple-system,BlinkMacSystemFont,\"Segoe UI\",sans-serif}\n.top{display:flex;align-items:center;gap:12px;padding:14px 16px;background:#14213d;color:#fff;border-bottom:4px solid #c9a227}\n.mk{width:50px;height:50px;border-radius:12px;background:#c9a227;color:#14213d;display:flex;align-items:center;justify-content:center;font-weight:900}\nh1{margin:0;font-size:21px}h1 small{display:block;font-size:16px;font-weight:500;opacity:.9}\n.wrap{max-width:760px;margin:0 auto;padding:18px 14px;display:grid;gap:14px}\n.tile{display:block;width:100%;text-align:left;border:2px solid #c9a227;border-radius:18px;background:#fff;padding:18px;cursor:pointer;font:inherit;color:inherit}\n.tile:hover,.tile:focus-visible{outline:3px solid #14213d;outline-offset:2px}\n.tile .k{font-size:16px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#7a5a00}.tile .n{font-size:23px;font-weight:800;margin:4px 0}.tile .d{color:#4d5862;font-size:16px}\n.go{display:inline-block;margin-top:10px;background:#14213d;color:#fff;border-radius:12px;padding:10px 16px;font-weight:800}\n@media (prefers-color-scheme:dark){html,body{background:#11161c;color:#e8ecef}.tile{background:#18202a;color:#e8ecef}.tile .d{color:#a6b0b9}.tile .k{color:#e0c060}}\n</style></head><body>\n<div class=\"top\"><span class=\"mk\" aria-hidden=\"true\">BH</span><h1>Bill Henry's events<small>Sterling Country Club · organizer Bill Henry</small></h1></div>\n<div class=\"wrap\">\n<button type=\"button\" class=\"tile\" data-to=\"/ryder-cup\"><div class=\"k\">🏆 Team match play</div><div class=\"n\">Bill Henry Ryder Cup</div><div class=\"d\">Red vs Blue. Captains, coin toss, snake draft, pairings, live board, results and money.</div><span class=\"go\">Open the Ryder Cup ›</span></button>\n<button type=\"button\" class=\"tile\" data-to=\"/bill-henrys-rack\"><div class=\"k\">⛳ Every Saturday & Sunday</div><div class=\"n\">Weekend Rack</div><div class=\"d\">About 8 tee times from 10 AM. Who's in, groups by Bill's numbers with draws, scores, team games (Front 9, Back 9, Overall 1 ball, Par 3s) and skins. The buy-in is on its Setup page.</div><span class=\"go\">Open the Weekend Rack ›</span></button>\n</div>\n<script>document.querySelectorAll('[data-to]').forEach(function(b){b.onclick=function(){try{window.parent.postMessage({bb:1,type:'nav',to:b.getAttribute('data-to')},'*')}catch(e){}}});</script>\n</body></html>";
const PAGES = ['/ryder-cup', '/bill-henrys-rack'];

$w.onReady(function () {
  const frame = $w('#html1');
  const page = clientPage($w, frame, "Bill Henry's events"); // tab name, no gap under the header
  frame.onMessage((event) => {
    const m = event.data || {};
    if (m.type === 'bbs-loader') { frame.postMessage({ type: 'bbs-app', html: HUB_HTML }); return; }
    if (m.bb && m.type === 'nav' && PAGES.includes(m.to)) { wixLocation.to(m.to); return; }
  });
  return page.ready;
});
