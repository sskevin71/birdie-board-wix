// Puts the /board button style block (btn-block.html, ids bbs-btn1-css / bbs-btn1) into src/public/mgaBoardApp.js.
// Run after editing the block: node tests/local/btn-apply.mjs   (it sits between <!--bbs-b1--> markers, last thing before </body>)
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const file = path.join(here, '../../src/public/mgaBoardApp.js');
const m = fs.readFileSync(file, 'utf8').match(/^([\s\S]*?export const \w+ = )("[\s\S]*")(;\s*)$/); if (!m) throw new Error('shape');
let h = JSON.parse(m[2]);
const block = '<!--bbs-b1-->' + fs.readFileSync(path.join(here, 'btn-block.html'), 'utf8').trim() + '<!--/bbs-b1-->';
h = h.replace(/<!--bbs-b1-->[\s\S]*?<!--\/bbs-b1-->/, '');
const i = h.lastIndexOf('</body>'); if (i < 0) throw new Error('no </body>'); h = h.slice(0, i) + block + h.slice(i);
fs.writeFileSync(file, m[1] + JSON.stringify(h) + m[3]); console.log('board', h.length);
