// Kevin, Dec 8 2026 ("no fine print") + Dec 16 2026 (every client gets the Sterling build, "the scorecard things we built"):
// the /scorecards app (src/public/captureApp.js) shows no text under 16px outside printed sheets.
// no-fine-print.mjs only raises px sizes; this app (and its hole-by-hole block bbs-holes) uses rem / em sizes such as .9rem
// (14.4px on a 16px root). This raises every font-size under 1rem / 1em / 16px to 1rem (or 16px) and adds the small{} floor
// (bbs-nofine). Left alone: printed sheets (a rule or inline style near "print"), and '#bbsTv .bbsG' (.55em of the TV
// board's big type, measured well over 16px on the TV). No block file of this app carries these sizes (checked Dec 16 2026),
// so the app file is the only place. Safe to run again (nothing left to change the second time).
// usage: node tests/local/nofine-cap.mjs [src/public/captureApp.js] [--dry]
import fs from 'fs';
const args = process.argv.slice(2), dry = args.includes('--dry');
const app = args.find(a => !a.startsWith('--')) || 'src/public/captureApp.js';
const src = fs.readFileSync(app, 'utf8');
const m = src.match(/^([\s\S]*?export const \w+ = )("[\s\S]*")(;\s*)$/); if (!m) throw new Error('shape');
let h = JSON.parse(m[2]);
export function smallSizes(t) {
  const out = []; const re = /font-size\s*:\s*([0-9]*\.?[0-9]+)(rem|em|px)/g; let x;
  while ((x = re.exec(t))) {
    const v = +x[1], u = x[2], px = u === 'px' ? v : v * 16; if (px >= 15.95) continue;
    const near = t.slice(Math.max(0, x.index - 300), x.index);
    if (/print|@page/i.test(near.slice(near.lastIndexOf('}') + 1)) || /#printArea|@media print[^}]*$/i.test(near)) continue;
    if (u === 'em' && /#bbsTv \.bbsG\{[^}]*$/.test(near)) continue;
    out.push({ i: x.index, len: x[0].length, u, v });
  }
  return out;
}
const list = smallSizes(h);
let n = 0;
for (const s of list.reverse()) { h = h.slice(0, s.i) + 'font-size:' + (s.u === 'px' ? '16px' : '1' + s.u) + h.slice(s.i + s.len); n++; }
const RULE = '<style id="bbs-nofine">/* Kevin, Dec 8 2026: no fine print anywhere — nothing under 16px */small{font-size:max(16px,.9em)}</style>';
let floor = 0;
if (!h.includes('id="bbs-nofine"')) { const k = h.indexOf('</head>'); if (k < 0) throw new Error('no </head>'); h = h.slice(0, k) + RULE + h.slice(k); floor = 1; }
console.log(app + ' raised ' + n + ' font sizes; floor ' + (floor ? 'added' : 'already there'));
if (!dry && (n || floor)) fs.writeFileSync(app, m[1] + JSON.stringify(h) + m[3]);
