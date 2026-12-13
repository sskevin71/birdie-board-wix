// Sterling MGA how-to videos (Kevin, Dec 13 2026: "Film them"). Takes phone screenshots of the signed-in
// /members screens (src/public/membersApp.js) with MADE-UP data only (tests/local/mem-mocks.js, renamed to a
// sample member "Pat Miller"), plus a list of the visible buttons and their boxes, so the captioned videos can be
// cut from them. Nothing here touches the live site or the roster.
// usage: node tests/howto/shots.mjs <members.html from codec.mjs dec> <out dir>      (needs playwright)
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
const [html, OUT] = process.argv.slice(2);
fs.mkdirSync(OUT, { recursive: true });

let mocks = fs.readFileSync(path.join(here, '..', 'local', 'mem-mocks.js'), 'utf8')
  .replace(/Member, Sample/g, 'Miller, Pat').replace(/Sample Member/g, 'Pat Miller')
  .replace(/firstName: 'Sample', lastName: 'Member'/g, "firstName: 'Pat', lastName: 'Miller'")
  .replace(/Sample Country Club MGA/g, 'Sterling Country Club MGA').replace(/Sample Country Club/g, 'Sterling Country Club')
  .replace(/Sample Event 1/g, 'Rust Buster').replace(/Sample Event 2/g, 'Shamrock 2-Man').replace(/Sample Event 3/g, 'Masters Scramble')
  .replace(/Sample Past Event/g, 'Turkey Trot');
mocks += `
DASH.org.logoUrl = 'https://static.wixstatic.com/media/9c35bb_52c8afd698dd4e82bbad028035b92b96~mv2.png';
DASH.org._id = 'sterling-mga'; DASH.org.slug = 'sterling-mga';
// made-up names in place of "Player 1, Sample" so the screens read like a real club (none is a real member)
var FN = ["Alan","Bill","Chris","Dan","Ed","Frank","Greg","Hank","Ian","Jim","Ken","Larry","Mike","Ned","Owen","Paul","Rick","Steve","Tom","Vic"];
var LN = ["Adams","Baker","Carter","Dalton","Ellis","Foster","Grant","Hayes","Irwin","Jensen","Keller","Lowe","Mason","Nolan","Owens","Parker","Quinn","Reed","Stone","Turner","Upton","Vance","Walsh","Young"];
PN = function (i) { return LN[i % 24] + ", " + FN[(i * 7 + Math.floor(i / 24)) % 20]; };
var FL = function (i) { var n = PN(i).split(", "); return n[1] + " " + n[0]; };
HCP.forEach(function (h, i) { h.name = PN(i); });
var DIR2 = DIR.map(function (d, i) { var n = PN(i).split(", "); return Object.assign({}, d, { name: n[1] + " " + n[0], lastFirst: PN(i), nickname: "", email: n[1].toLowerCase() + "@example.invalid" }); }).sort(function (a, b) { return a.lastFirst < b.lastFirst ? -1 : 1; });
MOCK.directory = function (q) { q = String(q || "").toLowerCase(); return DIR2.filter(function (m) { return m.name.toLowerCase().indexOf(q) >= 0; }); };
TEE_EV.groups.forEach(function (g, gi) { g.players.forEach(function (p, k) { if (!p.me) p.name = PN(gi * 4 + k); }); });
Object.keys(TEE_EV.flights).forEach(function (f) { TEE_EV.flights[f].forEach(function (p, k) { if (!p.me) p.name = PN((f - 1) * 24 + k); }); });
TEE_EV.mine.group.forEach(function (p, k) { if (!p.me) p.name = PN(40 + k); });
var PNAMES = ["Turkey Trot","Fall Classic","Hotter Than Hell","Red White & Blue","Member-Member","Masters Scramble","Shamrock 2-Man","Rust Buster","Club Championship","Birdie Mania","Senior Championship"];
PEV.forEach(function (e, i) { e.title = PNAMES[i]; });
var NEXT = ["Rust Buster", "Shamrock 2-Man", "Masters Scramble"];
[DASH.nextEvents, MOCK.listSignups, RULE_EVS].forEach(function (l) { l.forEach(function (e, i) { e.title = NEXT[i]; e.sheet.rows[1].lines = ["$60 a player, paid in the pro shop"]; e.sheet.rules = ["Play it as it lies", "Ties broken by matching cards"]; e.sheet.committee = "MGA Tournament Committee"; }); });
TEE0.events[0].title = "Rust Buster"; TEE0.events[0].mine.group.forEach(function (p, k) { if (!p.me) p.name = PN(50 + k); });
DASH.clubEvents[0].title = "Club Holiday Party"; DASH.clubEvents[0].details = "Dinner and music in the clubhouse"; DASH.clubEvents[0].price = "$45 a person";
DASH.latestResult.eventName = "Turkey Trot";
[DASH.nextEvents, MOCK.listSignups].forEach(function (l) { l[2].state = "notOpen"; l[2].label = "Sign Up opens Sun, Jan 10"; });
var NEWS = [["Sign-up opens January 10", "Sign-up for MGA events opens on this site Sunday, January 10, starting with the Rust Buster on February 13."], ["Turkey Trot results are posted", "Results by flight, prize money and Player of the Year points are under Results."], ["Handicaps updated", "MGA handicaps were loaded from the pro shop this week."]];
MOCK.newsList = MOCK.newsList.map(function (n, i) { var x = NEWS[i % 3]; return Object.assign({}, n, { title: x[0], description: x[1], attachment: "" }); });
var CH = ["Is my tee time for the Rust Buster set yet?", "Not yet. Pairings go out the Thursday before the event.", "Thanks. Can I play the Gold tees?", "Yes, I changed your tee box to Gold."];
CHAT = CHAT.slice(-4).map(function (c, i) { return Object.assign({}, c, { text: CH[i], by: i % 2 ? "MGA Board" : "Pat Miller" }); });
Object.assign(MOCK.myAccount, { lastName: "Miller", firstName: "Pat", nickname: "", email: "pat.miller@example.invalid", cell: "555-0142", carrier: "", phone: "", ghin: "1234567" });
DASH.announcement = { title: 'Welcome to the new Sterling MGA site', description: 'Log in with your last name and GHIN number. Sign-up for MGA events opens here Sunday, January 10.' };
`;

