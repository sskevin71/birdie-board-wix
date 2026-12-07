// B115: raised so far (backend/charityRaised.js and block bbs-raise, tests/local/raise-block.html, apply name raise).
//   node tests/local/charity-raised.mjs     prints PASS / FAIL lines (sample data ch-mocks.js)
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
import { open } from './harness.mjs';
import { raisedSoFar, publicRaised } from '../../src/backend/charityRaised.js';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, msg) => { if (!c) bad++; console.log(c ? 'PASS' : 'FAIL', msg); };
// Pure sums: paid sponsors + paid teams (own amount, else team fee, else 4 x player fee) + extras + donations
const c = { teamFee: '', playerFee: '$150', sponsors: [{ amount: '$5,000', paid: true }, { amount: 2500, paid: false }, { amount: '', paid: true }],
  teams: [{ paid: true, amount: null }, { paid: true, amount: '400' }, { paid: false }], extraSales: [{ amount: 20 }, { amount: '10' }, null], donations: [{ amount: 50.4 }] };
ok(raisedSoFar(c) === 5000 + 600 + 400 + 30 + 50, 'raisedSoFar sums only what is marked paid ' + raisedSoFar(c));
ok(raisedSoFar({}) === 0 && raisedSoFar(null) === 0, 'raisedSoFar empty = 0');
ok(publicRaised(c) === null && publicRaised({ ...c, showRaised: 'yes' }) === null && publicRaised({ ...c, showRaised: true }) === 6080, 'publicRaised only while showRaised is true');
const m = fs.readFileSync(path.join(here, '../../src/public/charityApp.js'), 'utf8').match(/export const \w+ = ("[\s\S]*");\s*$/);
const file = path.join(os.tmpdir(), 'ch-rs.html'); fs.writeFileSync(file, JSON.parse(m[1]).replace('"__BBS_Q__"', '{"event":"sample"}'));
const mocks = fs.readFileSync(path.join(here, 'ch-mocks.js'), 'utf8');
const mk = (pre) => { const f = path.join(os.tmpdir(), 'ch-rs-' + Math.random().toString(36).slice(2) + '.js'); fs.writeFileSync(f, pre + '\n' + mocks); return f; };
const height = (page) => page.evaluate(() => { const mn = document.querySelector('.ch-main'); return +((mn.getBoundingClientRect().top + mn.scrollHeight) / innerHeight).toFixed(2); });
const meter = (page) => page.evaluate(() => { const card = document.querySelector('.ch-main .ch-card.gold'); const bar = card.querySelector('.ch-bar'); return { txt: card.textContent.replace(/\s+/g, ' '), bar: !!bar && getComputedStyle(bar).display !== 'none', w: bar ? bar.querySelector('i').style.width : '' }; });
for (const w of [390, 1280]) {
  let { browser, page, errs } = await open(file, mk(''), w);
  await page.waitForTimeout(1200);
  await page.click('[role=tab]:has-text("Money")'); await page.waitForTimeout(900);
  let r = await page.evaluate(() => { const c = document.getElementById('rs-card'); return { last: !!c && c.parentNode.lastElementChild === c, st: c && document.getElementById('rs-st').textContent, open: c && c.open }; });
  ok(r.last && r.st === 'Off' && r.open === false, w + ' organizer: raised bar last on Money, Off, shut ' + JSON.stringify(r));
  ok(await height(page) <= 1.5, w + ' Money ' + await height(page) + ' screens');
  await page.click('#rs-card>summary'); await page.waitForTimeout(200);
  await page.check('#rs-show'); await page.click('#rs-save'); await page.waitForTimeout(400);
  r = await page.evaluate(() => { const s = window.__saved[window.__saved.length - 1]; return { k: s[0], v: s[1], msg: document.getElementById('rs-msg').textContent, st: document.getElementById('rs-st').textContent }; });
  ok(r.k === 'showRaised' && r.v === true && /^Saved/.test(r.msg) && r.st === 'On', w + ' Save sends showRaised true ' + JSON.stringify(r));
  await page.click('[role=tab]:has-text("Extras")'); await page.waitForTimeout(900);
  r = await page.evaluate(() => { const i = document.getElementById('xs-w'); const dl = i && document.getElementById(i.getAttribute('list')); return { n: dl ? dl.options.length : 0, first: dl && dl.options[0].value, ph: i && i.placeholder }; });
  ok(r.n === 18 && /^Team /.test(r.first) && /team/.test(r.ph), w + ' Extras: Who offers the 18 team names ' + JSON.stringify(r));
  ok(!errs.length, w + ' organizer no page errors ' + errs.join(' | ')); await browser.close();
  // Visitor, switch off: goal only, no '$0 raised'
  ({ browser, page, errs } = await open(file, mk('window.__CHV={public:1};'), w)); await page.waitForTimeout(1300);
  r = await meter(page);
  ok(!r.bar && /Goal: \$40,000/.test(r.txt) && !/raised/.test(r.txt), w + ' visitor, off: goal only ' + r.txt.slice(0, 160));
  ok(!errs.length, w + ' visitor no page errors ' + errs.join(' | ')); await browser.close();
  // Visitor, switch on: real figure and bar
  ({ browser, page, errs } = await open(file, mk('window.__CHV={public:1,raised:12345};'), w)); await page.waitForTimeout(1300);
  r = await meter(page);
  ok(r.bar && r.w === '31%' && /\$12,345 raised of the \$40,000 goal/.test(r.txt), w + ' visitor, on: $12,345 of $40,000, bar 31% ' + JSON.stringify(r).slice(0, 200));
  ok(await height(page) <= 1.5, w + ' visitor Event home ' + await height(page) + ' screens');
  ok(!errs.length, w + ' visitor no page errors ' + errs.join(' | ')); await browser.close();
}
console.log(bad ? 'FAILED ' + bad : 'ALL PASS');
