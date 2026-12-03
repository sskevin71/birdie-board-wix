// Puts a feature block kept as its own file (tests/local/<name>-block.html) into an app file, between
// <!--bbs-blk:NAME--> markers before </body>. Run again after editing the block, or after a rebase took the other side's app file.
// usage: node tests/local/block-apply.mjs <app.js> <block.html> <NAME>
import fs from 'fs';
const [,, app, blockFile, name] = process.argv;
const src = fs.readFileSync(app, 'utf8');
const m = src.match(/^([\s\S]*?export const \w+ = )("[\s\S]*")(;\s*)$/);
if (!m) throw new Error('shape');
let h = JSON.parse(m[2]);
const a = '<!--bbs-blk:' + name + '-->', b = '<!--/bbs-blk:' + name + '-->';
const block = a + '\n' + fs.readFileSync(blockFile, 'utf8').trim() + '\n' + b;
const i = h.indexOf(a), j = h.indexOf(b);
if (i >= 0 && j > i) h = h.slice(0, i) + block + h.slice(j + b.length);
else { const k = h.lastIndexOf('</body>'); if (k < 0) throw new Error('no </body>'); h = h.slice(0, k) + block + '\n' + h.slice(k); }
fs.writeFileSync(app, m[1] + JSON.stringify(h) + m[3]);
console.log('applied', name, h.length);
