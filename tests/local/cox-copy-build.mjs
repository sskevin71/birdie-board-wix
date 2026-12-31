// Makes the test copy of the Cox Classic page with the hole map on it: the page's own app (src/public/clientApp.js) with made-up
// players, the hole map beside it, and the photos.   node tests/local/cox-copy-build.mjs <folder>
// Dates, courses and tees are the event's own, word for word (Apr 22 to 25, 2027); every name, room and address is made up. Nothing is saved or sent.
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url'; import { aerialHtml, dirOf, LIST } from './aerial-build.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const ROUNDS = [['Thu Apr 22', 'Diamondhead Cardinal Course', 'White / Gold (seniors)'], ['Fri Apr 23', 'The Grand Bear', 'Brown / Black (seniors)'], ['Sat Apr 24', 'The Preserve Golf Club', 'Blue / White (seniors)'], ['Sun Apr 25', 'Diamondhead Cardinal Course', 'White / Gold (seniors)']].map(([day, course, tees]) => ({ day, course, tees }));
export function coxData(admin = false) {
  const box = {}; vm.createContext(box); vm.runInContext(fs.readFileSync(path.join(root, 'tests/local/cl-mocks.js'), 'utf8'), box);
  const d = JSON.parse(JSON.stringify(admin ? box.CLIENT.trip : box.CLIENT.tripPlayer)), ev = d.events.find(e => e.status !== 'complete');
  Object.assign(d.org, { _id: 'cox-classic', title: 'Cox Classic', destination: 'Gulfport, MS' }); d.events = [ev]; ev.title = 'Cox Classic 13';
  Object.assign(ev.gameSettings, { location: 'Gulfport, MS', rounds: ROUNDS, tripCost: null, deposit: null, payTo: '', contests: [] });
  d.places = ROUNDS.slice(0, 3).map((r, i) => ({ _id: 'p' + i, tripId: ev._id, name: r.course, kind: 'Golf course', address: 'Address shows here', notes: '' }));
  d.holeMap = true; d.holeMaps = LIST.filter(c => c.live).map(c => ({ id: c.id, is: c.match })); return d; // as public/holeMapPage.js sends them
}
export const appHtml = () => JSON.parse(fs.readFileSync(path.join(root, 'src/public/clientApp.js'), 'utf8').match(/export const APP_HTML = ("(?:[^"\\]|\\.)*")/)[1]);
// stands in for the site's page: answers the app the way src/pages/Cox Classic does
const HOST = data => `<script>(function(){var D=${JSON.stringify(data).replace(/</g, '\\u003c')},view='';try{view=sessionStorage.getItem('coxView')||''}catch(e){}window.__msgs=[];
addEventListener('message',function(e){var m=e.data||{};if(e.source!==window||!/^bbs-/.test(m.type||''))return;function say(x){postMessage(x,'*')}
if(m.type==='bbs-ready')say({type:'bbs-data',data:D});else if(m.type==='bbs-navq')say({type:'bbs-nav',view:view,arg:''});else if(m.type==='bbs-view'){try{sessionStorage.setItem('coxView',m.view||'')}catch(x){}}
else if(m.type==='bbs-holemap'&&'on' in m){window.__msgs.push(m.on);if(m.on)say({type:'bbs-holemap',src:'hole-map.html'})}else if(m.type==='bbs-save')say({type:'bbs-saved',reqId:m.reqId,ok:true})})})();</script>`;
export function writeCopy(out, admin = false) {
  fs.mkdirSync(out, { recursive: true }); let h = appHtml().replaceAll('window.parent.postMessage(', 'window.postMessage('); // the copy answers itself, also when it is shown inside another page
  h = h.replace(/<title>[^<]*<\/title>/, '').replace(/<head>/i, () => '<head><meta charset="utf-8"><title>Cox Classic with the hole map</title><meta name="claude:search" content="A test copy of a golf trip page with its hole map: the trip’s days, courses, players and rooms, and a button that opens an aerial photo of each hole to tap where the ball went. Players shown are made up.">' + HOST(coxData(admin)));
  fs.writeFileSync(path.join(out, 'index.html'), h); fs.writeFileSync(path.join(out, 'hole-map.html'), aerialHtml());
  for (const c of ['diamondhead-cardinal', 'grand-bear', 'the-preserve']) { fs.mkdirSync(path.join(out, 'photos', c), { recursive: true }); for (const f of fs.readdirSync(dirOf(c)).filter(f => /^hole-\d\d\.jpg$/.test(f))) fs.copyFileSync(path.join(dirOf(c), f), path.join(out, 'photos', c, f)); }
  return path.join(out, 'index.html');
}
if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(writeCopy(path.resolve(process.argv[2])));
