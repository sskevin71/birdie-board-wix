// Compact screens of the client home app (HOME_HTML in src/public/clientApp.js, /signature-brand-strategies; block bbs-ho1,
// source ho-body.html, put in by ho-apply.mjs). Sample data: `home` and `homeVisitor` in cl-mocks.js.
//   node tests/local/ho-compact.mjs      prints PASS or FAIL lines (about 30 s)
import fs from 'fs'; import os from 'os'; import path from 'path'; import { fileURLToPath } from 'url';
import { openClient } from './client-harness.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const line = fs.readFileSync(path.join(here, '../../src/public/clientApp.js'), 'utf8').split('\n').find(l => l.startsWith('export const HOME_HTML = "'));
const file = path.join(os.tmpdir(), 'ho-app.html'); fs.writeFileSync(file, JSON.parse(line.match(/^export const \w+ = (".*");\s*$/)[1]));
const mocks = path.join(here, 'cl-mocks.js');
let bad = 0; const ok = (c, msg) => { if (!c) { bad++; console.log('FAIL', msg); } };
for (const w of [390, 1280]) {
  const { browser, page, errs } = await openClient(file, mocks, 'home', w); await page.waitForTimeout(2200);
  const hs = [];
  const size = async name => { const r = await page.evaluate(() => ({ s: +(document.documentElement.scrollHeight / innerHeight).toFixed(2), side: document.documentElement.scrollWidth > innerWidth + 1, err: window.__ho1err || '' })); hs.push(name + ' ' + r.s); ok(!r.err, w + ' ' + name + ' block error ' + r.err); ok(!r.side, w + ' ' + name + ' scrolls sideways'); ok(r.s <= 1.5, w + ' ' + name + ' is ' + r.s + ' screens'); };
  const vis = sel => page.evaluate(s => [...document.querySelectorAll(s)].filter(x => x.offsetHeight).length, sel);
  // Home: About is three lines with Read more; 7 events → 5 short rows with Show all
  let r = await page.evaluate(() => { const a = document.querySelector('.ho1-about'), e = [...document.querySelectorAll('.evcard')].filter(x => x.offsetHeight); return { block: !!document.getElementById('bbs-ho1'), about: a && a.querySelector('p').offsetHeight, rm: a && (a.querySelector('.ho1-rm') || {}).textContent, ev: e.length, evH: Math.max(...e.map(x => x.offsetHeight)), more: (document.querySelector('.ho1-more') || {}).textContent, label: e[0].getAttribute('aria-label'), when: e[0].querySelector('.ho1-when').textContent, pill: !!e[0].querySelector('.ho1-pill .pill') }; });
  ok(r.block && r.about <= 90 && r.rm === 'Read more' && r.ev === 5 && r.evH <= 76 && /Show all 7 events/.test(r.more), w + ' home ' + JSON.stringify(r));
  ok(/Spring Charity Classic 2027, .*2027.*Sample Oaks Golf Club.*4-person scramble.*Open\. See event details/.test(r.label) && /Sample Oaks Golf Club/.test(r.when) && r.pill, w + ' an event row keeps its facts ' + JSON.stringify([r.label, r.when]));
  await size('Home');
  await page.click('.ho1-rm'); await page.waitForTimeout(200);
  ok(await page.evaluate(() => { const a = document.querySelector('.ho1-about'); return a.querySelector('p').scrollHeight <= a.querySelector('p').clientHeight + 2 && a.querySelector('.ho1-rm').textContent === 'Show less'; }), w + ' Read more opens About');
  await page.click('.ho1-more'); await page.waitForTimeout(200); ok(await vis('.evcard') === 7, w + ' Show all shows 7 events');
  // an event opens from its row; Back brings Home with About and the list as they were left
  await page.click('.evcard >> nth=5'); await page.waitForTimeout(500);
  ok(await page.evaluate(() => /Sponsor Thank-You Nine/.test(document.querySelector('#main .card h2').textContent)), w + ' a row opens its event');
  await size('An event');
  await page.click('[data-back]'); await page.waitForTimeout(500);
  ok(await vis('.evcard') === 7 && await page.evaluate(() => document.querySelector('.ho1-about').classList.contains('ho1-open')), w + ' Back: Show all and About stay open');
  await page.click('.ho1-more'); await page.click('.ho1-rm'); await page.waitForTimeout(200);
  // Edit my page: short form, every field there, Save sends only what changed
  await page.click('[data-go=edit]'); await page.waitForTimeout(500);
  r = await page.evaluate(() => ({ ids: ['headline', 'tagline', 'about', 'contactLine', 'logoUrl', 'coverPhoto', 'primaryColor', 'accentColor'].filter(k => { const i = document.getElementById('f-' + k); return i && i.offsetHeight > 0; }).length, cols: getComputedStyle(document.querySelector('.cols')).gridTemplateColumns.split(' ').length, two: document.querySelectorAll('.ho1-two').length }));
  ok(r.ids === 8 && r.cols === 2 && r.two === 2, w + ' Edit my page ' + JSON.stringify(r));
  await size('Edit my page');
  await page.fill('#f-tagline', 'A new line'); await page.fill('#f-about', 'New about text'); await page.click('#save'); await page.waitForTimeout(600);
  r = await page.evaluate(() => ({ s: window.__saves[window.__saves.length - 1], tag: (document.querySelector('.hero .tag') || {}).textContent, about: document.querySelector('.ho1-about p').textContent, rm: !!document.querySelector('.ho1-about .ho1-rm') }));
  ok(r.s && r.s.home && JSON.stringify(r.s.patch) === '{"tagline":"A new line","about":"New about text"}' && r.tag === 'A new line' && r.about === 'New about text' && !r.rm, w + ' Save sends the two changed fields and Home shows them ' + JSON.stringify(r));
  ok(!errs.length, w + ' page errors ' + errs.join(';'));
  console.log('heights', w, hs.join(' | '));
  await browser.close();
}
{ // a visitor: three events, no Show all, no Edit my page
  const { browser, page, errs } = await openClient(file, mocks, 'homeVisitor', 390); await page.waitForTimeout(2200);
  const r = await page.evaluate(() => ({ ev: [...document.querySelectorAll('.evcard.ho1-ev')].filter(x => x.offsetHeight).length, more: !!document.querySelector('.ho1-more'), edit: !!document.querySelector('[data-go=edit]'), s: +(document.documentElement.scrollHeight / innerHeight).toFixed(2), err: window.__ho1err || '' }));
  ok(r.ev === 3 && !r.more && !r.edit && r.s <= 1.5 && !r.err && !errs.length, 'visitor ' + JSON.stringify(r)); await browser.close();
}
console.log(bad ? 'FAIL ' + bad : 'PASS ho-compact');
process.exit(bad ? 1 : 0);
