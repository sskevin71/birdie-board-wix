// Kevin, Dec 29 2026: "for MGA's and Golf Clubs the BBS logo is not the main logo on top" and the other client pages brought up to
// the Sterling MGA build. Sample data only.   node tests/local/club-top.mjs [folder for screenshots]   (about a minute)
// 1 backend/clientBrand.js: which clients are clubs. 2 the club bar on the client app and /scorecards (blocks bbs-clubbar), with
// Log In / Log Off, and nothing for other clients or the Sterling MGA. 3 My Event Center (bbs-ecclub): club look on, readable, off again.
// 4 event apps on a phone: no tab word broken, header inside the screen (bbs-evtabs), a plain sign-in note signed out (bbs-signin).
// 5 client pages: Sign in button signed out, nothing under 16 px, no tile word broken (bbs-clfix). 6 each app carries its blocks.
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
import { brandFor, eventBrandFor, isClubType, BRAND_DEFAULTS } from '../../src/backend/clientBrand.js';
import { LT_MARK_SVG } from '../../src/backend/ltLogo.js';
import { openClient } from './client-harness.mjs'; import { open } from './harness.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '../..'), OUT = process.argv[2] || '';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'club-'));
const app = (f, name) => { const l = fs.readFileSync(path.join(root, 'src/public', f), 'utf8').split('\n').find(x => x.startsWith('export const ' + name + ' = "')); const o = path.join(tmp, f + name + '.html'); fs.writeFileSync(o, JSON.parse(l.match(/= (".*");\s*$/)[1])); return o; };
const shot = async (p, n) => { if (OUT) { fs.mkdirSync(OUT, { recursive: true }); await p.screenshot({ path: path.join(OUT, n + '.png') }); } };
// ---------- 1
const rows = { 'le-triomphe': { title: 'LT', type: 'club events (Cajun Four Ball)' }, 'cox-classic': { title: 'Cox', type: 'golf trip', logoUrl: 'https://x/y.png' }, 'new-club': { title: 'New Club', type: 'Golf Club', logoUrl: 'https://x/n.png', primaryColor: '#123456' }, 'new-mga': { title: 'New MGA', type: 'MGA/LGA' }, 'sterling-mga': { title: 'Sterling', type: 'MGA/LGA', logoUrl: 'https://x/s.png' }, 'signature-brand-strategies': { title: 'SBS', type: 'consultant', logoUrl: 'https://x/b.png' } };
const g = id => rows[id] || null;
ok((await brandFor('le-triomphe', g)).club === true && (await brandFor('new-club', g)).club === true, 'Le Triomphe and a new golf club with a logo: the club look');
ok(await brandFor('new-mga', g) === null, 'a club with no logo yet keeps the page as it is');
ok(await brandFor('cox-classic', g) === null && await brandFor('nobody', g) === null, 'a golf trip keeps the Birdie Board Solutions logo');
ok(!('club' in await brandFor('sterling-mga', g)) && !('club' in await brandFor('signature-brand-strategies', g)), 'the Sterling MGA and Signature Brand Strategies answers are as before');
ok((await eventBrandFor('e', () => ({ organizationId: 'new-club' }), g)).club === true && await eventBrandFor('e', () => ({ organizationId: 'cox-classic' }), g) === null, 'the same on an event\'s scorecards page');
ok(['MGA/LGA', 'golf club', 'Country Club', 'club events (x)'].every(isClubType) && !['golf trip', 'charity', 'corporate', 'weekly games', ''].some(isClubType), 'club types');
// ---------- 2
const D = Object.assign({ id: 'le-triomphe' }, BRAND_DEFAULTS['le-triomphe']); const logo = p => p.route(D.logoUrl, r => r.fulfill({ status: 200, contentType: 'image/svg+xml', body: LT_MARK_SVG }));
const CL = app('clientApp.js', 'APP_HTML'), CAP = app('captureApp.js', 'APP_HTML'), EC = app('eventCenterApp.js', 'EVENT_CENTER_HTML');
const bar = p => p.evaluate(() => { const v = e => !!e && e.offsetHeight > 0 && getComputedStyle(e).visibility !== 'hidden', t = document.querySelector('body>.top'), R = e => e && e.getBoundingClientRect(), l = t.querySelector('.clb-logo'), b = t.querySelector('.clb-b'), n = t.querySelector('.t2') || t.querySelector('.brand');
  return { logo: v(l) && l.querySelector('img').naturalWidth > 0, left: l && n && R(l).right <= R(n).left + 1, btn: b && b.textContent, bh: b && b.offsetHeight, name: n && n.textContent, bbs: /Birdie Board/.test(t.innerText), banner: v(document.getElementById('bbsCB')), h: t.offsetHeight, side: document.documentElement.scrollWidth > innerWidth + 1, out: [...t.querySelectorAll('*')].some(e => v(e) && R(e).right > innerWidth + 1), foot: (document.getElementById('bbsCBfoot') || {}).textContent, bg: getComputedStyle(t).backgroundColor }; });
