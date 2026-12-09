// B116 piece 1: charity printables (block bbs-prt, tests/local/prt-block.html, apply name prt): cart signs and QR poster.
//   node tests/local/charity-prt.mjs     prints PASS / FAIL lines (sample data ch-mocks.js). Never opens the print box:
//   it reads the print area. If jsqr and pngjs can be imported (QRDEC=<folder with node_modules>), the QR codes are decoded.
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url';
import { open } from './harness.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, msg) => { if (!c) bad++; console.log(c ? 'PASS' : 'FAIL', msg); };
const m = fs.readFileSync(path.join(here, '../../src/public/charityApp.js'), 'utf8').match(/export const \w+ = ("[\s\S]*");\s*$/);
const file = path.join(os.tmpdir(), 'ch-prt.html'); fs.writeFileSync(file, JSON.parse(m[1]).replace('"__BBS_Q__"', '{"event":"sample","page":"/hfd-golf-classic"}'));
const mocks = fs.readFileSync(path.join(here, 'ch-mocks.js'), 'utf8');
const mk = (pre) => { const f = path.join(os.tmpdir(), 'ch-prt-' + Math.random().toString(36).slice(2) + '.js'); fs.writeFileSync(f, pre + '\n' + mocks); return f; };
let dec = null;
if (process.env.QRDEC) { try { const req = (n) => import(pathToFileURL(path.join(process.env.QRDEC, 'node_modules', n, require_main(n))).href); dec = { jsQR: (await req('jsqr')).default, PNG: (await req('pngjs')).PNG }; } catch (e) { console.log('note no QR decoder: ' + e.message); } }
function require_main(n) { const p = JSON.parse(fs.readFileSync(path.join(process.env.QRDEC, 'node_modules', n, 'package.json'), 'utf8')); return p.main || 'index.js'; }
async function decode(page, sel) {
  if (!dec) return null;
  const buf = await page.locator(sel).first().screenshot();
  const png = dec.PNG.sync.read(buf); const r = dec.jsQR(new Uint8ClampedArray(png.data), png.width, png.height); return r && r.data;
}
for (const w of [390, 1280]) {
  let { browser, page, errs } = await open(file, mk(''), w);
  await page.waitForTimeout(1200);
  await page.click('[role=tab]:has-text("signed up")'); await page.waitForTimeout(1300);
  let r = await page.evaluate(() => { const c = document.getElementById("prt-card"); return { L: document.querySelector(".ch-main").lastElementChild.className + "/" + document.querySelector(".ch-main").lastElementChild.id, last: !!c && c.parentNode.lastElementChild === c, open: c && c.open, t: c && c.textContent }; });
  ok(r.last && r.open === false && /Cart signs \(18\)/.test(r.t), w + ' organizer: Printables bar last on Who\'s signed up, shut, 18 teams ' + JSON.stringify(r).slice(0, 120));
  await page.click('#prt-card>summary'); await page.click('#prt-cart'); await page.waitForTimeout(300);
  r = await page.evaluate(() => { const s = [...document.querySelectorAll('#prt-rep section.prt-cart')]; return { n: s.length, first: s[0] && s[0].textContent.replace(/\s+/g, ' '), svgs: document.querySelectorAll('#prt-rep section svg').length }; });
  ok(r.n === 18 && r.svgs === 18 && /Sample Charity Classic 2027/.test(r.first) && /Team Archer/.test(r.first) && /Sam Archer/.test(r.first) && /Starting hole: _+/.test(r.first) && /scorecards\?event=sample/.test(r.first), w + ' cart signs: a page per team with event, team, players, hole line, QR ' + JSON.stringify(r).slice(0, 220));
  if (w === 1280) { const q = await decode(page, '#prt-rep section.prt-cart .prt-qr svg'); ok(q === null && !dec || q === 'https://www.birdieboardsolutions.com/scorecards?event=sample', 'cart sign QR decodes to the live board: ' + q); }
  // print view: only the print area
  await page.emulateMedia({ media: 'print' });
  r = await page.evaluate(() => ({ bar: getComputedStyle(document.querySelector('#prt-rep .prt-bar')).display, app: [...document.body.children].filter(x => x.id !== 'prt-rep' && x.tagName !== 'SCRIPT' && x.tagName !== 'STYLE' && getComputedStyle(x).display !== 'none').map(x => x.tagName + '#' + x.id + '.' + x.className) }));
  ok(r.bar === 'none' && !r.app.length, w + ' print: only the signs show ' + JSON.stringify(r));
  await page.emulateMedia({ media: 'screen' });
  await page.click('#prt-close'); ok(await page.evaluate(() => !document.getElementById('prt-rep')), w + ' Close removes the signs');
  await page.click('#prt-poster'); await page.waitForTimeout(300);
  r = await page.evaluate(() => { const s = document.querySelector('#prt-rep section.prt-poster'); return { svgs: s ? s.querySelectorAll('svg').length : 0, t: s && s.textContent.replace(/\s+/g, ' ') }; });
  ok(r.svgs === 2 && /scorecards\?event=sample/.test(r.t) && /birdieboardsolutions\.com\/hfd-golf-classic(?!\?)/.test(r.t), w + ' QR poster: live board and event page ' + JSON.stringify(r).slice(0, 220));
  if (w === 1280) { const q = await decode(page, '#prt-rep section.prt-poster .prt-qr.big svg'); ok(q === null && !dec || q === 'https://www.birdieboardsolutions.com/scorecards?event=sample', 'poster QR decodes: ' + q); }
  await page.click('#prt-close');
  await page.click('#prt-rules'); await page.waitForTimeout(300);
  r = await page.evaluate(() => { const s = document.querySelector('#prt-rep section.prt-sheet'); return { svgs: s ? s.querySelectorAll('svg').length : 0, t: s && s.textContent.replace(/\s+/g, ' ') }; });
  ok(r.svgs === 1 && /Format ?4-man scramble · Shotgun start/.test(r.t) && /Every player tees off and the team picks the best shot/.test(r.t) && /Minimum 2 drives per player over 18 holes/.test(r.t) && /Closest to the pin · hole 3 · sponsored by Sample Sponsor 3/.test(r.t) && /Lift, clean and place/.test(r.t) && /14-club limit/.test(r.t) && /Notes from the committee/.test(r.t), w + ' rules sheet: format, drives, contests, local rules, QR ' + JSON.stringify(r).slice(0, 260));
  await page.click('#prt-close');
  await page.click('[role=tab]:has-text("Money")'); await page.waitForTimeout(500);
  ok(await page.evaluate(() => !document.getElementById('prt-card')), w + ' Money: no Printables bar');
  ok(!errs.length, w + ' organizer no page errors ' + errs.join(' | ')); await browser.close();
  ({ browser, page, errs } = await open(file, mk('window.__CHV={noRules:1};'), w)); await page.waitForTimeout(1500);
  await page.click('[role=tab]:has-text("signed up")'); await page.waitForTimeout(1300); await page.click('#prt-card>summary'); await page.click('#prt-rules'); await page.waitForTimeout(300);
  r = await page.evaluate(() => document.querySelector('#prt-rep section.prt-sheet').textContent.replace(/\s+/g, ' '));
  ok(/No local rules on file for this event/.test(r) && !/Minimum/.test(r) && !/team picks the best shot/.test(r), w + ' rules sheet with none on file says so ' + r.slice(0, 160));
  await browser.close();
  ({ browser, page, errs } = await open(file, mk('window.__CHV={public:1};'), w)); await page.waitForTimeout(1300);
  ok(await page.evaluate(() => !document.getElementById('prt-card')), w + ' visitor: no Printables');
  ok(!errs.length, w + ' visitor no page errors ' + errs.join(' | ')); await browser.close();
}
console.log(bad ? 'FAILED ' + bad : 'ALL PASS');
