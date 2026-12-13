// Site test, Dec 13 2026 (Kevin: members pick several photos at once): Recap & photos takes many photos in one pick, adds
// them one after another, and stops at the event's limit. usage: node tests/local/mem-multi-photo.mjs <members.html>
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=', 'base64');
const pic = (n) => ({ name: n, mimeType: 'image/png', buffer: png });
const f = '/tmp/mem-multi-photo-mocks.js';
fs.writeFileSync(f, fs.readFileSync(path.join(here, 'mem-mocks.js'), 'utf8') + `
window.RC = { title: 'Sample Rust Buster', date: '2027-02-13', open: true, canEdit: false, maxPhotos: 4, recap: null, photos: [] };
window.__adds = 0;
MOCK.eventRecap = function () { return RC; };
MOCK.addEventPhoto = function (id, mime, b64) { window.__adds++; RC = Object.assign({}, RC, { photos: RC.photos.concat([{ _id: 'p' + RC.photos.length, url: 'https://static.wixstatic.com/media/x' + RC.photos.length + '.jpg', by: 'Sample Member', mine: true }]) }); return RC; };
`);
for (const w of [390, 1280]) {
  const { browser, page, errs } = await open(process.argv[2], f, w); page.setDefaultTimeout(8000);
  await page.waitForTimeout(1500);
  await page.evaluate(() => go('recap', 'ev1')); await page.waitForTimeout(1200);
  ok(await page.evaluate(() => document.getElementById('bbsRcFile').multiple && /Add photos/.test(document.getElementById('bbsRcAdd').textContent)), w + ' Recap & photos: "Add photos" takes several at once');
  await page.setInputFiles('#bbsRcFile', [pic('a.png'), pic('b.png'), pic('c.png')]); await page.waitForTimeout(2500);
  let s = await page.evaluate(() => ({ n: window.__adds, t: document.getElementById('app').textContent }));
  ok(s.n === 3 && /3 photos added/.test(s.t) && /Photos \(3\)/.test(s.t), w + ' three photos picked: all three added, one line says so (' + s.n + ')');
  await page.setInputFiles('#bbsRcFile', [pic('d.png'), pic('e.png')]); await page.waitForTimeout(2500);
  s = await page.evaluate(() => ({ n: window.__adds, t: document.getElementById('app').textContent }));
  ok(s.n === 4 && /Photo added/.test(s.t) && /1 more did not fit/.test(s.t), w + ' at the limit: the one that fits is added and the rest are named (' + s.n + ')');
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), w + ' no sideways scroll');
  ok(!errs.length, w + ' no page errors ' + JSON.stringify(errs).slice(0, 200));
  await page.evaluate(() => { RC.photos = []; window.__adds = 0; });
  await browser.close();
}
console.log(bad ? bad + ' FAILED' : 'all ok'); process.exit(bad ? 1 : 0);
