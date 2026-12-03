// Puts the charity event app's compact block (ch-body.html, ids bbs-ch1-css / bbs-ch1) into src/public/charityApp.js.
// Run after editing the block: node tests/local/ch-apply.mjs   (it sits between <!--bbs-ch:body--> markers before </body>)
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const file = path.join(here, '../../src/public/charityApp.js');
const m = fs.readFileSync(file, 'utf8').match(/^([\s\S]*?export const \w+ = )("[\s\S]*")(;\s*)$/); if (!m) throw new Error('shape');
let h = JSON.parse(m[2]);
const block = '<!--bbs-ch:body-->' + fs.readFileSync(path.join(here, 'ch-body.html'), 'utf8').trim() + '<!--/bbs-ch:body-->';
const re = /<!--bbs-ch:body-->[\s\S]*?<!--\/bbs-ch:body-->/;
if (re.test(h)) h = h.replace(re, () => block); else { const i = h.lastIndexOf('</body>'); if (i < 0) throw new Error('no </body>'); h = h.slice(0, i) + block + h.slice(i); }
if (!h.includes('"__BBS_Q__"')) throw new Error('placeholder lost');
fs.writeFileSync(file, m[1] + JSON.stringify(h) + m[3]); console.log('charity', h.length);
