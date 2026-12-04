// Puts the /scorecards app's compact block (sc-body.html, ids bbs-sc1-css / bbs-sc1) into src/public/captureApp.js.
// Run after editing the block: node tests/local/sc-apply.mjs   (it sits between <!--bbs-sc:body--> markers before </body>)
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const file = path.join(here, '../../src/public/captureApp.js');
const m = fs.readFileSync(file, 'utf8').match(/^([\s\S]*?export const \w+ = )("[\s\S]*")(;\s*)$/); if (!m) throw new Error('shape');
let h = JSON.parse(m[2]);
const block = '<!--bbs-sc:body-->' + fs.readFileSync(path.join(here, 'sc-body.html'), 'utf8').trim() + '<!--/bbs-sc:body-->';
const re = /<!--bbs-sc:body-->[\s\S]*?<!--\/bbs-sc:body-->/;
if (re.test(h)) h = h.replace(re, () => block); else { const i = h.lastIndexOf('</body>'); if (i < 0) throw new Error('no </body>'); h = h.slice(0, i) + block + h.slice(i); }
fs.writeFileSync(file, m[1] + JSON.stringify(h) + m[3]); console.log('scorecards', h.length);