const jobs = [];
for (const w of [390, 768, 1280]) {
  jobs.push(async () => { for (const [n, op] of [['client', () => openClient(CL, path.join(here, 'cl-mocks.js'), 'letriomphe', w)], ['scorecards', () => open(CAP, path.join(here, 'cap-mocks.js'), w)]]) {
    const { browser, page, errs } = await op(); await logo(page);
    await page.evaluate(b => { window.__log = []; addEventListener('message', e => { if ((e.data || {}).type === 'bbs-clublog') window.__log.push(e.data.act); }); postMessage({ type: 'bbs-brand', brand: b, loggedIn: true }, '*'); }, D); await page.waitForTimeout(1400);
    const s = await bar(page), L = w + ' ' + n + ': ';
    ok(s.logo && s.left && s.bg === 'rgb(0, 43, 29)' && !s.banner, L + 'one bar, club logo at the left, club green ' + JSON.stringify(s));
    ok(!s.bbs && /Club/.test(s.name) && s.foot === 'Powered by Birdie Board Solutions', L + 'no Birdie Board Solutions at the top, one line at the foot');
    ok(s.btn === 'Log Off' && s.bh >= 44 && !s.side && !s.out && s.h <= (w < 700 ? 170 : 110), L + 'Log Off, nothing off the screen, ' + s.h + ' px high');
    await page.click('.clb-b'); await page.waitForTimeout(200); ok((await page.evaluate(() => window.__log.join())) === 'out', L + 'Log Off asks the page to log off');
    await shot(page, n + '-' + w); ok(!errs.length, L + 'no script errors ' + errs[0]); await browser.close(); } });
}
jobs.push(async () => { const { browser, page } = await openClient(CL, path.join(here, 'cl-mocks.js'), 'trip', 390); await page.evaluate(() => postMessage({ type: 'bbs-brand', brand: null }, '*')); await page.waitForTimeout(900);
  ok(await page.evaluate(() => !document.querySelector('.clb-logo,.clb-b') && !document.documentElement.classList.contains('clb')), 'Cox and the other golf trips: no club bar'); await browser.close();
  const c = await open(CAP, path.join(here, 'cap-mocks.js'), 390); await c.page.evaluate(() => postMessage({ type: 'bbs-brand', brand: { id: 'sterling-mga', title: 'Sterling MGA', logoUrl: 'https://example.invalid/s.png', primaryColor: '#1F3A2B', accentColor: '#C9A227' } }, '*')); await c.page.waitForTimeout(900);
  ok(await c.page.evaluate(() => !document.querySelector('.clb-logo,.clb-b') && !document.documentElement.classList.contains('clb')), 'a Sterling MGA event\'s scorecards page: no club bar, its own look'); await c.browser.close(); });
