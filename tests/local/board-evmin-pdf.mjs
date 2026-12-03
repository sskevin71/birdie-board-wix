// Checks that a PDF agenda is read into sections, items, sub-items and tables (bbs-evmin). pdf.js is served from the local
// pdfjs-dist install in place of the CDN. usage: node tests/local/board-evmin-pdf.mjs <board.html> <mocks.js> <agenda.pdf>
import { open } from './harness.mjs';
import fs from 'fs'; import path from 'path';
const [,, html, mocks, pdf] = process.argv;
const dist = path.join(process.env.NODE_PATH.split(':')[0], 'pdfjs-dist', 'build');
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const { browser, page, errs } = await open(html, mocks, 390); page.setDefaultTimeout(8000);
await page.route(/pdf(\.worker)?\.min\.mjs$/, r => r.fulfill({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(dist, /worker/.test(r.request().url()) ? 'pdf.worker.min.mjs' : 'pdf.min.mjs')) }));
await page.waitForTimeout(3000);
await page.evaluate(() => window.go('evmin', 'ev1')); await page.waitForTimeout(1200);
await page.setInputFiles('#emFile', pdf);
await page.waitForFunction(() => /found|kept with/.test(document.getElementById('emFileNote').textContent), null, { timeout: 30000 });
console.log('    ', await page.evaluate(() => document.getElementById('emFileNote').textContent));
await page.click('#emLoad'); await page.waitForTimeout(2000);
const a = await page.evaluate(() => window.__saved && window.__saved.agenda);
const sum = a ? a.sections.map(s => (s.no || '-') + ' ' + s.title.slice(0, 34) + ' | items ' + s.items.length + ' subs ' + s.items.reduce((n, i) => n + i.sub.length, 0) + ' tables ' + s.tables.map(t => t.rows.length).join(',')) : [];
sum.forEach(l => console.log('     ' + l));
const num = a ? a.sections.filter(s => s.no) : [];
ok(num.length === 6 && /^Financial statement/.test(num[0].title) && /^Other topics/.test(num[5].title), 'six numbered sections with the document titles');
ok(num.map(s => s.items.length).join(',') === '4,8,9,7,1,8', 'items per section match the document (4,8,9,7,1,8): ' + num.map(s => s.items.length).join(','));
ok(num.reduce((n, s) => n + s.items.reduce((k, i) => k + i.sub.length, 0), 0) === 6, 'six sub-items');
ok(a && a.sections.reduce((n, s) => n + s.tables.length, 0) >= 3, 'the three tables are kept');
ok(a && /Scorecard playoff/.test(JSON.stringify(a)) && /4,133\.35/.test(JSON.stringify(a)), 'text and figures are in');
ok(!errs.length, 'no page errors ' + JSON.stringify(errs).slice(0, 300));
await browser.close();
console.log(bad ? 'FAILED ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
