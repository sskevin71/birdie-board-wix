// The games page in a real browser (block bbs-games in src/public/eventCenterApp.js; Kevin, Dec 25 2026), with made-up golfers and the
// real rules (src/backend/gamesCore.js) behind the taps. Every button, first load and after a refresh, at 390, 768 and 1280.
// usage: node tests/local/games-screens.mjs <ec.html made by codec.mjs dec src/public/eventCenterApp.js> [data.json shots-folder]
//   data.json (optional, for pictures only; never put real names in this repo): { host, people: [{name}], games: [{day,start,end,course,courseId,spots,note}] }
import { pickDate } from './pick-date.mjs';
import { open } from './harness.mjs';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const [,, html, dataFile, shots] = process.argv;
if (!process.env.WIDTH) { // the three sizes at the same time, each in its own browser; their lines are printed together at the end
  const { spawn } = await import('child_process');
  const r = await Promise.all([390, 768, 1280].map(w => new Promise(done => { let t = ''; const c = spawn(process.execPath, process.argv.slice(1), { env: { ...process.env, WIDTH: String(w) } }); c.stdout.on('data', d => { t += d; }); c.stderr.on('data', d => { t += d; }); c.on('close', code => { console.log(t.trim()); if (code && !/^FAIL/m.test(t)) console.log('FAIL ' + w + ' stopped half way: ' + ((t.match(/Error: .*|.*Timeout \d+ms exceeded.*/) || [''])[0]).slice(0, 160)); done(code); }); })));
  process.exit(r.some(c => c !== 0) ? 1 : 0);
}
const core = fs.readFileSync(path.join(here, '../../src/backend/gamesCore.js'), 'utf8').replace(/^export (const|function|class)/gm, '$1');
const iso = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const data = dataFile ? JSON.parse(fs.readFileSync(dataFile, 'utf8')) : { host: 'Sample Golfer', people: ['Sample Ann', 'Sample Bob', 'Sample Cal', 'Sample Dee', 'Sample Eve', 'Sample Fay', 'Sample Gus'].map((name, i) => ({ name, phone: i === 6 ? '' : '555-010-010' + i, email: '' })),
  games: [2, 3, 4, 5, 6, 7, 8].map((d, i) => ({ day: iso(d), start: i ? '10:23' : '11:00', end: i ? '' : '15:00', course: i ? 'Sample Country Club' : 'Sample Simulator', courseId: i ? 'courses:sample' : '', spots: i ? 4 : 6, note: i ? '' : 'Bay 1. Fill out the waiver before you come.', vote: i ? null : [{ name: 'Sample Bay Links', where: 'Sampletown, California', par: 72, yards: '4,900 to 6,700 yards', about: 'Wide fairways along the cliffs, with the ocean in view on nine holes.', easy: 'Few forced carries, and short front tees.' }, { name: 'Sample Palms Golf Club', where: 'Sample Island, Hawaii', par: 71 }, { name: 'Sample Limestone Country Club', where: 'Sampletown, Malaysia', par: 72 }, { name: 'Sample Pines', where: 'Sampletown, Oregon', par: 70 }, { name: 'Sample Harbor', where: 'Sampletown, Portugal', par: 72 }] })) };
