// Pictures only (branch play-now-pics, never merged): today's hole-by-hole screen on a pairs event, and the three score-entry mock-ups.
//   node tests/local/play-pics.mjs capture.html
import fs from 'fs'; import path from 'path'; import os from 'os'; import { fileURLToPath, pathToFileURL } from 'url'; import { createRequire } from 'module';
import { open } from './harness.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)), OUT = process.env.SHOTS || '/tmp/shots'; fs.mkdirSync(OUT, { recursive: true });
const { chromium } = createRequire(import.meta.url)('playwright');
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + m); };
const extra = `
var PP=[4,4,5,4,3,4,4,3,5,4,5,4,3,4,3,4,5,4],PS=[1,7,9,3,17,13,5,15,11,4,8,12,18,14,16,2,6,10],N=function(a){return a.concat(Array(18).fill(null)).slice(0,18)};
MOCK.holesInfo=function(){return{event:{id:'pine',title:'2-Man Modified Pinehurst',format:'2-Man Modified Pinehurst',teamSize:2},day:1,days:1,dates:['2027-01-09T15:00:00Z'],pars:PP,si:PS,tees:[{name:'White',rating:69.9,slope:126,par:72},{name:'Gold',rating:67.2,slope:119,par:72}],groups:[{name:'Starting hole 1A',time:'9:00 AM',keys:['a','b']}],
players:[{key:'a',name:'Kevin',tee:'White',hcp:15,index:15,mine:true,canIndex:true,holes:N([5,4,6,5,3,5]),stats:N([])},{key:'b',name:'Pete',tee:'Gold',hcp:17,index:17,canIndex:true,holes:N([6,5,5,4,4,4]),stats:N([])}]}};
var HOST=function(m,post){if(m.type==='ready'){post({type:'bbs-brand',brand:{id:'sterling-mga',title:'Sterling Country Club MGA',primaryColor:'#1F4D3A',accentColor:'#C9A227'}});post({type:'init',eventId:'pine',loggedIn:true,view:'holes',group:'',round:'',base:'https://example.invalid'})}};`;
const mf = path.join(os.tmpdir(), 'pics-mocks.js'); fs.writeFileSync(mf, fs.readFileSync(path.join(here, 'cap-mocks.js'), 'utf8').replace(/var HOST[\s\S]*$/, '') + extra);
{ const { browser, page, errs } = await open(process.argv[2], mf, 390); await page.waitForTimeout(1500);
  if (await page.$('#hhGo')) { await page.screenshot({ path: path.join(OUT, 'today-pick.jpg'), type: 'jpeg', quality: 80, fullPage: true }); await page.click('#hhGo'); await page.waitForTimeout(800); }
  for (const r of [0, 1]) { await page.click(`[data-sc="1"][data-r="${r}"]`); await page.waitForTimeout(150); }
  await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(200);
  await page.screenshot({ path: path.join(OUT, 'today-hole.jpg'), type: 'jpeg', quality: 85, fullPage: true }); ok(!errs.length, 'today: no page errors ' + errs.join()); await browser.close(); }
const browser = await chromium.launch(), url = pathToFileURL(path.join(here, 'play-entry-mock.html')).href;
for (const width of [390, 820]) { const page = await browser.newPage({ viewport: { width, height: 1000 }, deviceScaleFactor: 2 }), errs = []; page.on('pageerror', e => errs.push(e.message)); await page.goto(url);
  for (const v of [1, 2, 3]) for (const g of ['pine', 'wolf', 'scr', 'stb']) {
    for (const op of v === 3 ? [1] : [0, 1]) { await page.evaluate(([v, g, op]) => window.__mock.set(v, g, op ? 6 : null), [v, g, op]);
      if (op) await page.evaluate(g => { const M = window.__mock; if (g === 'wolf') M.x('3'); if (g === 'scr') M.x('1'); ({ pine: [5, 4], wolf: [5, 5, 4, 4], scr: [3], stb: [5, 5, 4, 4] })[g].forEach((s, i) => M.key(i, s)); }, g);
      await page.waitForTimeout(450); const w = await page.evaluate(() => document.documentElement.scrollWidth); ok(w <= width, `${width} v${v} ${g} ${op ? 'open' : 'card'}: fits (${w})`);
      if (width === 390) await (await page.$('#ph')).screenshot({ path: path.join(OUT, `v${v}-${g}-${op ? 'open' : 'card'}.jpg`), type: 'jpeg', quality: 80 }); else if (g === 'pine') await page.screenshot({ path: path.join(OUT, `wide-v${v}-${op}.jpg`), type: 'jpeg', quality: 70 }); } }
  ok(!errs.length, width + ': no page errors ' + errs.join()); await page.close(); }
await browser.close(); console.log(bad ? 'FAIL' : 'PASS'); process.exit(bad ? 1 : 0);
