// Kevin, Dec 8 2026 ("no fine print"): no text under 16px. Raises every CSS font-size under 16px to 16px
// (as /members did in d06e6a6, but 15px goes to 16px, not 17px, so dense tables still fit a phone), outside printed sheets (any rule whose selector names print, and @media print / @page).
// Also adds small{font-size:max(16px,.9em)} in the head. Writes the same change into each feature block file the app carries,
// so a later block-apply keeps it. Safe to run again (nothing left to change the second time).
// usage: node tests/local/no-fine-print.mjs <src/public/app.js> [--dry]
import fs from 'fs'; import path from 'path';
const [,, app, dry] = process.argv;
const src = fs.readFileSync(app, 'utf8');
const m = src.match(/^([\s\S]*?export const \w+ = )("[\s\S]*")(;\s*)$/); if (!m) throw new Error('shape');
const html = JSON.parse(m[2]);
const size = () => 16;
export function raise(t) {
  let out = '', i = 0, n = 0; const re = /font-size\s*:\s*([0-9]*\.?[0-9]+)px/g; let x;
  while ((x = re.exec(t))) {
    const v = +x[1]; if (v >= 16) continue;
    const before = t.slice(Math.max(0, x.index - 4000), x.index);
    const open = before.lastIndexOf('{'), close = before.lastIndexOf('}');
    const sel = open > close ? before.slice(Math.max(before.lastIndexOf('}', open), before.lastIndexOf('>', open), before.lastIndexOf(';', open)) + 1, open) : '';
    const near = t.slice(Math.max(0, x.index - 300), x.index);
    if (/print|@page|#prt-rep/i.test(sel)) continue;             // printed sheets keep their sizes (#prt-rep = charity printables)
    const mp = before.lastIndexOf('@media print'); if (mp >= 0) { let d = 0, k = before.indexOf('{', mp); for (; k < before.length; k++) { if (before[k] === '{') d++; else if (before[k] === '}') d--; if (d === 0) break; } if (k >= before.length) continue; }
    if (/#printArea|bb_print|print-sheet|class="print/i.test(near) && open <= close) continue; // inline style inside a print template
    out += t.slice(i, x.index) + 'font-size:' + size(v) + 'px'; i = x.index + x[0].length; n++;
  }
  return { text: out + t.slice(i), n };
}
const r = raise(html); let h = r.text;
const RULE = '<style id="bbs-nofine">/* Kevin, Dec 8 2026: no fine print anywhere — nothing under 16px */small{font-size:max(16px,.9em)}</style>';
if (!h.includes('id="bbs-nofine"')) { const k = h.indexOf('</head>'); if (k < 0) throw new Error('no </head>'); h = h.slice(0, k) + RULE + h.slice(k); }
// block files
const dir = path.dirname(new URL(import.meta.url).pathname); const files = fs.readdirSync(dir).filter(f => f.endsWith('.html'));
const texts = Object.fromEntries(files.map(f => [f, fs.readFileSync(path.join(dir, f), 'utf8')]));
const blk = /<!--bbs-blk:([a-z0-9-]+)-->\n([\s\S]*?)\n<!--\/bbs-blk:\1-->/g; let b, nb = 0; const changed = [];
while ((b = blk.exec(html))) {
  const body = b[2].trim(); const f = files.find(f => texts[f].trim() === body);
  const rr = raise(body); if (!rr.n) continue;
  if (!f) { changed.push(b[1] + ' (no block file found)'); continue; }
  const nt = raise(texts[f]).text; if (!dry) fs.writeFileSync(path.join(dir, f), nt); changed.push(b[1] + ' -> ' + f + ' (' + rr.n + ')'); nb++;
}
if (!dry) fs.writeFileSync(app, m[1] + JSON.stringify(h) + m[3]);
console.log(app, 'raised', r.n, 'font sizes; block files', nb); changed.forEach(c => console.log('  ' + c));
