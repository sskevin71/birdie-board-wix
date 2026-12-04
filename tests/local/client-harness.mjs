// Local sample-data harness for the shared client page app (src/public/clientApp.js, export APP_HTML: Cox Classic,
// Barnett Classic, Willett 2-Man, Le Triomphe, Signature Brand Strategies). The app talks to its page with
// `bbs-…` messages (no `bb` flag), so it has its own small host here.
//   node tests/local/codec2.mjs dec src/public/clientApp.js APP_HTML /tmp/client.html   (app file -> HTML)
//   node tests/local/cl-compact.mjs /tmp/client.html                                    (checks, PASS/FAIL)
//   node tests/local/codec2.mjs enc src/public/clientApp.js APP_HTML /tmp/client.html   (HTML -> app file)
// The mocks file (cl-mocks.js) defines `var CLIENT = { trip: {...}, tripPlayer: {...}, willett: {...}, letriomphe: {...} }`:
// each is what backend clientData() answers; `home` and `homeVisitor` are what clientHome() answers for the client home app (HOME_HTML; test ho-compact.mjs). Saves are kept in window.__saves and answered ok.
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
export async function openClient(htmlFile, mocksFile, which, width = 390, view = '') {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width, height: width < 700 ? 844 : 800 } });
  const mocks = fs.readFileSync(mocksFile, 'utf8');
  await page.addInitScript(`(function(){
    window.__saves=[];window.__msgs=[];
    ${mocks}
    var DATA=CLIENT[${JSON.stringify(which)}];
    addEventListener('message',function(e){var m=e.data||{};if(!m.type||!/^bbs-/.test(m.type))return;
      if(/^bbs-(data|saved|nav|app)$/.test(m.type))return;
      window.__msgs.push(m.type);
      if(m.type==='bbs-ready')postMessage({type:'bbs-data',data:JSON.parse(JSON.stringify(DATA))},'*');
      else if(m.type==='bbs-navq')postMessage({type:'bbs-nav',view:${JSON.stringify(view)},arg:''},'*');
      else if(m.type==='bbs-home-save'){window.__saves.push({home:1,patch:m.patch});var o=JSON.parse(JSON.stringify(DATA.org)),hm=JSON.parse(JSON.stringify(DATA.home));Object.keys(m.patch||{}).forEach(function(k){if(/^(logoUrl|primaryColor|accentColor)$/.test(k))o[k]=m.patch[k];else hm[k]=m.patch[k]});postMessage({type:'bbs-saved',reqId:m.reqId,ok:true,org:o,home:hm},'*')}
      else if(m.type==='bbs-save'){window.__saves.push({collection:m.collection,id:m.id,patch:m.patch});postMessage({type:'bbs-saved',reqId:m.reqId,ok:true},'*')}
    });})();`);
  const errs = []; page.on('pageerror', e => errs.push(String(e.message)));
  await page.goto('file://' + path.resolve(htmlFile));
  await page.waitForTimeout(1500);
  return { browser, page, errs };
}