// ---------- 3
const lum = "function L(c){c=(c.match(/[\\d.]+/g)||[0,0,0]).slice(0,3).map(function(v){v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*c[0]+.7152*c[1]+.0722*c[2]}";
for (const w of [390, 768, 1280]) jobs.push(async () => {
  const { browser, page, errs } = await open(EC, path.join(here, 'ec-mocks.js'), w); await logo(page);
  const all = () => page.evaluate(() => JSON.stringify([...document.querySelectorAll('header,header *,#bbsGV *')].filter(e => e.offsetHeight).map(e => { const c = getComputedStyle(e); return [c.color, c.backgroundColor, c.borderTopColor, e.className].join(); })));
  await page.click('#bbsGroups [data-o="willett-one"]'); await page.waitForTimeout(1000); const before = await all();
  await page.evaluate(b => postMessage({ bb: 1, type: 'clubview', brand: b }, '*'), D); await page.waitForTimeout(900);
  const s = await page.evaluate(new Function(lum + "var h=document.querySelector('header'),bad=[];document.querySelectorAll('#bbsGV *,header *').forEach(function(e){if(!e.offsetHeight||![].some.call(e.childNodes,function(n){return n.nodeType===3&&n.textContent.trim()}))return;var b=e,bg='';while(b&&(bg=getComputedStyle(b).backgroundColor,/, 0\\)|transparent/.test(bg))){if(/gradient/.test(getComputedStyle(b).backgroundImage)){bg=(getComputedStyle(b).backgroundImage.match(/rgb\\([^)]*\\)/)||['rgb(0,0,0)'])[0];break}b=b.parentElement}var x=L(getComputedStyle(e).color),y=L(bg||'rgb(255,255,255)');var r=(Math.max(x,y)+.05)/(Math.min(x,y)+.05);if(r<3)bad.push(e.textContent.trim().slice(0,30)+' '+r.toFixed(1))});return {h1:h.querySelector('h1').textContent,logo:h.querySelector('.ecl-logo img').naturalWidth>0,bg:getComputedStyle(h).backgroundColor,im:getComputedStyle(h).backgroundImage,navy:[].filter.call(document.querySelectorAll('header,#bbsGV *'),function(e){return e.offsetHeight&&getComputedStyle(e).backgroundColor==='rgb(11, 31, 51)'}).length,foot:getComputedStyle(document.querySelector('.bbs-foot'),'::after').content,mark:[].some.call(document.querySelectorAll('.bbs-foot img,.bbs-foot b'),function(e){return e.offsetHeight>0}),bad:bad,side:document.documentElement.scrollWidth>innerWidth+1}"));
  ok(s.h1 === D.title && s.logo && s.bg === 'rgb(0, 43, 29)' && s.im === 'none' && !s.mark && /Powered by Birdie/.test(s.foot), w + ' My Event Center, a club\'s screen: its logo, name and green ' + JSON.stringify(s));
  ok(!s.navy && !s.bad.length && !s.side, w + ' club screen: no navy left, every word readable, nothing runs off the side'); await shot(page, 'eventcenter-' + w);
  await page.evaluate(() => postMessage({ bb: 1, type: 'clubview', brand: null }, '*')); await page.waitForTimeout(500);
  ok(await all() === before, w + ' leaving the club: every colour is back as it was'); ok(!errs.length, w + ' My Event Center: no script errors ' + errs[0]); await browser.close(); });
