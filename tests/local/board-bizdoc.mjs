// Checks the bbs-bizdoc block (Sterling queue S-004): MGA Business documents on /board. Sample data only.
// usage: node tests/local/board-bizdoc.mjs <board.html>
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const mk = (canMoney) => `
window.BZ = { docs: [
  { _id: 'd1', section: 'statement', title: 'November 2026 statement', date: '2026-11-30', year: 2026, note: '', fileName: 'nov.pdf', hasFile: true, link: '', open: 'https://example.com/nov.pdf', minutesId: '', show: false },
  { _id: 'd2', section: 'minutes', title: 'Dec 3 board meeting', date: '2026-12-03', year: 2026, note: '', fileName: '', hasFile: false, link: '', open: '', minutesId: 'm1', show: true }
], saved: [] };
MOCK.boardBizDocs = function () { return { sections: [{ key: 'statement', label: 'Monthly statements', canEdit: ${canMoney} }, { key: 'agenda', label: 'Meeting agendas', canEdit: true }, { key: 'minutes', label: 'Meeting minutes', canEdit: true }, { key: 'other', label: 'Other documents', canEdit: true }], docs: BZ.docs, meetings: [{ _id: 'm1', title: 'Board meeting', date: '2026-12-03' }], budgetsShown: [2027] }; };
MOCK.boardBizDocShow = function (id, on) { var d = BZ.docs.filter(function (x) { return x._id === id; })[0]; d.show = !!on; return { ok: true, doc: d }; };
MOCK.boardBizDocTakeDown = function (id) { BZ.docs = BZ.docs.filter(function (x) { return x._id !== id; }); return { ok: true }; };
MOCK.boardBizDocSave = function (d) { if (!d.title) throw new Error('Give the document a title.'); BZ.saved.push(d); var n = Object.assign({ _id: 'n' + BZ.saved.length, show: false, open: d.url || '', fileName: d.fileName || '' }, d); BZ.docs.unshift(n); return { ok: true, doc: n }; };
MOCK.boardBizFile = function (sec, name, mime, b64) { BZ.file = { sec: sec, name: name, mime: mime, len: b64.length }; return { fileUrl: 'wix:document://v1/x/' + name, name: name }; };
`;
const f = '/tmp/board-bizdoc-mocks.js';
for (const w of [390, 1280]) {
  fs.writeFileSync(f, fs.readFileSync(path.join(here, 'board-mocks.js'), 'utf8') + mk(true));
  const { browser, page, errs } = await open(process.argv[2], f, w); page.setDefaultTimeout(8000);
  page.on('dialog', d => d.accept());
  await page.evaluate(() => { if (S.org) S.org.title = 'Sterling Country Club MGA'; go('home'); }); await page.waitForTimeout(2500);
  await page.click('#chMenuBtn'); await page.waitForTimeout(600);
  ok(await page.isVisible('#chMenu [data-bzd-m]'), w + ' ☰ menu has "MGA Business"');
  await page.click('#chMenu [data-bzd-m]'); await page.waitForTimeout(1200);
  let s = await page.evaluate(() => ({ cur: S.cur, h: (document.querySelector('#app h2') || {}).textContent, t: document.getElementById('app').textContent, bars: [...document.querySelectorAll('#app details.bzd-g > summary')].map(x => x.textContent), H: document.documentElement.scrollHeight }));
  ok(s.cur === 'bizdocs' && s.h === 'MGA Business' && /starts hidden/.test(s.t) && /Budgets shown to members: 2027/.test(s.t), w + ' screen, hidden-by-default line, budgets shown');
  ok(s.bars.join('|') === 'Monthly statements1 · 0 shown|Meeting agendas0|Meeting minutes1 · 1 shown|Other documents0', w + ' four section bars with counts ' + JSON.stringify(s.bars));
  ok(s.H <= (w === 390 ? 844 : 800) * 1.5, w + ' fits about a screen (' + s.H + ')');
  await page.click('details[data-bzd="statement"] > summary'); await page.waitForTimeout(200);
  s = await page.evaluate(() => { const r = document.querySelector('[data-bzd-id="d1"]'); return { t: r.textContent, open: r.querySelector('a.btn') && r.querySelector('a.btn').getAttribute('href'), show: !!r.querySelector('[data-bzd-show="1"]') }; });
  ok(/Hidden/.test(s.t) && s.open === 'https://example.com/nov.pdf' && s.show, w + ' a hidden statement: Open and Show to members');
  await page.click('[data-bzd-id="d1"] [data-bzd-show="1"]'); await page.waitForTimeout(800);
  s = await page.evaluate(() => ({ t: document.getElementById('app').textContent, open: [...document.querySelectorAll('#app details.bzd-g[open]')].map(x => x.getAttribute('data-bzd')) }));
  ok(/now shown to members/.test(s.t) && /Shown to members/.test(s.t) && s.open.join() === 'statement', w + ' Show to members switches it and keeps the bar open');
  await page.click('details[data-bzd="minutes"] > summary'); await page.waitForTimeout(200);
  ok(await page.evaluate(() => [...document.querySelectorAll('#app details.bzd-g[open]')].map(x => x.getAttribute('data-bzd')).join() === 'minutes'), w + ' one bar open at a time');
  await page.click('[data-bzd-id="d2"] [data-bzd-down]'); await page.waitForTimeout(800);
  ok(await page.evaluate(() => !document.querySelector('[data-bzd-id="d2"]') && /Taken down/.test(document.getElementById('app').textContent)), w + ' Take down (after a confirm) leaves the list');
  await page.click('#bzdNew'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => [...document.querySelectorAll('#bzdSec option')].map(o => o.value).join() === 'statement,agenda,minutes,other' && document.getElementById('bzdMeetWrap').hidden), w + ' form: sections; meeting picker only for minutes');
  await page.click('#bzdSave'); await page.waitForTimeout(300);
  ok(/title/.test(await page.evaluate(() => document.getElementById('bzdMsg').textContent)), w + ' a document needs a title');
  await page.fill('#bzdTitle', 'Sample statement'); await page.click('#bzdSave'); await page.waitForTimeout(300);
  ok(/file or paste a link/.test(await page.evaluate(() => document.getElementById('bzdMsg').textContent)), w + ' and a file or link');
  await page.setInputFiles('#bzdFile', { name: 'sample.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 sample') });
  await page.click('#bzdSave'); await page.waitForTimeout(1200);
  s = await page.evaluate(() => ({ file: BZ.file, saved: BZ.saved[0], t: document.getElementById('app').textContent, form: !!document.getElementById('bzdForm') }));
  ok(s.file && s.file.name === 'sample.pdf' && s.file.mime === 'application/pdf' && s.file.len > 0 && s.saved.fileUrl === 'wix:document://v1/x/sample.pdf' && s.saved.section === 'statement', w + ' the file is uploaded, then the document saved ' + JSON.stringify(s.file));
  ok(!s.form && /Filed "Sample statement"\. It is hidden from members/.test(s.t), w + ' saved: hidden until shown');
  await page.click('#bzdNew'); await page.waitForTimeout(300);
  await page.selectOption('#bzdSec', 'minutes'); await page.waitForTimeout(200);
  ok(await page.evaluate(() => !document.getElementById('bzdMeetWrap').hidden), w + ' minutes: meeting picker shows');
  await page.fill('#bzdTitle', 'Dec 3 minutes'); await page.selectOption('#bzdMeet', 'm1'); await page.click('#bzdSave'); await page.waitForTimeout(800);
  ok(await page.evaluate(() => BZ.saved[1] && BZ.saved[1].minutesId === 'm1' && BZ.saved[1].section === 'minutes'), w + ' a meeting\'s final minutes can be filed');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ' no sideways scroll');
  if (w === 390) await page.screenshot({ path: '/tmp/w/bizdoc-390.png' });
  ok(!errs.length, w + ' no page errors ' + JSON.stringify(errs).slice(0, 200));
  await browser.close();
  // An officer without the money area: statements read only, no Statement choice in the form.
  fs.writeFileSync(f, fs.readFileSync(path.join(here, 'board-mocks.js'), 'utf8') + mk(false));
  const o = await open(process.argv[2], f, w);
  await o.page.evaluate(() => { if (S.org) S.org.title = 'Sterling Country Club MGA'; go('bizdocs'); }); await o.page.waitForTimeout(1500);
  await o.page.click('details[data-bzd="statement"] > summary'); await o.page.waitForTimeout(200);
  ok(await o.page.evaluate(() => !document.querySelector('[data-bzd-id="d1"] [data-bzd-show]') && !document.querySelector('[data-bzd-id="d1"] [data-bzd-down]')), w + ' no money area: statements have no switch');
  await o.page.click('#bzdNew'); await o.page.waitForTimeout(300);
  ok(await o.page.evaluate(() => [...document.querySelectorAll('#bzdSec option')].map(x => x.value).join() === 'agenda,minutes,other'), w + ' no money area: cannot file a statement');
  await o.browser.close();
}
console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0);
