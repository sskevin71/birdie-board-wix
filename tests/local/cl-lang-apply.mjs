// B125 piece 4h: lang-apply.mjs for clientApp.js, which has two exports (one per line). Puts the language engine and
// a words block into one export.   node tests/local/cl-lang-apply.mjs <APP_HTML|HOME_HTML> <tests/local/xx-lang-words.html>
import fs from 'fs'; import os from 'os'; import path from 'path'; import { execFileSync } from 'child_process'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const [,, name, words] = process.argv;
const file = path.join(here, '../../src/public/clientApp.js');
const lines = fs.readFileSync(file, 'utf8').split('\n');
const i = lines.findIndex(l => l.startsWith('export const ' + name + ' = "'));
if (i < 0) throw new Error('no export ' + name);
const m = lines[i].match(/^(export const \w+ = )(".*")(;\s*)$/); if (!m) throw new Error('shape');
const tmp = path.join(os.tmpdir(), 'cl-lang-' + name + '-' + Date.now() + '.js');
fs.writeFileSync(tmp, 'export const X = ' + m[2] + ';\n');
execFileSync('node', [path.join(here, 'lang-apply.mjs'), tmp, words], { stdio: 'inherit' });
const h = fs.readFileSync(tmp, 'utf8').match(/^export const X = ("[\s\S]*");\s*$/)[1];
lines[i] = m[1] + h + m[3]; fs.writeFileSync(file, lines.join('\n')); fs.unlinkSync(tmp);
console.log('lang block in clientApp.js', name);
