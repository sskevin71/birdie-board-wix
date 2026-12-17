// Kevin, Dec 15 2026: pro shop staff on MGA Admin (Kelly and Casey): log-in by email code, tournament screens only, the
// board's "Send pairings to the pro shop", and the Pro shop staff card on Board & roles. Block bbs-proshop
// (tests/local/proshop-block.html, apply name proshop). Rules: tests/local/pro-shop.mjs.
// usage: node tests/local/board-proshop.mjs <board.html>
import { open } from './harness.mjs';
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const base = fs.readFileSync(path.join(here, 'board-mocks.js'), 'utf8');
const STAFF = "[{_id:'ps-kelly-sample',firstName:'Kelly',lastName:'Sample',name:'Kelly Sample',title:'Director of Golf',email:'kelly@example.invalid',cell:'5555550100',areas:['flights','field'],linked:false},{_id:'ps-casey-sample',firstName:'Casey',lastName:'Sample',name:'Casey Sample',title:'Pro shop',email:'casey@example.invalid',cell:'',areas:['flights','field'],linked:true}]";
const mk = (name, extra) => { const f = path.join(os.tmpdir(), 'ps-' + name + '.js'); fs.writeFileSync(f, base + '\n' + extra); return f; };
const BOARD = mk('board', `window.__sent=[];window.__saved=null;
MOCK.boardProShopList={canEdit:true,choices:['flights','field','handicaps','scores'],labels:{},loginLink:'https://example.invalid/board',people:${STAFF}};
MOCK.boardSendToPro=function(ev,pro,note){window.__sent.push([ev,pro,note]);return {shop:true,people:[{name:'Kelly Sample',emailed:true,texted:true},{name:'Casey Sample',emailed:true,texted:false}],emailed:true,texted:true,test:true}};
MOCK.boardProShopSave=function(rows){window.__saved=rows;return {ok:true,saved:rows.length,people:rows.filter(function(r){return !r.remove}).map(function(r,i){return Object.assign({_id:r._id||('ps-new'+i),name:(r.firstName+' '+r.lastName).trim(),linked:false},r)})}};`);
const PRO = mk('pro', `MOCK.boardInit=Object.assign({},MOCK.boardInit,{me:{name:'Kelly Sample',title:'Director of Golf',areas:['flights'],proShop:true}});
MOCK.boardProShopHome=function(id){return {me:{name:'Kelly Sample',title:'Director of Golf',areas:['flights'],proShop:true},event:{_id:'ev0',title:'Sample Open',startDate:new Date().toISOString(),format:'2-Man'},lastSent:{by:'Sample Chairman',at:new Date().toISOString(),note:'Two late adds',status:'sent'}}};`);
const OUT = mk('out', `MOCK.boardInit=function(){throw new Error('Please log in.')};
var HOST=function(m,post){if(m.type==='ready')post({bb:1,type:'init',loggedIn:false,base:'https://example.invalid'});if(m.type==='proCodeSend'){window.__codeSend=m;post({bb:1,type:'proCodeResult',step:'send',ok:true,message:'If that name and email are on the pro shop list, we just emailed a 6-digit code.'})}if(m.type==='proCodeLogin'){window.__codeLogin=m;post({bb:1,type:'proCodeResult',step:'login',ok:true,message:'Logged in.'})}};`);
const yes = page => page.evaluate(() => { window.bbConfirm = async () => true; });

