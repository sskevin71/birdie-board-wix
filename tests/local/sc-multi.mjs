// Checks /scorecards picking several pictures at once (main script: capQ / capOne / capNext) (Kevin's rule Dec 13 2026: every upload takes several files; client parity
// Dec 16 2026): three pictures picked at once are read one after another for the same group, "Picture N of 3" shows, and
// each posts through the same check screen. Sample data (cap-mocks.js) and made-up pictures only.
// usage: node tests/local/sc-multi.mjs <cap.html made by codec.mjs dec src/public/captureApp.js> <picture> <picture> <picture>
import { open } from './harness.mjs';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const [file, ...pics] = process.argv.slice(2);
const extra = `MOCK.captureUpload=function(){window.__up=(window.__up||0)+1;return {photoId:'ph'+window.__up}};
MOCK.captureRead=function(ev,ph,mime,b64,ids){window.__rd=(window.__rd||[]).concat([ph]);return {read:ids.map(function(id){return {entryId:id,nameOnCard:'x',holes:[4,4,3,5,4,4,3,5,4,4,4,3,5,4,4,3,5,4],unsure:[]}})}};
var _cs=MOCK.captureSave;MOCK.captureSave=function(){window.__sv=(window.__sv||0)+1;return typeof _cs==='function'?_cs.apply(null,arguments):(_cs||{saved:1})};`;
const mf = path.join(os.tmpdir(), 'sc-multi-mocks.js');
fs.writeFileSync(mf, fs.readFileSync(path.join(here, 'cap-mocks.js'), 'utf8') + '\n' + extra);
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const { browser, page, errs } = await open(file, mf, 390);
await page.waitForTimeout(2000);
ok(await page.evaluate(() => document.getElementById('cam').multiple), 'the picture pick takes several files');
await page.evaluate(() => { const b = document.querySelector('[data-cap][data-p]'); window.__g = b.dataset.cap; const c = document.getElementById('cam'); c.click = () => {}; b.click(); });
await page.setInputFiles('#cam', pics);
const seen = [];
for (let i = 0; i < 3; i++) {
  await page.waitForFunction(n => (window.__rd || []).length >= n, i + 1, { timeout: 15000 }).catch(() => null);
  await page.waitForTimeout(400);
  const s = await page.evaluate(() => ({ post: !!document.getElementById('post'), rd: (window.__rd || []).length }));
  seen.push(s.rd);
  if (!s.post) break;
  await page.click('#post'); await page.waitForTimeout(900);
}
await page.waitForTimeout(800);
const r = await page.evaluate(() => ({ up: window.__up, sv: window.__sv, rd: window.__rd }));
ok(r.up === 3 && r.sv === 3 && JSON.stringify(seen) === '[1,2,3]', 'three pictures read and posted one after another ' + JSON.stringify(r) + ' ' + JSON.stringify(seen));
ok(!errs.length, 'no page errors ' + errs.join(';'));
await browser.close();
console.log(bad ? 'FAIL ' + bad : 'PASS');
process.exit(bad ? 1 : 0);
