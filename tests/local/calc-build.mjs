// Writes src/public/calcApp.js (CALC_HTML) from tests/local/calc-app.html.  node tests/local/calc-build.mjs
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url)); const root = path.join(here, '../..');
const p = path.join(root, 'src/public/calcApp.js'); const head = fs.readFileSync(p, 'utf8').split('export const CALC_HTML')[0];
fs.writeFileSync(p, head + 'export const CALC_HTML = ' + JSON.stringify(fs.readFileSync(path.join(here, 'calc-app.html'), 'utf8')) + ';\n');
console.log('written', p);
