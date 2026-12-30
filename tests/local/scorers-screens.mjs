// Who can enter scores, on the screens (Kevin, Dec 30 2026), and two phones on the members page's own Add cards screen. Sample data only.
//  /board Scores & results (block bbs-scorers): the "Who can enter scores" card, picking and removing scorers.
//  /members event day: a player who may not score gets no score buttons; a picked scorer does.
//  /members Add cards: the same hole with another score asks which is right; a refused save says why and never says Posted.
// usage: node tests/local/scorers-screens.mjs <board.html> <members.html> [screenshot folder]
import { open } from './harness.mjs';
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), [boardFile, memFile, shots] = process.argv.slice(2);
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const mk = (base, name, add) => { const f = path.join(os.tmpdir(), name); fs.writeFileSync(f, fs.readFileSync(path.join(here, base), 'utf8') + '\n' + add); return f; };
const src = fs.readFileSync(path.join(here, '../../src/pages/Members.r4pxi.js'), 'utf8');
ok(/data && data\.say/.test(src), 'the members page turns a refused save into its message (page code)');
const B = mk('board-mocks.js', 'scorers-board.js', `
var __SC={eventId:'X',only:false,people:[]};
MOCK.boardScorers=function(ev,ch){__SC.eventId=ev;window.__sch=(window.__sch||[]).concat([ch||null]);ch=ch||{};if('only' in ch)__SC.only=ch.only;
 if(ch.add&&!__SC.people.some(function(p){return p.id===ch.add}))__SC.people.push({id:ch.add,name:'Cole, Sam'});if(ch.remove)__SC.people=__SC.people.filter(function(p){return p.id!==ch.remove});return __SC};
MOCK.boardMemberSearch=function(q){return /col/i.test(q)?[{_id:'m3',name:'Cole, Sam',active:true},{_id:'m9',name:'Colton, Pat',active:true}]:[]};`);
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(boardFile, B, w); page.setDefaultTimeout(8000);
  const card = () => page.evaluate(() => { const c = document.getElementById('scoCard'); return { text: c ? c.innerText.replace(/\s+/g, ' ') : '', on: !!(c && c.querySelector('input[value="only"]') || {}).checked, wide: document.documentElement.scrollWidth > innerWidth + 1,
    small: c ? [...c.querySelectorAll('*')].filter(x => !x.children.length && x.textContent.trim() && parseFloat(getComputedStyle(x).fontSize) < 16).length : -1, low: c ? [...c.querySelectorAll('button,input[type=search]')].filter(x => x.offsetParent && x.getBoundingClientRect().height < 44).length : -1 }; });
  await page.evaluate(() => go('scores')).catch(() => 0); await page.waitForSelector('#scoCard').catch(() => 0);
  let r = await card(); ok(/Who can enter scores/.test(r.text) && /Players in the event/.test(r.text) && !r.on, w + ' /board Scores: the card shows, players can score as today');
  await page.click('#scoCard input[value="only"]').catch(() => 0); await page.waitForTimeout(500);
  r = await card(); ok(r.on && await page.evaluate(() => (window.__sch || []).some(c => c && c.only === true)), w + ' switching to the board and picked scorers saves');
  await page.fill('#scoFind', 'col').catch(() => 0); await page.waitForSelector('#scoCard [data-sco-add="m3"]').catch(() => 0); await page.click('#scoCard [data-sco-add="m3"]').catch(() => 0); await page.waitForTimeout(500);
  r = await card(); ok(/Sam Cole/.test(r.text) && await page.evaluate(() => (window.__sch || []).some(c => c && c.add === 'm3')), w + ' a member is found by name and picked');
  ok(!r.wide && r.small === 0 && r.low === 0, w + ' fits, 16 px or larger, taps 44 px or taller (' + [r.wide, r.small, r.low].join() + ')');
  if (shots) { await page.evaluate(() => document.getElementById('scoCard').scrollIntoView({ block: 'center' })); await page.screenshot({ path: path.join(shots, 'who-can-enter-scores-' + w + '.png') }); }
  await page.click('#scoCard [data-sco-del="m3"]').catch(() => 0); await page.waitForTimeout(500);
  r = await card(); ok(r.text && !/Sam Cole/.test(r.text), w + ' and taken off');
  ok(!errs.length, w + ' /board: no page errors ' + errs.join(';')); await browser.close();
}
const DAY = o => mk('mem-mocks.js', 'scorers-mem.js', `
MOCK.eventDayEvents=[Object.assign({id:'evP',title:'Sample Pinehurst',startDate:new Date().toISOString(),canCapture:true,canScore:true,liveOff:false},${JSON.stringify(o)})];MOCK.captureAccess={ok:true};
var __H={p1:Array(18).fill(null),p2:Array(18).fill(null)};__H.p1[4]=null;
MOCK.captureInfo=function(){return {isAdmin:false,event:{id:'evP',title:'Sample Pinehurst',format:'2-man Modified Pinehurst'},pars:[4,4,3,5,4,4,3,5,4,4,4,3,5,4,4,3,5,4],photos:[],groups:[{key:'1A',time:'9:00',posted:false,players:[{entryId:'p1',status:'entered',name:'Sample Able',hcp:-2,holes:__H.p1.slice()},{entryId:'p2',status:'entered',name:'Sample Baker',hcp:8,holes:__H.p2.slice()}]}]}};
MOCK.captureSave=function(ev,g,rows){var S=window.__cards=window.__cards||[];S.push(JSON.parse(JSON.stringify(rows)));if(window.__refuse)throw new Error('Scoring opens at 8:55 AM on Sat, Jan 9.');
 if(S.length===1){__H.p1[4]=6;return {ok:true,saved:2,off:[],conflicts:[{key:'p1',name:'Sample Able',hole:5,theirs:6,mine:4,by:'Pat Sample (capture)'}]}}return {ok:true,saved:2,off:[],conflicts:[]}};`);
