// The video link in the member log-in email (/members?club=sterling-mga&video=log-in): the video shows inside the log-in
// box, not behind it, on a phone and a computer (Dec 28 2026).
// usage: node tests/local/loginvid.mjs <members.html> [screenshot folder]
import { createRequire } from 'module'; import path from 'path';
const { chromium } = createRequire(import.meta.url)('playwright');
const [,, html, shots] = process.argv; let bad = 0;
const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const b = await chromium.launch();
for (const [w, h] of [[320, 640], [390, 844], [1280, 800]]) for (const video of ['log-in', '']) {
  const p = await b.newPage({ viewport: { width: w, height: h } }); const errs = []; p.on('pageerror', e => errs.push(e.message));
  // the club's look answers a little later than the page, as on the live site: that is when the log-in box moves into its pop-up
  await p.addInitScript(`addEventListener('message',function(e){var m=e.data||{};if(!m.bb)return;
    if(m.type==='ready'){var im={bb:1,type:'init',loggedIn:false,view:'',club:'sterling-mga',base:'https://example.invalid',prefill:{video:'${video}'}};postMessage(im,'*');setTimeout(function(){postMessage(im,'*')},600)}
    if(m.type==='call'){var d=m.fn==='howToLoginVideo'?{url:'https://example.invalid/v.mp4'}:m.fn==='clubBrand'?{id:'sterling-mga',title:'Sample Club MGA',logoUrl:'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2220%22 height=%2224%22/%3E',primaryColor:'#1F3A2B',accentColor:'#C9A227'}:null;
      setTimeout(function(){postMessage({bb:1,type:'result',id:m.id,ok:true,data:d},'*')},m.fn==='clubBrand'?1200:100)}});`);
  await p.goto('file://' + path.resolve(html)); await p.waitForTimeout(3500);
  const r = await p.evaluate(() => { const pop = document.getElementById('clPop'), pl = document.getElementById('lvPlayer'), v = pl && pl.querySelector('video');
    const box = v && v.getBoundingClientRect(), x = box && box.left + box.width / 2, y = box && Math.max(5, box.top + 20), hit = box && document.elementFromPoint(x, Math.min(y, innerHeight - 5));
    return { pop: !!pop, video: !!v, inPop: !!(pop && pl && pop.contains(pl)), onTop: !!(hit && pl.contains(hit)), hit: hit && (hit.id || hit.className || hit.tagName), btn: [...document.querySelectorAll('#lvBtn')].filter(e => e.offsetParent).length, form: !!document.getElementById('ln'), wide: document.documentElement.scrollWidth - innerWidth }; });
  if (shots) await p.screenshot({ path: path.join(shots, `lv-${w}-${video || 'plain'}.png`) });
  if (video) ok(r.pop && r.video && r.inPop && r.onTop && r.btn === 0 && r.form && r.wide <= 0 && !errs.length, `${w} email link: video in the log-in box, nothing over it ` + JSON.stringify([r, errs]));
  else ok(r.pop && !r.video && r.btn === 1 && r.form && r.wide <= 0 && !errs.length, `${w} plain page: log-in box and the Watch button as before ` + JSON.stringify([r, errs]));
  await p.close();
}
await b.close(); console.log(bad ? bad + ' FAIL' : 'all ok'); process.exit(bad ? 1 : 0);
