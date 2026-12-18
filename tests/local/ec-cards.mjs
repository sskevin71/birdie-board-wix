// Checks the My Event Center bbs-ecc block (client parity, Kevin Dec 16 2026): Print scorecards on a group event's Event day
// card, the same card size / layout choices as MGA Admin, preview, print and the saved card size. Sample data only.
// usage: node tests/local/ec-cards.mjs <ec.html made by codec.mjs dec src/public/eventCenterApp.js> [folder for screenshots]
import { open } from './harness.mjs';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const shots = process.argv[3];
const extra = `
var CARD_PAR=[4,4,3,5,4,4,3,5,4,4,4,3,5,4,4,3,5,4],CARD_SI=[7,1,15,3,11,9,17,5,13,8,2,16,4,12,10,18,6,14];
function cardsFor(n,per,team){var cards=[];for(var c=0;c<n;c++){var ps=[];for(var i=0;i<per;i++){var k=c*per+i;ps.push({entryId:'e'+k,name:'Player '+(k+1)+', Sample',flight:1+(c%2),tee:'White',teeColor:'#ffffff',handicap:k%5===0?-2:6+k,strokes:CARD_SI.map(function(s){return s<=(6+k)%18?1:0}),skins:k%3===0})}
  cards.push({key:'g'+c,label:'Group '+(c+1),start:'Starting hole '+(c+1),flights:[1+(c%2)],players:ps,tees:[{title:'White',color:'#ffffff',rating:70.1,slope:125,yards:CARD_PAR.map(function(p){return p*95}),out:3400,'in':3420,total:6820}],teams:team?[{names:ps.slice(0,2).map(function(p){return p.name}),value:9,text:'9'}]:undefined})}return cards}
MOCK.groupScorecards=function(org,ev){window.__gsc=[org,ev];var team=org==='willett-one';return {orgId:org||'game-one',event:{_id:ev,title:team?'Sample 2-Man 2027':'Sample Game Day',startDate:new Date(Date.now()+20*864e5).toISOString(),startType:'Shotgun',startTime:'0900',format:team?'2-man best ball':'Stroke play',courseName:'Sample Golf Club',teamSize:team?2:1},
  orgTitle:'Sample Group',logoUrl:'',papers:{},prefs:null,holes:{par:CARD_PAR,si:CARD_SI,outPar:36,inPar:36,totalPar:72},cards:cardsFor(3,team?4:4,team),notes:team?[]:['Sample note about the course.']}};
MOCK.groupSaveCardPrefs=function(org,p){window.__gcp=[org,p];return p};`;
const mf = path.join(os.tmpdir(), 'ec-cards-mocks.js');
fs.writeFileSync(mf, fs.readFileSync(path.join(here, 'ec-mocks.js'), 'utf8') + '\n' + extra);
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], mf, w);
  await page.evaluate(() => { window.__printed = 0; window.print = () => { window.__printed++; }; });
  await page.waitForTimeout(800);
  await page.click('#bbsGroups [data-o="game-one"]'); await page.waitForTimeout(1800);
  await page.click('#bbsTabs button[data-tb="day"]'); await page.waitForTimeout(500);
  const btn = await page.evaluate(() => { const b = document.querySelector('#bbsGV [data-ecc]'); return b ? { t: b.textContent, org: b.getAttribute('data-org'), ev: b.getAttribute('data-ev'), sib: !!b.parentNode.querySelector('[data-cap="capture"]'), vis: !!b.offsetParent } : null; });
  ok(btn && /Print scorecards/.test(btn.t) && btn.org === 'game-one' && btn.ev === 'gd1' && btn.sib && btn.vis, w + ' Event day card has Print scorecards beside Capture scorecards ' + JSON.stringify(btn));
  await page.click('#bbsGV [data-ecc]'); await page.waitForTimeout(900);
  const st = () => page.evaluate(() => { const vis = e => !!e && !!e.offsetParent, b = document.getElementById('bbsEcc');
    const ctl = b ? [...b.querySelectorAll('select, input, button')].filter(vis) : [];
    return { open: !!b, call: window.__gsc, lay: (document.getElementById('c_lay') || {}).value, layTxt: ((document.getElementById('c_lay') || {}).options || [])[0] ? document.getElementById('c_lay').options[0].text : '',
      sheets: b ? b.querySelectorAll('#c_prev .sheet').length : 0, cards: b ? b.querySelectorAll('#c_prev .sc').length : 0, layout: b && b.querySelector('#c_prev .sc') ? b.querySelector('#c_prev .sc').getAttribute('data-layout') : null,
      fit: (document.getElementById('c_fit') || {}).textContent || '', warn: b ? [...b.querySelectorAll('.warn')].map(x => x.textContent).join('|') : '',
      low: ctl.filter(e => e.type !== 'checkbox' && e.offsetHeight < 44).map(e => e.id || e.textContent).join(','), small: (b ? [...b.querySelectorAll('label, select, input, button, .mut, h2')].filter(vis) : []).filter(e => e.type !== 'checkbox' && parseFloat(getComputedStyle(e).fontSize) < 16).map(e => e.id || e.textContent).join(','),
      side: document.getElementById('bbsEcc') ? document.getElementById('bbsEcc').scrollWidth <= innerWidth + 1 : true }; });
  let s = await st();
  ok(s.open && s.call && s.call[0] === 'game-one' && s.call[1] === 'gd1', w + ' the screen opens and asks for that group\'s event ' + JSON.stringify(s.call));
  ok(s.lay === 'auto' && /Individual/.test(s.layTxt) && s.layout === 'individual', w + ' layout matches the format (stroke play -> Individual) ' + s.layTxt + ' ' + s.layout);
  ok(/12 cards/.test(s.fit) && /6 sheets/.test(s.fit) && s.sheets === 1, w + ' individual: one card a player, 12 cards on 6 Letter sheets, one sheet in the preview: ' + s.fit);
  ok(/Sample note/.test(s.warn), w + ' course notes show');
  ok(!s.low && !s.small && s.side, w + ' 44 px controls, 16 px text, no sideways scroll ' + s.low + ' / ' + s.small);
  if (shots) await page.screenshot({ path: path.join(shots, 'ec-cards-' + w + '.png'), fullPage: false });
  await page.selectOption('#c_lay', 'bestball'); await page.waitForTimeout(300); s = await st();
  ok(s.layout === 'bestball' && /3 cards/.test(s.fit) && /2 sheets/.test(s.fit), w + ' Best ball layout: one card a group, 3 cards on 2 sheets ' + s.fit);
  await page.click('#c_sum'); await page.waitForTimeout(200);
  await page.selectOption('#c_pre', '4'); await page.waitForTimeout(300); s = await st();
  ok(/8\.5 × 11/.test(await page.evaluate(() => document.getElementById('c_sum').textContent)) && /3 sheets/.test(s.fit), w + ' Full page preset: one card a sheet ' + s.fit);
  await page.selectOption('#c_lay', 'classic'); await page.waitForTimeout(300); s = await st();
  ok(s.cards >= 1 && s.layout === null, w + ' Classic card draws the plain MGA card');
  await page.click('#c_print'); await page.waitForTimeout(500);
  const pr = await page.evaluate(() => ({ n: window.__printed, sheets: document.querySelectorAll('#printArea .sheet').length, page: (document.getElementById('bbsEccPage') || {}).textContent || '', last: document.body.lastElementChild && document.body.lastElementChild.id, saved: window.__gcp }));
  ok(pr.n === 1 && pr.sheets === 3 && /size:8\.5in 11in;margin:0/.test(pr.page) && pr.last === 'bbsEccPage', w + ' Print puts 3 sheets in the print area with the page size last in the page ' + JSON.stringify(pr));
  ok(pr.saved && pr.saved[0] === 'game-one' && pr.saved[1].w === 8.5 && pr.saved[1].h === 11 && pr.saved[1].paper === 'letter', w + ' Print saves the card size for the group');
  await page.click('#eccBack'); await page.waitForTimeout(300);
  ok(!(await page.evaluate(() => !!document.getElementById('bbsEcc'))), w + ' Back closes the screen');
  // A 2-man group: best ball by format, team handicap on the card.
  await page.evaluate(() => { history.back && 0; });
  await page.evaluate(() => window.bbsEccOpen('willett-one', 'w1')); await page.waitForTimeout(800); s = await st();
  ok(s.layout === 'bestball' && /Best ball/.test(s.layTxt) && !/Team handicap/.test(await page.evaluate(() => document.querySelector('#c_prev .sc').textContent)), w + ' 2-man best ball: best ball cards, each player with his own pops (no team handicap; Kevin\'s board, Dec 17)');
  await page.evaluate(() => document.getElementById('eccBack').click());
  ok(!errs.length, w + ' no page errors ' + errs.join(';'));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'PASS');
process.exit(bad ? 1 : 0);
