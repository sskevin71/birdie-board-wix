// B125 piece 4h (run 1636 Dec 8 2026): the client page app (clientApp.js APP_HTML: Cox, Barnett, Le Triomphe, 2-Man
// classic) compares words on screen (the current tab '#cur' with 'Home' / 'Rooms' and with the menu labels, Show all,
// More details, the 'Loading' title). With the language button those words can be Spanish or French, so each compare reads
// the English words (window.bbsLang.en) instead; otherwise it misreads the screen or the app writes English back and the
// button translates again (a loop). Safe to run again.   node tests/local/cl-lang-patch.mjs
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const file = path.join(here, '../../src/public/clientApp.js');
const lines = fs.readFileSync(file, 'utf8').split('\n');
const E = (x) => '(window.bbsLang?bbsLang.en(' + x + '):' + x + '.textContent)';
const T = (x) => '(window.bbsLang?String(bbsLang.en(' + x + ')).replace(/\\s+/g,\' \').trim():txt(' + x + '))';
const APP = [
  // bbs-nav3: which menu item is showing (the menu labels and #cur, both in English)
  ["o[b.getAttribute('data-go')] = t ? t.textContent : '';", "o[b.getAttribute('data-go')] = t ? " + E('t') + " : '';", 1],
  ['var o = keys(), t = cur.textContent, k;', 'var o = keys(), t = ' + E('cur') + ', k;', 1],
  // bbs-ccontests: Contests card on Home
  ["function home(){ return String(cur.textContent || '').trim() === 'Home'; }", "function home(){ return String(" + E('cur') + " || '').trim() === 'Home'; }", 1],
  // bbsTMsg: Messages center on Home
  ["home=c&&cur.textContent==='Home';", "home=c&&" + E('cur') + "==='Home';", 1],
  // bbs-rooms
  ["if(String(cur.textContent||'').trim()!=='Rooms'){shut();return}", "if(String(" + E('cur') + "||'').trim()!=='Rooms'){shut();return}", 1],
  // the title line while the page loads (bbs-qa2 and cbrand)
  ["if(t&&/^Loading/.test(t.textContent)&&!/^Loading/.test(x))", "if(t&&/^Loading/.test(" + E('t') + ")&&!/^Loading/.test(x))", 1],
  ["if(t2&&/^Loading/.test(txt(t2)))t2.textContent=B.title;", "if(t2&&/^Loading/.test(" + T('t2') + "))t2.textContent=B.title;", 1],
  // bbs-cc1: Show all / Show fewer / Clear search, More details / Fewer details, Home
  ['if(b.textContent!==t)b.textContent=t;', 'if(' + E('b') + '!==t)b.textContent=t;', 1],
  ['if(mb.textContent!==t2)mb.textContent=t2;', 'if(' + E('mb') + '!==t2)mb.textContent=t2;', 1],
  ["var h=txt(cur)==='Home';", "var h=" + T('cur') + "==='Home';", 1],
  ["var homeP=txt(cur)==='Home';", "var homeP=" + T('cur') + "==='Home';", 1],
];
// HOME_HTML (the client home, /signature-brand-strategies): About card, Read more / Show less, Show all N events, Loading title
const HOME = [
  ["if(!h||!p||txt(h)!=='About')return;", "if(!h||!p||" + T('h') + "!=='About')return;", 1],
  ['if(rm.textContent!==t)rm.textContent=t;', 'if(' + E('rm') + '!==t)rm.textContent=t;', 1],
  ['if(mo.textContent!==t)mo.textContent=t}', 'if(' + E('mo') + '!==t)mo.textContent=t}', 1],
  ["if(t&&/^Loading/.test(t.textContent)&&!/^Loading/.test(x))", "if(t&&/^Loading/.test(" + E('t') + ")&&!/^Loading/.test(x))", 1],
  ["if(t2&&/^Loading/.test(txt(t2)))t2.textContent=B.title;", "if(t2&&/^Loading/.test(" + T('t2') + "))t2.textContent=B.title;", 1],
];
for (const [name, P] of [['APP_HTML', APP], ['HOME_HTML', HOME]]) {
  const i = lines.findIndex(l => l.startsWith('export const ' + name + ' = "'));
  const m = lines[i].match(/^(export const \w+ = )(".*")(;\s*)$/); if (!m) throw new Error('shape');
  let h = JSON.parse(m[2]), n = 0;
  for (const [a, b, k] of P) {
    const ca = h.split(a).length - 1, cb = h.split(b).length - 1;
    if (cb >= k && ca === 0) continue;
    if (ca !== k) throw new Error(name + ': expected ' + k + ' of ' + a + ', found ' + ca);
    h = h.split(a).join(b); n++;
  }
  const left = (h.match(/(textContent|txt\((cur|h)\))\s*(!==|===)\s*'[A-Z]/g) || []).length;
  lines[i] = m[1] + JSON.stringify(h) + m[3];
  console.log(name + ': changed', n, 'compares; plain word compares left', left, '(brand words Birdie Board Solutions / A Higher Game are never translated)');
}
fs.writeFileSync(file, lines.join('\n'));