for (const w of [390, 1280]) {
  // 1. A board officer: Flights screen send card, Today's button, Board & roles card
  let { browser, page, errs } = await open(process.argv[2], BOARD, w);
  await yes(page);
  await page.evaluate(() => go('flights')); await page.waitForTimeout(2500);
  let s = await page.evaluate(() => { const c = document.getElementById('psFl'); return { has: !!c, names: c ? [...c.querySelectorAll('.ps-who li')].map(x => x.textContent) : [], after: c && document.getElementById('fl') && document.getElementById('fl').nextElementSibling === c }; });
  ok(s.has && s.names.length === 2 && s.after, w + ' Flights: "Send pairings to the pro shop" card under the flights, naming ' + s.names.join(', '));
  await page.fill('#psFlN', 'Two late adds'); await page.click('#psFl button.gold'); await page.waitForTimeout(800);
  s = await page.evaluate(() => ({ sent: window.__sent, out: (document.getElementById('psFlM') || {}).textContent || '' }));
  ok(s.sent.length === 1 && s.sent[0][1] === 'shop' && s.sent[0][2] === 'Two late adds' && /Sent\./.test(s.out) && /Kelly Sample: emailed, texted/.test(s.out), w + ' the button sends to the pro shop with the note and says who got it: ' + s.out);
  await page.evaluate(() => go('home')); await page.waitForTimeout(2500);
  await page.evaluate(() => proForm()); await page.waitForTimeout(800);
  s = await page.evaluate(() => ({ card: !!document.getElementById('psQa'), other: /Send to someone else/.test((document.getElementById('qa') || {}).textContent || '') }));
  ok(s.card && s.other, w + ' Today: Send pairings to the pro opens the pro shop send, with "Send to someone else instead"');
  await page.evaluate(() => go('roles')); await page.waitForTimeout(2500);
  s = await page.evaluate(() => { const c = document.getElementById('psRoles'); return { has: !!c, rows: c ? c.querySelectorAll('tr[data-i]').length : 0, side: document.documentElement.scrollWidth <= innerWidth + 1 }; });
  ok(s.has && s.rows === 2 && s.side, w + ' Board & roles: Pro shop staff card with 2 people, no sideways page scroll');
  await page.click('#psRoles > :first-child'); await page.waitForTimeout(300); // Board & roles cards open from their heading
  await page.click('#psRoles button[onclick="bbProShopAdd()"]'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => document.getElementById('psRoles').classList.contains('bd1-open') || !document.getElementById('psRoles').classList.contains('bd1-c')), w + ' the card stays open after Add');
  await page.evaluate(() => { const tr = [...document.querySelectorAll('#psRoles tr[data-i]')].pop(); tr.querySelector('.ps-fn').value = 'Pat'; tr.querySelector('.ps-ln').value = 'New'; tr.querySelector('.ps-em').value = 'pat@example.invalid'; });
  await page.click('#psRoles button[onclick="bbProShopSave()"]'); await page.waitForTimeout(800);
  s = await page.evaluate(() => ({ saved: window.__saved, msg: (document.querySelector('#psRoles .msg') || {}).textContent || '' }));
  ok(s.saved && s.saved.length === 3 && s.saved[2].firstName === 'Pat' && s.saved[2].areas.join() === 'flights' && /Saved/.test(s.msg), w + ' Add + Save sends the new person with flights ticked (the field off): ' + s.msg);
  ok(!errs.length, w + ' board officer: no script errors ' + errs.join(' | '));
  await browser.close();

  // 2. Pro shop staff signed in: four tabs, the Pro shop home, other screens closed
  ({ browser, page, errs } = await open(process.argv[2], PRO, w));
  await page.waitForTimeout(1500);
  s = await page.evaluate(() => ({ cur: S.cur, tabs: [...document.querySelectorAll('#tabs button')].map(b => b.textContent.trim()), h: (document.querySelector('#app h2') || {}).textContent, btns: [...document.querySelectorAll('#app .ps-big')].map(b => b.textContent.trim()) }));
  ok(s.cur === 'prohome' && s.tabs.join('|') === 'Pro shop|Rules|Flights & tee times|Scorecards', w + ' pro shop opens on its home with four tabs: ' + s.tabs.join(', '));
  ok(s.btns.length === 3 && /Rules/.test(s.btns[0]) && /Flights, pairings and tee times/.test(s.btns[1]) && /Print scorecards/.test(s.btns[2]), w + ' home buttons (no Field unless ticked): ' + s.btns.join(' / '));
  await page.evaluate(() => go('field')); await page.waitForTimeout(1500);
  ok(await page.evaluate(() => S.cur) === 'prohome', w + ' Field is closed when it is not ticked');
  await page.evaluate(() => go('prorules')); await page.waitForTimeout(2000);
  s = await page.evaluate(() => ({ cur: S.cur, h: [...document.querySelectorAll('#app h2')].map(x => x.textContent), sheet: !!document.querySelector('#psSheet table') }));
  ok(s.cur === 'prorules' && s.h[0] === 'Rules' && s.sheet, w + ' Rules shows the event\'s tournament sheet: ' + s.h.join(' / '));
  await page.click('button[onclick="bbProRulesPrint()"]'); await page.waitForTimeout(400);
  ok(await page.evaluate(() => !!document.querySelector('#bb_print table')), w + ' Print the rules opens the print page');
  await page.evaluate(() => document.getElementById('bb_print').remove());
  await page.evaluate(() => { window.__calls.length = 0; go('minutes'); }); await page.waitForTimeout(1500);
  s = await page.evaluate(async () => { let money = ''; try { await call('boardMoney'); } catch (e) { money = e.message; } return { cur: S.cur, money, calls: window.__calls.filter(f => /Money|Minutes|Chat/.test(f)) }; });
  ok(s.cur === 'prohome' && /tournament screens only/.test(s.money) && !s.calls.length, w + ' Minutes opens the pro shop home instead; money calls stop in the page (no server call)');
  await page.evaluate(() => go('flights')); await page.waitForTimeout(2500);
  s = await page.evaluate(() => ({ cur: S.cur, fl: !!document.getElementById('fl'), send: !!document.getElementById('psFl') }));
  ok(s.cur === 'flights' && s.fl && !s.send, w + ' pro shop opens Flights (no send-to-pro-shop card for them)');
  await page.evaluate(() => go('cards')); await page.waitForTimeout(2500);
  s = await page.evaluate(() => ({ cur: S.cur }));
  ok(s.cur === 'cards', w + ' pro shop opens Scorecards');
  ok(!errs.length, w + ' pro shop: no script errors ' + errs.join(' | '));
  await browser.close();

  // 3. Signed out: Pro shop log-in under "Board only"
  ({ browser, page, errs } = await open(process.argv[2], OUT, w));
  await page.waitForTimeout(1500);
  s = await page.evaluate(() => ({ h: [...document.querySelectorAll('#app h2')].map(x => x.textContent), box: !!document.getElementById('psLogin') }));
  ok(s.h.includes('Board only') && s.box, w + ' signed out: Pro shop staff log-in under Board only');
  await page.click('#psOpen'); await page.fill('#psLn', 'Sample'); await page.fill('#psEm', 'kelly@example.invalid'); await page.click('#psSend'); await page.waitForTimeout(500);
  s = await page.evaluate(() => ({ sent: window.__codeSend, code: !!document.getElementById('psCode') }));
  ok(s.sent && s.sent.lastName === 'Sample' && s.sent.email === 'kelly@example.invalid' && s.code, w + ' Email me a code asks the page for a code, then shows the code box');
  await page.fill('#psCode', '123 456'); await page.click('#psGo'); await page.waitForTimeout(500);
  s = await page.evaluate(() => ({ login: window.__codeLogin, msg: (document.querySelector('#psLogin .msg') || {}).textContent }));
  ok(s.login && s.login.code === '123456' && /Logged in/.test(s.msg), w + ' Log in sends the code to the page: ' + s.msg);
  const look = await page.evaluate(() => [...document.querySelectorAll('#psLogin input, #psLogin button')].filter(x => x.offsetParent).map(x => [x.offsetHeight, parseFloat(getComputedStyle(x).fontSize)]));
  ok(look.every(([h, f]) => h >= 44 && f >= 16), w + ' log-in boxes and buttons 44 px and 16 px or more');
  ok(!errs.length, w + ' signed out: no script errors ' + errs.join(' | '));
  await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