const mocks = path.join(os.tmpdir(), 'kg-mocks-' + process.pid + '.js');
const KEY = 'sample-golfer-' + 'ab12'.repeat(5);
fs.writeFileSync(mocks, fs.readFileSync(path.join(here, 'ec-mocks.js'), 'utf8') + `
;var H0=HOST,setHost=function(f){HOST=f};(function(){ ${core}
var D=${JSON.stringify(data)}, KEY=${JSON.stringify(KEY)};
// what the stand-in server keeps lives in window.name: headless Chromium now and then empties sessionStorage of a file:// page on reload
var KEEP={all:function(){try{return JSON.parse(window.name||'{}')}catch(e){return {}}},get:function(k){var v=KEEP.all()[k];return v===undefined?null:v},set:function(k,v){var a=KEEP.all();a[k]=v;window.name=JSON.stringify(a)}};
if(/pick/.test(location.hash)){D.host='Jordan Sample';D.people=[['Alex Doyle','555-010-0201'],['Ben Carter','555-010-0202'],['Chris Nolan','555-010-0203'],['Dana Wells',''],['Eli Brooks','555-010-0205'],['Frank Moss','555-010-0206'],['Gina Hale','555-010-0207']].map(function(a){return {name:a[0],phone:a[1]}})}
var sv=null;try{sv=JSON.parse(KEEP.get('kgdb')||'null')}catch(e){}
var db=sv||{people:[],ev:[],en:[],n:0,key:KEY};if(!sv){D.people.forEach(function(p){db.people.push({id:personId(p.name,db.people),name:p.name,phone:p.phone||'',email:p.email||''})});D.games.forEach(function(g,i){var c=cleanGame(g);db.ev.push(Object.assign({_id:'g'+(i+1),status:'open',title:g.course,details:g.vote?{vote:{opts:cleanVote(g.vote),pick:''}}:{}},c))});(D.answers||[]).forEach(function(a){set(a[0],a[1],a[2])});(D.votes||[]).forEach(function(a){db.en.filter(function(e){return e.eventId===a[0]&&e.gamesPid===a[1]})[0].gamesVote=a[2]});
 (D.picks||(/pick/.test(location.hash)?[]:db.ev.reduce(function(l,e){return l.concat(db.people.map(function(p){return [e._id,p.id]}))},[]))).forEach(function(a){pickOne(a[0],a[1],a[2]&&{at:new Date(Date.now()-36e5).toISOString(),via:a[2]})})} // '#...pick' starts with nobody picked; otherwise everybody is on every game
function keep(){try{KEEP.set('kgdb',JSON.stringify(db))}catch(e){}}
function set(ev,pid,ans){var id=entryId(ev,pid),r=db.en.filter(function(e){return e._id===id})[0];if(!r){r={_id:id,eventId:ev,gamesPid:pid,guestName:pid};db.en.push(r)}var live=r.status==='entered'||r.status==='waitlist';if(ans==='yes'&&live)return;r.gamesAnswer=ans;r.status=ans==='yes'?'waitlist':'cancelled';if(ans==='yes')r.signedUpAt=new Date(pid==='host'?0:Date.now()+(++db.n)).toISOString();var e=db.ev.filter(function(x){return x._id===ev})[0];statusFixes(db.en.filter(function(x){return x.eventId===ev}),e.fieldLimit).forEach(function(f){f[0].status=f[1]})}
var ROLE=window.__ROLE||(/link/.test(location.hash)?'link':/player/.test(location.hash)?'player':'host');
// the same page rules as backend/games.js: the host sees who he picked, a golfer only the games he is on (tests/local/games-core.mjs checks the real one)
var TEXTING=/auto/.test(location.hash),WHO='';
function page(){var host=ROLE==='host',me=ROLE==='player'?db.people[1].id:WHO,all=upcoming(db.ev).map(function(e){return gameView(e,db.en.filter(function(x){return x.eventId===e._id}),db.people,D.host,(db.picks||{})[e._id])}),hs=function(l,id){return l.some(function(y){return y.id===id})},on=function(g,id){return hs(g.in,id)||hs(g.wait,id)||hs(g.out,id)||hs(g.quiet,id)};
 if(host)return {org:'sample-golfer',host:D.host,role:'host',me:'host',link:db.key,texting:TEXTING,people:db.people,games:all.map(function(g){var t={},k=(db.picks||{})[g.id]||{};Object.keys(k).forEach(function(i){if(k[i].t)t[i]=k[i].t});return Object.assign({},g,{ask:askText(g,D.host,false),texts:t})})};
 var his=me?all.filter(function(g){return on(g,me)}):[];return {org:'sample-golfer',host:D.host,role:ROLE,me:ROLE==='player'?me:'',link:'',people:db.people.filter(function(p){return p.id===me||(me?his:all).some(function(g){return me?hs(g.in,p.id)||hs(g.wait,p.id):on(g,p.id)})}).map(function(p){return {id:p.id,name:p.name}}),games:his.map(function(g){return Object.assign({},g,{out:g.out.filter(function(p){return p.id===me}),quiet:[]})})}}
function pickOne(ev,pid,t){db.picks=db.picks||{};var k=db.picks[ev]=db.picks[ev]||{};k[pid]=k[pid]||{at:new Date().toISOString()};if(t)k[pid].t=t}
GROUPS.unshift({id:'sample-golfer',games:true,title:D.host.split(' ')[0]+"'s games",sub:'',kind:'group',role:ROLE==='host'?'admin':'player',logoUrl:null,next:gev('g1','Sample Country Club',2)});
MOCK.myGroups=GROUPS;var gp=MOCK.groupPage;MOCK.groupPage=function(o){if(o==='sample-golfer')return {org:{id:o,title:D.host,type:'individual golfer',kind:'group',logoUrl:null},role:'admin',events:[],event:null,admins:[],games:true};return typeof gp==='function'?gp.apply(null,arguments):GP(o)};
MOCK.gamesPage=function(q){if(q.key&&q.key!==db.key)throw new Error('This link does not work any more. Ask for the new one.');WHO=db.people.some(function(p){return p.id===q.p})?q.p:'';return page()};
MOCK.gamesAnswer=function(q,ev,pid,a){if(ROLE==='host'&&pid!=='host')pickOne(ev,pid);if(ROLE==='link')WHO=pid;set(ev,ROLE==='player'?db.people[1].id:pid,a);keep();return page()};
MOCK.gamesVote=function(q,ev,pid,o){var id=ROLE==='player'?db.people[1].id:pid,r=db.en.filter(function(e){return e.eventId===ev&&e.gamesPid===id&&e.status!=='cancelled'})[0];if(!r&&id==='host'){set(ev,'host','yes');r=db.en[db.en.length-1]}if(!r)throw new Error('Tap I’m in first, then vote.');r.gamesVote=o;keep();return page()};
MOCK.groupCourseSearch=function(){return [{id:'c9',name:'Sample Links',city:'Sampletown',state:'TX'}]};
MOCK.gamesHost=function(q,act,f){if(act==='addPerson'){var p=cleanPerson(f,db.people);db.people.push(Object.assign({id:personId(p.name,db.people)},p))}
 else if(act==='editPerson')Object.assign(db.people.filter(function(x){return x.id===f.id})[0],cleanPerson(f,db.people,f.id));
 else if(act==='removePerson'){db.people=db.people.filter(function(x){return x.id!==f.id});db.en=db.en.filter(function(e){return e.gamesPid!==f.id});Object.keys(db.picks||{}).forEach(function(k){delete db.picks[k][f.id]});db.ev.forEach(function(e){statusFixes(db.en.filter(function(x){return x.eventId===e._id}),e.fieldLimit).forEach(function(z){z[0].status=z[1]})})}
 else if(act==='saveGame'){var g=cleanGame(f);if(f.id)Object.assign(db.ev.filter(function(e){return e._id===f.id})[0],g);else db.ev.push(Object.assign({_id:'n'+(++db.n),status:'open'},g))}
 else if(act==='pick'){var w=db.people.filter(function(x){return x.id===f.pid})[0];pickOne(f.id,f.pid,TEXTING&&w.phone?Object.assign({at:new Date().toISOString(),via:'site'},/auto=bad/.test(location.hash)?{err:'the texting key was not accepted'}:{}):null)}
 else if(act==='texted')pickOne(f.id,f.pid,{at:new Date().toISOString(),via:'phone'});
 else if(act==='unpick'){delete ((db.picks||{})[f.id]||{})[f.pid];db.en=db.en.filter(function(e){return !(e.eventId===f.id&&e.gamesPid===f.pid)});var ue=db.ev.filter(function(e){return e._id===f.id})[0];statusFixes(db.en.filter(function(x){return x.eventId===f.id}),ue.fieldLimit).forEach(function(z){z[0].status=z[1]})}
 else if(act==='cancelGame')db.ev.filter(function(e){return e._id===f.id})[0].status=f.undo?'open':'cancelled';
 else if(act==='votePick')db.ev.filter(function(e){return e._id===f.id})[0].details.vote.pick=f.opt;
 else if(act==='newLink')db.key='sample-golfer-'+'cd34'.repeat(5);keep();return page()};
// The home data answers once the page is all in, as on the live site, where it is a trip to the server. Answered at once, a slow machine could get it
// before the My groups script was read, and the tile never came up (found Jan 2 2027 with every test running at the same time).
setHost(function(m,post){if(m.type==='ready'&&document.readyState!=='complete'){addEventListener('load',function(){setTimeout(function(){answer(m,post)},0)});return}answer(m,post)});
var answer=function(m,post){window.__out=(window.__out||[]).concat([m]);if(m.type==='gamesq'){post({bb:1,type:'gamesKey',key:/link/.test(location.hash)?(/bad/.test(location.hash)?'x-'+'0'.repeat(20):db.key):'',p:KEEP.get('kgp')||(/p=([\\w-]+)/.exec(location.hash)||[])[1]||'',signed:/signed/.test(location.hash)});return}
 if(m.type==='gamesMe'){KEEP.set('kgp',m.p||'');return}
 if(m.type==='siteq'){post({bb:1,type:'site',base:'https://example.invalid'});return}
 if(m.type==='ready'&&/link/.test(location.hash)&&!/signed/.test(location.hash)){post({bb:1,type:'data',ok:false,needLogin:true});return}
 return H0(m,post)};
})();`);
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const K = '#bbsKG ', wait = (p, n) => p.waitForTimeout(n || 350);
async function at(w, hash) { const x = await open(html, mocks, w); await x.page.goto('file://' + path.resolve(html) + '#' + hash); await x.page.reload(); await wait(x.page, 1700); x.page.setDefaultTimeout(12000); return x; }
const fit = (p, name) => p.evaluate(() => { const b = document.getElementById('bbsKG'), small = [], low = [];
  b.querySelectorAll('*').forEach(e => { if (!e.offsetParent || e.tagName === 'OPTION') return; const c = getComputedStyle(e); if (e.childNodes.length && [...e.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim()) && parseFloat(c.fontSize) < 16) small.push(e.textContent.slice(0, 20)); if (/^(BUTTON|SELECT|INPUT|A)$/.test(e.tagName) && e.getBoundingClientRect().height < 43.5) low.push(e.textContent.slice(0, 20) || e.id); });
  const cut = [...b.querySelectorAll('button,.kr,.kn,.pr>div,a.kb')].filter(e => e.offsetParent && e.scrollWidth > e.clientWidth + 1).map(e => e.textContent.slice(0, 24));
  return { side: document.documentElement.scrollWidth <= innerWidth, small, low, cut, h: Math.round(b.getBoundingClientRect().height), others: [...document.querySelectorAll('#app,#bbsGroups,#bbsFind,#bbsGV')].filter(e => e.offsetParent).map(e => e.id) }; })
  .then(r => ok(r.side && !r.small.length && !r.low.length && !r.cut.length && !r.others.length, name + ': no sideways scroll, nothing under 16 px, taps 44 px, nothing cut off or behind it (' + r.h + ' px tall) ' + JSON.stringify([r.small, r.low, r.cut, r.others].filter(x => x.length))));
