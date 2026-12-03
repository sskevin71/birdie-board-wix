// Puts the Weekend Rack app's compact block (rk-body.html, ids bbs-rk1-css / bbs-rk1) into src/public/rackApp.js.
// Run after editing the block: node tests/local/rk-apply.mjs   (it sits between <!--bbs-rk:body--> markers before </body>)
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const file = path.join(here, '../../src/public/rackApp.js');
const m = fs.readFileSync(file, 'utf8').match(/^([\s\S]*?export const \w+ = )("[\s\S]*")(;\s*)$/); if (!m) throw new Error('shape');
let h = JSON.parse(m[2]);
const block = '<!--bbs-rk:body-->' + fs.readFileSync(path.join(here, 'rk-body.html'), 'utf8').trim() + '<!--/bbs-rk:body-->';
const re = /<!--bbs-rk:body-->[\s\S]*?<!--\/bbs-rk:body-->/;
if (re.test(h)) h = h.replace(re, () => block); else { const i = h.lastIndexOf('</body>'); if (i < 0) throw new Error('no </body>'); h = h.slice(0, i) + block + h.slice(i); }
if (!h.includes('"__BBS_Q__"')) throw new Error('placeholder lost');
fs.writeFileSync(file, m[1] + JSON.stringify(h) + m[3]); console.log('rack', h.length);
