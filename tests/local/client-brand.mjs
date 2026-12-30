// SBS-001 (Kevin, Dec 6 2026): a client's logo out front on /signature-brand-strategies, /hfd-golf-classic and the HFD live board.
//   node tests/local/client-brand.mjs     prints PASS or FAIL lines (about 30 s)
// Part 1: backend/clientBrand.js (who answers, what is returned). Part 2: block bbs-cbrand (tests/local/cbrand-block.html) in
// the client home app (HOME_HTML), the charity event app (CHARITY_HTML) and the scorecards app (APP_HTML), at 390 and 1280.
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url'; import { createRequire } from 'module';
import { brandFor, eventBrandFor } from '../../src/backend/clientBrand.js';
import { openClient } from './client-harness.mjs';
const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0, n = 0; const ok = (c, msg) => { n++; if (!c) { bad++; console.log('FAIL', msg); } };

// ---------- Part 1 ----------
const LOGO = 'https://static.wixstatic.com/media/9c35bb_sbs~mv2.jpg';
const ORGS = {
  'signature-brand-strategies': { _id: 'signature-brand-strategies', title: 'Signature Brand Strategies', logoUrl: LOGO, primaryColor: '#0b2e1c', accentColor: '#c49a52', settings: { adminList: [{ email: 'x@y.z' }], home: { about: 'secret?' } }, plan: 'free' },
  'hfd-golf-classic': { _id: 'hfd-golf-classic', title: 'HFD', settings: { runBy: 'signature-brand-strategies', adminList: [] } },
  'sterling-mga': { _id: 'sterling-mga', title: 'Sterling Country Club MGA', logoUrl: 'wix:image://v1/9c35bb_st.png/x.png#a', primaryColor: '#1F3A2B', accentColor: '#C9A227', settings: { testPhone: '1' } },
  'cox-classic': { _id: 'cox-classic', title: 'Cox', logoUrl: LOGO, primaryColor: '#111111' },
  'nologo-client': { _id: 'nologo-client', title: 'No logo' },
};
const get = (id) => ORGS[id] || null;
let b = await brandFor('signature-brand-strategies', get);
ok(b && b.title === 'Signature Brand Strategies' && b.logoUrl === LOGO && b.primaryColor === '#0b2e1c' && b.accentColor === '#c49a52', 'SBS answers ' + JSON.stringify(b));
ok(b && JSON.stringify(Object.keys(b).sort()) === '["accentColor","id","logoUrl","primaryColor","title"]', 'SBS: only id, title, logo and two colours ' + JSON.stringify(b && Object.keys(b)));
b = await brandFor('HFD-Golf-Classic', get);
ok(b && b.title === 'Signature Brand Strategies' && b.logoUrl === LOGO && b.id === 'signature-brand-strategies', 'HFD answers with the SBS brand (runBy) ' + JSON.stringify(b));
b = await brandFor('sterling-mga', get);
ok(b && b.logoUrl === 'https://static.wixstatic.com/media/9c35bb_st.png' && b.title === 'Sterling Country Club MGA' && Object.keys(b).length === 5, 'Sterling as before (S-002) ' + JSON.stringify(b));
ok(await brandFor('cox-classic', get) === null, 'another client (not on the list) answers null');
ok(await brandFor('nologo-client', get) === null && await brandFor('unknown', get) === null && await brandFor('', get) === null && await brandFor('sterling-nobody', get) === null, 'unknown ids answer null');
ORGS['signature-brand-strategies'] = { ...ORGS['signature-brand-strategies'], logoUrl: '', logo: '' };
ok(await brandFor('signature-brand-strategies', get) === null && await brandFor('hfd-golf-classic', get) === null, 'SBS with no logo: null, the page keeps today\'s look');
ORGS['signature-brand-strategies'].logoUrl = LOGO;
ORGS['hfd-golf-classic'].settings.runBy = 'cox-classic';
ok(await brandFor('hfd-golf-classic', get) === null, 'runBy a client not on the list: null');
ORGS['hfd-golf-classic'].settings.runBy = 'signature-brand-strategies';
const EVS = { '2027-hfd-golf-classic': { organizationId: 'hfd-golf-classic' }, '2026-santa': { organizationId: 'sterling-mga' }, 'cox-2026': { organizationId: 'cox-classic' } };
const gete = (id) => EVS[id] || null;
b = await eventBrandFor('2027-hfd-golf-classic', gete, get);
ok(b && b.logoUrl === LOGO && b.title === 'Signature Brand Strategies', 'HFD event brand ' + JSON.stringify(b));
b = await eventBrandFor('2026-santa', gete, get);
ok(b && b.id === 'sterling-mga' && b.title === 'Sterling Country Club MGA' && b.logoUrl === 'https://static.wixstatic.com/media/9c35bb_st.png', 'Sterling MGA event: the club brand (Kevin, Dec 21 2026: no Birdie Board Solutions at the top of any MGA page) ' + JSON.stringify(b));
ok(await eventBrandFor('cox-2026', gete, get) === null && await eventBrandFor('nope', gete, get) === null && await eventBrandFor('', gete, get) === null, 'other clients and unknown events: null (their scorecards pages unchanged)');