// ---------- 4
const mocks = fs.readFileSync(path.join(here, 'pe-mocks.js'), 'utf8'), outM = path.join(tmp, 'out.js');
fs.writeFileSync(outM, mocks + "\n['storeGet','storeList','storeCanEdit','storeIsOwner','storeMe'].forEach(function(k){MOCK[k]=function(){throw new Error('no')}});var HOST=function(m,post){if(m.type==='bbs-signq')post({type:'bbs-signa',loggedIn:false});if(m.type==='bbs-signgo')window.__go=1};");
const EV = [['tripApp.js', 'TRIP_HTML'], ['willettApp.js', 'WILLETT_HTML'], ['rackApp.js', 'RACK_HTML'], ['groupsApp.js', 'GROUPS_HTML'], ['ryderApp.js', 'RYDER_HTML']];
for (const [f, n] of EV) jobs.push(async () => { const h = app(f, n);
  for (const w of [360, 390]) { const { browser, page } = await open(h, path.join(here, f === 'rackApp.js' ? 'rk-mocks.js' : 'pe-mocks.js'), w); await page.waitForTimeout(900);
    const s = await page.evaluate(() => { const cut = []; document.querySelectorAll('[role=tab]').forEach(b => { const x = b.querySelector('span') || b, r = document.createRange(), t = document.createTreeWalker(b, 4); let k; while ((k = t.nextNode())) for (const m of k.textContent.matchAll(/[^\s-]+/g)) { r.setStart(k, m.index); r.setEnd(k, m.index + m[0].length); if (new Set([...r.getClientRects()].map(q => Math.round(q.top))).size > 1) cut.push(m[0]); } if (x.scrollWidth > x.clientWidth + 1 && x.clientWidth) cut.push(x.textContent); });
      const t = document.querySelector('[role=dialog]>[class$="-top"]'); return { cut, off: [...t.querySelectorAll('*')].filter(e => e.offsetHeight && e.getBoundingClientRect().right > innerWidth + 1).length, side: document.documentElement.scrollWidth > innerWidth + 1, x: !!t.querySelector('[class$="-x"]') }; });
    ok(!s.cut.length && !s.off && !s.side && s.x, w + ' ' + f + ': no tab word broken, header with its close button inside the screen ' + JSON.stringify(s)); await shot(page, f.replace('App.js', '') + '-' + w); await browser.close(); }
  if (f === 'ryderApp.js') return; // signin-note.mjs
  for (const w of [390, 1280]) { const { browser, page } = await open(h, outM, w); await page.waitForTimeout(900);
    const look = () => page.evaluate(() => { const v = e => e.offsetHeight > 0; return { n: [...document.querySelectorAll('.sin-in')].filter(v).length, red: [...document.querySelectorAll('[role=alert]')].filter(v).map(e => e.textContent).join(), load: [...document.querySelectorAll('p.mut')].some(e => v(e) && /^Loading/.test(e.textContent)) }; });
    let s = await look(); ok(s.n === 1 && !s.red && !s.load, w + ' ' + f + ' signed out: the plain sign-in note, no red error ' + JSON.stringify(s)); await shot(page, 'signedout-' + f.replace('App.js', '') + '-' + w);
    const tabs = await page.locator('[role=tab]').count(), wrong = []; for (let i = 0; i < tabs; i++) { await page.locator('[role=tab]').nth(i).click(); await page.waitForTimeout(150); s = await look(); if (s.red || s.n > 1) wrong.push(i + JSON.stringify(s)); }
    ok(!wrong.length, w + ' ' + f + ' signed out: no red error on any of ' + tabs + ' tabs ' + wrong);
    await page.locator('[role=tab]').first().click(); await page.waitForTimeout(200); await page.click('.sin-in button'); await page.waitForTimeout(200); ok(await page.evaluate(() => window.__go === 1), w + ' ' + f + ': Sign in opens the log-in form'); await browser.close(); } });
