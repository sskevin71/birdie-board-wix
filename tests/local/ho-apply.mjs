// Puts the client home app's compact block (ho-body.html, ids bbs-ho1-css / bbs-ho1) into the HOME_HTML export of src/public/clientApp.js
// (Signature Brand Strategies). Run after editing the block: node tests/local/ho-apply.mjs   (it sits between <!--bbs-ho:body--> markers before </body>)
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const file = path.join(here, '../../src/public/clientApp.js');
const lines = fs.readFileSync(file, 'utf8').split('\n');
const i = lines.findIndex(l => l.startsWith('export const HOME_HTML = "')); if (i < 0) throw new Error('no export HOME_HTML');
const m = lines[i].match(/^(export const \w+ = )(".*")(;\s*)$/); if (!m) throw new Error('shape');
let h = JSON.parse(m[2]);
const block = '<!--bbs-ho:body-->' + fs.readFileSync(path.join(here, 'ho-body.html'), 'utf8').trim() + '<!--/bbs-ho:body-->';
const re = /<!--bbs-ho:body-->[\s\S]*?<!--\/bbs-ho:body-->/;
if (re.test(h)) h = h.replace(re, () => block); else { const k = h.lastIndexOf('</body>'); if (k < 0) throw new Error('no </body>'); h = h.slice(0, k) + block + h.slice(k); }
lines[i] = m[1] + JSON.stringify(h) + m[3]; fs.writeFileSync(file, lines.join('\n')); console.log('client home', h.length);