// ---------- Part 2 ----------
const exp = (file, name) => { const line = fs.readFileSync(path.join(here, '../../src/public', file), 'utf8').split('\n').find(l => l.startsWith('export const ' + name + ' = "')); return JSON.parse(line.match(/^export const \w+ = (".*");\s*$/)[1]); };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const BRAND = { title: 'Signature Brand Strategies', logoUrl: LOGO, primaryColor: '#0b2e1c', accentColor: '#c49a52' };
const state = (page) => page.evaluate(() => { const cb = document.getElementById('bbsCB'), ft = document.getElementById('bbsCBfoot'), im = cb && cb.querySelector('img');
  const vis = (e) => !!(e && e.offsetHeight > 0 && getComputedStyle(e).display !== 'none');
  return { cb: vis(cb), first: !!cb && document.body.firstElementChild === cb, imgH: im ? im.offsetHeight : 0, bg: cb ? getComputedStyle(cb).backgroundColor : '', foot: ft ? ft.textContent : '', footLast: !!ft && document.body.lastElementChild === ft,
    t1: vis(document.querySelector('.top .t1')), t2: (document.getElementById('t2') || {}).textContent || '', badge: !!document.querySelector('#badge img'), brand: (document.querySelector('.top .brand') || {}).textContent || '',
    tag: vis(document.querySelector('.top .tag')), title: document.title, side: document.documentElement.scrollWidth > innerWidth + 1, hlogo: !!document.querySelector('#hero .hlogo') }; });