// ---------- 5
const SO = path.join(tmp, 'so.js'); fs.writeFileSync(SO, fs.readFileSync(path.join(here, 'cl-mocks.js'), 'utf8') + "\nCLIENT.out={ok:false,error:'Please sign in to Birdie Board Solutions to see this page.'};addEventListener('message',function(e){var m=e.data||{};if(m.type==='bbs-signq')postMessage({type:'bbs-signa',loggedIn:false},'*');if(m.type==='bbs-signgo')window.__go=1});");
for (const w of [360, 390, 768, 1280]) jobs.push(async () => {
  for (const which of ['trip', 'letriomphe', 'willett']) { const { browser, page } = await openClient(CL, path.join(here, 'cl-mocks.js'), which, w); await page.waitForTimeout(700); const small = new Set(), cut = new Set();
    const scan = async () => { const r = await page.evaluate(() => { const sm = [], cu = []; document.querySelectorAll('body *').forEach(e => { if (!e.offsetHeight || /^(OPTION|SCRIPT|STYLE)$/.test(e.tagName)) return; if ([].some.call(e.childNodes, n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 15.9) sm.push(e.tagName + '.' + e.className + ':' + e.textContent.trim().slice(0, 20)); });
      document.querySelectorAll('.cc1-home .tiles .tl').forEach(l => { const r = document.createRange(), k = l.firstChild; if (k && k.nodeType === 3) for (const m of k.textContent.matchAll(/[^\s-]+/g)) { r.setStart(k, m.index); r.setEnd(k, m.index + m[0].length); if (new Set([...r.getClientRects()].map(q => Math.round(q.top))).size > 1 || l.scrollWidth > l.clientWidth + 1) cu.push(m[0]); } }); return { sm, cu, side: document.documentElement.scrollWidth > innerWidth + 1 }; }); r.sm.forEach(x => small.add(x)); r.cu.forEach(x => cut.add(x)); return r.side; };
    let side = await scan(); const go = await page.evaluate(() => [...new Set([...document.querySelectorAll('.tiles [data-go]')].map(b => b.getAttribute('data-go')))]); const sides = side ? ['home'] : [];
    for (const k of go) { await page.evaluate(k => document.querySelector('.tiles [data-go="' + k + '"]').click(), k); await page.waitForTimeout(250); if (await scan()) sides.push(k); await page.evaluate(() => document.getElementById('back').click()); await page.waitForTimeout(150); }
    ok(!small.size && !cut.size && !sides.length, w + ' ' + which + ': home and ' + go.length + ' screens, nothing under 16 px, no broken tile word, no sideways scroll ' + [...small].slice(0, 4) + [...cut] + sides); await browser.close(); }
  const { browser, page } = await openClient(CL, SO, 'out', w); await page.waitForTimeout(1800); const t = await page.evaluate(() => document.getElementById('main').innerText.replace(/\s+/g, ' ')); ok(/Please sign in/.test(t) && /Sign in$/.test(t.trim()) && !/Tap Log In/.test(t), w + ' signed out: Sign in button, no "Tap Log In at the top" ' + t); await shot(page, 'client-signedout-' + w);
  await page.click('.clf-in button'); await page.waitForTimeout(200); ok(await page.evaluate(() => window.__go === 1), w + ' signed out: the button opens the log-in form'); await browser.close(); });
// ---------- 6
for (const [f, ids] of [['clientApp.js', ['bbs-clubbar', 'bbs-clfix']], ['captureApp.js', ['bbs-clubbar']], ['eventCenterApp.js', ['bbs-ecclub']], ...EV.map(e => [e[0], ['bbs-evtabs', 'bbs-signin']])]) { const s = fs.readFileSync(path.join(root, 'src/public', f), 'utf8'); ok(ids.every(i => s.includes('id=\\"' + i + '\\"')), f + ' carries ' + ids.join(', ')); }
const only = process.env.ONLY ? process.env.ONLY.split(',').map(Number) : null; const q = only ? jobs.filter((_, i) => i % only[1] === only[0]) : jobs;
await Promise.all([0, 1, 2, 3].map(async () => { while (q.length) { const j = q.shift(); try { await j(); } catch (e) { ok(false, 'stopped: ' + String(e.message).split('\n')[0]); } } }));
console.log(bad ? bad + ' FAIL' : 'all PASS'); process.exit(bad ? 1 : 0);
