// B114 part 1: sponsor packages (block bbs-pkg, tests/local/pkg-block.html, apply name pkg) in the charity event app.
//   node tests/local/charity-pkg.mjs     prints PASS / FAIL lines (sample data ch-mocks.js)
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
import { open } from './harness.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const m = fs.readFileSync(path.join(here, '../../src/public/charityApp.js'), 'utf8').match(/export const \w+ = ("[\s\S]*");\s*$/);
const file = path.join(os.tmpdir(), 'ch-pkg.html'); fs.writeFileSync(file, JSON.parse(m[1]).replace('"__BBS_Q__"', '{"event":"sample"}'));
const mocks = fs.readFileSync(path.join(here, 'ch-mocks.js'), 'utf8');
const mk = (pre) => { const f = path.join(os.tmpdir(), 'ch-pkg-' + Math.random().toString(36).slice(2) + '.js'); fs.writeFileSync(f, pre + '\n' + mocks); return f; };
let bad = 0; const ok = (c, msg) => { if (!c) bad++; console.log(c ? 'PASS' : 'FAIL', msg); };
const height = (page) => page.evaluate(() => { const mn = document.querySelector('.ch-main'); return +((mn.getBoundingClientRect().top + mn.scrollHeight) / innerHeight).toFixed(2); });
for (const w of [390, 1280]) {
  // Organizer: bar at the end of Sponsor levels, Off; tick + type + Save sends packages {show, included}
  let { browser, page, errs } = await open(file, mk(''), w);
  await page.waitForTimeout(1200);
  await page.click('[role=tab]:has-text("Sponsor levels")'); await page.waitForTimeout(500);
  let r = await page.evaluate(() => { const c = document.getElementById('pkg-card'); return { last: !!c && c.parentNode.lastElementChild === c, st: c && document.getElementById('pkg-st').textContent, open: c && c.open }; });
  ok(r.last && r.st === 'Off' && r.open === false, w + ' organizer: packages bar last on Sponsor levels, Off, shut ' + JSON.stringify(r));
  ok(await height(page) <= 1.5, w + ' Sponsor levels ' + await height(page) + ' screens');
  await page.click('#pkg-card>summary'); await page.waitForTimeout(200);
  ok(await page.locator('#pkg-card textarea').count() === 10, w + ' a what\'s-included box per level (10)');
  await page.check('#pkg-show'); await page.fill('#pkg-card textarea[data-lv="Title"]', 'Name on the banner'); await page.click('#pkg-save'); await page.waitForTimeout(400);
  r = await page.evaluate(() => { const s = window.__saved[window.__saved.length - 1]; return { k: s[0], v: s[1], msg: document.getElementById('pkg-msg').textContent, st: document.getElementById('pkg-st').textContent }; });
  ok(r.k === 'packages' && r.v.show === true && r.v.included.Title === 'Name on the banner' && Object.keys(r.v.included).length === 1 && /^Saved/.test(r.msg) && r.st === 'On', w + ' Save sends packages ' + JSON.stringify(r));
  await page.click('[role=tab]:has-text("Money")'); await page.waitForTimeout(400);
  ok(await page.evaluate(() => !document.getElementById('pkg-card') && !document.getElementById('pkg-pub')), w + ' Money: no packages card');
  ok(!errs.length, w + ' organizer no page errors ' + errs.join(' | ')); await browser.close();
  // Visitor, switch off: nothing
  ({ browser, page, errs } = await open(file, mk('window.__CHV={public:1};'), w)); await page.waitForTimeout(1200);
  ok(await page.evaluate(() => !document.getElementById('pkg-pub')), w + ' visitor, packages off: no card'); await browser.close();
  // Visitor, switch on: card after Our sponsors, 4 levels, price, Sold out / N left, included text
  ({ browser, page, errs } = await open(file, mk('window.__CHV={public:1,pkg:1};'), w)); await page.waitForTimeout(1200);
  r = await page.evaluate(() => { const c = document.getElementById('pkg-pub'); const prev = c && c.previousElementSibling; return { after: !!prev && /Our sponsors/.test(prev.textContent), rows: c ? c.querySelectorAll('.pkg-r').length : 0, t: c ? [...c.querySelectorAll('.pkg-r')].map(x => [...x.querySelectorAll('b,span,p')].map(y => y.textContent).join(' ')).join(' | ').replace(/\s+/g, ' ') : '' }; });
  ok(r.after && r.rows === 4, w + ' visitor: Sponsor packages after Our sponsors, 4 levels ' + JSON.stringify(r).slice(0, 160));
  ok(/Title \$5,000 Sold out/.test(r.t) && /Name on the banner/.test(r.t) && /Eagle \$4,550 1 left/.test(r.t) && /Birdie \$4,100 3 left Hole sign/.test(r.t) && !/In kind \$/.test(r.t), w + ' visitor: prices, left / sold out, included ' + r.t.slice(0, 200));
  // ch1 makes Our sponsors and Sponsor packages bars: one open; sponsors still counted
  await page.waitForTimeout(300);
  r = await page.evaluate(() => ({ open: [...document.querySelectorAll('.ch1-acc:not(.ch1-shut) .ch1-tx')].map(x => x.textContent).join(), seen: Object.keys(window.__spv.seen).length }));
  ok(r.open === 'Our sponsors' && r.seen === 6, w + ' Our sponsors open, packages a bar, 6 sponsors counted ' + JSON.stringify(r));
  await page.click('#pkg-pub .ch1-bar'); await page.waitForTimeout(300);
  ok(await height(page) <= 1.5 && await page.evaluate(() => document.querySelectorAll('#pkg-pub .pkg-r').length === 4 && document.querySelector('#pkg-pub .pkg-r').offsetHeight > 0), w + ' packages open ' + await height(page) + ' screens');
  ok(!errs.length, w + ' visitor no page errors ' + errs.join(' | ')); await browser.close();
}
console.log(bad ? 'FAILED ' + bad : 'ALL PASS');
