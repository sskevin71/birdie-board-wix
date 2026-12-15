// Last-name matching for the member log-in (rosterLogin in src/backend/mga.web.js; Kevin, Dec 13 2026: "ignore
// suffixes and punctuation"). The rule is lastKey in src/backend/clubList.js (copied here, as roster-check.mjs does,
// because that file imports wix-data). The GHIN number must still match, so only the name check is tested.
// usage: node tests/local/roster-login-names.mjs
import fs from 'fs';
let bad = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
const src = fs.readFileSync(new URL('../../src/backend/clubList.js', import.meta.url), 'utf8');
const rule = src.match(/export const lastKey = (l => .*);/)[1];
const _strip = s => String(s == null ? '' : s).replace(/\([^)]*\)/g, ' ').replace(/"[^"]*"/g, ' ');
const lastKey = eval(rule);
const match = (typed, stored) => String(stored).trim().toLowerCase() === String(typed).trim().toLowerCase() || (!!lastKey(typed) && lastKey(stored) === lastKey(typed));
// stored on the roster -> what a member may type (made-up pairs with the same shapes as the real rows)
for (const [stored, typed] of [['Sample, Lord', 'Sample'], ['Sample, III', 'Sample'], ['Sample, III', 'Sample III'], ['Sample, JR', 'Sample'], ['Sample, JR', 'Sample Jr.'],
  ['Sample, Mr.', 'Sample'], ['Sample, II', 'sample'], ['OSample', "O'Sample"], ['De Sample', 'DeSample'], ['Sample-Test', 'Sample Test'], ['Sample', ' SAMPLE ']])
  ok(match(typed, stored), `"${typed}" matches "${stored}"`);
for (const [stored, typed] of [['Sample', 'Simple'], ['Sample, II', 'Samples'], ['Sample', ''], ['Sample', '...']])
  ok(!match(typed, stored), `"${typed}" does not match "${stored}"`);
const mga = fs.readFileSync(new URL('../../src/backend/mga.web.js', import.meta.url), 'utf8');
const fn = mga.slice(mga.indexOf('export const rosterLogin'), mga.indexOf('/* ---------- club landing link'));
ok(/_clLastKey\(m\.lastName\) === lastK/.test(fn) && /hasSome\('ghin', ghinKeys\)/.test(fn), 'rosterLogin uses lastKey and still requires the GHIN number');
const keys = d => [...new Set([d, d.replace(/^0+/, '')].filter(Boolean))];
for (const [typed, stored] of [['0285010', '285010'], ['285010', '285010'], ['0006810', '6810'], ['1176567', '1176567']]) ok(keys(typed).includes(stored), `GHIN "${typed}" finds roster "${stored}"`);
for (const [typed, stored] of [['2850100', '285010'], ['0000000', '0'], ['28501', '285010']]) ok(!keys(typed).includes(stored), `GHIN "${typed}" does not find roster "${stored}"`);
ok(/const ghinKeys = \[\.\.\.new Set\(\[digits, digits\.replace\(\/\^0\+\/, ''\)\]/.test(fn), 'rosterLogin builds the same GHIN keys as this test');
console.log(bad ? bad + ' FAILED' : 'ALL OK'); process.exit(bad ? 1 : 0);
