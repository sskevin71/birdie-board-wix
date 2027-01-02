// Local sample-data harness for the signed-in screens (the agent cannot sign in on the live site).
// Loads an app's HTML as a top-level page (so parent === window) and answers its `call` / `gcall`
// messages from a mocks file that defines `var MOCK = { fnName: value | function(...args) }`.
//   node tests/local/codec.mjs dec src/public/mgaBoardApp.js /tmp/board.html   (app file -> HTML)
//   node tests/local/board-compact.mjs /tmp/board.html                          (checks, PASS/FAIL)
//   node tests/local/codec.mjs enc src/public/mgaBoardApp.js /tmp/board.html   (HTML -> app file)
//   Client page app (Cox Classic, Barnett Classic, Willett 2-Man classic view, Le Triomphe): its own harness, see client-harness.mjs (codec2.mjs, cl-mocks.js, cl-compact.mjs).
//   /board Club money, Money and Board & roles (block bbs-bd1, kept in bd-block.html, apply name `bd`, then btn-apply.mjs): board-money-compact.mjs; board-heights.mjs prints every /board screen's height.
//   Members portal: same with src/public/membersApp.js and tests/local/mem-home.mjs (home), mem-lists.mjs (list screens) or mem-more.mjs (pairings, live board, account, rules, chat, ballot); sample data: mem-mocks.js.
//   My Event Center: same with src/public/eventCenterApp.js and tests/local/ec-compact.mjs, ec-home.mjs, ec-forms.mjs, ec-clients.mjs (the owner's Clients screens) ec-charity.mjs (a charity event's Set up / edit event screen), ec-charity-page.mjs (a charity event's page), ec-contests.mjs (the Contests card) ec-top.mjs (the short top of a group page and the 2-Man match rows), ec-edit.mjs (the Edit event screen) or ec-trip.mjs (the Barnett Classic / Cox Classic trip panel and the Event day panel) (sample data: ec-mocks.js); signed out: ec-find.mjs (ec-out-mocks.js).
//   The six big event apps (tripApp, groupsApp, willettApp, ryderApp, santaApp, mgApp): node tests/local/pe-compact.mjs src/public/tripApp.js (no dec step; sample store pe-mocks.js). Their compact blocks live in pe-shell.html and pe-body.html; after editing one, run node tests/local/pe-apply.mjs to put it into all six app files.
//   Scorecards app (src/public/captureApp.js): node tests/local/sc-compact.mjs (no dec step; sample data cap-mocks.js). Its compact block lives in sc-body.html; after editing it run node tests/local/sc-apply.mjs.
// A mocks file may also define `var HOST = function(m, post){...}` to answer the page's other messages
// (My Event Center gets its home data as a `data` message: see ec-mocks.js).
// Needs Playwright (NODE_PATH or a local install). Calls with no mock answer with an error and
// are listed in window.__unknown.
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
export async function open(htmlFile, mocksFile, width = 390, extra = {}) {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width, height: width < 700 ? 844 : 800 }, ...extra });
  const mocks = fs.readFileSync(mocksFile, 'utf8');
  await page.addInitScript(`(function(){
    window.__calls=[];window.__unknown=[];window.__msgs=[];
    ${mocks}
    addEventListener('message',function(e){var m=e.data||{};if(!m.bb)return;
      /* The real site answers over the network, after the whole page is in. Answering "ready" sooner could reach a busy computer before the page's later parts listen. */
      if(m.type==='ready'&&document.readyState!=='complete'){addEventListener('load',function(){setTimeout(function(){postMessage(m,'*')},0)},{once:true});return}
      window.__msgs.push(m.type);
      if(typeof HOST==='function'){if(m.type!=='call'&&m.type!=='gcall'){HOST(m,function(x){postMessage(x,'*')});return}}
      else if(m.type==='ready'){postMessage({bb:1,type:'init',loggedIn:true,view:'',base:'https://example.invalid'},'*');return}
      if(m.type==='call'||m.type==='gcall'){window.__calls.push(m.fn);var f=MOCK[m.fn];var d;var back=m.type==='gcall'?'gresult':'result';
        try{if(f===undefined){window.__unknown.push(m.fn);throw new Error('no mock '+m.fn)}d=typeof f==='function'?f.apply(null,m.args||[]):f;
          postMessage({bb:1,type:back,id:m.id,ok:true,data:JSON.parse(JSON.stringify(d===undefined?null:d))},'*')}
        catch(x){postMessage({bb:1,type:back,id:m.id,ok:false,error:String(x.message)},'*')}}
    });})();`);
  const errs = []; page.on('pageerror', e => errs.push(String(e.message)));
  await page.goto('file://' + path.resolve(htmlFile));
  await page.waitForTimeout(1500);
  return { browser, page, errs };
}
