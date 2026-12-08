// B125 piece 4b (run 1436 Dec 8 2026): the /scorecards app (captureApp) compares words on screen in seven places outside
// sc-body.html. With the language button those words can be Spanish or French, so each compare reads the English words
// (window.bbsLang.en) instead; otherwise the app writes English back, the button translates again, and it loops.
// Safe to run again (each change is made once).   node tests/local/sc-lang-patch.mjs
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const file = path.join(here, '../../src/public/captureApp.js');
const m = fs.readFileSync(file, 'utf8').match(/^([\s\S]*?export const \w+ = )("[\s\S]*")(;\s*)$/); if (!m) throw new Error('shape');
let h = JSON.parse(m[2]);
const E = (x) => '(window.bbsLang?bbsLang.en(' + x + '):' + x + '.textContent)';
const P = [
  // which screen is showing (bbs-nav3)
  ["(h&&h.textContent==='Scorecards')", "(h&&" + E('h') + "==='Scorecards')", 1],
  // a guest's '· club' mark after his name
  ['if(s){if(s.textContent!==t)s.textContent=t;return}', 'if(s){if(' + E('s') + '!==t)s.textContent=t;return}', 1],
  // header line while the event is missing (bbs-badevent, bbs-badtitle)
  ["if(t&&m&&/^Loading/.test(t.textContent)&&/No event was picked/.test(m.textContent))", "if(t&&m&&/^Loading/.test(" + E('t') + ")&&/No event was picked/.test(" + E('m') + "))", 1],
  ["if(t&&m&&/^Loading/.test(t.textContent)&&/could not be opened/.test(m.textContent))", "if(t&&m&&/^Loading/.test(" + E('t') + ")&&/could not be opened/.test(" + E('m') + "))", 1],
  // the Gross column head on a typed card (bbs-capgross)
  ["if(h.textContent!=='Gross'){h.textContent='Gross';", "if(" + E('h') + "!=='Gross'){h.textContent='Gross';", 1],
  // the title line on Play a round
  ['if(te&&te.textContent!==tt)te.textContent=tt', 'if(te&&' + E('te') + '!==tt)te.textContent=tt', 1],
];
let n = 0;
for (const [a, b, k] of P) {
  const ca = h.split(a).length - 1, cb = h.split(b).length - 1;
  if (cb >= k && ca === 0) continue;
  if (ca !== k) throw new Error('expected ' + k + ' of ' + a + ', found ' + ca);
  h = h.split(a).join(b); n++;
}
// anything that still compares textContent with words?
const left = (h.match(/textContent(!==|===)'[A-Z]/g) || []).length;
fs.writeFileSync(file, m[1] + JSON.stringify(h) + m[3]); console.log('scorecards: changed', n, 'compares; plain textContent word compares left', left);
