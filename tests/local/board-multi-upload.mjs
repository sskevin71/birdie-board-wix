// Site test, Dec 13 2026 (Kevin: "make sure that they can select multiple files or pictures at the same time"): on /board,
// MGA Business "File a document", the check-in sheet photo and the skins list photo each take several files at once.
// usage: node tests/local/board-multi-upload.mjs <board.html>
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=', 'base64');
const pic = (n) => ({ name: n, mimeType: 'image/png', buffer: png });
const f = '/tmp/board-multi-mocks.js';
fs.writeFileSync(f, fs.readFileSync(path.join(here, 'board-mocks.js'), 'utf8') + `
window.BZ = { docs: [], saved: [], files: [] };
MOCK.boardBizDocs = function () { return { sections: [{ key: 'statement', label: 'Monthly statements', canEdit: true }, { key: 'agenda', label: 'Meeting agendas', canEdit: true }, { key: 'minutes', label: 'Meeting minutes', canEdit: true }, { key: 'other', label: 'Other documents', canEdit: true }], docs: BZ.docs, meetings: [], budgetsShown: [] }; };
MOCK.boardBizDocSave = function (d) { if (!d.title) throw new Error('Give the document a title.'); BZ.saved.push(d); var n = Object.assign({ _id: 'n' + BZ.saved.length, show: false, open: d.url || '', fileName: d.fileName || '' }, d); BZ.docs.unshift(n); return { ok: true, doc: n }; };
MOCK.boardBizFile = function (sec, name, mime, b64) { BZ.files.push(name); return { fileUrl: 'wix:document://v1/x/' + name, name: name }; };
MOCK.boardCheckInSheet = function (id) { return { event: { _id: id, title: 'Sample Rust Buster', startDate: '2027-02-13T15:00:00Z' }, season: '2027', hioOn: true, hioFee: 5, skins: 20, players: [{ entryId: 'e1', memberId: 'm1', name: 'Able, A', status: 'entered', why: '', backHio: { count: 0, amount: 0, events: [] }, thisHio: 5, thisSkins: 20, hioHere: true, skinsHere: true, backTotal: 0, total: 25, owesBack: false, saved: null }], owedBack: 0, total: 25 }; };
window.__sk = 0;
MOCK.boardReadSkinsList = function () { window.__sk++; return window.__sk === 1
  ? { matches: [{ entryId: 'en0', name: 'Able, A', flight: 1, written: 'Able', already: false }, { entryId: 'en1', name: 'Baker, B', flight: 1, written: 'Baker', already: false }], unmatched: ['Smudge'] }
  : { matches: [{ entryId: 'en1', name: 'Baker, B', flight: 1, written: 'Baker', already: false }, { entryId: 'en2', name: 'Cole, C', flight: 2, written: 'Cole', already: false }], unmatched: ['Smudge', 'Blot'] }; };
`);
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], f, w); page.setDefaultTimeout(8000);
  page.on('dialog', d => d.accept());
  // 1. MGA Business: two files filed in one go, each its own document.
  await page.evaluate(() => { if (S.org) S.org.title = 'Sterling Country Club MGA'; go('bizdocs'); }); await page.waitForTimeout(1500);
  await page.click('#bzdNew'); await page.waitForTimeout(300);
  ok(await page.evaluate(() => document.getElementById('bzdFile').multiple), w + ' File a document: the file box takes several files');
  await page.setInputFiles('#bzdFile', [{ name: 'Nov statement.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 a') }, { name: 'Oct statement.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 b') }]);
  await page.click('#bzdSave'); await page.waitForTimeout(2000);
  let s = await page.evaluate(() => ({ files: BZ.files.slice(), titles: BZ.saved.map(d => d.title), urls: BZ.saved.map(d => d.fileUrl), t: document.getElementById('app').textContent }));
  ok(s.files.join('|') === 'Nov statement.pdf|Oct statement.pdf' && s.titles.join('|') === 'Nov statement|Oct statement' && s.urls.every(Boolean), w + ' two files: each uploaded and filed as its own document, titled from its name ' + JSON.stringify(s.titles));
  ok(/Filed 2 documents/.test(s.t), w + ' one line says both were filed');
  // 2. Check-in sheet: two pages of the ticked sheet show side by side.
  await page.evaluate(() => { window.bbConfirm = async () => true; S.events.forEach(function (e, i) { e.startDate = new Date(Date.now() + (i - 1) * 30 * 86400000).toISOString(); }); return go('cmoney'); }); await page.waitForTimeout(2000);
  await page.click('#ciOpenCm'); await page.waitForTimeout(1200);
  await page.click('#ciUp'); await page.waitForTimeout(400);
  ok(await page.evaluate(() => document.getElementById('ciFile').multiple), w + ' Check-in sheet: the photo box takes several files');
  await page.setInputFiles('#ciFile', [pic('page1.png'), pic('page2.png')]); await page.waitForTimeout(1200);
  s = await page.evaluate(() => [...document.querySelectorAll('.ci-photo img')].map(i => i.getAttribute('alt') || i.getAttribute('aria-label') || ''));
  ok(s.length === 2 && /page 1 of 2/.test(s[0]) && /page 2 of 2/.test(s[1]), w + ' both pages of the ticked sheet show ' + JSON.stringify(s));
  // 3. Skins list from breakfast: two photos read and the names put together, each once.
  await page.evaluate(() => go('field')); await page.waitForTimeout(2500);
  await page.evaluate(() => document.querySelector('#app > .card:has(#skListIn) > b').click()); await page.waitForTimeout(200);
  ok(await page.evaluate(() => document.getElementById('skListIn').multiple), w + ' Skins list: the photo box takes several photos');
  await page.setInputFiles('#skListIn', [pic('list1.png'), pic('list2.png')]); await page.waitForTimeout(2500);
  s = await page.evaluate(() => ({ n: window.__sk, names: [...document.querySelectorAll('#skListOut input.skl')].map(i => i.getAttribute('data-e')), t: document.getElementById('skListOut').textContent }));
  ok(s.n === 2 && s.names.join() === 'en0,en1,en2' && /3 names matched/.test(s.t), w + ' both photos read; 3 players matched, Baker once ' + JSON.stringify(s.names));
  ok((s.t.match(/Smudge/g) || []).length === 1 && /Blot/.test(s.t), w + ' an unreadable name shows once');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ' no sideways scroll');
  ok(!errs.length, w + ' no page errors ' + JSON.stringify(errs).slice(0, 200));
  await browser.close();
}
console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0);
