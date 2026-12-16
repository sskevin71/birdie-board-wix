// Kevin, Dec 8 2026 ("no fine print"): /board and My Event Center carry no CSS font-size under 16px outside printed sheets,
// the small{} floor (bbs-nofine) is in the head, and the Board & roles headings block (bbs-nofine-b) is on /board.
// usage: node tests/local/no-fine-print-check.mjs
import { execFileSync } from 'child_process'; import fs from 'fs';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
for (const [app, k] of [['src/public/mgaBoardApp.js', 'MGA_BOARD_HTML'], ['src/public/eventCenterApp.js', 'EVENT_CENTER_HTML']]) {
  const out = execFileSync('node', ['tests/local/no-fine-print.mjs', app, '--dry'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  ok(/raised 0 font sizes; block files 0/.test(out), app + ': nothing under 16px left outside printed sheets (' + out.split('\n')[0] + ')');
  const h = JSON.parse(fs.readFileSync(app, 'utf8').match(/export const \w+ = ("[\s\S]*");\s*$/)[1]);
  ok(h.indexOf('id="bbs-nofine"') > 0 && h.indexOf('id="bbs-nofine"') < h.indexOf('</head>'), app + ': small{} floor in the head');
  if (k === 'MGA_BOARD_HTML') ok(h.includes('id="bbs-nofine-b"'), app + ': Board & roles headings block');
  ok(/#printArea table\{[^}]*font-size:12px|#printArea \.fl div\{font-size:13px/.test(h), app + ': printed sheets keep their own sizes');
}
// Dec 16 2026 (every client gets the Sterling build): the charity event page, Bill Henry's Rack and the six event apps too
// (event apps: shared blocks pe-shell.html / pe-body.html carry the same change, so pe-apply.mjs keeps it).
for (const app of ['src/public/charityApp.js', 'src/public/rackApp.js', ...['trip', 'groups', 'willett', 'ryder', 'santa', 'mg'].map(a => 'src/public/' + a + 'App.js')]) {
  const out = execFileSync('node', ['tests/local/no-fine-print.mjs', app, '--dry'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  ok(/raised 0 font sizes; block files 0/.test(out), app + ': nothing under 16px left outside printed sheets (' + out.split('\n')[0] + ')');
  const h = JSON.parse(fs.readFileSync(app, 'utf8').match(/export const \w+ = ("[\s\S]*");\s*$/)[1]);
  ok(h.indexOf('id="bbs-nofine"') > 0 && h.indexOf('id="bbs-nofine"') < h.indexOf('</head>'), app + ': small{} floor in the head');
  if (app.includes('charity')) ok(/#prt-rep \.prt-u\{font-size:13px/.test(h), app + ': printed QR poster keeps its own sizes');
}
console.log(bad ? 'FAIL: ' + bad : 'all ok'); process.exit(bad ? 1 : 0);
