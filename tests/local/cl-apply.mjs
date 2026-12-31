// Puts the client page app's own blocks into src/public/clientApp.js (two exports, so block-apply.mjs cannot).
//   node tests/local/cl-apply.mjs      after editing clubbar-block.html, holelib-block.html, holemap-block.html or tripdesk-client-block.html (APP_HTML), or clfix-block.html (APP_HTML and HOME_HTML)
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)), app = path.join(here, '../../src/public/clientApp.js');
const lines = fs.readFileSync(app, 'utf8').split('\n');
for (const [name, block] of [['APP_HTML', 'clubbar'], ['APP_HTML', 'clfix'], ['HOME_HTML', 'clfix'], ['APP_HTML', 'holelib'], ['APP_HTML', 'holemap'], ['APP_HTML', 'tripdesk-client']]) {
  const i = lines.findIndex(l => l.startsWith('export const ' + name + ' = "')); const m = lines[i].match(/^(export const \w+ = )(".*")(;\s*)$/);
  let h = JSON.parse(m[2]); const a = '<!--bbs-blk:' + block + '-->', b = '<!--/bbs-blk:' + block + '-->';
  const t = a + '\n' + fs.readFileSync(path.join(here, block + '-block.html'), 'utf8').trim() + '\n' + b, p = h.indexOf(a), q = h.indexOf(b);
  if (p >= 0 && q > p) h = h.slice(0, p) + t + h.slice(q + b.length); else { const k = block === 'holelib' ? h.search(/<\/head>/i) : h.lastIndexOf('</body>'); // holelib first: holemap uses it
    h = h.slice(0, k) + t + '\n' + h.slice(k); }
  lines[i] = m[1] + JSON.stringify(h) + m[3]; console.log('applied', block, 'to', name, h.length);
}
fs.writeFileSync(app, lines.join('\n'));