const post = async page => { await page.evaluate(() => go('capture', 'evP')); await page.waitForSelector('.cap-grps button[data-g="1A"]'); await page.click('.cap-grps button[data-g="1A"]'); await page.click('.cap-grps button[data-n="2"]'); await page.waitForSelector('.cap-pl input');
  await page.evaluate(() => document.querySelectorAll('.cap-pl input').forEach(i => { i.value = '4'; i.dispatchEvent(new Event('input', { bubbles: true })); })); await page.click('#capPost'); await page.waitForTimeout(900); };
for (const w of [390, 1280]) {
  let { browser, page, errs } = await open(memFile, DAY({ canCapture: false, canScore: false }), w); page.setDefaultTimeout(8000); await page.waitForTimeout(1500);
  const btns = () => page.evaluate(() => [...document.querySelectorAll('.bbs-day button')].map(b => b.textContent).join('|'));
  let t = await btns(); ok(!/Add cards|Score hole/.test(t) && /Live leaderboard/.test(t), w + ' event day, not a scorer: no score buttons (' + t + ')'); await browser.close();
  ({ browser, page, errs } = await open(memFile, DAY({}), w)); page.setDefaultTimeout(8000); await page.waitForTimeout(1500);
  t = await btns(); ok(/Add cards/.test(t) && /Score hole/.test(t), w + ' event day, a scorer: both score buttons');
  await post(page);
  t = await page.evaluate(() => document.getElementById('app').innerText); ok(/Hcp \+2/.test(t) && !/Hcp [-\u2212]/.test(t), w + ' a plus 2 shows as Hcp +2, never -2');
  let r = await page.evaluate(() => ({ ask: (document.querySelector('#bbsClash') || {}).innerText || '', first: (window.__cards || [])[0] }));
  ok(r.first && r.first[0].was && r.first[0].was.length === 18 && r.first[0].was[4] === null && r.first[0].wasStatus === 'entered', w + ' Add cards sends what the phone showed before');
  ok(/6/.test(r.ask) && /4/.test(r.ask) && /Hole 5/.test(r.ask) && /Pat Sample/.test(r.ask), w + ' the same hole with another score: both are shown and asked about');
  if (shots && w === 390) await page.screenshot({ path: path.join(shots, 'members-which-score.png') });
  await page.click('#bbsClash [data-w="mine"]').catch(() => 0); await page.click('#bbsClash .cl-go').catch(() => 0); await page.waitForTimeout(900);
  r = await page.evaluate(() => ({ n: (window.__cards || []).length, last: (window.__cards || []).slice(-1)[0], t: document.getElementById('app').innerText }));
  ok(r.n === 2 && r.last[0].holes[4] === 4 && r.last[0].was[4] === 6 && /Posted/.test(r.t), w + ' picking mine sends it again knowing the other score, then says Posted'); await browser.close();
  ({ browser, page, errs } = await open(memFile, DAY({}), w)); page.setDefaultTimeout(8000); await page.waitForTimeout(1500); await page.evaluate(() => { window.__refuse = 1; });
  await post(page); t = await page.evaluate(() => document.getElementById('app').innerText);
  ok(/Scoring opens at 8:55 AM/.test(t) && !/Posted to/.test(t) && await page.evaluate(() => [...document.querySelectorAll('.cap-pl input')].every(i => i.value === '4')), w + ' a refused save says why, does not say Posted, and keeps what was typed');
  ok(!errs.length, w + ' /members: no page errors ' + errs.join(';')); await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