const shots = [];
async function snap(page, name, note) {
  await page.waitForTimeout(900);
  const file = name + '.png';
  await page.screenshot({ path: path.join(OUT, file) });
  const els = await page.evaluate(() => {
    const out = [];
    document.querySelectorAll('button, a, input, select, textarea, h1, h2, h3, [role=button], .card, [id^=sh]').forEach(el => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height || r.bottom < 0 || r.top > innerHeight || getComputedStyle(el).visibility === 'hidden') return;
      out.push({ tag: el.tagName.toLowerCase(), id: el.id || '', cls: String(el.className || '').slice(0, 40),
        text: (el.innerText || el.value || el.getAttribute('aria-label') || el.placeholder || '').replace(/\s+/g, ' ').trim().slice(0, 90),
        box: [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)] });
    });
    return out;
  });
  shots.push({ name, file, note: note || '', els });
  console.log('shot', name, els.length);
}
async function step(page, name, fn, note) {
  try { await fn(); await snap(page, name, note); }
  catch (e) { console.log('FAIL', name, String(e.message).slice(0, 200)); shots.push({ name, error: String(e.message).slice(0, 300) }); }
}
const go = (page, ...a) => page.evaluate(a => { window.go(...a); }, a);
const top = page => page.evaluate(() => scrollTo(0, 0));
const into = (page, sel) => page.evaluate(s => { const e = document.querySelector(s); if (!e) throw new Error('no ' + s); e.scrollIntoView({ block: 'start' }); scrollBy(0, -12); }, sel);
const clickText = async (page, re) => { const b = page.locator('button, a, [role=button]').filter({ hasText: re }).first(); await b.scrollIntoViewIfNeeded(); await page.waitForTimeout(300); await b.click(); };

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
page.setDefaultTimeout(8000);
const errs = []; page.on('pageerror', e => errs.push(String(e.message)));
await page.addInitScript(`(function(){
  window.__calls=[];window.__unknown=[];window.__MV={chat:1,tee:1};
  ${mocks}
  addEventListener('message',function(e){var m=e.data||{};if(!m.bb)return;
    if(m.type==='ready'){postMessage({bb:1,type:'init',loggedIn:true,view:'',base:'https://example.invalid'},'*');return}
    if(m.type==='call'||m.type==='gcall'){window.__calls.push(m.fn);var f=MOCK[m.fn];var d;var back=m.type==='gcall'?'gresult':'result';
      try{if(f===undefined){window.__unknown.push(m.fn);throw new Error('no mock '+m.fn)}d=typeof f==='function'?f.apply(null,m.args||[]):f;
        postMessage({bb:1,type:back,id:m.id,ok:true,data:JSON.parse(JSON.stringify(d===undefined?null:d))},'*')}
      catch(x){postMessage({bb:1,type:back,id:m.id,ok:false,error:String(x.message)},'*')}}
  });})();`);