const asked = (page) => page.evaluate(() => window.__asked || 0);
async function open(html, w) {
  const f = path.join(os.tmpdir(), 'cbrand-' + Math.random().toString(36).slice(2) + '.html'); fs.writeFileSync(f, html.replace('"__BBS_Q__"', '{"event":"2027-hfd-golf-classic","tab":""}'));
  const browser = await chromium.launch(); const page = await browser.newPage({ viewport: { width: w, height: w < 700 ? 844 : 800 } });
  await page.route('https://static.wixstatic.com/**', r => r.fulfill({ status: 200, contentType: 'image/png', body: PNG }));
  await page.addInitScript(() => { window.__asked = 0; addEventListener('message', (e) => { if ((e.data || {}).type === 'bbs-brandq') window.__asked++; }); });
  await page.goto('file://' + f); await page.waitForTimeout(800); return { browser, page };
}
const send = (page, brand) => page.evaluate((b) => postMessage({ type: 'bbs-brand', brand: b }, '*'), brand);
for (const w of [390, 1280]) {
  for (const [file, name, label] of [['charityApp.js', 'CHARITY_HTML', 'HFD charity app'], ['captureApp.js', 'APP_HTML', 'scorecards app'], ['clientApp.js', 'HOME_HTML', 'SBS home (signed out, no data)']]) {
    const { browser, page } = await open(exp(file, name), w);
    ok(await asked(page) >= 1, w + ' ' + label + ': the app asks the page for the brand');
    let s = await state(page);
    ok(!s.cb && !s.foot, w + ' ' + label + ': nothing changes before the page answers ' + JSON.stringify(s));
    await send(page, { ...BRAND, logoUrl: '' }); await page.waitForTimeout(900); s = await state(page);
    ok(!s.cb && !s.foot, w + ' ' + label + ': a brand with no logo changes nothing');
    await send(page, BRAND); await page.waitForTimeout(1000); s = await state(page);
    if (name === 'APP_HTML') {
      ok(s.cb && s.first && s.imgH >= 70 && s.bg === 'rgb(11, 46, 28)', w + ' ' + label + ': SBS logo large at the top in SBS green ' + JSON.stringify(s));
      ok(s.brand === 'Signature Brand Strategies' && !s.tag, w + ' ' + label + ': header words are the client name, not Birdie Board Solutions ' + JSON.stringify([s.brand, s.tag]));
      // when the event header already shows the same logo (block bbs-evlogo), no second copy
      await page.evaluate((u) => postMessage({ type: 'result', id: 'x', ok: true, data: { event: { logoUrl: u } } }, '*'), LOGO); await page.waitForTimeout(1500);
      ok(!(await state(page)).cb, w + ' ' + label + ': banner steps aside when the event header shows the same logo');
    } else if (name === 'HOME_HTML') {
      ok(s.cb && s.first && s.imgH >= 70 && !s.t1 && s.t2 === 'Signature Brand Strategies' && s.badge, w + ' ' + label + ': logo at the top, Birdie Board Solutions line gone, name and badge set ' + JSON.stringify(s));
    } else {
      // block bbs-chlogo (Dec 29 2026): the app fills the screen, so the logo sits in the event's own top bar (tests/local/ch-logo.mjs)
      ok(await page.evaluate(() => !!document.getElementById('bbs-chlogo')), w + ' ' + label + ': the event bar logo block is there');
    }
    ok(s.foot === 'Powered by Birdie Board Solutions' && s.footLast, w + ' ' + label + ': "Powered by Birdie Board Solutions" at the foot');
    ok(s.title === 'Signature Brand Strategies' && !s.side, w + ' ' + label + ': tab title, no sideways scroll');
    await browser.close();
  }
  // signed in, with the page's own data: the hero carries the logo, so the banner steps aside; the foot stays
  const line = fs.readFileSync(path.join(here, '../../src/public/clientApp.js'), 'utf8').split('\n').find(l => l.startsWith('export const HOME_HTML = "'));
  const hf = path.join(os.tmpdir(), 'cbrand-home.html'); fs.writeFileSync(hf, JSON.parse(line.match(/^export const \w+ = (".*");\s*$/)[1]));
  const { browser, page, errs } = await openClient(hf, path.join(here, 'cl-mocks.js'), 'home', w);
  await page.route('https://**', r => r.fulfill({ status: 200, contentType: 'image/png', body: PNG }));
  await page.waitForTimeout(1500); await send(page, BRAND); await page.waitForTimeout(1000);
  const s = await state(page);
  ok(!s.cb && s.foot === 'Powered by Birdie Board Solutions' && !s.t1 && !s.side, w + ' SBS home signed in: one logo (the page\'s own), foot credit ' + JSON.stringify(s));
  ok(!errs.length, w + ' home page errors ' + errs.join(';'));
  await browser.close();
}
console.log(bad ? `FAIL ${bad} of ${n}` : `PASS all ${n}`);
process.exit(bad ? 1 : 0);
