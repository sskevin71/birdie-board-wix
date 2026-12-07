// Puts the shared event-app blocks (pe-*.html in this folder) into the six big event apps. Run after editing a block:
//   node tests/local/pe-apply.mjs            (writes src/public/{trip,groups,willett,ryder,santa,mg}App.js)
// Each block sits between <!--bbs-pe:NAME--> … <!--/bbs-pe:NAME--> just before </body>; running again replaces it.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const APPS = ['trip', 'groups', 'willett', 'ryder', 'santa', 'mg'];
const BLOCKS = ['shell', 'body', 'a11y'].filter(n => fs.existsSync(path.join(here, `pe-${n}.html`)));
for (const a of APPS) {
  const file = path.join(here, '../../src/public', a + 'App.js');
  const src = fs.readFileSync(file, 'utf8');
  const m = src.match(/^([\s\S]*?export const \w+ = )("[\s\S]*")(;\s*)$/); if (!m) throw new Error('shape ' + a);
  let h = JSON.parse(m[2]);
  for (const n of BLOCKS) {
    const block = `<!--bbs-pe:${n}-->` + fs.readFileSync(path.join(here, `pe-${n}.html`), 'utf8').trim() + `<!--/bbs-pe:${n}-->`;
    const re = new RegExp(`<!--bbs-pe:${n}-->[\\s\\S]*?<!--/bbs-pe:${n}-->`);
    if (re.test(h)) h = h.replace(re, () => block);
    else { const i = h.lastIndexOf('</body>'); if (i < 0) throw new Error('no </body> ' + a); h = h.slice(0, i) + block + h.slice(i); }
  }
  if (!h.includes('"__BBS_Q__"')) throw new Error('placeholder lost ' + a);
  fs.writeFileSync(file, m[1] + JSON.stringify(h) + m[3]);
  console.log(a, h.length);
}