await page.goto('file://' + path.resolve(html));
await page.waitForTimeout(3500);
console.log('errors after load', errs.slice(0, 3));

// Video 2: your MGA home
await step(page, 'home-top', () => top(page));
await step(page, 'home-upcoming', () => into(page, '#shUpcoming'));
await step(page, 'home-handicap', () => into(page, '#shHcp'));
await step(page, 'home-season', () => into(page, '#shSeason'));
await step(page, 'home-tiles', () => page.evaluate(() => { const g = [...document.querySelectorAll('.grid')].find(x => x.offsetParent); if (!g) throw new Error('no grid'); g.scrollIntoView({ block: 'start' }); scrollBy(0, -12); }));
await step(page, 'home-more', () => clickText(page, /^\s*➕?\s*More \(/));
await step(page, 'menu', async () => { await go(page, 'home'); await page.waitForTimeout(800); await top(page); await clickText(page, /☰/); });
await step(page, 'hcwhy', async () => { await page.keyboard.press('Escape'); await go(page, 'hcWhy'); await top(page); });
await step(page, 'hcwhy-2', () => page.evaluate(() => scrollBy(0, 700)));
// Video 3: results and standings
await step(page, 'results', async () => { await go(page, 'results'); await top(page); });
await step(page, 'event-results', async () => { await go(page, 'eventResults', 'evp1'); await top(page); });
await step(page, 'event-results-2', () => page.evaluate(() => scrollBy(0, 600)));
await step(page, 'poy', async () => { await go(page, 'poy'); await top(page); });
await step(page, 'poy-me', () => page.evaluate(() => { const r = [...document.querySelectorAll('tr, li, .row, div')].filter(x => /Miller, Pat/.test(x.textContent) && x.children.length < 12).pop(); if (r) { r.scrollIntoView({ block: 'center' }); } }));
await step(page, 'player', async () => { await go(page, 'player', 'p13'); await top(page); });
// Video 4: sign up
await step(page, 'signups', async () => { await go(page, 'signups'); await top(page); });
await step(page, 'signups-2', () => page.evaluate(() => scrollBy(0, 500)));
await step(page, 'signups-3', () => page.evaluate(() => scrollBy(0, 600)));
await step(page, 'details', async () => { await go(page, 'home'); await page.waitForTimeout(800); await into(page, '#shUpcoming'); await clickText(page, /Details/); });
await step(page, 'whos-playing', async () => { await go(page, 'whosPlaying', 'ev2'); await top(page); });
// Video 5: event day
await step(page, 'teetimes', async () => { await go(page, 'teetimes'); await top(page); });
await step(page, 'live', async () => { await go(page, 'live'); await top(page); });
// Video 6: people and details
await step(page, 'directory', async () => { await go(page, 'directory'); await top(page); });
await step(page, 'directory-typed', async () => { const i = page.locator('input').first(); await i.fill('Bak'); await i.dispatchEvent('input'); });
await step(page, 'chat', async () => { await go(page, 'chat'); await top(page); });
await step(page, 'account', async () => { await go(page, 'account'); await top(page); });
await step(page, 'account-2', () => page.evaluate(() => scrollBy(0, 600)));

fs.writeFileSync(path.join(OUT, 'shots.json'), JSON.stringify({ errs, unknown: await page.evaluate(() => window.__unknown), shots }, null, 1));
console.log('page errors', errs.length, errs.slice(0, 5));
await browser.close();