const shot = async (p, n) => { if (shots) { fs.mkdirSync(shots, { recursive: true }); await p.screenshot({ path: path.join(shots, n + '.png'), fullPage: true }); } };
const card = (p, i) => p.locator(K + '.kc').nth(i), txt = (p, s) => p.locator(K + (s || '')).first().innerText();
for (const w of [Number(process.env.WIDTH)]) { // one size per run (see the top)
  // ---- a golfer with the link, no log-in
  let { browser, page: p, errs } = await at(w, 'link');
  ok(/Games/.test(await txt(p, '.kh')) && (await p.locator(K + '[data-me]').count()) === data.people.length && (await p.locator(K + '.kc').count()) === 0, w + ' link: asks for his name first; no game shows before that');
  await fit(p, w + ' link, names'); await shot(p, w + '-1-tap-your-name');
  await p.locator(K + '[data-me]').first().click(); await wait(p);
  ok((await p.locator(K + '[data-a=yes]').count()) === data.games.length && /Hi /.test(await txt(p, '.kwho')), w + ' link: his name tapped, every game has I’m in and Can’t make it');
  if (!dataFile) {
    await card(p, 1).locator('[data-a=yes]').click(); await wait(p);
    ok(/You’re in/.test(await card(p, 1).innerText()) && /2 spots/.test(await card(p, 1).innerText()) && /You’re in for/.test(await txt(p, '.km')), w + ' link: I’m in counts at once, room left goes from 3 to 2');
    await card(p, 2).locator('[data-a=no]').click(); await wait(p); ok(/✓ Can’t make it/.test(await card(p, 2).innerText()), w + ' link: Can’t make it is kept');
    for (const i of [1, 2, 3]) { await p.locator(K + '[data-a=notme]').click(); await wait(p, 300); await p.locator(K + '[data-me]').nth(i).click(); await wait(p, 250); const b = card(p, 1).locator('[data-a=yes]'); if (i === 3) { ok(/Join the wait list/.test(await b.innerText()), w + ' link: a full game offers the wait list'); } await b.click(); await wait(p); }
    ok(/1st on the wait list/.test(await card(p, 1).innerText()) && /Full/.test(await card(p, 1).innerText()), w + ' link: the fifth is 1st on the wait list');
    await fit(p, w + ' link, after answers'); await p.reload(); await wait(p, 1700);
    ok(/1st on the wait list/.test(await card(p, 1).innerText()), w + ' link: still him and still there after a refresh');
    await p.locator(K + '[data-a=notme]').click(); await wait(p, 300); await p.locator(K + '[data-me]').first().click(); await wait(p, 150); await card(p, 1).locator('[data-a=no]').click(); await wait(p);
    await p.locator(K + '[data-a=notme]').click(); await wait(p, 300); await p.locator(K + '[data-me]').nth(3).click(); await wait(p); ok(/✓ You’re in/.test(await card(p, 1).innerText()), w + ' link: one drops out, the first one waiting is in');
  }
  if (shots) { await shot(p, w + '-2-his-games'); }
  ok(!errs.length, w + ' link: no script errors ' + errs.join('|')); await browser.close();
  // ---- a link that was replaced; a link with the name in it; a log-in that opens the link
  if (!dataFile) {
    ({ browser, page: p } = await at(w, 'linkbad')); ok(/does not work any more/.test(await txt(p, '.km')), w + ' old link: says so in plain words'); await browser.close();
    ({ browser, page: p } = await at(w, 'link&p=sample-bob')); ok(/Hi Sample/.test(await txt(p, '.kwho')) && !(await p.locator(K + '[data-me]').count()), w + ' his own text: opens as him, no name to tap'); await browser.close();
    ({ browser, page: p } = await at(w, 'link&signed')); await p.locator(K + '[data-a=back]').click(); await wait(p, 600); ok(await p.locator('#bbsGroups').isVisible() && !(await p.locator('#bbsKG').isVisible()), w + ' logged in on the link: ‹ goes to his tiles'); await browser.close();
    ({ browser, page: p } = await at(w, 'player')); await p.evaluate(() => window.__bbsOpenGroup('sample-golfer')); await wait(p, 900);
    ok(!(await p.locator(K + '.kt').count()) && !(await p.locator(K + '[data-me]').count()) && (await p.locator(K + '[data-a=yes]').count()) === data.games.length, w + ' golfer’s log-in: straight to the games, no host buttons'); await browser.close();
  }
  // ---- the course vote on the first game: a golfer, then the host
  if (!dataFile) {
    ({ browser, page: p, errs } = await at(w, 'link')); const c0 = () => card(p, 0), v = q => c0().locator(q);
    await p.locator(K + '[data-me]').first().click(); await wait(p); await v('[data-a=vote]').click(); await wait(p, 150); ok(/Tap I’m in first/.test(await c0().innerText()) && !(await v('[data-v]').count()), w + ' vote: not in yet, asks for I’m in first');
    if (await v('.vt [data-a=vote][aria-expanded=true]').count()) await v('[data-a=vote]').click(); await wait(p, 150);
    await v('[data-a=yes]').click(); await wait(p); ok((await v('[data-o]').count()) === 5 && /One vote each/.test(await c0().innerText()), w + ' vote: opens by itself after I’m in');
    if (!(await v('.vd').count())) await v('[data-o=sample-bay-links]').click(); await wait(p, 150); const t = await v('.vd').innerText(), map = await v('.vd a.kb').getAttribute('href');
    ok(/ocean in view/.test(t) && /Par 72 · 4,900 to 6,700 yards/.test(t) && /Few forced carries/.test(t) && /^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=Sample%20Bay%20Links/.test(map), w + ' vote: a course opens to what it is, how long, and where'); await fit(p, w + ' vote, course open');
    await v('[data-v=sample-bay-links]').click(); await wait(p); ok(/Your vote is in for Sample Bay Links/.test(await txt(p, '.km')) && /✓ Sample Bay Links/.test(await c0().innerText()) && /1 vote\b/.test(await v('[data-o=sample-bay-links]').innerText()), w + ' vote: counts at once');
    await v('[data-o=sample-palms-golf-club]').click(); await wait(p, 150); await v('[data-v=sample-palms-golf-club]').click(); await wait(p); ok(/0 votes/.test(await v('[data-o=sample-bay-links]').innerText()) && /✓ Sample Palms/.test(await c0().innerText()), w + ' vote: changing it moves the one vote');
    await p.reload(); await wait(p, 1700); await v('[data-a=vote]').click(); await wait(p, 150); ok(/✓ Sample Palms/.test(await c0().innerText()), w + ' vote: still there after a refresh'); ok(!(await card(p, 1).locator('.vt').count()), w + ' vote: only the game that has one'); ok(!errs.length, w + ' vote: no script errors ' + errs.join('|')); await browser.close();
    ({ browser, page: p, errs } = await at(w, 'host')); await p.locator('#bbsGroups [data-o=sample-golfer]').click(); await wait(p, 900); await v('[data-a=vote]').click(); await wait(p, 150); await v('[data-o=sample-pines]').click(); await wait(p, 150); await fit(p, w + ' vote, host');
    await v('[data-v=sample-pines]').click(); await wait(p); ok(/✓ Sample Pines/.test(await c0().innerText()), w + ' vote: the host votes'); await v('[data-w=sample-pines]').click(); await wait(p);
    ok(/We’re playing Sample Pines/.test(await c0().innerText()) && !(await v('[data-v]').count()), w + ' vote: Play this one closes the vote and shows on the card'); await v('[data-w=""]').click(); await wait(p); ok(/Course vote · 1 vote/.test(await c0().innerText()), w + ' vote: opens again, votes kept'); ok(!errs.length, w + ' vote, host: no script errors ' + errs.join('|')); await browser.close();
  }
  // ---- picking who is invited to a game (Kevin, Jan 1 2027: "a drop-down box for who to pick, and then once I pick it, then their box pops up and they get a text")
  if (!dataFile) {
    const snap = async (p, n) => { if (process.env.SHOTS) { const o = { type: 'jpeg', quality: 88 }, f = x => path.join(process.env.SHOTS, 'games-pick-' + w + '-' + n + x + '.jpg'), fl = await p.addStyleTag({ content: '#bbsBack2{visibility:hidden!important}' }); await p.evaluate(() => scrollTo(0, 0)); await p.screenshot({ path: f(''), fullPage: true, ...o }); const c = p.locator(K + '.kc', { has: p.locator('.kdt') }); if (await c.count()) await c.first().screenshot({ path: f('-card'), ...o }); await fl.evaluate(e => e.remove()); } };
    const host = async h => { const x = await at(w, h); await x.page.locator('#bbsGroups [data-o=sample-golfer]').click(); await wait(x.page, 900); return x; };
    const again = async p => { await p.reload(); await wait(p, 1700); if (await p.locator('#bbsGroups').isVisible()) { await p.locator('#bbsGroups [data-o=sample-golfer]').click(); await wait(p, 900); } };
    ({ browser, page: p, errs } = await host('host-pick')); const c1 = () => card(p, 1), c2 = () => card(p, 2), q = (c, s) => c().locator(s), names = async c => (await q(c, '.gb b').allInnerTexts()).join(','), open2 = async c => { if (!(await q(c, '.kdt').count())) { await q(c, '[data-a=open]').click(); await wait(p); } };
    ok(/Nobody is invited yet/.test(await c1().innerText()), w + ' pick: a game nobody is picked for says so'); await open2(c1);
    ok(!(await q(c1, '.gb').count()) && (await q(c1, 'select').count()) === 1 && !/Ben Carter/.test(await c1().innerText()) && !(await q(c1, '.pl').count()), w + ' pick: open, it lists no golfer, just the drop-down and his own answer'); await fit(p, w + ' pick, before'); await snap(p, '1-before');
    await q(c1, '[data-a=pick]').click(); await wait(p); ok((await q(c1, '[data-k]').allInnerTexts()).map(t => t.split('\n')[0]).join() === 'Alex Doyle,Ben Carter,Chris Nolan,Dana Wells,Eli Brooks,Frank Moss,Gina Hale,➕ Someone new' && /No cell number yet/.test(await q(c1, '[data-k=dana-wells]').innerText()), w + ' pick: the drop-down has every golfer, by name'); await fit(p, w + ' pick, drop-down'); await snap(p, '2-drop-down');
    await p.keyboard.press('Escape'); await wait(p, 150); ok(!(await q(c1, '.pl').count()), w + ' pick: Esc closes it'); await q(c1, '[data-a=pick]').click(); await wait(p, 150); await p.locator(K + '.kh h2').click(); await wait(p, 150); ok(!(await q(c1, '.pl').count()) && !(await q(c1, '.gb').count()), w + ' pick: so does a tap outside; nobody was picked');
    const pick = async (c, id) => { await q(c, '[data-a=pick]').click(); await wait(p, 200); await q(c, '[data-k=' + id + ']').click(); await wait(p, 450); };
    await pick(c1, 'ben-carter'); const sms = await q(c1, '[data-b=ben-carter] a.kb').getAttribute('href'), body = decodeURIComponent(sms.split('body=')[1] || '');
    ok((await names(c1)) === 'Ben Carter' && /No answer yet/.test(await q(c1, '.gb').innerText()) && /Ben Carter is picked\. Tap Text/.test(await q(c1, '.ph').innerText()), w + ' pick: one tap, his box comes up with no answer yet');
    ok(/^sms:5550100202\?&body=/.test(sms) && /^Hi Ben, are you in for golf on \w+day, \w+ \d+ at 10:23 AM, Sample Country Club\? /.test(body) && body.endsWith('/dashboard?games=' + KEY + '&p=ben-carter'), w + ' pick: his text is ready, for that day only, with his own link: ' + body.slice(0, 90)); await fit(p, w + ' pick, one picked'); await snap(p, '3-after-a-pick');
    await p.evaluate(() => document.addEventListener('click', e => { if (e.target.closest('a[href^=sms]')) e.preventDefault(); }, true)); await q(c1, '[data-b=ben-carter] a.kb').click(); await wait(p); ok(/Text Ben again/.test(await q(c1, '[data-b=ben-carter]').innerText()), w + ' pick: after he taps Text it says again');
    await pick(c1, 'alex-doyle'); await pick(c1, 'dana-wells'); await pick(c1, 'eli-brooks'); ok((await q(c1, '.gb').count()) === 4 && (await names(c1)).startsWith('Eli Brooks') && !(await q(c1, '[data-b=dana-wells] a.kb').count()) && /Add a cell number/.test(await q(c1, '[data-b=dana-wells]').innerText()), w + ' pick: four picked; the one with no number has Add a cell number in place of Text');
    await q(c1, '[data-a=pick]').click(); await wait(p, 200); ok((await q(c1, '[data-k]').count()) === 4, w + ' pick: the drop-down leaves out who is picked already'); await q(c1, '[data-a=pick]').click(); await wait(p, 150);
    await q(c1, '[data-b=dana-wells] [data-n]').click(); await wait(p); ok((await p.inputValue('#kgName')) === 'Dana Wells', w + ' pick: Add a cell number opens that golfer'); await p.fill('#kgPhone', '555-010-0204'); await p.locator(K + '[data-a=saveP]').click(); await wait(p, 500); ok(/^sms:5550100204/.test(await q(c1, '[data-b=dana-wells] a.kb').getAttribute('href')), w + ' pick: saved, back at the game with the text ready');
    await open2(c2); ok(!(await q(c2, '.gb').count()), w + ' pick: the other days have nobody'); await pick(c2, 'ben-carter'); ok((await names(c2)) === 'Ben Carter', w + ' pick: the same golfer on a second day');
    await open2(c1); await q(c1, '[data-ans=alex-doyle]').selectOption('yes'); await wait(p); await q(c1, '[data-ans=eli-brooks]').selectOption('no'); await wait(p); ok(/✓ In/.test(await q(c1, '[data-b=alex-doyle]').innerText()) && !(await q(c1, '[data-b=alex-doyle] a.kb').count()) && /Can’t make it/.test(await q(c1, '[data-b=eli-brooks]').innerText()), w + ' pick: answers show in the boxes, and no one who answered is asked again');
    ok(/No answer yet: Ben, Dana/.test(await c1().innerText()), w + ' pick: the card says who he is waiting on'); await fit(p, w + ' pick, answers'); await snap(p, '4-after-answers');
    await again(p); await open2(c1); ok((await q(c1, '.gb').count()) === 4 && /✓ In/.test(await q(c1, '[data-b=alex-doyle]').innerText()) && /Text Ben again/.test(await c1().innerText()), w + ' pick: all still there after a refresh');
    await q(c1, '[data-b=alex-doyle] [data-u]').click(); await wait(p, 200); ok(/Tap again to take Alex off/.test(await c1().innerText()) && (await q(c1, '.gb').count()) === 4, w + ' pick: taking someone off asks once more'); await q(c1, '[data-b=alex-doyle] [data-u]').click(); await wait(p); ok((await q(c1, '.gb').count()) === 3 && !/Alex/.test(await q(c1, '.kw').first().innerText()) && /Alex Doyle is off this game/.test(await c1().innerText()), w + ' pick: off this game, and his spot is free');
    await q(c1, '[data-a=pick]').click(); await wait(p, 200); await q(c1, '[data-k="+"]').click(); await wait(p); ok(/Someone new for/.test(await txt(p, '.kp')) && /Add and invite/.test(await txt(p, '.kp')), w + ' pick: Someone new opens the add form for that game'); await fit(p, w + ' pick, someone new'); await p.fill('#kgName', 'Hank Ortiz'); await p.fill('#kgPhone', '12'); await p.locator(K + '[data-a=saveP]').click(); await wait(p); ok(/looks short/.test(await txt(p, '.km')), w + ' pick: a short number is caught, the form stays'); await p.fill('#kgPhone', '555-010-0208'); await p.locator(K + '[data-a=saveP]').click(); await wait(p, 600); ok((await names(c1)).startsWith('Hank Ortiz') && /Hank Ortiz is picked/.test(await c1().innerText()), w + ' pick: added to his list and to this game in one go');
    await open2(c2); ok((await names(c2)) === 'Ben Carter', w + ' pick: the second day still has only Ben');
    await p.locator(K + '[data-t=people]').click(); await wait(p); ok(/Not invited to a game yet/.test(await p.locator(K + '.pr', { hasText: 'Gina Hale' }).innerText()) && !(await p.locator(K + '.pr', { hasText: 'Gina Hale' }).locator('a.kb').count()) && /no answer 2/.test(await p.locator(K + '.pr', { hasText: 'Ben Carter' }).innerText()), w + ' pick: his golfers list says who is asked, and no Text for someone who is not'); await fit(p, w + ' pick, golfers list');
    ok(!errs.length, w + ' pick: no script errors ' + errs.join('|'));
    // the golfer who was picked opens his link: same saved games, his side of it
    const kept = await p.evaluate(() => window.name); await p.addInitScript(k => { if (!/host/.test(location.hash) && !window.__seeded) { window.__seeded = 1; if (!/"kgdb"/.test(window.name)) window.name = k; } }, kept);
    await p.goto('file://' + path.resolve(html) + '#link-pick&p=ben-carter'); await p.reload(); await wait(p, 1700);
    ok((await p.locator(K + '.kc').count()) === 2 && /Hi Ben/.test(await txt(p, '.kwho')) && !/No answer yet|Dana|Hank/.test(await p.locator('#bbsKG').innerText()), w + ' golfer: Ben sees his two games only, and not who else was asked'); await fit(p, w + ' golfer, his games'); await snap(p, '5-what-the-golfer-sees');
    await card(p, 0).locator('[data-a=yes]').click(); await wait(p); ok(/You’re in/.test(await card(p, 0).innerText()) && !/You’re in/.test(await card(p, 1).innerText()), w + ' golfer: in for one day, the other still open'); await p.reload(); await wait(p, 1700); ok(/You’re in/.test(await card(p, 0).innerText()), w + ' golfer: still in after a refresh');
    await p.locator(K + '[data-a=notme]').click(); await wait(p, 500); ok(!/Gina|Frank|Chris/.test(await p.locator('#bbsKG').innerText()) && (await p.locator(K + '[data-me]').count()) === 4, w + ' golfer: the name list holds only golfers who are on a game'); await browser.close();
    ({ browser, page: p } = await at(w, 'link-pick&p=gina-hale')); ok(!(await p.locator(K + '.kc').count()) && /No games for you right now/.test(await txt(p, '.kp')), w + ' golfer: not picked for anything, no game shows'); await fit(p, w + ' golfer, none'); await browser.close();
    // once texting is switched on, the pick itself sends it
    ({ browser, page: p, errs } = await host('host-pick-auto')); await open2(c1); ok(/They get a text as soon as you pick them/.test(await c1().innerText()), w + ' auto text: says so before he picks'); await pick(c1, 'ben-carter'); ok(/has been texted/.test(await c1().innerText()) && /Texted \w+ \d+:\d\d [AP]M, no answer yet/.test(await q(c1, '.gb').innerText()), w + ' auto text: the box says when he was texted'); await fit(p, w + ' auto text'); await snap(p, '6-sent-by-itself'); ok(!errs.length, w + ' auto text: no script errors ' + errs.join('|')); await browser.close();
    ({ browser, page: p } = await host('host-pick-auto=bad')); await open2(c1); await pick(c1, 'ben-carter'); ok(/The text did not go: the texting key was not accepted/.test(await q(c1, '.gb').innerText()) && /Text Ben/.test(await q(c1, '.gb').innerText()), w + ' auto text: one that fails says why, and he can text from his own phone'); await fit(p, w + ' auto text, failed'); await browser.close();
  }
  // ---- the host, from his tile
  ({ browser, page: p, errs } = await at(w, 'host'));
  await p.locator('#bbsGroups [data-o=sample-golfer]').click(); await wait(p, 900);
  ok((await p.locator(K + '.kc').count()) === data.games.length && (await p.locator(K + '.kt button').count()) === 3, w + ' host: his tile opens the games page with Add a game, Golfers, Invite link'); await fit(p, w + ' host, games'); await shot(p, w + '-3-host');
  await card(p, 1).locator('[data-a=open]').click(); await wait(p); ok((await card(p, 1).locator('.gb').count()) === (await card(p, 1).locator('select').count()) - 1, w + ' host: a game opens to a box for each golfer he picked'); await fit(p, w + ' host, one game open'); await shot(p, w + '-4-host-game');
  if (!dataFile) {
    await card(p, 1).locator('[data-ans=sample-ann]').selectOption('yes'); await wait(p); ok(/In: Sample G\., Sample A\./.test(await card(p, 1).innerText()), w + ' host: answers for a golfer');
    await card(p, 1).locator('[data-a=score]').click(); await wait(p); ok(await p.evaluate(() => window.__out.some(m => m.type === 'openCapture' && m.event === 'g2' && m.view === 'holes')), w + ' host: Score it opens the scorecard');
    await card(p, 1).locator('[data-a=edit]').click(); await wait(p); ok((await p.inputValue('#kgStart')) === '10:23' && (await p.inputValue('#kgSpots')) === '4', w + ' host: Change game is filled in'); await fit(p, w + ' host, game form'); await p.fill('#kgStart', '10:31'); await p.selectOption('#kgSpots', '5'); await p.locator(K + '[data-a=saveGame]').click(); await wait(p); ok(/10:31 AM/.test(await card(p, 1).innerText()) && /3 spots/.test(await card(p, 1).innerText()), w + ' host: new time and spots show');
    await card(p, 1).locator('[data-a=cancel]').click(); await wait(p); ok(/Tap again/.test(await card(p, 1).innerText()), w + ' host: Cancel game asks once more'); await card(p, 1).locator('[data-a=cancel]').click(); await wait(p); ok(/Cancelled/.test(await card(p, 1).innerText()), w + ' host: cancelled shows on the card'); await card(p, 1).locator('[data-a=undo]').click(); await wait(p); ok(!/Cancelled/.test(await card(p, 1).innerText()), w + ' host: put back on');
    await p.locator(K + '[data-t=add]').click(); await wait(p); await p.locator(K + '[data-a=saveGame]').click(); await wait(p); ok(/Pick the day/.test(await txt(p, '.km')), w + ' host: a game with no day is caught, form stays');
    await pickDate(p, '#kgDay', iso(12)); await p.fill('#kgStart', '09:10'); await p.fill('#kgCourse', 'Sam'); await wait(p, 700); await p.locator(K + '[data-c="0"]').click(); await wait(p); await p.locator(K + '[data-a=saveGame]').click(); await wait(p); ok((await p.locator(K + '.kc').count()) === data.games.length + 1 && /Sample Links/.test(await txt(p, '.kl')), w + ' host: adds a game at a course from the list');
  }
  await p.locator(K + '[data-t=people]').click(); await wait(p); ok((await p.locator(K + '.pr [data-p]').count()) >= data.people.length, w + ' host: golfers list'); await fit(p, w + ' host, golfers'); await shot(p, w + '-5-host-golfers');
  if (!dataFile) {
    const sms = await p.locator(K + 'a.kb').first().getAttribute('href'); ok(/^sms:5550100100\?&body=/.test(sms) && decodeURIComponent(sms).includes('/dashboard?games=' + KEY + '&p=sample-ann') && (await p.locator(K + 'a.kb').count()) === 6, w + ' host: Text is ready with his own link; none for a golfer with no phone');
    await p.locator(K + '[data-a=addP]').click(); await wait(p); await p.fill('#kgName', 'Sample Hal'); await fit(p, w + ' host, golfer form'); await p.locator(K + '[data-a=saveP]').click(); await wait(p); ok(/Sample Hal/.test(await txt(p, '.ppl')), w + ' host: adds a golfer');
    await p.locator(K + '[data-p=sample-hal]').click(); await wait(p); await p.locator(K + '[data-a=delP]').click(); await wait(p); await p.locator(K + '[data-a=delP]').click(); await wait(p); ok(!/Sample Hal/.test(await txt(p, '.ppl')), w + ' host: removes a golfer after a second tap');
  }
  await p.locator(K + '[data-t=link]').click(); await wait(p); ok((await p.inputValue('#kgInv')).includes('/dashboard?games='), w + ' host: invite text with the link'); await fit(p, w + ' host, invite link'); await shot(p, w + '-6-host-link');
  if (!dataFile) {
    await p.locator(K + '[data-a=copy]').click(); await wait(p); ok(/Copied/.test(await txt(p, '[data-a=copy]')), w + ' host: Copy it'); await p.locator(K + '[data-a=newLink]').click(); await wait(p); await p.locator(K + '[data-a=newLink]').click(); await wait(p); ok((await p.inputValue('#kgInv')).includes('cd34'), w + ' host: a new link after a second tap');
    await p.locator(K + '[data-a=back]').click(); await wait(p, 700); ok(await p.locator('#bbsGroups').isVisible() && !(await p.locator('#bbsKG').isVisible()), w + ' host: ‹ goes back to his tiles');
    await p.evaluate(() => window.__bbsOpenGroup('game-one')); await wait(p, 900); ok(!(await p.locator('#bbsKG').isVisible()) && await p.locator('#bbsGV').isVisible(), w + ' other groups keep their own screen');
  }
  ok(!errs.length, w + ' host: no script errors ' + errs.join('|')); await browser.close();
}
fs.unlinkSync(mocks); console.log(bad ? 'FAIL ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
